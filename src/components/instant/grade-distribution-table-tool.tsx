'use client'

// Grade Distribution Table — computes summary statistics and a histogram from
// pasted scores. All math and rendering happen in the browser; nothing is
// uploaded anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { binSize: 10 }

function parseScores(text: string): number[] {
  return text
    .split(/[,\n;\t]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n))
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function mode(values: number[]): number[] {
  const counts = new Map<number, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  const max = Math.max(...counts.values())
  return [...counts.entries()].filter(([, c]) => c === max).map(([v]) => v)
}

function stdDev(values: number[]): number {
  const m = mean(values)
  return Math.sqrt(values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length)
}

function quartiles(values: number[]): [number, number, number] {
  const sorted = [...values].sort((a, b) => a - b)
  const q = (p: number) => {
    const pos = (sorted.length - 1) * p
    const lo = Math.floor(pos)
    const hi = Math.ceil(pos)
    return lo === hi ? sorted[lo] : (sorted[lo] + sorted[hi]) / 2
  }
  return [q(0.25), q(0.5), q(0.75)]
}

function buildBins(values: number[], binSize: number) {
  if (values.length === 0) return []
  const min = Math.min(...values)
  const max = Math.max(...values)
  const start = Math.floor(min / binSize) * binSize
  const end = Math.ceil(max / binSize) * binSize
  const bins: { label: string; count: number }[] = []
  for (let lower = start; lower < end; lower += binSize) {
    const upper = lower + binSize
    const count = values.filter((v) => v >= lower && v < upper).length
    bins.push({ label: `${lower}-${upper}`, count })
  }
  return bins
}

function formatStats(values: number[]) {
  const [q1, q2, q3] = quartiles(values)
  const modes = mode(values)
  return {
    count: values.length,
    min: Math.min(...values),
    max: Math.max(...values),
    mean: mean(values),
    median: median(values),
    mode: modes.join(', '),
    stdDev: stdDev(values),
    q1,
    q2,
    q3,
  }
}

export function GradeDistributionTableTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('grade-distribution-table', DEFAULTS)

  const values = useMemo(() => parseScores(text), [text])
  const bins = useMemo(() => buildBins(values, settings.binSize), [values, settings.binSize])
  const stats = useMemo(() => (values.length ? formatStats(values) : null), [values])

  const downloadCsv = useCallback(() => {
    if (!stats || bins.length === 0) {
      toast.error('Enter some scores first.')
      return
    }
    const header = 'Statistic,Value\n'
    const statLines = Object.entries(stats)
      .map(([k, v]) => `${k},${v}\n`)
      .join('')
    const binHeader = 'Bin,Count\n'
    const binLines = bins.map((b) => `${b.label},${b.count}\n`).join('')
    const csv = header + statLines + '\n' + binHeader + binLines
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'grade-distribution.csv')
  }, [stats, bins])

  const copyStats = useCallback(() => {
    if (!stats) {
      toast.error('Enter some scores first.')
      return
    }
    const lines = Object.entries(stats).map(([k, v]) => `${k}: ${v}`)
    copyWithFeedback(lines.join('\n'))
  }, [stats])

  const maxCount = Math.max(1, ...bins.map((b) => b.count))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All statistics are computed in this tab. Your scores never leave your device." />
      <div className="space-y-2">
        <Label htmlFor="scores">Scores (one per line or comma-separated)</Label>
        <Textarea
          id="scores"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="85, 92, 67, 78, 88, ..."
          className="min-h-32 font-mono"
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="bin-size">Bin size</Label>
          <Select
            value={String(settings.binSize)}
            onValueChange={(v) => set({ binSize: Number(v) })}
          >
            <SelectTrigger id="bin-size" className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[5, 10, 20, 50].map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="min-h-11" onClick={copyStats} disabled={!stats}>
            Copy stats
          </Button>
          <Button className="min-h-11" onClick={downloadCsv} disabled={!stats}>
            Download CSV
          </Button>
          <TwoStepClear question="Erase all scores?" onErase={() => setText('')} />
        </div>
      </div>
      {values.length === 0 && text.trim() !== '' && (
        <p className="text-sm text-muted-foreground">No valid numbers found.</p>
      )}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <h3 className="mb-2 text-sm font-semibold">Summary statistics</h3>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              {Object.entries(stats).map(([key, value]) => (
                <div key={key} className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="font-mono">{typeof value === 'number' ? value.toFixed(2) : value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-lg border p-4">
            <h3 className="mb-2 text-sm font-semibold">Histogram</h3>
            <div className="flex h-40 items-end gap-1">
              {bins.map((bin) => (
                <div key={bin.label} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-primary"
                    style={{ height: `${(bin.count / maxCount) * 100}%`, minHeight: bin.count > 0 ? '4px' : '0' }}
                    title={`${bin.label}: ${bin.count}`}
                  />
                  <span className="text-[10px] text-muted-foreground">{bin.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {bins.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left font-medium">Bin</th>
                <th className="text-right font-medium">Count</th>
              </tr>
            </thead>
            <tbody>
              {bins.map((bin) => (
                <tr key={bin.label} className="border-b">
                  <td className="py-1">{bin.label}</td>
                  <td className="text-right font-mono">{bin.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
