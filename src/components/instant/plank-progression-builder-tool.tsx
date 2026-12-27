'use client'

// Plank Progression Builder — creates a 4-week progressive plank plan from a
// starting hold time to a goal, with rest intervals and variation days.
// All math runs in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { start: 30, goal: 60, rest: 30 }

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function buildPlan(start: number, goal: number, rest: number) {
  const diff = goal - start
  const weekly = [0.15, 0.3, 0.5, 1]
  const days: { week: number; day: number; hold: number; rest: number; variation?: string }[] = []
  for (let w = 0; w < 4; w++) {
    for (let d = 0; d < 7; d++) {
      const progress = (w * 7 + d) / 28
      const hold = Math.round((start + diff * progress * weekly[w]) / 5) * 5
      const isVariation = d === 2 || d === 5
      days.push({
        week: w + 1,
        day: d + 1,
        hold,
        rest,
        variation: isVariation ? (d === 2 ? 'Side' : 'Reverse') : undefined,
      })
    }
  }
  return days
}

export function PlankProgressionBuilderTool() {
  const [settings, set] = useToolSettings('plank-progression-builder', DEFAULTS)
  const [startInput, setStartInput] = useState(String(settings.start))
  const [goalInput, setGoalInput] = useState(String(settings.goal))
  const [restInput, setRestInput] = useState(String(settings.rest))

  const plan = useMemo(() => {
    const start = parseInt(startInput, 10)
    const goal = parseInt(goalInput, 10)
    const rest = parseInt(restInput, 10)
    if (isNaN(start) || isNaN(goal) || isNaN(rest)) return []
    return buildPlan(start, goal, rest)
  }, [startInput, goalInput, restInput])

  const run = useCallback(() => {
    const start = parseInt(startInput, 10)
    const goal = parseInt(goalInput, 10)
    const rest = parseInt(restInput, 10)
    if (isNaN(start) || start < 5 || start > 300) {
      toast.error('Enter a starting hold time between 5 and 300 seconds.')
      return
    }
    if (isNaN(goal) || goal <= start || goal > 600) {
      toast.error('Goal must be greater than your starting time and max 600 seconds.')
      return
    }
    if (isNaN(rest) || rest < 10 || rest > 120) {
      toast.error('Rest interval must be between 10 and 120 seconds.')
      return
    }
    set({ start, goal, rest })
    toast.success('Plan generated — scroll to see your 4-week chart.')
  }, [startInput, goalInput, restInput, set])

  const download = useCallback(() => {
    if (!plan.length) return
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 900
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 800, 900)
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText('Plank Progression Plan', 40, 50)
    ctx.font = '16px sans-serif'
    ctx.fillText(`Start: ${plan[0].hold}s → Goal: ${plan[plan.length - 1].hold}s`, 40, 80)
    ctx.font = '14px sans-serif'
    let y = 120
    for (let w = 0; w < 4; w++) {
      ctx.fillStyle = '#1d4ed8'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText(`Week ${w + 1}`, 40, y)
      y += 25
      ctx.fillStyle = '#111827'
      ctx.font = '14px sans-serif'
      for (let d = 0; d < 7; d++) {
        const entry = plan[w * 7 + d]
        ctx.fillText(
          `${WEEKDAYS[d]}: ${entry.hold}s hold, ${entry.rest}s rest${entry.variation ? ` (${entry.variation})` : ''}`,
          60,
          y,
        )
        y += 22
      }
      y += 15
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'plank-plan.png')
    }, 'image/png')
  }, [plan])

  const copyPlan = useCallback(() => {
    if (!plan.length) return
    const text = plan
      .map((p) => `Week ${p.week} ${WEEKDAYS[p.day - 1]}: ${p.hold}s hold, ${p.rest}s rest${p.variation ? ` (${p.variation})` : ''}`)
      .join('\n')
    copyWithFeedback(text)
  }, [plan])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your plank times are calculated in this tab and never leave your device." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="start">Start hold (seconds)</Label>
          <Input id="start" type="number" min={5} max={300} value={startInput} onChange={(e) => setStartInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="goal">Goal hold (seconds)</Label>
          <Input id="goal" type="number" min={5} max={600} value={goalInput} onChange={(e) => setGoalInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rest">Rest interval (seconds)</Label>
          <Input id="rest" type="number" min={10} max={120} value={restInput} onChange={(e) => setRestInput(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate Plan</Button>
      {plan.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download PNG</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyPlan}>Copy Plan</Button>
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted">
                  <th className="p-3 text-left font-medium">Week</th>
                  {WEEKDAYS.map((d) => (
                    <th key={d} className="p-3 text-left font-medium">{d}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4].map((w) => (
                  <tr key={w} className="border-b">
                    <td className="p-3 font-medium">Week {w}</td>
                    {WEEKDAYS.map((_, d) => {
                      const entry = plan[(w - 1) * 7 + d]
                      return (
                        <td key={d} className="p-3 align-top">
                          <div className="flex items-center gap-2">
                            <input type="checkbox" className="size-4" aria-label={`Week ${w} ${WEEKDAYS[d]} complete`} />
                            <div>
                              <div className="font-medium">{entry.hold}s hold</div>
                              <div className="text-xs text-muted-foreground">{entry.rest}s rest</div>
                              {entry.variation && <div className="text-xs text-blue-600">{entry.variation}</div>}
                            </div>
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
