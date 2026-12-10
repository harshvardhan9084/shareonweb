'use client'

// Markdown Table tool — two directions, auto-detected and labelled honestly.
//
// Markdown in: a real pipe-table reader (rows start and end with |, a ---
// separator row marks the header; \| escapes and <br> are honoured) that
// exports CSV / TSV / JSON / HTML.
//
// CSV or JSON in: generates an aligned markdown pipe table — pipes inside
// cells are escaped as \|, newlines become <br>, and the separator row
// carries :--- colons per column (option: none). The rendered table preview
// comes from the same parsed rows the exports are built from, so what you
// see is exactly what leaves. Everything is parsed in this tab.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'

// ------------------------------------------------------------------ limits ---

const MAX_INPUT = 2_000_000

type ExportFormat = 'csv' | 'tsv' | 'json' | 'html'
type Align = 'none' | 'left' | 'center' | 'right'
type Direction = 'md' | 'csv' | 'json' | 'unknown'

interface MdTableSettings {
  exportFormat: ExportFormat
  trimCells: boolean
  headerRow: boolean
  align: Align
  columnAligns: Align[]
}

const DEFAULTS: MdTableSettings = {
  exportFormat: 'csv',
  trimCells: true,
  headerRow: true,
  align: 'none',
  columnAligns: [],
}

const SAMPLE_MD = `| Item | Qty | Price |
| --- | ---: | ---: |
| Keyboard | 2 | 49.90 |
| USB-C cable | 5 | 9.50 |
| Monitor arm | 1 | 129.00 |`

// ------------------------------------------------------------ pipe parsing --

/** Split one pipe row into cells, honouring \| escapes (and \\), then drop
 *  the outer empty cells a leading/trailing pipe produces. */
function splitPipeRow(line: string): string[] {
  const cells: string[] = []
  let cur = ''
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '\\' && i + 1 < line.length) {
      const next = line[i + 1]
      if (next === '|' || next === '\\') {
        cur += next
        i++
        continue
      }
    }
    if (c === '|') {
      cells.push(cur)
      cur = ''
      continue
    }
    cur += c
  }
  cells.push(cur)
  if (cells.length > 1 && cells[0] === '') cells.shift()
  if (cells.length > 1 && cells[cells.length - 1] === '') cells.pop()
  return cells
}

function isSeparatorRow(cells: string[]): boolean {
  const trimmed = cells.map((c) => c.trim())
  return trimmed.length > 0 && trimmed.every((c) => /^:?-+:?$/.test(c))
}

function cleanCell(raw: string, trim: boolean): string {
  const s = trim ? raw.trim() : raw
  return s.replace(/<br\s*\/?>/gi, '\n')
}

function looksLikeMdTable(input: string): boolean {
  const lines = input.split(/\r\n|\r|\n/).map((l) => l.trim())
  const pipeRows = lines.filter((l) => l.startsWith('|') && l.endsWith('|'))
  if (pipeRows.length < 2) return false
  return pipeRows.some((l) => isSeparatorRow(splitPipeRow(l)))
}

interface MdTable {
  headers: string[]
  rows: string[][]
}

function parseMd(input: string, trim: boolean, headerRow: boolean): MdTable | { error: string } {
  const lines = input.split(/\r\n|\r|\n/).map((l) => l.trim())
  const pipeRows = lines.filter((l) => l.startsWith('|') && l.endsWith('|'))
  const sepIndex = pipeRows.findIndex((l) => isSeparatorRow(splitPipeRow(l)))
  if (sepIndex === -1) return { error: 'No --- separator row found between pipe rows.' }
  const parsed = pipeRows.map((l) => splitPipeRow(l).map((c) => cleanCell(c, trim)))
  const width = Math.max(...parsed.map((r) => r.length))
  const pad = (r: string[]) => Array.from({ length: width }, (_, i) => r[i] ?? '')
  const normalized = parsed.map(pad)
  const hasHeader = headerRow && sepIndex > 0
  const headers = hasHeader
    ? normalized[sepIndex - 1]
    : Array.from({ length: width }, (_, i) => `column_${i + 1}`)
  const data = normalized.filter((_, i) => i !== sepIndex && !(hasHeader && i === sepIndex - 1))
  return { headers, rows: data }
}

// ------------------------------------------------------------ csv parsing ---

/** Compact RFC 4180 reader (quoted fields, doubled quotes, embedded
 *  commas/newlines, CRLF) — the same doctrine csv-tool ships, kept local so
 *  the two tools stay independent. */
