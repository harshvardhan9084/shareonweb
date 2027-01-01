'use client'

// Grade Distribution Chart — paste scores, see a histogram with mean, median,
// and standard deviation. Everything is computed in this browser tab using
// plain math and SVG rendering; no data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bucketSize: '10', maxScore: '' }

function parseScores(text: string): { scores: number[]; ignored: number } {
  const scores: number[] = []
  let ignored = 0
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    const n = Number(trimmed)
    if (Number.isFinite(n)) {
      scores.push(n)
    } else {
      ignored++
    }
  }
  return { scores, ignored }
}

function stats(scores: number[]) {
  const sorted = [...scores].sort((a, b) => a - b)
  const n = sorted.length
  const sum = sorted.reduce((a, b) => a + b, 0)
  const mean = sum / n
  const median =
    n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[(n - 1) / 2]
  const variance = sorted.reduce((a, b) => a + (b - mean) ** 2, 0) / n
  const stddev = Math.sqrt(variance)
  return { mean, median, stddev, count: n, min: sorted[0], max: sorted[n - 1] }
}

export function GradeDistributionChartTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('grade-distribution-chart', DEFAULTS)

  const bucketSize = Math.max(1, Number(settings.bucketSize) || 10)
  const maxScore = settings.maxScore.trim() ? Number(settings.maxScore) : null

  const { scores, ignored } = useMemo(() => parseScores(text), [text])

  const analysis = useMemo(() => {
    if (scores.length === 0) return null
    const s = stats(scores)
    const maxVal = maxScore ?? Math.max(s.max, 1)
    const bucketCount = Math.max(1, Math.ceil(maxVal / bucketSize))
    const buckets = Array.from({ length: bucketCount }, (_, i) => ({
      start: i * bucketSize,
      end: Math.min((i + 1) * bucketSize, maxVal),
      count: 0,
    }))
    for (const v of scores) {
      if (v < 0 || v > maxVal) continue
      const idx = Math.min(Math.floor(v / bucketSize), bucketCount - 1)
      buckets[idx].count++
    }
    return { s, buckets, maxVal }
  }, [scores, bucketSize, maxScore])

  const downloadSvg = useCallback(() => {
    if (!analysis) return
    const svg = document.querySelector('#grade-histogram')
    if (!svg) return
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' })
    downloadBlob(blob, 'grade-distribution.svg')
  }, [analysis])

  const handleCopyBuckets = useCallback(() => {
    if (!analysis) return
    const lines = analysis.buckets.map(
      (b) => `${b.start}-${b.end}: ${b.count}`
    )
    copyWithFeedback(lines.join('\n'))
  }, [analysis])

  const handleRun = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some scores first.')
      return
    }
    if (scores.length === 0) {
      toast.error('No valid numeric scores found.')
      return
    }
    if (ignored > 0) {
      toast.warning(`Ignored ${ignored} non-numeric line${ignored === 1 ? '' : 's'}.`)
    }
  }, [text, scores.length, ignored])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Scores are processed entirely in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="scores-input">Scores (one per line)</Label>
        <textarea
          id="scores-input"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder={'85\n92\n78\n100\n65'}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bucket-size">Bucket size</Label>
          <Select value={settings.bucketSize} onValueChange={(v) => set({ bucketSize: v })}>
            <SelectTrigger id="bucket-size" className="min-h-11 w-full">
              <SelectValue placeholder="Select bucket size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="25">25</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="max-score">Max score (optional)</Label>
          <Input
            id="max-score"
            type="number"
            min="1"
            placeholder="e.g. 100"
            value={settings.maxScore}
            onChange={(e) => set({ maxScore: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>
      {text && ignored > 0 && (
        <p className="text-sm text-muted-foreground">
          Ignored {ignored} non-numeric line{ignored === 1 ? '' : 's'}.
        </p>
      )}
      {text && scores.length === 0 && ignored > 0 && (
        <p className="text-sm text-destructive">No valid numeric scores found.</p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleRun} className="min-h-11 flex-1 sm:flex-none">
          Analyze
        </Button>
      </div>
      {analysis && (
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <svg
              id="grade-histogram"
              viewBox="0 0 600 300"
              className="h-auto w-full"
              role="img"
              aria-label="Histogram of score distribution"
              xmlns="http://www.w3.org/2000/svg"
            >
              {analysis.buckets.map((b, i) => {
                const maxCount = Math.max(...analysis.buckets.map((x) => x.count), 1)
                const barHeight = (b.count / maxCount) * 220
                const barWidth = 600 / analysis.buckets.length - 4
                const x = i * (600 / analysis.buckets.length) + 2
                const y = 260 - barHeight
                return (
                  <g key={i}>
                    <rect x={x} y={y} width={barWidth} height={barHeight} fill="#4f46e5" rx="2" />
                    <text x={x + barWidth / 2} y={280} textAnchor="middle" fontSize="10" fill="#6b7280">
                      {b.start}
                    </text>
                    <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fontSize="10" fill="#111827">
                      {b.count}
                    </text>
                  </g>
                )
              })}
              <line x1="0" y1="260" x2="600" y2="260" stroke="#9ca3af" strokeWidth="1" />
            </svg>
          </div>
          <div className="rounded-lg border p-4">
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 font-medium">Stat</th>
                  <th className="pb-2 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b"><td className="py-1.5">Count</td><td className="py-1.5 text-right">{analysis.s.count}</td></tr>
                <tr className="border-b"><td className="py-1.5">Mean</td><td className="py-1.5 text-right">{analysis.s.mean.toFixed(2)}</td></tr>
                <tr className="border-b"><td className="py-1.5">Median</td><td className="py-1.5 text-right">{analysis.s.median.toFixed(2)}</td></tr>
                <tr className="border-b"><td className="py-1.5">Std Dev</td><td className="py-1.5 text-right">{analysis.s.stddev.toFixed(2)}</td></tr>
                <tr className="border-b"><td className="py-1.5">Min</td><td className="py-1.5 text-right">{analysis.s.min}</td></tr>
                <tr><td className="py-1.5">Max</td><td className="py-1.5 text-right">{analysis.s.max}</td></tr>
              </tbody>
            </table>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={downloadSvg} className="min-h-11 flex-1 sm:flex-none">
              Download SVG
            </Button>
            <Button
              variant="outline"
              onClick={handleCopyBuckets}
              className="min-h-11 flex-1 sm:flex-none"
            >
              Copy Buckets
            </Button>
          </div>
        </div>
      )}
      {!analysis && text && scores.length === 0 && ignored === 0 && (
        <p className="text-sm text-muted-foreground">Paste scores to see the chart.</p>
      )}
    </div>
  )
}
