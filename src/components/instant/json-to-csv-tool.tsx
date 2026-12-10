'use client'

// JSON to CSV — a JSON array of flat objects becomes RFC 4180 CSV: fields
// are quoted only when they contain the delimiter, a quote or a newline, and
// embedded quotes double. Nested objects flatten to dot paths, arrays join
// with " | ", and the column order is the first-seen key order across all
// rows — the order a human scanning the JSON would expect. A real <table>
// preview shows the first ten rows from the same cells the CSV text uses.
// Everything parses and serializes in this tab; nothing uploads.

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
import { cn } from '@/lib/utils'

const TOOL_ID = 'json-to-csv'

const MAX_INPUT = 2_000_000

type Delim = ',' | ';' | '\t' | '|'

// Persisted control choices only — the pasted JSON itself never lands in
// storage (the PrivacyStrip below names the exact key).
interface JsonToCsvSettings {
  delim: Delim
  flatten: boolean
  hasHeader: boolean
  quoteAll: boolean
}

const DEFAULTS: JsonToCsvSettings = {
  delim: ',',
  flatten: true,
  hasHeader: true,
  quoteAll: false,
}

const DELIMS: Array<{ id: Delim; label: string }> = [
  { id: ',', label: 'Comma ,' },
  { id: ';', label: 'Semicolon ;' },
  { id: '\t', label: 'Tab' },
  { id: '|', label: 'Pipe |' },
]

// The sample is built to exercise the quoting rules: a comma inside a value,
// an empty array, a nested object to flatten, and a two-space indent that
// mirrors what people actually paste from an editor.
const SAMPLE_JSON = `[
  {
    "sku": "AP-1001",
    "name": "Field notebook",
    "price": 6.5,
    "tags": ["paper", "green"],
    "meta": { "color": "green", "size": "A5" }
  },
  {
    "sku": "AP-1002",
    "name": "Pocket pen, black",
    "price": 2.2,
    "tags": ["writing"],
    "meta": { "color": "black", "size": "one size" }
  },
  {
    "sku": "AP-2001",
    "name": "Desk lamp",
    "price": 24.9,
    "tags": [],
    "meta": { "color": "white", "warranty": "2 years" }
  }
]`

const ENCODER = new TextEncoder()

/** Excel-style exports prepend a UTF-8 BOM; JSON.parse chokes on it, so it
 *  goes before anything else does. */
function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s
}

/** The text a cell carries: strings as-is, primitives stringified, nulls
 *  and missing keys as empty cells, objects and arrays as JSON text (only
 *  reached when flattening is off, or nested inside an array). */
function stringifyCell(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  return JSON.stringify(v)
}

/** One row's cells as [path, text] pairs. With flatten on, nested objects
 *  become dot paths (meta.color) and arrays join with " | " — array elements
 *  that are still objects are JSON-stringified first. With flatten off,
 *  objects and arrays stay in their cells as JSON text. */
function rowCells(obj: Record<string, unknown>, flatten: boolean): Array<[string, string]> {
  const cells: Array<[string, string]> = []
  const walk = (value: unknown, path: string): void => {
    if (Array.isArray(value)) {
      if (!flatten) {
        cells.push([path, JSON.stringify(value)])
        return
      }
      cells.push([path, value.map((el) => stringifyCell(el)).join(' | ')])
      return
    }
    if (value !== null && typeof value === 'object') {
      const entries = Object.entries(value as Record<string, unknown>)
      if (!flatten || entries.length === 0) {
        cells.push([path, JSON.stringify(value)])
        return
      }
      for (const [k, v] of entries) walk(v, path === '' ? k : `${path}.${k}`)
      return
    }
    cells.push([path, stringifyCell(value)])
  }
  walk(obj, '')
  return cells
}

/** RFC 4180 quoting: quote a field when it contains the delimiter, a quote
 *  or a newline; a quote inside doubles itself. quoteAll quotes everything. */
function csvEscape(v: string, delim: Delim, quoteAll: boolean): string {
  if (quoteAll || v.includes(delim) || v.includes('"') || v.includes('\n') || v.includes('\r')) {
    return `"${v.replaceAll('"', '""')}"`
  }
  return v
}

type JsonToCsvResult =
  | { state: 'empty' }
  | { state: 'error'; message: string }
  | { state: 'ok'; columns: string[]; rows: string[][]; output: string; singleObject: boolean }

