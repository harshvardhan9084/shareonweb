'use client'

// CSV to JSON — built on a strict RFC 4180 parser (module-scope pure
// function below): quoted fields, doubled "" escapes, delimiters and
// newlines inside quotes, CRLF row breaks. Strictness is the point: where
// lenient parsers guess, this one refuses with the exact line and column.
// Options cover delimiter detection (shown, never silent), the header row,
// type inference, and JSON-array vs NDJSON output. A first-10-records
// preview sits beside the full output. Parsing happens in this tab —
// nothing uploads.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  PasteButton,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  formatBytes,
  safeFilename,
} from '@/components/instant/instant-kit'

const TOOL_ID = 'csv-to-json'

const MAX_INPUT = 2_000_000

type Delim = ',' | ';' | '\t' | '|'

// Persisted control choices only — the pasted CSV itself never lands in
// storage (the PrivacyStrip below names the exact key).
interface CsvToJsonSettings {
  delimChoice: Delim | 'auto'
  hasHeader: boolean
  inferTypes: boolean
  outputFormat: 'array' | 'ndjson'
}

const DEFAULTS: CsvToJsonSettings = {
  delimChoice: 'auto',
  hasHeader: true,
  inferTypes: true,
  outputFormat: 'array',
}

const DELIMS: Array<{ id: Delim; label: string }> = [
  { id: ',', label: 'Comma ,' },
  { id: ';', label: 'Semicolon ;' },
  { id: '\t', label: 'Tab' },
  { id: '|', label: 'Pipe |' },
]

const SNIFF_CANDIDATES: Delim[] = [',', ';', '\t', '|']

const SNIFF_LABEL: Record<Delim, string> = {
  ',': 'Comma',
  ';': 'Semicolon',
  '\t': 'Tab',
  '|': 'Pipe',
}

// The sample exercises the strict parser's headline features: a quoted field
// with an embedded newline, doubled "" quotes, an empty cell, and CRLF-free
// plain rows — what the JSON out the other side should honestly reflect.
const SAMPLE_CSV = `order_id,item,qty,note
1001,Field notebook,2,"cover color: green
(gift wrap requested)"
1002,Pocket pen,5,
1003,Desk lamp,1,"warranty: ""2 years"""`

const ENCODER = new TextEncoder()

/** Delimiter detection for Auto mode: count each candidate across the first
 *  ~5 non-empty lines, skipping everything inside double quotes (a "" pair
 *  is an escaped quote, not a quote toggle). The candidate with the highest
 *  total wins; ties resolve to comma, the RFC's own default. The result is
 *  always shown, never applied silently. */
function sniffDelim(src: string): Delim {
  const lines: string[] = []
  for (const raw of src.split(/\r\n|\r|\n/)) {
    if (raw.trim() !== '') lines.push(raw)
    if (lines.length === 5) break
  }
  let best: Delim = ','
  let bestCount = -1
  for (const d of SNIFF_CANDIDATES) {
    let count = 0
    for (const lineText of lines) {
      let inQuote = false
      for (let i = 0; i < lineText.length; i++) {
        const c = lineText[i]
        if (c === '"') {
          if (inQuote && lineText[i + 1] === '"') i++
          else inQuote = !inQuote
          continue
        }
        if (!inQuote && c === d) count++
      }
    }
    if (count > bestCount) {
      bestCount = count
      best = d
    }
  }
  return best
}

/**
 * Strict RFC 4180 CSV parser — the pure function this tool rides on.
 *
 * Covers the spec's grammar: quoted fields (which may contain the
 * delimiter, newlines and doubled "" escapes), CRLF and lone-CR row breaks,
 * and a custom delimiter for the tab/pipe dialects. A row whose only cell
 * is empty is a blank line, not a record — the same rows spreadsheets emit
 * for trailing newlines.
 *
 * Deliberately strict where lenient parsers guess, and honest about where:
 *  - an unclosed quote is an error naming the line and column it started on;
 *  - a quote inside an unquoted field is an error at its exact position;
 *  - text glued to the outside of a closing quote ("ab"x) is an error too.
 *
 * A leading UTF-8 BOM is stripped first: Excel-exported CSV starts with
 * U+FEFF, and left in place it would glue itself onto the first header.
 */
