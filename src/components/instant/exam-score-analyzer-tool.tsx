'use client'

// Exam Score Analyzer — computes descriptive statistics (highest, lowest,
// range, quartiles, mean, median) plus pass rate and a histogram from a
// pasted list of scores. All math happens in this tab with plain JS.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { passScore: 60 }

function quartile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return (sorted[lo] + sorted[hi]) / 2
}

export function ExamScoreAnalyzerTool() {
  const [text, setText] = useState('')
  const [result, setResult] = useState<null | {
    scores: number[]
    sorted: number[]
    ignored: string[]
    min: number
    max: number
    range: number
    mean: number
    median: number
    q1: number
    q3: number
    iqr: number
    passScore: number
    passRate: number
    belowCount: number
    bins: { label: string; count: number }[]
  }>(null)
  const [settings, set] = useToolSettings('exam-score-analyzer', DEFAULTS)

  const run = useCallback(() => {
    const lines = text.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean)
    const scores: number[] = []
    const ignored: string[] = []
    for (const line of lines) {
      const n = Number(line)
      if (!Number.isFinite(n) || n < 0) ignored.push(line)
      else scores.push(n)
    }
    if (scores.length === 0) {
      toast.error('No valid scores found. Enter numbers one per line.')
      return
    }
    const sorted = [...scores].sort((a, b) => a - b)
    const sum = scores.reduce((a, b) => a + b, 0)
    const min = sorted[0]
    const max = sorted[sorted.length - 1]
    const mean = sum / scores.length
    const median = quartile(sorted, 0.5)
    const q1 = quartile(sorted, 0.25)
    const q3 = quartile(sorted, 0.75)
    const belowCount = scores.filter((s) => s < settings.passScore).length
    const passRate = ((scores.length - belowCount) / scores.length) * 100
    const binCount = Math.min(10, Math.max(5, Math.ceil(Math.sqrt(scores.length))))
    const binWidth = (max - min) / binCount || 1
    const bins = Array.from({ length: binCount }, (_, i) => {
      const start = min + i * binWidth
      const end = i === binCount - 1 ? max + 0.001 : min + (i + 1) * binWidth
      return { label: `${Math.round(start)}–${Math.round(end)}`, count: scores.filter((s) => s >= start && s < end).length }
    })
    setResult({ scores, sorted, ignored, min, max, range: max - min, mean, median, q1, q3, iqr: q3 - q1, passScore: settings.passScore, passRate, belowCount, bins })
  }, [text, settings.passScore])

  const summaryText = result ? `Exam Score Summary\nScores analyzed: ${result.scores.length}\nHighest: ${result.max}\nLowest: ${result.min}\nRange: ${result.range}\nMean: ${result.mean.toFixed(2)}\nMedian: ${result.median.toFixed(2)}\nQ1: ${result.q1.toFixed(2)}\nQ3: ${result.q3.toFixed(2)}\nIQR: ${result.iqr.toFixed(2)}\nPass score: ${result.passScore}\nPass rate: ${result.passRate.toFixed(1)}%\nBelow pass: ${result.belowCount}` : ''

  const maxBin = result ? Math.max(...result.bins.map((b) => b.count), 1) : 1

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your scores are analyzed in this tab — nothing leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="scores">Exam scores (one per line, comma, or semicolon)</Label>
        <Textarea
          id="scores"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="85\n72\n91\n64\n58"
          className="min-h-32"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pass">Passing score</Label>
        <Input
          id="pass"
          type="number"
          min={0}
          value={settings.passScore}
          onChange={(e) => set({ passScore: Number(e.target.value) || 0 })}
          className="min-h-11 max-w-40"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Analyze</Button>
      {result && (
        <div className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">Highest: {result.max}</Badge>
                <Badge variant="secondary">Lowest: {result.min}</Badge>
                <Badge variant="secondary">Range: {result.range}</Badge>
                <Badge variant="secondary">Mean: {result.mean.toFixed(2)}</Badge>
                <Badge variant="secondary">Median: {result.median.toFixed(2)}</Badge>
                <Badge variant="secondary">Q1: {result.q1.toFixed(2)}</Badge>
                <Badge variant="secondary">Q3: {result.q3.toFixed(2)}</Badge>
                <Badge variant="secondary">IQR: {result.iqr.toFixed(2)}</Badge>
                <Badge variant="secondary">Pass rate: {result.passRate.toFixed(1)}%</Badge>
                <Badge variant={result.belowCount > 0 ? 'destructive' : 'secondary'}>Below {result.passScore}: {result.belowCount}</Badge>
              </div>
              {result.ignored.length > 0 && (
                <p className="text-sm text-muted-foreground">Ignored {result.ignored.length} non-numeric value{result.ignored.length > 1 ? 's' : ''}: {result.ignored.join(', ')}</p>
              )}
            </CardContent>
          </Card>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Histogram</h3>
            <svg viewBox="0 0 400 160" className="w-full rounded-md border bg-background" role="img" aria-label="Score histogram">
              {result.bins.map((bin, i) => {
                const h = (bin.count / maxBin) * 120
                const x = i * (400 / result.bins.length) + 4
                const w = (400 / result.bins.length) - 8
                return (
                  <g key={i}>
                    <rect x={x} y={140 - h} width={w} height={h} fill="hsl(var(--primary))" rx="2" />
                    <text x={x + w / 2} y={154} textAnchor="middle" fontSize="9" fill="hsl(var(--muted-foreground))">{bin.label}</text>
                  </g>
                )
              })}
            </svg>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(summaryText)}>Copy summary</Button>
          </div>
        </div>
      )}
    </div>
  )
}
