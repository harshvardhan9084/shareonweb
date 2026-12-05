// The AI rate limiter — layered, because one layer is never enough.
//
// The owner's rule: "do a better (better != Less) rate limiting" — better
// means MORE protection without making the tools unusable. On Vercel's
// serverless runtime there is no shared memory between lambda instances, so
// the limiter is built in tiers, each honest about what it can guarantee:
//
//   L1  Concurrency gate (per instance)   — protects upstream quota from
//                                           burst pile-ups.
//   L2  Burst window (per IP, sliding)    — 8 tasks / minute / IP.
//   L3  Daily quota (per IP, UTC day)     — 25 tasks / day / IP.
//   L4  Global daily budget (per instance, best-effort) — cost ceiling.
//   L5  Durable counters (Upstash REST)   — when the owner sets
//                                           UPSTASH_REDIS_REST_URL/TOKEN,
//                                           L2/L3 counters become shared
//                                           across all instances; without
//                                           them the memory tiers still
//                                           protect every instance and the
//                                           client-side meter keeps the UX
//                                           honest. Fail-open on Upstash
//                                           errors: a limiter outage must
//                                           never take the tools down.
//
// Every answer carries the headers the UI meters read: X-RateLimit-Limit,
// X-RateLimit-Remaining, X-RateLimit-Reset. 429s carry Retry-After.

const BURST_PER_MIN = Number(process.env.AI_BURST_PER_MIN || 8)
const DAILY_PER_IP = Number(process.env.AI_DAILY_IP || 25)
const GLOBAL_DAILY = Number(process.env.AI_GLOBAL_DAILY || 400)
const MAX_CONCURRENCY = Number(process.env.AI_MAX_CONCURRENCY || 3)

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL || ''
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || ''
const UPSTASH_ON = Boolean(UPSTASH_URL && UPSTASH_TOKEN)

const DAY_MS = 24 * 60 * 60 * 1000
const MINUTE_MS = 60 * 1000

/** UTC-midnight of the day containing `now`. */
function dayStart(now: number): number {
  const d = new Date(now)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
}

/* ------------------------------------------------------------------ */
/* Memory tiers (per instance)                                         */
/* ------------------------------------------------------------------ */

interface BurstEntry {
  hits: number[]
}
interface DayEntry {
  day: number
  count: number
}

const bursts = new Map<string, BurstEntry>()
const days = new Map<string, DayEntry>()
let globalDay = dayStart(Date.now())
let globalCount = 0

function prune(now: number): void {
  if (bursts.size > 5000) {
    for (const [k, v] of bursts) {
      v.hits = v.hits.filter((t) => now - t < MINUTE_MS)
      if (v.hits.length === 0) bursts.delete(k)
    }
  }
  if (days.size > 20000) {
    const today = dayStart(now)
    for (const [k, v] of days) if (v.day !== today) days.delete(k)
  }
}

/* ------------------------------------------------------------------ */
/* L5 — durable counters over Upstash REST (optional)                  */
/* ------------------------------------------------------------------ */