function parseCsv(raw: string, delim: string): string[][] {
  const src = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  const rows: string[][] = []
  let field = ''
  let row: string[] = []
  let inQuotes = false
  let afterQuote = false
  let line = 1
  let col = 1
  let fieldStartLine = 1
  let fieldStartCol = 1
  const pushField = (): void => {
    row.push(field)
    field = ''
  }
  const pushRow = (): void => {
    pushField()
    if (row.length === 1 && row[0] === '') {
      row = []
      return
    }
    rows.push(row)
    row = []
  }
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"' // "" is an escaped literal quote, not a toggle
          i++
          col++
          continue
        }
        inQuotes = false
        afterQuote = true
        i++
        col++
        continue
      }
      if (c === '\n') {
        line++
        col = 1
      } else {
        col++
      }
      field += c
      continue
    }
    if (afterQuote) {
      if (c === delim) {
        pushField()
        col++
        afterQuote = false
        continue
      }
      if (c === '\n') {
        pushRow()
        line++
        col = 1
        afterQuote = false
        continue
      }
      if (c === '\r') {
        if (src[i + 1] === '\n') i++
        pushRow()
        line++
        col = 1
        afterQuote = false
        continue
      }
      throw new Error(
        `Line ${line}, column ${col}: text follows the closing quote — after "…" only the delimiter or a row break may appear.`,
      )
    }
    if (c === '"') {
      if (field !== '') {
        throw new Error(
          `Line ${line}, column ${col}: a quote appears inside an unquoted field — RFC 4180 wants a quoted field ("…") with "" for embedded quotes.`,
        )
      }
      inQuotes = true
      fieldStartLine = line
      fieldStartCol = col
      i++
      col++
      continue
    }
    if (c === delim) {
      pushField()
      col++
      continue
    }
    if (c === '\r') {
      if (src[i + 1] === '\n') i++
      pushRow()
      line++
      col = 1
      continue
    }
    if (c === '\n') {
      pushRow()
      line++
      col = 1
      continue
    }
    field += c
    col++
  }
  if (inQuotes) {
    throw new Error(
      `Unclosed quote: the field starting at line ${fieldStartLine}, column ${fieldStartCol} never ends — every " needs a closing partner (" doubles as a literal quote).`,
    )
  }
  pushRow()
  return rows
}

/** Type inference for the cells: numbers stay numbers, true/false become
 *  booleans, empty cells become null. Off, every cell keeps its string.
 *  Digit strings longer than 15 characters (big IDs, order numbers) would
 *  silently round through Number(), so they stay strings unless the value
 *  round-trips exactly. */