export function JsonToCsvTool() {
  const [settings, set] = useToolSettings<JsonToCsvSettings>('jsontocsv', DEFAULTS)
  const { delim, flatten, hasHeader, quoteAll } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  const result = useMemo<JsonToCsvResult>(() => {
    if (input.trim() === '') return { state: 'empty' }
    let parsed: unknown
    try {
      parsed = JSON.parse(stripBom(input))
    } catch (e) {
      return { state: 'error', message: `Invalid JSON — ${e instanceof Error ? e.message : String(e)}` }
    }
    const singleObject = !Array.isArray(parsed) && parsed !== null && typeof parsed === 'object'
    const arr: unknown[] = Array.isArray(parsed) ? parsed : singleObject ? [parsed] : []
    if (arr.length === 0 && !singleObject) {
      return { state: 'error', message: 'JSON must be an array of objects (or one object) to become a CSV table.' }
    }
    // Rows that are not objects are refused with their indexes listed — the
    // tool will not quietly stringify a number or array into a row.
    const bad: number[] = []
    arr.forEach((v, i) => {
      if (v === null || typeof v !== 'object' || Array.isArray(v)) bad.push(i + 1)
    })
    if (bad.length > 0) {
      const shown = bad.slice(0, 8).map(String).join(', ')
      const more = bad.length > 8 ? ` — and ${(bad.length - 8).toLocaleString('en-US')} more` : ''
      const label = bad.length === 1 ? `Row ${bad[0]}` : `Rows ${shown}${more}`
      return {
        state: 'error',
        message: `${label} ${bad.length === 1 ? 'is' : 'are'} not an object — every element of the array must be an object to become a CSV row.`,
      }
    }
    const records = arr as Array<Record<string, unknown>>
    const cellMaps = records.map((r) => rowCells(r, flatten))
    // Column order: first-seen key order across all rows, in row order.
    const columns: string[] = []
    for (const cells of cellMaps) {
      for (const [k] of cells) {
        if (!columns.includes(k)) columns.push(k)
      }
    }
    const rows = cellMaps.map((cells) => {
      const map = new Map(cells)
      return columns.map((c) => map.get(c) ?? '')
    })
    const esc = (v: string) => csvEscape(v, delim, quoteAll)
    const lines: string[] = []
    if (hasHeader) lines.push(columns.map(esc).join(delim))
    for (const row of rows) lines.push(row.map(esc).join(delim))
    return { state: 'ok', columns, rows, output: lines.join('\n'), singleObject }
  }, [input, delim, flatten, hasHeader, quoteAll])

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
    // Excel reads a leading BOM as "this is UTF-8" — without it, non-ASCII
    // values open mojibake'd. Same guard the CSV direction of csv-tool uses.
    downloadBlob(new Blob([`\uFEFF${outputText}`], { type: 'text/csv' }), safeFilename('json-as-table.csv', 'json-as-table.csv'))
  }

  // The preview shows raw cell text — the quoting lives in the CSV text.
  const previewRows = result.state === 'ok' ? result.rows.slice(0, 10) : []

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="JSON to CSV options">
          <div className="flex items-center gap-2">
            <Label htmlFor={`${TOOL_ID}-delim`} className="text-xs text-muted-foreground">Delimiter</Label>
            <select
              id={`${TOOL_ID}-delim`}
              data-testid={`${TOOL_ID}-delim`}
              value={delim}
              onChange={(e) => set({ delim: e.target.value as Delim })}
              className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
            >
              {DELIMS.map((d) => (
                <option key={d.id} value={d.id}>{d.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={flatten}
              onCheckedChange={(v) => set({ flatten: v })}
              aria-label="Flatten nested objects to dot paths"
              data-testid={`${TOOL_ID}-flatten`}
            />
            <span>Flatten nested objects (arrays join with &quot; | &quot;)</span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={hasHeader}
              onCheckedChange={(v) => set({ hasHeader: v })}
              aria-label="Include header row"
              data-testid={`${TOOL_ID}-header`}
            />
            <span>Header row</span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={quoteAll}
              onCheckedChange={(v) => set({ quoteAll: v })}
              aria-label="Quote all fields"
              data-testid={`${TOOL_ID}-quote-all`}
            />
            <span>Quote all fields</span>
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px] ml-auto"
            data-testid={`${TOOL_ID}-sample`}
            onClick={() => setInput(SAMPLE_JSON)}
          >
            Try a sample
          </Button>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor={`${TOOL_ID}-input`}>Paste your JSON (an array of objects)</Label>
            <PasteButton target="JSON input" onPaste={setInput} />
          </div>
          <Textarea
            id={`${TOOL_ID}-input`}
            data-testid={`${TOOL_ID}-input`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste the JSON array…"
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

        <PrivacyStrip detail="Parsing and CSV serialization run entirely in this tab — nothing is uploaded. Only your panel choices (delimiter, flattening, header and quote toggles) persist in this browser as sow-jsontocsv-settings-v1; the pasted JSON itself is never stored." />
      </div>

      {result.state === 'empty' && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste a JSON array of objects above — the CSV appears live as you type, computed in this tab. A single object
          counts as a one-row table. The sample button fills an example.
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
              {result.rows.length.toLocaleString('en-US')} records in
            </span>
            <span className="tabular-nums">{result.columns.length.toLocaleString('en-US')} columns</span>
            <span className="tabular-nums">{formatBytes(bytesOut)} out</span>
            <span className="tabular-nums">0 errors</span>
          </p>

          {result.singleObject && (
            <p data-testid={`${TOOL_ID}-single`} className="text-sm text-muted-foreground">
              One object pasted — treated as a single row.
            </p>
          )}

          <div className="rounded-xl border bg-card">
            <div className="flex items-center gap-3 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">First 10 rows</h2>
              <span className="text-xs text-muted-foreground">
                {result.rows.length > 10 ? `${(result.rows.length - 10).toLocaleString('en-US')} more below in the CSV text` : 'all rows shown'}
              </span>
            </div>
            <div data-testid={`${TOOL_ID}-preview`} tabIndex={0} aria-label="First ten rows preview, scrollable" className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    <th className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                    {result.columns.map((c, i) => (
                      <th key={c} className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">
                        {hasHeader ? c : `Col ${i + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, ri) => (
                    <tr key={ri} className="hover:bg-muted/40">
                      <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{ri + 1}</td>
                      {row.map((cell, ci) => (
                        <td key={ci} className="max-w-[280px] truncate border-b px-3 py-1.5 font-mono text-xs">
                          {cell === '' ? <span className="text-muted-foreground">—</span> : cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">CSV output</h2>
              <p className="text-xs text-muted-foreground">RFC 4180 quoting — fields are quoted only when they need it</p>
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
                  Download .csv
                </Button>
              </div>
            </div>
            <pre
              data-testid={`${TOOL_ID}-output`}
              role="status"
              tabIndex={0}
              aria-label="CSV output, scrollable"
              className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
            >{result.output}</pre>
          </div>
        </>
      )}
    </div>
  )
}
