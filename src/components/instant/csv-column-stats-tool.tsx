'use client'

// CSV Column Stats — parse a CSV in this tab and show sum, min, max,
// average, and unique count for every column. All computation is done
// locally with plain browser APIs; no data is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip, DropZone, DownloadAllButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { delimiter: ',' }

interface ColumnStats {
  name: string
  numeric: boolean
  count: number
  unique: number
  sum?: number
  min?: number
  max?: number
  avg?: number
}

function parseCSV(text: string, delimiter: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ }
        else inQuotes = false
      } else field += ch
    } else {
      if (ch === '"') inQuotes = true
      else if (ch === delimiter) { row.push(field); field = '' }
      else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = '' }
      else if (ch === '\r') { /* skip */ }
      else field += ch
    }
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

function computeStats(rows: string[][]): ColumnStats[] {
  if (rows.length === 0) return []
  const header = rows[0]
  const data = rows.slice(1)
  return header.map((name, col) => {
    const values = data.map((r) => r[col]?.trim() ?? '').filter((v) => v !== '')
    const numbers = values.map(Number).filter((n) => !Number.isNaN(n))
    const numeric = numbers.length === values.length && values.length > 0
    const unique = new Set(values).size
    const base: ColumnStats = { name: name.trim() || `Column ${col + 1}`, numeric, count: values.length, unique }
    if (numeric) {
      const sum = numbers.reduce((a, b) => a + b, 0)
      base.sum = sum
      base.min = Math.min(...numbers)
      base.max = Math.max(...numbers)
      base.avg = sum / numbers.length
    }
    return base
  })
}

function formatStat(v: number | undefined, numeric: boolean): string {
  if (v === undefined) return '—'
  return numeric ? v.toLocaleString(undefined, { maximumFractionDigits: 4 }) : String(v)
}

export function CsvColumnStatsTool() {
  const [text, setText] = useState('')
  const [stats, setStats] = useState<ColumnStats[] | null>(null)
  const [settings, set] = useToolSettings('csv-column-stats', DEFAULTS)

  const run = useCallback(() => {
    if (!text.trim()) { toast.error('Paste CSV text or pick a file first.'); setStats(null); return }
    try {
      const rows = parseCSV(text, settings.delimiter)
      if (rows.length < 2) { toast.error('Need a header row and at least one data row.'); setStats(null); return }
      setStats(computeStats(rows))
      toast.success('Stats computed.')
    } catch {
      toast.error('Could not parse that CSV.')
      setStats(null)
    }
  }, [text, settings.delimiter])

  const report = useMemo(() => {
    if (!stats) return ''
    const lines = stats.map((s) => {
      const parts = [s.name, s.count, s.unique]
      if (s.numeric) parts.push(s.sum ?? '', s.min ?? '', s.max ?? '', s.avg ?? '')
      else parts.push('', '', '', '')
      return parts.join(',')
    })
    return ['column,count,unique,sum,min,max,average', ...lines].join('\n')
  }, [stats])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setText(String(reader.result ?? ''))
    reader.readAsText(file)
  }, [])

  const clear = useCallback(() => { setText(''); setStats(null) }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your CSV is parsed in this tab. Nothing is uploaded or sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="csv-input">CSV data</Label>
        <Textarea
          id="csv-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="column1,column2,column3\n1,foo,true\n2,bar,false"
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <DropZone onFiles={handleFiles} title="Drop a CSV file here" hint="or click to browse — parse happens on this device" accept=".csv" multiple={false} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-40">
          <Label htmlFor="delimiter" className="mb-1 block text-sm">Delimiter</Label>
          <Select value={settings.delimiter} onValueChange={(v) => set({ delimiter: v })}>
            <SelectTrigger id="delimiter" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value=",">Comma</SelectItem>
              <SelectItem value="\t">Tab</SelectItem>
              <SelectItem value=";">Semicolon</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11">Compute stats</Button>
        <TwoStepClear
          question="Clear CSV data and stats?"
          onErase={clear}
          trigger={<Button variant="outline" className="min-h-11">Clear</Button>}
        />
      </div>
      {stats && (
        <div className="space-y-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Column</TableHead>
                <TableHead>Count</TableHead>
                <TableHead>Unique</TableHead>
                <TableHead>Sum</TableHead>
                <TableHead>Min</TableHead>
                <TableHead>Max</TableHead>
                <TableHead>Average</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.map((s) => (
                <TableRow key={s.name}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.count}</TableCell>
                  <TableCell>{s.unique}</TableCell>
                  <TableCell>{formatStat(s.sum, s.numeric)}</TableCell>
                  <TableCell>{formatStat(s.min, s.numeric)}</TableCell>
                  <TableCell>{formatStat(s.max, s.numeric)}</TableCell>
                  <TableCell>{formatStat(s.avg, s.numeric)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => { copyWithFeedback(report) }}>Copy report</Button>
            <DownloadAllButton
              files={[{ name: 'column-stats.csv', blob: new Blob([report], { type: 'text/csv;charset=utf-8' }) }]}
              archiveName="column-stats.zip"
            />
          </div>
        </div>
      )}
    </div>
  )
}
