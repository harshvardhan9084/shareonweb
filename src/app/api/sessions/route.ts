import { NextResponse } from 'next/server'
import { sessionStore, RelayUnavailableError } from '@/lib/session-store'
import { getCreatableAppIds } from '@/lib/registry'
import { consumeEndpointLimit, endpointHeaders, requestIp } from '@/lib/ai-limiter'

// ~30 creates/min/IP — a Start tap is one call; this only stops scripted scans.
const CREATE_PER_MIN = 30

export async function POST(request: Request) {
  const limit = consumeEndpointLimit(requestIp(request), 'session:create', CREATE_PER_MIN)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many sessions created from this network — wait a moment and try again.' },
      { status: 429, headers: endpointHeaders(limit) },
    )
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { appId?: string; title?: string }
    const appId = typeof body.appId === 'string' ? body.appId.trim() : ''
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : undefined

    // Sessions are created under variant ids ('drop', 'video-call', …) —
    // every mode of every merged tool is a legal session app.
    if (!appId || !getCreatableAppIds().includes(appId)) {
      return NextResponse.json(
        { error: 'Unknown app. Pick one of the live tools on Discover.' },
        { status: 400 },
      )
    }

    const session = await sessionStore.create(appId, title)
    return NextResponse.json({ session }, { status: 201 })
  } catch (err) {
    console.error(`POST /api/sessions failed (store=${sessionStore.kind})`, err)
    // A down/asleep relay gets its own honest 503; the visitor's toast then
    // names the relay instead of blaming their connection or a vague "we".
    if (err instanceof RelayUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 })
    }
    return NextResponse.json(
      { error: 'Something went wrong creating the session, please try again.' },
      { status: 500 },
    )
  }
}
