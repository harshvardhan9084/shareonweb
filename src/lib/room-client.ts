'use client'

// RoomClient — the browser-side counterpart of the relay service.
//
// Connects to the relay over socket.io. The URL resolves in this order:
//   1. NEXT_PUBLIC_RELAY_URL — absolute URL of a hosted relay (Vercel et al).
//   2. '/?XTransformPort=3003' — the sandbox gateway route to the local relay.
// The relay serves socket.io at path "/" in both cases.

import { io, type Socket } from 'socket.io-client'
import { normalizeOrigin } from '@/lib/normalize-url'
import type {
  AppEvent,
  ChatMsg,
  DeviceType,
  FileMeta,
  NoteDoc,
  Participant,
  PendingJoin,
  Poll,
  RelayHealth,
  ReplayEvent,
  RoomSnapshot,
  Stroke,
} from '@/lib/types'

export const CHUNK_SIZE = 256 * 1024
export const MAX_FILE_BYTES = 50 * 1024 * 1024

// The join ack is the one emit that can strand the whole UI (every other
// action goes through the ack() util with 15-30 s timeouts) — give it the
// same ceiling so a lost ack can never leave "Connecting…" forever.
const JOIN_ACK_TIMEOUT_MS = 15000

// Lean-snapshot pulls: one acked 'file:pull' delivers up to ~2 MB of stored
// chunks as unicast 'file:chunk' events, so a full 50 MB file takes ~25
// round trips. The relay caps pulls at 20/s — PULL_GAP_MS keeps the loop at
// ~10/s so even a burst of concurrent downloads stays under the cap.
const PULL_ACK_TIMEOUT_MS = 30000
const PULL_GAP_MS = 100
// After a pull ack, the batch rides in over the same socket (in order, before
// the ack callback in practice) — but it must not be *assumed* instant: poll
// the chunk ledger, bail early once quiet for PULL_QUIET_MS (some sent chunks
// may be ones we already held, so the target count can stay out of reach),
// and give up hard after PULL_STALL_MS.
const PULL_QUIET_MS = 400
const PULL_STALL_MS = 30000

export type ConnState = 'connecting' | 'connected' | 'reconnecting' | 'offline' | 'closed'

export interface RoomProfile {
  name: string
  device: DeviceType
}

/**
 * AppEvent as the relay stamps it: persisted events carry `seq`, a
 * server-stamped monotonic number, so clients can dedupe and order replays
 * safely. Older relays omit it — consumers must treat it as optional and
 * fall back to the legacy `type|from|at` tuple.
 */
export interface RelayAppEvent extends AppEvent {
  seq?: number
}

/**
 * Chat/text item as the relay delivers it: the sender's stable per-tab
 * clientId rides as `fromId`, so "you" detection never depends on display
 * names (older relays omit it — consumers fall back to the legacy name
 * comparison).
 */
export interface RelayChatMsg extends ChatMsg {
  fromId?: string
}

type Listener = (payload: unknown) => void

interface AckResult {
  ok: boolean
  error?: string
  reason?: string
  [key: string]: unknown
}

/** One 'file:pull' ack: sent = chunks the relay emitted for this batch. */
interface FilePullAck {
  sent: number
  receivedCount: number
  complete: boolean
  nextByte: number
}

/** The join ack never arrived inside JOIN_ACK_TIMEOUT_MS. */
export class RoomJoinTimeoutError extends Error {
  constructor(message = 'The session took too long to answer the join.') {
    super(message)
    this.name = 'RoomJoinTimeoutError'
  }
}

/** The relay explicitly refused the join (ended / expired / unknown code). */
export class RoomJoinRefusedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RoomJoinRefusedError'
  }
}

/** The relay refused a chunk pull (unknown file / rate limit / not in a room). */
export class FilePullRefusedError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FilePullRefusedError'
  }
}

// Relay endpoint. Build-time inlined from the environment; unset (or invalid)
// means the local sandbox gateway (same-origin, port-forwarded by Caddy).
// Runtime deployments can pass an explicit `relayUrl` (resolved via
// /api/relay-config — see relay-endpoint.ts) so a server-side RELAY_URL works
// without a rebuild. normalizeOrigin accepts bare hostnames
// ("shareonweb.onrender.com") as well as full URLs — a missing "https://"
// can no longer silently break the socket.
const INLINE_RELAY = normalizeOrigin(process.env.NEXT_PUBLIC_RELAY_URL) || ''
export const RELAY_SOCKET_URL = INLINE_RELAY || '/?XTransformPort=3003'

