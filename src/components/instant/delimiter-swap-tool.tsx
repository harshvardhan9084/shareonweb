'use client'

// Delimiter Swap — delimited text in, the same rows out with a different
// delimiter: comma, semicolon, tab, pipe or space. The source delimiter is
// detected from the text and shown with the row and column counts (never
// applied silently), and every field is re-quoted per RFC 4180 exactly when
// it needs it: containing the target delimiter, a quote, or a newline. The
// small RFC 4180 parser lives in this file on purpose — same approach as the
// CSV tools, no cross-file coupling. Everything runs in this tab.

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

const TOOL_ID = 'delimiter-swap'

const MAX_INPUT = 2_000_000

type Target = ',' | ';' | '\t' | '|' | ' '

// Persisted control choices only — the pasted text itself never lands in
// storage (the PrivacyStrip below names the exact key).
interface DelimiterSwapSettings {
  target: Target
  hasHeader: boolean
}

const DEFAULTS: DelimiterSwapSettings = {
  target: '\t',
  hasHeader: true,
}

const TARGETS: Array<{ id: Target; label: string }> = [
  { id: ',', label: 'Comma ,' },
  { id: ';', label: 'Semicolon ;' },
  { id: '\t', label: 'Tab' },
  { id: '|', label: 'Pipe |' },
  { id: ' ', label: 'Space' },
]

const SNIFF_CANDIDATES = [',', ';', '\t', '|'] as const
type SourceDelim = (typeof SNIFF_CANDIDATES)[number]

const SNIFF_LABEL: Record<SourceDelim, string> = {
  ',': 'Comma',
  ';': 'Semicolon',
  '\t': 'Tab',
  '|': 'Pipe',
}

// The sample is comma-delimited on purpose: swapping it to tab or pipe shows
// the re-quoting rules working — a value with an embedded comma, a quoted
// field spanning two lines, and a value containing a pipe.
const SAMPLE_DELIM = `name,role,tags
"Asha, senior",lead,"on-call,
rotations"
Ben,reviewer,"covers tags | pipes"
Chen,reviewer,`

/** Source delimiter detection: count each candidate across the first ~5
 *  non-empty lines, skipping everything inside double quotes (a "" pair is
 *  an escaped quote, not a quote toggle). Highest total wins; ties resolve
 *  to comma. The result is stated in the detection line, not guessed silently. */
