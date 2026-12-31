'use client'

// Listener Count Estimator — estimates a podcast's regular listener range
// from the last three episode downloads and an average rating, all on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { ep1: '', ep2: '', ep3: '', rating: '4.5' }

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

function estimateRange(d: [number, number, number], r: number): [number, number] {
  const avg = (d[0] + d[1] + d[2]) / 3
  const maxD = Math.max(...d)
  const minD = Math.min(...d)
  const spread = maxD - minD
  const low = clamp(Math.round(avg * (0.25 + r * 0.05) - spread * 0.2), 0, avg)
  const high = clamp(Math.round(avg * (0.6 + r * 0.08) + spread * 0.3), low, Math.round(avg * 2))
  return [low, high]
}

export function PodcastAudienceSizeEstimatorTool() {
  const [settings, set] = useToolSettings('podcast-audience-size-estimator', DEFAULTS)
  const [summary, setSummary] = useState('')

  const parseNum = (s: string) => {
    const n = Number(s)
    return Number.isFinite(n) && n >= 0 ? n : -1
  }

  const d1 = parseNum(settings.ep1)
  const d2 = parseNum(settings.ep2)
  const d3 = parseNum(settings.ep3)
  const rating = parseNum(settings.rating)

  const valid = d1 >= 0 && d2 >= 0 && d3 >= 0 && rating >= 0 && rating <= 5
  const [low, high] = useMemo(() => {
    if (!valid) return [0, 0]
    return estimateRange([d1, d2, d3], rating)
  }, [d1, d2, d3, rating, valid])

  const run = useCallback(() => {
    if (!valid) {
      setSummary('')
      toast.error('Enter valid downloads for all three episodes and a rating from 0 to 5.')
      return
    }
    const lines = [
      'Listener Count Estimate',
      `Episode 1 downloads: ${d1}`,
      `Episode 2 downloads: ${d2}`,
      `Episode 3 downloads: ${d3}`,
      `Average rating: ${rating}`,
      `Estimated regular listeners: ${low.toLocaleString()} – ${high.toLocaleString()}`,
    ]
    const text = lines.join('\n')
    setSummary(text)
    copyWithFeedback(text)
  }, [valid, d1, d2, d3, rating, low, high])

  const resetAll = useCallback(() => {
    set(DEFAULTS)
    setSummary('')
  }, [set])

  const inputRow = (label: string, key: 'ep1' | 'ep2' | 'ep3') => (
    <div className="flex items-center gap-3">
      <Label htmlFor={key} className="w-32 shrink-0 text-sm">{label}</Label>
      <Input
        id={key}
        type="number"
        min={0}
        step={1}
        placeholder="0"
        value={settings[key]}
        onChange={(e) => set({ [key]: e.target.value })}
        className="min-h-11 flex-1"
      />
    </div>
  )

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="space-y-3 rounded-lg border border-border p-4">
        <h3 className="text-sm font-medium">Last three episode downloads</h3>
        {inputRow('Episode 1', 'ep1')}
        {inputRow('Episode 2', 'ep2')}
        {inputRow('Episode 3', 'ep3')}
        <div className="flex items-center gap-3 pt-1">
          <Label htmlFor="rating" className="w-32 shrink-0 text-sm">Avg. rating</Label>
          <Input
            id="rating"
            type="number"
            min={0}
            max={5}
            step={0.1}
            placeholder="4.5"
            value={settings.rating}
            onChange={(e) => set({ rating: e.target.value })}
            className="min-h-11 flex-1"
          />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-muted/40 p-4">
        <p className="text-sm text-muted-foreground">Estimated regular listeners</p>
        <p className="mt-1 text-2xl font-semibold tabular-nums">
          {valid ? `${low.toLocaleString()} – ${high.toLocaleString()}` : '—'}
        </p>
        {valid && (
          <p className="mt-1 text-xs text-muted-foreground">
            Rough range based on a simple growth model from your three most recent episodes.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">
          <Copy className="mr-2 h-4 w-4" />
          Copy summary
        </Button>
        <TwoStepClear
          question="Clear all podcast audience inputs?"
          onErase={resetAll}
          confirmLabel="Clear all?"
          keepLabel="Keep"
          className="min-h-11 flex-1 sm:flex-none"
        />
      </div>

      {summary && (
        <pre className="max-h-48 overflow-y-auto rounded-md border border-border bg-background p-3 text-xs leading-relaxed whitespace-pre-wrap">
          {summary}
        </pre>
      )}
    </div>
  )
}