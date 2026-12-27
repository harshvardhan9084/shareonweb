'use client'

// Exam Score Distribution Plot — builds a histogram with Sturges' bin sizing,
// summary stats, and a color-coded pass threshold. Everything runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { threshold: 60, binCount: 'auto' }

export function ExamScoreDistributionPlotTool() {
  const [raw, setRaw] = useState('')
  const [pass, setPass] = useState(60)
  const [binMode, setBinMode] = useState('auto')
  const [settings, set] = useToolSettings('exam-score-distribution-plot', DEFAULTS)

  const parseScores = useCallback((text: string): { scores: number[], warnings: string[] } => {
    const nums = text.split(/[,\n;]+/).map(s => s.trim()).filter(Boolean).map(Number)
    const warnings: string[] = []
    const scores = nums.filter(n => {
      if (Number.isNaN(n)) return false
      if (n < 0 || n > 100) warnings.push(`${n} is outside 0–100`)
      return true
    })
    return { scores, warnings }
  }, [])

  const parsed = useMemo(() => parseScores(raw), [raw, parseScores])
  const { scores, warnings } = parsed

  const stats = useMemo(() => {
    if (scores.length === 0) return null
    const sorted = [...scores].sort((a, b) => a - b)
    const sum = sorted.reduce((a, b) => a + b, 0)
    const mean = sum / sorted.length
    const median = sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)]
    const variance = sorted.reduce((a, b) => a + (b - mean) ** 2, 0) / sorted.length
    const stddev = Math.sqrt(variance)
    return { mean, median, stddev, min: sorted[0], max: sorted[sorted.length - 1], count: sorted.length }
  }, [scores])

  const binCount = useMemo(() => {
    if (binMode === 'auto') return Math.max(1, Math.ceil(Math.log2(scores.length) + 1))
    const n = parseInt(binMode, 10)
    return Number.isFinite(n) && n > 0 ? n : 10
  }, [scores.length, binMode])

  const bins = useMemo(() => {
    if (scores.length < 3 || !stats) return []
    const min = Math.min(0, stats.min)
    const max = Math.max(100, stats.max)
    const width = (max - min) / binCount
    const arr = Array.from({ length: binCount }, (_, i) => ({
      start: min + i * width,
      end: min + (i + 1) * width,
      count: 0,
    }))
    scores.forEach(s => {
      const idx = Math.min(binCount - 1, Math.floor((s - min) / width))
      arr[idx].count += 1
    })
    return arr
  }, [scores, binCount, stats])

  const statsText = useMemo(() => {
    if (!stats) return ''
    return `Count: ${stats.count}\nMean: ${stats.mean.toFixed(2)}\nMedian: ${stats.median.toFixed(2)}\nStd Dev: ${stats.stddev.toFixed(2)}\nMin: ${stats.min}\nMax: ${stats.max}\nPass threshold: ${pass}`
  }, [stats, pass])

  const downloadPng = useCallback(() => {
    if (bins.length === 0 || !stats) {
      toast.error('Need at least 3 scores to draw the histogram.')
      return
    }
    const canvas = document.createElement('canvas')
    const width = 800
    const height = 450
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = '#111'
    ctx.font = '16px sans-serif'
    ctx.fillText('Exam Score Distribution', 20, 30)
    ctx.font = '12px sans-serif'
    ctx.fillText(`Mean ${stats.mean.toFixed(1)} · Median ${stats.median.toFixed(1)} · SD ${stats.stddev.toFixed(1)}`, 20, 52)

    const padL = 50, padR = 20, padT = 70, padB = 40
    const chartW = width - padL - padR
    const chartH = height - padT - padB
    const maxCount = Math.max(...bins.map(b => b.count), 1)

    bins.forEach((b, i) => {
      const x = padL + (chartW / bins.length) * i
      const w = chartW / bins.length - 2
      const h = (b.count / maxCount) * chartH
      const y = padT + chartH - h
      const isPass = b.start >= pass
      ctx.fillStyle = isPass ? '#16a34a' : '#dc2626'
      ctx.fillRect(x, y, w, h)
      ctx.strokeStyle = '#fff'
      ctx.strokeRect(x, y, w, h)
      ctx.fillStyle = '#444'
      ctx.font = '10px sans-serif'
      ctx.fillText(String(b.count), x + w / 2 - 4, y - 5)
      if (i % 2 === 0 || bins.length <= 10) {
        ctx.fillText(b.start.toFixed(0), x, height - 15)
      }
    })

    ctx.strokeStyle = '#999'
    ctx.beginPath()
    ctx.moveTo(padL, padT + chartH)
    ctx.lineTo(width - padR, padT + chartH)
    ctx.stroke()

    ctx.fillStyle = '#111'
    ctx.fillText(`Pass threshold: ${pass}`, padL, height - 5)

    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'score-distribution.png')
    }, 'image/png')
  }, [bins, stats, pass])

  const run = useCallback(() => {
    if (scores.length === 0) {
      toast.error('Enter at least one score.')
      return
    }
    warnings.forEach(w => toast.warning(w))
    if (scores.length < 3) toast.info('Fewer than 3 scores — stats shown, histogram disabled.')
  }, [scores.length, warnings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Scores are parsed in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="scores">Scores (one per line or comma-separated)</Label>
        <textarea
          id="scores"
          value={raw}
          onChange={e => setRaw(e.target.value)}
          placeholder="78, 85, 92, 61, 74, ..."
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
        />
      </div>
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="threshold">Pass threshold</Label>
          <Input
            id="threshold"
            type="number"
            min={0}
            max={100}
            value={pass}
            onChange={e => setPass(Number(e.target.value))}
            className="min-h-11 w-28"
          />
        </div>
        <div className="space-y-2">
          <Label>Bins</Label>
          <Select value={binMode} onValueChange={setBinMode}>
            <SelectTrigger className="min-h-11 w-40" id="bins">
              <SelectValue placeholder="Auto" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto (Sturges)</SelectItem>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="15">15</SelectItem>
              <SelectItem value="20">20</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11">Analyze</Button>
        <TwoStepClear
          question="Clear all scores and settings?"
          onErase={() => { setRaw(''); setPass(60); setBinMode('auto'); set({ threshold: 60, binCount: 'auto' }) }}
        />
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-md border p-4">
            <h3 className="mb-2 text-sm font-semibold">Summary</h3>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-muted-foreground">Count</dt><dd>{stats.count}</dd>
              <dt className="text-muted-foreground">Mean</dt><dd>{stats.mean.toFixed(2)}</dd>
              <dt className="text-muted-foreground">Median</dt><dd>{stats.median.toFixed(2)}</dd>
              <dt className="text-muted-foreground">Std Dev</dt><dd>{stats.stddev.toFixed(2)}</dd>
              <dt className="text-muted-foreground">Min</dt><dd>{stats.min}</dd>
              <dt className="text-muted-foreground">Max</dt><dd>{stats.max}</dd>
            </dl>
            <div className="mt-3 flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(statsText)}>Copy stats</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
            </div>
          </div>
          <div className="rounded-md border p-4">
            <h3 className="mb-2 text-sm font-semibold">Histogram</h3>
            {bins.length === 0 ? (
              <p className="text-sm text-muted-foreground">Need at least 3 scores to draw the histogram.</p>
            ) : (
              <div className="flex h-40 items-end gap-0.5">
                {bins.map((b, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t"
                    style={{
                      height: `${(b.count / Math.max(...bins.map(x => x.count))) * 100}%`,
                      backgroundColor: b.start >= pass ? '#16a34a' : '#dc2626',
                      minHeight: '4px',
                    }}
                    title={`${b.start.toFixed(0)}–${b.end.toFixed(0)}: ${b.count}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}