function parseCsvRows(raw: string): string[][] {
  const src = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  const rows: string[][] = []
  let field = ''
  let row: string[] = []
  let inQuotes = false
  const pushField = () => { row.push(field); field = '' }
  const pushRow = () => {
    pushField()
    if (row.length === 1 && row[0] === '') { row = []; return }
    rows.push(row)
    row = []
  }
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 2; continue }
        inQuotes = false
        i++
        continue
      }
      field += c
      i++
      continue
    }
    if (c === '"') { inQuotes = true; i++; continue }
    if (c === ',') { pushField(); i++; continue }
    if (c === '\r') {
      if (src[i + 1] === '\n') { pushRow(); i += 2; continue }
      pushRow(); i++; continue
    }
    if (c === '\n') { pushRow(); i++; continue }
    field += c
    i++
  }
  pushRow()
  return rows
}

function csvCell(v: string, delim: string): string {
  if (v.includes('"') || v.includes(delim) || v.includes('\n') || v.includes('\r')) {
    return `"${v.replaceAll('"', '""')}"`
  }
  return v
}

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function toMarkdownCell(s: string): string {
  return s.replaceAll('|', '\\|').replaceAll('\n', '<br>')
}

function padCell(s: string, width: number): string {
  return s + ' '.repeat(Math.max(width - s.length, 0))
}

/** Per-column alignment: a column's own override wins, otherwise the global
 *  choice. Pure so the markdown memo can list its real deps. */
function pickAlign(overrides: Align[], global: Align, i: number): Align {
  return overrides[i] ?? global
}

// ---------------------------------------------------------------- component --

const ALIGN_OPTIONS: Array<{ id: Align; label: string; marks: string }> = [
  { id: 'none', label: 'None', marks: '---' },
  { id: 'left', label: 'Left', marks: ':---' },
  { id: 'center', label: 'Center', marks: ':---:' },
  { id: 'right', label: 'Right', marks: '---:' },
]

function alignMarks(a: Align): string {
  return ALIGN_OPTIONS.find((o) => o.id === a)?.marks ?? '---'
}

