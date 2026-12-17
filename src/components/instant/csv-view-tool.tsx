'use client'

// CSV Table Viewer — opens a CSV/TSV file as a real table, entirely in this
// tab. The parser is a small RFC 4180 state machine (quoted fields, doubled
// quotes, embedded commas and multi-line cells), the delimiter is detected
// from the text itself (comma, semicolon, tab, pipe — highest count outside
// quotes wins, ties go to comma), and everything after that (sort, search,
// pagination) operates on rows already in memory. No upload, no storage.
//
// Hydration doctrine: the server render shows the empty drop zone; any file
// reading happens in event handlers after mount, so the first client render
// matches the server byte for byte.

import { useCallback, useMemo, useRef, useState, type DragEvent } from 'react'
import { ChevronLeft, ChevronRight, FileSpreadsheet, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

const MAX_BYTES = 60 * 1024 * 1024 // 60 MB read cap — stated, not discovered
const PAGE_SIZE = 100
const MAX_LOGIC_ERRORS_SHOWN = 3

type Delimiter = ',' | ';' | '\t' | '|'

const DELIMITER_LABEL: Record<Delimiter, string> = {
  ',': 'comma',
  ';': 'semicolon',
  '\t': 'tab',
  '|': 'pipe',
}

interface ParsedTable {
  header: string[] | null
  rows: string[][]
  delimiter: Delimiter
}

interface ParseIssue {
  line: number
  message: string
}

/** RFC 4180 state machine. Returns records plus the first few structural
 *  quirks (unclosed quote at EOF), each with its line number. A quoted cell
 *  may contain commas, doubled quotes ("") and newlines — the record boundary
 *  inside quotes is data, not a row break. */
function parseCsv(text: string, delimiter: Delimiter): { records: string[][]; issues: ParseIssue[] } {
  const records: string[][] = []
  const issues: ParseIssue[] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false
  let line = 1
  let i = 0
  const pushField = () => {
    record.push(field)
    field = ''
  }
  const pushRecord = () => {
    pushField()
    records.push(record)
    record = []
  }
  while (i < text.length) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      if (ch === '\n') line++
      field += ch
      i++
      continue
    }
    if (ch === '"') {
      inQuotes = true
      i++
      continue
    }
    if (ch === delimiter) {
      pushField()
      i++
      continue
    }
    if (ch === '\r') {
      i++
      continue
    }
    if (ch === '\n') {
      pushRecord()
      line++
      i++
      continue
    }
    field += ch
    i++
  }
  if (field !== '' || record.length > 0) pushRecord()
  if (inQuotes) issues.push({ line, message: 'the file ends inside an unclosed quoted cell' })
  return { records, issues }
}

/** Delimiter detection: count each candidate OUTSIDE quotes; the busiest one
 *  wins, ties go to comma. */
function detectDelimiter(text: string): Delimiter {
  const sample = text.slice(0, 64 * 1024)
  let inQuotes = false
  const counts: Record<Delimiter, number> = { ',': 0, ';': 0, '\t': 0, '|': 0 }
  for (let i = 0; i < sample.length; i++) {
    const ch = sample[i]
    if (ch === '"') inQuotes = !inQuotes
    else if (!inQuotes && ch in counts) counts[ch as Delimiter]++
  }
  const order: Delimiter[] = [',', ';', '\t', '|']
  let best: Delimiter = ','
  let bestCount = counts[',']
  for (const d of order.slice(1)) {
    if (counts[d] > bestCount) {
      best = d
      bestCount = counts[d]
    }
  }
  return best
}

/** Numeric sort when every non-empty value in the column parses as a number. */
function columnIsNumeric(rows: string[][], col: number): boolean {
  let sawValue = false
  for (const row of rows) {
    const v = row[col]
    if (v === undefined || v.trim() === '') continue
    sawValue = true
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(v.trim())) return false
  }
  return sawValue
}

const SAMPLE = `product,region,units,unit_price,restock
Notebook A5,EU,120,2.40,yes
Notebook A5,US,80,2.65,no
Ballpoint black,EU,500,0.35,no
Ballpoint black,APAC,340,0.38,yes
Stapler,US,45,4.10,no
Stapler,APAC,60,"4.25",yes
Desk organizer,EU,22,9.90,yes
"Desk, organizer XL",US,12,14.50,no
Whiteboard marker set,APAC,150,6.20,no
Pin board,EU,30,12.00,yes
Pin board,US,18,"12.50",no
Label tape,APAC,400,1.85,yes`

