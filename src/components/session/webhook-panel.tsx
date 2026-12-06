'use client'

// Webhook Inspector panel — the session-side inbox for /api/hook/:code.
//
// The relay wraps every incoming webhook request into a persisted app event
// ('webhook:in'), so this panel reads the same stream every other tool does:
// the snapshot replays history for late joiners, live 'appevent' events
// arrive as requests land. Events live in the room's memory (max 400) and
// vanish with the session — the panel shows that honestly in its footer.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, Inbox, RotateCcw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { AppEvent } from '@/lib/types'
import type { RoomClient } from '@/lib/room-client'
import { LOCAL_GATEWAY_RELAY, resolveRelayUrl } from '@/lib/relay-endpoint'

interface WebhookPayload {
  id: string
  method: string
  path: string
  headers: Record<string, string>
  bodyKind: 'text' | 'base64' | 'none'
  body: string
  truncated: boolean
  size: number
}

interface HookEvent {
  id: string
  at: string
  method: string
  path: string
  headers: Record<string, string>
  bodyKind: 'text' | 'base64' | 'none'
  body: string
  truncated: boolean
  size: number
}

function eventOf(env: AppEvent): HookEvent | null {
  const p = env.payload as WebhookPayload | null
  if (!p || typeof p.id !== 'string' || typeof p.method !== 'string') return null
  return {
    id: p.id,
    at: env.at,
    method: p.method.toUpperCase(),
    path: typeof p.path === 'string' ? p.path : '/',
    headers: p.headers ?? {},
    bodyKind: p.bodyKind ?? 'none',
    body: p.body ?? '',
    truncated: p.truncated === true,
    size: p.size ?? 0,
  }
}

const METHOD_COLORS: Record<string, string> = {
  GET: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  POST: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200',
  PUT: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
  PATCH: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-200',
  DELETE: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200',
}

function prettyBody(ev: HookEvent): string {
  if (ev.bodyKind === 'none') return ''
  if (ev.bodyKind === 'base64') return `${ev.body.slice(0, 240)}…\n(binary body, base64 — ${(ev.size / 1024).toFixed(1)} KB total)`
  try {
    return JSON.stringify(JSON.parse(ev.body), null, 2)
  } catch {
    return ev.body
  }
}

function curlOf(ev: HookEvent, url: string): string {
  const skip = new Set(['host', 'content-length', 'connection', 'transfer-encoding', 'accept-encoding'])
  const lines = [`curl -X ${ev.method} '${url}'`]
  for (const [k, v] of Object.entries(ev.headers)) {
    if (skip.has(k.toLowerCase())) continue
    lines.push(`  -H '${k}: ${v.replace(/'/g, "'\\''")}'`)
  }
  if (ev.bodyKind === 'text' && ev.body) lines.push(`  --data-binary '${ev.body.replace(/'/g, "'\\''")}'`)
  return lines.join(' \\\n')
}

interface WebhookPanelProps {
  client: RoomClient | null
  code: string
  initialEvents: AppEvent[]
  connected: boolean
}

