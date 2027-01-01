'use client'

// Gradebook Average Calculator — computes a weighted average from per-category
// scores and the score needed on a final to reach a target. All math happens
// in this tab with plain browser APIs; nothing leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  categoryCount: 3,
  weight1: 20,
  weight2: 30,
  weight3: 50,
  scores1: '',
  scores2: '',
  scores3: '',
  target: 90,
}

export function GradebookAverageCalculatorTool() {
  const [settings, set] = useToolSettings('gradebook-average-calculator', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const maxCategories = 6
  const catCount = Math.max(1, Math.min(maxCategories, Number(settings.categoryCount) || 1))

  // Parse a comma/space separated list of scores; ignore non-numeric tokens.
  const parseScores = (raw: string): number[] =>
    typeof raw === 'string' ? raw.split(/[,\s]+/).map(s => parseFloat(s)).filter(n => !Number.isNaN(n) && n >= 0 && n <= 100) : []

  const { weightedAverage, totalWeight, categoryRows } = useMemo(() => {
    const rows: { label: string; weight: number; avg: number; count: number }[] = []
    let sumWeighted = 0
    let sumWeight = 0
    for (let i = 1; i <= catCount; i++) {
      const weight = Math.max(0, Number(settings[`weight${i}`]) || 0)
      const scores = parseScores(settings[`scores${i}`] || '')
      if (scores.length === 0) continue
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length
      rows.push({ label: `Category ${i}`, weight, avg, count: scores.length })
      sumWeighted += avg * weight
      sumWeight += weight
    }
    const weightedAverage = sumWeight > 0 ? sumWeighted / sumWeight : null
    return { weightedAverage, totalWeight: sumWeight, categoryRows: rows }
  }, [settings, catCount])

  const neededFinal = useMemo(() => {
    const target = Number(settings.target)
    if (Number.isNaN(target) || weightedAverage === null || totalWeight >= 99.999) return null
    const remainingWeight = Math.max(0, 100 - totalWeight)
    if (remainingWeight === 0) return null
    return (target - weightedAverage * (totalWeight / 100)) / (remainingWeight / 100)
  }, [weightedAverage, totalWeight, settings.target])

  const copySummary = useCallback(() => {
    if (weightedAverage === null) {
      toast.error('Add at least one score to copy a summary.')
      return
    }
    const lines = [`Weighted average: ${weightedAverage.toFixed(2)}%`]
    categoryRows.forEach(r => lines.push(`${r.label}: ${r.avg.toFixed(2)}% (${r.count} scores, ${r.weight}%)`))
    if (neededFinal !== null) lines.push(`Needed on final: ${neededFinal.toFixed(2)}%`)
    copyWithFeedback(lines.join('\n')).then(ok => setCopied(ok))
  }, [weightedAverage, categoryRows, neededFinal])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All grade math happens right here in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="cat-count">Number of categories</Label>
        <Select value={String(catCount)} onValueChange={(v) => set({ categoryCount: Number(v) })}>
          <SelectTrigger id="cat-count" className="min-h-11 w-full sm:w-40">{catCount} categories</SelectTrigger>
          <SelectContent>
            {[1,2,3,4,5,6].map(n => (
              <SelectItem key={n} value={String(n)}>{n} category{n > 1 ? 'ies' : 'y'}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {Array.from({ length: catCount }, (_, i) => i + 1).map(n => (
        <div key={n} className="rounded-lg border bg-background p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor={`weight-${n}`}>Category {n} weight (%)</Label>
            <span className="text-xs text-muted-foreground">Scores used: {parseScores(settings[`scores${n}`] || '').length}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              id={`weight-${n}`}
              type="number"
              min={0}
              max={100}
              value={settings[`weight${n}`]}
              onChange={(e) => set({ [`weight${n}`]: Number(e.target.value) })}
              className="min-h-11"
            />
            <Input
              id={`scores-${n}`}
              placeholder="e.g. 85, 92, 78"
              value={settings[`scores${n}`]}
              onChange={(e) => set({ [`scores${n}`]: e.target.value })}
              className="min-h-11"
            />
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <TwoStepClear
          question="Clear all grade data?"
          onErase={() => set({ scores1: '', scores2: '', scores3: '', categoryCount: 3, weight1: 20, weight2: 30, weight3: 50, target: 90 })}
        />
      </div>

      {categoryRows.length > 0 && (
        <div className="rounded-lg border bg-background p-3 space-y-2">
          <h3 className="text-sm font-medium">Breakdown</h3>
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-1">Category</th>
                <th className="text-right py-1">Weight</th>
                <th className="text-right py-1">Average</th>
                <th className="text-right py-1">Scores</th>
              </tr>
            </thead>
            <tbody>
              {categoryRows.map(r => (
                <tr key={r.label} className="border-b last:border-0">
                  <td className="py-1">{r.label}</td>
                  <td className="text-right py-1">{r.weight}%</td>
                  <td className="text-right py-1">{r.avg.toFixed(2)}%</td>
                  <td className="text-right py-1">{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div className="text-sm font-medium">
            Weighted average: {weightedAverage !== null ? `${weightedAverage.toFixed(2)}%` : '—'}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="target">Target overall average (%)</Label>
        <Input
          id="target"
          type="number"
          min={0}
          max={100}
          value={settings.target}
          onChange={(e) => set({ target: Number(e.target.value) })}
          className="min-h-11 w-full sm:w-40"
        />
      </div>

      {neededFinal !== null && weightedAverage !== null && (
        <div className="rounded-lg border bg-background p-3">
          <p className="text-sm">
            To hit {settings.target}% overall, you need <strong>{neededFinal.toFixed(2)}%</strong> on the final.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Based on {totalWeight.toFixed(1)}% of your grade so far (missing entries ignored).
          </p>
        </div>
      )}

      <Button onClick={copySummary} className="min-h-11 w-full sm:w-auto">Copy summary</Button>
      {copied && <p className="text-xs text-muted-foreground">Copied to clipboard.</p>}
    </div>
  )
}