export function detectDevice(): DeviceType {
  if (typeof window === 'undefined') return 'desktop'
  const ua = window.navigator.userAgent
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet'
  if (/Mobi|Android|iPhone/i.test(ua)) return 'phone'
  if (window.innerWidth < 768 && 'ontouchstart' in window) return 'phone'
  return 'desktop'
}

const CLIENT_ID_KEY = 'sow.client.id'

/**
 * Stable per-tab identity used to attribute files and other items to "mine".
 * sessionStorage keeps it unique per tab (two tabs in the same browser are two
 * participants) and stable across reconnects within that tab.
 */
export function getClientId(): string {
  if (typeof window === 'undefined') return ''
  try {
    let id = window.sessionStorage.getItem(CLIENT_ID_KEY)
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
      window.sessionStorage.setItem(CLIENT_ID_KEY, id)
    }
    return id
  } catch {
    return 'anon'
  }
}

/** Chunks land asynchronously — tiny polling sleeps, never a busy loop. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Read-only empty set — `?? NO_CHUNKS` must never hand out a mutable set. */
const NO_CHUNKS: ReadonlySet<number> = new Set<number>()

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result)
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(new Error('Could not read file chunk'))
    reader.readAsDataURL(blob)
  })
}

export class RoomClient {
  readonly socket: Socket
  readonly code: string
  private readonly profile: RoomProfile
  private listeners = new Map<string, Set<Listener>>()
  private joined = false
  private joinPromise: Promise<RoomSnapshot> | null = null
  /** Chunk indexes this device already holds, per fileId (pull bookkeeping —
   *  presence only, never the payload itself). Extended by every 'file:chunk'
   *  event, broadcast or pull batch alike, and reseeded from each snapshot. */
  private chunkPresence = new Map<string, Set<number>>()
  /** Known chunk totals per fileId — pull offsets are computed against them. */
  private chunkTotals = new Map<string, number>()
  /** One pull loop per file — concurrent triggers share the in-flight job. */
  private pullJobs = new Map<string, Promise<{ complete: boolean }>>()
  /** Cancels the pending join attempt (its timeout timer) — used on disconnect. */
  private joinCancel: (() => void) | null = null
  private lostSince: number | null = null
  /** Q3 replay continuity array from the latest (re)join ack — emitted right
   *  AFTER the snapshot 'state' event so volatile state wins over anything
   *  stale inside the snapshot itself. */
  private pendingReplayEvents: ReplayEvent[] | null = null

