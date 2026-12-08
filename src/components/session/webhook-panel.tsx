'use client'

// Webhook Inspector panel — the session-side inbox for /api/hook/:code.
//
// The relay wraps every incoming webhook request into a persisted app event
// ('webhook:in'), so this panel reads the same stream every other tool does:
// the snapshot replays history for late joiners, live 'appevent' events
// arrive as requests land. Events live in the room's memory (max 400) and
// vanish with the session — the panel shows that honestly in its footer.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, FlaskConical, Inbox, RotateCcw, Search, Send, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { AppEvent } from '@/lib/types'
import type { RelayAppEvent, RoomClient } from '@/lib/room-client'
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

/**
 * Stable identity of one persisted app event: the relay-stamped `seq` when
 * present, else the legacy type|from|at tuple (plus the payload id when the
 * event carries one). Overlapping replays — a snapshot that overlaps the live
 * stream — dedupe on this instead of duplicating an entry.
 */
function envKeyOf(env: RelayAppEvent): string {
  if (typeof env.seq === 'number') return `seq:${env.seq}`
  const p = env.payload as { id?: unknown } | null
  const pid = p && typeof p.id === 'string' ? p.id : ''
  return `${env.type}|${env.from}|${env.at}${pid ? `|${pid}` : ''}`
}

