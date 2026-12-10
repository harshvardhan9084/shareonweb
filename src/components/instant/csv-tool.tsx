'use client'

// CSV & JSON Studio — a real RFC 4180 parser (quoted fields, escaped quotes,
// embedded commas/newlines, CRLF, custom delimiters) instead of split(",").
// CSV→JSON and JSON→CSV both directions, a grid viewer, honest warnings for
// unclosed quotes, and downloads built from the same parsed arrays the
// table renders. Everything runs in this tab.

import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { peekIncoming, subscribeIncoming, takeIncoming } from '@/lib/incoming-file'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

type Dir = 'csv2json' | 'json2csv'
type Delim = ',' | ';' | '\t' | '|'
type QuoteChar = '"' | "'"

// Q1 settings memory: every control restores where it was left, so the next
// conversion never needs re-entry. The pasted text itself is not persisted —
// the demo sample below is only the first-visit starting point.
interface CsvSettings {
  dir: Dir
  delimChoice: DelimChoice
  quote: QuoteChar
  hasHeader: boolean
  inferTypes: boolean
  outputFormat: 'pretty' | 'compact'
  previewRows: number
}

const DEFAULTS: CsvSettings = {
  dir: 'csv2json',
  delimChoice: 'auto',
  quote: '"',
  hasHeader: true,
  inferTypes: true,
  outputFormat: 'pretty',
  previewRows: 50,
}

const QUOTES: Array<{ id: QuoteChar; label: string }> = [
  { id: '"', label: 'Double " (RFC 4180)' },
  { id: "'", label: "Single '" },
]

const DELIMS: Array<{ id: Delim; label: string }> = [
  { id: ',', label: 'Comma ,' },
  { id: ';', label: 'Semicolon ;' },
  { id: '\t', label: 'Tab' },
  { id: '|', label: 'Pipe |' },
]

type DelimChoice = Delim | 'auto'

const SNIFF_CANDIDATES: Delim[] = [',', ';', '\t', '|']

const SNIFF_LABEL: Record<Delim, string> = {
  ',': 'Comma',
  ';': 'Semicolon',
  '\t': 'Tab',
  '|': 'Pipe',
}

/** Delimiter sniffing for Auto mode: count each candidate across the first
 *  ~5 non-empty lines, skipping everything inside double quotes (RFC 4180 —
 *  `""` is an escaped quote, not a quote toggle). The winner is the delimiter
 *  with the highest consistent per-line count; ties resolve to comma. */
function sniffDelim(src: string): Delim {
  const lines: string[] = []
  for (const raw of src.split(/\r\n|\r|\n/)) {
    if (raw.trim() !== '') lines.push(raw)
    if (lines.length === 5) break
  }
  if (lines.length === 0) return ','
  const perLine: Record<Delim, number[]> = { ',': [], ';': [], '\t': [], '|': [] }
  for (const line of lines) {
    const counts: Record<Delim, number> = { ',': 0, ';': 0, '\t': 0, '|': 0 }
    let inQuote = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (c === '"') {
        if (inQuote && line[i + 1] === '"') i++ // escaped "" stays inside the quotes
        else inQuote = !inQuote
        continue
      }
      if (!inQuote && (c === ',' || c === ';' || c === '\t' || c === '|')) counts[c]++
    }
    for (const d of SNIFF_CANDIDATES) perLine[d].push(counts[d])
  }
  let best: Delim = ','
  let bestAgree = 0
  let bestMode = 0
  for (const d of SNIFF_CANDIDATES) {
    // modal count among the lines that actually contain this delimiter
    const freq = new Map<number, number>()
    let mode = 0
    let modeFreq = 0
    for (const c of perLine[d]) {
      if (c === 0) continue
      const f = (freq.get(c) ?? 0) + 1
      freq.set(c, f)
      if (f > modeFreq || (f === modeFreq && c > mode)) { mode = c; modeFreq = f }
    }
    if (mode === 0) continue
    const agree = perLine[d].filter((c) => c === mode).length
    if (agree > bestAgree || (agree === bestAgree && mode > bestMode)) {
      best = d
      bestAgree = agree
      bestMode = mode
    }
  }
  return best
}

interface ParseResult {
  rows: string[][]
  warnings: string[]
}

/** RFC 4180 parser with a custom delimiter. Returns rows plus honest warnings.
 *  A leading UTF-8 BOM is stripped first: Excel-exported CSV starts with
 *  U+FEFF, and left in place it would glue itself onto the first header
 *  (`"\uFEFFname"`), breaking every obj.name lookup downstream. */
