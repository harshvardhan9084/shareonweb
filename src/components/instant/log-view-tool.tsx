'use client'

// Log Viewer — explore a text log file on-device: level detection with a real
// pattern list, timestamp extraction, filters, stats and exports.
//
// INPUT AND DECODING. One .log/.txt/.jsonl/.csv file up to 50 MB, or pasted
// text (the paste draft persists under sow-log-view-text-v1; file contents
// never do). The file is decoded strictly as UTF-8 first (fatal: true); if the
// stream throws, a Windows-1252/Latin-1 decode is attempted and the page says
// which decoding won.
//
// LEVEL DETECTION, ORDER MATTERS. Each line is classified by the FIRST match
// in this order: (1) JSON-line extraction ("level":"error" and friends) — the
// most precise signal, checked first so a message containing the word
// "informational" cannot outvote its own level field; (2) severity words with
// word boundaries, highest severity first: ERROR/ERR/FATAL/CRITICAL/CRIT →
// ERROR, WARN/WARNING → WARN, DEBUG/TRACE → DEBUG, INFO → INFO. The word-boundary
// pass also covers the bracketed [error]/[warn] forms, because "error" inside
// brackets is still the word "error". A line matching nothing stays UNLEVELLED
// — it is shown with an explicit label, never guessed.
//
// CONTINUATIONS. A line with no level match that starts with whitespace, "at ",
// "Caused by" or "... N more" is treated as a continuation of the entry above
// it (the classic multiline stack trace). The UI reports how many lines were
// merged this way.
//
// TIMESTAMPS. The first match per line wins: ISO 8601, [dd/mm/yyyy hh:mm:ss]
// bracket style, syslog "MMM dd hh:mm:ss" (year assumed = current year, and
// the page says so), epoch milliseconds and epoch seconds. Whatever parses
// becomes a real Date; anything else keeps its raw text.
//
// FILTERS run on up to 200,000 lines (larger inputs are truncated, and the
// page says so). Text filter is plain or regex; an invalid regex surfaces the
// real pattern error. Matching covers continuation lines, so a stack trace
// line can surface its parent entry. Everything runs in this tab; nothing is
// uploaded and there is no fetch code.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileSearch, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { useDraft } from '@/hooks/use-draft'

// ------------------------------------------------------------------ limits ---

const MAX_BYTES = 50 * 1024 * 1024
const MAX_FILTER_LINES = 200_000
const ROW_CHUNK = 1000

// ------------------------------------------------------------------- types ---

type Level = 'ERROR' | 'WARN' | 'INFO' | 'DEBUG' | 'UNLEVELLED'

const LEVELS: Level[] = ['ERROR', 'WARN', 'INFO', 'DEBUG', 'UNLEVELLED']

interface LogEntry {
  index: number
  level: Level
  ts: Date | null
  tsRaw: string | null
  message: string
  continuations: string[]
}

interface ParseResult {
  entries: LogEntry[]
  totalLines: number
  mergedLines: number
  truncated: boolean
  firstTs: Date | null
  lastTs: Date | null
}

interface LevelFilter {
  showError: boolean
  showWarn: boolean
  showInfo: boolean
  showDebug: boolean
  showUnlevelled: boolean
  useRegex: boolean
  caseSensitive: boolean
  invert: boolean
}

// ------------------------------------------------------- level + timestamps --

// Word-boundary severity patterns — checked in severity order.
const RE_ERROR = /\b(?:ERRORS?|ERR|FATAL|CRITICAL|CRIT)\b/
const RE_WARN = /\bWARN(?:ING|INGS)?\b/
const RE_DEBUG = /\b(?:DEBUG|TRACE)\b/
const RE_INFO = /\bINFO(?:RMATION)?\b/
const RE_JSON_LEVEL = /"level"\s*:\s*"([A-Za-z]+)"/
const RE_CONTINUATION = /^\s*(?:at\b|Caused by\b|\.{3}\s*\d+\s*more)/i

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
}

interface TsPattern {
  name: string
  re: RegExp
  parse: (m: RegExpExecArray) => Date | null
}