export function MarkdownTableTool() {
  const [settings, set] = useToolSettings<MdTableSettings>('markdowntable', DEFAULTS)
  const { exportFormat, trimCells, headerRow, align, columnAligns } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  const detected = useMemo<Direction>(() => {
    if (over || input.trim() === '') return 'unknown'
    const t = input.trim()
    if (looksLikeMdTable(input)) return 'md'
    if (t.startsWith('[') || t.startsWith('{')) return 'json'
    if (t.includes(',')) return 'csv'
    return 'unknown'
  }, [input, over])

  const parsed = useMemo<MdTable | { error: string } | null>(() => {
    if (detected === 'unknown' || over) return null
    if (detected === 'md') return parseMd(input, trimCells, headerRow)
    if (detected === 'csv') {
      const rows = parseCsvRows(input)
      if (rows.length === 0) return { error: 'No rows found in the CSV.' }
      const width = Math.max(...rows.map((r) => r.length))
      const normalized = rows.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ''))
      const headers = headerRow
        ? normalized[0]
        : Array.from({ length: width }, (_, i) => `column_${i + 1}`)
      return { headers, rows: headerRow ? normalized.slice(1) : normalized }
    }
    // JSON direction
    try {
      const value: unknown = JSON.parse(input)
      let arr: unknown[]
      if (Array.isArray(value)) arr = value
      else if (value !== null && typeof value === 'object') arr = [value]
      else return { error: 'JSON must be an array of objects (or one object) to build a table — scalars have no columns.' }
      if (arr.some((v) => v === null || typeof v !== 'object' || Array.isArray(v))) {
        return { error: 'Every element must be an object — primitives and arrays cannot be table rows.' }
      }
      const keys: string[] = []
      for (const v of arr as Array<Record<string, unknown>>) {
        for (const k of Object.keys(v)) if (!keys.includes(k)) keys.push(k)
      }
      const rows = (arr as Array<Record<string, unknown>>).map((obj) =>
        keys.map((k) => {
          const v = obj[k]
          if (v === undefined || v === null) return ''
          if (typeof v === 'object') return JSON.stringify(v)
          return String(v)
        }),
      )
      return { headers: keys, rows }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Invalid JSON' }
    }
  }, [detected, input, trimCells, headerRow, over])

  const table = parsed && !('error' in parsed) ? parsed : null
  const parseError = parsed && 'error' in parsed ? parsed.error : ''

  const columnCount = table?.headers.length ?? 0

  const effectiveAlign = (i: number): Align => pickAlign(columnAligns, align, i)

  const mdOut = useMemo(() => {
    if (!table || detected === 'md') return ''
    const widths = table.headers.map((h, i) =>
      Math.max(h.length, ...table.rows.map((r) => (toMarkdownCell(r[i] ?? '')).length)),
    )
    const mdHeaders = table.headers.map((h, i) => padCell(toMarkdownCell(h), widths[i]))
    const sep = table.headers.map((_, i) => alignMarks(pickAlign(columnAligns, align, i)))
    const body = table.rows.map((r) =>
      r.map((c, i) => padCell(toMarkdownCell(c ?? ''), widths[i])).join(' | '),
    )
    const lines = [`| ${mdHeaders.join(' | ')} |`, `| ${sep.join(' | ')} |`, ...body.map((l) => `| ${l} |`)]
    return lines.join('\n')
  }, [table, detected, columnAligns, align])

  const exportText = useMemo(() => {
    if (!table || detected !== 'md') return ''
    if (exportFormat === 'csv' || exportFormat === 'tsv') {
      const delim = exportFormat === 'csv' ? ',' : '\t'
      const lines = table.rows.map((r) => r.map((c) => csvCell(c, delim)).join(delim))
      const head = table.headers.map((c) => csvCell(c, delim)).join(delim)
      return headerRow ? (lines.length ? `${head}\n${lines.join('\n')}` : head) : lines.join('\n')
    }
    if (exportFormat === 'json') {
      return headerRow
        ? JSON.stringify(table.rows.map((r) => Object.fromEntries(table.headers.map((h, i) => [h, r[i] ?? '']))), null, 2)
        : JSON.stringify(table.rows, null, 2)
    }
    // html
    const th = headerRow
      ? `  <thead>\n    <tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>\n  </thead>\n`
      : ''
    const bodyRows = table.rows.map((r) => `    <tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('\n')
    return `<table>\n${th}  <tbody>\n${bodyRows}\n  </tbody>\n</table>`
  }, [table, detected, exportFormat, headerRow])

  const outputText = detected === 'md' ? exportText : mdOut

  const outputExt = detected === 'md' ? exportFormat : 'md'

  const stats = useMemo(() => {
    if (!table) return null
    const dirLabel =
      detected === 'md' ? 'markdown table in → exports out'
      : detected === 'csv' ? 'CSV in → markdown out'
      : 'JSON in → markdown out'
    return { rows: table.rows.length, cols: table.headers.length, dirLabel }
  }, [table, detected])

  const copy = async () => {
    if (!outputText) return
    const ok = await copyWithFeedback(outputText)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const download = () => {
    if (!outputText) return
    const types: Record<string, string> = {
      csv: 'text/csv;charset=utf-8',
      tsv: 'text/tab-separated-values;charset=utf-8',
      json: 'application/json',
      html: 'text/html;charset=utf-8',
      md: 'text/markdown;charset=utf-8',
    }
    downloadBlob(
      new Blob([outputExt === 'csv' ? `\uFEFF${outputText}` : outputText], { type: types[outputExt] }),
      safeFilename(`converted-table.${outputExt}`, `converted-table.${outputExt}`),
    )
  }

  const setColumnAlign = (i: number, v: Align) => {
    const next = [...columnAligns]
    while (next.length <= i) next.push(align)
    next[i] = v
    set({ columnAligns: next })
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="Table options">
          {detected === 'md' && (
            <div className="flex items-center gap-2">
              <Label htmlFor="markdown-table-format" className="text-xs text-muted-foreground">Export as</Label>
              <select
                id="markdown-table-format"
                data-testid="markdown-table-format"
                value={exportFormat}
                onChange={(e) => set({ exportFormat: e.target.value as ExportFormat })}
                className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
              >
                <option value="csv">CSV</option>
                <option value="tsv">TSV</option>
                <option value="json">JSON</option>
                <option value="html">HTML table</option>
              </select>
            </div>
          )}
          {detected !== 'md' && (
            <div className="flex items-center gap-2">
              <Label htmlFor="markdown-table-align" className="text-xs text-muted-foreground">Column alignment</Label>
              <select
                id="markdown-table-align"
                data-testid="markdown-table-align"
                value={align}
                onChange={(e) => set({ align: e.target.value as Align, columnAligns: [] })}
                className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
              >
                {ALIGN_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            </div>
          )}
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={trimCells} onCheckedChange={(v) => set({ trimCells: v })} aria-label="Trim cells" data-testid="markdown-table-trim" />
            <span>Trim cells</span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={headerRow} onCheckedChange={(v) => set({ headerRow: v })} aria-label="First row is a header" data-testid="markdown-table-header" />
            <span>Header row</span>
          </label>
          {detected !== 'unknown' && input.trim() !== '' && (
            <p data-testid="markdown-table-direction" role="status" className="text-xs text-muted-foreground">
              Detected: {stats?.dirLabel}
            </p>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor="markdown-table-input">Paste a markdown table, CSV or JSON</Label>
            <PasteButton target="table input" onPaste={setInput} />
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="markdown-table-sample" onClick={() => setInput(SAMPLE_MD)}>
              Try a sample
            </Button>
          </div>
          <Textarea
            id="markdown-table-input"
            data-testid="markdown-table-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={8}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Markdown detection needs rows that start and end with a pipe plus a --- separator row.
          </p>
        </div>

        {over && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            This input is over the 2 MB cap ({input.length.toLocaleString('en-US')} chars) — parsing that much in one browser tab
            would stall the page. Trim it first.
          </p>
        )}
        {!over && parseError && (
          <p role="alert" data-testid="markdown-table-error" className="mt-2 text-sm text-destructive">{parseError}</p>
        )}
        {input.trim() !== '' && !over && detected === 'unknown' && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            Could not detect the input shape — paste a markdown pipe table, comma-separated rows, or a JSON array of objects.
          </p>
        )}

        <PrivacyStrip detail="Parsing and generation run in this tab — nothing is uploaded, there is no upload code on this page. Only your panel choices (export format, trim, header row, alignment) persist in this browser as sow-markdowntable-settings-v1; the tool never stores the data itself, everything runs in this tab." />
      </div>

      {table && stats && (
        <div className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">{detected === 'md' ? 'Export' : 'Markdown table'}</h2>
            <p data-testid="markdown-table-stats" role="status" aria-live="polite" className="text-xs tabular-nums text-muted-foreground">
              {stats.rows.toLocaleString('en-US')} data row{stats.rows === 1 ? '' : 's'} · {stats.cols} column{stats.cols === 1 ? '' : 's'} · {stats.dirLabel}
            </p>
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="markdown-table-copy" onClick={copy} disabled={!outputText}>
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="markdown-table-download" onClick={download} disabled={!outputText}>
                <Download className="size-3.5" aria-hidden="true" />
                Download .{outputExt}
              </Button>
            </div>
          </div>
          <pre
            data-testid="markdown-table-output"
            role="status"
            tabIndex={0}
            aria-label="Converted output, scrollable"
            className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
          >{outputText}</pre>
          {detected !== 'md' && columnCount > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-4 py-2.5">
              <span className="text-xs text-muted-foreground">Alignment per column (renderers read the colons):</span>
              {Array.from({ length: Math.min(columnCount, 12) }, (_, i) => (
                <span key={i} className="flex items-center gap-1 text-xs">
                  <span className="text-muted-foreground">col {i + 1}</span>
                  <select
                    aria-label={`Alignment for column ${i + 1}`}
                    data-testid={`markdown-table-align-col-${i}`}
                    value={effectiveAlign(i)}
                    onChange={(e) => setColumnAlign(i, e.target.value as Align)}
                    className="h-8 rounded-lg border bg-background px-1 text-base md:text-sm"
                  >
                    {ALIGN_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{o.label}</option>
                    ))}
                  </select>
                </span>
              ))}
              {columnCount > 12 && <span className="text-xs text-muted-foreground">columns 13+ follow the global choice</span>}
            </div>
          )}
          {table.rows.length > 0 && (
            <div tabIndex={0} aria-label="Rendered table preview, scrollable" className="max-h-96 overflow-auto border-t" data-testid="markdown-table-preview">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    <th className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                    {table.headers.map((h, i) => (
                      <th key={i} className="whitespace-nowrap border-b px-3 py-2 text-left text-xs font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.slice(0, 50).map((r, ri) => (
                    <tr key={ri} className="hover:bg-muted/40">
                      <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{ri + 1}</td>
                      {table.headers.map((_, ci) => (
                        <td key={ci} className="max-w-[280px] truncate border-b px-3 py-1.5 font-mono text-xs">
                          {r[ci] ?? <span className="text-muted-foreground">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {table.rows.length > 50 && (
                <p className="px-4 py-2 text-xs text-muted-foreground">First 50 of {table.rows.length.toLocaleString('en-US')} rows shown — the exports carry all of them.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
