'use client'

// Weather Gap Histogram — parses pasted weather event dates, computes gaps
// between consecutive events, and renders an SVG histogram of the gap
// distribution with crop-specific dry risk. All processing happens in the
// browser via plain Date and Canvas-free SVG math. No data leaves the tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  interval: 30,
  crop: 'maize'
}

const CROPS: Record<string, { name: string; threshold: number; note: string }> = {
  maize: { name: 'Maize', threshold: 14, note: 'Needs rain every ~2 weeks.' },
  wheat: { name: 'Wheat', threshold: 21, note: 'Tolerates up to 3 weeks dry.' },
  rice: { name: 'Rice', threshold: 7, note: 'Needs water almost daily.' },
  potato: { name: 'Potato', threshold: 12, note: 'Sensitive to long dry spells.' },
  tomato: { name: 'Tomato', threshold: 10, note: 'Water stress reduces yield.' },
  soybean: { name: 'Soybean', threshold: 18, note: 'Moderate drought tolerance.' }
}

function parseDates(text: string): Date[] {
  const lines = text.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean)
  const out: Date[] = []
  for (const line of lines) {
    const d = new Date(line)
    if (!isNaN(d.getTime())) out.push(d)
  }
  return out
}

function computeGaps(dates: Date[]): number[] {
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime())
  const gaps: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const diffDays = Math.round((sorted[i].getTime() - sorted[i-1].getTime()) / 86400000)
    if (diffDays > 0) gaps.push(diffDays)
  }
  return gaps
}

function buildHistogram(gaps: number[], interval: number): { bucket: number; count: number }[] {
  const maxBucket = Math.max(...gaps, interval)
  const buckets: { bucket: number; count: number }[] = []
  for (let b = 1; b <= maxBucket; b += interval) {
    const count = gaps.filter(g => g >= b && g < b + interval).length
    buckets.push({ bucket: b, count })
  }
  return buckets
}

function RiskEstimate({ gaps, threshold }: { gaps: number[]; threshold: number }) {
  const risk = useMemo(() => {
    if (gaps.length === 0) return 0
    const risky = gaps.filter(g => g > threshold).length
    return Math.round((risky / gaps.length) * 100)
  }, [gaps, threshold])

  return (
    <div className="rounded-md border p-3">
      <p className="text-sm font-medium">Dry risk estimate</p>
      <p className="text-2xl font-bold">{risk}%</p>
      <p className="text-xs text-muted-foreground">of gaps exceed {threshold} days</p>
    </div>
  )
}

function HistogramChart({ data, longestGap }: { data: { bucket: number; count: number }[]; longestGap: number }) {
  const width = 600
  const height = 200
  const maxCount = Math.max(...data.map(d => d.count), 1)
  const barWidth = (width - 40) / data.length

  return (
    <svg id="gap-histogram-svg" viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" aria-label="Histogram of gap lengths">
      {data.map((d, i) => {
        const barHeight = (d.count / maxCount) * (height - 40)
        const isLongest = d.bucket <= longestGap && longestGap < d.bucket + 30
        return (
          <g key={i}>
            <rect
              x={20 + i * barWidth}
              y={height - 20 - barHeight}
              width={barWidth - 4}
              height={barHeight}
              fill={isLongest ? '#f59e0b' : '#3b82f6'}
              rx="2"
            />
            <text
              x={20 + i * barWidth + (barWidth - 4) / 2}
              y={height - 8}
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
            >
              {d.bucket}
            </text>
          </g>
        )
      })}
      <line x1="20" y1={height - 20} x2={width - 20} y2={height - 20} stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

export function WeatherGapHistogramTool() {
  const [input, setInput] = useState('')
  const [gaps, setGaps] = useState<number[]>([])
  const [settings, set] = useToolSettings('weather-gap-histogram', DEFAULTS)

  const run = useCallback(() => {
    const parsed = parseDates(input)
    if (parsed.length < 2) {
      toast.error('Paste at least two valid dates.')
      return
    }
    const g = computeGaps(parsed)
    if (g.length === 0) {
      toast.error('No positive gaps found — check your dates.')
      return
    }
    setGaps(g)
  }, [input])

  const histogram = useMemo(() => buildHistogram(gaps, settings.interval), [gaps, settings.interval])
  const longestGap = gaps.length > 0 ? Math.max(...gaps) : 0
  const crop = CROPS[settings.crop]

  const tableData = gaps.map((g, i) => ({ index: i + 1, days: g }))

  const downloadTable = useCallback(() => {
    const csv = 'gap_index,days\n' + tableData.map(d => `${d.index},${d.days}`).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('weather-gaps.csv', 'weather-gaps.csv'))
  }, [tableData])

  const downloadChart = useCallback(() => {
    const svgEl = document.getElementById('gap-histogram-svg')
    if (!svgEl) return
    const svgData = new XMLSerializer().serializeToString(svgEl)
    const blob = new Blob([svgData], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename('gap-histogram.svg', 'gap-histogram.svg'))
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All date parsing, gap math, and chart rendering happen in this tab." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="dates-input">Weather event dates (one per line, e.g. 2024-01-15)</Label>
          <textarea
            id="dates-input"
            className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
            placeholder="2024-01-15\n2024-02-02\n2024-03-10"
            value={input}
            onChange={e => setInput(e.target.value)}
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="interval-select">Interval length (days)</Label>
            <Select value={String(settings.interval)} onValueChange={v => set({ interval: Number(v) })}>
              <SelectTrigger id="interval-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select interval" />
              </SelectTrigger>
              <SelectContent>
                {[7, 14, 30, 60, 90].map(i => (
                  <SelectItem key={i} value={String(i)}>{i} days</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="crop-select">Crop</Label>
            <Select value={settings.crop} onValueChange={v => set({ crop: v })}>
              <SelectTrigger id="crop-select" className="min-h-11 w-full">
                <SelectValue placeholder="Select crop" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CROPS).map(([key, val]) => (
                  <SelectItem key={key} value={key}>{val.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={run} className="min-h-11 w-full">Analyze gaps</Button>
        </div>
      </div>

      {gaps.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Total gaps</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{gaps.length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Longest gap</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{longestGap} days</p>
              </CardContent>
            </Card>
            <RiskEstimate gaps={gaps} threshold={crop.threshold} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Gap distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <HistogramChart data={histogram} longestGap={longestGap} />
              <p className="mt-2 text-xs text-muted-foreground">
                Longest gap highlighted in amber. Buckets show {settings.interval}-day intervals.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Raw gap data</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-48 overflow-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-3 py-2 text-left">#</th>
                      <th className="px-3 py-2 text-left">Days between events</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableData.slice(0, 100).map(d => (
                      <tr key={d.index} className="border-t">
                        <td className="px-3 py-1">{d.index}</td>
                        <td className="px-3 py-1">{d.days}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(JSON.stringify(tableData))}>
                  Copy table
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={downloadTable}>
                  Download CSV
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={downloadChart}>
                  Download SVG
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}