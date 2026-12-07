'use client'

// The AI tools' shared client plumbing: one status fetch (is AI configured,
// what limits apply), a localStorage day-meter for the instant usage chip,
// and callAiTask() — the single fetch wrapper every AI tool uses. The meter
// is UX honesty, not security: the server's limiter is the real gate.

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

export interface AiStatus {
  configured: boolean
  mock: boolean
  limits: { perMinute: number; dailyPerIp: number; globalDaily: number; durable: boolean }
  usage: { remainingToday: number; resetAt: number }
}

export interface AiCallResult {
  text: string
  provider?: string
  model?: string
  remainingToday?: number
}

export class AiCallError extends Error {
  constructor(
    message: string,
    readonly kind: 'quota' | 'busy' | 'unconfigured' | 'error',
    readonly retryAfterSec?: number,
  ) {
    super(message)
    this.name = 'AiCallError'
  }
}

// Versioned key (was 'kontivo-ai-usage'). The legacy key is read as a
// fallback and migrated to the versioned key on the next bump.
const LS_KEY = 'sow-ai-usage-v1'
const LS_KEY_LEGACY = 'kontivo-ai-usage'

interface StoredUsage {
  day: string
  used: number
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function readLocal(): StoredUsage {
  if (typeof window === 'undefined') return { day: todayKey(), used: 0 }
  try {
    const raw = window.localStorage.getItem(LS_KEY) ?? window.localStorage.getItem(LS_KEY_LEGACY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredUsage> | null
      if (
        parsed &&
        typeof parsed.day === 'string' &&
        Number.isFinite(parsed.used) &&
        parsed.day === todayKey()
      ) {
        return { day: parsed.day, used: parsed.used as number }
      }
    }
  } catch {
    /* storage may be unavailable; the meter simply starts at zero */
  }
  return { day: todayKey(), used: 0 }
}

function bumpLocal(): number {
  const u = readLocal()
  const next: StoredUsage = { day: todayKey(), used: u.used + 1 }
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('sow:ai-usage'))
  return next.used
}

/** The localStorage day-counter as an external store — React's own
 *  hydration-safe subscription, no setState-in-effect. */
function subscribeUsage(onChange: () => void): () => void {
  window.addEventListener('sow:ai-usage', onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener('sow:ai-usage', onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Fetch (and poll, lightly) the AI status for the meter + notices. */
export function useAiStatus(): AiStatus | null {
  const [status, setStatus] = useState<AiStatus | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => {
      // Hidden tabs skip the poll; becoming visible triggers one load instead.
      if (document.hidden) return
      fetch('/api/ai/status', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: AiStatus | null) => {
          if (alive && j) setStatus(j)
        })
        .catch(() => {})
    }
    const onVisibility = () => {
      if (!document.hidden) load()
    }
    load()
    const t = window.setInterval(load, 120_000)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      alive = false
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])
  return status
}

/** The localStorage day-counter — shows on every device even before the
 *  first server round-trip, and survives reloads. */
export function useLocalUsage(): number {
  return useSyncExternalStore(
    subscribeUsage,
    () => readLocal().used,
    () => 0,
  )
}

/** One AI task call. Updates the local meter on success; throws AiCallError
 *  with a human-safe message otherwise. */
export async function callAiTask(
  task:
    | 'summarize'
    | 'chat-doc'
    | 'email'
    | 'meeting-notes'
    | 'translate'
    | 'grammar'
    | 'flashcards'
    | 'quiz'
    | 'math',
  payload: Record<string, unknown>,
): Promise<AiCallResult> {
  let res: Response
  try {
    res = await fetch(`/api/ai/${task}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    throw new AiCallError('Could not reach the AI service. Check your connection.', 'error')
  }
  let json: { ok?: boolean; text?: string; error?: string; provider?: string; model?: string }
  try {
    json = (await res.json()) as typeof json
  } catch {
    throw new AiCallError('The AI service answered something unreadable.', 'error')
  }
  if (!res.ok || !json.ok || !json.text) {
    const retryAfter = Number(res.headers.get('Retry-After') || 0) || undefined
    if (res.status === 429) {
      throw new AiCallError(
        json.error || 'Rate limited — try again shortly.',
        'quota',
        retryAfter,
      )
    }
    if (res.status === 503) {
      throw new AiCallError(json.error || 'AI is not configured yet.', 'unconfigured')
    }
    throw new AiCallError(json.error || 'The AI answer failed.', 'error')
  }
  const remainingHeader = res.headers.get('X-RateLimit-Remaining')
  bumpLocal()
  return {
    text: json.text,
    provider: json.provider,
    model: json.model,
    remainingToday: remainingHeader !== null ? Number(remainingHeader) : undefined,
  }
}