function sniffDelim(src: string): SourceDelim {
  const lines: string[] = []
  for (const raw of src.split(/\r\n|\r|\n/)) {
    if (raw.trim() !== '') lines.push(raw)
    if (lines.length === 5) break
  }
  let best: SourceDelim = ','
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
 * Strict RFC 4180 parser for the incoming text — kept local to this file on
 * purpose (no cross-file imports between the small CSV tools). Same contract
 * as the CSV tools' parsers: quoted fields, doubled "" escapes, the
 * delimiter and newlines inside quotes, CRLF and lone-CR row breaks, blank
 * lines skipped. Malformed quoting is a thrown Error naming the line and
 * column, never a silent guess. A leading UTF-8 BOM (Excel exports) is
 * stripped first so it cannot glue itself onto the first cell.
 */
function parseRows(raw: string, delim: string): string[][] {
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
          field += '"'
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

/** Re-quote a field for the target delimiter per RFC 4180: quote it when it
 *  contains the target, a quote, or a newline, and double embedded quotes.
 *  Fields that need no quoting pass through untouched. */
function requote(v: string, delim: string): string {
  if (v.includes(delim) || v.includes('"') || v.includes('\n') || v.includes('\r')) {
    return `"${v.replaceAll('"', '""')}"`
  }
  return v
}

const ENCODER = new TextEncoder()

/** Download extension follows the target: tab → .tsv, space → .txt, the
 *  rest are .csv-family and get .csv. */
function extFor(delim: Target): '.csv' | '.tsv' | '.txt' {
  if (delim === '\t') return '.tsv'
  if (delim === ' ') return '.txt'
  return '.csv'
}

type SwapResult =
  | { state: 'empty' }
  | { state: 'error'; message: string }
  | { state: 'ok'; rows: string[][]; cols: number; output: string; requoted: number }

export function DelimiterSwapTool() {
  const [settings, set] = useToolSettings<DelimiterSwapSettings>('delimiterswap', DEFAULTS)
  const { target, hasHeader } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  const detected = useMemo(() => sniffDelim(input), [input])

  const result = useMemo<SwapResult>(() => {
    if (input.trim() === '') return { state: 'empty' }
    let rows: string[][]
    try {
      rows = parseRows(input, detected)
    } catch (e) {
      return { state: 'error', message: e instanceof Error ? e.message : String(e) }
    }
    if (rows.length === 0) return { state: 'error', message: 'No rows found in the pasted text.' }
    const cols = rows.reduce((m, r) => Math.max(m, r.length), 0)
    const output = rows.map((r) => r.map((cell) => requote(cell, target)).join(target)).join('\n')
    const requoted = rows.reduce(
      (n, r) => n + r.filter((cell) => cell.includes(target) || cell.includes('"') || cell.includes('\n') || cell.includes('\r')).length,
      0,
    )
    return { state: 'ok', rows, cols, output, requoted }
  }, [input, detected, target])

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
    const ext = extFor(target)
    downloadBlob(
      new Blob([outputText], { type: ext === '.tsv' ? 'text/tab-separated-values' : ext === '.txt' ? 'text/plain' : 'text/csv' }),
      safeFilename(`swapped${ext}`, `swapped${ext}`),
    )
  }

  const dataRows = result.state === 'ok' ? (hasHeader ? result.rows.length - 1 : result.rows.length) : 0
  // The preview table: with the header toggle on, the first parsed row is
  // the column strip; without it, columns are numbered and every row is data.
  const headerRow = result.state === 'ok' && hasHeader ? result.rows[0] : null
  const bodyRows = result.state === 'ok'
    ? (hasHeader ? result.rows.slice(1) : result.rows).slice(0, 10)
    : []
  const width = result.state === 'ok' ? result.cols : 0

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="Delimiter swap options">
          <div className="flex items-center gap-2">
            <Label htmlFor={`${TOOL_ID}-target`} className="text-xs text-muted-foreground">Target delimiter</Label>
            <select
              id={`${TOOL_ID}-target`}
              data-testid={`${TOOL_ID}-target`}
              value={target}
              onChange={(e) => set({ target: e.target.value as Target })}
              className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
            >
              {TARGETS.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Switch
              checked={hasHeader}
              onCheckedChange={(v) => set({ hasHeader: v })}
              aria-label="First row is a header"
              data-testid={`${TOOL_ID}-header`}
            />
            <span>First row = header</span>
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px] ml-auto"
            data-testid={`${TOOL_ID}-sample`}
            onClick={() => setInput(SAMPLE_DELIM)}
          >
            Try a sample
          </Button>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor={`${TOOL_ID}-input`}>Paste your delimited text</Label>
            <PasteButton target="delimited text input" onPaste={setInput} />
          </div>
          <Textarea
            id={`${TOOL_ID}-input`}
            data-testid={`${TOOL_ID}-input`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste comma, semicolon, tab or pipe separated text…"
            rows={9}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{input.length.toLocaleString('en-US')} chars</p>
        </div>

        {result.state === 'ok' && (
          <p data-testid={`${TOOL_ID}-detect`} role="status" aria-live="polite" className="mt-2 text-sm text-muted-foreground">
            Detected {SNIFF_LABEL[detected]} with {result.rows.length.toLocaleString('en-US')} rows and{' '}
            {result.cols.toLocaleString('en-US')} columns
          </p>
        )}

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

        <PrivacyStrip detail="Detection, parsing and re-quoting run entirely in this tab — nothing is uploaded. Only your panel choices (target delimiter, header toggle) persist in this browser as sow-delimiterswap-settings-v1; the pasted text itself is never stored." />
      </div>

      {result.state === 'empty' && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste delimited text above — the detection line and the swapped output appear live as you type, computed in this
          tab. The sample button fills an example with quoted fields.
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
              {result.rows.length.toLocaleString('en-US')} rows
              {hasHeader ? ` (${dataRows.toLocaleString('en-US')} data + 1 header)` : ''}
            </span>
            <span className="tabular-nums">{result.cols.toLocaleString('en-US')} columns</span>
            <span className="tabular-nums">
              {result.requoted.toLocaleString('en-US')} fields re-quoted for {target === '\t' ? 'tab' : target === ' ' ? 'space' : target}
            </span>
            <span className="tabular-nums">{formatBytes(bytesOut)} out</span>
          </p>

          <div className="rounded-xl border bg-card">
            <div className="flex items-center gap-3 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">First 10 rows</h2>
              <span className="text-xs text-muted-foreground">
                {result.rows.length > (hasHeader ? 11 : 10)
                  ? `${(result.rows.length - (hasHeader ? 11 : 10)).toLocaleString('en-US')} more in the output text`
                  : 'all rows shown'}
              </span>
            </div>
            <div data-testid={`${TOOL_ID}-preview`} tabIndex={0} aria-label="Delimiter-swapped preview, scrollable" className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    <th className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                    {headerRow !== null
                      ? Array.from({ length: width }, (_, i) => (
                          <th key={i} className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">
                            {headerRow[i] ?? ''}
                          </th>
                        ))
                      : Array.from({ length: width }, (_, i) => (
                          <th key={i} className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">
                            Col {i + 1}
                          </th>
                        ))}
                  </tr>
                </thead>
                <tbody>
                  {bodyRows.map((r, ri) => (
                    <tr key={ri} className="hover:bg-muted/40">
                      <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{ri + 1}</td>
                      {Array.from({ length: width }, (_, ci) => (
                        <td key={ci} className="max-w-[280px] truncate border-b px-3 py-1.5 font-mono text-xs">
                          {r[ci] === undefined || r[ci] === '' ? (
                            <span className="text-muted-foreground">—</span>
                          ) : (
                            r[ci]
                          )}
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
              <h2 className="text-sm font-semibold">Output</h2>
              <p className="text-xs text-muted-foreground">
                Fields re-quoted only when they contain the target delimiter, a quote or a newline (RFC 4180)
              </p>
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
                  Download {extFor(target)}
                </Button>
              </div>
            </div>
            <pre
              data-testid={`${TOOL_ID}-output`}
              role="status"
              tabIndex={0}
              aria-label="Swapped output, scrollable"
              className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
            >{result.output}</pre>
          </div>
        </>
      )}
    </div>
  )
}