function parseCsv(raw: string, delim: Delim, quote: QuoteChar): ParseResult {
  const src = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  const rows: string[][] = []
  const warnings: string[] = []
  let field = ''
  let row: string[] = []
  let inQuotes = false
  let i = 0
  let fieldStartLine = 1
  let line = 1
  const pushField = () => { row.push(field); field = '' }
  const pushRow = () => {
    pushField()
    // a row whose only cell is empty is a blank line — skip it (Excel does too)
    if (row.length === 1 && row[0] === '') { row = []; return }
    rows.push(row)
    row = []
  }
  while (i < src.length) {
    const c = src[i]
    if (inQuotes) {
      if (c === quote) {
        if (src[i + 1] === quote) { field += quote; i += 2; continue }
        inQuotes = false
        i++
        continue
      }
      if (c === '\n') line++
      field += c
      i++
      continue
    }
    if (c === quote) {
      if (field === '') {
        inQuotes = true
        fieldStartLine = line
        i++
        continue
      }
      // quote in the middle of an unquoted field — keep it, warn
      warnings.push(`Line ${line}: a quote appears inside an unquoted field; kept as literal text.`)
      field += quote
      i++
      continue
    }
    if (c === delim) { pushField(); i++; continue }
    if (c === '\r') {
      if (src[i + 1] === '\n') { line++; pushRow(); i += 2; continue }
      pushRow(); i++; continue // bare CR
    }
    if (c === '\n') { line++; pushRow(); i++; continue }
    field += c
    i++
  }
  // end of input
  if (inQuotes) {
    warnings.push(`Unclosed quote: the field starting on line ${fieldStartLine} never ends. The rest of the input was treated as that field.`)
  }
  pushRow()
  return { rows, warnings }
}

/** CSV-escape a field when the target delimiter or structure demands it. */
function csvEscape(v: string, delim: Delim, quote: QuoteChar): string {
  const s = String(v)
  if (s.includes(quote) || s.includes(delim) || s.includes('\n') || s.includes('\r')) {
    return `${quote}${s.replaceAll(quote, quote + quote)}${quote}`
  }
  return s
}

function infer(v: string): unknown {
  const t = v.trim()
  if (t === '') return ''
  const low = t.toLowerCase()
  if (low === 'true') return true
  if (low === 'false') return false
  if (low === 'null' || low === 'na' || low === 'n/a' || low === '-') return null
  if (/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t)) {
    const n = Number(t)
    if (Number.isFinite(n)) {
      // Doubles carry ~15 significant digits. A longer digit string (big IDs,
      // order numbers) silently rounds through Number() — 9007199254740993
      // would emit as …992 — so 16+ digit literals stay strings unless the
      // value round-trips exactly (e.g. trailing zeros like 1e15).
      const digits = t.replace(/^[+-]/, '').split(/[eE]/)[0].replace(/\./g, '')
      if (digits.length <= 15 || String(n) === t) return n
    }
  }
  return v
}

interface GridResult {
  headers: string[]
  rows: Array<Array<string>>
  warnings: string[]
}

