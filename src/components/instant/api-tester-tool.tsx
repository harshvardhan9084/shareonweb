'use client'

// API Tester — fire HTTP requests straight from the browser and inspect what
// comes back. The request goes directly from this tab to the target host:
// there is no proxy on our side, and the browser's own CORS rules apply.
// The composed request autosaves as a draft and the last 10 requests stay in
// this browser's localStorage (try/catch-guarded, capped on every write) —
// nothing is stored or transmitted anywhere else.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, History, Info, Loader2, Plus, SendHorizontal, Square, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { PasteButton, PrivacyStrip, formatBytes, useRunShortcut } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

// --------------------------------------------------------------------- types

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const
type HttpMethod = (typeof METHODS)[number]

type BodyMode = 'none' | 'application/json' | 'text/plain' | 'application/x-www-form-urlencoded'

interface KV {
  key: string
  value: string
}

interface ResponseState {
  method: HttpMethod
  url: string
  status: number
  statusText: string
  ms: number
  bytes: number
  headers: Array<[string, string]>
  sentHeaders: Array<[string, string]>
  body: string
  bodyText: string
}

interface HistoryEntry {
  method: HttpMethod
  url: string
  params: KV[]
  headers: KV[]
  bodyMode: BodyMode
  body: string
  status: number
  statusText: string
  ts: number
}

const BODY_MODES: Array<[BodyMode, string]> = [
  ['none', 'No body'],
  ['application/json', 'application/json'],
  ['text/plain', 'text/plain'],
  ['application/x-www-form-urlencoded', 'application/x-www-form-urlencoded'],
]

const TIMEOUT_MS = 30_000
const HISTORY_KEY = 'sow-api-tester-history-v1'
const HISTORY_CAP = 10

/** Defend against corrupt/foreign localStorage data: keep only rows that
 *  look like a real history entry, coercing the rest to safe defaults. */
function sanitizeHistory(v: unknown): HistoryEntry | null {
  if (typeof v !== 'object' || v === null) return null
  const e = v as Record<string, unknown>
  if (!METHODS.includes(e.method as HttpMethod) || typeof e.url !== 'string' || typeof e.status !== 'number') return null
  const kv = (x: unknown): KV[] =>
    Array.isArray(x)
      ? x.filter(
          (r): r is KV =>
            typeof r === 'object' && r !== null && typeof (r as KV).key === 'string' && typeof (r as KV).value === 'string',
        )
      : []
  const modes = BODY_MODES.map(([m]) => m)
  return {
    method: e.method as HttpMethod,
    url: e.url,
    params: kv(e.params),
    headers: kv(e.headers),
    bodyMode: (
      typeof e.bodyMode === 'string' && modes.includes(e.bodyMode as BodyMode) ? e.bodyMode : 'none'
    ) as BodyMode,
    body: typeof e.body === 'string' ? e.body : '',
    status: e.status,
    statusText: typeof e.statusText === 'string' ? e.statusText : '',
    ts: typeof e.ts === 'number' ? e.ts : 0,
  }
}

// ------------------------------------------------------------------- helpers

/** Prepend https:// when the scheme is missing, fold params in, encoded. */
function buildFinalUrl(rawUrl: string, rows: KV[]): string | null {
  let raw = rawUrl.trim()
  if (!raw) return null
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) raw = `https://${raw}`
  let u: URL
  try {
    u = new URL(raw)
  } catch {
    return null
  }
  for (const row of rows) {
    const k = row.key.trim()
    if (k) u.searchParams.set(k, row.value)
  }
  return u.toString()
}