export function WebhookPanel({ client, code, initialEvents, connected }: WebhookPanelProps) {
  const [live, setLive] = useState<HookEvent[]>([])
  const [cleared, setCleared] = useState<Set<string>>(new Set())
  const [expanded, setExpanded] = useState<string | null>(null)
  const [copied, setCopied] = useState('')
  const [relayBase, setRelayBase] = useState('')
  const [replaying, setReplaying] = useState('')
  const urlRef = useRef<HTMLInputElement>(null)
  // one apply-path: the snapshot history rides in as a prop; live events
  // subscribe here. Ids are stable (the relay ring is the single source), so
  // a refresh that overlaps the live stream dedupes instead of duplicating.
  const events = useMemo(() => {
    const merged: HookEvent[] = []
    const seen = new Set<string>()
    for (const env of initialEvents) {
      const ev = eventOf(env)
      if (ev && !seen.has(ev.id)) {
        seen.add(ev.id)
        merged.push(ev)
      }
    }
    for (const ev of live) {
      if (!seen.has(ev.id) && !cleared.has(ev.id)) {
        seen.add(ev.id)
        merged.push(ev)
      }
    }
    return merged
  }, [initialEvents, live, cleared])
  /** Mirror of `events` for the subscription callback, which must not depend
      on the list (re-subscribing per event could drop one mid-swap). */
  const eventsRef = useRef<HookEvent[]>([])
  useEffect(() => {
    eventsRef.current = events
  }, [events])


  useEffect(() => {
    if (!client) return
    const off = client.on('appevent', (raw: unknown) => {
      const env = raw as AppEvent
      if (env.type === 'webhook:in') {
        const ev = eventOf(env)
        if (ev) setLive((prev) => [...prev.slice(-399), ev])
      } else if (env.type === 'webhook:clear') {
        setLive([])
        setExpanded(null)
        setCleared((prev) => {
          const next = new Set(prev)
          for (const ev of eventsRef.current) next.add(ev.id)
          return next
        })
      }
    })
    return off
  }, [client])

  // the relay base resolves async (inline var → config route → sandbox gateway)
  useEffect(() => {
    let alive = true
    void resolveRelayUrl().then((base) => {
      // resolveRelayUrl returns '' when nothing is configured; the caller
      // falls back to the sandbox gateway (its documented contract).
      if (alive) setRelayBase(base || LOCAL_GATEWAY_RELAY)
    })
    return () => {
      alive = false
    }
  }, [])

  const hookUrl = useMemo(() => {
    if (!relayBase) return ''
    const codePath = `api/hook/${encodeURIComponent(code)}`
    // The sandbox gateway only rewrites when the port rides as its own query
    // param on the real path ('/api/hook/X?XTransformPort=3003'); appending a
    // path after '/?XTransformPort=3003' would land inside the query string
    // and never transform. Hosted relays take the ordinary absolute form.
    const gwPort = LOCAL_GATEWAY_RELAY.match(/(\d+)/)?.[1]
    if (relayBase === LOCAL_GATEWAY_RELAY && gwPort) {
      return `/${codePath}?XTransformPort=${gwPort}`
    }
    const sep = relayBase.endsWith('/') ? '' : '/'
    return `${relayBase}${sep}${codePath}`
  }, [relayBase, code])

  const copy = useCallback((text: string, what: string) => {
    void navigator.clipboard?.writeText(text)
    setCopied(what)
    setTimeout(() => setCopied(''), 1400)
  }, [])

  const clearAll = () => {
    setCleared((prev) => {
      const next = new Set(prev)
      for (const ev of eventsRef.current) next.add(ev.id)
      return next
    })
    setExpanded(null)
    void client?.sendAppEvent('webhook:clear').catch(() => {})
  }

  const replay = async (ev: HookEvent) => {
    if (!hookUrl) return
    setReplaying(ev.id)
    try {
      // browsers forbid some headers in fetch(); dropping them keeps the
      // replay honest (the relay logged them, the resend just cannot set them)
      const FORBIDDEN = new Set([
        'host', 'content-length', 'connection', 'transfer-encoding', 'accept-encoding',
        'user-agent', 'origin', 'referer', 'cookie', 'upgrade', 'keep-alive', 'te', 'trailer',
      ])
      const headers: Record<string, string> = {}
      for (const [k, v] of Object.entries(ev.headers)) {
        if (FORBIDDEN.has(k.toLowerCase())) continue
        headers[k] = v
      }
      // the recorded path can carry gateway plumbing (XTransformPort in the
      // sandbox); a replay keeps the sender's own query, not the plumbing
      let extraQuery = ''
      const qi = ev.path.indexOf('?')
      if (qi >= 0) {
        const params = new URLSearchParams(ev.path.slice(qi + 1))
        params.delete('XTransformPort')
        const s = params.toString()
        if (s) extraQuery = `?${s}`
      }
      await fetch(hookUrl + extraQuery, {
        method: ev.method,
        headers,
        body: ev.bodyKind === 'text' && ev.body ? ev.body : ev.bodyKind === 'base64' ? atob(ev.body.slice(0, 1024)) : undefined,
      })
    } catch {
      /* a refused replay is visible in the inbox as a fresh GET from this tab */
    }
    setReplaying('')
  }

  const copyUrl = () => {
    if (!urlRef.current) return
    urlRef.current.select()
    void navigator.clipboard?.writeText(hookUrl)
    setCopied('url')
    setTimeout(() => setCopied(''), 1400)
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 space-y-2">
          <h3 className="font-semibold text-sm">Your webhook URL</h3>
          <div className="flex gap-2">
            <Input
              ref={urlRef}
              value={hookUrl || 'resolving relay…'}
              readOnly
              aria-label="Webhook URL"
              className="font-mono text-sm"
            />
            <Button onClick={copyUrl} disabled={!hookUrl}>
              {copied === 'url' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              Copy
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Point the sender at this URL — any method, any content type. The session stays open for 24 hours or until
            you end it.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Inbox className="h-4 w-4 text-primary" /> Inbox
              <Badge variant="outline">{events.length}</Badge>
              {!connected && <Badge variant="outline" className="text-amber-600">reconnecting…</Badge>}
            </h3>
            {events.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <Trash2 className="h-3 w-3 mr-1" /> Clear view
              </Button>
            )}
          </div>

          {events.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Nothing yet. Trigger a webhook — a Stripe test event, a GitHub delivery, or just{' '}
              <code className="font-mono text-xs">curl -X POST {hookUrl || '…'} -d &apos;{"{"}&quot;hi&quot;:1{"}"}&apos;</code> from a
              terminal — and it lands here as it arrives.
            </p>
          )}

          <ul className="space-y-2 max-h-96 overflow-y-auto">
            {[...events].reverse().map((ev) => (
              <li key={ev.id} className="rounded-lg border text-sm">
                <div className="flex items-center gap-2 p-2.5">
                  <Badge className={METHOD_COLORS[ev.method] ?? ''}>{ev.method}</Badge>
                  <span className="font-mono text-xs truncate flex-1" title={ev.path}>
                    {ev.path}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(ev.at).toLocaleTimeString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpanded(expanded === ev.id ? null : ev.id)}
                    aria-label={expanded === ev.id ? 'Collapse request' : 'Expand request'}
                    className="p-1 text-muted-foreground hover:text-foreground"
                  >
                    {expanded === ev.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
                {expanded === ev.id && (
                  <div className="border-t p-3 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => copy(curlOf(ev, hookUrl), ev.id)}>
                        {copied === ev.id ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />} as cURL
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => void replay(ev)} disabled={replaying === ev.id}>
                        <RotateCcw className={`h-3 w-3 mr-1 ${replaying === ev.id ? 'animate-spin' : ''}`} /> Replay
                      </Button>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Headers</p>
                      <div className="max-h-32 overflow-y-auto rounded border bg-muted/30 p-2 font-mono text-xs space-y-0.5">
                        {Object.entries(ev.headers).map(([k, v]) => (
                          <p key={k} className="truncate">
                            <span className="text-muted-foreground">{k}:</span> {v}
                          </p>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1">
                        Body {ev.size > 0 && <span className="font-normal">({(ev.size / 1024).toFixed(1)} KB)</span>}
                        {ev.truncated && <span className="font-normal text-amber-600"> — truncated, view was capped</span>}
                      </p>
                      <pre className="max-h-64 overflow-auto rounded border bg-muted/30 p-2 font-mono text-xs whitespace-pre-wrap break-all">
                        {prettyBody(ev) || '(no body)'}
                      </pre>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        How private is this? The relay server holds events in memory while the room exists — up to 400, bodies capped
        at 32 KB — and writes nothing to disk. When the session ends, the inbox is gone. Anyone with the code can send
        to the URL, so treat the inbox as a test bench, not a secret channel.
      </p>
    </div>
  )
}
