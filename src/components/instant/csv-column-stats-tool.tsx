'use client'

// CSV Column Stats — computes sum, min, max, average, and unique count
// for every column in a pasted CSV or uploaded file. All work happens
// locally in this tab with plain browser APIs; nothing is transmitted.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  DropZone,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface ColumnStats {
  name: string
  sum: number | null
  min: number | null
  max: number | null
  avg: number | null
  unique: number
  numeric: boolean
}

function parseCSV(text: string): string[][] {
  const trimmed = text.trim()
  if (!trimmed) return []
  const delim = trimmed.includes('\t') ? '\t' : trimmed.includes(';') ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += ch
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === delim) {
      row.push(field); field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.some((c) => c.trim() !== '')) rows.push(row)
      row = []
    } else {
      field += ch
    }
  }
  row.push(field)
  if (row.some((c) => c.trim() !== '')) rows.push(row)
  return rows
}

function computeStats(rows: string[][]): ColumnStats[] {
  if (rows.length < 2) return []
  const header = rows[0].map((h, i) => h.trim() || `Column ${i + 1}`)
  const n = header.length
  const stats: ColumnStats[] = []
  for (let c = 0; c < n; c++) {
    const values: number[] = []
    const uniques = new Set<string>()
    for (let r = 1; r < rows.length; r++) {
      const raw = (rows[r][c] ?? '').trim()
      if (raw === '') continue
      uniques.add(raw)
      const num = Number(raw)
      if (!Number.isNaN(num)) values.push(num)
    }
    const numeric = values.length > 0 && values.length >= uniques.size * 0.8
    const sum = numeric ? values.reduce((a, b) => a + b, 0) : null
    stats.push({
      name: header[c],
      sum,
      min: numeric ? Math.min(...values) : null,
      max: numeric ? Math.max(...values) : null,
      avg: numeric ? sum! / values.length : null,
      unique: uniques.size,
      numeric,
    })
  }
  return stats
}

export function CsvColumnStatsTool() {
  const [input, setInput] = useState('')
  const settings = useToolSettings('csv-column-stats-settings-v1', {})
  const stats = useMemo(() => computeStats(parseCSV(input)), [input])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      setInput(text)
      if (!text.trim()) toast.error('That file looks empty.')
      else toast.success('File loaded. Stats updated.')
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsText(file)
  }, [])

  const resultText = useMemo(() => {
    if (!stats.length) return ''
    const lines = ['Column,Type,Sum,Min,Max,Average,Unique']
    for (const s of stats) {
      const fmt = (v: number | null) => (v === null ? '' : Number.isInteger(v) ? String(v) : v.toFixed(4))
      lines.push([s.name, s.numeric ? 'numeric' : 'text', fmt(s.sum), fmt(s.min), fmt(s.max), fmt(s.avg), String(s.unique)].join(','))
    }
    return lines.join('\n')
  }, [stats])

  const download = useCallback(() => {
    if (!resultText) return
    downloadBlob(new Blob([resultText], { type: 'text/csv' }), safeFilename('csv-column-stats.csv'))
  }, [resultText])

  const clearAll = useCallback(() => {
    setInput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing and math happens in this tab. Nothing is sent anywhere." />
      <DropZone onFile={handleFile} accept=".csv,text/csv" />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV text</Label>
        <Textarea
          id="csv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste CSV here… header row first"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            if (!input.trim()) toast.error('Paste some CSV first.')
            else if (!stats.length) toast.error('Need a header row and data.')
          }}
          className="min-h-11"
          disabled={!input.trim()}
        >
          Analyze
        </Button>
        <Button variant="outline" className="min-h-11" onClick={clearAll} disabled={!input}>
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      {stats.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">Column stats</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(resultText)}>
                  <Copy className="mr-2 h-4 w-4" /> Copy
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                  <Download className="mr-2 h-4 w-4" /> CSV
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Column</th>
                    <th className="px-3 py-2 text-left font-medium">Type</th>
                    <th className="px-3 py-2 text-right font-medium">Sum</th>
                    <th className="px-3 py-2 text-right font-medium">Min</th>
                    <th className="px-3 py-2 text-right font-medium">Max</th>
                    <th className="px-3 py-2 text-right font-medium">Avg</th>
                    <th className="px-3 py-2 text-right font-medium">Unique</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s, i) => (
                    <tr key={i} className="border-t">
                      <td className="px-3 py-2 font-medium">{s.name}</td>
                      <td className="px-3 py-2">
                        <Badge variant={s.numeric ? 'default' : 'secondary'}>{s.numeric ? 'numeric' : 'text'}</Badge>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{s.sum ?? '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{s.min ?? '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{s.max ?? '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{s.avg?.toFixed(4) ?? '—'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{s.unique}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