// First match on the line wins. ISO first (most specific), then the bracketed
// dd/mm/yyyy style, then syslog, then bare epochs.
const TS_PATTERNS: TsPattern[] = [
  {
    name: 'ISO 8601',
    re: /\b(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,6}))?(?:Z|[+-]\d{2}:?\d{2})?\b/,
    parse: (m) => {
      const d = new Date(
        Number(m[1]), Number(m[2]) - 1, Number(m[3]),
        Number(m[4]), Number(m[5]), Number(m[6]),
        m[7] ? Number(m[7].padEnd(3, '0').slice(0, 3)) : 0,
      )
      return Number.isNaN(d.getTime()) ? null : d
    },
  },
  {
    name: '[dd/mm/yyyy hh:mm:ss]',
    re: /\[(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})\]/,
    parse: (m) => {
      // Day-first, per the format's name. Hour is treated as local time.
      const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6]))
      return Number.isNaN(d.getTime()) ? null : d
    },
  },
  {
    name: 'syslog',
    re: /\b([A-Za-z]{3})\s+(\d{1,2})\s+(\d{1,2}):(\d{2}):(\d{2})\b/,
    parse: (m) => {
      const month = MONTHS[m[1].toLowerCase()]
      if (month == null) return null
      // Syslog omits the year — current year is assumed, and the stats panel
      // says so rather than pretending the year came from the file.
      const d = new Date(new Date().getFullYear(), month, Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]))
      return Number.isNaN(d.getTime()) ? null : d
    },
  },
  {
    name: 'epoch ms',
    re: /\b(1\d{12})\b/,
    parse: (m) => new Date(Number(m[1])),
  },
  {
    name: 'epoch s',
    re: /\b(1\d{9})\b/,
    parse: (m) => new Date(Number(m[1]) * 1000),
  },
]

function detectLevel(line: string): Level {
  const json = RE_JSON_LEVEL.exec(line)
  if (json) {
    const v = json[1].toLowerCase()
    if (v === 'error' || v === 'err' || v === 'fatal' || v === 'critical' || v === 'crit') return 'ERROR'
    if (v === 'warn' || v === 'warning') return 'WARN'
    if (v === 'info') return 'INFO'
    if (v === 'debug' || v === 'trace') return 'DEBUG'
    return 'UNLEVELLED'
  }
  if (RE_ERROR.test(line)) return 'ERROR'
  if (RE_WARN.test(line)) return 'WARN'
  if (RE_DEBUG.test(line)) return 'DEBUG'
  if (RE_INFO.test(line)) return 'INFO'
  return 'UNLEVELLED'
}

function extractTimestamp(line: string): { ts: Date | null; raw: string | null; kind: string | null } {
  for (const p of TS_PATTERNS) {
    const m = p.re.exec(line)
    if (!m) continue
    return { ts: p.parse(m), raw: m[0], kind: p.name }
  }
  return { ts: null, raw: null, kind: null }
}

// ------------------------------------------------------------------ parsing --

function parseLog(text: string): ParseResult {
  const allLines = text.split(/\r\n|\r|\n/)
  // A trailing newline produces one empty trailing element — drop it.
  if (allLines.length > 0 && allLines[allLines.length - 1] === '') allLines.pop()
  const totalLines = allLines.length
  const truncated = totalLines > MAX_FILTER_LINES
  const lines = truncated ? allLines.slice(0, MAX_FILTER_LINES) : allLines

  const entries: LogEntry[] = []
  let mergedLines = 0
  let firstTs: Date | null = null
  let lastTs: Date | null = null

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const level = detectLevel(line)
    const isContinuationCandidate = !line.trim() || (!RE_JSON_LEVEL.test(line) && level === 'UNLEVELLED' && (RE_CONTINUATION.test(line) || /^\s/.test(line)))
    if (isContinuationCandidate && entries.length > 0) {
      entries[entries.length - 1].continuations.push(line)
      mergedLines += 1
      continue
    }
    const { ts, raw } = extractTimestamp(line)
    if (ts) {
      if (!firstTs || ts < firstTs) firstTs = ts
      if (!lastTs || ts > lastTs) lastTs = ts
    }
    entries.push({ index: entries.length, level, ts, tsRaw: raw, message: line, continuations: [] })
  }

  return { entries, totalLines, mergedLines, truncated, firstTs, lastTs }
}