  constructor(code: string, profile: RoomProfile, relayUrl?: string) {
    this.code = code
    this.profile = profile
    this.socket = io(relayUrl || RELAY_SOCKET_URL, {
      transports: ['websocket', 'polling'],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 12000,
    })

    this.socket.on('connect', () => {
      // Join (or re-join after a reconnect) — the server answers with a full
      // room snapshot so late joiners and reconnecting clients are in sync.
      const wasLost = this.lostSince != null
      this.lostSince = null
      this.joined = false
      this.joinPromise = new Promise<RoomSnapshot>((resolve, reject) => {
        let settled = false
        // A lost join ack must never leave joinPromise pending forever (the
        // UI would spin on "Connecting…" with no recovery): race the ack
        // against a timer that rejects with a typed error and fires the same
        // 'joinerror' event the refused-ack path uses, so the session view's
        // dead-end renders. The timer is cleared the moment the ack lands.
        const timer = setTimeout(() => {
          if (settled) return
          settled = true
          this.joinCancel = null
          this.emitLocal('joinerror', 'timeout')
          reject(new RoomJoinTimeoutError())
        }, JOIN_ACK_TIMEOUT_MS)
        // The line dropping mid-join means the ack can never arrive — cancel
        // instead of letting the timer later report a bogus 'timeout' while
        // the client is honestly auto-reconnecting.
        this.joinCancel = () => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          this.joinCancel = null
          reject(new Error('Join cancelled — the connection dropped before an answer.'))
        }
        this.socket.emit(
          'join',
          {
            code: this.code,
            name: this.profile.name,
            device: this.profile.device,
            clientId: getClientId(),
            // Lean join: snapshots ship file METADATA only (no chunk payloads),
            // so a room holding tens of MB of files never rides one huge frame
            // into every late joiner. Chunks are fetched on demand through
            // pullFile() ('file:pull'). Older relays ignore the flag and send
            // the legacy fat snapshot — both shapes are handled below.
            leanFiles: true,
            // Q3 reconnect continuity: only a rejoin after a lost line asks
            // for the relay's memory-only replay of volatile live-state
            // (pointer positions, spotlight, raised hands, captions…).
            replay: wasLost,
          },
          (res: AckResult) => {
            if (settled) return // late ack after a timeout/cancel — nothing to settle
            settled = true
            clearTimeout(timer)
            this.joinCancel = null
            if (res.ok && res.pending === true) {
              // Q3: parked by the host's waiting-room gate — NOT joined yet,
              // no state set. The timeout timer is cleared so parking never
              // degrades into a fake 'joinerror'; the wait:admitted listener
              // completes the join later, or wait:denied ends it honestly.
              this.emitLocal('pending', { waitId: res.waitId })
              return
            }
            if (res.ok) {
              this.joined = true
              this.seedChunkLedger(res.state as RoomSnapshot)
              this.emitLocal('conn', 'connected')
              if (wasLost) this.emitLocal('reconnected', {})
              this.pendingReplayEvents = Array.isArray(res.replay) ? (res.replay as ReplayEvent[]) : null
              resolve(res.state as RoomSnapshot)
            } else {
              this.emitLocal('joinerror', res.reason ?? res.error ?? 'unknown')
              reject(new RoomJoinRefusedError(res.error ?? 'Could not join session'))
            }
          },
        )
      })
      this.joinPromise
        .then((state) => {
          this.emitLocal('state', state)
          // Replay continuity lands AFTER the snapshot so the newest volatile
          // continuity state always wins the last write.
          const events = this.pendingReplayEvents
          this.pendingReplayEvents = null
          if (events) this.emitLocal('replay', { events })
        })
        .catch(() => undefined)
    })

    this.socket.on('disconnect', (reason) => {
      // The pending join can never be acked once the line is down.
      this.joinCancel?.()
      if (reason === 'io server disconnect' || reason === 'io client disconnect') {
        this.emitLocal('conn', 'closed')
      } else {
        this.lostSince = Date.now()
        this.emitLocal('conn', 'reconnecting')
      }
    })

    this.socket.io.on('reconnect_attempt', () => this.emitLocal('conn', 'reconnecting'))
    this.socket.on('connect_error', () => {
      if (!this.socket.connected) this.emitLocal('conn', 'offline')
    })

    // Server -> client broadcasts
    this.socket.on('presence', (p: { participants: Participant[] }) =>
      this.emitLocal('presence', p),
    )
    this.socket.on('text:new', (t: RelayChatMsg) => this.emitLocal('text', t))
    this.socket.on('text:cleared', () => this.emitLocal('textcleared', {}))
    this.socket.on('file:new', (f: FileMeta) => {
      if (!this.chunkTotals.has(f.fileId)) this.chunkTotals.set(f.fileId, f.chunkCount)
      if (!this.chunkPresence.has(f.fileId)) this.chunkPresence.set(f.fileId, new Set())
      this.emitLocal('filenew', f)
    })
    this.socket.on('file:chunk', (c: { fileId: string; index: number; data: string }) => {
      // Ledger first, listeners second: a pull loop polling between events
      // must never see a delivered chunk that presence does not count yet.
      let present = this.chunkPresence.get(c.fileId)
      if (!present) {
        present = new Set()
        this.chunkPresence.set(c.fileId, present)
      }
      present.add(c.index)
      this.emitLocal('filechunk', c)
    })
    this.socket.on('file:complete', (c: { fileId: string }) => this.emitLocal('filecomplete', c))
    this.socket.on('file:removed', (c: { fileId: string }) => {
      this.chunkPresence.delete(c.fileId)
      this.chunkTotals.delete(c.fileId)
      this.emitLocal('fileremoved', c)
    })
    this.socket.on('draw:segment', (s: Stroke) => this.emitLocal('drawsegment', s))
    this.socket.on('draw:undo', (c: { strokeId: string }) => this.emitLocal('drawundo', c))
    this.socket.on('draw:cleared', () => this.emitLocal('drawcleared', {}))
    this.socket.on('chat:new', (m: RelayChatMsg) => this.emitLocal('chat', m))
    this.socket.on('poll:update', (p: { poll: Poll }) => this.emitLocal('poll', p.poll))
    this.socket.on('doc:changed', (p: { doc: NoteDoc }) => this.emitLocal('doc', p.doc))
    this.socket.on('room:closed', () => this.emitLocal('closed', {}))
    this.socket.on('session:title', (p: { code: string; title: string | null }) =>
      this.emitLocal('title', p),
    )
    this.socket.on('app:event', (m: RelayAppEvent) => this.emitLocal('appevent', m))
    this.socket.on('rtc:signal', (m: { from: string; data: unknown }) =>
      this.emitLocal('rtcsignal', m),
    )

