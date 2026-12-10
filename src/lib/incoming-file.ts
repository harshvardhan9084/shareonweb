// The incoming mailbox: payloads that arrive from outside the tab — the OS
// share target (PWA install), PWA file launches (window.launchQueue) and,
// later, any other surface that wants to hand files or text to a tool.
//
// One payload at a time, replaced on every write, read-and-clear on take.
// Nothing persists: the payload lives only in this tab's memory (shared
// files themselves wait in the service worker's cache slot under a token —
// see public/sw.js — and are reassembled into File objects before they get
// here). Consumers adopt on mount and on subscribe, so a payload written
// before a surface exists is picked up the moment that surface mounts.

import { useSyncExternalStore } from 'react'

export interface IncomingPayload {
  /** Real File objects, ready to send or open. Absent for text-only shares. */
  files?: File[]
  /** Shared text (share target "text" field). */
  text?: string
  /** Shared title, if the OS supplied one. */
  title?: string
  /** Shared URL, if the OS supplied one. */
  url?: string
  /** Share-target token: the sw.js cache slot the files wait under. */
  token?: string
}

let current: IncomingPayload | null = null
const subscribers = new Set<() => void>()

function notify(): void {
  for (const cb of subscribers) cb()
}

/** Replace the current payload and wake every subscriber. */
export function setIncoming(p: IncomingPayload): void {
  // Shallow copy: callers keep ownership of their array; the mailbox holds
  // the snapshot it was given.
  current = { ...p }
  notify()
}

/** Read the payload without clearing it. Stable reference between writes. */
export function peekIncoming(): IncomingPayload | null {
  return current
}

/**
 * Read-and-clear. Also notifies: external-store readers
 * (useSyncExternalStore) must see the cleared snapshot, not a stale one.
 */
export function takeIncoming(): IncomingPayload | null {
  const p = current
  current = null
  if (p) notify()
  return p
}

/** Drop the payload without reading it. */
export function clearIncoming(): void {
  current = null
  notify()
}

/** Subscribe to payload changes. Returns the unsubscribe function. */
export function subscribeIncoming(cb: () => void): () => void {
  subscribers.add(cb)
  return () => {
    subscribers.delete(cb)
  }
}

const getServerSnapshot = (): IncomingPayload | null => null

/**
 * React view of the mailbox: `payload` tracks set/take/clear through the
 * subscription; `take` is the stable read-and-clear for imperative
 * adoption (no state is set inside effects — callers act on the payload
 * and the store itself notifies).
 */
export function useIncomingFiles(): {
  payload: IncomingPayload | null
  take: () => IncomingPayload | null
} {
  const payload = useSyncExternalStore(subscribeIncoming, peekIncoming, getServerSnapshot)
  return { payload, take: takeIncoming }
}
