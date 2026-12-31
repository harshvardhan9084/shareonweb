'use client'

// Data Profiler — CSV column profiling with type detection, stats, sorting, and JSON copy.
// All parsing and math happen in the browser via plain JS.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, DropZone, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { delimiter: ',' }

interface ColStat {
  name: string
  type: 'number' | 'date' | 'string'
  min: string
  max: string
  mean: string
  median: string
  missing: number
  unique: number
}

function parseCSV(text: string, delim: string): string[][] {
  const rows: string[][] = []
  let cur = ''
  let row: string[] = []
  let inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++ } else inQ = false
      } else cur += c
    } else if (c === '"') {
      inQ = true
    } else if (c === delim) {
      row.push(cur); cur = ''
    } else if (c === '\n') {
      row.push(cur)
      if (row.some((x) => x.trim() !== '')) rows.push(row)
      row = []; cur = ''
    } else if (c === '\r') {
      // skip
    } else {
      cur += c
    }
  }
  row.push(cur)
  if (row.some((x) => x.trim() !== '')) rows.push(row)
  return rows
}

function detectType(values: string[]): 'number' | 'date' | 'string' {
  const nonEmpty = values.filter((v) => v.trim() !== '')
  if (nonEmpty.length === 0) return 'string'
  let num = 0, date = 0
  for (const v of nonEmpty) {
    if (!isNaN(Number(v.replace(/,/g, ''))) && v.trim() !== '') num++
    if (!isNaN(Date.parse(v))) date++
  }
  if (num / nonEmpty.length > 0.9) return 'number'
  if (date / nonEmpty.length > 0.9) return 'date'
  return 'string'
}

function medianSorted(arr: number[]): number {
  if (arr.length === 0) return 0
  const mid = Math.floor(arr.length / 2)
  return arr.length % 2 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2
}

function computeStats(col: string[], type: 'number' | 'date' | 'string'): ColStat {
  const nonEmpty = col.filter((v) => v.trim() !== '')
  const missing = col.length - nonEmpty.length
  const unique = new Set(nonEmpty.map((v) => v.trim())).size
  if (type === 'number') {
    const nums = nonEmpty.map((v) => Number(v.replace(/,/g, ''))).filter((n) => !isNaN(n))
    const min = nums.length ? Math.min(...nums) : 0
    const max = nums.length ? Math.max(...nums) : 0
    const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0
    const median = medianSorted([...nums].sort((a, b) => a - b))
    return { name: '', type, min: String(min), max: String(max), mean: mean.toFixed(2), median: median.toFixed(2), missing, unique }
  }
  if (type === 'date') {
    const dates = nonEmpty.map((v) => Date.parse(v)).filter((n) => !isNaN(n))
    const min = dates.length ? new Date(Math.min(...dates)).toISOString().slice(0, 10) : ''
    const max = dates.length ? new Date(Math.max(...dates)).toISOString().slice(0, 10) : ''
    return { name: '', type, min, max, mean: '', median: '', missing, unique }
  }
  const sorted = [...nonEmpty].sort()
  return { name: '', type, min: sorted[0] || '', max: sorted[sorted.length - 1] || '', mean: '', median: '', missing, unique }
}

