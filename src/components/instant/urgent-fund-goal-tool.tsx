'use client'

// Emergency Fund Goal — calculates a savings target from monthly expenses and
// coverage months, then shows progress and a timeline. All math stays in the tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  expenses: '3000',
  coverage: '6',
  current: '0',
  monthly: '500'
}

const COVERAGE_OPTIONS = ['3', '6', '9', '12', '18', '24']

type TimelinePoint = {
  month: number
  saved: number
}

type PlanRow = {
  month: number
  saved: number
  remaining: number
}

export function UrgentFundGoalTool() {
  const [settings, set] = useToolSettings('urgent-fund-goal', DEFAULTS)

  const expenses = parseFloat(settings.expenses) || 0
  const coverage = parseInt(settings.coverage) || 0
  const current = parseFloat(settings.current) || 0
  const monthly = parseFloat(settings.monthly) || 0

  const goal = expenses * coverage
  const remaining = Math.max(0, goal - current)
  const progressPct = goal > 0 ? Math.min(100, (current / goal) * 100) : 0
  const monthsToGoal = monthly > 0 ? Math.ceil(remaining / monthly) : Infinity

  const timeline = useMemo(() => {
    const points: TimelinePoint[] = []
    const maxMonths = Math.min(monthsToGoal === Infinity ? 24 : monthsToGoal, 60)
    for (let m = 0; m <= maxMonths; m++) {
      const saved = current + monthly * m
      points.push({ month: m, saved: Math.min(saved, goal) })
      if (saved >= goal) break
    }
    return points
  }, [current, monthly, goal, monthsToGoal])

  const planRows = useMemo(() => {
    const rows: PlanRow[] = []
    const maxMonths = Math.min(monthsToGoal === Infinity ? 24 : monthsToGoal, 60)
    for (let m = 1; m <= maxMonths; m++) {
      const saved = current + monthly * m
      rows.push({ month: m, saved: Math.min(saved, goal), remaining: Math.max(0, goal - saved) })
      if (saved >= goal) break
    }
    return rows
  }, [current, monthly, goal, monthsToGoal])

  const run = useCallback(() => {
    if (expenses <= 0) {
      toast.error('Enter your monthly expenses.')
      return
    }
    if (coverage <= 0) {
      toast.error('Pick a coverage period.')
      return
    }
    if (monthly <= 0) {
      toast.error('Enter a monthly savings amount.')
      return
    }
  }, [expenses, coverage, monthly])

  const handleCopy = useCallback(() => {
    const header = 'Month,Total Saved,Remaining\n'
    const body = planRows.map(r => `${r.month},${r.saved.toFixed(2)},${r.remaining.toFixed(2)}`).join('\n')
    copyWithFeedback(header + body)
  }, [planRows])

  const handleDownload = useCallback(() => {
    const header = 'Month,Total Saved,Remaining\n'
    const body = planRows.map(r => `${r.month},${r.saved.toFixed(2)},${r.remaining.toFixed(2)}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('emergency-fund-plan.csv', 'emergency-fund-plan.csv'))
  }, [planRows])

  const maxTimelineValue = Math.max(goal, ...timeline.map(t => t.saved), 1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your numbers are calculated only in this tab and never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="expenses">Monthly Expenses</Label>
          <Input
            id="expenses"
            type="number"
            min="0"
            step="50"
            value={settings.expenses}
            onChange={(e) => set({ expenses: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 3000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="coverage">Coverage Months</Label>
          <Select value={settings.coverage} onValueChange={(v) => set({ coverage: v })}>
            <SelectTrigger id="coverage" className="min-h-11 w-full">
              <SelectValue placeholder="Select months" />
            </SelectTrigger>
            <SelectContent>
              {COVERAGE_OPTIONS.map(opt => (
                <SelectItem key={opt} value={opt}>{opt} months</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="current">Current Savings</Label>
          <Input
            id="current"
            type="number"
            min="0"
            step="100"
            value={settings.current}
            onChange={(e) => set({ current: e.target.value })}
            className="min-h-11"
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthly">Monthly Savings</Label>
          <Input
            id="monthly"
            type="number"
            min="0"
            step="50"
            value={settings.monthly}
            onChange={(e) => set({ monthly: e.target.value })}
            className="min-h-11"
            placeholder="500"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={() => set({ expenses: DEFAULTS.expenses, coverage: DEFAULTS.coverage, current: DEFAULTS.current, monthly: DEFAULTS.monthly })}
        />
      </div>

      {goal > 0 && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Goal</p>
              <p className="text-xl font-semibold">{`$${goal.toLocaleString()}`}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Current</p>
              <p className="text-xl font-semibold">{`$${current.toLocaleString()}`}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{monthly > 0 ? 'Months to Goal' : 'Remaining'}</p>
              <p className="text-xl font-semibold">{monthly > 0 ? (monthsToGoal === Infinity ? '—' : monthsToGoal) : `$${remaining.toLocaleString()}`}</p>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>{progressPct.toFixed(0)}%</span>
            </div>
            <Progress value={progressPct} className="h-2" />
          </div>

          <div className="space-y-2">
            <p className="font-medium">Timeline</p>
            <div className="flex items-end gap-1 h-24">
              {timeline.map((point, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-t bg-primary/60"
                  style={{ height: `${Math.max(2, (point.saved / maxTimelineValue) * 100)}%` }}
                  title={`Month ${point.month}: $${point.saved.toLocaleString()}`}
                />
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Now</span>
              <span>Month {timeline.length - 1}</span>
            </div>
          </div>

          {planRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-medium">Savings Plan</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>Copy</Button>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>Download CSV</Button>
                </div>
              </div>
              <div className="max-h-64 overflow-auto rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Month</th>
                      <th className="px-3 py-2 text-right font-medium">Total Saved</th>
                      <th className="px-3 py-2 text-right font-medium">Remaining</th>
                    </tr>
                  </thead>
                  <tbody>
                    {planRows.map(row => (
                      <tr key={row.month} className="border-t">
                        <td className="px-3 py-2">{row.month}</td>
                        <td className="px-3 py-2 text-right">{`$${row.saved.toLocaleString()}`}</td>
                        <td className="px-3 py-2 text-right">{`$${row.remaining.toLocaleString()}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}