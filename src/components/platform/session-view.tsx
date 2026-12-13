'use client'

// Session workspace: the chrome around a live session (code, QR, connection
// status, presence, expiry) plus the panel for the app the session belongs to.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CHUNK_SIZE, RoomClient, detectDevice, getClientId, type ConnState } from '@/lib/room-client'
import { hasHostedRelay, relayMisconfigured, resolveRelayUrl, warmRelay } from '@/lib/relay-endpoint'
import { closeSession, renameSession } from '@/lib/api'
import { formatCode, joinUrl } from '@/lib/code'
import { loadProfileName, saveProfileName, usePlatform } from '@/lib/store'
import { getApp, getTopApp, getVariant, resolveAppId } from '@/lib/registry'
import { buildHandoff, handoffFilename, parseHandoff, type HandoffApp, type HandoffArtifact } from '@/lib/room-handoff'
import { usePresenceIdle } from '@/hooks/use-presence-idle'
import { QrSheet } from '@/components/session/qr-sheet'
import type {
  AppEvent,
  ChatMsg,
  FileMeta,
  NoteDoc,
  Participant,
  PendingJoin,
  Poll,
  ReplayEvent,
  RelayHealth,
  RoomSnapshot,
  SessionInfo,
  Stroke,
  TextItem,
  DeviceType,
} from '@/lib/types'
import { BrandMark } from '@/components/platform/app-icon'
import { SessionGate } from '@/components/platform/session-gate'
import { PullFileProvider, type RoomFile } from '@/components/session/drop-panel'
import { CanvasPanel } from '@/components/session/canvas-panel'
import { RoundtablePanel } from '@/components/session/roundtable-panel'
import { CoBrowsePanel } from '@/components/session/cobrowse-panel'
import { LocationPanel } from '@/components/session/location-panel'
import { CaptionsPanel } from '@/components/session/captions-panel'
import { WebhookPanel } from '@/components/session/webhook-panel'
import {
  MediaFamilyPanel,
  NotepadFamilyPanel,
  PresentFamilyPanel,
  ScreenFamilyPanel,
  ShareFamilyPanel,
  shareModeForAppId,
} from '@/components/session/family-panels'
import { QuickPairPanel } from '@/components/session/quick-pair-panel'
import { quickStart } from '@/lib/quick-start'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import QRCode from 'react-qr-code'
import { toast } from 'sonner'
import { formatDistanceToNowStrict, intervalToDuration } from 'date-fns'
import {
  ArrowLeft,
  Check,
  Circle,
  CircleAlert,
  Copy,
  DoorOpen,
  Download,
  KeyRound,
  Loader2,
  Monitor,
  Pencil,
  QrCode,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Smartphone,
  Tablet,
  Tag,
  Timer,
  Upload,
  Users,
  VolumeX,
  WifiOff,
} from 'lucide-react'
import { cn, humanError } from '@/lib/utils'

// Client-side mirrors of the relay's own caps (mini-services/relay-service:
// MAX_TEXTS = 50, MAX_CHAT = 200) so the in-memory arrays never grow beyond
// what the relay keeps, even before (or without) a fresh snapshot.
const TEXTS_CAP = 50
const CHAT_CAP = 200
// Bound for the echo-dedupe set of ids this device sent.
const SENT_IDS_CAP = 1000

// Call-family variants (the only apps where a host "mute everyone" makes
// sense — the media panels own real microphones there).
const CALL_FAMILY_RAWIDS = ['video-call', 'group-meeting', 'audio-call', 'interview-room', 'classroom', 'webinar-room']

// Relay health reason codes -> plain words (RoomClient 'degraded' event).
const DEGRADED_REASON_COPY: Record<string, string> = {
  'store-write-failures': "The relay can't save room snapshots right now",
  'memory-pressure': 'The relay is under memory pressure',
  'rate-limit-storm': 'The relay is throttling unusual traffic',
}

// Handoff replay pacing: the relay's per-socket draw bucket allows a
// sustained 12 strokes/s with a burst of 60 (RATE_CLASSES.draw in
// mini-services/relay-service/index.ts). 105 ms per stroke is ~9.5 strokes/s,
// ~80% of that refill, so even a full 1500-stroke import never trips the
// limiter — which drops silently, with no ack to tell us a stroke was lost.
const HANDOFF_STROKE_INTERVAL_MS = 105
// The code:doc app event rides one app:emit — the relay refuses a single
// event payload above 48 KB (MAX_APP_EVENT_BYTES, relay-service index.ts).
// The editor mirrors that ceiling in practice; imports beyond it are refused
// honestly instead of replaying a partial document.
const HANDOFF_CODE_EVENT_MAX_CHARS = 45_000

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function deviceIcon(d: string) {
  const cls = 'size-3.5 shrink-0 text-muted-foreground'
  // role="img" makes the inline SVG's aria-label actually reachable by screen
  // readers — without it the device word silently disappears.
  if (d === 'phone') return <Smartphone className={cls} role="img" aria-label="phone" />
  if (d === 'tablet') return <Tablet className={cls} role="img" aria-label="tablet" />
  return <Monitor className={cls} role="img" aria-label="computer" />
}

function initials(name: string): string {
  const clean = name.trim()
  return clean ? clean.slice(0, 2).toUpperCase() : 'G'
}

// ---------------------------------------------------------------------------

