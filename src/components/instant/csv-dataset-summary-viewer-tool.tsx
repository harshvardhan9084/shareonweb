'use client'

// CSV Summary Viewer — uploads a CSV file, computes column-wise statistics
// (count, missing, min/max, mean, median, stddev, histogram for numeric cols)
// and shows the first 20 rows with type inference. All parsing happens locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { format: 'markdown' }

interface ColumnStats {
  name: string
  type: string
  count: number
  missing: number
  min?: number
  max?: number
  mean?: number
  median?: number
  stddev?: number
  histogram?: number[]
}

interface CsvResult {
  headers: string[]
  rows: string[][]
  stats: ColumnStats[]
}

function inferType(values: string[]): string {
  const nonEmpty = values.filter(v => v.trim() !== '')
  if (nonEmpty.length === 0) return 'empty'
  const numeric = nonEmpty.filter(v => !isNaN(Number(v.replace(/,/g, ''))))
  if (numeric.length / nonEmpty.length > 0.9) return 'number'
  const bools = nonEmpty.filter(v => ['true','false','yes','no','0','1'].includes(v.trim().toLowerCase()))
  if (bools.length / nonEmpty.length > 0.9) return 'boolean'
  const dates = nonEmpty.filter(v => !isNaN(Date.parse(v)))
  if (dates.length / nonEmpty.length > 0.9) return 'date'
  return 'string'
}

function parseCsv(text: string): CsvResult {
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== '')
  if (lines.length === 0) throw new Error('Empty CSV')
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
  const rows = lines.slice(1).map(line => {
    const cells: string[] = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') { current += '"'; i++ } else inQuotes = false
        } else current += ch
      } else {
        if (ch === '"') inQuotes = true
        else if (ch === ',') { cells.push(current.trim()); current = '' }
        else current += ch
      }
    }
    cells.push(current.trim())
    return cells
  })

  const stats: ColumnStats[] = headers.map((name, i) => {
    const values = rows.map(r => r[i] ?? '')
    const type = inferType(values)
    const missing = values.filter(v => v.trim() === '').length
    const base: ColumnStats = { name, type, count: values.length, missing }
    if (type === 'number') {
      const nums = values.map(v => Number(v.replace(/,/g, ''))).filter(n => !isNaN(n))
      if (nums.length > 0) {
        const sorted = [...nums].sort((a, b) => a - b)
        const sum = nums.reduce((a, b) => a + b, 0)
        const mean = sum / nums.length
        const mid = Math.floor(sorted.length / 2)
        const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
        const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length
        const stddev = Math.sqrt(variance)
        const min = Math.min(...nums)
        const max = Math.max(...nums)
        const bucketCount = 8
        const range = max - min || 1
        const histogram = new Array(bucketCount).fill(0)
        nums.forEach(n => {
          const idx = Math.min(bucketCount - 1, Math.floor(((n - min) / range) * bucketCount))
          histogram[idx]++
        })
        return { ...base, min, max, mean, median, stddev, histogram }
      }
    }
    return base
  })

  return { headers, rows, stats }
}

function formatMarkdown(result: CsvResult): string {
  const lines: string[] = []
  lines.push('# CSV Summary')
  lines.push('')
  lines.push(`Rows: ${result.rows.length}`)
  lines.push(`Columns: ${result.headers.length}`)
  lines.push('')
  result.stats.forEach(s => {
    lines.push(`## ${s.name} (${s.type})`)
    lines.push(`- Count: ${s.count}`)
    lines.push(`- Missing: ${s.missing}`)
    if (s.min !== undefined) {
      lines.push(`- Min: ${s.min}`)
      lines.push(`- Max: ${s.max}`)
      lines.push(`- Mean: ${s.mean?.toFixed(3)}`)
      lines.push(`- Median: ${s.median?.toFixed(3)}`)
      lines.push(`- Std dev: ${s.stddev?.toFixed(3)}`)
      if (s.histogram) {
        const maxCount = Math.max(...s.histogram)
        lines.push('- Histogram:')
        s.histogram.forEach((count, idx) => {
          const bar = '#'.repeat(Math.round((count / maxCount) * 20))
          lines.push(`  ${idx}: ${bar} (${count})`)
        })
      }
    }
    lines.push('')
  })
  return lines.join('\n')
}

function formatJson(result: CsvResult): string {
  return JSON.stringify({ rows: result.rows.length, columns: result.headers, stats: result.stats }, null, 2)
}

export function CsvDatasetSummaryViewerTool() {
  const [result, setResult] = useState<CsvResult | null>(null)
  const [settings, set] = useToolSettings('csv-dataset-summary-viewer', DEFAULTS)

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please pick a .csv file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parseCsv(String(reader.result))
        setResult(parsed)
        toast.success(`Parsed ${parsed.rows.length} rows across ${parsed.headers.length} columns.`)
      } catch {
        toast.error('Could not parse that CSV. Check the format.')
      }
    }
    reader.readAsText(file)
  }, [])

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    e.target.value = ''
  }, [handleFile])

  const copySummary = useCallback(() => {
    if (!result) return
    const text = settings.format === 'json' ? formatJson(result) : formatMarkdown(result)
    copyWithFeedback(text)
  }, [result, settings.format])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your CSV is parsed locally in this tab — nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="csv-file" className="text-sm font-medium">CSV file</Label>
        <input
          id="csv-file"
          type="file"
          accept=".csv,text/csv"
          onChange={handleInput}
          className="block w-full cursor-pointer rounded-md border border-border bg-background text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-l-md file:border-0 file:bg-muted file:px-4 file:text-sm file:font-medium hover:file:bg-muted/80"
        />
      </div>

      {result && (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-2">
              <Label htmlFor="summary-format" className="text-sm font-medium">Summary format</Label>
              <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
                <SelectTrigger id="summary-format" className="min-h-11 w-40">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="markdown">Markdown</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={copySummary} className="min-h-11">Copy summary</Button>
          </div>

          <Separator />

          <div className="grid gap-4 md:grid-cols-2">
            {result.stats.map(s => (
              <div key={s.name} className="rounded-md border border-border p-3 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">{s.name}</span>
                  <Badge variant="secondary" className="text-xs">{s.type}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  Count: {s.count} · Missing: {s.missing}
                </div>
                {s.min !== undefined && (
                  <div className="text-xs">
                    <div>Min: {s.min} · Max: {s.max}</div>
                    <div>Mean: {s.mean?.toFixed(3)} · Median: {s.median?.toFixed(3)}</div>
                    <div>Std dev: {s.stddev?.toFixed(3)}</div>
                    {s.histogram && (
                      <div className="mt-2 space-y-0.5">
                        {s.histogram.map((count, idx) => {
                          const maxCount = Math.max(...s.histogram!)
                          const width = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0
                          return (
                            <div key={idx} className="flex items-center gap-2">
                              <div className="h-1.5 rounded bg-muted" style={{ width: `${width}%` }} />
                              <span className="text-[10px] text-muted-foreground">{count}</span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <Separator />

          <div className="space-y-2">
            <h3 className="text-sm font-medium">First 20 rows</h3>
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-muted/50">
                    {result.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2 text-left font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.slice(0, 20).map((row, ri) => (
                    <tr key={ri} className={cn('border-t border-border', ri % 2 === 1 && 'bg-muted/20')}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-3 py-2 whitespace-nowrap">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.rows.length > 20 && (
              <p className="text-xs text-muted-foreground">Showing first 20 of {result.rows.length} rows.</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