function eventOf(env: RelayAppEvent): HookEvent | null {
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

// -- custom response ---------------------------------------------------------
// Mirror of the relay's validation: the same statuses, the same content
// types, so the editor can never save something the relay would refuse.
interface HookResponseConfig {
  enabled: boolean
  status: number
  body: string
  contentType: 'application/json' | 'text/plain'
}

const HOOK_RESPONSE_STATUSES = [200, 201, 202, 204, 400, 401, 403, 404, 418, 422, 429, 500, 502, 503]
const DEFAULT_CFG: HookResponseConfig = { enabled: false, status: 200, body: '', contentType: 'application/json' }

function configOf(env: AppEvent): HookResponseConfig | null {
  if (env.type !== 'webhook:config') return null
  const p = env.payload as Record<string, unknown> | null
  if (!p || typeof p !== 'object') return null
  const status = Math.round(Number(p.status))
  if (!HOOK_RESPONSE_STATUSES.includes(status)) return null
  return {
    enabled: p.enabled === true,
    status,
    body: typeof p.body === 'string' ? p.body : '',
    contentType: p.contentType === 'text/plain' ? 'text/plain' : 'application/json',
  }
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
  // Transient failure feedback: the replay error clears itself after ~6 s or
  // at the next replay attempt; a copy failure flips its own label briefly.
  const [replayError, setReplayError] = useState('')
  const [copyFailed, setCopyFailed] = useState('')
  const replayErrTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Inbox filter — case-insensitive substring across method, path and body.
  // Purely local: replay/copy/expand keep working on whatever stays visible.
  const [filter, setFilter] = useState('')
  const urlRef = useRef<HTMLInputElement>(null)
  // Custom response: the applied config is what the relay answers with (the
  // latest 'webhook:config' event — seeded from the snapshot, updated by the
  // echo of every save); the draft is the editor's working copy. `touched`
  // keeps a live echo from clobbering unsaved edits.
  const latestCfg = (list: AppEvent[]): HookResponseConfig | null => {
    let found: HookResponseConfig | null = null
    for (const env of list) {
      const c = configOf(env)
      if (c) found = c
    }
    return found
  }
  const [appliedCfg, setAppliedCfg] = useState<HookResponseConfig | null>(() => latestCfg(initialEvents))
  const [draft, setDraft] = useState<HookResponseConfig>(() => latestCfg(initialEvents) ?? DEFAULT_CFG)
  // `touchedRef` guards the echo path (subscription callbacks must not depend
  // on state); `dirty` mirrors it for render — the ref itself is never read
  // during render.
  const touchedRef = useRef(false)
  const [dirty, setDirty] = useState(false)
  const [cfgError, setCfgError] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)
  // one apply-path: the snapshot history rides in as a prop; live events
  // subscribe here. Events dedupe on the seq-aware env key and on the relay's
  // stable request id, so a refresh that overlaps the live stream merges
  // instead of duplicating.
  const events = useMemo(() => {
    const merged: HookEvent[] = []
    const seenEnv = new Set<string>()
    const seenIds = new Set<string>()
    // Snapshot walk in history order: a persisted 'webhook:clear' is replayed
    // with the room history, so everything before it stays hidden for late
    // joiners and reconnecting devices too — the honest "clear for everyone".
    for (const env of initialEvents) {
      const envKey = envKeyOf(env)
      if (seenEnv.has(envKey)) continue
      seenEnv.add(envKey)
      if (env.type === 'webhook:clear') {
        merged.length = 0
        seenIds.clear()
        continue
      }
      const ev = eventOf(env)
      if (ev && !seenIds.has(ev.id) && !cleared.has(ev.id)) {
        seenIds.add(ev.id)
        merged.push(ev)
      }
    }
    for (const ev of live) {
      if (!seenIds.has(ev.id) && !cleared.has(ev.id)) {
        seenIds.add(ev.id)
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

  // the replay error's auto-clear timer must not outlive the panel
  useEffect(() => () => {
    if (replayErrTimer.current) clearTimeout(replayErrTimer.current)
  }, [])

  const filteredEvents = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return events
    return events.filter((ev) => `${ev.method} ${ev.path} ${ev.body}`.toLowerCase().includes(q))
  }, [events, filter])


  useEffect(() => {
    if (!client) return
    const off = client.on('appevent', (raw: unknown) => {
      const env = raw as RelayAppEvent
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
      } else if (env.type === 'webhook:config') {
        const c = configOf(env)
        if (c) {
          setAppliedCfg(c)
          setDraft((prev) => (touchedRef.current ? prev : c))
        }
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

  // A fresh snapshot (first state + every reconnect) re-delivers the room's
  // request history — rebuild the local clear-marker set around it so the Set
  // cannot grow without bound across a long-lived session. Cleared items do
  // NOT resurrect: the persisted 'webhook:clear' rides the snapshot and the
  // merge above drops everything the room received before it. The reset runs
  // in a task callback, never synchronously in the effect body.
  useEffect(() => {
    const t = window.setTimeout(() => setCleared(new Set()), 0)
    return () => window.clearTimeout(t)
  }, [initialEvents])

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

  // Honest clipboard: the 'Copied' flip waits for the write to resolve; a
  // rejection (or a missing clipboard API) flips a brief failure label.
  const copy = useCallback((text: string, what: string) => {
    const done = () => {
      setCopied(what)
      setTimeout(() => setCopied(''), 1400)
    }
    const failed = () => {
      setCopyFailed(what)
      setTimeout(() => setCopyFailed(''), 1400)
    }
    const write = navigator.clipboard?.writeText(text)
    if (write) void write.then(done, failed)
    else failed()
  }, [])

  const clearAll = () => {
    setCleared((prev) => {
      const next = new Set(prev)
      for (const ev of eventsRef.current) next.add(ev.id)
      return next
    })
    setExpanded(null)
    // persist:true → the clear rides the room history, so late joiners and
    // reconnecting devices replay it and stay empty too — the dialog copy is
    // literally true.
    void client?.sendAppEvent('webhook:clear', null, { persist: true }).catch(() => {})
  }

  const editCfg = (patch: Partial<HookResponseConfig>) => {
    touchedRef.current = true
    setDirty(true)
    setDraft((prev) => ({ ...prev, ...patch }))
    setCfgError('')
  }

  const saveCfg = async () => {
    // Re-entry guard: a double-click must not persist two webhook:config
    // events (both would replay to everyone in the room).
    if (!client || saving) return
    if (draft.contentType === 'application/json' && draft.body.trim()) {
      try {
        JSON.parse(draft.body)
      } catch (err) {
        setCfgError(`Not valid JSON: ${(err as Error).message}`)
        return
      }
    }
    setCfgError('')
    setSaving(true)
    try {
      // persist:true → the relay stores it (late joiners replay it) and the
      // echo applies it here through the same 'appevent' path as everyone.
      await client.sendAppEvent('webhook:config', { ...draft }, { persist: true })
      touchedRef.current = false
      setDirty(false)
    } catch {
      /* the reconnecting badge is the honest signal; the draft stays editable */
    } finally {
      setSaving(false)
    }
  }

  const testCfg = async () => {
    if (!hookUrl) return
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch(hookUrl, { method: 'GET', signal: AbortSignal.timeout(15000) })
      const text = await res.text()
      setTestResult(
        `GET → ${res.status} ${res.statusText || ''}\ncontent-type: ${res.headers.get('content-type') ?? '—'}\n\n${text.slice(0, 400)}`,
      )
    } catch (err) {
      setTestResult(
        err instanceof DOMException && err.name === 'TimeoutError'
          ? 'Timed out after 15s — the URL never responded.'
          : 'The request did not complete — is the relay reachable?',
      )
    }
    setTesting(false)
  }

  const replay = async (ev: HookEvent) => {
    if (!hookUrl) return
    setReplaying(ev.id)
    // a new attempt supersedes the error line from the previous one
    setReplayError('')
    if (replayErrTimer.current) {
      clearTimeout(replayErrTimer.current)
      replayErrTimer.current = null
    }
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
        signal: AbortSignal.timeout(15000),
      })
    } catch (err) {
      // a refused replay never lands in the inbox — say so, briefly
      setReplayError(
        err instanceof DOMException && err.name === 'TimeoutError'
          ? 'Replay timed out after 15s — no response from the URL'
          : 'Replay failed — relay unreachable',
      )
      if (replayErrTimer.current) clearTimeout(replayErrTimer.current)
      replayErrTimer.current = setTimeout(() => setReplayError(''), 6000)
    }
    setReplaying('')
  }

  const copyUrl = () => {
    if (!urlRef.current) return
    urlRef.current.select()
    copy(hookUrl, 'url')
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
              {copyFailed === 'url' ? 'Copy failed' : 'Copy'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Point the sender at this URL — any method, any content type. The session stays open for 24 hours or until
            you end it.
          </p>
        </CardContent>
      </Card>

      <Card data-testid="hook-cfg">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-primary" /> Custom response
            </h3>
            <div className="flex items-center gap-2">
              <Switch
                checked={draft.enabled}
                onCheckedChange={(v) => editCfg({ enabled: v })}
                aria-label="Enable custom response"
                data-testid="hook-cfg-enabled"
              />
              <Label className="text-xs text-muted-foreground">enabled</Label>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Answer senders with your own status and body instead of the default ok:true. The config lives in the room —
            everyone in it sees and can change it, and it survives a late join via the room history.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label htmlFor="hook-cfg-status" className="text-xs font-medium text-muted-foreground">Status</Label>
              <Select value={String(draft.status)} onValueChange={(v) => editCfg({ status: Number(v) })}>
                <SelectTrigger id="hook-cfg-status" data-testid="hook-cfg-status" aria-label="Response status code" className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOOK_RESPONSE_STATUSES.map((s) => (
                    <SelectItem key={s} value={String(s)}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="hook-cfg-ctype" className="text-xs font-medium text-muted-foreground">Content type</Label>
              <Select
                value={draft.contentType}
                onValueChange={(v) => editCfg({ contentType: v as HookResponseConfig['contentType'] })}
              >
                <SelectTrigger id="hook-cfg-ctype" data-testid="hook-cfg-ctype" aria-label="Response content type" className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="application/json">application/json</SelectItem>
                  <SelectItem value="text/plain">text/plain</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label htmlFor="hook-cfg-body" className="text-xs font-medium text-muted-foreground">
              Body {draft.status === 204 && <span className="font-normal">(204 sends no body)</span>}
            </Label>
            <Textarea
              id="hook-cfg-body"
              data-testid="hook-cfg-body"
              value={draft.body}
              onChange={(e) => editCfg({ body: e.target.value })}
              rows={4}
              placeholder={draft.contentType === 'application/json' ? '{"received": true}' : 'received'}
              disabled={draft.status === 204}
              aria-describedby={cfgError ? 'hook-cfg-err' : undefined}
              aria-invalid={cfgError ? true : undefined}
              className="mt-1.5 font-mono text-xs"
            />
            {cfgError && (
              <p id="hook-cfg-err" role="alert" className="mt-1 text-xs text-destructive">{cfgError}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" className="h-8 gap-1.5" onClick={() => void saveCfg()} disabled={!connected || saving} data-testid="hook-cfg-save">
              <Check className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save response'}
            </Button>
            <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => void testCfg()} disabled={!hookUrl || testing} data-testid="hook-cfg-test">
              <Send className="h-3.5 w-3.5" /> {testing ? 'Sending…' : 'Send a test GET'}
            </Button>
            <span className="text-xs text-muted-foreground" data-testid="hook-cfg-live">
              {appliedCfg
                ? `Live: ${appliedCfg.enabled ? `${appliedCfg.status} · ${appliedCfg.contentType}` : 'default ok:true'}${dirty ? ' (edited — save to apply)' : ''}`
                : 'Live: default ok:true'}
            </span>
          </div>
          {testResult && (
            <pre
              data-testid="hook-cfg-result"
              className="max-h-40 overflow-auto rounded border bg-muted/30 p-2 font-mono text-xs whitespace-pre-wrap break-all"
            >
              {testResult}
            </pre>
          )}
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
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="h-3 w-3 mr-1" /> Clear view
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear the shared inbox for everyone?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Clearing also broadcasts a clear to the session: every participant&apos;s inbox
                      empties too, and late joiners see nothing on replay. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={clearAll}>Clear inbox</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

          {events.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-48 flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter by method, path or body…"
                  className="h-8 pl-8 text-xs"
                  aria-label="Filter captured requests by method, path or body"
                  data-testid="webhook-history-filter"
                />
              </div>
              {filter.trim() !== '' && (
                <>
                  <span
                    data-testid="webhook-history-count"
                    className="text-xs tabular-nums text-muted-foreground"
                  >
                    {filteredEvents.length} of {events.length} request{events.length === 1 ? '' : 's'}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1"
                    onClick={() => setFilter('')}
                    aria-label="Clear the request filter"
                    data-testid="webhook-filter-clear"
                  >
                    <X className="h-3 w-3" aria-hidden="true" /> Clear filter
                  </Button>
                </>
              )}
            </div>
          )}

          {events.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Nothing yet. Trigger a webhook — a Stripe test event, a GitHub delivery, or just{' '}
              <code className="font-mono text-xs">curl -X POST {hookUrl || '…'} -d &apos;{"{"}&quot;hi&quot;:1{"}"}&apos;</code> from a
              terminal — and it lands here as it arrives.
            </p>
          )}

          {events.length > 0 && filter.trim() !== '' && filteredEvents.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No captured request matches &ldquo;{filter.trim()}&rdquo;.
            </p>
          )}

          {/* sr-only live line: announces each arrival without a mutating
              list region (the whole inbox re-renders on filter/expand) */}
          <p className="sr-only" role="status" aria-live="polite">
            {events.length > 0
              ? `Webhook inbox: ${events.length} request${events.length === 1 ? '' : 's'}, newest is ${events[events.length - 1].method} ${events[events.length - 1].path}`
              : 'Webhook inbox is empty.'}
          </p>

          <ul className="space-y-2 max-h-96 overflow-y-auto">
            {[...filteredEvents].reverse().map((ev) => (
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
                        {copied === ev.id ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />} {copyFailed === ev.id ? 'Copy failed' : 'as cURL'}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => void replay(ev)} disabled={replaying === ev.id}>
                        <RotateCcw className={`h-3 w-3 mr-1 ${replaying === ev.id ? 'animate-spin' : ''}`} /> Replay
                      </Button>
                    </div>
                    {replayError && (
                      <p role="alert" className="text-xs text-destructive">{replayError}</p>
                    )}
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
        at 32 KB — and writes nothing to disk. When the session ends, the inbox and the custom response go with it.
        Anyone with the code can send to the URL, so treat the inbox as a test bench, not a secret channel.
      </p>
    </div>
  )
}
