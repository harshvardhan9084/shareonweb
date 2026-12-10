// Shared types used by both the Next.js app and (mirrored) by the relay service.

export type DeviceType = 'phone' | 'tablet' | 'desktop'

export interface SessionInfo {
  id: string
  code: string // raw 6-character code, e.g. "7K2T29"
  appId: string
  title: string | null
  createdAt: string // ISO
  expiresAt: string // ISO
  closed: boolean
}

export interface Participant {
  id: string
  name: string
  device: DeviceType
  joinedAt: string
  /** Q3 presence: true while the device reports itself idle (presence:idle). */
  idle?: boolean
}

export interface TextItem {
  id: string
  content: string
  from: string
  device: string
  at: string
}

export type ChatMsg = TextItem

export interface FileMeta {
  fileId: string
  name: string
  /** Relative path inside the sender's folder (Folder Share only). */
  relPath?: string
  /** Logical bucket (e.g. "presentation") — lets panels filter files by purpose. */
  slot?: string
  /** Stable per-tab sender id — clients compare with their own to mark "mine". */
  ownerId?: string
  size: number
  type: string
  chunkCount: number
  complete: boolean
  from: string
  device: string
  at: string
  /** Only present in room-state snapshots (full history for late joiners). */
  chunks?: (string | null)[]
}

export interface Stroke {
  strokeId: string
  ownerId: string
  color: string
  size: number
  mode: 'draw' | 'erase'
  points: number[][] // [[x, y], ...] normalized 0..1
}

export interface Poll {
  id: string
  question: string
  options: { text: string; votes: number }[]
  createdAt: string
}

/** One shared plain-text note per room (the Notepad app). */
export interface NoteDoc {
  content: string
  rev: number
  updatedBy: string
  updatedAt: string
}

/**
 * Generic app-level event (hand raise, reactions, slide changes, captions,
 * location pings…). Persisted events ride the room snapshot so late joiners
 * can rebuild state; volatile events are live-only.
 */
export interface AppEvent {
  from: string
  name: string
  device: string
  type: string
  payload: unknown
  at: string
}

export interface RoomSnapshot {
  code: string
  createdAt: string
  /** Cosmetic session title (registry PATCH). Null when the session is untitled. */
  title?: string | null
  selfId: string
  participants: Participant[]
  /** Q3 waiting-room gate state — always present in relay snapshots. */
  gate?: { enabled: boolean }
  /** Q3 parked gate arrivals — included ONLY in snapshots requested by the
   *  host (the earliest joinedAt participant). */
  waiting?: PendingJoin[]
  texts: TextItem[]
  chat: ChatMsg[]
  polls: Poll[]
  strokes: Stroke[]
  files: FileMeta[]
  doc: NoteDoc | null
  appEvents: AppEvent[]
}

// ---------------------------------------------------------------------------
// Q3 relay resilience additions (shared with the relay service; all of this
// state lives in relay memory only — it is never written to the store).
// ---------------------------------------------------------------------------

/** One parked waiting-room arrival the host can admit or deny. */
export interface PendingJoin {
  waitId: string
  clientId: string
  name: string
  device: string
  joinedAt: number
}

/** One sanitized room broadcast kept in the relay's bounded replay ring and
 *  handed back to reconnecting clients for volatile-state continuity. */
export interface ReplayEvent {
  seq: number
  type: string
  payload: Record<string, unknown>
}

/** Degraded-health report carried by the `relay:health` event and /healthz. */
export interface RelayHealth {
  ok: boolean
  reasons: string[]
}
