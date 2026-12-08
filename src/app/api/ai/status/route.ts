// GET /api/ai/status — the honest meter endpoint. The AI tools read it so
// the UI can show "clear free-versus-paid AI usage limits" before a user
// types anything: whether AI is configured at all, and the limits that
// apply to them (per-IP daily quota, burst window, reset time). It also
// lets the deploy be verified without spending a real API call.

import { NextRequest, NextResponse } from 'next/server'
import { peekAiLimit, limiterStatus } from '@/lib/ai-limiter'
import { aiConfigured } from '@/lib/ai-providers'

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  return req.headers.get('x-real-ip') || 'unknown'
}

export async function GET(req: NextRequest) {
  const status = limiterStatus()
  // peekAiLimit, not consumeAiLimit: checking the meter must be free. The old
  // consume-on-poll burned 1 burst hit + 1 daily task per check — with the
  // client polling every 120s that was up to ~30 of the 25 daily tasks spent
  // without any AI use.
  const decision = await peekAiLimit(clientIp(req))
  return NextResponse.json(
    {
      configured: aiConfigured(),
      mock: process.env.AI_MOCK === '1',
      limits: {
        perMinute: status.burstPerMin,
        dailyPerIp: status.dailyPerIp,
        globalDaily: status.globalDaily,
        durable: status.durable,
      },
      usage: {
        remainingToday: decision.remainingToday,
        resetAt: decision.resetAt,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