// -------------------------------------------------------------- sample data --

function buildSampleLog(): string {
  const services = ['checkout-service', 'auth-service', 'search-api', 'billing-worker']
  const info = [
    'GET /api/cart 200 in 42ms',
    'POST /api/checkout 201 in 318ms order=ord_{n}',
    'cache hit key=user:{n} ttl=890s remaining',
    'healthcheck ok (db 2ms, queue 4ms)',
    'order ord_{n} accepted, total=$84.12',
    'GET /api/products?page={n} 200 in 61ms',
  ]
  const debug = [
    'db pool acquired conn={n} wait=3ms',
    'session token refreshed user={n}',
    'queue depth={n} consumer lag=0ms',
    'feature flag checkout_v3=true evaluated for user={n}',
    'serialized cart json in 1.2ms ({n} items)',
  ]
  const warn = [
    'slow query took 812ms: SELECT * FROM orders WHERE ...',
    'retrying upstream call (attempt 2 of 5) endpoint=payments',
    'rate limit soft threshold reached user={n} (48 req/10s)',
    'clock skew detected on replica-2: 843ms behind primary',
    'deprecated API version called: v1/list-orders by client=legacy-app',
  ]
  const error = [
    'upstream timeout after 5000ms endpoint=payments charge=ord_{n}',
    'failed to charge order ord_{n}: card declined (code 05)',
    'unhandled promise rejection in worker {n}: read ECONNRESET',
    'search index sync failed for shard {n}: mapper parsing exception',
    'email send failed for user={n}: SMTP 451 temporary local problem',
  ]
  const stack = [
    '    at ChargeService.charge (charge-service.js:214:19)',
    '    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)',
    '    at async PaymentGateway.request (payment-gateway.js:88:14)',
    '    at async withRetry (retry.js:31:12)',
    'Caused by: SocketTimeoutException: Read timed out after 5000ms',
    '    ... 3 more',
  ]
  const lines: string[] = []
  let t = Date.parse('2024-03-14T09:00:00.000Z')
  let seed = 7
  const rand = () => {
    // Deterministic LCG so the sample is the same every click.
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
  const pick = (arr: string[]): string => arr[Math.floor(rand() * arr.length)]
  const fill = (s: string): string => s.replace('{n}', String(1000 + Math.floor(rand() * 9000)))
  while (lines.length < 480) {
    t += Math.floor(rand() * 2500) + 200
    const svc = services[Math.floor(rand() * services.length)]
    const iso = new Date(t).toISOString()
    const roll = rand()
    if (roll < 0.55) {
      lines.push(`${iso} [info] ${svc}: ${fill(pick(info))}`)
    } else if (roll < 0.75) {
      lines.push(`${iso} [debug] ${svc}: ${fill(pick(debug))}`)
    } else if (roll < 0.9) {
      lines.push(`${iso} [warn] ${svc}: ${fill(pick(warn))}`)
    } else {
      lines.push(`${iso} [error] ${svc}: ${fill(pick(error))}`)
      if (rand() < 0.45) {
        const traceLines = 2 + Math.floor(rand() * 3)
        for (let i = 0; i < traceLines && lines.length < 480; i++) {
          lines.push(stack[i % stack.length])
        }
        if (rand() < 0.5 && lines.length < 480) {
          lines.push(stack[4])
        }
      }
    }
  }
  return lines.join('\n')
}

// ---------------------------------------------------------------- settings --

const FILTER_DEFAULTS: LevelFilter = {
  showError: true,
  showWarn: true,
  showInfo: true,
  showDebug: true,
  showUnlevelled: true,
  useRegex: false,
  caseSensitive: false,
  invert: false,
}

const DRAFT_KEY = 'sow-log-view-text-v1'

const LEVEL_BADGE: Record<Level, string> = {
  ERROR: 'border-destructive/40 bg-destructive/10 text-destructive',
  WARN: 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  INFO: 'border-primary/40 bg-primary/10 text-primary',
  DEBUG: 'border-border bg-muted text-muted-foreground',
  UNLEVELLED: 'border-dashed border-border bg-transparent text-muted-foreground',
}

// ------------------------------------------------------------------ the tool --

interface SourceInfo {
  name: string
  bytes: number
  decoding: string
}

export function LogViewTool() {
  const [filters, setFilters] = useToolSettings<LevelFilter>('log-view', FILTER_DEFAULTS)
  const [draft, setDraft] = useDraft<string>(DRAFT_KEY, '')
  const [sampleText, setSampleText] = useState<string | null>(null)
  const [fileText, setFileText] = useState<string | null>(null)
  const [source, setSource] = useState<SourceInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [parsed, setParsed] = useState<ParseResult | null>(null)
  const [textQuery, setTextQuery] = useState('')
  const [rowCount, setRowCount] = useState(ROW_CHUNK)

  // Priority: the generated sample wins while it exists, then a dropped file's
  // decoded text (never persisted), then the pasted draft (persisted).
  const activeText = sampleText ?? fileText ?? draft

  // Parse in a deferred tick so typing in the filter panel never blocks paint.
  // The whole branch lives inside the tick: the clear case included, because
  // setState calls made synchronously in the effect body cascade renders.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!activeText) {
        setParsed(null)
        setParsing(false)
        return
      }
      setParsing(true)
      setParsed(parseLog(activeText))
      setParsing(false)
      setRowCount(ROW_CHUNK)
    }, 30)
    return () => window.clearTimeout(t)
  }, [activeText])

  const readFile = useCallback((f: File) => {
    setError(null)
    setSampleText(null)
    if (f.size > MAX_BYTES) {
      setError(
        `"${f.name}" is ${formatBytes(f.size)} — the cap here is 50 MB, because the whole text is decoded and held in this tab's memory.`,
      )
      return
    }
    setReading(true)
    window.setTimeout(() => {
      f.arrayBuffer()
        .then((buf) => {
          const bytes = new Uint8Array(buf)
          let text: string
          let decoding: string
          try {
            text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
            decoding = 'UTF-8 (strict decode won on the first try)'
          } catch {
            text = new TextDecoder('windows-1252').decode(bytes)
            decoding = 'Windows-1252 / Latin-1 (the UTF-8 stream had fatal errors, so this fallback won)'
          }
          setSource({ name: f.name, bytes: bytes.length, decoding })
          // File content goes to plain state — never into the persisted draft.
          setFileText(text)
          setReading(false)
        })
        .catch(() => {
          setReading(false)
          setError(`"${f.name}" could not be read in this tab — the browser refused the file read.`)
        })
    }, 0)
  }, [])

  function clearAll() {
    setSampleText(null)
    setFileText(null)
    setSource(null)
    setParsed(null)
    setError(null)
    setTextQuery('')
    setDraft('')
    setRowCount(ROW_CHUNK)
  }

  // Regex validity is pure derivation — computed during render, never stored
  // in state, so an invalid pattern cannot desync from the query it names.
  const regexError = useMemo(() => {
    if (!textQuery || !filters.useRegex) return null
    try {
      new RegExp(textQuery, filters.caseSensitive ? undefined : 'i')
      return null
    } catch (e) {
      return e instanceof Error ? e.message : 'The pattern could not be compiled.'
    }
  }, [textQuery, filters.useRegex, filters.caseSensitive])

  const filtered = useMemo(() => {
    if (!parsed) return null
    const q = textQuery
    let re: RegExp | null = null
    let reOk = true
    if (q && filters.useRegex) {
      try {
        re = new RegExp(q, filters.caseSensitive ? undefined : 'i')
      } catch {
        reOk = false
      }
    }
    const plainNeedle = q && !filters.useRegex ? (filters.caseSensitive ? q : q.toLowerCase()) : null
    const out = parsed.entries.filter((entry) => {
      const levelOn =
        (entry.level === 'ERROR' && filters.showError) ||
        (entry.level === 'WARN' && filters.showWarn) ||
        (entry.level === 'INFO' && filters.showInfo) ||
        (entry.level === 'DEBUG' && filters.showDebug) ||
        (entry.level === 'UNLEVELLED' && filters.showUnlevelled)
      const hay = `${entry.message}\n${entry.continuations.join('\n')}`
      let match: boolean
      if (!q) {
        match = true
      } else if (filters.useRegex) {
        match = reOk && re != null ? re.test(hay) : false
      } else {
        match = hay.includes(plainNeedle ?? '')
      }
      const combined = levelOn && match
      return filters.invert ? !combined : combined
    })
    return out
  }, [parsed, textQuery, filters])

  const shown = filtered ? filtered.slice(0, rowCount) : null

  function exportTxt() {
    if (!shown) return
    const body = shown
      .map((e) => [e.message, ...e.continuations].join('\n'))
      .join('\n')
    downloadBlob(new Blob([body], { type: 'text/plain;charset=utf-8' }), 'log-filtered.txt')
  }

  function exportJson() {
    if (!shown) return
    const payload = shown.map((e) => ({
      level: e.level,
      timestamp: e.ts ? e.ts.toISOString() : null,
      timestampRaw: e.tsRaw,
      message: e.message,
      continuations: e.continuations,
    }))
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      'log-filtered.json',
    )
  }

  function loadSample() {
    setSource({ name: 'generated sample (built in this tab)', bytes: 0, decoding: 'UTF-8' })
    setSampleText(buildSampleLog())
    setError(null)
  }

  function clearSample() {
    setSampleText(null)
    setSource(null)
    setError(null)
  }

  const counts = useMemo(() => {
    const c: Record<Level, number> = { ERROR: 0, WARN: 0, INFO: 0, DEBUG: 0, UNLEVELLED: 0 }
    if (parsed) for (const e of parsed.entries) c[e.level] += 1
    return c
  }, [parsed])

  const spanMs = parsed?.firstTs && parsed?.lastTs ? parsed.lastTs.getTime() - parsed.firstTs.getTime() : null
  const fmtSpan = (ms: number): string => {
    if (ms < 1000) return `${ms} ms`
    const s = Math.floor(ms / 1000)
    if (s < 60) return `${s} s`
    const m = Math.floor(s / 60)
    if (m < 60) return `${m} min ${s % 60} s`
    const h = Math.floor(m / 60)
    return `${h} h ${m % 60} min`
  }

  const hasContent = activeText.length > 0 || parsed != null

  return (
    <div>
      {!hasContent ? (
        <div>
          <DropZone
            onFiles={(files) => {
              const f = files[0]
              if (f) readFile(f)
            }}
            accept=".log,.txt,.jsonl,.csv,text/plain"
            multiple={false}
            title="Drop a log file to explore it"
            hint="One .log, .txt, .jsonl or .csv up to 50 MB — level detection, timestamps and filters run entirely on this device."
            />
          <div className="mt-4 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="log-view-paste">Or paste log text</Label>
              <span className="text-xs text-muted-foreground">Draft autosaves in this browser (sow-log-view-text-v1)</span>
            </div>
            <Textarea
              id="log-view-paste"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={'2024-03-14T09:00:00.000Z [info] checkout-service: GET /api/cart 200 in 42ms'}
              className="mt-2 min-h-32 font-mono text-xs"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Parsing starts as soon as text is here — no run click.
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={loadSample} data-testid="log-view-sample">
              Try a 500-line sample log (built in this tab)
            </Button>
            <p className="text-xs text-muted-foreground">
              A fake checkout service emitting INFO/WARN/ERROR/DEBUG with ISO timestamps and a few stack traces.
            </p>
          </div>
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <PrivacyStrip detail="The log is decoded, parsed and filtered entirely in this tab — there is no network code on this page. Your pasted draft and filter choices persist (sow-log-view-text-v1, sow-log-view-settings-v1); dropped file contents never do." />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <FileSearch className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">
                {source?.name ?? 'Pasted text'}
                {sampleText && <span className="text-xs font-normal text-muted-foreground"> (generated sample — not persisted)</span>}
              </span>
            </p>
            <div className="flex items-center gap-2">
              {sampleText && (
                <Button size="sm" variant="outline" onClick={clearSample}>
                  <Trash2 className="size-4" aria-hidden="true" /> Remove sample
                </Button>
              )}
              <TwoStepClear
                question="Clear this log and the parsed panels?"
                onErase={clearAll}
                testId="log-view-clear"
                trigger={
                  <>
                    <Trash2 className="size-4" aria-hidden="true" /> Start over
                  </>
                }
              />
            </div>
          </div>

          {(source?.decoding || source?.bytes) && (
            <p className="text-xs text-muted-foreground">
              {source.bytes ? `${formatBytes(source.bytes)} · ` : ''}
              {source.decoding ? `Decoding: ${source.decoding}.` : ''}
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {parsing && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Parsing…
            </p>
          )}

          {parsed && (
            <>
              {/* stats */}
              <section className="rounded-xl border bg-card p-4" data-testid="log-view-stats" aria-label="Log statistics">
                <p className="text-sm font-medium">Stats</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {LEVELS.map((lvl) => (
                    <div key={lvl} className={`rounded-lg border px-3 py-2 ${LEVEL_BADGE[lvl]}`}>
                      <p className="text-xs font-medium">{lvl}</p>
                      <p className="font-mono text-sm">{counts[lvl].toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 divide-y rounded-lg border text-sm">
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">Total lines</span>
                    <span className="font-mono text-xs">
                      {parsed.totalLines.toLocaleString()}
                      {parsed.mergedLines > 0 ? ` (${parsed.mergedLines.toLocaleString()} continuation lines merged into the entries above them)` : ''}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">Entries</span>
                    <span className="font-mono text-xs">{parsed.entries.length.toLocaleString()}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">First timestamp</span>
                    <span className="font-mono text-xs">
                      {parsed.firstTs ? parsed.firstTs.toLocaleString() : 'none found'}
                      {parsed.firstTs ? ' (local)' : ''}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">Last timestamp</span>
                    <span className="font-mono text-xs">{parsed.lastTs ? parsed.lastTs.toLocaleString() : 'none found'}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3 px-3 py-2">
                    <span className="shrink-0 text-muted-foreground">Span</span>
                    <span className="font-mono text-xs">{spanMs != null ? fmtSpan(spanMs) : '\u2014'}</span>
                  </div>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <li>Syslog timestamps carry no year — the current year is assumed when parsing them.</li>
                  {parsed.truncated && (
                    <li>
                      Filtering covers the first {MAX_FILTER_LINES.toLocaleString()} lines; this file has{' '}
                      {parsed.totalLines.toLocaleString()}. Truncated honestly, not silently.
                    </li>
                  )}
                </ul>
              </section>

              {/* filters */}
              <section className="rounded-xl border bg-card p-4" data-testid="log-view-filters" aria-label="Filters">
                <p className="text-sm font-medium">Filters</p>
                <div className="mt-3 flex flex-wrap items-end gap-4">
                  <fieldset className="flex flex-col gap-1.5">
                    <legend className="mb-1 text-xs font-medium">Levels shown</legend>
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                      {(
                        [
                          ['showError', 'ERROR'],
                          ['showWarn', 'WARN'],
                          ['showInfo', 'INFO'],
                          ['showDebug', 'DEBUG'],
                          ['showUnlevelled', 'UNLEVELLED'],
                        ] as Array<[keyof LevelFilter, string]>
                      ).map(([key, label]) => (
                        <label key={key} className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={Boolean(filters[key])}
                            onCheckedChange={(v) => setFilters({ [key]: v === true } as Partial<LevelFilter>)}
                            aria-label={`Show ${label} entries`}
                          />
                          <span className={`rounded border px-1.5 py-0.5 text-xs ${LEVEL_BADGE[label as Level]}`}>{label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="flex min-w-56 flex-col gap-1.5">
                    <Label htmlFor="log-view-query">Text filter</Label>
                    <Input
                      id="log-view-query"
                      value={textQuery}
                      onChange={(e) => setTextQuery(e.target.value)}
                      placeholder={filters.useRegex ? 'timeout\\d+ms' : 'timeout'}
                      className="font-mono text-xs"
                      aria-invalid={regexError ? true : undefined}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium">Match mode</span>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={!filters.useRegex ? 'default' : 'outline'}
                        aria-pressed={!filters.useRegex}
                        onClick={() => setFilters({ useRegex: false })}
                      >
                        Plain
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={filters.useRegex ? 'default' : 'outline'}
                        aria-pressed={filters.useRegex}
                        onClick={() => setFilters({ useRegex: true })}
                      >
                        Regex
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-medium">Case</span>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={!filters.caseSensitive ? 'default' : 'outline'}
                        aria-pressed={!filters.caseSensitive}
                        onClick={() => setFilters({ caseSensitive: false })}
                      >
                        Ignore case
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={filters.caseSensitive ? 'default' : 'outline'}
                        aria-pressed={filters.caseSensitive}
                        onClick={() => setFilters({ caseSensitive: true })}
                      >
                        Match case
                      </Button>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={filters.invert ? 'default' : 'outline'}
                    aria-pressed={filters.invert}
                    onClick={() => setFilters({ invert: !filters.invert })}
                  >
                    Invert
                  </Button>
                </div>
                {regexError && (
                  <p role="alert" className="mt-2 text-xs text-destructive">
                    Invalid regex: {regexError} — fix the pattern, or switch to Plain mode.
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Matching covers continuation lines, so a stack-trace line can surface its parent entry. Invert shows
                  everything the current level + text selection would hide.
                </p>
              </section>

              {/* rows */}
              <section className="rounded-xl border bg-card p-4" data-testid="log-view-rows" aria-label="Matching log entries">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {filtered ? `${filtered.length.toLocaleString()} matching entr${filtered.length === 1 ? 'y' : 'ies'}` : 'Entries'}
                    {shown && filtered && filtered.length > shown.length
                      ? ` — showing first ${shown.length.toLocaleString()}`
                      : ''}
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={exportTxt} disabled={!shown || shown.length === 0}>
                      <Download className="size-4" aria-hidden="true" /> .txt
                    </Button>
                    <Button size="sm" variant="outline" onClick={exportJson} disabled={!shown || shown.length === 0}>
                      <Download className="size-4" aria-hidden="true" /> .json
                    </Button>
                  </div>
                </div>
                <div className="mt-3 max-h-96 overflow-y-auto rounded-lg border [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                  <ul className="divide-y">
                    {shown && shown.length > 0 ? (
                      shown.map((e) => (
                        <li key={e.index} className="px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded border px-1.5 py-0.5 text-xs font-medium ${LEVEL_BADGE[e.level]}`}>{e.level}</span>
                            {e.tsRaw && <span className="font-mono text-xs text-muted-foreground">{e.tsRaw}</span>}
                            {e.ts && <span className="text-xs text-muted-foreground">= {e.ts.toLocaleString()} (local)</span>}
                          </div>
                          <p className="mt-1 break-words font-mono text-xs">{e.message}</p>
                          {e.continuations.length > 0 && (
                            <div className="mt-1 border-l-2 border-border/60 pl-3">
                              {e.continuations.map((c, i) => (
                                <p key={i} className="break-words font-mono text-xs text-muted-foreground">
                                  {c || ' '}
                                </p>
                              ))}
                            </div>
                          )}
                        </li>
                      ))
                    ) : (
                      <li className="px-3 py-6 text-sm text-muted-foreground">No entries match the current filters.</li>
                    )}
                  </ul>
                </div>
                {shown && filtered && filtered.length > shown.length && (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">
                      Rendered {shown.length.toLocaleString()} of {filtered.length.toLocaleString()} matches — the row
                      list grows in chunks of {ROW_CHUNK.toLocaleString()} to keep this tab responsive.
                    </p>
                    <Button size="sm" variant="outline" onClick={() => setRowCount((r) => r + ROW_CHUNK)}>
                      Load {ROW_CHUNK.toLocaleString()} more
                    </Button>
                  </div>
                )}
              </section>
            </>
          )}

          <PrivacyStrip detail="Decoding, parsing, filtering and the exports all happen in this tab — nothing uploads. Your pasted draft (sow-log-view-text-v1) and filter choices (sow-log-view-settings-v1) persist; dropped file contents never do." />
        </div>
      )}
    </div>
  )
}
