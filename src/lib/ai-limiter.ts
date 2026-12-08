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
  if (translateBursts.size > 5000) {
    for (const [k, v] of translateBursts) {
      v.hits = v.hits.filter((t) => now - t < MINUTE_MS)
      if (v.hits.length === 0) translateBursts.delete(k)
    }
  }
  if (translateDays.size > 20000) {
    const today = dayStart(now)
    for (const [k, v] of translateDays) if (v.day !== today) translateDays.delete(k)
  }
  if (endpointWindows.size > 10000) {
    for (const [k, hits] of endpointWindows) {
      const alive = hits.filter((t) => now - t < MINUTE_MS)
      if (alive.length === 0) endpointWindows.delete(k)
      else endpointWindows.set(k, alive)
    }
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

/** GET-only counterpart of upstashCount for peekAiLimit — reads today's
 *  durable daily count without touching it (fail-open like upstashCount). */
async function upstashReadCount(key: string): Promise<number | null> {
  if (!UPSTASH_ON) return null
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 1500)
  try {
    const res = await fetch(`${UPSTASH_URL}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
      signal: ctrl.signal,
    })
    if (!res.ok) return null
    const json = (await res.json()) as { result?: string | number | null }
    if (json.result === null || json.result === undefined) return 0 // absent key → nothing used today
    const n = Number(json.result)
    return Number.isFinite(n) ? n : 0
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
 * Shared decision core. `count` = true consumes quota (consumeAiLimit);
 * `count` = false is a pure read (peekAiLimit) — no counter is touched, so
 * polling the meter can never burn real quota.
 */
async function evaluateAiLimit(ip: string, count: boolean, now: number): Promise<LimitDecision> {
  prune(now)
  const today = dayStart(now)
  const resetAt = today + DAY_MS
  const dayLeft = Math.max(1, Math.ceil((resetAt - now) / 1000))

  // L4 — global budget first (cheapest check, protects cost). Reads stay
  // mutation-free; only the consuming path performs the day rollover.
  if (count && globalDay !== today) {
    globalDay = today
    globalCount = 0
  }
  const globalUsed = globalDay === today ? globalCount : 0
  if (globalUsed >= GLOBAL_DAILY) {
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
  // The consuming path INCRs up front (as before, a later refusal keeps the
  // burn); the peek path only GETs.
  const durableKey = `sow:ai:day:${dayStart(now)}:${ip}`
  let dailyUsed = 0
  let durable = false
  if (UPSTASH_ON) {
    if (count) {
      const n = await upstashCount(durableKey, dayLeft)
      if (n !== null) {
        dailyUsed = n - 1 // INCR already counted this request
        durable = true
      }
    } else {
      const n = await upstashReadCount(durableKey)
      if (n !== null) {
        dailyUsed = n
        durable = true
      }
    }
  }
  if (!durable) {
    const entry = days.get(ip)
    dailyUsed = entry && entry.day === today ? entry.count : 0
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
    if (count) bursts.set(burstKey, entry)
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((oldest + MINUTE_MS - now) / 1000)),
      limit: DAILY_PER_IP,
      remainingToday: Math.max(0, DAILY_PER_IP - dailyUsed),
      resetAt,
    }
  }
  if (count) {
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
  }

  return {
    allowed: true,
    limit: DAILY_PER_IP,
    remainingToday: Math.max(0, DAILY_PER_IP - dailyUsed - (count ? 1 : 0)),
    resetAt,
  }
}

/**
 * Consume one AI task for `ip` under `bucket` ('ai' groups all AI tasks —
 * one attacker rotating endpoints must not multiply their quota).
 */
export async function consumeAiLimit(ip: string, now = Date.now()): Promise<LimitDecision> {
  return evaluateAiLimit(ip, true, now)
}

/**
 * Read-only twin of consumeAiLimit for /api/ai/status: same decision shape,
 * but no counter is incremented (burst hits, daily tasks, global budget and
 * the durable Upstash counter all stay untouched). Checking the meter must
 * not cost quota.
 */
export async function peekAiLimit(ip: string, now = Date.now()): Promise<LimitDecision> {
  return evaluateAiLimit(ip, false, now)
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

/* -------------------------------------------------------------------- */
/* /api/translate — lighter tier for the captions auto-translation       */
/*                                                                       */
/* Same shape as consumeAiLimit (LimitDecision + rateHeaders) but a      */
/* separate, more generous budget: captions fire it automatically while  */
/* people talk, and a refusal there just means untranslated lines (the   */
/* client keeps the originals). Burst first (memory, cheap), then the    */
/* daily counter — a burst refusal must not burn daily spend.            */
/* -------------------------------------------------------------------- */

const TRANSLATE_BURST_PER_MIN = Number(process.env.TRANSLATE_BURST_PER_MIN || 30)
const TRANSLATE_DAILY_PER_IP = Number(process.env.TRANSLATE_DAILY_IP || 300)

const translateBursts = new Map<string, BurstEntry>()
const translateDays = new Map<string, DayEntry>()

export async function consumeTranslateLimit(ip: string, now = Date.now()): Promise<LimitDecision> {
  prune(now)
  const today = dayStart(now)
  const resetAt = today + DAY_MS
  const dayLeft = Math.max(1, Math.ceil((resetAt - now) / 1000))

  // Memory count is read up front (cheap) so even a burst refusal reports an
  // honest remaining value; the durable INCR runs only after the burst gate
  // passes so refused requests never burn daily spend.
  const memEntry = translateDays.get(ip)
  const memUsed = memEntry && memEntry.day === today ? memEntry.count : 0

  const burstEntry = translateBursts.get(ip) ?? { hits: [] }
  burstEntry.hits = burstEntry.hits.filter((t) => now - t < MINUTE_MS)
  if (burstEntry.hits.length >= TRANSLATE_BURST_PER_MIN) {
    const oldest = burstEntry.hits[0]
    translateBursts.set(ip, burstEntry)
    return {
      allowed: false,
      retryAfter: Math.max(1, Math.ceil((oldest + MINUTE_MS - now) / 1000)),
      limit: TRANSLATE_DAILY_PER_IP,
      remainingToday: Math.max(0, TRANSLATE_DAILY_PER_IP - memUsed),
      resetAt,
    }
  }
  burstEntry.hits.push(now)
  translateBursts.set(ip, burstEntry)

  let dailyUsed = memUsed
  let durable = false
  if (UPSTASH_ON) {
    const n = await upstashCount(`sow:tr:day:${today}:${ip}`, dayLeft)
    if (n !== null) {
      dailyUsed = n - 1 // INCR already counted this request
      durable = true
    }
  }

  if (dailyUsed >= TRANSLATE_DAILY_PER_IP) {
    return {
      allowed: false,
      retryAfter: dayLeft,
      limit: TRANSLATE_DAILY_PER_IP,
      remainingToday: 0,
      resetAt,
    }
  }

  if (!durable) {
    const day = translateDays.get(ip) ?? { day: today, count: 0 }
    if (day.day !== today) {
      day.day = today
      day.count = 0
    }
    day.count += 1
    translateDays.set(ip, day)
  }

  return {
    allowed: true,
    limit: TRANSLATE_DAILY_PER_IP,
    remainingToday: Math.max(0, TRANSLATE_DAILY_PER_IP - dailyUsed - 1),
    resetAt,
  }
}

/* -------------------------------------------------------------------- */
/* Endpoint windows — plain per-IP sliding minute limiter for the        */
/* session lifecycle routes (create / close / lookup / rename). No       */
/* daily quota: these are cheap proxy calls, the window only stops       */
/* scripted scans and code enumeration.                                  */
/* -------------------------------------------------------------------- */

export interface EndpointDecision {
  allowed: boolean
  limit: number
  remaining: number
  /** Epoch ms when the current window clears (rateHeaders-compatible). */
  resetAt: number
  /** Seconds until the client may retry (present only on refusal). */
  retryAfter?: number
}

const endpointWindows = new Map<string, number[]>() // `bucket:ip` -> hit timestamps (ms)

export function consumeEndpointLimit(
  ip: string,
  bucket: string,
  limitPerMin: number,
  now = Date.now(),
): EndpointDecision {
  prune(now)
  const key = `${bucket}:${ip}`
  const hits = (endpointWindows.get(key) ?? []).filter((t) => now - t < MINUTE_MS)
  if (hits.length >= limitPerMin) {
    endpointWindows.set(key, hits)
    const oldest = hits[0]
    return {
      allowed: false,
      limit: limitPerMin,
      remaining: 0,
      resetAt: oldest + MINUTE_MS,
      retryAfter: Math.max(1, Math.ceil((oldest + MINUTE_MS - now) / 1000)),
    }
  }
  hits.push(now)
  endpointWindows.set(key, hits)
  return {
    allowed: true,
    limit: limitPerMin,
    remaining: Math.max(0, limitPerMin - hits.length),
    resetAt: hits[0] + MINUTE_MS,
  }
}

/** Headers for endpoint-window decisions (same wire shape as rateHeaders). */
export function endpointHeaders(d: EndpointDecision): Record<string, string> {
  return rateHeaders({
    allowed: d.allowed,
    limit: d.limit,
    remainingToday: d.remaining,
    resetAt: d.resetAt,
    retryAfter: d.retryAfter,
  })
}

/** Proxy-aware client IP for the endpoint limiters (mirrors /api/ai/[task]). */
export function requestIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return request.headers.get('x-real-ip') || 'unknown'
}