export function CsvTool() {
  const [settings, set] = useToolSettings<CsvSettings>('csv', DEFAULTS)
  const { dir, delimChoice, quote, hasHeader, inferTypes, outputFormat, previewRows } = settings
  const [input, setInput] = useState('name,role,tags\n"Asha, senior",lead,"on-call,\n rotations"\nBen,reviewer,\nChen,reviewer,')

  // Q3 share/launch adoption: a .csv/.tsv opened via the OS or shared into
  // the app lands in the input panel the same way a paste would.
  useEffect(() => {
    const adopt = () => {
      const incoming = peekIncoming()
      const file = incoming?.files?.[0]
      if (!file) return
      if (!/\.(csv|tsv)$/i.test(file.name)) {
        takeIncoming()
        toast.error(`${file.name} is not a CSV or TSV file — it wasn't opened.`)
        return
      }
      takeIncoming()
      void file
        .text()
        .then((t) => {
          queueMicrotask(() => {
            setInput(t)
            toast.info(`opened ${file.name} from your share`)
          })
        })
        .catch(() => toast.error(`could not read ${file.name}.`))
    }
    adopt()
    return subscribeIncoming(adopt)
  }, [setInput])
  const [copied, setCopied] = useState(false)

  // Auto mode: sniff the delimiter from the pasted text; a manual choice
  // always overrides. Recomputed as the text changes.
  const sniffed = useMemo(() => sniffDelim(input), [input])
  const delim: Delim = delimChoice === 'auto' ? sniffed : delimChoice

  // ----------------------------------------------------------- csv → json --
  const grid = useMemo<GridResult | null>(() => {
    if (dir !== 'csv2json' || input.trim() === '') return null
    const { rows, warnings } = parseCsv(input, delim, quote)
    if (rows.length === 0) return { headers: [], rows: [], warnings }
    const width = Math.max(...rows.map((r) => r.length))
    const headers = hasHeader
      ? Array.from({ length: width }, (_, i) => rows[0][i] ?? `column_${i + 1}`)
      : Array.from({ length: width }, (_, i) => `column_${i + 1}`)
    const body = hasHeader ? rows.slice(1) : rows
    return { headers, rows: body, warnings }
  }, [dir, input, delim, quote, hasHeader])

  const jsonOut = useMemo(() => {
    if (!grid || grid.rows.length === 0) return ''
    const objects = grid.rows.map((r) => {
      const obj: Record<string, unknown> = {}
      grid.headers.forEach((h, i) => {
        const raw = r[i] ?? ''
        obj[h] = inferTypes ? infer(raw) : raw
      })
      return obj
    })
    return JSON.stringify(objects, null, outputFormat === 'compact' ? 0 : 2)
  }, [grid, inferTypes, outputFormat])

  // ----------------------------------------------------------- json → csv --
  const jsonParsed = useMemo(() => {
    if (dir !== 'json2csv' || input.trim() === '') return { ok: false as const, msg: '' }
    try {
      // Excel and friends may prepend a UTF-8 BOM; JSON.parse rejects it, so
      // strip it before parsing like the CSV direction does.
      const clean = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
      const parsed: unknown = JSON.parse(clean)
      let arr: unknown[]
      if (Array.isArray(parsed)) arr = parsed
      else if (parsed !== null && typeof parsed === 'object') {
        // a single object is treated as a one-row table
        arr = [parsed]
      } else {
        return { ok: false as const, msg: 'JSON must be an array of objects (or one object) to become a table.' }
      }
      if (arr.some((v) => v === null || typeof v !== 'object' || Array.isArray(v))) {
        return { ok: false as const, msg: 'Every element of the array must be an object — primitives and arrays cannot be rows.' }
      }
      return { ok: true as const, arr: arr as Array<Record<string, unknown>> }
    } catch (e) {
      return { ok: false as const, msg: e instanceof Error ? `Invalid JSON — ${e.message}` : 'Invalid JSON' }
    }
  }, [dir, input])

  const csvHeaders = useMemo(() => {
    if (!jsonParsed.ok) return []
    const keys = new Set<string>()
    for (const obj of jsonParsed.arr) {
      for (const k of Object.keys(obj)) keys.add(k)
    }
    return [...keys]
  }, [jsonParsed])

  const csvRows = useMemo(() => {
    if (!jsonParsed.ok) return []
    return jsonParsed.arr.map((obj) =>
      csvHeaders.map((h) => {
        const v = obj[h]
        if (v === undefined) return ''
        if (v === null) return ''
        if (typeof v === 'object') return JSON.stringify(v)
        return String(v)
      }),
    )
  }, [jsonParsed, csvHeaders])

  const csvOut = useMemo(() => {
    if (!jsonParsed.ok || csvHeaders.length === 0) return ''
    const head = csvHeaders.map((h) => csvEscape(h, delim, quote)).join(delim)
    const body = csvRows.map((r) => r.map((cell) => csvEscape(cell, delim, quote)).join(delim)).join('\n')
    return body ? `${head}\n${body}` : head
  }, [jsonParsed, csvHeaders, csvRows, delim, quote])

  // -------------------------------------------------------------- exports --

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error('Copy failed — select the text and copy manually.')
    }
  }

  const download = (text: string, name: string, type: string) => {
    const blob = new Blob([text], { type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  const previewLimit = previewRows
  const previewRowsShown = dir === 'csv2json' ? (grid?.rows ?? []).slice(0, previewLimit) : csvRows.slice(0, previewLimit)
  const previewHeaders = dir === 'csv2json' ? (grid?.headers ?? []) : csvHeaders
  const outputText = dir === 'csv2json' ? jsonOut : csvOut
  const outputValid = dir === 'csv2json' ? grid !== null && grid.rows.length > 0 : jsonParsed.ok && csvHeaders.length > 0
  const warnings = dir === 'csv2json' ? grid?.warnings ?? [] : []

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Conversion direction">
          {([
            { id: 'csv2json', label: 'CSV → JSON' },
            { id: 'json2csv', label: 'JSON → CSV' },
          ] as const).map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={dir === m.id}
              onClick={() => set({ dir: m.id })}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                dir === m.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {m.label}
            </button>
          ))}
          <div className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2">
            <div>
              <div className="flex items-center gap-2">
                <Label htmlFor="csv-delim" className="text-xs text-muted-foreground">Delimiter</Label>
                <select
                  id="csv-delim"
                  value={delimChoice}
                  onChange={(e) => set({ delimChoice: e.target.value as DelimChoice })}
                  className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
                >
                  <option value="auto">Auto-detect</option>
                  {DELIMS.map((d) => (
                    <option key={d.id} value={d.id}>{d.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="csv-quote" className="text-xs text-muted-foreground">Quote</Label>
                <select
                  id="csv-quote"
                  value={quote}
                  onChange={(e) => set({ quote: e.target.value as QuoteChar })}
                  className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
                >
                  {QUOTES.map((q) => (
                    <option key={q.id} value={q.id}>{q.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="csv-preview-rows" className="text-xs text-muted-foreground">Preview rows</Label>
                <select
                  id="csv-preview-rows"
                  value={String(previewRows)}
                  onChange={(e) => set({ previewRows: Number(e.target.value) })}
                  className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
                >
                  <option value="10">10</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
              </div>
              {delimChoice === 'auto' && input.trim() !== '' && (
                <p data-testid="csv-delim-detected" role="status" className="mt-1 text-xs text-muted-foreground">
                  Detected: {SNIFF_LABEL[sniffed]}
                </p>
              )}
            </div>
            {dir === 'csv2json' && (
              <label className="flex items-center gap-2 text-xs">
                <Switch checked={hasHeader} onCheckedChange={(v) => set({ hasHeader: v })} aria-label="First row is headers" />
                <span>First row = headers</span>
              </label>
            )}
            {dir === 'csv2json' && (
              <label className="flex items-center gap-2 text-xs">
                <Switch checked={inferTypes} onCheckedChange={(v) => set({ inferTypes: v })} aria-label="Infer types" />
                <span>Infer types</span>
              </label>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor="csv-input">{dir === 'csv2json' ? 'Paste or drop your CSV' : 'Paste your JSON'}</Label>
            <PasteButton target="CSV or JSON input" onPaste={setInput} />
          </div>
          <Textarea
            id="csv-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={7}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{input.length.toLocaleString()} chars</p>
        </div>

        {dir === 'json2csv' && !jsonParsed.ok && jsonParsed.msg && (
          <p className="mt-2 text-sm text-destructive" role="alert">{jsonParsed.msg}</p>
        )}
        {warnings.length > 0 && (
          <ul className="mt-2 space-y-1" role="alert">
            {warnings.map((w, i) => (
              <li key={i} className="text-xs text-destructive">{w}</li>
            ))}
          </ul>
        )}

        <PrivacyStrip detail="The parser runs in this tab — RFC 4180 quoted fields, escaped quotes, embedded newlines, your chosen delimiter and quote character. Nothing is uploaded. Only your panel choices (delimiter, quote, direction, output format, preview rows) persist in this browser as sow-csv-settings-v1 — the text you paste is never stored." />
      </div>

      {/* grid preview */}
      {previewHeaders.length > 0 && (
        <div className="rounded-xl border bg-card">
          <div className="flex items-center gap-3 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Parsed table</h2>
            <span className="text-xs text-muted-foreground">
              {dir === 'csv2json'
                ? `${(grid?.rows.length ?? 0).toLocaleString('en-US')} rows × ${grid?.headers.length ?? 0} columns`
                : `${csvRows.length.toLocaleString('en-US')} rows × ${csvHeaders.length} columns (union of all keys)`}
              {previewRowsShown.length < (dir === 'csv2json' ? grid?.rows.length ?? 0 : csvRows.length) ? ` — first ${previewLimit} shown` : ''}
            </span>
          </div>
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr>
                  <th className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                  {previewHeaders.map((h, i) => (
                    <th key={i} className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRowsShown.map((r, ri) => (
                  <tr key={ri} className="hover:bg-muted/40">
                    <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{ri + 1}</td>
                    {previewHeaders.map((_, ci) => (
                      <td key={ci} className="max-w-[280px] truncate border-b px-3 py-1.5 font-mono text-xs">
                        {r[ci] ?? <span className="text-muted-foreground">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* output */}
      {outputValid && (
        <div className="rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Output</h2>
            {dir === 'csv2json' && (
              <div className="flex items-center gap-2">
                <Label htmlFor="csv-out-format" className="text-xs text-muted-foreground">JSON format</Label>
                <select
                  id="csv-out-format"
                  value={outputFormat}
                  onChange={(e) => set({ outputFormat: e.target.value as 'pretty' | 'compact' })}
                  className="h-8 rounded-lg border bg-background px-2 text-base md:text-sm"
                >
                  <option value="pretty">Pretty (indented)</option>
                  <option value="compact">Compact (one line)</option>
                </select>
              </div>
            )}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => copy(outputText)}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  dir === 'csv2json'
                    ? download(jsonOut, 'converted.json', 'application/json')
                    : download(`\uFEFF${csvOut}`, 'converted.csv', 'text/csv')
                }
              >
                <Download className="size-3.5" aria-hidden="true" />
                {dir === 'csv2json' ? 'Download .json' : 'Download .csv'}
              </Button>
            </div>
          </div>
          <pre
            role="status"
            tabIndex={0}
            aria-label="Converted output, scrollable"
            className="max-h-80 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
          >{outputText}</pre>
        </div>
      )}
    </div>
  )
}
