// The Currency Converter's one server stop. The tool page does the math in
// the visitor's tab; this route only fetches the day's reference rates from
// open.er-api.com (units of each currency per 1 USD) and caches them in
// module memory for six hours, so the whole day's visitors share one upstream
// fetch. Nothing about a visitor's use of the tool reaches here: no amount,
// no pair, no identity, no log. When the upstream feed is unreachable and the
// cache is empty, the route answers 502 and the tool falls back to its manual
// rate mode instead of inventing numbers.

import { NextResponse } from 'next/server'

interface RatesCache {
  rates: Record<string, number>
  updatedAt: string
  fetchedAt: number
}

const CACHE_MS = 6 * 60 * 60 * 1000

let cache: RatesCache | null = null

// The feed republishes daily; any cached payload older than a day is labeled
// stale so the tool can say "older cached rates are shown" instead of
// implying freshness it cannot prove.
function isStale(updatedAt: string): boolean {
  const parsed = Date.parse(updatedAt)
  if (Number.isNaN(parsed)) return true
  return Date.now() - parsed > 24 * 60 * 60 * 1000
}

function cachedResponse(): NextResponse {
  if (!cache) throw new Error('cachedResponse called with an empty cache')
  return NextResponse.json({
    ok: true,
    base: 'USD',
    updatedAt: cache.updatedAt,
    ageHours: Math.max(0, (Date.now() - Date.parse(cache.updatedAt)) / 3_600_000),
    stale: isStale(cache.updatedAt),
    rates: cache.rates,
  })
}

function sanitizeRates(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [code, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      out[code] = value
    }
  }
  return out
}

export const dynamic = 'force-dynamic'

export async function GET() {
  if (cache && Date.now() - cache.fetchedAt < CACHE_MS) {
    return cachedResponse()
  }

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
    })
    if (!res.ok) throw new Error(`upstream answered ${res.status}`)
    const data: unknown = await res.json()
    const payload = data as { result?: string; rates?: unknown; time_last_update_utc?: string }
    if (payload.result !== 'success') throw new Error('upstream result was not success')
    const rates = sanitizeRates(payload.rates)
    if (Object.keys(rates).length < 20) throw new Error('upstream payload carried too few rates')

    // The feed's own timestamp ("Fri, 25 Dec 2026 00:02:05 +0000"); when it
    // does not parse, the fetch moment stands in and is labeled the same way.
    const parsedUpdate = payload.time_last_update_utc ? Date.parse(payload.time_last_update_utc) : NaN
    const updatedAt = Number.isNaN(parsedUpdate) ? new Date().toISOString() : new Date(parsedUpdate).toISOString()

    cache = { rates, updatedAt, fetchedAt: Date.now() }
    return cachedResponse()
  } catch {
    // Serve the honest stale copy when we have one; refuse when we do not.
    if (cache) return cachedResponse()
    return NextResponse.json(
      { ok: false, error: 'rates feed unreachable' },
      { status: 502 },
    )
  }
}