async function upstashCount(key: string, windowSec: number): Promise<number | null> {
  if (!UPSTASH_ON) return null
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 1500)
  try {
    const res = await fetch(`${UPSTASH_URL}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify([
        ['INCR', key],
        ['EXPIRE', key, String(windowSec), 'NX'],
      ]),
      signal: ctrl.signal,
    })
    if (!res.ok) return null
    const json = (await res.json()) as { result?: Array<{ result?: number }> }
    const n = json.result?.[0]?.result
    return typeof n === 'number' ? n : null
  } catch {
    return null // fail-open: limiter outage never blocks the tools
  } finally {
    clearTimeout(t)
  }
}

export interface LimitDecision {
  allowed: boolean
  /** Seconds until the client may retry (present only on refusal). */
  retryAfter?: number
  /** For the response headers. */
  limit: number
  remainingToday: number
  /** Epoch ms when the daily counter resets. */
  resetAt: number
}

/**
 * Consume one AI task for `ip` under `bucket` ('ai' groups all AI tasks —
 * one attacker rotating endpoints must not multiply their quota).
 */
export async function consumeAiLimit(ip: string, now = Date.now()): Promise<LimitDecision> {
  prune(now)
  const today = dayStart(now)
  const resetAt = today + DAY_MS
  const dayLeft = Math.max(1, Math.ceil((resetAt - now) / 1000))

  // L4 — global budget first (cheapest check, protects cost).
  if (globalDay !== today) {
    globalDay = today
    globalCount = 0
  }
  if (globalCount >= GLOBAL_DAILY) {
    return {
      allowed: false,
      retryAfter: dayLeft,
      limit: DAILY_PER_IP,
      remainingToday: 0,
      resetAt,
    }
  }

  // Durable daily-per-IP when Upstash is wired; memory otherwise. The burst
  // window stays in memory either way (it only guards seconds-scale abuse).
  const durableKey = `sow:ai:day:${dayStart(now)}:${ip}`
  let dailyUsed = 0
  let durable = false
  if (UPSTASH_ON) {
    const n = await upstashCount(durableKey, dayLeft)
    if (n !== null) {
      dailyUsed = n - 1 // INCR already counted this request
      durable = true
    }
  }
  if (!durable) {
    const entry = days.get(ip)
    if (entry && entry.day === today) {
      dailyUsed = entry.count
    } else {
      dailyUsed = 0
    }
  }

  if (dailyUsed >= DAILY_PER_IP) {
    return {
      allowed: false,
      retryAfter: dayLeft,
      limit: DAILY_PER_IP,
      remainingToday: 0,
      resetAt,
    }
  }

  // L2 — burst window (memory, sliding).
  const burstKey = `${ip}`
  const entry = bursts.get(burstKey) ?? { hits: [] }
  entry.hits = entry.hits.filter((t) => now - t < MINUTE_MS)
  if (entry.hits.length >= BURST_PER_MIN) {
    const oldest = entry.hits[0]
    bursts.set(burstKey, entry)
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((oldest + MINUTE_MS - now) / 1000)),
      limit: DAILY_PER_IP,
      remainingToday: Math.max(0, DAILY_PER_IP - dailyUsed),
      resetAt,
    }
  }
  entry.hits.push(now)
  bursts.set(burstKey, entry)

  // All gates passed — count the request.
  if (durable) {
    // Upstash INCR already ran above.
  } else {
    const day = days.get(ip) ?? { day: today, count: 0 }
    if (day.day !== today) {
      day.day = today
      day.count = 0
    }
    day.count += 1
    days.set(ip, day)
  }
  globalCount += 1

  return {
    allowed: true,
    limit: DAILY_PER_IP,
    remainingToday: Math.max(0, DAILY_PER_IP - dailyUsed - 1),
    resetAt,
  }
}

/* ------------------------------------------------------------------ */
/* L1 — concurrency gate (per instance)                                */
/* ------------------------------------------------------------------ */

let inFlight = 0
const waiters: Array<() => void> = []

/** Reserve a slot; resolves 'acquired' or 'busy' (queue full → refuse fast). */
export async function acquireSlot(maxWaitMs = 4000): Promise<'acquired' | 'busy'> {
  if (inFlight < MAX_CONCURRENCY) {
    inFlight += 1
    return 'acquired'
  }
  // Queue briefly instead of failing instantly — a few parallel users are
  // normal traffic, not abuse.
  let self: (() => void) | undefined
  const ok = await Promise.race([
    new Promise<boolean>((resolve) => {
      self = () => resolve(true)
      waiters.push(self)
    }),
    new Promise<boolean>((resolve) =>
      setTimeout(() => {
        const i = self ? waiters.indexOf(self) : -1
        if (i >= 0) waiters.splice(i, 1)
        resolve(false)
      }, maxWaitMs),
    ),
  ]).catch(() => false)
  if (!ok) return 'busy'
  inFlight += 1
  return 'acquired'
}

export function releaseSlot(): void {
  inFlight = Math.max(0, inFlight - 1)
  const next = waiters.shift()
  if (next) next()
}

/** Read-only view for /api/ai/status. */
export function limiterStatus(now = Date.now()): {
  burstPerMin: number
  dailyPerIp: number
  globalDaily: number
  maxConcurrency: number
  durable: boolean
  globalUsedToday: number
} {
  if (globalDay !== dayStart(now)) {
    globalDay = dayStart(now)
    globalCount = 0
  }
  return {
    burstPerMin: BURST_PER_MIN,
    dailyPerIp: DAILY_PER_IP,
    globalDaily: GLOBAL_DAILY,
    maxConcurrency: MAX_CONCURRENCY,
    durable: UPSTASH_ON,
    globalUsedToday: globalCount,
  }
}

/** Client-visible headers for every AI response. */
export function rateHeaders(d: LimitDecision): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(d.limit),
    'X-RateLimit-Remaining': String(d.remainingToday),
    'X-RateLimit-Reset': String(Math.floor(d.resetAt / 1000)),
    ...(d.retryAfter ? { 'Retry-After': String(d.retryAfter) } : {}),
  }
}