export function CsvDataProfileSummaryTool() {
  const [text, setText] = useState('')
  const [cols, setCols] = useState<ColStat[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [sortKey, setSortKey] = useState('')
  const [sortDir, setSortDir] = useState(1)
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('csv-data-profile-summary', DEFAULTS)

  const analyze = useCallback((t: string) => {
    const trimmed = t.trim()
    if (!trimmed) {
      toast.error('Paste some CSV text or upload a file first.')
      setCols([])
      setWarnings([])
      return
    }
    const rows = parseCSV(trimmed, settings.delimiter)
    if (rows.length < 2) {
      toast.error('Need at least a header row and one data row.')
      setCols([])
      setWarnings([])
      return
    }
    const header = rows[0]
    const data = rows.slice(1)
    const width = header.length
    const colVals: string[][] = Array.from({ length: width }, () => [])
    const warn: string[] = []
    data.forEach((r, i) => {
      if (r.length !== width) {
        warn.push(`Row ${i + 2} has ${r.length} columns (expected ${width}) — skipped.`)
        return
      }
      r.forEach((v, j) => colVals[j].push(v))
    })
    const stats = colVals.map((vals, i) => {
      const type = detectType(vals)
      const s = computeStats(vals, type)
      s.name = header[i]?.trim() || `Column ${i + 1}`
      return s
    })
    setCols(stats)
    setWarnings(warn)
    setSortKey('')
    if (!warn.length) toast.success(`Profiled ${stats.length} columns.`)
    else toast.warning(`${warn.length} row(s) had issues — see warnings.`)
  }, [settings.delimiter])

  const { pick, input } = useFilePick('.csv,text/csv,text/plain', false, false, (files) => {
    const f = files[0]
    if (!f) return
    setFileName(f.name)
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      setText(content)
      analyze(content)
    }
    reader.readAsText(f)
  })

  const sortedCols = useMemo(() => {
    if (!sortKey) return cols
    return [...cols].sort((a, b) => {
      const av = a[sortKey as keyof ColStat]
      const bv = b[sortKey as keyof ColStat]
      const an = Number(av)
      const bn = Number(bv)
      if (!isNaN(an) && !isNaN(bn)) return (an - bn) * sortDir
      return String(av).localeCompare(String(bv)) * sortDir
    })
  }, [cols, sortKey, sortDir])

  const onSort = (key: string) => {
    if (sortKey === key) setSortDir(-sortDir)
    else { setSortKey(key); setSortDir(1) }
  }

  const copyJSON = () => {
    if (!cols.length) {
      toast.error('Run a profile first.')
      return
    }
    const summary = { columns: cols, warnings }
    copyWithFeedback(JSON.stringify(summary, null, 2))
  }

  const jsonPreview = useMemo(() => {
    if (!cols.length) return ''
    return JSON.stringify({ columns: cols.slice(0, 2), warnings: warnings.slice(0, 2) }, null, 2)
  }, [cols, warnings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your CSV is parsed entirely in this tab — nothing is uploaded or sent anywhere." />
      <DropZone
        onFiles={(files) => {
          const f = files[0]
          if (!f) return
          setFileName(f.name)
          const reader = new FileReader()
          reader.onload = () => {
            const content = String(reader.result || '')
            setText(content)
            analyze(content)
          }
          reader.readAsText(f)
        }}
        title="Drop a CSV file here"
        hint="Or paste CSV text below — parsing happens on this device."
        accept=".csv,text/csv,text/plain"
        multiple={false}
      />
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1 space-y-2">
          <Label htmlFor="csv-input">CSV text</Label>
          <Input
            id="csv-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="header1,header2\nvalue1,value2"
            className="min-h-11 font-mono"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="delimiter">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
            <SelectTrigger id="delimiter" className="min-h-11 w-full sm:w-32">
              <SelectValue placeholder="Delimiter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma</SelectItem>
              <SelectItem value="\t">Tab</SelectItem>
              <SelectItem value=";">Semicolon</SelectItem>
              <SelectItem value="|">Pipe</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => analyze(text)} className="min-h-11">Profile</Button>
        <Button variant="outline" onClick={pick} className="min-h-11">
          {fileName ? `Loaded: ${fileName}` : 'Upload CSV'}
        </Button>
        <Button variant="outline" onClick={copyJSON} className="min-h-11">Copy JSON summary</Button>
      </div>
      {input}
      {warnings.length > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm font-semibold text-amber-800">Warnings ({warnings.length})</p>
          <ul className="mt-1 list-inside list-disc text-xs text-amber-700">
            {warnings.slice(0, 5).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
            {warnings.length > 5 && <li>… and {warnings.length - 5} more.</li>}
          </ul>
        </div>
      )}
      {cols.length > 0 && (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {['name', 'type', 'min', 'max', 'mean', 'median', 'missing', 'unique'].map((h) => (
                  <TableHead key={h}>
                    <button
                      type="button"
                      onClick={() => onSort(h)}
                      className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide"
                    >
                      {h}
                      {sortKey === h && <span>{sortDir === 1 ? '↑' : '↓'}</span>}
                    </button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedCols.map((c, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{c.type}</Badge>
                  </TableCell>
                  <TableCell>{c.min}</TableCell>
                  <TableCell>{c.max}</TableCell>
                  <TableCell>{c.mean || '—'}</TableCell>
                  <TableCell>{c.median || '—'}</TableCell>
                  <TableCell>{c.missing}</TableCell>
                  <TableCell>{c.unique}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {jsonPreview && (
        <div className="space-y-2">
          <Label>JSON preview</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs">{jsonPreview}</pre>
        </div>
      )}
    </div>
  )
}
