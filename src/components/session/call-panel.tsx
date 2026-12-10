'use client'

// CallPanel — the shared live-media surface for the Communicate / Utilities /
// Productivity call apps (Private Call, Group Meeting, Voice Call, Interview
// Room, Classroom, Webinar Room, Live Camera, Baby & Pet Monitor, Temporary
// Live Stream, Walkie-Talkie, Voice Recorder, Phone as Webcam/Microphone).
//
// One engine (MediaRtc, mesh WebRTC) — the `config` decides the shape of the
// experience: open mic vs push-to-talk, recording, consent-first camera,
// viewer snapshots, disconnect alerts, roles (presenter/teacher), hand raise,
// spotlight, reactions, in-call chat and private notes.
//
// Sync protocol (via RoomClient app events):
//   'call:state'    volatile {micOn, camOn, screen}   per-device media state
//   'call:ptt'      volatile {talking}                push-to-talk broadcast
//   'call:hand'     volatile {raised, pid?, at?}      hand raise; `at` is the
//                                                     raiser's clock and orders
//                                                     the speaker queue; the host
//                                                     may send raised:false to
//                                                     acknowledge a queued hand
//   'call:muteall'  volatile {}                       host mute-all broadcast
//                                                     (volatile events are never
//                                                     echoed to the sender)
//   'call:spotlight' persisted {target}              host pin (late joiners see it)
//   'react'         volatile {emoji}                  floating reactions

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getClientId, type RelayChatMsg, type RoomClient } from '@/lib/room-client'
import {
  AUDIO_PROFILES,
  MediaRtc,
  LevelMeter,
  type AudioProfile,
  type ConnQuality,
  type MediaKind,
} from '@/lib/media-rtc'
import type { AppEvent, ChatMsg, Participant } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  AudioLines,
  Camera,
  CameraOff,
  ChevronDown,
  Download,
  Eye,
  Hand,
  Heart,
  Laugh,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  NotebookPen,
  PartyPopper,
  Phone,
  PictureInPicture2,
  Pin,
  PinOff,
  Radio,
  RefreshCw,
  Send,
  SignalHigh,
  SignalLow,
  SignalMedium,
  Square,
  SwitchCamera,
  ThumbsUp,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react'

// -------------------------------------------------------- local notes store --
// Interview notes live in localStorage under `sow.notes.<code>` (or
// `sow.notes.tmp` in the pre-join lobby). Each payload is a small envelope
// `{ t, v }` — the write timestamp lets the mount-time sweep cap the namespace
// at the most recently written keys, so abandoned session codes cannot
// accumulate forever. Legacy payloads (bare text from before the envelope)
// still read transparently and age out first. The present-panel mirrors this
// scheme for `sow.present.notes.*` — keep the two in sync.
const NOTES_KEY_PREFIX = 'sow.notes.'
const TMP_NOTES_KEY = `${NOTES_KEY_PREFIX}tmp`
const NOTES_KEEP = 10

/** Reads a stored note: envelope `{ t, v }` from this version, or the legacy
 * bare-text payload written by earlier builds. */
function readStoredNote(raw: string | null): string {
  if (!raw) return ''
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const cand = parsed as { t?: unknown; v?: unknown }
      // Both fields must check out so a user's literal JSON note text can
      // never be mistaken for an envelope.
      if (typeof cand.t === 'number' && typeof cand.v === 'string') return cand.v
    }
  } catch {
    // legacy plain-text note — fall through and use it verbatim
  }
  return raw
}

/** Caps the namespace at the `NOTES_KEEP` most recently written keys,
 * excluding the key currently in use. Best-effort: storage refusal is a no-op. */
function sweepOldNotes(prefix: string, keepKey: string) {
  try {
    const stale: { key: string; t: number }[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (!key || !key.startsWith(prefix) || key === keepKey) continue
      let t = 0 // legacy payloads carry no timestamp — they age out first
      try {
        const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '')
        if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const cand = parsed as { t?: unknown }
          if (typeof cand.t === 'number') t = cand.t
        }
      } catch {
        // legacy plain-text payload
      }
      stale.push({ key, t })
    }
    if (stale.length <= NOTES_KEEP) return
    stale.sort((a, b) => b.t - a.t)
    for (const entry of stale.slice(NOTES_KEEP)) window.localStorage.removeItem(entry.key)
  } catch {
    // storage refused — the sweep is best-effort
  }
}

// ------------------------------------------------------------------ configs

export interface CallAppConfig {
  kind: MediaKind
  startLabel: string
  startHint: string
  ptt?: boolean
  record?: boolean
  consent?: boolean
  snapshot?: boolean
  monitor?: boolean
  levelMeter?: boolean
  handRaise?: boolean
  spotlight?: boolean
  reactions?: boolean
  role?: 'none' | 'presenter-viewer' | 'teacher-student'
  chat?: boolean
  notes?: boolean
  deviceHint?: 'sender' | 'receiver'
}

export function callConfigFor(appId: string): CallAppConfig | null {
  switch (appId) {
    case 'video-call':
      return {
        kind: 'av',
        startLabel: 'Start the call',
        startHint: 'Your camera and microphone stay on this device until you allow them below. Video travels directly to the other person, with no server in the middle.',
        reactions: true,
        chat: true,
      }
    case 'group-meeting':
      return {
        kind: 'av',
        startLabel: 'Start the meeting',
        startHint: 'A temporary room that disappears with the session. Share your screen any time from the control bar.',
        handRaise: true,
        spotlight: true,
        reactions: true,
        chat: true,
      }
    case 'audio-call':
      return {
        kind: 'audio',
        startLabel: 'Start the voice call',
        startHint: 'Audio only: a fraction of the data of a video call, perfect for weak mobile networks.',
        reactions: true,
        chat: true,
      }
    case 'interview-room':
      return {
        kind: 'av',
        startLabel: 'Open the interview room',
        startHint: 'The candidate joins with one click, no account and nothing to install. Private notes stay on your device only.',
        chat: true,
        notes: true,
      }
    case 'classroom':
      return {
        kind: 'av',
        startLabel: 'Open the classroom',
        startHint: 'You are the teacher if you started the session. Students raise their hand; you decide who is spotlighted.',
        role: 'teacher-student',
        handRaise: true,
        spotlight: true,
        reactions: true,
        chat: true,
      }
    case 'webinar-room':
      return {
        kind: 'av',
        startLabel: 'Start the webinar',
        startHint: 'You present, they watch. Viewers join muted, react and raise their hand; questions land in chat.',
        role: 'presenter-viewer',
        handRaise: true,
        spotlight: true,
        reactions: true,
        chat: true,
      }
    case 'camera-live':
      return {
        kind: 'camera',
        startLabel: 'Share my camera',
        startHint: 'Point your camera at anything, and others watch live from any device with the code. Viewers can take snapshots.',
        snapshot: true,
      }
    case 'baby-monitor':
      return {
        kind: 'camera',
        startLabel: 'I consent, start the monitor',
        startHint: 'Explicit consent is required on this device before the camera starts. The watching device gets a loud alert if this feed ever drops, and the session always expires.',
        consent: true,
        monitor: true,
      }
    case 'temp-stream':
      return {
        kind: 'av',
        startLabel: 'Go live',
        startHint: 'A self-destructing broadcast: no archive, no replay, nothing left over. When you stop, it is gone.',
        reactions: true,
        chat: true,
      }
    case 'walkie-talkie':
      return {
        kind: 'audio',
        startLabel: 'Join the walkie-talkie',
        startHint: 'Hold the big button, talk, release. No open mics; everyone hears you only while you hold it.',
        ptt: true,
      }
    case 'voice-record':
      return {
        kind: 'audio',
        startLabel: 'Start recording',
        startHint: 'Record while everyone in the session listens live. Stop to download the audio, then it is gone.',
        record: true,
        levelMeter: true,
      }
    case 'phone-webcam':
      return {
        kind: 'camera',
        startLabel: 'Use this device as the camera',
        startHint: 'Open this session on your phone to send its camera here, or start from this device if it has a better lens.',
        deviceHint: 'sender',
      }
    case 'phone-mic':
      return {
        kind: 'audio',
        startLabel: 'Use this device as the microphone',
        startHint: 'Open this session on your phone to send its microphone here, from across the room if needed.',
        deviceHint: 'sender',
        levelMeter: true,
      }
    default:
      return null
  }
}

// ------------------------------------------------------------------- helpers

const REACTIONS = [
  { id: 'like', label: 'Thumbs up', icon: ThumbsUp },
  { id: 'clap', label: 'Applause', icon: Hand },
  { id: 'heart', label: 'Heart', icon: Heart },
  { id: 'laugh', label: 'Laugh', icon: Laugh },
  { id: 'wow', label: 'Wow', icon: Eye },
  { id: 'party', label: 'Celebrate', icon: PartyPopper },
] as const

interface FloatReaction {
  key: number
  reaction: string
  left: number
}

interface DeviceMediaState {
  micOn: boolean
  camOn: boolean
  screen: boolean
}

