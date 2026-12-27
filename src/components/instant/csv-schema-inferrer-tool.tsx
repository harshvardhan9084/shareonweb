'use client'

// CSV Schema Inferrer — analyzes CSV columns to infer data types, uniqueness,
// and numeric ranges. Everything runs in the browser via FileReader and plain
// text parsing; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { sortBy: 'name', sortDir: 'asc' }

type ColumnStats = {
  name: string
  type: string
  mixed: boolean
  nonEmpty: number
  unique: number
  min?: string
  max?: string
}

function detectType(value: string): string {
  if (value === '') return 'empty'
  if (/^true$|^false$/i.test(value)) return 'boolean'
  if (/^\d+$/.test(value)) return 'integer'
  if (/^-?\d*\.\d+$/.test(value)) return 'float'
  const isoDate = Date.parse(value)
  if (!isNaN(isoDate) && /^\d{4}-\d{2}-\d{2}/.test(value)) return 'date'
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'email'
  try {
    const url = new URL(value)
    if (url.protocol === 'http:' || url.protocol === 'https:') return 'url'
  } catch {
    // not a URL
  }
  return 'string'
}

function typePriority(type: string): number {
  const order: Record<string, number> = {
    integer: 0,
    float: 1,
    boolean: 2,
    date: 3,
    email: 4,
    url: 5,
    string: 6,
    empty: 7
  }
  return order[type] ?? 6
}

function inferSchema(rows: string[][]): ColumnStats[] {
  if (rows.length === 0) return []
  const colCount = Math.max(...rows.map(r => r.length))
  const stats: ColumnStats[] = []
  for (let c = 0; c < colCount; c++) {
    const values = rows.map(r => (r[c] ?? '').trim()).filter(v => v !== '')
    const types = values.map(detectType)
    const typeCounts = new Map<string, number>()
    types.forEach(t => typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1))
    const dominant = [...typeCounts.entries()].sort((a, b) => b[1] - a[1] || typePriority(a[0]) - typePriority(b[0]))[0][0]
    const mixed = new Set(types).size > 1
    const nonEmpty = values.length
    const unique = new Set(values).size
    let min: string | undefined
    let max: string | undefined
    if (dominant === 'integer' || dominant === 'float') {
      const nums = values.map(Number).filter(n => !isNaN(n))
      if (nums.length) {
        min = String(Math.min(...nums))
        max = String(Math.max(...nums))
      }
    }
    stats.push({ name: `column_${c + 1}`, type: dominant, mixed, nonEmpty, unique, min, max })
  }
  return stats
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuotes = true
      } else if (ch === ',') {
        row.push(field)
        field = ''
      } else if (ch === '\n') {
        row.push(field)
        rows.push(row)
        row = []
        field = ''
      } else if (ch !== '\r') {
        field += ch
      }
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter(r => r.some(f => f.trim() !== ''))
}

function buildJSONSchema(stats: ColumnStats[]): string {
  const properties: Record<string, { type: string; description: string }> = {}
  stats.forEach(s => {
    properties[s.name] = {
      type: s.type === 'integer' ? 'integer' : s.type === 'float' ? 'number' : s.type,
      description: s.mixed ? `Mixed column; dominant type: ${s.type}` : `${s.type} column`
    }
  })
  return JSON.stringify({ type: 'object', properties }, null, 2)
}

export function CsvSchemaInferrerTool() {
  const [text, setText] = useState('')
  const [stats, setStats] = useState<ColumnStats[]>([])
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('csv-schema-inferrer', DEFAULTS)

  const run = useCallback((input: string) => {
    if (!input.trim()) {
      toast.error('Paste CSV text or pick a file first.')
      return
    }
    const parsed = parseCSV(input)
    if (parsed.length < 2) {
      toast.error('CSV needs at least a header and one data row.')
      return
    }
    const header = parsed[0]
    const dataRows = parsed.slice(1)
    const inferred = inferSchema(dataRows)
    const withNames = inferred.map((s, i) => ({ ...s, name: header[i]?.trim() || s.name }))
    setStats(withNames)
  }, [])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = String(e.target?.result ?? '')
      setText(content)
      run(content)
    }
    reader.readAsText(file)
  }, [run])

  const sortedStats = useMemo(() => {
    const dir = settings.sortDir === 'asc' ? 1 : -1
    return [...stats].sort((a, b) => {
      if (settings.sortBy === 'type') return a.type.localeCompare(b.type) * dir
      if (settings.sortBy === 'nonEmpty') return (a.nonEmpty - b.nonEmpty) * dir
      if (settings.sortBy === 'unique') return (a.unique - b.unique) * dir
      return a.name.localeCompare(b.name) * dir
    })
  }, [stats, settings])

  const toggleSort = useCallback((key: string) => {
    if (settings.sortBy === key) {
      set({ sortDir: settings.sortDir === 'asc' ? 'desc' : 'asc' })
    } else {
      set({ sortBy: key, sortDir: 'asc' })
    }
  }, [settings, set])

  const jsonSchema = useMemo(() => buildJSONSchema(stats), [stats])

  const download = useCallback(() => {
    const blob = new Blob([jsonSchema], { type: 'application/json' })
    downloadBlob(blob, `${fileName.replace(/\.csv$/i, '') || 'schema'}.schema.json`)
  }, [jsonSchema, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your CSV is parsed in this tab with the FileReader API — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV text</Label>
        <Textarea
          id="csv-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste CSV text here…"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => run(text)} className="min-h-11">Infer schema</Button>
        <Button variant="outline" className="min-h-11" onClick={() => {
          const picker = document.createElement('input')
          picker.type = 'file'
          picker.accept = '.csv,text/csv'
          picker.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0]
            if (file) onFiles([file])
          }
          picker.click()
        }}>Pick .csv file</Button>
        <Button variant="ghost" className="min-h-11" onClick={() => {
          setText('')
          setStats([])
          setFileName('')
        }}>Clear</Button>
      </div>
      {stats.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Inferred schema {fileName && <span className="text-muted-foreground">— {fileName}</span>}</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(jsonSchema)}>Copy JSON schema</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download</Button>
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('name')}>Column</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => toggleSort('type')}>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => toggleSort('nonEmpty')}>Non-empty</TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => toggleSort('unique')}>Unique</TableHead>
                  <TableHead className="text-right">Min</TableHead>
                  <TableHead className="text-right">Max</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedStats.map((s) => (
                  <TableRow key={s.name}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>
                      <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{s.type}</span>
                    </TableCell>
                    <TableCell>{s.mixed && <span className="text-xs text-amber-600">mixed</span>}</TableCell>
                    <TableCell className="text-right">{s.nonEmpty}</TableCell>
                    <TableCell className="text-right">{s.unique}</TableCell>
                    <TableCell className="text-right">{s.min ?? '—'}</TableCell>
                    <TableCell className="text-right">{s.max ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