function inferCell(v: string): unknown {
  const t = v.trim()
  if (t === '') return null
  const low = t.toLowerCase()
  if (low === 'true') return true
  if (low === 'false') return false
  if (/^[+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(t)) {
    const n = Number(t)
    if (Number.isFinite(n)) {
      const digits = t.replace(/^[+-]/, '').replace(/[eE][+-]?\d+$/, '').replace('.', '')
      if (digits.length <= 15 || String(n) === t) return n
    }
  }
  return v
}

type CsvToJsonResult =
  | { state: 'empty' }
  | { state: 'error'; message: string }
  | { state: 'ok'; records: Array<Record<string, unknown>>; rowsIn: number; output: string }

export function CsvToJsonTool() {
  const [settings, set] = useToolSettings<CsvToJsonSettings>('csvtojson', DEFAULTS)
  const { delimChoice, hasHeader, inferTypes, outputFormat } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  // Auto mode: sniff the delimiter from the pasted text; a manual choice
  // always overrides. Recomputed as the text changes, and shown honestly.
  const sniffed = useMemo(() => sniffDelim(input), [input])
  const delimUsed: Delim = delimChoice === 'auto' ? sniffed : delimChoice

  const result = useMemo<CsvToJsonResult>(() => {
    if (input.trim() === '') return { state: 'empty' }
    let rows: string[][]
    try {
      rows = parseCsv(input, delimUsed)
    } catch (e) {
      return { state: 'error', message: e instanceof Error ? e.message : String(e) }
    }
    if (rows.length === 0) return { state: 'error', message: 'No rows found in the pasted text.' }
    const width = rows.reduce((m, r) => Math.max(m, r.length), 0)
    const headers: string[] = []
    for (let i = 0; i < width; i++) {
      if (!hasHeader) {
        headers.push(`r${i + 1}`)
        continue
      }
      const name = (rows[0][i] ?? '').trim()
      const base = name === '' ? `column_${i + 1}` : name
      // Duplicate header names would overwrite each other in the record
      // objects — suffix them so every column survives.
      let candidate = base
      let n = 2
      while (headers.includes(candidate)) candidate = `${base}_${n++}`
      headers.push(candidate)
    }
    const body = hasHeader ? rows.slice(1) : rows
    const records = body.map((r) => {
      const obj: Record<string, unknown> = {}
      headers.forEach((h, i) => {
        const cell = r[i] ?? ''
        obj[h] = inferTypes ? inferCell(cell) : cell
      })
      return obj
    })
    const output =
      outputFormat === 'ndjson'
        ? records.map((r) => JSON.stringify(r)).join('\n')
        : JSON.stringify(records, null, 2)
    return { state: 'ok', records, rowsIn: rows.length, output }
  }, [input, delimUsed, hasHeader, inferTypes, outputFormat])

  const outputText = result.state === 'ok' ? result.output : ''
  const bytesOut = useMemo(() => (outputText ? ENCODER.encode(outputText).length : 0), [outputText])

  const copy = async () => {
    const ok = await copyWithFeedback(outputText)
    if (ok) {
      setCopied(true)
      toast.success('Copied to the clipboard')
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const download = () => {
    if (!outputText) return
    downloadBlob(new Blob([outputText], { type: 'application/json' }), safeFilename('csv-as-json.json', 'csv-as-json.json'))
  }

  const recordsOut = result.state === 'ok' ? result.records.length : 0
  // The preview re-stringifies only the first ten records, pretty-printed.
  const previewJson =
    result.state === 'ok' ? JSON.stringify(result.records.slice(0, 10), null, 2) : ''

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="CSV to JSON options">
          <div>
            <div className="flex items-center gap-2">
              <Label htmlFor={`${TOOL_ID}-delim`} className="text-xs text-muted-foreground">Delimiter</Label>
              <select
                id={`${TOOL_ID}-delim`}
                data-testid={`${TOOL_ID}-delim`}
                value={delimChoice}
                onChange={(e) => set({ delimChoice: e.target.value as CsvToJsonSettings['delimChoice'] })}
                className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
              >
                <option value="auto">Auto-detect</option>
                {DELIMS.map((d) => (
                  <option key={d.id} value={d.id}>{d.label}</option>
                ))}
              </select>
            </div>
            {delimChoice === 'auto' && input.trim() !== '' && (
              <p data-testid={`${TOOL_ID}-detected`} role="status" className="mt-1 text-xs text-muted-foreground">
                Detected: {SNIFF_LABEL[sniffed]}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor={`${TOOL_ID}-format`} className="text-xs text-muted-foreground">Output</Label>
            <select
              id={`${TOOL_ID}-format`}
              data-testid={`${TOOL_ID}-format`}
              value={outputFormat}
              onChange={(e) => set({ outputFormat: e.target.value as 'array' | 'ndjson' })}
              className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
            >
              <option value="array">JSON array</option>
              <option value="ndjson">NDJSON (one object per line)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={hasHeader}
              onCheckedChange={(v) => set({ hasHeader: v })}
              aria-label="First row is headers"
              data-testid={`${TOOL_ID}-header`}
            />
            <span>First row = headers</span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={inferTypes}
              onCheckedChange={(v) => set({ inferTypes: v })}
              aria-label="Infer types"
              data-testid={`${TOOL_ID}-infer`}
            />
            <span>Infer types</span>
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px] ml-auto"
            data-testid={`${TOOL_ID}-sample`}
            onClick={() => setInput(SAMPLE_CSV)}
          >
            Try a sample
          </Button>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor={`${TOOL_ID}-input`}>Paste your CSV</Label>
            <PasteButton target="CSV input" onPaste={setInput} />
          </div>
          <Textarea
            id={`${TOOL_ID}-input`}
            data-testid={`${TOOL_ID}-input`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste the CSV…"
            rows={9}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{input.length.toLocaleString('en-US')} chars</p>
        </div>

        {over && (
          <p role="alert" data-testid={`${TOOL_ID}-over`} className="mt-2 text-sm text-destructive">
            This input is {input.length.toLocaleString('en-US')} chars — over the 2 MB cap. Paste less than 2 MB — this tab
            parses, it does not stream.
          </p>
        )}
        {!over && result.state === 'error' && result.message !== '' && (
          <p role="alert" data-testid={`${TOOL_ID}-error`} className="mt-2 whitespace-pre-wrap text-sm text-destructive">
            {result.message}
          </p>
        )}

        <PrivacyStrip detail="The strict RFC 4180 parser runs in this tab — nothing is uploaded, there is no upload code on this page. Only your panel choices (delimiter, header, types, output format) persist in this browser as sow-csvtojson-settings-v1; the pasted CSV itself is never stored." />
      </div>

      {result.state === 'empty' && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste CSV above — the JSON appears live as you type, computed in this tab. The sample button fills an example with
          quoted fields, an embedded newline and doubled quotes.
        </p>
      )}

      {result.state === 'ok' && (
        <>
          <p
            data-testid={`${TOOL_ID}-stats`}
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"
          >
            <span className="tabular-nums">
              delimiter {SNIFF_LABEL[delimUsed]}
              {delimChoice === 'auto' ? ' (detected)' : ''}
            </span>
            <span className="tabular-nums">{result.rowsIn.toLocaleString('en-US')} rows parsed</span>
            <span className="tabular-nums">{recordsOut.toLocaleString('en-US')} records out</span>
            <span className="tabular-nums">{formatBytes(bytesOut)} out</span>
            <span className="tabular-nums">0 parse errors</span>
          </p>

          <div className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">First 10 records</h2>
              <span className="text-xs text-muted-foreground">
                {recordsOut > 10 ? `${(recordsOut - 10).toLocaleString('en-US')} more in the full output` : 'all records shown'}
              </span>
              <div className="ml-auto flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  data-testid={`${TOOL_ID}-copy`}
                  onClick={copy}
                >
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  data-testid={`${TOOL_ID}-download`}
                  onClick={download}
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  Download .json
                </Button>
              </div>
            </div>
            <pre
              data-testid={`${TOOL_ID}-preview`}
              role="status"
              tabIndex={0}
              aria-label="First ten records, pretty-printed, scrollable"
              className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
            >{previewJson}</pre>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <Label htmlFor={`${TOOL_ID}-output`}>
              Full output ({outputFormat === 'ndjson' ? 'NDJSON, one object per line' : 'JSON array'})
            </Label>
            <Textarea
              id={`${TOOL_ID}-output`}
              data-testid={`${TOOL_ID}-output`}
              readOnly
              value={outputText}
              rows={9}
              className="mt-1.5 font-mono text-xs"
              spellCheck={false}
            />
          </div>
        </>
      )}
    </div>
  )
}
