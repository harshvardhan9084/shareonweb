'use client'

// One-click session start: create it, remember it, go straight into it.
// Used by the Discover hero, the header menu, app landing pages and the
// ended-session screen — every "do it" surface shares this one path.

import { createSession } from '@/lib/api'
import { defaultVariantId, getApp } from '@/lib/registry'
import { usePlatform } from '@/lib/store'
import { toast } from 'sonner'

/** In-flight starts, keyed by the requested id — a double-click must not
 * create two live sessions (two POSTs and two recents entries). While one
 * start for an id is running, further calls join the same promise. */
const inFlightStarts = new Map<string, Promise<boolean>>()
/** Global in-flight lock: two DIFFERENT ids clicked while one start is
 * running must not double-create either — one session creation at a time,
 * no matter which surface fired. */
let inFlightAny: Promise<boolean> | null = null

/**
 * One-click session start. Accepts either a tool id ('share') or a variant id
 * ('drop'): tools with modes start the tool's session (one session serves
 * every mode); instant tools never create sessions — they just open.
 */
export async function quickStart(appOrVariantId: string): Promise<boolean> {
  // Global check first: any in-flight start (for any id) owns the creation.
  if (inFlightAny) return inFlightAny
  const pending = inFlightStarts.get(appOrVariantId)
  if (pending) return pending
  const run = doQuickStart(appOrVariantId)
  inFlightAny = run
  inFlightStarts.set(appOrVariantId, run)
  void run.finally(() => {
    if (inFlightAny === run) inFlightAny = null
    if (inFlightStarts.get(appOrVariantId) === run) inFlightStarts.delete(appOrVariantId)
  })
  return run
}

async function doQuickStart(appOrVariantId: string): Promise<boolean> {
  const app = getApp(appOrVariantId)
  if (app?.kind === 'instant') {
    usePlatform.getState().openApp(app.id)
    return true
  }
  try {
    const appId =
      app && !app.variants?.some((v) => v.id === appOrVariantId)
        ? defaultVariantId(app)
        : appOrVariantId
    const session = await createSession(appId)
    const store = usePlatform.getState()
    store.setActiveSession(session)
    store.addRecent({
      code: session.code,
      appId: session.appId,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      title: session.title,
    })
    store.navigate({ name: 'session', code: session.code })
    return true
  } catch (err) {
    toast.error(
      err instanceof Error ? err.message : 'Could not start the session, please try again.',
    )
    // Fall back to the tool page, where starting is still one click away.
    usePlatform.getState().openApp(appOrVariantId)
    return false
  }
}