export function CsvViewTool() {
  const [fileName, setFileName] = useState<string | null>(null)
  const [table, setTable] = useState<ParsedTable | null>(null)
  const [issues, setIssues] = useState<ParseIssue[]>([])
  const [truncated, setTruncated] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [hasHeader, setHasHeader] = useState(true)
  const [sort, setSort] = useState<{ col: number; dir: 'asc' | 'desc' } | null>(null)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const fileInput = useRef<HTMLInputElement>(null)

  const loadText = useCallback((text: string, name: string | null) => {
    setError(null)
    setIssues([])
    setTruncated(false)
    setSort(null)
    setQuery('')
    setPage(0)
    const delimiter = detectDelimiter(text)
    const { records, issues: found } = parseCsv(text, delimiter)
    const nonEmpty = records.filter((r) => r.length > 1 || (r[0] ?? '').trim() !== '')
    if (nonEmpty.length === 0) {
      setError('Nothing readable in there: no rows came out of the parse. Check the file is actually CSV/TSV text.')
      setTable(null)
      setFileName(null)
      return
    }
    setIssues(found)
    setTable({ header: null, rows: nonEmpty, delimiter })
    setFileName(name)
  }, [])

  const readFile = useCallback(
    (file: File) => {
      if (file.size > MAX_BYTES) {
        setError(
          `${file.name} is ${(file.size / (1024 * 1024)).toFixed(1)} MB. The read cap is 60 MB, on purpose: parsing a gigabyte in a browser tab is a hang, not a feature. Split the file or view it in chunks.`,
        )
        setTable(null)
        setFileName(null)
        return
      }
      file
        .text()
        .then((text) => loadText(text, file.name))
        .catch(() => setError('The file could not be read as text. Binary formats (xlsx, for instance) need a converter first.'))
    },
    [loadText],
  )

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) readFile(file)
  }

  // Header handling is derived, never destructive: flipping the switch
  // re-derives the header from rows[0] or demotes it back into the table.
  const derived = useMemo(() => {
    if (!table) return null
    if (!hasHeader) return { header: null as string[] | null, rows: table.rows }
    const [head, ...rest] = table.rows
    if (!head) return { header: null as string[] | null, rows: table.rows }
    return { header: head, rows: rest.length > 0 ? rest : [head] }
  }, [table, hasHeader])

  const filtered = useMemo(() => {
    if (!derived) return []
    const q = query.trim().toLowerCase()
    if (!q) return derived.rows
    return derived.rows.filter((row) => row.some((cell) => (cell ?? '').toLowerCase().includes(q)))
  }, [derived, query])

  const sorted = useMemo(() => {
    if (!sort || !derived) return filtered
    const { col, dir } = sort
    const numeric = columnIsNumeric(filtered, col)
    const factor = dir === 'asc' ? 1 : -1
    const copy = [...filtered]
    copy.sort((a, b) => {
      const av = a[col] ?? ''
      const bv = b[col] ?? ''
      if (numeric) {
        const an = parseFloat(av) || 0
        const bn = parseFloat(bv) || 0
        return (an - bn) * factor
      }
      return av.localeCompare(bv) * factor
    })
    return copy
  }, [filtered, sort, derived])

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = sorted.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  const colCount = derived ? Math.max(derived.header?.length ?? 0, ...derived.rows.slice(0, 50).map((r) => r.length), 1) : 0

  const setSortColumn = (col: number) => {
    setSort((prev) =>
      prev && prev.col === col
        ? prev.dir === 'asc'
          ? { col, dir: 'desc' }
          : null
        : { col, dir: 'asc' },
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">Open a CSV as a table, in this tab</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Drop a file, paste text, or load the sample. Comma, semicolon, tab and pipe files all parse; the delimiter is detected and shown.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.tsv,text/csv,text/tab-separated-values,text/plain"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) readFile(f)
                e.target.value = ''
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => fileInput.current?.click()}
              data-testid="csv-pick"
            >
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              Open a file
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => loadText(SAMPLE, 'sample-stock.csv')}
              data-testid="csv-sample"
            >
              Try a sample
            </Button>
          </div>
        </div>

        {!table && (
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              'mt-4 rounded-xl border-2 border-dashed p-6 text-center transition-colors',
              dragging ? 'border-primary bg-primary/5' : 'border-border',
            )}
          >
            <Table2 className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-2 text-sm text-muted-foreground">
              Drag a .csv or .tsv here, or paste text below. Quoted cells, embedded commas and multi-line fields are handled by the RFC 4180 rules.
            </p>
            <textarea
              className="mt-3 min-h-[96px] w-full rounded-lg border bg-background p-3 font-mono text-xs"
              placeholder="Paste CSV text here (region,units,price…)"
              aria-label="Paste CSV text"
              onChange={(e) => {
                const text = e.target.value
                if (text.includes('\n') && text.length > 8) loadText(text, 'pasted text')
              }}
            />
            <p className="mt-2 text-xs text-muted-foreground">Pasting parses as soon as the text has a line break.</p>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive" data-testid="csv-error">
            {error}
          </p>
        )}

        {table && derived && (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground" data-testid="csv-summary">
              <span className="font-medium text-foreground/85">{fileName ?? 'table'}</span>
              <span>{derived.rows.length.toLocaleString('en-US')} data rows</span>
              <span>× {colCount} columns</span>
              <span>delimiter: {DELIMITER_LABEL[table.delimiter]}</span>
              {issues.length > 0 && (
                <span className="text-amber-700 dark:text-amber-300">
                  {issues.length} structural quirk{issues.length === 1 ? '' : 's'} noted below
                </span>
              )}
              <span className="flex items-center gap-2">
                <Switch
                  id="csv-header"
                  checked={hasHeader}
                  onCheckedChange={(v) => {
                    setHasHeader(v)
                    setSort(null)
                    setPage(0)
                  }}
                />
                <Label htmlFor="csv-header" className="cursor-pointer">
                  first row is a header
                </Label>
              </span>
              <Button
                type="button"
                variant="ghost"
                className="h-8 px-2 text-xs"
                onClick={() => {
                  setTable(null)
                  setFileName(null)
                  setIssues([])
                  setSort(null)
                  setQuery('')
                  setPage(0)
                }}
              >
                Close the table
              </Button>
            </div>

            {issues.slice(0, MAX_LOGIC_ERRORS_SHOWN).map((issue) => (
              <p key={issue.line} className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800 dark:text-amber-200">
                Line {issue.line}: {issue.message}. The rows around it still parsed.
              </p>
            ))}

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(0)
                }}
                placeholder="Search every cell…"
                className="h-9 max-w-xs"
                aria-label="Search the table"
                data-testid="csv-search"
              />
              <span className="text-xs tabular-nums text-muted-foreground">
                {sorted.length.toLocaleString('en-US')} of {derived.rows.length.toLocaleString('en-US')} rows match
              </span>
            </div>

            <div className="mt-3 max-h-96 overflow-auto rounded-lg border" data-testid="csv-table">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 z-10 bg-muted">
                  <tr>
                    {Array.from({ length: colCount }, (_, c) => (
                      <th key={c} className="whitespace-nowrap border-b px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setSortColumn(c)}
                          className="inline-flex items-center gap-1 font-semibold hover:text-foreground"
                          aria-label={`Sort by column ${derived.header?.[c] ?? c + 1}`}
                        >
                          {derived.header?.[c] ?? `column ${c + 1}`}
                          <span aria-hidden="true" className="text-muted-foreground">
                            {sort?.col === c ? (sort.dir === 'asc' ? '↑' : '↓') : '⇅'}
                          </span>
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((row, r) => (
                    <tr key={r} className="border-b border-border/50 last:border-0 even:bg-muted/30">
                      {Array.from({ length: colCount }, (_, c) => (
                        <td key={c} className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] text-foreground/85">
                          {row[c] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {pageRows.length === 0 && (
                    <tr>
                      <td colSpan={colCount} className="px-3 py-6 text-center text-muted-foreground">
                        No row matches that search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {pageCount > 1 && (
              <div className="mt-3 flex items-center justify-between text-xs">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[36px]"
                  disabled={safePage === 0}
                  onClick={() => setPage(safePage - 1)}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" /> Previous
                </Button>
                <span className="tabular-nums text-muted-foreground">
                  page {safePage + 1} of {pageCount}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[36px]"
                  disabled={safePage >= pageCount - 1}
                  onClick={() => setPage(safePage + 1)}
                >
                  Next <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Honest limits: this is a viewer. For CSV-to-JSON, JSON-to-CSV or delimiter reshaping, the data shelf has tools of its own, and they will read the same file the same way. Very wide tables scroll sideways rather than squash, and the search is a plain substring match across cells, not a query language.
            </p>
          </>
        )}
      </div>

      <PrivacyStrip detail="Reads and parses the file inside this tab and shows it as a table — that is all it does. Nothing uploads, nothing is stored (no localStorage key), and closing the tab erases the file from memory." />
    </div>
  )
}