export function SessionView({ session }: { session: SessionInfo }) {
  const navigate = usePlatform((s) => s.navigate)
  const setActiveSession = usePlatform((s) => s.setActiveSession)
  const addRecent = usePlatform((s) => s.addRecent)

  const app = getApp(session.appId)
  // Sessions are created under variant ids ('drop', 'video-call', …); the
  // panel and its config must switch on that raw id, while display copy
  // resolves to the merged tool ("Share").
  const rawId = session.appId
  /** The tool this session's appId belongs to — one code, every mode of it. */
  const toolId = resolveAppId(rawId) ?? rawId
  const variantInfo = getVariant(session.appId)

  const clientRef = useRef<RoomClient | null>(null)
  const [clientReady, setClientReady] = useState(false)
  const [profileName, setProfileName] = useState<string>('')
  const [device] = useState<DeviceType>(() => detectDevice())
  const [connState, setConnState] = useState<ConnState>('connecting')
  /** Seconds since the line dropped (while reconnecting/offline), for the honest dead-end. */
  const [downSeconds, setDownSeconds] = useState(0)
  const downSinceRef = useRef<number | null>(null)
  // True browser connectivity, separate from the relay link: the connection
  // banner must never claim "you lost your internet" while the machine is
  // online and only the relay is out of reach (hosted relays wake up, and
  // misconfigured deployments are a config problem, not a network problem).
  const [netOnline, setNetOnline] = useState(true)
  const [selfId, setSelfId] = useState('')
  const [participants, setParticipants] = useState<Participant[]>([])
  const [texts, setTexts] = useState<TextItem[]>([])
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [polls, setPolls] = useState<Poll[]>([])
  const [files, setFiles] = useState<RoomFile[]>([])
  const [initialStrokes, setInitialStrokes] = useState<Stroke[]>([])
  const [initialDoc, setInitialDoc] = useState<NoteDoc | null>(null)
  // Persisted app events (slides, captions, markup, checklist state…) for the
  // panels that rebuild their world from history — same late-joiner contract.
  const [initialEvents, setInitialEvents] = useState<AppEvent[]>([])
  // Canvas and Notepad take their initial content from the join snapshot via a
  // useState initializer, so they must only mount once the snapshot arrived —
  // otherwise late joiners render an empty surface.
  const [roomStateLoaded, setRoomStateLoaded] = useState(false)
  const [ended, setEnded] = useState<'closed' | 'expired' | null>(null)
  // Relay refused the join (not_found / expired / closed / …): the honest
  // dead-end panel below replaces the gate/spinner instead of one transient
  // toast leaving an eternal “Connecting…”.
  const [joinFailed, setJoinFailed] = useState<{ reason: string; message: string } | null>(null)
  const [owning, setOwning] = useState(false) // ending-session request in flight
  const [starting, setStarting] = useState(false) // new-session request in flight
  const sentIdsRef = useRef<Set<string>>(new Set())
  const wasConnectedRef = useRef(false)
  const pendingRejoinRef = useRef(false)
  const hadContentRef = useRef(false)
  // Retry queue: the originating File objects of this sender's failed transfers.
  // Files stay in memory until the transfer succeeds or the session view unmounts.
  const retrySourceRef = useRef<Map<string, { file: File; relPath?: string }>>(new Map())
  const replacingRef = useRef<Set<string>>(new Set())
  const retryingRef = useRef<Set<string>>(new Set())
  const [namePopoverOpen, setNamePopoverOpen] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [qrOpen, setQrOpen] = useState(false)
  const [title, setTitle] = useState<string | null>(session.title)
  const [titleOpen, setTitleOpen] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [savingTitle, setSavingTitle] = useState(false)

  // -------------------------------------------------- Q3 session-view UX state
  // Mirror of the connection state for closures that must not re-subscribe on
  // every flip (join/leave toast suppression while the banner is down).
  const connStateRef = useRef<ConnState>('connecting')
  // Degraded relay health (RoomClient 'degraded' local event). Rendered as an
  // honest banner above the connection banner while !ok; hidden again on ok.
  const [relayHealth, setRelayHealth] = useState<RelayHealth | null>(null)
  // Waiting room (classroom set): the host's pending roster, the gate switch
  // state, and this device's own pending/denied join state.
  const [waiting, setWaiting] = useState<PendingJoin[]>([])
  const [gateEnabled, setGateEnabled] = useState(false)
  const [waitPendingId, setWaitPendingId] = useState<string | null>(null)
  const waitPendingIdRef = useRef<string | null>(null)
  const [waitDenied, setWaitDenied] = useState<{ reason: string } | null>(null)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [hostQrOpen, setHostQrOpen] = useState(false)
  // Room state handoff (canvas / shared-docs / code-editor). The parsed file
  // lives in this tab's memory only; replay pushes it through the room's
  // normal write paths and clears the artifact afterwards.
  const [handoffImport, setHandoffImport] = useState<{ artifact: HandoffArtifact; trimmedStrokes: number } | null>(null)
  const [handoffError, setHandoffError] = useState<string | null>(null)
  const handoffInputRef = useRef<HTMLInputElement | null>(null)
  // The room code chip in the header — the clipboard fallback selects its
  // text when the browser refuses programmatic copy, so manual copy is one
  // keystroke instead of a re-type.
  const codeChipRef = useRef<HTMLSpanElement | null>(null)
  // Replay seeds: imported content reaches THIS device's panels through the
  // same snapshot-derived props the panels already re-seed from, while the
  // paced wire replay carries it to the relay and the other participants.
  // (The relay excludes the sender from draw:segment broadcasts, so replayed
  // strokes never double-apply here.)
  const handoffSeedStrokesRef = useRef<Stroke[]>([])
  const [handoffSeedStrokes, setHandoffSeedStrokes] = useState<Stroke[]>([])
  const [handoffSeedCodeEvent, setHandoffSeedCodeEvent] = useState<AppEvent | null>(null)
  const [handoffImportCount, setHandoffImportCount] = useState(0)
  // Latest doc/code revisions seen in the room — import replays ride on top
  // of them (doc:update conflicts back to the relay's truth and retries).
  const docRevRef = useRef(0)
  const codeRevRef = useRef(0)
  // Highest replay seq already applied (RoomClient 'replay' continuity
  // events) — strictly increasing application, duplicates dropped.
  const replaySeqRef = useRef(-1)

  // Expiry countdown (ticks every 30s).
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const expiredByTime = useMemo(
    () => new Date(session.expiresAt).getTime() <= now,
    [session.expiresAt, now],
  )
  useEffect(() => {
    if (expiredByTime && !ended) setEnded('expired')
  }, [expiredByTime, ended])

  const expiresIn = useMemo(() => {
    if (expiredByTime) return 'expired'
    const dur = intervalToDuration({
      start: now,
      end: new Date(session.expiresAt).getTime(),
    })
    const h = dur.hours ?? 0
    const m = dur.minutes ?? 0
    return h > 0 ? `${h} h ${m} min` : `${m} min`
  }, [expiredByTime, now, session.expiresAt])

  // ------------------------------------------------------ screen-reader announcer
  // One polite live region fed by short messages (~2s), announced from the
  // room handlers below: joins/leaves, polls, raised hands, incoming files,
  // webhook inbox arrivals and the end of the session.
  const [announcement, setAnnouncement] = useState('')
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const announce = useCallback((msg: string) => {
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current)
    setAnnouncement(msg)
    announceTimerRef.current = setTimeout(() => setAnnouncement(''), 2000)
  }, [])
  useEffect(
    () => () => {
      if (announceTimerRef.current) clearTimeout(announceTimerRef.current)
    },
    [],
  )
  // The ended screen carries role="alert" (announced on insertion); this
  // covers the instant before it mounts.
  useEffect(() => {
    if (ended) announce(ended === 'closed' ? 'This session was ended' : 'This session expired')
  }, [ended, announce])

  // ------------------------------------------------------------ idle presence
  // Hidden-tab detection (use-presence-idle) is only meaningful while the
  // room link is up; each change is pushed to the relay so other devices can
  // mark this participant "away — tab asleep".
  const idle = usePresenceIdle(connState === 'connected')
  useEffect(() => {
    if (connState !== 'connected') return
    clientRef.current?.emitIdle(idle)
  }, [idle, connState, clientReady])

  // ------------------------------------------------------------ relay wiring
  // Track the browser's real connectivity for honest banner copy.
  useEffect(() => {
    const update = () => setNetOnline(window.navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  useEffect(() => {
    const name = loadProfileName() || 'Guest'
    setProfileName(name)
    setNameDraft(name)
    sentIdsRef.current = new Set()
    // Kick the hosted relay's cold start the moment a session view opens —
    // by the time the person reads the room, the relay is usually awake.
    warmRelay()

    // The socket endpoint resolves before the client exists: build-time
    // inline first, then the runtime /api/relay-config answer, then the
    // sandbox gateway. Until it exists the calm gate holds the room.
    let disposed = false
    let client: RoomClient | null = null
    let offs: Array<() => void> = []
    // Announcer bookkeeping, per connection: the roster baseline for
    // join/leave diffs and the poll ids already seen in a snapshot.
    let prevParticipants: Participant[] = []
    const knownPollIds = new Set<string>()
    // Client ids already toasted as present — join/leave toasts fire once per
    // arrival/departure, never twice for the same client (and never while the
    // connection banner is down, so flappy networks stay toast-storm-free).
    const toastSeenClientIds = new Set<string>()

    // The one app-event dispatcher this view owns: raised hands and webhook
    // arrivals become announcements (the panels render their own visual
    // feedback from their own 'appevent' subscriptions). The RoomClient
    // 'replay' continuity path feeds the same function, so replayed events
    // follow exactly the dispatch live traffic uses.
    const applyAppEvent = (ev: AppEvent) => {
      if (ev.type === 'call:hand') {
        const s = (ev.payload ?? {}) as { raised?: boolean; pid?: string }
        if (!s.raised) return
        // payload.pid is client-supplied — kept for backward-compat reading
        // only; when it disagrees with the relay-stamped ev.from the event
        // is a spoofed hand and is ignored. (Replayed continuity events carry
        // no sender identity, so pid-less replays announce "Someone".)
        if (typeof s.pid === 'string' && s.pid && s.pid !== ev.from) return
        const who = prevParticipants.find((x) => x.id === ev.from)?.name ?? 'Someone'
        announce(`${who} raised a hand`)
      } else if (ev.type === 'webhook:in') {
        announce('New webhook received')
      } else if (ev.type === 'code:doc') {
        // Keep the room's latest code revision on file — handoff imports for
        // the code editor replay on top of it.
        const p = (ev.payload ?? {}) as { rev?: number }
        if (typeof p.rev === 'number' && p.rev > codeRevRef.current) codeRevRef.current = p.rev
      }
    }

    void (async () => {
      const relayUrl = await resolveRelayUrl()
      if (disposed) return
      client = new RoomClient(session.code, { name, device }, relayUrl || undefined)
      clientRef.current = client
      setClientReady(true)

      offs = [
      client.on('conn', (s) => {
        const state = s as ConnState
        connStateRef.current = state
        setConnState(state)
        if (state === 'connected') {
          wasConnectedRef.current = true
          downSinceRef.current = null
          setDownSeconds(0)
        } else if ((state === 'reconnecting' || state === 'offline') && wasConnectedRef.current) {
          pendingRejoinRef.current = true
          downSinceRef.current ??= Date.now()
        }
      }),
      client.on('state', (snap) => {
        const s = snap as RoomSnapshot
        // A snapshot only arrives after a successful join — any earlier
        // failed join is resolved now.
        setJoinFailed(null)
        setSelfId(s.selfId)
        setParticipants(s.participants)
        setTexts(s.texts)
        setChat(s.chat)
        setPolls(s.polls)
        setInitialStrokes(s.strokes)
        setInitialDoc(s.doc ?? null)
        setInitialEvents(Array.isArray(s.appEvents) ? s.appEvents : [])
        setRoomStateLoaded(true)
        prevParticipants = s.participants
        knownPollIds.clear()
        for (const p of s.polls) knownPollIds.add(p.id)
        // Waiting-room + gate state rides the snapshot (host-facing fields;
        // guests simply never receive them). A snapshot only lands after a
        // successful join, so being admitted also clears the pending and
        // denied cards here.
        if (s.gate) setGateEnabled(Boolean(s.gate.enabled))
        if (Array.isArray(s.waiting)) setWaiting(s.waiting)
        waitPendingIdRef.current = null
        setWaitPendingId(null)
        setWaitDenied(null)
        // Fresh truth for handoff replay bookkeeping.
        docRevRef.current = s.doc?.rev ?? 0
        for (const ev of Array.isArray(s.appEvents) ? s.appEvents : []) {
          if (ev.type === 'code:doc') {
            const p = (ev.payload ?? null) as { rev?: number } | null
            if (p && typeof p.rev === 'number' && p.rev > codeRevRef.current) codeRevRef.current = p.rev
          }
        }
        // Session titles sync: a device that joins (or rejoins) reads the
        // current title straight from the snapshot.
        if (s.title !== undefined) setTitle(s.title)
        // Honest reconnection feedback: if the relay restarted during the
        // outage, the fresh snapshot is empty and previously shared items are
        // gone — say so plainly instead of claiming everything "restored".
        if (pendingRejoinRef.current) {
          pendingRejoinRef.current = false
          const wiped =
            s.texts.length === 0 &&
            s.chat.length === 0 &&
            s.strokes.length === 0 &&
            s.files.length === 0 &&
            (Array.isArray(s.appEvents) ? s.appEvents.length : 0) === 0
          if (hadContentRef.current && wiped) {
            toast.info(
              'Back online. The session relay restarted during the outage, so everything shared before it is gone. Sessions are ephemeral by design.',
              { duration: 8000 },
            )
          } else {
            toast.success('Back online, the session has been restored.')
          }
        }
        const myClientId = getClientId()
        // Snapshot files map to per-file rows. Fat snapshots carry full chunk
        // arrays; lean snapshots (this client joined with leanFiles: true)
        // carry metadata plus `receivedBytes` only — those rows render as
        // "Ready to download" and pull their chunks on demand via pullFile.
        // Rows for files still mid-transfer adopt live file:chunk broadcasts
        // through the same chunks ledger either way.
        setFiles(
          s.files.map(
            (
              f: FileMeta & {
                chunks?: (string | null)[]
                /** Lean snapshots: payload bytes the relay already stores. */
                receivedBytes?: number
              },
            ) => ({
              ...f,
              chunks: f.chunks ?? new Array(f.chunkCount).fill(null),
              received: (f.chunks ?? []).filter(Boolean).length,
              mine: f.ownerId ? f.ownerId === myClientId : f.from === name && f.device === device,
            }),
          ),
        )
      }),
      client.on('joinerror', (r) => {
        const reason = String(r)
        const message =
          reason === 'not_found'
            ? 'No room with that code'
            : reason === 'expired'
              ? 'That session expired'
              : reason === 'closed'
                ? 'The session was ended'
                : reason === 'timeout'
                  ? 'The session took too long to answer'
                  : 'Could not join the session room'
        // The relay re-fires this on every auto-retry, so keep the state
        // object stable while the reason is unchanged.
        setJoinFailed((prev) => (prev && prev.reason === reason ? prev : { reason, message }))
        // A definitive refusal (ended / expired / unknown code) never heals by
        // retrying — the relay answers every reconnect with the same refusal,
        // so stop the background rejoin storm. stopReconnecting() keeps the
        // client usable, so the dead-end's "Try again" still dials manually.
        // Transient errors (timeouts, network) keep the normal auto-reconnect.
        if (reason === 'not_found' || reason === 'expired' || reason === 'closed') {
          clientRef.current?.stopReconnecting()
        }
      }),
      client.on('presence', (p) => {
        const pp = p as { participants: Participant[] }
        const next = pp.participants
        // Announce joins/leaves by diffing against the last known roster
        // (skipped until the first snapshot gives us a baseline).
        if (prevParticipants.length > 0) {
          const prevIds = new Set(prevParticipants.map((x) => x.id))
          const nextIds = new Set(next.map((x) => x.id))
          // Visual join/leave toasts ride alongside the announcements — but
          // they stay quiet while the connection banner is down (reconnecting
          // /offline): a flappy network would otherwise toast every roster
          // churn twice. The seen-set dedupes by client so a tab that joins
          // and leaves repeatedly in one session still toasts per arrival.
          const quiet = connStateRef.current === 'reconnecting' || connStateRef.current === 'offline'
          const joinedNames: string[] = []
          const leftNames: string[] = []
          for (const x of next) {
            if (!prevIds.has(x.id)) {
              announce(`${x.name} joined`)
              if (!quiet && !toastSeenClientIds.has(x.id)) {
                toastSeenClientIds.add(x.id)
                joinedNames.push(x.name)
              }
            }
          }
          for (const x of prevParticipants) {
            if (!nextIds.has(x.id)) {
              announce(`${x.name} left`)
              // Only toast a departure for someone whose arrival was toasted;
              // quiet-joiners leave quietly too, keeping the pair honest.
              if (toastSeenClientIds.delete(x.id) && !quiet) leftNames.push(x.name)
            }
          }
          // Idle transitions for people present on both sides — the roster
          // marks a hidden tab "asleep"; announce the flip in both directions.
          const prevById = new Map(prevParticipants.map((x) => [x.id, x]))
          for (const x of next) {
            const before = prevById.get(x.id)
            if (!before) continue
            if (Boolean(x.idle) !== Boolean(before.idle)) {
              announce(x.idle ? `${x.name}'s tab went to sleep` : `${x.name} is back`)
            }
          }
          if (joinedNames.length > 0) toast(`${joinedNames.join(', ')} joined the room`)
          if (leftNames.length > 0) toast(`${leftNames.join(', ')} left`)
        }
        prevParticipants = next
        setParticipants(next)
      }),
      client.on('text', (t) => setTexts((prev) => [...prev, t as TextItem].slice(-TEXTS_CAP))),
      client.on('textcleared', () => setTexts([])),
      client.on('chat', (m) => setChat((prev) => [...prev, m as ChatMsg].slice(-CHAT_CAP))),
      client.on('poll', (p) => {
        const poll = p as Poll
        // Announce only genuinely new polls — vote updates reuse the same id.
        if (!knownPollIds.has(poll.id)) {
          knownPollIds.add(poll.id)
          announce(`New poll: ${poll.question}`)
        }
        setPolls((prev) => {
          const idx = prev.findIndex((x) => x.id === poll.id)
          if (idx === -1) return [...prev, poll]
          const next = [...prev]
          next[idx] = poll
          return next
        })
      }),
      client.on('filenew', (f) => {
        const meta = f as FileMeta
        const myClientId = getClientId()
        const mine = meta.ownerId ? meta.ownerId === myClientId : false
        if (!mine) announce(`${meta.name} received`)
        setFiles((prev) =>
          prev.some((x) => x.fileId === meta.fileId)
            ? prev
            : [
                ...prev,
                {
                  ...meta,
                  chunks: new Array(meta.chunkCount).fill(null),
                  received: 0,
                  mine,
                },
              ],
        )
      }),
      client.on('filechunk', (c) => {
        const { fileId, index, data } = c as { fileId: string; index: number; data: string }
        setFiles((prev) =>
          prev.map((f) => {
            if (f.fileId !== fileId) return f
            if (f.chunks[index] != null) return f
            const chunks = [...f.chunks]
            chunks[index] = data
            return { ...f, chunks, received: f.received + 1 }
          }),
        )
      }),
      client.on('filecomplete', (c) => {
        const { fileId } = c as { fileId: string }
        setFiles((prev) => prev.map((f) => (f.fileId === fileId ? { ...f, complete: true } : f)))
      }),
      client.on('fileremoved', (c) => {
        const { fileId } = c as { fileId: string }
        // A retry re-sends the same fileId: the removal is ours, the row stays.
        if (replacingRef.current.has(fileId)) {
          replacingRef.current.delete(fileId)
          return
        }
        setFiles((prev) => prev.filter((f) => f.fileId !== fileId))
      }),
      client.on('closed', () => setEnded('closed')),
      client.on('title', (p) => {
        // Another device renamed the session — mirror it here (header + this
        // device's recents entry), no reload needed.
        const { title } = p as { title: string | null }
        setTitle(title)
        addRecent({
          code: session.code,
          appId: session.appId,
          title,
          createdAt: session.createdAt,
          expiresAt: session.expiresAt,
        })
      }),
      client.on('degraded', (h) => {
        // Relay-reported health (store write failures, memory pressure,
        // rate-limit storms). Banner above the connection banner while !ok;
        // an ok:true report clears it again.
        setRelayHealth(h as RelayHealth)
      }),
      client.on('gate', (g) => {
        // Authoritative gate state (own change, another device's, or a fresh
        // snapshot) — keeps the host's switch honest without guessing.
        setGateEnabled(Boolean((g as { enabled?: boolean }).enabled))
      }),
      client.on('wait', (w) => {
        // Host-facing roster of pending joiners, as deltas. A 'left' for this
        // device's own waitId also clears the pending card.
        const payload = (w ?? {}) as { event?: 'new' | 'left'; participant?: PendingJoin; waitId?: string }
        if (payload.event === 'new' && payload.participant) {
          const joiner = payload.participant
          setWaiting((prev) => (prev.some((x) => x.waitId === joiner.waitId) ? prev : [...prev, joiner]))
          announce(`${joiner.name} is waiting to join`)
        } else if (payload.event === 'left' && typeof payload.waitId === 'string') {
          const gone = payload.waitId
          setWaiting((prev) => prev.filter((x) => x.waitId !== gone))
          if (gone === waitPendingIdRef.current) {
            waitPendingIdRef.current = null
            setWaitPendingId(null)
          }
        }
      }),
      client.on('pending', (p) => {
        // This device's join is held by the waiting room — show the honest
        // waiting card until the admit lands (a snapshot follows it).
        const waitId = (p as { waitId?: string }).waitId || 'pending'
        waitPendingIdRef.current = waitId
        setWaitPendingId(waitId)
      }),
      client.on('waitdenied', (p) => {
        const reason = String((p as { reason?: string }).reason ?? '')
        waitPendingIdRef.current = null
        setWaitPendingId(null)
        setWaitDenied({ reason })
      }),
      client.on('reconnected', () => {
        // A rejoin that reached a room means this device is not waiting in a
        // gate — clear the pending card alongside the snapshot path.
        waitPendingIdRef.current = null
        setWaitPendingId(null)
      }),
      client.on('replay', (r) => {
        // Volatile continuity events buffered by the relay across a
        // reconnect (pointer, present, browse, call, caption state). Applied
        // strictly-increasing by seq, deduped here, through the SAME
        // dispatcher live app:event traffic uses — a tunnel flip restores
        // the room's continuity instead of dropping it. The relay's ring
        // wraps each sanitized app:event envelope as ReplayEvent
        // {seq, type: 'app:event', payload: envelope} — unwrap it so the
        // dispatch sees the inner app event's real type (flat entries, if an
        // older relay sends them, pass through unchanged).
        const { events } = (r ?? {}) as { events?: ReplayEvent[] }
        if (!Array.isArray(events)) return
        for (const ev of events) {
          if (!ev || typeof ev.seq !== 'number' || ev.seq <= replaySeqRef.current) continue
          replaySeqRef.current = ev.seq
          const envelope =
            ev.type === 'app:event' && typeof ev.payload === 'object' && ev.payload !== null
              ? (ev.payload as Record<string, unknown>)
              : (ev as unknown as Record<string, unknown>)
          applyAppEvent({
            from: typeof envelope.from === 'string' ? envelope.from : '',
            name: typeof envelope.name === 'string' ? envelope.name : '',
            device: typeof envelope.device === 'string' ? envelope.device : '',
            type: typeof envelope.type === 'string' ? envelope.type : '',
            payload: envelope.payload ?? null,
            at: typeof envelope.at === 'string' ? envelope.at : '',
          })
        }
      }),
      client.on('doc', (d) => {
        // Track the room's latest note revision for handoff doc replay.
        const rev = (d as NoteDoc | null)?.rev
        if (typeof rev === 'number' && rev > docRevRef.current) docRevRef.current = rev
      }),
      client.on('appevent', (raw) => {
        applyAppEvent(raw as AppEvent)
      }),
      ]
    })()

    return () => {
      disposed = true
      offs.forEach((off) => off())
      client?.disconnect()
      clientRef.current = null
    }
    // session.code keys the connection; appId/createdAt/expiresAt never change
    // for a given code, and addRecent/announce are stable identities.
  }, [session.code, session.appId, session.createdAt, session.expiresAt, device, addRecent, announce])

  // When the session ends (a participant closed it, or the expiry ticker
  // fired) the dead-end screen below replaces this workspace — but the socket
  // used to stay connected, keeping this device in the room so the room never
  // empties and the relay cannot sweep it. Disconnect on the transition,
  // through the same cleanup path the unmount effect above uses.
  useEffect(() => {
    if (!ended) return
    const client = clientRef.current
    if (!client) return
    client.disconnect()
    clientRef.current = null
  }, [ended])

  // Remember whether this session ever held anything, so a post-reconnect
  // empty snapshot can be reported honestly ("relay restarted") vs "restored".
  useEffect(() => {
    if (texts.length > 0 || files.length > 0) hadContentRef.current = true
  }, [texts, files])

  // While the line is down, keep an honest clock: after 90 seconds the banner
  // escalates from "reconnecting…" to actionable options (dial again / new
  // session) instead of spinning forever — the user's explicit requirement.
  useEffect(() => {
    if (connState !== 'reconnecting' && connState !== 'offline') {
      setDownSeconds(0)
      return
    }
    const tick = () => {
      setDownSeconds(downSinceRef.current ? Math.floor((Date.now() - downSinceRef.current) / 1000) : 0)
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [connState])

  // Files with a purpose `slot` (presentation slides) are managed by their own
  // tool — keep them out of the general file lists (the Share tool panels).
  const panelFiles = useMemo(() => files.filter((f) => f.slot !== 'presentation'), [files])

  // ------------------------------------------------------------- session actions
  const sendText = useCallback(
    async (content: string) => {
      const client = clientRef.current
      if (!client) return
      const id = uid()
      sentIdsRef.current.add(id)
      // Echo-dedupe set can only shrink on the relay side — keep it bounded by
      // dropping the oldest ids once it outgrows the cap (insertion order).
      if (sentIdsRef.current.size > SENT_IDS_CAP) {
        sentIdsRef.current = new Set([...sentIdsRef.current].slice(-SENT_IDS_CAP))
      }
      try {
        await client.sendText(id, content)
      } catch (err) {
        sentIdsRef.current.delete(id)
        throw err
      }
    },
    [],
  )

  const clearTexts = useCallback(async () => {
    const client = clientRef.current
    if (!client) return
    try {
      await client.clearTexts()
    } catch (err) {
      toast.error(humanError(err, 'Could not clear.'))
    }
  }, [])

  const sendFiles = useCallback(
    async (input: FileList | File[] | { file: File; relPath?: string }[]) => {
      const client = clientRef.current
      if (!client) return
      // Normalize: both plain files and folder items become {file, relPath}.
      const items = Array.from(input as ArrayLike<unknown>).map((raw) => {
        if (raw instanceof File) {
          const rp = (raw as File & { webkitRelativePath?: string }).webkitRelativePath
          return { file: raw, relPath: rp && rp.includes('/') ? rp : undefined }
        }
        return raw as { file: File; relPath?: string }
      })
      for (const { file, relPath } of items) {
        if (file.size > 50 * 1024 * 1024) {
          toast.error(`“${file.name}” is over the 50 MB per-file limit.`)
          continue
        }
        const fileId = uid()
        const chunkCount = Math.max(1, Math.ceil(file.size / CHUNK_SIZE))
        retrySourceRef.current.set(fileId, { file, relPath })
        setFiles((prev) => [
          ...prev,
          {
            fileId,
            name: file.name,
            relPath,
            ownerId: getClientId(),
            size: file.size,
            type: file.type || 'application/octet-stream',
            chunkCount,
            complete: false,
            from: profileName,
            device,
            at: new Date().toISOString(),
            chunks: new Array(chunkCount).fill(null),
            received: 0,
            mine: true,
            sendProgress: 0,
          },
        ])
        try {
          await client.sendFile(
            file,
            fileId,
            (sent, total) => {
              setFiles((prev) =>
                prev.map((f) => (f.fileId === fileId ? { ...f, sendProgress: sent / total } : f)),
              )
            },
            relPath,
          )
          setFiles((prev) => prev.map((f) => (f.fileId === fileId ? { ...f, complete: true } : f)))
          retrySourceRef.current.delete(fileId)
        } catch (err) {
          setFiles((prev) =>
            prev.map((f) =>
              f.fileId === fileId
                ? { ...f, error: err instanceof Error ? err.message : 'Transfer failed' }
                : f,
            ),
          )
        }
      }
    },
    [profileName, device],
  )

  const removeFile = useCallback(async (fileId: string) => {
    const client = clientRef.current
    if (!client) return
    try {
      await client.removeFile(fileId)
      // Only the relay's own 'fileremoved' broadcast (sent to every socket,
      // sender included) drops the row — never filter locally on a failure.
    } catch (err) {
      // The relay can refuse the removal (reconnecting, quota); surface its
      // message instead of silently doing nothing.
      toast.error(humanError(err, 'Could not remove the file — the room may be reconnecting'))
    }
  }, [])

  // Pull the stored chunks of a lean-snapshot row ("Ready to download") into
  // this device. RoomClient.pullFile loops acked file:pull requests; the
  // batches arrive as regular file:chunk events and merge through the same
  // handler live transfers use, so the row's progress is driven twice over:
  // by the filechunk merger (incremental) and by onProgress (absolute count
  // from the client's chunk ledger — they always agree). Errors land on the
  // row like transfer errors do; the row keeps its Download trigger so the
  // pull can be retried from there.
  const pullFile = useCallback(async (fileId: string) => {
    const client = clientRef.current
    if (!client) return
    try {
      const res = await client.pullFile(fileId, (received) => {
        setFiles((prev) => prev.map((f) => (f.fileId === fileId ? { ...f, received } : f)))
      })
      if (res.complete) {
        setFiles((prev) =>
          prev.map((f) => (f.fileId === fileId ? { ...f, complete: true, error: undefined } : f)),
        )
      }
      // complete === false: the sender is still uploading — the row stays on
      // its live progress; the download can be asked again once it lands.
    } catch (err) {
      const message = humanError(err, 'Could not download the file.')
      setFiles((prev) => prev.map((f) => (f.fileId === fileId ? { ...f, error: message } : f)))
      toast.error(message)
    }
  }, [])

  // Retry a failed outgoing transfer from the queue. The relay's file:remove
  // first frees the room quota the failed entry still holds, then the same
  // fileId goes out again (file:start resets the entry on every device).
  const retryFile = useCallback(async (fileId: string) => {
    const client = clientRef.current
    const src = retrySourceRef.current.get(fileId)
    if (!client || !src || retryingRef.current.has(fileId)) return
    retryingRef.current.add(fileId)
    const { file, relPath } = src
    setFiles((prev) =>
      prev.map((f) =>
        f.fileId === fileId
          ? {
              ...f,
              error: undefined,
              sendProgress: 0,
              received: 0,
              chunks: new Array(f.chunkCount).fill(null),
            }
          : f,
      ),
    )
    try {
      replacingRef.current.add(fileId)
      await client.removeFile(fileId).catch(() => undefined)
      await client.sendFile(
        file,
        fileId,
        (sent, total) => {
          setFiles((prev) =>
            prev.map((f) => (f.fileId === fileId ? { ...f, sendProgress: sent / total } : f)),
          )
        },
        relPath,
      )
      setFiles((prev) => prev.map((f) => (f.fileId === fileId ? { ...f, complete: true, error: undefined } : f)))
      retrySourceRef.current.delete(fileId)
      toast.success(`“${file.name}” sent.`)
    } catch (err) {
      setFiles((prev) =>
        prev.map((f) =>
          f.fileId === fileId
            ? { ...f, error: err instanceof Error ? err.message : 'Transfer failed' }
            : f,
        ),
      )
      toast.error(`“${file.name}” failed again. Keep the tab open and try once more.`)
    } finally {
      replacingRef.current.delete(fileId)
      retryingRef.current.delete(fileId)
    }
  }, [])

  // Drain the queue: retry every failed transfer that originated here.
  const retryFailedFiles = useCallback(async () => {
    const failed = files.filter((f) => f.error && f.mine).map((f) => f.fileId)
    for (const fileId of failed) {
      await retryFile(fileId)
    }
  }, [files, retryFile])

  // ------------------------------------------------------- host room controls
  // The Q3 client controls are fire-and-forget with an ack callback — the
  // relay answers {ok:false, reason} for non-hosts, and no throw is possible,
  // so all error surfacing happens through the callback.
  const admitPending = useCallback((waitId: string, name: string, admit: boolean) => {
    const client = clientRef.current
    if (!client) return
    client.decideWaiting(waitId, admit, (res) => {
      if (!res.ok) toast.error(res.error || (admit ? 'Could not admit them.' : 'Could not deny them.'))
      else announce(admit ? `${name} admitted` : `${name} denied`)
      // Success settles through the 'wait' delta events; nothing else to do.
    })
  }, [announce])

  const toggleGate = useCallback((next: boolean) => {
    const client = clientRef.current
    if (!client) return
    // Optimistic — the relay's own 'gate' event (and snapshot) keeps the
    // switch honest; a refusal rolls the flip back.
    setGateEnabled(next)
    client.setGate(next, (res) => {
      if (!res.ok) {
        setGateEnabled(!next)
        toast.error(res.error || 'Could not change the waiting room.')
      }
    })
  }, [])

  const muteEveryone = useCallback(() => {
    const client = clientRef.current
    if (!client) return
    client.muteAll((res) => {
      if (res.ok) toast.success('Mute-all sent.')
      else toast.error(res.error || 'Could not send mute-all.')
    })
  }, [])

  // ---------------------------------------------------------- room handoff
  // Which handoff flavor this session can export/import (canvas /
  // shared-docs / code-editor), or null for every other app.
  const handoffApp: HandoffApp | null =
    rawId === 'canvas' ? 'canvas' : rawId === 'shared-docs' ? 'shared-docs' : rawId === 'code-editor' ? 'code-editor' : null

  const exportRoomState = useCallback(() => {
    if (!handoffApp) return
    // Built from the same in-memory sources the snapshot re-seeds the panels
    // from (initialStrokes / initialDoc / initialEvents) plus this device's
    // live text list. Honest boundary: strokes or doc edits made after the
    // last snapshot live in the panels, not here — the next rejoin refreshes
    // them into this state.
    const parts: {
      strokes?: unknown[]
      doc?: { content: string; rev?: number }
      code?: { content: string; lang?: string; rev?: number }
      texts?: unknown[]
    } = { texts }
    if (handoffApp === 'canvas') parts.strokes = initialStrokes
    if (handoffApp === 'shared-docs' && initialDoc) {
      parts.doc = { content: initialDoc.content, rev: initialDoc.rev }
    }
    if (handoffApp === 'code-editor') {
      const docs = initialEvents.filter((e) => e.type === 'code:doc')
      const last = docs.length > 0 ? docs[docs.length - 1] : null
      const p = (last?.payload ?? null) as { content?: string; lang?: string; rev?: number } | null
      if (p && typeof p.content === 'string') {
        parts.code = {
          content: p.content,
          ...(typeof p.lang === 'string' ? { lang: p.lang } : {}),
          ...(typeof p.rev === 'number' ? { rev: p.rev } : {}),
        }
      }
    }
    const { artifact } = buildHandoff(handoffApp, parts, session.code)
    const blob = new Blob([JSON.stringify(artifact)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = handoffFilename(handoffApp, session.code)
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Exported. Your file — nothing stored on the relay.')
  }, [handoffApp, texts, initialStrokes, initialDoc, initialEvents, session.code])

  const onHandoffFile = useCallback(
    async (file: File | undefined) => {
      setHandoffError(null)
      if (!file) return
      try {
        const { artifact, trimmed } = await parseHandoff(file)
        if (handoffApp && artifact.app !== handoffApp) {
          setHandoffError(
            `This file was exported from a ${artifact.app} session — it cannot be opened in a ${handoffApp} session.`,
          )
          return
        }
        if ((trimmed.strokes ?? 0) > 0) {
          toast.info(`The file held more than 1500 strokes — only the most recent 1500 will be replayed.`)
        }
        setHandoffImport({ artifact, trimmedStrokes: trimmed.strokes ?? 0 })
      } catch (err) {
        setHandoffError(err instanceof Error ? err.message : 'That file could not be read as a handoff.')
      }
    },
    [handoffApp],
  )

  // Replay an imported handoff once the room is actually joined. Canvas
  // strokes are relabeled with fresh ids and pushed through the exact path
  // live drawing uses (client.sendDrawSegment) at ~80% of the relay's draw
  // bucket refill; the doc goes through the editor's sendDoc (conflict-aware)
  // and the code doc through the editor's code:doc app event. The parsed
  // artifact is dropped once the replay has been kicked off.
  const lastReplayedArtifactRef = useRef<HandoffArtifact | null>(null)
  useEffect(() => {
    const artifact = handoffImport?.artifact
    if (!artifact || !roomStateLoaded) return
    if (lastReplayedArtifactRef.current === artifact) return
    lastReplayedArtifactRef.current = artifact
    const client = clientRef.current
    if (!client) return

    void (async () => {
      try {
        if (artifact.app === 'canvas') {
          const raw = Array.isArray(artifact.state.strokes) ? artifact.state.strokes : []
          const strokes = raw.filter(
            (s): s is Stroke =>
              typeof s === 'object' &&
              s !== null &&
              Array.isArray((s as { points?: unknown }).points),
          )
          if (strokes.length === 0) {
            toast.info('The file carried no strokes to replay.')
            return
          }
          // Fresh stroke ids: a collision with an existing board stroke would
          // merge points into it instead of adding a drawing. The relay
          // excludes the sender from draw:segment broadcasts, so replaying
          // never double-applies on this device — the board here is seeded
          // below (the same snapshot path panels re-seed from), while peers
          // receive the paced broadcast.
          const relabeled: Stroke[] = strokes.map((s) => ({
            ...(s as Stroke),
            strokeId: uid(),
            ownerId: '',
          }))
          handoffSeedStrokesRef.current = [...handoffSeedStrokesRef.current, ...relabeled]
          setHandoffSeedStrokes(handoffSeedStrokesRef.current)
          setHandoffImportCount((n) => n + 1)
          const progressId = 'handoff-replay'
          toast.loading(`Replaying your board… ${relabeled.length} strokes left`, {
            id: progressId,
            duration: Infinity,
          })
          let sent = 0
          for (const stroke of relabeled) {
            // Never buffer into a dead socket: wait (bounded) for the line,
            // then keep pacing. Gives up honestly if it never comes back —
            // strokes already sent stay on the relay.
            let guard = 0
            while (!client.socket.connected && guard < 240) {
              await new Promise((r) => setTimeout(r, 250))
              guard += 1
            }
            if (!client.socket.connected) {
              throw new Error(
                'The connection dropped during the replay, so the board may be incomplete.',
              )
            }
            client.sendDrawSegment(stroke)
            sent += 1
            if (sent < relabeled.length) {
              toast.loading(`Replaying your board… ${relabeled.length - sent} strokes left`, {
                id: progressId,
                duration: Infinity,
              })
              await new Promise((r) => setTimeout(r, HANDOFF_STROKE_INTERVAL_MS))
            }
          }
          toast.success(`Imported ${sent} strokes.`, { id: progressId, duration: 6000 })
        } else if (artifact.app === 'shared-docs' && artifact.state.doc) {
          const content = artifact.state.doc.content
          let baseRev = docRevRef.current
          let ok = false
          let lastError = ''
          for (let attempt = 0; attempt < 5; attempt++) {
            const res = await client.sendDoc(content, baseRev)
            if (res.ok) {
              ok = true
              break
            }
            if (res.conflict && res.doc) {
              // Someone wrote while we were importing — ride on their rev.
              baseRev = res.doc.rev
              continue
            }
            lastError = typeof res.error === 'string' && res.error ? res.error : ''
            break
          }
          if (ok) toast.success('Imported the document.')
          else toast.error(lastError || 'Could not import the document — try again once the room settles.')
        } else if (artifact.app === 'code-editor' && artifact.state.code) {
          const { content } = artifact.state.code
          const lang = artifact.state.code.lang
          if (content.length > HANDOFF_CODE_EVENT_MAX_CHARS) {
            toast.error(
              'The relay caps a single code document at 48 KB, and this file holds more — trim it and export again.',
            )
            return
          }
          const rev = codeRevRef.current + 1
          await client.sendAppEvent(
            'code:doc',
            { content, lang: typeof lang === 'string' ? lang : 'javascript', rev },
            { persist: true },
          )
          // Seed THIS device's editor through the same snapshot-events prop it
          // rebuilds from — its live path ignores the sender's own echo.
          setHandoffSeedCodeEvent({
            from: selfId,
            name: profileName,
            device,
            type: 'code:doc',
            payload: { content, lang, rev },
            at: new Date().toISOString(),
          })
          toast.success('Imported the document.')
        }
      } catch (err) {
        toast.error(humanError(err, 'Could not import this handoff.'))
      } finally {
        // The parsed artifact is consumed — only the derived seeds stay.
        setHandoffImport(null)
      }
    })()
  }, [handoffImport, roomStateLoaded, selfId, profileName, device])

  const endSession = useCallback(async () => {
    setOwning(true)
    try {
      await closeSession(session.code)
      setEnded('closed')
    } catch (err) {
      toast.error(humanError(err, 'Could not end the session.'))
    } finally {
      setOwning(false)
    }
  }, [session.code])

  const leave = useCallback(() => {
    navigate(app ? { name: 'app', appId: app.id } : { name: 'home' })
  }, [navigate, app])

  const applyName = useCallback(() => {
    const name = nameDraft.trim().slice(0, 24) || 'Guest'
    setProfileName(name)
    saveProfileName(name === 'Guest' ? '' : name)
    clientRef.current?.rename(name)
    setNamePopoverOpen(false)
  }, [nameDraft])

  // Save (or clear) the optional session title — cosmetic metadata shown in
  // My Sessions and on this device only for recents; stored on the session row.
  const saveTitle = useCallback(
    async (next: string) => {
      setSavingTitle(true)
      try {
        const updated = await renameSession(session.code, next)
        setTitle(updated.title)
        setActiveSession(updated)
        addRecent({
          code: updated.code,
          appId: updated.appId,
          title: updated.title,
          createdAt: updated.createdAt,
          expiresAt: updated.expiresAt,
        })
        setTitleOpen(false)
        toast.success(updated.title ? 'Session title saved.' : 'Session title removed.')
      } catch (err) {
        toast.error(humanError(err, 'Could not save the title.'))
      } finally {
        setSavingTitle(false)
      }
    },
    [session.code, setActiveSession, addRecent],
  )

  // Clipboard fallback: when the browser refuses programmatic copy, put the
  // code under the selection so "copy manually" is one keystroke (Ctrl/Cmd-C)
  // instead of a re-type. A Range selection over the chip survives even when
  // the Share popover is covering it.
  function selectSessionCode() {
    const el = codeChipRef.current
    if (!el) return
    try {
      const range = document.createRange()
      range.selectNodeContents(el)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
    } catch {
      // Selection is best-effort; the toast copy is still honest.
    }
  }

  function copyText(value: string, label: string) {
    navigator.clipboard
      .writeText(value)
      .then(() => toast.success(`${label} copied.`))
      .catch(() => {
        if (value === session.code) selectSessionCode()
        toast.error('Your browser blocked clipboard access, copy manually instead.')
      })
  }

  // Handoff seeds merge into the same snapshot-derived props the panels
  // re-seed from. The canvas key flips on each import so the board remounts
  // with the imported strokes seeded (its strokesRef only reads the prop at
  // mount); the notepad editor rebuilds from a changed events array.
  const canvasSeed = useMemo(
    () => (handoffSeedStrokes.length > 0 ? [...initialStrokes, ...handoffSeedStrokes] : initialStrokes),
    [initialStrokes, handoffSeedStrokes],
  )
  const notepadSeedEvents = useMemo(
    () => (handoffSeedCodeEvent ? [...initialEvents, handoffSeedCodeEvent] : initialEvents),
    [initialEvents, handoffSeedCodeEvent],
  )

  // ------------------------------------------------------------------ render
  if (!app) return null

  const code = formatCode(session.code)
  const url = joinUrl(session.code)
  // Host convention: the first participant in the roster is the room's owner.
  const isHost = participants[0]?.id === selfId
  // Relay health reasons in plain words; unknown codes keep their raw form
  // rather than being guessed at.
  const degradedSentence = (relayHealth?.reasons ?? [])
    .map((r) => DEGRADED_REASON_COPY[r] ?? `The relay reports "${r}"`)
    .join('. ')
  const preJoin = !clientReady || ((rawId === 'canvas' || resolveAppId(rawId) === 'notepad') && !roomStateLoaded)

  if (ended) {
    return (
      <div role="alert" className="mx-auto max-w-xl px-4 py-16 sm:py-24 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border bg-muted/50 text-muted-foreground">
          <Timer className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
          {ended === 'closed' ? 'This session was ended' : 'This session expired'}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Everything inside it (text, files, boards and chats) has been discarded. Starting a
          new session takes one click.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Button
            disabled={starting}
            onClick={async () => {
              // Busy guard: a double-click must not create two sessions.
              if (starting) return
              setStarting(true)
              try {
                const { createSession } = await import('@/lib/api')
                const fresh = await createSession(session.appId)
                setActiveSession(fresh)
                addRecent({
                  code: fresh.code,
                  appId: fresh.appId,
                  title: fresh.title,
                  createdAt: fresh.createdAt,
                  expiresAt: fresh.expiresAt,
                })
                navigate({ name: 'session', code: fresh.code })
              } catch {
                toast.error('Could not create a new session.')
              } finally {
                setStarting(false)
              }
            }}
          >
            Start a new session
          </Button>
          <Button variant="outline" onClick={() => navigate({ name: 'app', appId: app.id })}>
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to {app.name}
          </Button>
        </div>
      </div>
    )
  }

  const connMeta: Record<ConnState, { label: string; className: string; icon: React.ReactNode }> = {
    connecting: { label: 'Connecting…', className: 'bg-muted text-muted-foreground', icon: <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> },
    connected: {
      label: 'Connected',
      className: 'bg-primary/10 text-primary',
      icon: (
        <span className="relative flex size-2.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-40" />
          <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
        </span>
      ),
    },
    reconnecting: { label: 'Reconnecting…', className: 'bg-warning/15 text-warning-foreground', icon: <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" /> },
    offline: {
      label: netOnline ? 'Relay unreachable' : 'Offline',
      className: 'bg-destructive/10 text-destructive',
      icon: <WifiOff className="size-3.5" aria-hidden="true" />,
    },
    closed: { label: 'Disconnected', className: 'bg-destructive/10 text-destructive', icon: <WifiOff className="size-3.5" aria-hidden="true" /> },
  }
  const conn = connMeta[connState]

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      {/* screen-reader announcer: one polite region for room happenings */}
      <p aria-live="polite" role="status" className="sr-only">{announcement}</p>
      {/* ------------------------------------------------------------ header */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-1 h-11 gap-1.5 text-muted-foreground sm:h-9"
          onClick={leave}
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> {app.name}
        </Button>
        {variantInfo?.app.variants?.length ? (
          <span className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground" title={variantInfo.variant.tagline}>
            {variantInfo.variant.name}
          </span>
        ) : null}
        <span
          className={cn(
            'ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors duration-300',
            conn.className,
          )}
          role="status"
          aria-live="polite"
          title={
            connState === 'connected'
              ? 'Direct session link is up, everything syncs instantly'
              : connState === 'reconnecting' || connState === 'offline'
                ? netOnline
                  ? 'The relay link dropped; we bring the session back automatically'
                  : 'You are offline; we rejoin the session when the internet is back'
                : connState === 'connecting'
                  ? 'Reaching the session…'
                  : 'The relay closed this connection — dial again below to rejoin'
          }
        >
          {conn.icon} {conn.label}
        </span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 gap-1.5">
              <QrCode className="size-4" aria-hidden="true" /> Share
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72">
            <p className="text-sm font-semibold">Invite devices</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Scan, open the link, or type the code. No account needed.
            </p>
            <div className="mx-auto mt-3 w-fit rounded-lg border bg-white p-2.5">
              <div role="img" aria-label={`QR code for session ${code}`}>
                <QRCode value={url} size={148} />
              </div>
            </div>
            <p className="mt-3 text-center font-mono text-lg tracking-[0.25em]">{code}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="outline" size="sm" onClick={() => copyText(url, 'Invite link')}>
                <Copy className="size-3.5" aria-hidden="true" /> Link
              </Button>
              <Button variant="outline" size="sm" onClick={() => copyText(session.code, 'Code')}>
                <Copy className="size-3.5" aria-hidden="true" /> Code
              </Button>
            </div>
          </PopoverContent>
        </Popover>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 gap-1.5 text-destructive hover:text-destructive">
              End
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>End this session for everyone?</AlertDialogTitle>
              <AlertDialogDescription>
                All devices are removed immediately and everything inside (text, files, boards,
                chats) is discarded. This cannot be undone. Anyone in this room can end it for
                everyone — there is no host lock.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it open</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault()
                  endSession()
                }}
                className="bg-destructive text-white hover:bg-destructive/90"
                disabled={owning}
              >
                {owning ? 'Ending…' : 'End session'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* --------------------------------------------------------- session bar */}
      <Card className="mt-4">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="min-w-0">
            <h1 className="text-sm font-semibold leading-tight">
              {app.name}
              {variantInfo?.app.variants?.length ? (
                <span className="ml-1.5 font-normal text-muted-foreground">
                  · {variantInfo.variant.name}
                </span>
              ) : null}
            </h1>
              <Popover open={titleOpen} onOpenChange={(o) => { setTitleOpen(o); if (o) setTitleDraft(title ?? '') }}>
                <PopoverTrigger asChild>
                  <button
                    className="group/title mt-1 flex max-w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label={title ? `Edit session title: ${title}` : 'Add a session title'}
                  >
                    <Tag className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    <span
                      className={cn(
                        'truncate text-xs',
                        title ? 'font-medium text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {title ?? 'Add a title'}
                    </span>
                    <Pencil
                      className="size-3 shrink-0 text-muted-foreground opacity-100 transition-opacity md:opacity-0 md:group-hover/title:opacity-100 md:group-focus-visible/title:opacity-100"
                      aria-hidden="true"
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-80">
                  <p className="text-sm font-semibold">Session title</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Optional. Helps everyone recognize this session, and it shows next to the code on
                    join screens and in My Sessions.
                  </p>
                  <Input
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value.slice(0, 80))}
                    placeholder="e.g. Design review files"
                    aria-label="Session title"
                    maxLength={80}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !savingTitle) void saveTitle(titleDraft)
                    }}
                    className="mt-3"
                  />
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => void saveTitle(titleDraft)}
                      disabled={savingTitle || titleDraft.trim().length === 0}
                    >
                      {savingTitle ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Check className="size-4" aria-hidden="true" />
                      )}
                      Save
                    </Button>
                    {title && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        onClick={() => void saveTitle('')}
                        disabled={savingTitle}
                      >
                        Remove
                      </Button>
                    )}
                    <span className="ml-auto text-[10px] text-muted-foreground">
                      {titleDraft.length}/80
                    </span>
                  </div>
                </PopoverContent>
              </Popover>
              <p className="mt-1 text-xs text-muted-foreground">
                Started {formatDistanceToNowStrict(new Date(session.createdAt), { addSuffix: true })}
              </p>
          </div>

          <div className="flex items-center gap-2 sm:ml-2">
            <button
              onClick={() => copyText(session.code, 'Code')}
              className="group rounded-lg border bg-muted/40 px-3 py-2 text-center focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`Copy session code ${code}`}
              title="Copy code"
            >
              {/* The page's central object: big, bold, mono — selected
                  automatically as the clipboard fallback (see copyText). */}
              <span ref={codeChipRef} className="block font-mono text-2xl font-bold tracking-wide">
                {code}
              </span>
              <span className="mt-0.5 flex items-center justify-center gap-1 text-[10px] text-muted-foreground group-hover:text-foreground">
                <Copy className="size-3" aria-hidden="true" /> tap to copy
              </span>
            </button>
            <Button
              variant="outline"
              size="icon"
              className="size-11 shrink-0"
              aria-label="Show QR code and invite link"
              onClick={() => setQrOpen(true)}
            >
              <QrCode className="size-5" aria-hidden="true" />
            </Button>
            <Popover open={optionsOpen} onOpenChange={setOptionsOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 shrink-0"
                  aria-label="Session options"
                  data-testid="session-options"
                >
                  <Settings2 className="size-5" aria-hidden="true" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80">
                <p className="text-sm font-semibold">Session options</p>
                {isHost && (
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">Waiting room</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        New joiners wait for your approval before they see the room.
                      </p>
                    </div>
                    <Switch
                      checked={gateEnabled}
                      onCheckedChange={(v) => toggleGate(v)}
                      aria-label="Waiting room"
                      data-testid="gate-toggle"
                      className="mt-1 shrink-0"
                    />
                  </div>
                )}
                {isHost && CALL_FAMILY_RAWIDS.includes(rawId) && (
                  <div className="mt-3 border-t pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-11 w-full sm:h-9"
                      data-testid="mute-all"
                      onClick={muteEveryone}
                    >
                      <VolumeX className="size-4" aria-hidden="true" /> Mute everyone
                    </Button>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Mutes everyone's microphone now; they can unmute.
                    </p>
                  </div>
                )}
                {handoffApp && (
                  <div className="mt-3 border-t pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-11 w-full sm:h-9"
                      data-testid="handoff-export"
                      onClick={exportRoomState}
                    >
                      <Download className="size-4" aria-hidden="true" /> Export room state
                    </Button>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Saves this device's copy of the room as a file you can open on the join screen
                      of another session. Nothing is uploaded.
                    </p>
                  </div>
                )}
                {isHost && (rawId === 'classroom' || rawId === 'webinar-room') && (
                  <div className="mt-3 border-t pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-11 w-full sm:h-9"
                      data-testid="qr-sheet-open"
                      onClick={() => {
                        setOptionsOpen(false)
                        setHostQrOpen(true)
                      }}
                    >
                      <QrCode className="size-4" aria-hidden="true" /> Join sheet for the room
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-center gap-4 sm:ml-auto">
            {isHost && (gateEnabled || waiting.length > 0) && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-11 gap-1.5 sm:h-9"
                    aria-label={`Waiting room, ${waiting.length} waiting`}
                    data-testid="waiting-room"
                  >
                    <DoorOpen className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Waiting</span>
                    {waiting.length > 0 && <Badge className="h-5 min-w-5 px-1.5 tabular-nums">{waiting.length}</Badge>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80">
                  <p className="text-sm font-semibold">Waiting room</p>
                  {gateEnabled ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      New joiners wait for your approval before they see the room.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      The waiting room is currently off.
                    </p>
                  )}
                  <ul className="mt-3 space-y-2">
                    {waiting.length === 0 && (
                      <li className="rounded-lg border border-dashed px-3 py-3 text-center text-xs text-muted-foreground">
                        Nobody is waiting.
                      </li>
                    )}
                    {waiting.map((w) => (
                      <li key={w.waitId} className="flex items-center gap-2 rounded-lg border px-2.5 py-2">
                        {deviceIcon(w.device)}
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{w.name}</span>
                        <Button
                          size="sm"
                          className="h-11 sm:h-9"
                          data-testid={`wait-${w.name}-admit`}
                          aria-label={`Admit ${w.name}`}
                          onClick={() => admitPending(w.waitId, w.name, true)}
                        >
                          Admit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-11 sm:h-9"
                          data-testid={`wait-${w.name}-deny`}
                          aria-label={`Deny ${w.name}`}
                          onClick={() => admitPending(w.waitId, w.name, false)}
                        >
                          Deny
                        </Button>
                      </li>
                    ))}
                  </ul>
                </PopoverContent>
              </Popover>
            )}
            <Popover open={namePopoverOpen} onOpenChange={setNamePopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  className="flex items-center gap-2.5 rounded-lg px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-ring"
                  aria-label="Edit your name"
                  title="Edit your name"
                >
                  <div className="flex -space-x-1.5">
                    {participants.slice(0, 4).map((p) => (
                      <span
                        key={p.id}
                        className={cn(
                          'relative flex size-7 items-center justify-center rounded-full border-2 border-background text-[10px] font-semibold',
                          p.id === selfId ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                        )}
                        title={`${p.name} (${p.device})${p.idle ? ' — tab asleep' : ''}`}
                      >
                        {initials(p.name)}
                        {p.idle && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 flex size-3 items-center justify-center rounded-full border-2 border-background bg-background"
                            role="img"
                            aria-label="away — tab asleep"
                          >
                            <Circle
                              className="size-1.5 fill-muted-foreground text-muted-foreground"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                      </span>
                    ))}
                    {participants.length > 4 && (
                      <span className="flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-[10px] font-semibold text-muted-foreground">
                        +{participants.length - 4}
                      </span>
                    )}
                  </div>
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Users className="size-3.5" aria-hidden="true" />
                    {participants.length}
                  </span>
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-64">
                <p className="text-sm font-semibold">You are “{profileName}”</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Change how others see you in this session.
                </p>
                <div className="mt-3 flex gap-2">
                  <Input
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
                    placeholder="Guest"
                    aria-label="Your name in this session"
                    onKeyDown={(e) => e.key === 'Enter' && applyName()}
                  />
                  <Button size="sm" onClick={applyName} aria-label="Save name">
                    <Check className="size-4" aria-hidden="true" />
                  </Button>
                </div>
                <ul className="mt-3 space-y-1.5 border-t pt-3">
                  {participants.map((p) => (
                    <li key={p.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                      {deviceIcon(p.device)}
                      <span className="font-medium text-foreground">{p.name}</span>
                      {p.id === selfId && <span className="text-primary">· you</span>}
                      {p.idle && <span>· tab asleep</span>}
                    </li>
                  ))}
                </ul>
              </PopoverContent>
            </Popover>
          </div>
        </CardContent>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-2.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Timer className="size-3.5" aria-hidden="true" /> Self-destructs in {expiresIn}
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" aria-hidden="true" /> Nothing is stored after it ends
          </span>
          <span className="flex items-center gap-1.5">
            <KeyRound className="size-3.5" aria-hidden="true" /> Anyone with the code can join
          </span>
        </div>
      </Card>

      {/* ------------------------------------------------- relay health banner */}
      {relayHealth && !relayHealth.ok && (
        <div
          role="status"
          data-testid="relay-degraded-banner"
          className="mt-4 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3.5 text-sm shadow-sm"
        >
          <p className="font-semibold text-warning-foreground">
            {degradedSentence}. Sessions in progress continue; new joins may fail.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-warning-foreground/80">
            Reported by the relay as: {relayHealth.reasons.join(', ')}
          </p>
        </div>
      )}

      {/* ------------------------------------------------- connection banner */}
      {(connState === 'reconnecting' || connState === 'offline' || connState === 'closed') && (
        <div
          role="alert"
          aria-live="assertive"
          className={cn(
            'mt-4 flex items-start gap-3 overflow-hidden rounded-xl border px-4 py-3.5 text-sm shadow-sm',
            connState === 'offline' || connState === 'closed'
              ? 'border-destructive/40 bg-destructive/5 text-destructive'
              : 'border-warning/40 bg-warning/10 text-warning-foreground',
          )}
        >
          <span
            className={cn(
              'relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border',
              connState === 'offline' || connState === 'closed'
                ? 'border-destructive/30 bg-destructive/10'
                : 'border-warning/30 bg-warning/10',
            )}
          >
            {connState === 'offline' || connState === 'closed' ? (
              <WifiOff className={cn('size-4', connState === 'offline' && 'animate-pulse')} aria-hidden="true" />
            ) : (
              <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {connState === 'offline'
                ? netOnline
                  ? 'Can’t reach the session relay'
                  : 'You lost your internet connection'
                : connState === 'closed'
                  ? 'Disconnected — dial again'
                  : 'Connection hiccup, getting you back in…'}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed opacity-80">
              {connState === 'closed' ? (
                'The relay closed this connection and it does not come back on its own — nothing retries in the background. Dial again to rejoin: same code, same session, no reload.'
              ) : connState === 'offline' && netOnline ? (
                relayMisconfigured() ? (
                  <>Your connection is fine, but this deployment has no relay URL configured, so
                  sessions cannot connect. Set <code className="font-mono">RELAY_URL</code> (or{' '}
                  <code className="font-mono">NEXT_PUBLIC_RELAY_URL</code>) on the app host and
                  redeploy, then rejoin this session.</>
                ) : (
                  <>Your connection is fine — the relay is out of reach. If it was idle it is
                  waking up right now; we keep retrying and rejoin this session automatically,
                  usually within a minute.</>
                )
              ) : (
                `We rejoin this session automatically, with no reload and no new code. Device-to-device
                media in calls keeps flowing meanwhile, but new devices can’t join and chat
                pauses until the line is back.`
              )}
            </p>
            {(connState === 'closed' || downSeconds >= 90) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {connState !== 'closed' && (
                  <p className="w-full text-xs font-medium opacity-90">
                    Been trying for {Math.floor(downSeconds / 60)} min {downSeconds % 60} s — the relay
                    may be asleep or down. Nothing was lost on this device.
                  </p>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => clientRef.current?.forceReconnect()}
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" /> Dial again now
                </Button>
                {connState !== 'closed' && (
                  <Button size="sm" variant="outline" onClick={() => void quickStart(rawId)}>
                    Start a fresh session
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------- waiting-room cards */}
      {waitPendingId && !waitDenied && (
        <Card className="mt-4" data-testid="wait-pending-card">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div role="status" className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Waiting for the host</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                The host turned on a waiting room. You'll join once they approve you.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-11 shrink-0 sm:h-9"
              onClick={() => {
                waitPendingIdRef.current = null
                setWaitPendingId(null)
                leave()
              }}
            >
              Leave
            </Button>
          </CardContent>
        </Card>
      )}
      {waitDenied && (
        <Card className="mt-4 border-destructive/30" data-testid="wait-denied-card">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div role="alert" className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-destructive">The host didn't admit you</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {waitDenied.reason
                  ? `The relay gave this reason: ${waitDenied.reason}. You can try the code again later.`
                  : 'You can try the code again later.'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-11 shrink-0 sm:h-9"
              onClick={() => {
                setWaitDenied(null)
                // Retry without approval just re-pends — stop the background
                // loop and leave instead of spinning on a refusal.
                clientRef.current?.stopReconnecting()
                leave()
              }}
            >
              Close
            </Button>
          </CardContent>
        </Card>
      )}

      {/* -------------------------------------------------------------- panel */}
      <div className="mt-5">
        {joinFailed ? (
          // Relay said no: an honest dead-end instead of a spinner or an
          // empty-looking workspace.
          <Card className="border-destructive/30">
            <CardContent className="p-6 text-center sm:p-8">
              <span className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
                <CircleAlert className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">{joinFailed.message}</h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {joinFailed.reason === 'not_found'
                  ? 'Double-check the code with the other device, or start a fresh session.'
                  : joinFailed.reason === 'expired'
                    ? 'Sessions live for 24 hours — starting a new one takes one click.'
                    : joinFailed.reason === 'closed'
                      ? 'A participant ended this room; everything in it was discarded.'
                      : joinFailed.reason === 'timeout'
                        ? 'The relay never answered the join. Check the connection, then try again.'
                        : 'The session relay did not accept the join. Check the connection, then try again.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Button
                  onClick={() => {
                    setJoinFailed(null)
                    clientRef.current?.forceReconnect()
                  }}
                >
                  <RefreshCw className="size-4" aria-hidden="true" /> Try again
                </Button>
                <Button variant="outline" onClick={() => navigate({ name: 'home' })}>
                  <ArrowLeft className="size-4" aria-hidden="true" /> Leave
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
        {/* Family resolution: the session's stored appId (a variant id from a
            legacy session, or the tool id itself) picks the initial mode, but
            every mode of the tool lives inside this one session — one code
            covers them all. */}
        {preJoin && handoffApp && (
          <Card className="mb-4">
            <CardContent className="p-4 sm:p-5">
              <p className="text-sm font-semibold">Bring a previous room's state into this session</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Open a handoff file exported from another{' '}
                {handoffApp === 'canvas' ? 'board' : handoffApp === 'shared-docs' ? 'document' : 'code'} session.
                It is replayed into this room from this device — the relay never sees the file itself.
              </p>
              <input
                ref={handoffInputRef}
                type="file"
                accept=".json,application/json"
                className="sr-only"
                aria-label="Open a handoff file"
                data-testid="handoff-import"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  void onHandoffFile(file)
                }}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 sm:h-9"
                  onClick={() => handoffInputRef.current?.click()}
                >
                  <Upload className="size-4" aria-hidden="true" /> Open a handoff file
                </Button>
                {handoffImport && (
                  <span role="status" className="text-xs text-muted-foreground">
                    Loaded — it will be replayed once the room opens.
                  </span>
                )}
              </div>
              {handoffError && (
                <p
                  role="alert"
                  data-testid="handoff-import-error"
                  className="mt-2.5 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs leading-relaxed text-destructive"
                >
                  {handoffError}
                </p>
              )}
            </CardContent>
          </Card>
        )}
        {(!clientReady ||
          ((rawId === 'canvas' || resolveAppId(rawId) === 'notepad') && !roomStateLoaded)) && (
          <SessionGate appId={app.id} code={session.code} compact />
        )}
        {clientReady && resolveAppId(rawId) === 'share' && (
          <PullFileProvider value={pullFile}>
            {rawId === 'quick-pair' ? (
              // Quick Pair gets its own QR-first surface: the pairing IS the
              // hero (big scannable code, waiting state, then a slim paired
              // strip), with Beam and Drop composed below it. The Share
              // family's tabbed surface stays for beam/drop/folder-share.
              <QuickPairPanel
                client={clientRef.current}
                selfId={selfId}
                participants={participants}
                connected={connState === 'connected'}
                texts={texts}
                onSendText={sendText}
                onClearTexts={clearTexts}
                files={panelFiles}
                onSendFiles={sendFiles}
                onRemoveFile={removeFile}
              />
            ) : (
              <ShareFamilyPanel
                client={clientRef.current}
                texts={texts}
                sentIdsRef={sentIdsRef}
                files={panelFiles}
                connected={connState === 'connected'}
                onSendText={sendText}
                onClearTexts={clearTexts}
                onSendFiles={sendFiles}
                onSendFolder={sendFiles}
                onRemoveFile={removeFile}
                onRetryFile={retryFile}
                onRetryAll={retryFailedFiles}
                initialMode={shareModeForAppId(rawId)}
                onRequestInvite={() => setQrOpen(true)}
              />
            )}
          </PullFileProvider>
        )}
        {clientReady && roomStateLoaded && rawId === 'canvas' && (
          <CanvasPanel
            key={handoffImportCount > 0 ? `canvas-handoff-${handoffImportCount}` : 'canvas-base'}
            client={clientRef.current}
            initialStrokes={canvasSeed}
            connected={connState === 'connected'}
          />
        )}
        {clientReady && rawId === 'roundtable' && (
          <RoundtablePanel
            client={clientRef.current}
            chat={chat}
            polls={polls}
            participants={participants}
            selfId={selfId}
            connected={connState === 'connected'}
          />
        )}
        {clientReady && (toolId === 'call' || toolId === 'camera' || toolId === 'voice') && (
          <MediaFamilyPanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            chat={chat}
            connected={connState === 'connected'}
            styles={getTopApp(toolId)?.variants ?? []}
            initialStyleId={rawId}
            toolName={app.name}
          />
        )}
        {clientReady && toolId === 'screen' &&
          (roomStateLoaded || rawId === 'screen-share' || rawId === 'screen-to-phone') && (
          <ScreenFamilyPanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            connected={connState === 'connected'}
            initialAppId={rawId}
            initialEvents={initialEvents}
            isHost={participants[0]?.id === selfId}
            profileName={profileName}
            device={device}
          />
        )}
        {clientReady && roomStateLoaded && toolId === 'notepad' && (
          <NotepadFamilyPanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            connected={connState === 'connected'}
            initialAppId={rawId}
            initialDoc={initialDoc}
            initialEvents={notepadSeedEvents}
            isHost={participants[0]?.id === selfId}
            profileName={profileName}
            device={device}
          />
        )}
        {clientReady && roomStateLoaded && toolId === 'present' && (
          <PresentFamilyPanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            connected={connState === 'connected'}
            initialAppId={rawId}
            initialEvents={initialEvents}
            isHost={participants[0]?.id === selfId}
            profileName={profileName}
            device={device}
            files={files}
            sessionCode={session.code}
          />
        )}
        {clientReady && roomStateLoaded && rawId === 'co-browse' && (
          <CoBrowsePanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            initialEvents={initialEvents}
            connected={connState === 'connected'}
            isHost={participants[0]?.id === selfId}
            profileName={profileName}
            device={device}
          />
        )}
        {clientReady && roomStateLoaded && rawId === 'location-share' && (
          <LocationPanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            initialEvents={initialEvents}
            connected={connState === 'connected'}
            isHost={participants[0]?.id === selfId}
            profileName={profileName}
            device={device}
            sessionCode={session.code}
          />
        )}
        {clientReady && roomStateLoaded && rawId === 'live-captions' && (
          <CaptionsPanel
            client={clientRef.current}
            selfId={selfId}
            participants={participants}
            initialEvents={initialEvents}
            connected={connState === 'connected'}
            isHost={participants[0]?.id === selfId}
            profileName={profileName}
            device={device}
          />
        )}
        {clientReady && roomStateLoaded && rawId === 'webhook-inspector' && (
          <WebhookPanel
            client={clientRef.current}
            code={session.code}
            initialEvents={initialEvents}
            connected={connState === 'connected'}
          />
        )}
          </>
        )}
      </div>

      {/* ----------------------------------------------------------- QR dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BrandMark className="size-5 text-primary" variant="mono" aria-hidden="true" />
              Open this session on another device
            </DialogTitle>
            <DialogDescription>
              {title
                ? `“${title}”. Scan with a phone camera, or open the link on the other device.`
                : 'Scan with a phone camera, or open the link on the other device.'}
            </DialogDescription>
          </DialogHeader>
          <div className="mx-auto rounded-xl border bg-white p-3">
            <div role="img" aria-label={`QR code for session ${code}`}>
              <QRCode value={url} size={196} />
            </div>
          </div>
          <p className="text-center font-mono text-2xl tracking-[0.3em]">{code}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => copyText(url, 'Invite link')}>
              <Copy className="size-4" aria-hidden="true" /> Copy link
            </Button>
            <Button variant="outline" onClick={() => copyText(session.code, 'Code')}>
              <Copy className="size-4" aria-hidden="true" /> Copy code
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ------------------------------------------------ classroom join sheet */}
      <QrSheet
        open={hostQrOpen}
        onOpenChange={setHostQrOpen}
        url={url}
        rawCode={session.code}
        code={code}
        title={title}
      />
    </div>
  )
}