function initials(name: string) {
  const clean = name.trim()
  return clean ? clean.slice(0, 2).toUpperCase() : 'G'
}

interface TileProps {
  stream: MediaStream | null
  muted: boolean
  label: string
  sublabel?: string
  device?: string
  isSelf?: boolean
  speaking?: boolean
  micOn?: boolean
  camOn?: boolean
  screen?: boolean
  level?: number
  spotlight?: boolean
  /** Relay presence flag: this participant's tab is asleep. */
  idle?: boolean
  /** Offer the picture-in-picture control (capability-checked inside). */
  showPip?: boolean
  /** Honest note rendered under the avatar (e.g. audio-only camera pause). */
  pausedNote?: string
  onSnapshot?: () => void
  onPin?: () => void
  pinned?: boolean
  canPin?: boolean
  showSnapshot?: boolean
  /** P2P link health for remote tiles: drives the reconnecting overlay. */
  linkState?: 'live' | 'linking' | 'dropped'
}

function VideoTile({
  stream,
  muted,
  label,
  sublabel,
  device,
  isSelf,
  speaking,
  micOn = true,
  camOn = true,
  screen,
  level = 0,
  spotlight,
  idle = false,
  showPip = false,
  pausedNote,
  onSnapshot,
  onPin,
  pinned,
  canPin,
  showSnapshot,
  linkState = 'live',
}: TileProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (stream) {
      v.srcObject = stream
      v.play().catch(() => undefined)
    } else {
      v.srcObject = null
    }
  }, [stream])

  const hasVideo = stream != null && stream.getVideoTracks().length > 0 && camOn
  // Honest capability check: the control does not render at all when the
  // browser does not expose the Picture-in-Picture API (or disabled it).
  const pipAvailable = typeof document !== 'undefined' && document.pictureInPictureEnabled === true

  return (
    <div
      role="group"
      aria-label={`${label} — ${micOn ? 'microphone on' : 'muted'}, ${camOn ? 'camera on' : 'camera off'}`}
      className={cn(
        'group relative overflow-hidden rounded-2xl border bg-stage transition-[transform,box-shadow] duration-300',
        spotlight ? 'ring-2 ring-primary' : '',
        speaking ? 'ring-2 ring-positive' : spotlight ? '' : 'ring-1 ring-stage-border',
        linkState === 'dropped' && 'ring-2 ring-warning/70',
      )}
    >
      <div className="aspect-video w-full">
        {hasVideo ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={muted}
            className="size-full object-cover"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center bg-stage-soft">
            <span className="flex size-14 items-center justify-center rounded-full border border-stage-border bg-stage-soft text-base font-semibold text-stage-muted">
              {initials(label)}
            </span>
            {pausedNote && (
              <span className="mt-3 px-4 text-center text-xs text-stage-muted">{pausedNote}</span>
            )}
          </div>
        )}
      </div>

      {/* reconnecting overlay — explains a frozen/paused P2P feed */}
      {linkState !== 'live' && (
        <div
          className={cn(
            'absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-center',
            linkState === 'dropped'
              ? 'bg-stage/70 backdrop-blur-[3px]'
              : 'bg-black/25',
          )}
          role="status"
        >
          {linkState === 'dropped' ? (
            <>
              <span className="flex size-11 items-center justify-center rounded-full border border-warning/40 bg-warning/15 text-warning">
                <WifiOff className="size-5 animate-pulse" aria-hidden="true" />
              </span>
              <p className="px-3 text-sm font-semibold text-warning">Reconnecting to {label}…</p>
              <p className="px-4 text-xs leading-snug text-stage-muted">
                Their device dropped the link. We re-establish it automatically.
              </p>
            </>
          ) : (
            !isSelf && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-stage-foreground backdrop-blur">
                <Loader2 className="size-3 animate-spin" aria-hidden="true" /> linking…
              </span>
            )
          )}
        </div>
      )}

      {/* top-left badges */}
      <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
          {label}
          {isSelf && <span className="text-white/60">· you</span>}
        </span>
        {screen && (
          <span className="inline-flex items-center gap-1 rounded-full bg-positive/90 px-2 py-0.5 text-[10px] font-semibold text-white">
            <MonitorUp className="size-3" aria-hidden="true" /> screen
          </span>
        )}
        {spotlight && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
            <Pin className="size-3" aria-hidden="true" /> spotlight
          </span>
        )}
        {idle && (
          <Badge variant="outline" className="border-white/15 bg-black/60 text-white/60 backdrop-blur">
            tab asleep
          </Badge>
        )}
      </div>

      {/* bottom status + actions */}
      <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-1.5">
        <span
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur',
            !micOn && 'text-destructive',
          )}
          title={micOn ? 'Microphone on' : 'Microphone muted'}
        >
          {micOn ? <Mic className="size-3.5" aria-hidden="true" /> : <MicOff className="size-3.5" aria-hidden="true" />}
        </span>
        <span
          className={cn(
            'inline-flex size-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur',
            !camOn && 'text-destructive',
          )}
          title={camOn ? 'Camera on' : 'Camera off'}
        >
          {camOn ? <Video className="size-3.5" aria-hidden="true" /> : <CameraOff className="size-3.5" aria-hidden="true" />}
        </span>
        {device && (
          <span className="rounded-full bg-black/40 px-2 py-1 text-[10px] font-medium text-white/70 backdrop-blur">
            {device}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          {/* live level bars */}
          {level > 0.02 && (
            <span className="flex h-4 items-end gap-0.5" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-full w-1 origin-bottom rounded-full bg-positive transition-transform duration-100"
                  style={{
                    transform: `scaleY(${level > 0.75 - i * 0.28 ? 1 : level > 0.45 - i * 0.18 ? 2 / 3 : 1 / 3})`,
                  }}
                />
              ))}
            </span>
          )}
          {showSnapshot && onSnapshot && (
            <button
              onClick={onSnapshot}
              className="inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white opacity-100 backdrop-blur transition-opacity hover:bg-black/80 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
              title="Take a snapshot"
              aria-label={`Take a snapshot of ${label}'s stream`}
            >
              <Camera className="size-3.5" aria-hidden="true" />
            </button>
          )}
          {canPin && onPin && (
            <button
              onClick={onPin}
              className={cn(
                'inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white opacity-100 backdrop-blur transition-opacity hover:bg-black/80 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100',
                pinned && 'opacity-100 text-primary',
              )}
              title={pinned ? 'Remove spotlight' : 'Spotlight this participant'}
              aria-label={pinned ? `Remove spotlight from ${label}` : `Spotlight ${label}`}
            >
              {pinned ? <PinOff className="size-3.5" aria-hidden="true" /> : <Pin className="size-3.5" aria-hidden="true" />}
            </button>
          )}
          {showPip && pipAvailable && hasVideo && (
            <button
              onClick={() => {
                const v = videoRef.current
                if (!v) return
                v.requestPictureInPicture().catch(() =>
                  toast.error('Picture-in-picture didn’t start.'),
                )
              }}
              className="inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white opacity-100 backdrop-blur transition-opacity hover:bg-black/80 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
              title="Open picture-in-picture"
              aria-label={`Open picture-in-picture for ${label}`}
              data-testid={`tile-pip-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
            >
              <PictureInPicture2 className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </span>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ the panel

interface CallPanelProps {
  client: RoomClient | null
  config: CallAppConfig
  selfId: string
  participants: Participant[]
  chat: ChatMsg[]
  connected: boolean
}

type Phase = 'idle' | 'starting' | 'live'

export function CallPanel({ client, config, selfId, participants, chat, connected }: CallPanelProps) {
  // ---------------------------------------------------------------- rtc state
  const rtcRef = useRef<MediaRtc | null>(null)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map())
  const [peerStates, setPeerStates] = useState<Map<string, RTCPeerConnectionState>>(new Map())
  const [phase, setPhase] = useState<Phase>('idle')
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const [screenActive, setScreenActive] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)
  const [consented, setConsented] = useState(false)

  // -------------------------------------------------------------- room state
  const isHost = participants.length > 0 && participants[0].id === selfId
  const roleLocked = (config.role === 'presenter-viewer' || config.role === 'teacher-student') && !isHost

  // media state of others (from 'call:state' events)
  const [mediaStates, setMediaStates] = useState<Map<string, DeviceMediaState>>(new Map())
  // ptt states of others
  const [pttStates, setPttStates] = useState<Map<string, boolean>>(new Map())
  // raised hands — an ORDERED QUEUE: pid -> raise time (the raiser's payload
  // `at` when present, else the relay-stamped arrival time). The FIRST raise
  // wins: a retransmitted raise never pushes anyone to the back of the queue.
  const [hands, setHands] = useState<Map<string, number>>(new Map())
  const [myHand, setMyHand] = useState(false)
  const [myHandAt, setMyHandAt] = useState<number | null>(null)
  // spotlight (persisted — late joiners see it)
  const [spotlightId, setSpotlightId] = useState<string | null>(null)
  // floating reactions
  const [floaters, setFloaters] = useState<FloatReaction[]>([])
  // monitor alert (baby monitor)
  const [alerting, setAlerting] = useState(false)
  // baby-monitor extras: screen wake-lock state + audio-only sending
  const [wakeHeld, setWakeHeld] = useState(false)
  const [audioOnly, setAudioOnly] = useState(false)

  // levels (0..1) keyed 'self' or peerId
  const [levels, setLevels] = useState<Record<string, number>>({})
  const metersRef = useRef<Map<string, LevelMeter>>(new Map())
  const rafRef = useRef<number | null>(null)

  // recording
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const [recording, setRecording] = useState(false)
  const [recordSecs, setRecordSecs] = useState(0)

  // ptt
  const [pttTalking, setPttTalking] = useState(false)

  // audio quality: mic processing profile + live connection stats. The
  // profile initializes from this device's saved choice (SSR-safe lazy read).
  const [audioProfile, setAudioProfileState] = useState<AudioProfile>(() => {
    if (typeof window === 'undefined') return 'auto'
    try {
      const saved = window.localStorage.getItem('sow.audio.profile')
      return saved === 'voice' || saved === 'music' || saved === 'auto' ? saved : 'auto'
    } catch {
      return 'auto'
    }
  })
  // The rtc effect reads the profile through the ref at construction time;
  // live changes go through applyAudioProfile instead of rebuilding the rtc.
  const audioProfileRef = useRef(audioProfile)
  useEffect(() => {
    audioProfileRef.current = audioProfile
  })
  const [quality, setQuality] = useState<ConnQuality | null>(null)

  // chat + notes
  const [chatOpen, setChatOpen] = useState(false)
  const [chatDraft, setChatDraft] = useState('')
  const [chatSending, setChatSending] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)
  const [noteText, setNoteText] = useState('')
  const noteKey = client ? `${NOTES_KEY_PREFIX}${client.code}` : TMP_NOTES_KEY

  // misc ui
  const [now, setNow] = useState(() => Date.now())
  const gridRef = useRef<HTMLDivElement>(null)
  const floatKeyRef = useRef(0)
  const phaseRef = useRef<Phase>('idle')
  useEffect(() => {
    phaseRef.current = phase
  })

  const remotePeerIds = useMemo(
    () => participants.filter((p) => p.id !== selfId).map((p) => p.id),
    [participants, selfId],
  )
  // Live roster for the app-event handlers below (the spotlight check needs
  // the current host without re-subscribing on every presence change).
  const participantsRef = useRef(participants)
  useEffect(() => {
    participantsRef.current = participants
  })
  // Latest config for listeners that must not re-subscribe on every parent
  // render (the parent builds a fresh config object per render).
  const configRef = useRef(config)
  useEffect(() => {
    configRef.current = config
  })
  // Latest honest media state for the mute-all listener, which must broadcast
  // without re-subscribing whenever mic/cam/screen change.
  const mediaStateRef = useRef({ micOn, camOn, screen: screenActive })
  useEffect(() => {
    mediaStateRef.current = { micOn, camOn, screen: screenActive }
  })
  // Stable per-tab id: chat items carry the sender's own as `fromId`, so the
  // "You" marker never depends on display names (two Guests stay distinct).
  const myClientId = useMemo(() => getClientId(), [])

  // Broadcasts this device's live media state on the app-event channel. It only
  // depends on `client`, so it is declared ahead of the rtc setup effect that
  // lists it in its dep array (a dep cannot reference a later declaration).
  const broadcastState = useCallback(
    (s: DeviceMediaState) => {
      void client?.sendAppEvent('call:state', s).catch(() => undefined)
    },
    [client],
  )

  // ------------------------------------------------------------------ rtc set up
  useEffect(() => {
    if (!client) return
    const rtc = new MediaRtc(client)
    rtcRef.current = rtc
    // Apply this device's saved microphone profile to the instance (state is
    // already initialized from the same storage key above; read via the ref so
    // a later profile change applies live instead of rebuilding the rtc).
    rtc.setAudioProfile(audioProfileRef.current)

    const offs = [
      rtc.on('localstream', (p) => {
        const { stream, kind } = p as { stream: MediaStream | null; kind: MediaKind | null }
        setLocalStream(stream)
        if (kind === 'audio') setCamOn(false)
        // A fresh stream starts with every track enabled — audio-only is off.
        setAudioOnly(false)
        // rebuild self meter
        const meters = metersRef.current
        meters.get('self')?.stop()
        meters.delete('self')
        if (stream && stream.getAudioTracks().length > 0) {
          try {
            meters.set('self', new LevelMeter(stream))
          } catch {
            // Web Audio unavailable
          }
        }
      }),
      rtc.on('stream', (p) => {
        const { peerId, stream } = p as { peerId: string; stream: MediaStream }
        setRemoteStreams((prev) => {
          const next = new Map(prev)
          next.set(peerId, stream)
          return next
        })
        // meter for this remote stream
        const meters = metersRef.current
        meters.get(peerId)?.stop()
        meters.delete(peerId)
        if (stream.getAudioTracks().length > 0) {
          try {
            meters.set(peerId, new LevelMeter(stream))
          } catch {
            // ignore
          }
        }
        // feed restored → clear monitor alert
        setAlerting(false)
      }),
      rtc.on('streamended', (p) => {
        const { peerId } = p as { peerId: string }
        setRemoteStreams((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
        metersRef.current.get(peerId)?.stop()
        metersRef.current.delete(peerId)
        // baby-monitor: loud alert when the feed dies
        if (config.monitor && phaseRef.current === 'live') setAlerting(true)
      }),
      rtc.on('peerstate', (p) => {
        const { peerId, state } = p as { peerId: string; state: RTCPeerConnectionState }
        setPeerStates((prev) => {
          const next = new Map(prev)
          next.set(peerId, state)
          return next
        })
      }),
      rtc.on('peerleft', (p) => {
        const { peerId } = p as { peerId: string }
        setRemoteStreams((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
        setMediaStates((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
        setPeerStates((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
        // PTT + hand state die with the participant — no dangling "talking"
        // or raised hand for someone who left the room.
        setPttStates((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
        setHands((prev) => {
          const next = new Map(prev)
          next.delete(peerId)
          return next
        })
        metersRef.current.get(peerId)?.stop()
        metersRef.current.delete(peerId)
        if (config.monitor && phaseRef.current === 'live') setAlerting(true)
      }),
      rtc.on('screen', (p) => {
        const { active } = p as { active: boolean }
        setScreenActive(active)
      }),
      rtc.on('devicelost', (p) => {
        // A webcam/mic was unplugged (or revoked by the OS): its track is dead
        // while its enabled flag may still say "on". Re-sync the buttons and
        // broadcast an honest call:state instead of a mic that transmits
        // nothing.
        const { kind } = p as { kind?: string }
        const mic = rtc.isMicEnabled()
        const cam = rtc.isCameraEnabled()
        setMicOn(mic)
        setCamOn(cam)
        if (kind !== 'video') setPttTalking(false) // nothing transmits — no "talking"
        broadcastState({ micOn: mic, camOn: cam, screen: rtc.isScreenActive() })
        toast.error(kind === 'video' ? 'The camera was disconnected.' : 'The microphone was disconnected.')
      }),
    ]

    return () => {
      offs.forEach((off) => off())
      rtc.destroy()
      rtcRef.current = null
    }
  }, [client, config.monitor, broadcastState])

  // ------------------------------------------------------------- app events
  useEffect(() => {
    if (!client) return
    return client.on('appevent', (raw) => {
      const ev = raw as AppEvent
      const mine = ev.from === selfId

      if (ev.type === 'call:state' && !mine) {
        const s = ev.payload as DeviceMediaState
        setMediaStates((prev) => {
          const next = new Map(prev)
          next.set(ev.from, { micOn: s?.micOn ?? true, camOn: s?.camOn ?? true, screen: s?.screen ?? false })
          return next
        })
        return
      }
      if (ev.type === 'call:ptt' && !mine) {
        const s = ev.payload as { talking?: boolean }
        setPttStates((prev) => {
          const next = new Map(prev)
          next.set(ev.from, Boolean(s?.talking))
          return next
        })
        return
      }
      if (ev.type === 'call:muteall') {
        // Volatile broadcast — the relay never echoes it to the sender, so
        // receiving it already means someone else sent it. The relay does not
        // enforce host-only on app events, so the panel double-checks that the
        // sender is the host (same trust root as spotlight) before acting.
        const hostId = participantsRef.current[0]?.id
        if (hostId == null || ev.from !== hostId) return
        if (phaseRef.current !== 'live') return // no live media to mute yet
        const rtc = rtcRef.current
        if (!rtc) return
        // Idempotent mute: an already-muted mic stays muted, state never flips.
        rtc.setMicEnabled(false)
        const actual = rtc.isMicEnabled()
        setMicOn(actual)
        if (configRef.current.ptt) {
          // An open push-to-talk stops transmitting — tell the room.
          setPttTalking(false)
          void client?.sendAppEvent('call:ptt', { talking: false }).catch(() => undefined)
        }
        broadcastState({
          micOn: actual,
          camOn: mediaStateRef.current.camOn,
          screen: mediaStateRef.current.screen,
        })
        toast('The host muted everyone.')
        return
      }
      if (ev.type === 'call:hand' && !mine) {
        const s = ev.payload as { raised?: boolean; pid?: string; at?: number }
        const raised = Boolean(s?.raised)
        const hostId = participantsRef.current[0]?.id
        const fromHost = hostId != null && ev.from === hostId
        // payload.pid is client-supplied and kept for backward-compat reading,
        // but ev.from is stamped by the relay and is the only trusted sender:
        // a pid that disagrees with it is a spoofed hand and is dropped. The
        // one exception is the host acknowledging (lowering) a queued hand —
        // the same host trust root the spotlight event already uses.
        const pid = typeof s?.pid === 'string' && s.pid ? s.pid : ev.from
        if (pid !== ev.from && !(fromHost && !raised)) return
        setHands((prev) => {
          if (!raised) {
            if (!prev.has(pid)) return prev
            const next = new Map(prev)
            next.delete(pid)
            return next
          }
          // Keep the FIRST raise time: a duplicate raise must not push the
          // person to the back of the speaker queue.
          if (prev.has(pid)) return prev
          // Queue time: the raiser's payload.at (their clock, stamped at raise
          // time) when present, else the relay-stamped arrival time. Cross-
          // device clocks can skew, so absolute order is approximate; the
          // honest guarantee is first-come-first-served per this client.
          const at =
            typeof s?.at === 'number' && Number.isFinite(s.at) && s.at > 0
              ? s.at
              : Date.parse(ev.at) || Date.now()
          const next = new Map(prev)
          next.set(pid, at)
          return next
        })
        // The host lowered my hand from the speaker queue — sync my own
        // button so it does not keep claiming a hand that is down.
        if (!raised && pid === selfId) {
          setMyHand(false)
          setMyHandAt(null)
          toast.info('The host lowered your hand.')
        }
        return
      }
      if (ev.type === 'call:spotlight') {
        // Spotlight is the host's call and the event is persisted (it replays
        // for late joiners), so the relay-stamped sender must be the host —
        // anyone else's spotlight event is a forgery and is ignored.
        const hostId = participantsRef.current[0]?.id
        if (ev.from !== hostId) return
        const s = ev.payload as { target?: string | null }
        setSpotlightId(s?.target ?? null)
        return
      }
      if (ev.type === 'react' && !mine) {
        const s = ev.payload as { emoji?: string }
        const emoji = s?.emoji
        const reaction = REACTIONS.find((r) => r.id === emoji) ?? REACTIONS[0]
        if (emoji && reaction) {
          floatKeyRef.current += 1
          const key = floatKeyRef.current
          setFloaters((prev) => [
            ...prev.slice(-14),
            { key, reaction: reaction.id, left: 8 + Math.random() * 74 },
          ])
          setTimeout(() => setFloaters((prev) => prev.filter((f) => f.key !== key)), 4200)
        }
        return
      }
    })
  }, [client, selfId, broadcastState])

  // ---------------------------------------------------------------- levels rAF
  useEffect(() => {
    const tick = () => {
      const meters = metersRef.current
      if (meters.size > 0) {
        const next: Record<string, number> = {}
        for (const [key, meter] of meters) {
          const v = meter.level()
          if (v > 0.015) next[key] = v
        }
        setLevels(next)
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  // cleanup meters on unmount
  useEffect(
    () => () => {
      for (const m of metersRef.current.values()) m.stop()
      metersRef.current.clear()
    },
    [],
  )

  // 1s ticker (recording timer, clock)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const applyAudioProfile = useCallback(
    (profile: AudioProfile) => {
      setAudioProfileState(profile)
      try {
        window.localStorage.setItem('sow.audio.profile', profile)
      } catch {
        // private mode — session-only choice
      }
      void rtcRef.current
        ?.setAudioProfile(profile)
        .then(() => {
          if (profile === 'music') {
            toast.info('Music mode on: echo cancellation is OFF — use headphones to avoid feedback.')
          } else {
            toast.success('Microphone profile applied.')
          }
        })
        .catch((err: Error) => toast.error(err.message))
    },
    [],
  )

  // ---------------------------------------------------------- monitor beeper
  useEffect(() => {
    if (!alerting) return
    let ctx: AudioContext | null = null
    let timer: ReturnType<typeof setInterval> | null = null
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      ctx = new Ctor()
      const beep = () => {
        if (!ctx) return
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = 880
        gain.gain.setValueAtTime(0.0001, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + 0.03)
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5)
        osc.connect(gain).connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.55)
      }
      beep()
      timer = setInterval(beep, 2500)
    } catch {
      // no Web Audio — banner only
    }
    return () => {
      if (timer) clearInterval(timer)
      try {
        void ctx?.close()
      } catch {
        // ignore
      }
    }
  }, [alerting])

  // ------------------------------------------------------- monitor wake lock
  // While the baby/pet monitor streams, hold a screen wake lock so the
  // watching device does not doze off mid-feed. The platform releases the
  // lock whenever the tab is hidden; we re-acquire on visibility regain for
  // as long as the monitor is still live. Unsupported browsers get nothing
  // rendered — no fake controls.
  const wakeLockSupported = useMemo(
    () => typeof navigator !== 'undefined' && 'wakeLock' in navigator,
    [],
  )
  useEffect(() => {
    if (!config.monitor || phase !== 'live' || !wakeLockSupported) return
    let sentinel: WakeLockSentinel | null = null
    let disposed = false
    const acquire = () => {
      navigator.wakeLock
        .request('screen')
        .then((s) => {
          if (disposed) {
            void s.release().catch(() => undefined)
            return
          }
          sentinel = s
          setWakeHeld(true)
          s.addEventListener('release', () => {
            // The platform auto-releases while the tab is hidden.
            if (sentinel === s) {
              sentinel = null
              setWakeHeld(false)
            }
          })
        })
        .catch(() => setWakeHeld(false)) // refusal is honest: no lock, no claim
    }
    acquire()
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !sentinel) acquire()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (sentinel) {
        void sentinel.release().catch(() => undefined)
        sentinel = null
      }
      setWakeHeld(false)
    }
  }, [config.monitor, phase, wakeLockSupported])

  // ------------------------------------------------- monitor audio-only send
  // Stops SENDING the camera while the mic keeps going. Mechanism: the
  // engine's setCameraEnabled flips track.enabled on the local video track
  // that every peer sender shares — the cheapest per-track path, no
  // renegotiation needed. The local preview shows an honest paused note.
  const setAudioOnlyMode = useCallback(
    (on: boolean) => {
      const rtc = rtcRef.current
      if (!rtc) return
      rtc.setCameraEnabled(!on)
      const actual = rtc.isCameraEnabled()
      if (actual === on) {
        // Wanted the camera paused but it still transmits (or wanted it back
        // and it stays dark) — keep the UI honest instead of pretending.
        setAudioOnly(false)
        setCamOn(actual)
        broadcastState({ micOn, camOn: actual, screen: screenActive })
        toast.error('The camera did not respond to the audio-only switch.')
        return
      }
      setAudioOnly(on)
      setCamOn(!on)
      broadcastState({ micOn, camOn: !on, screen: screenActive })
    },
    [micOn, screenActive, broadcastState],
  )

  // ------------------------------------------------------------- chat autoscroll
  useEffect(() => {
    const el = chatScrollRef.current
    if (el && chatOpen) el.scrollTop = el.scrollHeight
  }, [chat, chatOpen])

  // ------------------------------------------------------------------ actions
  const start = useCallback(async () => {
    if (!rtcRef.current || phase !== 'idle') return
    setStartError(null)
    setPhase('starting')
    try {
      await rtcRef.current.start(config.kind)
      setPhase('live')
      setMicOn(config.kind !== 'camera' && !roleLocked)
      if (roleLocked) rtcRef.current.setMicEnabled(false)
      setCamOn(config.kind !== 'audio')
      toast.success('Connected. You are live.')
      broadcastState({
        micOn: config.kind !== 'camera' && !roleLocked,
        camOn: config.kind !== 'audio',
        screen: false,
      })
    } catch (err) {
      setPhase('idle')
      const msg = err instanceof Error ? err.message : 'Could not access your devices'
      if (/permission|denied|notallowed|dismiss/i.test(msg)) {
        setStartError(
          'Camera/microphone permission was blocked. Allow access in your browser’s address-bar icon, then try again.',
        )
      } else if (/not.?found|no.*(camera|mic|device)|notavailable|occupied/i.test(msg)) {
        setStartError('No camera or microphone was found on this device. Check that another app is not using it.')
      } else {
        setStartError(msg)
      }
    }
  }, [config.kind, phase, roleLocked, broadcastState])

  const stop = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
      setRecording(false)
    }
    rtcRef.current?.stopLocal()
    setPhase('idle')
    setAlerting(false)
    setAudioOnly(false)
    setQuality(null)
    broadcastState({ micOn: false, camOn: false, screen: false })
  }, [broadcastState])

  const toggleMic = useCallback(() => {
    const rtc = rtcRef.current
    if (!rtc) return
    const next = !rtc.isMicEnabled()
    rtc.setMicEnabled(next)
    // A device can vanish while its track still pretends to be enabled — read
    // back what is actually possible (readyState checked) and broadcast that.
    const actual = rtc.isMicEnabled()
    setMicOn(actual)
    broadcastState({ micOn: actual, camOn, screen: screenActive })
  }, [camOn, screenActive, broadcastState])

  const toggleCam = useCallback(() => {
    const rtc = rtcRef.current
    if (!rtc) return
    const next = !rtc.isCameraEnabled()
    rtc.setCameraEnabled(next)
    const actual = rtc.isCameraEnabled()
    setCamOn(actual)
    broadcastState({ micOn, camOn: actual, screen: screenActive })
  }, [micOn, screenActive, broadcastState])

  const toggleScreen = useCallback(async () => {
    const rtc = rtcRef.current
    if (!rtc) return
    try {
      if (rtc.isScreenActive()) {
        await rtc.stopScreenShare()
      } else {
        await rtc.startScreenShare()
      }
      broadcastState({ micOn, camOn, screen: rtc.isScreenActive() })
    } catch {
      toast.error('Screen sharing was cancelled or is unavailable here.')
    }
  }, [micOn, camOn, broadcastState])

  const switchCamera = useCallback(async () => {
    try {
      await rtcRef.current?.switchCamera()
    } catch {
      toast.error('Could not switch the camera.')
    }
  }, [])

  // push-to-talk
  const setPtt = useCallback(
    (on: boolean) => {
      const rtc = rtcRef.current
      if (!rtc || phase !== 'live') return
      rtc.setMicEnabled(on)
      setPttTalking(on)
      void client?.sendAppEvent('call:ptt', { talking: on }).catch(() => undefined)
    },
    [client, phase],
  )

  // space-bar PTT
  useEffect(() => {
    if (!config.ptt || phase !== 'live') return
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !(e.target as HTMLElement)?.closest('input, textarea, button, a, select, [role="button"], [role="slider"]')) {
        e.preventDefault()
        setPtt(true)
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') setPtt(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      setPtt(false)
    }
  }, [config.ptt, phase, setPtt])

  const toggleHand = useCallback(() => {
    const next = !myHand
    const at = Date.now()
    const prevAt = myHandAt
    setMyHand(next)
    setMyHandAt(next ? at : null)
    client
      // `at` is this device's raise time — it orders the speaker queue. It is
      // the sender's clock, so cross-device order is approximate; arrival
      // order at each client is the honest fallback.
      ?.sendAppEvent('call:hand', { raised: next, pid: selfId, at })
      .then(() => toast.success(next ? 'Your hand is up.' : 'Hand lowered.'))
      .catch(() => {
        // The relay refused it — put the local state back instead of lying.
        setMyHand(!next)
        setMyHandAt(prevAt)
        toast.error('Could not update your hand — check the connection.')
      })
  }, [client, myHand, selfId, myHandAt])

  const sendSpotlight = useCallback(
    (target: string | null) => {
      setSpotlightId(target)
      void client?.sendAppEvent('call:spotlight', { target }, { persist: true }).catch(() => undefined)
    },
    [client],
  )

  // Teacher/host queue actions: spotlight the next speaker, then acknowledge
  // (lower) their hand so the queue advances on every device. Declared after
  // sendSpotlight — a dep cannot reference a later declaration.
  const callOnHand = useCallback(
    (q: { id: string; name: string; self: boolean }) => {
      sendSpotlight(q.id)
      toast.success(
        q.self
          ? 'You are spotlighted — the room is looking at you.'
          : `Calling on ${q.name} — the spotlight is on them.`,
      )
    },
    [sendSpotlight],
  )

  const acknowledgeHand = useCallback(
    (q: { id: string; name: string; self: boolean }) => {
      const c = client
      if (!c) return
      if (q.self) {
        setMyHand(false)
        setMyHandAt(null)
      }
      void c
        .sendAppEvent('call:hand', { raised: false, pid: q.id })
        .then(() => toast.success(`${q.name}'s hand is lowered.`))
        .catch(() => toast.error('Could not lower the hand — check the connection.'))
    },
    [client],
  )

  const sendReaction = useCallback(
    (reactionId: string) => {
      floatKeyRef.current += 1
      const key = floatKeyRef.current
      setFloaters((prev) => [...prev.slice(-14), { key, reaction: reactionId, left: 8 + Math.random() * 74 }])
      setTimeout(() => setFloaters((prev) => prev.filter((f) => f.key !== key)), 4200)
      void client?.sendAppEvent('react', { emoji: reactionId }).catch(() => undefined)
    },
    [client],
  )

  // recording
  useEffect(() => {
    if (!recording) return
    const t = setInterval(() => setRecordSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [recording])

  const toggleRecording = useCallback(() => {
    const stream = localStream
    if (!stream) return
    if (recording) {
      recorderRef.current?.stop()
      return
    }
    const mimes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
    const mime = mimes.find((m) => MediaRecorder.isTypeSupported?.(m))
    try {
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      chunksRef.current = []
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `shareonweb-recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.webm`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 8000)
        setRecording(false)
        setRecordSecs(0)
        toast.success('Recording saved to your downloads.')
      }
      rec.start(1000)
      recorderRef.current = rec
      setRecordSecs(0)
      setRecording(true)
    } catch {
      toast.error('Recording is not supported in this browser.')
    }
  }, [localStream, recording])

  const snapshot = useCallback(
    (peerId: string | 'self') => {
      const stream = peerId === 'self' ? localStream : remoteStreams.get(peerId)
      const videoTrack = stream?.getVideoTracks()[0]
      if (!videoTrack) return
      const video = document.createElement('video')
      video.srcObject = new MediaStream([videoTrack])
      video.muted = true
      video.play().then(() => {
        setTimeout(() => {
          const canvas = document.createElement('canvas')
          canvas.width = video.videoWidth || 1280
          canvas.height = video.videoHeight || 720
          canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
          const a = document.createElement('a')
          a.href = canvas.toDataURL('image/png')
          a.download = `shareonweb-snapshot-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`
          a.click()
          toast.success('Snapshot saved.')
        }, 350)
      }).catch(() => toast.error('Could not capture the frame.'))
    },
    [localStream, remoteStreams],
  )

  const sendChat = useCallback(async () => {
    const text = chatDraft.trim()
    if (!text || !client || chatSending) return
    setChatSending(true)
    try {
      // Same contract as roundtable's chat: the draft survives a failed send,
      // so a typed message is never lost to a bad connection.
      await client.sendChat(`${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text)
      setChatDraft('')
    } catch {
      toast.error('Message not sent — check the connection')
    } finally {
      setChatSending(false)
    }
  }, [chatDraft, client, chatSending])

  // notes (interview room) — local only
  useEffect(() => {
    // Mount-time sweep: abandoned session codes must not accumulate forever,
    // so the namespace is capped at the newest keys (never the one in use).
    sweepOldNotes(NOTES_KEY_PREFIX, noteKey)
    queueMicrotask(() => {
      try {
        setNoteText(readStoredNote(window.localStorage.getItem(noteKey)))
      } catch {
        // ignore
      }
    })
    return () => {
      // The tmp key is pre-join lobby scratch space: when this panel goes away
      // without a session client ever materialising, its payload dies with it.
      if (noteKey === TMP_NOTES_KEY) {
        try {
          window.localStorage.removeItem(TMP_NOTES_KEY)
        } catch {
          // ignore
        }
      }
    }
  }, [noteKey])
  const saveNote = useCallback(
    (value: string) => {
      setNoteText(value)
      try {
        window.localStorage.setItem(noteKey, JSON.stringify({ t: Date.now(), v: value }))
      } catch {
        // ignore
      }
    },
    [noteKey],
  )
  const downloadNote = useCallback(() => {
    const blob = new Blob([noteText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `interview-notes-${client?.code ?? 'session'}.txt`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }, [noteText, client])

  const fullscreen = useCallback(() => {
    const el = gridRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.().catch(() => toast.error('Fullscreen was blocked.'))
  }, [])

  // ------------------------------------------------------------- derived tiles
  const nameFor = useCallback(
    (id: string) => participants.find((p) => p.id === id)?.name ?? 'Guest',
    [participants],
  )
  const deviceFor = useCallback(
    (id: string) => participants.find((p) => p.id === id)?.device,
    [participants],
  )

  const tiles = useMemo(() => {
    const list: Array<{
      id: string
      stream: MediaStream | null
      label: string
      isSelf: boolean
      idle: boolean
      state: DeviceMediaState
      speaking: boolean
      talking: boolean
      link: 'live' | 'linking' | 'dropped'
    }> = []
    if (phase === 'live' || localStream) {
      list.push({
        id: 'self',
        stream: localStream,
        label: 'You',
        isSelf: true,
        idle: participants.find((p) => p.id === selfId)?.idle === true,
        state: { micOn: micOn && !pttTalking ? micOn : config.ptt ? pttTalking : micOn, camOn, screen: screenActive },
        speaking: (levels['self'] ?? 0) > 0.1,
        talking: config.ptt ? pttTalking : (levels['self'] ?? 0) > 0.1,
        link: 'live',
      })
    }
    for (const p of participants) {
      if (p.id === selfId) continue
      const stream = remoteStreams.get(p.id) ?? null
      const ms = mediaStates.get(p.id)
      const pcState = peerStates.get(p.id)
      list.push({
        id: p.id,
        stream,
        label: p.name,
        isSelf: false,
        idle: p.idle === true,
        state: ms ?? { micOn: true, camOn: stream != null && stream.getVideoTracks().length > 0, screen: false },
        speaking: (levels[p.id] ?? 0) > 0.1,
        talking: config.ptt ? (pttStates.get(p.id) ?? false) : (levels[p.id] ?? 0) > 0.1,
        link:
          pcState === 'disconnected' || pcState === 'failed' || pcState === 'closed'
            ? 'dropped'
            : pcState === 'connected'
              ? 'live'
              : 'linking',
      })
    }
    // spotlight first
    list.sort((a, b) => (a.id === spotlightId ? -1 : b.id === spotlightId ? 1 : 0))
    return list
  }, [
    phase, localStream, participants, selfId, remoteStreams, mediaStates, levels,
    micOn, pttTalking, camOn, screenActive, config.ptt, pttStates, spotlightId, peerStates,
  ])

  // The speaker queue: everyone with a raised hand, ordered by raise time
  // ascending. The self hand participates with the same clock so the teacher's
  // own raise orders honestly against everyone else's.
  const handQueue = useMemo(() => {
    const entries: Array<{ id: string; name: string; self: boolean; at: number }> = []
    for (const p of participants) {
      const at =
        p.id === selfId
          ? myHand
            ? (myHandAt ?? Date.now())
            : null
          : hands.get(p.id)
      if (at != null) entries.push({ id: p.id, name: p.name, self: p.id === selfId, at })
    }
    entries.sort((a, b) => a.at - b.at)
    return entries
  }, [participants, selfId, myHand, myHandAt, hands])

  const connectedPeers = remotePeerIds.filter(
    (id) => peerStates.get(id) === 'connected',
  ).length
  const hasConnectedPeers = connectedPeers > 0

  // ------------------------------------------------------- connection quality
  // Poll WebRTC stats every 3 s while the call is live. Absent stats keep the
  // chip honest ("Measuring…") instead of inventing a grade. Re-polls when the
  // first peer connects so a fresh call shows numbers without waiting a cycle.
  // Leaving the call clears the reading in stop().
  useEffect(() => {
    if (phase !== 'live') return
    let stopped = false
    const poll = () => {
      void rtcRef.current
        ?.connectionStats()
        .then((q) => {
          if (!stopped) setQuality(q)
        })
        .catch(() => undefined)
    }
    poll()
    const t = setInterval(poll, 3000)
    return () => {
      stopped = true
      clearInterval(t)
    }
    // Re-poll when the first peer connects; the boolean dep is intentional.
  }, [phase, hasConnectedPeers])

  const fmtRec = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

  const hints = participants.filter((p) => p.id !== selfId)

  // ------------------------------------------------------------------- render
  return (
    <div className="space-y-4">
      {alerting && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border-2 border-destructive bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          <VolumeX className="size-5 shrink-0 animate-pulse" aria-hidden="true" />
          <span>The camera device disconnected. Check on it now. The alert stops when the feed returns.</span>
        </div>
      )}

      {/* -------------------------------------------------------- stage / idle */}
      <Card className="overflow-hidden border-none bg-stage p-0 text-white">
        <CardContent className="p-4 sm:p-5">
          {phase !== 'live' && localStream == null ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 py-10 text-center sm:min-h-[400px]">
              {config.consent ? (
                <>
                  <div className="max-w-md space-y-1.5">
                    <p className="text-lg font-semibold">Consent first, by design</p>
                    <p className="text-sm leading-relaxed text-stage-muted">{config.startHint}</p>
                  </div>
                  <label className="mt-1 flex max-w-md cursor-pointer items-start gap-3 rounded-xl border border-stage-border bg-stage-soft/70 px-4 py-3 text-left text-sm text-stage-foreground transition-colors hover:border-stage-border/70">
                    <input
                      type="checkbox"
                      checked={consented}
                      onChange={(e) => setConsented(e.target.checked)}
                      className="mt-0.5 size-4 accent-positive"
                    />
                    <span>
                      This device is allowed to share its camera with everyone in this session,
                      and I understand the feed ends when the session ends.
                    </span>
                  </label>
                  <Button
                    size="lg"
                    disabled={!consented || phase === 'starting'}
                    onClick={start}
                    className="mt-1 h-12 gap-2 bg-primary px-8 text-base font-semibold text-primary-foreground hover:bg-positive"
                  >
                    {phase === 'starting' ? (
                      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="size-5" aria-hidden="true" />
                    )}
                    {config.startLabel}
                  </Button>
                </>
              ) : (
                <>
                  <div className="max-w-md space-y-1.5">
                    <p className="text-lg font-semibold">{config.startLabel}</p>
                    <p className="text-sm leading-relaxed text-stage-muted">{config.startHint}</p>
                  </div>
                  {config.deviceHint === 'sender' && (
                    <p className="text-xs text-stage-muted">
                      Phone opens this link → it becomes the camera/mic. This device → watch here.
                    </p>
                  )}
                  <Button
                    size="lg"
                    disabled={phase === 'starting'}
                    onClick={start}
                    className="mt-1 h-12 gap-2 bg-primary px-8 text-base font-semibold text-primary-foreground hover:bg-positive"
                  >
                    {phase === 'starting' ? (
                      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                    ) : config.kind === 'audio' ? (
                      <Phone className="size-5" aria-hidden="true" />
                    ) : (
                      <Video className="size-5" aria-hidden="true" />
                    )}
                    {config.startLabel}
                  </Button>
                </>
              )}

              {startError && (
                <p role="alert" className="max-w-md rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
                  {startError}
                </p>
              )}

              <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-stage-muted/70">
                <li>Direct browser-to-browser; nothing is recorded or stored</li>
                <li>{hints.length > 0 ? `${hints.length} device${hints.length > 1 ? 's' : ''} in the room` : 'Share the code to invite a device'}</li>
              </ul>
            </div>
          ) : (
            <>
              {/* video grid */}
              <div ref={gridRef} className="relative">
                <div
                  className={cn(
                    'grid gap-3',
                    tiles.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2',
                  )}
                >
                  {tiles.map((t) => (
                    <VideoTile
                      key={t.id}
                      stream={t.stream}
                      muted={t.isSelf}
                      label={t.isSelf ? 'You' : nameFor(t.id)}
                      device={t.isSelf ? undefined : deviceFor(t.id)}
                      isSelf={t.isSelf}
                      speaking={t.speaking}
                      micOn={t.state.micOn}
                      camOn={t.state.camOn}
                      screen={t.state.screen}
                      level={levels[t.id === 'self' ? 'self' : t.id] ?? 0}
                      idle={t.idle}
                      showPip={config.kind === 'av' && (t.isSelf ? hints.length === 0 : true)}
                      pausedNote={t.isSelf && audioOnly ? 'Camera paused for audio-only' : undefined}
                      spotlight={t.id === spotlightId}
                      canPin={Boolean(config.spotlight && isHost)}
                      pinned={t.id === spotlightId}
                      onPin={() => sendSpotlight(t.id === spotlightId ? null : t.id)}
                      showSnapshot={Boolean(config.snapshot)}
                      onSnapshot={() => snapshot(t.id === 'self' ? 'self' : t.id)}
                      linkState={t.isSelf ? 'live' : t.link}
                    />
                  ))}
                  {tiles.length === 0 && (
                    <div className="flex aspect-video items-center justify-center rounded-2xl border border-stage-border text-sm text-stage-muted/70">
                      Waiting for someone to share the code with…
                    </div>
                  )}
                </div>

                {/* floating reactions layer */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
                  {floaters.map((f) => {
                    const reaction = REACTIONS.find((r) => r.id === f.reaction) ?? REACTIONS[0]
                    return (
                      <span
                        key={f.key}
                        className="sow-float-up absolute bottom-6 drop-shadow-lg"
                        style={{ left: `${f.left}%` }}
                      >
                        <reaction.icon className="size-7" aria-hidden="true" />
                      </span>
                    )
                  })}
                </div>
              </div>

              {/* ---------------------------------------------------- controls */}
              <div className="mt-4 flex flex-wrap touch-manipulation items-center justify-center gap-2">
                {config.ptt ? (
                  <button
                    onPointerDown={() => setPtt(true)}
                    onPointerUp={() => setPtt(false)}
                    onPointerLeave={() => pttTalking && setPtt(false)}
                    onKeyDown={(e) => {
                      // Space on the focused button talks too, matching the
                      // pointer behavior. preventDefault stops keyup from
                      // ALSO clicking the button (the global handler already
                      // skips keys pressed inside buttons).
                      if (e.code === 'Space' && !e.repeat) {
                        e.preventDefault()
                        setPtt(true)
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.code === 'Space') setPtt(false)
                    }}
                    className={cn(
                      'flex h-14 select-none items-center gap-3 rounded-full px-8 text-base font-semibold transition-[transform,background-color,border-color,box-shadow] active:scale-95',
                      pttTalking
                        ? 'bg-destructive text-white'
                        : 'bg-stage-raised text-stage-foreground hover:bg-stage-raised',
                    )}
                    aria-pressed={pttTalking}
                  >
                    <Radio className={cn('size-5', pttTalking && 'animate-pulse')} aria-hidden="true" />
                    {pttTalking ? 'Talking, release to stop' : 'Hold to talk'}
                  </button>
                ) : (
                  <Button
                    variant="secondary"
                    size="icon"
                    disabled={config.kind === 'camera' || roleLocked || localStream == null}
                    onClick={toggleMic}
                    className={cn(
                      'size-11 rounded-full',
                      micOn && !roleLocked ? 'bg-stage-raised text-stage-foreground hover:bg-stage-raised' : 'bg-destructive text-white hover:bg-destructive/90',
                    )}
                    title={roleLocked ? 'Viewers are muted; raise your hand' : micOn ? 'Mute' : 'Unmute'}
                    aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
                  >
                    {micOn && !roleLocked ? <Mic className="size-4.5" aria-hidden="true" /> : <MicOff className="size-4.5" aria-hidden="true" />}
                  </Button>
                )}

                {config.kind !== 'audio' && (
                  <Button
                    variant="secondary"
                    size="icon"
                    disabled={localStream == null || config.kind === 'camera'}
                    onClick={toggleCam}
                    className={cn(
                      'size-11 rounded-full',
                      camOn ? 'bg-stage-raised text-stage-foreground hover:bg-stage-raised' : 'bg-destructive text-white hover:bg-destructive/90',
                    )}
                    title={camOn ? 'Turn camera off' : 'Turn camera on'}
                    aria-label={camOn ? 'Turn camera off' : 'Turn camera on'}
                  >
                    {camOn ? <Video className="size-4.5" aria-hidden="true" /> : <CameraOff className="size-4.5" aria-hidden="true" />}
                  </Button>
                )}

                {config.kind === 'av' && (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={toggleScreen}
                    className={cn(
                      'size-11 rounded-full',
                      screenActive ? 'bg-positive text-white hover:bg-positive/90' : 'bg-stage-raised text-stage-foreground hover:bg-stage-raised',
                    )}
                    title={screenActive ? 'Stop sharing your screen' : 'Share your screen'}
                    aria-label={screenActive ? 'Stop screen sharing' : 'Share your screen'}
                  >
                    <MonitorUp className="size-4.5" aria-hidden="true" />
                  </Button>
                )}

                {'ontouchstart' in window && config.kind !== 'audio' && localStream != null && (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={switchCamera}
                    className="size-11 rounded-full bg-stage-raised text-stage-foreground hover:bg-stage-raised"
                    title="Switch camera"
                    aria-label="Switch camera"
                  >
                    <SwitchCamera className="size-4.5" aria-hidden="true" />
                  </Button>
                )}

                {config.levelMeter && (
                  <div className="flex h-11 items-center gap-2 rounded-full bg-stage-soft px-4" role="img" title="Input level" aria-label="Microphone input level">
                    <Volume2 className="size-4 text-stage-muted" aria-hidden="true" />
                    <span className="h-2 w-24 overflow-hidden rounded-full bg-stage-raised">
                      <span
                        className="block h-full w-full origin-left rounded-full bg-positive transition-transform duration-100"
                        style={{ transform: `scaleX(${Math.min(1, Math.max(0, levels['self'] ?? 0))})` }}
                      />
                    </span>
                  </div>
                )}

                {/* Microphone profile — only where this device sends audio */}
                {config.kind !== 'camera' && phase === 'live' && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="h-11 gap-2 rounded-full bg-stage-raised px-4 text-stage-foreground hover:bg-stage-raised"
                        title="Microphone profile"
                        aria-label="Change microphone profile"
                      >
                        <AudioLines className="size-4.5" aria-hidden="true" />
                        {AUDIO_PROFILES.find((p) => p.id === audioProfile)?.label ?? 'Auto'}
                        <ChevronDown className="size-3.5 text-stage-muted" aria-hidden="true" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="center" className="w-72 p-2">
                      <p className="px-2 pb-1.5 pt-1 text-sm font-semibold">Microphone profile</p>
                      <p className="px-2 pb-2 text-xs text-muted-foreground">
                        Applied live to this device's mic; remembered for your next calls.
                      </p>
                      <div className="space-y-1">
                        {AUDIO_PROFILES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => applyAudioProfile(p.id)}
                            className={cn(
                              'flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted',
                              p.id === audioProfile && 'bg-muted',
                            )}
                            aria-pressed={p.id === audioProfile}
                          >
                            <span className="flex w-full items-center gap-2 text-sm font-medium">
                              {p.label}
                              {p.id === audioProfile && (
                                <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">current</span>
                              )}
                            </span>
                            <span className="text-xs text-muted-foreground">{p.blurb}</span>
                          </button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}

                {config.monitor && phase === 'live' && localStream != null && (
                  <label
                    htmlFor="audio-only-toggle"
                    className="flex h-11 cursor-pointer select-none items-center gap-2.5 rounded-full bg-stage-soft px-4"
                    title="Audio only — sends sound only, saves data"
                  >
                    <Switch
                      id="audio-only-toggle"
                      checked={audioOnly}
                      onCheckedChange={setAudioOnlyMode}
                      aria-label="Send audio only"
                      data-testid="audio-only-toggle"
                    />
                    <span className="whitespace-nowrap text-xs font-medium text-stage-foreground">
                      Audio only <span className="text-stage-muted">— sends sound only, saves data</span>
                    </span>
                  </label>
                )}

                {config.record && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={toggleRecording}
                    className={cn(
                      'h-11 gap-2 rounded-full px-4',
                      recording ? 'bg-destructive text-white hover:bg-destructive/90' : 'bg-stage-raised text-stage-foreground hover:bg-stage-raised',
                    )}
                    aria-label={recording ? 'Stop recording and download' : 'Start recording'}
                  >
                    {recording ? (
                      <>
                        <span className="size-2.5 animate-pulse rounded-full bg-white" aria-hidden="true" />
                        <span className="font-mono text-sm">{fmtRec(recordSecs)}</span>
                        <Square className="size-3.5" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        <Mic className="size-4.5" aria-hidden="true" /> Record
                      </>
                    )}
                  </Button>
                )}

                {config.handRaise && (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={toggleHand}
                    className={cn(
                      'size-11 rounded-full',
                      myHand ? 'bg-warning text-warning-foreground hover:bg-warning/90' : 'bg-stage-raised text-stage-foreground hover:bg-stage-raised',
                    )}
                    title={myHand ? 'Lower your hand' : 'Raise your hand'}
                    aria-label={myHand ? 'Lower your hand' : 'Raise your hand'}
                  >
                    <Hand className="size-4.5" aria-hidden="true" />
                  </Button>
                )}

                {config.reactions && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="size-11 rounded-full bg-stage-raised text-stage-foreground hover:bg-stage-raised"
                        title="Send a reaction"
                        aria-label="Send a reaction"
                      >
                        <PartyPopper className="size-4.5" aria-hidden="true" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-2">
                      <div className="flex gap-1">
                        {REACTIONS.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => sendReaction(r.id)}
                            className="rounded-lg p-2 text-2xl transition-colors hover:bg-muted"
                            aria-label={`React with ${r.label}`}
                          >
                            <r.icon className="size-5" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}

                {config.chat && (
                  <Button
                    variant="secondary"
                    size="icon"
                    onClick={() => setChatOpen((v) => !v)}
                    className={cn(
                      'relative size-11 rounded-full',
                      chatOpen ? 'bg-primary text-primary-foreground' : 'bg-stage-raised text-stage-foreground hover:bg-stage-raised',
                    )}
                    title={chatOpen ? 'Hide chat' : 'Open chat'}
                    aria-label={
                      chatOpen
                        ? 'Hide chat'
                        : chat.length > 0
                          ? `Open chat, ${chat.length} unread message${chat.length === 1 ? '' : 's'}`
                          : 'Open chat'
                    }
                  >
                    <MessageSquare className="size-4.5" aria-hidden="true" />
                    {chat.length > 0 && !chatOpen && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white"
                      >
                        {chat.length > 9 ? '9+' : chat.length}
                      </span>
                    )}
                  </Button>
                )}

                <Button
                  variant="secondary"
                  size="icon"
                  onClick={fullscreen}
                  className="size-11 rounded-full bg-stage-raised text-stage-foreground hover:bg-stage-raised"
                  title="Fullscreen"
                  aria-label="Toggle fullscreen"
                >
                  <MonitorUp className="size-4.5 rotate-90" aria-hidden="true" />
                </Button>

                <Button
                  size="icon"
                  onClick={stop}
                  className="size-11 rounded-full bg-destructive text-white hover:bg-destructive/90"
                  title="Leave the call"
                  aria-label="Leave the call"
                >
                  <Phone className="size-4.5 rotate-[135deg]" aria-hidden="true" />
                </Button>
              </div>

              {/* status strip */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-stage-muted/70">
                <span>
                  P2P mesh · {connectedPeers}/{remotePeerIds.length} connected
                </span>
                {quality && quality.peers > 0 && (
                  <span
                    className="inline-flex items-center gap-1.5 font-medium text-stage-foreground"
                    title={
                      quality.rttMs != null
                        ? `Round-trip ${Math.round(quality.rttMs)} ms · packet loss ${quality.lossPct == null ? 'n/a' : `${quality.lossPct.toFixed(1)}%`}${quality.jitterMs != null ? ` · jitter ${Math.round(quality.jitterMs)} ms` : ''}${quality.kbpsIn != null ? ` · in ${quality.kbpsIn} kbps` : ''} — measured between this device and each peer`
                        : 'Waiting for the first measurement…'
                    }
                  >
                    {quality.grade === 'good' ? (
                      <SignalHigh className="size-3.5 text-positive" aria-hidden="true" />
                    ) : quality.grade === 'fair' ? (
                      <SignalMedium className="size-3.5 text-warning-foreground" aria-hidden="true" />
                    ) : quality.grade === 'poor' ? (
                      <SignalLow className="size-3.5 text-destructive" aria-hidden="true" />
                    ) : (
                      <SignalHigh className="size-3.5 text-stage-muted" aria-hidden="true" />
                    )}
                    {quality.grade === 'unknown'
                      ? 'Measuring connection…'
                      : `Connection ${quality.grade}${quality.rttMs != null ? ` · ${Math.round(quality.rttMs)} ms` : ''}`}
                  </span>
                )}
                {roleLocked && (
                  <span>
                    {config.role === 'teacher-student' ? 'Student view' : 'Viewer view'} (muted by design)
                  </span>
                )}
                {isHost && (config.role === 'teacher-student' || config.role === 'presenter-viewer') && (
                  <span className="font-medium text-stage-foreground">
                    {config.role === 'teacher-student' ? 'You are the teacher' : 'You are the presenter'}
                  </span>
                )}
                {screenActive && <span>Presenting your screen</span>}
                {spotlightId && <span>Spotlight: {nameFor(spotlightId)}</span>}
                {/* spotlight changes for screen readers — the strip itself is
                    plain layout text, so changes inside it are not announced */}
                <span role="status" className="sr-only">
                  {spotlightId ? `Spotlight: ${nameFor(spotlightId)}` : ''}
                </span>
                {config.monitor && phase === 'live' && wakeLockSupported && (
                  <span data-testid="wake-lock" role="status" className="inline-flex items-center gap-1.5">
                    {wakeHeld
                      ? 'Keeps the screen awake while watching'
                      : 'Wake lock not held — the screen may sleep'}
                  </span>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ------------------------------------------------- speaker queue */}
      {config.handRaise && handQueue.length > 0 && (
        <div
          data-testid="hand-queue"
          className="rounded-xl border border-warning/60 bg-warning/15 px-4 py-3 text-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Hand className="size-4 text-warning-foreground" aria-hidden="true" />
            <span className="font-semibold">Speaker queue</span>
            <span className="text-xs text-muted-foreground">
              Hands are heard in the order they were raised.
            </span>
          </div>
          <ol className="mt-2.5 space-y-2">
            {handQueue.map((q, i) => (
              <li key={q.id} className="flex flex-wrap items-center gap-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-warning/30 text-xs font-semibold text-warning-foreground">
                  {i + 1}
                </span>
                {i === 0 ? (
                  <span className="font-semibold">
                    next up: {q.name}
                    {q.self && <span className="font-normal text-muted-foreground"> (you)</span>}
                  </span>
                ) : (
                  <span className="font-medium">
                    {q.name}
                    {q.self && <span className="font-normal text-muted-foreground"> (you)</span>}
                  </span>
                )}
                {isHost && config.spotlight && (
                  <span className="ml-auto flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      className="h-11 gap-1.5 border-warning/60 bg-warning/15 hover:bg-warning/25"
                      data-testid={i === 0 ? 'hand-queue-next' : `hand-queue-call-${i + 1}`}
                      onClick={() => callOnHand(q)}
                      aria-label={`Call on ${q.name}`}
                    >
                      <Pin className="size-3.5" aria-hidden="true" />
                      Call on {q.name}
                    </Button>
                    <Button
                      variant="ghost"
                      className="h-11 px-3 text-muted-foreground hover:text-foreground"
                      data-testid={i === 0 ? 'hand-queue-done' : `hand-queue-lower-${i + 1}`}
                      onClick={() => acknowledgeHand(q)}
                      aria-label={`Done with ${q.name}'s hand`}
                    >
                      Done
                    </Button>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* ---------------------------------------------- chat + notes sidecars */}
      {(config.chat || config.notes) && (
        <div className={cn('grid gap-4', config.notes ? 'lg:grid-cols-2' : 'grid-cols-1')}>
          {config.chat && chatOpen && (
            <Card>
              <CardContent className="p-0">
                <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5">
                  <MessageSquare className="size-4 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-semibold">In-call chat</p>
                  <button
                    onClick={() => setChatOpen(false)}
                    className="ml-auto flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                    aria-label="Close chat"
                  >
                    <ChevronDown className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div
                  ref={chatScrollRef}
                  role="log"
                  aria-live="polite"
                  aria-label="In-call chat messages"
                  className="max-h-64 min-h-40 divide-y overflow-y-auto overscroll-contain px-4 py-3"
                >
                  {chat.length === 0 && (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      Questions and links land here, and everyone in the call sees them.
                    </p>
                  )}
                  {chat.map((m) => {
                    const msg = m as RelayChatMsg
                    // Prefer the relay's stable per-tab sender id; fall back to
                    // the legacy name comparison only when it is absent (older
                    // relay) — with the default name "Guest" every other Guest
                    // must not render as "You".
                    const mine = msg.fromId
                      ? msg.fromId === myClientId
                      : m.from === participants.find((p) => p.id === selfId)?.name
                    return (
                      <div key={m.id} className="py-2.5 first:pt-0 last:pb-0">
                        <p className="text-[11px] font-semibold text-muted-foreground">
                          {mine ? 'You' : m.from}
                          <span className="ml-1.5 font-normal">
                            {new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </p>
                        <p className="mt-0.5 break-words text-sm">{m.content}</p>
                      </div>
                    )
                  })}
                </div>
                <form
                  className="flex gap-2 border-t px-3 py-2.5"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void sendChat()
                  }}
                >
                  <Input
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="Type a message…"
                    aria-label="Chat message"
                    className="h-9"
                  />
                  <Button size="sm" type="submit" disabled={!chatDraft.trim() || chatSending} className="h-9 px-3" aria-label="Send message">
                    <Send className="size-4" aria-hidden="true" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {config.notes && (
            <Card>
              <CardContent className="p-0">
                <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5">
                  <NotebookPen className="size-4 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm font-semibold">Private notes</p>
                  <span className="ml-auto text-[11px] text-muted-foreground">only on this device</span>
                </div>
                <textarea
                  value={noteText}
                  onChange={(e) => saveNote(e.target.value)}
                  placeholder="Interviewer notes: observations, scores, follow-ups. Never shared, never stored anywhere but this browser."
                  className="min-h-[220px] w-full resize-y bg-transparent px-4 py-3 text-base leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring/60 md:text-sm"
                  aria-label="Private notes"
                />
                <div className="flex items-center gap-2 border-t px-3 py-2.5">
                  <Button variant="outline" size="sm" onClick={downloadNote} disabled={!noteText} className="gap-1.5">
                    <Download className="size-3.5" aria-hidden="true" /> Download .txt
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => saveNote('')} disabled={!noteText} className="ml-auto gap-1.5 text-destructive hover:text-destructive">
                    Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* --------------------------------------------------- participant strip */}
      {hints.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          <span className="font-medium">In the room:</span>
          {hints.map((p, i) => (
            <span key={p.id} className="inline-flex items-center gap-1">
              {i > 0 && <span aria-hidden="true">·</span>}
              {p.name}
              {hands.get(p.id) && <Hand className="size-3 text-warning-foreground" aria-hidden="true" />}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