function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`
}

function toCurl(method: HttpMethod, url: string, headers: Array<[string, string]>, body: string): string {
  const lines: string[] = [method === 'GET' ? 'curl' : `curl -X ${method}`, shellQuote(url)]
  for (const [k, v] of headers) lines.push(`-H ${shellQuote(`${k}: ${v}`)}`)
  if (body) lines.push(`--data-raw ${shellQuote(body)}`)
  return lines.join(' \\\n  ')
}

type Tone = 'positive' | 'warning' | 'destructive'

function statusTone(status: number): Tone {
  if (status < 300) return 'positive'
  if (status < 400) return 'warning'
  return 'destructive'
}

const TONE_CLASS: Record<Tone, string> = {
  positive: 'border-positive/30 bg-positive/10 text-positive',
  warning: 'border-warning/30 bg-warning/10 text-warning-foreground',
  destructive: 'border-destructive/30 bg-destructive/10 text-destructive',
}

/** Human-pointer JSON parse error: engine message plus line/column when known. */
function jsonProblem(text: string): string | null {
  let msg: string
  try {
    JSON.parse(text)
    return null
  } catch (err) {
    msg = err instanceof Error ? err.message : String(err)
  }
  const base = msg.replace(/\s+in JSON at position \d+/, '').replace(/\s+is not valid JSON$/, '')
  const posMatch = /position (\d+)/.exec(msg)
  if (posMatch) {
    const pos = Number(posMatch[1])
    const lines = text.slice(0, Math.min(pos, text.length)).split('\n')
    const line = lines.length
    const col = (lines[lines.length - 1] ?? '').length + 1
    return `Not valid JSON: ${base}. First problem at line ${line}, column ${col}.`
  }
  const ffMatch = /line (\d+) column (\d+)/.exec(msg)
  if (ffMatch) return `Not valid JSON: ${base}. First problem at line ${ffMatch[1]}, column ${ffMatch[2]}.`
  return `Not valid JSON: ${base}.`
}

// -------------------------------------------------------------------- pieces

function CopyButton({ text, label, disabled }: { text: string; label: string; disabled?: boolean }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={disabled || !text}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        }).catch(() => toast.error('Copy failed — select the text and copy manually.'))
      }}
    >
      {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      {copied ? 'Copied' : label}
    </Button>
  )
}

function StatusPill({ status, statusText }: { status: number; statusText: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums', TONE_CLASS[statusTone(status)])}>
      {status} {statusText}
    </span>
  )
}

interface KVEditorProps {
  rows: KV[]
  onChange: (rows: KV[]) => void
  keyPlaceholder: string
  valuePlaceholder: string
  addLabel: string
  ariaLabel: string
}

function KVEditor({ rows, onChange, keyPlaceholder, valuePlaceholder, addLabel, ariaLabel }: KVEditorProps) {
  function update(index: number, patch: Partial<KV>) {
    onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }
  return (
    <div aria-label={ariaLabel}>
      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex gap-2">
            <Input
              aria-label={`${ariaLabel} row ${i + 1}, name`}
              value={row.key}
              onChange={(e) => update(i, { key: e.target.value })}
              placeholder={keyPlaceholder}
              className="h-9 min-w-0 flex-1 font-mono text-xs sm:w-48 sm:flex-none"
              autoComplete="off"
              spellCheck={false}
            />
            <Input
              aria-label={`${ariaLabel} row ${i + 1}, value`}
              value={row.value}
              onChange={(e) => update(i, { value: e.target.value })}
              placeholder={valuePlaceholder}
              className="h-9 min-w-0 flex-1 font-mono text-xs"
              autoComplete="off"
              spellCheck={false}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 shrink-0"
              aria-label={`Remove ${ariaLabel} row ${i + 1}`}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mt-2"
        onClick={() => onChange([...rows, { key: '', value: '' }])}
      >
        <Plus className="size-3.5" aria-hidden="true" /> {addLabel}
      </Button>
    </div>
  )
}

/** Two-tone pretty JSON: keys vs values. No syntax-highlight library needed. */
function PrettyJson({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2)
  const tokens: Array<{ t: 'key' | 'val' | 'punct'; s: string }> = []
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) tokens.push({ t: 'punct', s: text.slice(last, m.index) })
    if (m[2]) {
      tokens.push({ t: 'key', s: m[1] ?? '' })
      tokens.push({ t: 'punct', s: m[2] })
    } else {
      tokens.push({ t: 'val', s: m[1] ?? m[3] ?? m[4] ?? '' })
    }
    last = re.lastIndex
  }
  if (last < text.length) tokens.push({ t: 'punct', s: text.slice(last) })
  return (
    <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">
      <code>
        {tokens.map((tk, i) =>
          tk.t === 'key' ? (
            <span key={i} className="font-medium text-foreground">{tk.s}</span>
          ) : tk.t === 'val' ? (
            <span key={i} className="text-muted-foreground">{tk.s}</span>
          ) : (
            <span key={i} className="text-muted-foreground/70">{tk.s}</span>
          ),
        )}
      </code>
    </pre>
  )
}

// ------------------------------------------------------------------ the tool

interface RequestDraft {
  method: HttpMethod
  url: string
  params: KV[]
  headers: KV[]
  bodyMode: BodyMode
  body: string
}

const INITIAL_REQUEST: RequestDraft = {
  method: 'GET',
  url: '',
  params: [{ key: '', value: '' }],
  headers: [{ key: '', value: '' }],
  bodyMode: 'application/json',
  body: '',
}

const DRAFT_KEY = 'sow-api-tester-v1'

export function ApiTesterTool() {
  const [draft, setDraft] = useDraft<RequestDraft>(DRAFT_KEY, INITIAL_REQUEST)
  const { method, url, params, headers, bodyMode, body } = draft
  const patchDraft = (p: Partial<RequestDraft>) => setDraft((d) => ({ ...d, ...p }))
  const [bodyTouched, setBodyTouched] = useState(false)

  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resp, setResp] = useState<ResponseState | null>(null)
  const [view, setView] = useState<'pretty' | 'raw'>('pretty')
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyOpen, setHistoryOpen] = useState(true)
  const [corsOpen, setCorsOpen] = useState(false)
  // Two-step "clear all" — wiping ten saved requests on a stray click is not
  // recoverable, so the button asks once and resets itself after a few
  // seconds (the mini-CRM erase pattern).
  const [confirmingClear, setConfirmingClear] = useState(false)

  const abortRef = useRef<AbortController | null>(null)
  const abortReasonRef = useRef<'user' | 'timeout' | null>(null)
  // ref mirror so a send() that resolves late cannot clobber newer history
  // edits (restore/remove/clear) with its render-time snapshot
  const historyRef = useRef<HistoryEntry[]>([])

  // Restore on-device history once, after mount — guarded, sanitized, capped.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HISTORY_KEY)
      if (!raw) return
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        const restored = parsed
          .map(sanitizeHistory)
          .filter((h): h is HistoryEntry => h !== null)
          .slice(0, HISTORY_CAP)
        historyRef.current = restored
        setHistory(restored)
      }
    } catch {
      /* corrupt or blocked storage — start with an empty in-memory list */
    }
  }, [])

  const bodyless = method === 'GET' || method === 'HEAD'

  const finalUrl = useMemo(() => buildFinalUrl(url, params), [url, params])

  const jsonCheck = useMemo(() => (bodyMode === 'application/json' && body.trim() ? jsonProblem(body) : null), [body, bodyMode])

  const parsedBody = useMemo<{ value: unknown } | null>(() => {
    if (!resp || !resp.bodyText.trim()) return null
    try {
      return { value: JSON.parse(resp.bodyText) as unknown }
    } catch {
      return null
    }
  }, [resp])

  const curlText = resp ? toCurl(resp.method, resp.url, resp.sentHeaders, resp.body) : ''

  function cancel() {
    abortReasonRef.current = 'user'
    abortRef.current?.abort()
  }

  function persistHistory(next: HistoryEntry[]) {
    // cap enforced on write — the list in state and in storage never exceeds 10
    const capped = next.slice(0, HISTORY_CAP)
    historyRef.current = capped
    setHistory(capped)
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(capped))
    } catch {
      /* private mode / quota — history stays in memory for this session */
    }
  }

  function pushHistory(entry: Omit<HistoryEntry, 'ts'>) {
    persistHistory([{ ...entry, ts: Date.now() }, ...historyRef.current])
  }

  function refill(h: HistoryEntry) {
    patchDraft({
      method: h.method,
      url: h.url,
      params: h.params.map((p) => ({ ...p })),
      headers: h.headers.map((p) => ({ ...p })),
      bodyMode: h.bodyMode,
      body: h.body,
    })
    setBodyTouched(false)
    setError(null)
    setResp(null)
  }

  async function send() {
    setError(null)
    setResp(null)
    const target = buildFinalUrl(url, params)
    if (!target) {
      setError(url.trim() ? 'That URL does not parse — check the scheme and host.' : 'Add a URL first — the request needs somewhere to go.')
      return
    }
    if (bodyMode === 'application/json' && body.trim() && !bodyless) {
      setBodyTouched(true)
      const problem = jsonProblem(body)
      if (problem) {
        setError(`The JSON body has a problem, so nothing was sent. ${problem}`)
        return
      }
    }

    const sentHeaders: Array<[string, string]> = []
    for (const row of headers) {
      const k = row.key.trim()
      if (k) sentHeaders.push([k, row.value])
    }
    const hasContentType = sentHeaders.some(([k]) => k.toLowerCase() === 'content-type')
    const willSendBody = !bodyless && bodyMode !== 'none' && body.length > 0
    if (willSendBody && !hasContentType) sentHeaders.push(['Content-Type', bodyMode])

    const controller = new AbortController()
    abortRef.current = controller
    abortReasonRef.current = null
    const timer = setTimeout(() => {
      abortReasonRef.current = 'timeout'
      controller.abort()
    }, TIMEOUT_MS)

    setSending(true)
    const t0 = performance.now()
    try {
      const res = await fetch(target, {
        method,
        headers: Object.fromEntries(sentHeaders),
        ...(willSendBody ? { body } : {}),
        signal: controller.signal,
      })
      const text = await res.text()
      const rs: ResponseState = {
        method,
        url: target,
        status: res.status,
        statusText: res.statusText || (res.ok ? 'OK' : ''),
        ms: Math.round(performance.now() - t0),
        bytes: new TextEncoder().encode(text).length,
        headers: [...res.headers.entries()],
        sentHeaders,
        body,
        bodyText: text,
      }
      setResp(rs)
      setView('pretty')
      pushHistory({
        method,
        url: url.trim(),
        params: params.map((p) => ({ ...p })),
        headers: headers.map((p) => ({ ...p })),
        bodyMode,
        body,
        status: res.status,
        statusText: rs.statusText,
      })
    } catch (err) {
      if (controller.signal.aborted) {
        setError(
          abortReasonRef.current === 'timeout'
            ? `Timed out after 30 s — the server did not answer in time.`
            : 'Request cancelled.',
        )
      } else {
        const message = err instanceof Error ? err.message : String(err)
        setError(
          `The request failed before a response arrived: ${message}. If it says "Failed to fetch", the most common cause is CORS — the note below explains it.`,
        )
      }
    } finally {
      clearTimeout(timer)
      abortRef.current = null
      abortReasonRef.current = null
      setSending(false)
    }
  }

  useRunShortcut(() => {
    if (!sending && url.trim()) void send()
  })

  function prettyFormat() {
    if (jsonCheck || bodyMode !== 'application/json') return
    try {
      patchDraft({ body: JSON.stringify(JSON.parse(body) as unknown, null, 2) })
      setBodyTouched(false)
    } catch {
      /* unreachable — guarded by jsonCheck */
    }
  }

  return (
    <div>
      {/* ------------------------------------------------ the request, first */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={method} onValueChange={(v) => patchDraft({ method: v as HttpMethod })}>
          <SelectTrigger aria-label="HTTP method" className="h-13 w-full shrink-0 font-medium sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METHODS.map((m) => (
              <SelectItem key={m} value={m}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          aria-label="Request URL"
          value={url}
          onChange={(e) => patchDraft({ url: e.target.value })}
          onKeyDown={(e) => {
            // Plain Enter sends; the modifier version is left to the
            // document-level run shortcut so the request never fires twice.
            if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !sending && url.trim()) void send()
          }}
          placeholder="api.example.com/v1/users"
          className="h-13 min-w-0 flex-1 font-mono text-sm"
          autoComplete="off"
          spellCheck={false}
          inputMode="url"
        />
        <Button type="button" className="h-13 shrink-0 sm:w-32" disabled={sending || !url.trim()} onClick={() => void send()}>
          {sending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Sending…
            </>
          ) : (
            <>
              <SendHorizontal className="size-4" aria-hidden="true" /> Send
            </>
          )}
        </Button>
        {sending && (
          <Button type="button" variant="outline" className="h-13 shrink-0" onClick={cancel}>
            <Square className="size-4" aria-hidden="true" /> Cancel
          </Button>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">⌘/Ctrl+Enter to send · Enter in the URL field sends too</p>
      {url.trim() && (
        <p className="mt-2 break-all font-mono text-xs text-muted-foreground" aria-label="Resolved request URL">
          {finalUrl ?? 'This does not parse as a URL yet.'}
        </p>
      )}

      {error && (
        <div role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
          {error}
        </div>
      )}

      {/* --------------------------------------------------- query params */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">Query params</Label>
          <p className="text-xs text-muted-foreground">Appended to the URL, encoded automatically</p>
        </div>
        <div className="mt-2">
          <KVEditor
            rows={params}
            onChange={(rows) => patchDraft({ params: rows })}
            keyPlaceholder="name, e.g. page"
            valuePlaceholder="value, e.g. 2"
            addLabel="Add param"
            ariaLabel="Query params"
          />
        </div>
      </div>

      {/* -------------------------------------------------------- headers */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">Headers</Label>
          <p className="text-xs text-muted-foreground">Sent with the request as given</p>
        </div>
        <div className="mt-2">
          <KVEditor
            rows={headers}
            onChange={(rows) => patchDraft({ headers: rows })}
            keyPlaceholder="name, e.g. Authorization"
            valuePlaceholder="value, e.g. Bearer …"
            addLabel="Add header"
            ariaLabel="Request headers"
          />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Browsers set some headers themselves — Host, Origin, Cookie, User-Agent, Accept-Encoding and
          friends cannot be forced from a page, so entries with those names are ignored.
        </p>
      </div>

      {/* ----------------------------------------------------------- body */}
      <div className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Label htmlFor="api-body" className="text-xs text-muted-foreground">Body</Label>
            <PasteButton target="the request body" onPaste={(t) => patchDraft({ body: t })} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={bodyMode} onValueChange={(v) => { patchDraft({ bodyMode: v as BodyMode }); setBodyTouched(false) }}>
              <SelectTrigger aria-label="Content type" className="h-9 w-52 sm:w-72" disabled={bodyless}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BODY_MODES.map(([mode, label]) => (
                  <SelectItem key={mode} value={mode}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={prettyFormat}
              disabled={bodyless || bodyMode !== 'application/json' || !body.trim() || jsonCheck !== null}
            >
              Format JSON
            </Button>
          </div>
        </div>
        <Textarea
          id="api-body"
          value={body}
          onChange={(e) => patchDraft({ body: e.target.value })}
          onBlur={() => setBodyTouched(true)}
          placeholder={bodyMode === 'application/json' ? '{"id": 7, "name": "Ada"}' : 'raw body'}
          className="mt-2 min-h-28 max-h-64 overflow-y-auto font-mono text-base md:text-sm"
          spellCheck={false}
          disabled={bodyless || bodyMode === 'none'}
        />
        {!bodyless && bodyMode !== 'none' && (
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{body.length.toLocaleString()} chars</p>
        )}
        {bodyless ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {method} requests carry no body — the editor is parked and nothing is sent.
          </p>
        ) : bodyMode === 'none' ? (
          <p className="mt-2 text-xs text-muted-foreground">No content type set — the request goes out without a body.</p>
        ) : jsonCheck && bodyTouched ? (
          <p role="alert" className="mt-2 text-xs text-destructive">{jsonCheck}</p>
        ) : bodyMode === 'application/json' && body.trim() && bodyTouched ? (
          <p className="mt-2 text-xs text-muted-foreground">Valid JSON.</p>
        ) : null}
      </div>

      {/* --------------------------------------------------- CORS honesty */}
      <Collapsible open={corsOpen} onOpenChange={setCorsOpen} className="mt-4 rounded-lg border bg-muted/30">
        <CollapsibleTrigger className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium">
          <Info className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          About CORS and “Failed to fetch”
          <span className="flex-1" />
          <ChevronDown className={cn('size-3.5 text-muted-foreground transition-transform', corsOpen && 'rotate-180')} aria-hidden="true" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="space-y-2 border-t px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <p>
              Browsers enforce CORS: a page may only read responses from APIs that explicitly allow it.
              A <span className="font-mono text-foreground">Failed to fetch</span> usually means the API
              did not send CORS headers — not that it is down. The request may even have gone through on
              the server side; the browser just refuses to hand the response to this page.
            </p>
            <p>
              ShareOnWeb sends your request straight from the browser and never proxies it. To test an API
              that blocks browsers, run curl or an HTTP client on your own machine instead.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* ------------------------------------------------------- response */}
      {resp && (
        <section aria-label="Response" role="status" className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={resp.status} statusText={resp.statusText} />
            <span className="text-xs tabular-nums text-muted-foreground">
              {resp.ms} ms · {formatBytes(resp.bytes)}
            </span>
            <span className="flex-1" />
            <Tabs value={view} onValueChange={(v) => setView(v as 'pretty' | 'raw')}>
              <TabsList className="h-9">
                <TabsTrigger className="h-9 px-3 text-xs" value="pretty">Pretty</TabsTrigger>
                <TabsTrigger className="h-9 px-3 text-xs" value="raw">Raw</TabsTrigger>
              </TabsList>
            </Tabs>
            <CopyButton text={resp.bodyText} label="Copy body" disabled={!resp.bodyText} />
            <CopyButton text={curlText} label="Copy as cURL" />
          </div>
          <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
            {resp.method} {resp.url}
          </p>

          {resp.headers.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground">
                Response headers ({resp.headers.length}) — the browser hides a few, like Set-Cookie, from JavaScript
              </p>
              <div className="mt-1.5 max-h-40 overflow-y-auto rounded-lg border">
                <table className="w-full table-fixed text-xs">
                  <tbody>
                    {resp.headers.map(([k, v], i) => (
                      <tr key={`${k}-${i}`} className="border-b last:border-0">
                        <th scope="row" className="w-1/3 break-words border-r px-2.5 py-1.5 text-left align-top font-mono font-medium">
                          {k}
                        </th>
                        <td className="break-all px-2.5 py-1.5 align-top font-mono text-muted-foreground">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div
            tabIndex={0}
            aria-label="Response body, scrollable"
            className="mt-3 max-h-96 overflow-y-auto rounded-lg border bg-muted/30 p-3"
          >
            {view === 'pretty' && parsedBody ? (
              <PrettyJson value={parsedBody.value} />
            ) : resp.bodyText ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed">{resp.bodyText}</pre>
            ) : (
              <p className="font-mono text-xs text-muted-foreground">
                {resp.method === 'HEAD' ? 'HEAD responses have no body — the headers above are the whole answer.' : '(empty body)'}
              </p>
            )}
          </div>
          {view === 'pretty' && !parsedBody && resp.bodyText && (
            <p className="mt-1.5 text-xs text-muted-foreground">This body is not JSON — shown raw.</p>
          )}
        </section>
      )}

      {/* --------------------------------------------------------- history */}
      {history.length > 0 && (
        <Collapsible open={historyOpen} onOpenChange={setHistoryOpen} className="mt-4 rounded-lg border bg-muted/30">
          <CollapsibleTrigger
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-medium"
            aria-label="Toggle request history"
          >
            <History className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Request history ({history.length})
            <span className="flex-1" />
            <ChevronDown
              className={cn('size-3.5 text-muted-foreground transition-transform', historyOpen && 'rotate-180')}
              aria-hidden="true"
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="border-t px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Click a row to refill the form — method, URL, params, headers and body come back.</p>
                {confirmingClear ? (
                  <span className="flex items-center gap-2 text-xs">
                    Erase all {history.length} saved request{history.length === 1 ? '' : 's'}?
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      className="h-8"
                      data-testid="api-history-clear"
                      onClick={() => {
                        persistHistory([])
                        setConfirmingClear(false)
                      }}
                    >
                      Erase
                    </Button>
                    <Button type="button" size="sm" variant="ghost" className="h-8" onClick={() => setConfirmingClear(false)}>
                      Keep
                    </Button>
                  </span>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-9 text-muted-foreground"
                    onClick={() => {
                      setConfirmingClear(true)
                      window.setTimeout(() => setConfirmingClear(false), 4000)
                    }}
                    aria-label="Clear all request history"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" /> Clear all
                  </Button>
                )}
              </div>
              <ul className="mt-2 divide-y overflow-hidden rounded-lg border bg-card">
                {history.map((h, i) => (
                  <li key={`${h.ts}-${i}`} className="flex items-center gap-1 px-1 py-0.5" data-testid={`api-history-row-${i}`}>
                    <button
                      type="button"
                      onClick={() => refill(h)}
                      data-testid={`api-history-restore-${i}`}
                      aria-label={`Restore ${h.method} ${h.url} into the form`}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2 text-left text-xs transition-colors hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="w-16 shrink-0 font-mono font-semibold">{h.method}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground">{h.url}</span>
                      <span
                        className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground"
                        title={new Date(h.ts).toLocaleString()}
                      >
                        {h.ts ? new Date(h.ts).toLocaleTimeString() : '—'}
                      </span>
                      <span
                        className={cn(
                          'shrink-0 rounded-full border px-2 py-0.5 font-semibold tabular-nums',
                          TONE_CLASS[statusTone(h.status)],
                        )}
                      >
                        {h.status}
                      </span>
                    </button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 -m-0.5"
                      aria-label={`Remove ${h.method} ${h.url} from history`}
                      onClick={() => persistHistory(history.filter((_, j) => j !== i))}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                History stays in this browser — the last {HISTORY_CAP} requests are kept in localStorage (key{' '}
                <span className="font-mono">{HISTORY_KEY}</span>) and never uploaded anywhere.
              </p>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      <PrivacyStrip detail="Requests go straight from your browser to the API — ShareOnWeb never sees them, never proxies them. What stays on this device: the composed request autosaves as a draft (key sow-api-tester-v1) so a reload keeps the form, and the last 10 requests stay in the history key named below. Nothing else is stored or transmitted." />
    </div>
  )
}