    // -- Q3 resilience + presence + waiting-room gate ---------------------------
    this.socket.on('relay:health', (h: RelayHealth) => this.emitLocal('degraded', h))
    this.socket.on('gate:changed', (g: { enabled: boolean }) => this.emitLocal('gate', g))
    this.socket.on('wait:new', (p: { participant: PendingJoin }) =>
      this.emitLocal('wait', { event: 'new', participant: p.participant }),
    )
    this.socket.on('wait:left', (p: { waitId: string }) =>
      this.emitLocal('wait', { event: 'left', waitId: p.waitId }),
    )
    this.socket.on(
      'wait:admitted',
      (m: { selfId: string; state: RoomSnapshot; replay?: ReplayEvent[] }) => {
        // Exactly the successful-join-ack completion path: mark joined,
        // reseed the pull ledger, announce the state, then the reconnected
        // beat (every gate park ends in a fresh join from the client's point
        // of view), then replay continuity if the relay sent one.
        this.joined = true
        this.seedChunkLedger(m.state)
        this.emitLocal('conn', 'connected')
        this.emitLocal('state', m.state)
        this.emitLocal('reconnected', {})
        if (Array.isArray(m.replay)) this.emitLocal('replay', { events: m.replay })
      },
    )
    this.socket.on('wait:denied', (p: { reason: string }) => this.emitLocal('waitdenied', p))
  }

  // ------------------------------------------------------------- subscription
  on(event: string, cb: Listener): () => void {
    let set = this.listeners.get(event)
    if (!set) {
      set = new Set()
      this.listeners.set(event, set)
    }
    set.add(cb)
    return () => {
      set?.delete(cb)
    }
  }

  private emitLocal(event: string, payload: unknown) {
    this.listeners.get(event)?.forEach((cb) => {
      try {
        cb(payload)
      } catch (e) {
        console.error(`relay listener error [${event}]`, e)
      }
    })
  }

  // ------------------------------------------------------------------- connect
  // (whenReady() was removed: it had no callers and could hang forever when
  // the connect handshake never produced a snapshot — use the 'state' event.)

  // ------------------------------------------------------------------ ack util
  private ack<T = AckResult>(event: string, payload: unknown, timeoutMs = 15000): Promise<T & AckResult> {
    return new Promise((resolve, reject) => {
      let done = false
      const timer = setTimeout(() => {
        if (!done) {
          done = true
          reject(new Error('The session is not responding. Check your connection.'))
        }
      }, timeoutMs)
      this.socket.timeout(timeoutMs).emit(event, payload, (err: unknown, res: unknown) => {
        if (done) return
        done = true
        clearTimeout(timer)
        if (err) {
          reject(new Error('The session is not responding. Check your connection.'))
          return
        }
        resolve(res as T & AckResult)
      })
    })
  }

  private assertJoined() {
    if (!this.joined) throw new Error('Not connected to the session yet.')
  }

  /**
   * Hard-reset the transport and reconnect from scratch. Automatic
   * reconnection can get stuck (relay asleep after a long idle period,
   * engine backoff against a dead socket); this closes the underlying
   * engine connection and dials again — same room, same code.
   */
  forceReconnect() {
    // stopReconnecting() disabled auto-reconnection after a definitive
    // refusal — an explicit re-dial re-arms it so the normal loop resumes.
    this.socket.io.reconnection(true)
    try {
      this.socket.io.engine?.close()
    } catch {
      // engine may already be down; the connect() below re-dials anyway
    }
    if (!this.socket.connected) this.socket.connect()
  }

  /**
   * Stop the background reconnection loop while keeping the client usable.
   * A definitively refused join (session ended / expired / unknown code)
   * otherwise re-fires on every reconnect against a refused code, forever.
   * "Try again" (forceReconnect) re-arms auto-reconnection and dials again.
   */
  stopReconnecting() {
    // Typed manager API. Also sets the manager's skipReconnect flag, so any
    // already-scheduled reconnect attempt becomes a no-op — the rejoin storm
    // stops immediately.
    this.socket.io.reconnection(false)
    if (this.socket.connected) {
      // Tear the live link down too: a refused join has no room to stay in,
      // and leaving it up would end in a bogus "reconnecting" state once the
      // server pings the idle socket out (with auto-reconnection off, that
      // state would never recover). socket.disconnect() reports one honest
      // 'io client disconnect' and keeps the constructor handlers, so
      // forceReconnect() still dials again afterwards.
      this.socket.disconnect()
    }
  }

  // ----------------------------------------------------------------- actions
  async sendText(id: string, content: string) {
    this.assertJoined()
    const res = await this.ack('text:send', { id, content })
    if (!res.ok) throw new Error(res.error ?? 'Could not send')
  }

  async clearTexts() {
    this.assertJoined()
    const res = await this.ack('text:clear', {})
    if (!res.ok) throw new Error(res.error ?? 'Could not clear')
  }

  async sendFile(
    file: File,
    fileId: string,
    onProgress: (sentChunks: number, totalChunks: number) => void,
    relPath?: string,
    slot?: string,
  ) {
    this.assertJoined()
    const chunkCount = Math.max(1, Math.ceil(file.size / CHUNK_SIZE))
    const res = await this.ack('file:start', {
      fileId,
      name: file.name,
      relPath,
      slot,
      size: file.size,
      type: file.type || 'application/octet-stream',
      chunkCount,
    })
    if (!res.ok) throw new Error(res.error ?? 'Could not start the transfer')
    for (let i = 0; i < chunkCount; i++) {
      const blob = file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
      const data = await blobToBase64(blob)
      const cres = await this.ack('file:chunk', { fileId, index: i, data }, 30000)
      if (!cres.ok) throw new Error(cres.error ?? 'Transfer interrupted')
      onProgress(i + 1, chunkCount)
    }
    const eres = await this.ack('file:end', { fileId })
    if (!eres.ok) throw new Error(eres.error ?? 'Transfer interrupted at the end')
  }

  async removeFile(fileId: string) {
    this.assertJoined()
    const res = await this.ack('file:remove', { fileId })
    if (!res.ok) throw new Error(res.error ?? 'Could not remove the file')
  }

  /**
   * Fetch the stored chunks of a file whose metadata arrived without
   * payloads (lean join snapshot). Loops acked 'file:pull' requests — the
   * relay unicasts each batch as regular 'file:chunk' events, merged by the
   * normal handler — until every chunk is present locally, the relay has
   * nothing new from the requested offset (the sender is still uploading),
   * or the relay refuses (typed FilePullRefusedError). Paced well under the
   * relay's 20 pulls/s cap. `complete` reports whether this device ended up
   * holding every chunk — false simply means the rest is still on the
   * sender's side; ask again later or let live broadcasts fill the row.
   */
  async pullFile(
    fileId: string,
    onProgress?: (received: number) => void,
  ): Promise<{ complete: boolean }> {
    this.assertJoined()
    const inFlight = this.pullJobs.get(fileId)
    if (inFlight) return inFlight
    const job = this.runPullLoop(fileId, onProgress).finally(() => {
      this.pullJobs.delete(fileId)
    })
    this.pullJobs.set(fileId, job)
    return job
  }

  private async runPullLoop(
    fileId: string,
    onProgress?: (received: number) => void,
  ): Promise<{ complete: boolean }> {
    const chunkCount = this.chunkTotals.get(fileId)
    if (chunkCount == null) {
      throw new FilePullRefusedError('This file is no longer shared in the session.')
    }
    const countPresent = () => this.chunkPresence.get(fileId)?.size ?? 0
    const firstMissing = () => {
      const have = this.chunkPresence.get(fileId) ?? NO_CHUNKS
      for (let i = 0; i < chunkCount; i++) if (!have.has(i)) return i
      return null
    }
    const report = () => onProgress?.(countPresent())

    const miss0 = firstMissing()
    if (miss0 === null) {
      report()
      return { complete: true } // everything already merged (fat snapshot / live fill)
    }

    // fromByte is a byte offset into the file; fixed CHUNK_SIZE maps it
    // straight to a chunk index. Ask for what is actually missing, so live
    // chunks the row already merged are never re-fetched.
    let fromByte = miss0 * CHUNK_SIZE
    let lastFromByte = -1
    // The relay skips chunks it does not store yet, so one batch can deliver
    // beyond a still-missing index and the offset can revisit it once. The
    // iteration ceiling is a hard backstop against any surprise cycle.
    for (let guard = 0; guard <= chunkCount + 16; guard++) {
      const before = countPresent()
      const res = await this.ack<FilePullAck>('file:pull', { fileId, fromByte }, PULL_ACK_TIMEOUT_MS)
      if (!res.ok) {
        throw new FilePullRefusedError(
          typeof res.error === 'string' && res.error ? res.error : 'The relay refused the download.',
        )
      }
      // The acked batch arrives as unicast file:chunk events (merged by the
      // normal handler). Wait for it to land before asking for more — both
      // to keep the next request honest and to stay far below the pull cap.
      await this.waitForChunkBatch(fileId, before + res.sent, onProgress)
      report()
      if (firstMissing() === null) return { complete: true }
      if (res.sent === 0 || fromByte === lastFromByte) {
        // Nothing (new) from this offset: the remaining chunks are still on
        // the sender's side of an in-flight upload. Stop honestly — live
        // broadcasts keep filling the row meanwhile.
        return { complete: false }
      }
      lastFromByte = fromByte
      const miss = firstMissing()
      fromByte = miss !== null ? miss * CHUNK_SIZE : res.nextByte
      await sleep(PULL_GAP_MS)
    }
    return { complete: firstMissing() === null }
  }

  /**
   * Wait until the chunk ledger absorbs the batch the ack promised
   * (target = held before + sent). Some sent chunks may be ones this device
   * already held — the relay re-serves from the requested offset — so the
   * target can legitimately stay out of reach: bail once the ledger goes
   * quiet for PULL_QUIET_MS, and only a genuinely dead line (nothing at all
   * within PULL_STALL_MS) throws.
   */
  private async waitForChunkBatch(
    fileId: string,
    target: number,
    onProgress?: (received: number) => void,
  ): Promise<void> {
    const deadline = Date.now() + PULL_STALL_MS
    let last = -1
    let changedAt = Date.now()
    for (;;) {
      const now = this.chunkPresence.get(fileId)?.size ?? 0
      if (now >= target) return
      if (now !== last) {
        last = now
        changedAt = Date.now()
        onProgress?.(now)
      } else if (Date.now() - changedAt >= PULL_QUIET_MS) {
        return
      }
      if (Date.now() >= deadline) {
        throw new Error('The download stalled. Check the connection, then try again.')
      }
      await sleep(25)
    }
  }

  /**
   * Rebuild the pull ledger from a (re)join snapshot. Fat snapshots carry
   * chunk arrays — mark what this device already holds; lean snapshots carry
   * metadata only — everything needs pulling. Live 'file:chunk' events
   * (broadcasts and pull batches alike) extend the ledger from here on, so
   * a file mid-transfer when a lean joiner arrives keeps filling normally.
   */
  private seedChunkLedger(state: RoomSnapshot) {
    this.chunkPresence.clear()
    this.chunkTotals.clear()
    if (!Array.isArray(state.files)) return
    for (const f of state.files) {
      this.chunkTotals.set(f.fileId, f.chunkCount)
      const present = new Set<number>()
      if (Array.isArray(f.chunks)) {
        f.chunks.forEach((c, i) => {
          if (c != null) present.add(i)
        })
      }
      this.chunkPresence.set(f.fileId, present)
    }
  }

  sendDrawSegment(stroke: Stroke) {
    // High-frequency, fire-and-forget (server relays to others and stores it).
    this.socket.emit('draw:segment', stroke)
  }

  async undoStroke(strokeId: string): Promise<boolean> {
    this.assertJoined()
    const res = await this.ack<{ removed: boolean }>('draw:undo', { strokeId })
    return Boolean(res.removed)
  }

  async clearDrawing() {
    this.assertJoined()
    const res = await this.ack('draw:clear', {})
    if (!res.ok) throw new Error(res.error ?? 'Could not clear the board')
  }

  async sendChat(id: string, content: string) {
    this.assertJoined()
    const res = await this.ack('chat:send', { id, content })
    if (!res.ok) throw new Error(res.error ?? 'Could not send')
  }

  async createPoll(pollId: string, question: string, options: string[]) {
    this.assertJoined()
    const res = await this.ack('poll:create', { pollId, question, options })
    if (!res.ok) throw new Error(res.error ?? 'Could not create the poll')
  }

  async votePoll(pollId: string, optionIndex: number) {
    this.assertJoined()
    const res = await this.ack('poll:vote', { pollId, optionIndex })
    if (!res.ok) throw new Error(res.error ?? 'Could not vote')
  }

  /**
   * Save the shared note. `baseRev` is the revision this edit started from;
   * on conflict the ack carries the current doc (ok=false, conflict=true).
   * Refusals (too long, invalid revision) carry a human `error` string.
   */
  async sendDoc(
    content: string,
    baseRev: number,
  ): Promise<{ ok: boolean; conflict?: boolean; doc?: NoteDoc; error?: string }> {
    this.assertJoined()
    return this.ack('doc:update', { content, baseRev })
  }

  /** Relay a WebRTC signaling envelope to one participant (or the whole room). */
  async sendSignal(data: unknown, to?: string) {
    this.assertJoined()
    const res = await this.ack('rtc:signal', { data, to })
    if (!res.ok) throw new Error(res.error ?? 'Could not deliver the connection signal')
  }

  /**
   * Generic room-scoped app event (hand raise, reactions, slides, captions…).
   * - persist: true  → stored in the room, echoed to EVERYONE (sender included)
   *   so all clients share one apply-path; optimistic senders dedupe via `from`.
   * - persist: false → forwarded only: direct to `to`, or to everyone else.
   */
  async sendAppEvent(type: string, payload?: unknown, opts?: { persist?: boolean; to?: string }) {
    this.assertJoined()
    const res = await this.ack('app:emit', {
      type,
      payload: payload ?? null,
      persist: opts?.persist === true,
      to: opts?.to,
    })
    if (!res.ok) throw new Error(res.error ?? 'Could not send')
  }

  // ------------------------------------------- Q3 host controls + idle presence
  // Fire-and-forget controls with an optional ack callback. The relay enforces
  // host-only rights server-side (earliest joinedAt participant); a non-host
  // caller simply receives {ok:false, reason:'host only'} through the callback.

  /** Host: open or close the waiting-room gate for new arrivals. */
  setGate(enabled: boolean, onAck?: (res: AckResult) => void) {
    this.socket.emit('room:gate', { enabled }, (res: AckResult) => onAck?.(res))
  }

  /** Host: admit or deny one parked waiting-room arrival. */
  decideWaiting(waitId: string, admit: boolean, onAck?: (res: AckResult) => void) {
    this.socket.emit('wait:decide', { waitId, admit }, (res: AckResult) => onAck?.(res))
  }

  /** Host: ask every other device in the room to mute itself (call:muteall). */
  muteAll(onAck?: (res: AckResult) => void) {
    this.socket.emit('room:muteall', {}, (res: AckResult) => onAck?.(res))
  }

  /** Any participant: report this device's idle flag to the whole roster. */
  emitIdle(idle: boolean, onAck?: (res: AckResult) => void) {
    this.socket.emit('presence:idle', { idle }, (res: AckResult) => onAck?.(res))
  }

  /** Update the display name by re-joining (server upserts the participant). */
  rename(name: string) {
    this.profile.name = name
    if (this.socket.connected) {
      this.socket.emit(
        'join',
        {
          code: this.code,
          name: this.profile.name,
          device: this.profile.device,
          clientId: getClientId(),
          // Same lean-join flag as the connect path — a rename re-joins and
          // would otherwise pull the whole chunk payload snapshot back in.
          leanFiles: true,
        },
        () => undefined,
      )
    }
  }

  disconnect() {
    this.socket.removeAllListeners()
    this.socket.io.removeAllListeners()
    this.socket.disconnect()
    this.listeners.clear()
  }
}
