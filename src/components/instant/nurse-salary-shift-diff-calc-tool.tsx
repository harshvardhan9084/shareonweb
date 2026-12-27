'use client'

// Nurse Salary Shift Differential Calculator — computes effective hourly rate and
// differential pay from base salary and shift differential inputs.
// All calculations happen locally in the browser; nothing is uploaded.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  baseSalary: '78000',
  weeklyHours: '36',
  diffRate: '4.50',
  diffHours: '36'
}

const PAY_PERIODS = 26

export function NurseSalaryShiftDiffCalcTool() {
  const [settings, set] = useToolSettings('nurse-salary-shift-diff-calc', DEFAULTS)
  const [baseSalary, setBaseSalary] = useState(settings.baseSalary)
  const [weeklyHours, setWeeklyHours] = useState(settings.weeklyHours)
  const [diffRate, setDiffRate] = useState(settings.diffRate)
  const [diffHours, setDiffHours] = useState(settings.diffHours)

  const result = useMemo(() => {
    const base = parseFloat(baseSalary)
    const hours = parseFloat(weeklyHours)
    const rate = parseFloat(diffRate)
    const dHours = parseFloat(diffHours)
    if (!base || !hours || base <= 0 || hours <= 0) return null
    const annualHours = hours * 52
    const hourlyRate = base / annualHours
    const diffPerPeriod = (rate > 0 ? rate : 0) * (dHours > 0 ? dHours : 0)
    const annualDiff = diffPerPeriod * PAY_PERIODS
    const annualTotal = base + annualDiff
    return { hourlyRate, diffPerPeriod, annualDiff, annualTotal, base, annualHours }
  }, [baseSalary, weeklyHours, diffRate, diffHours])

  const handleCopy = async () => {
    if (!result) return
    const text = `Nurse Shift Differential Summary\nBase Annual Salary: $${result.base.toFixed(2)}\nEffective Hourly Rate: $${result.hourlyRate.toFixed(2)}\nDifferential Pay per Pay Period: $${result.diffPerPeriod.toFixed(2)}\nAnnual Differential Pay: $${result.annualDiff.toFixed(2)}\nProjected Annual Total: $${result.annualTotal.toFixed(2)}`
    await copyWithFeedback(text)
  }

  const handleClear = () => {
    setBaseSalary('')
    setWeeklyHours('')
    setDiffRate('')
    setDiffHours('')
  }

  const maxBar = result ? Math.max(result.base, result.annualTotal) : 1

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations run in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="base-salary">Base Annual Salary ($)</Label>
          <Input
            id="base-salary"
            type="number"
            min="0"
            step="100"
            value={baseSalary}
            onChange={(e) => setBaseSalary(e.target.value)}
            className="min-h-11"
            placeholder="78000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weekly-hours">Average Hours per Week</Label>
          <Input
            id="weekly-hours"
            type="number"
            min="0"
            step="0.5"
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(e.target.value)}
            className="min-h-11"
            placeholder="36"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="diff-rate">Shift Differential per Hour ($)</Label>
          <Input
            id="diff-rate"
            type="number"
            min="0"
            step="0.25"
            value={diffRate}
            onChange={(e) => setDiffRate(e.target.value)}
            className="min-h-11"
            placeholder="4.50"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="diff-hours">Differential Hours per Pay Period</Label>
          <Input
            id="diff-hours"
            type="number"
            min="0"
            step="1"
            value={diffHours}
            onChange={(e) => setDiffHours(e.target.value)}
            className="min-h-11"
            placeholder="36"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} disabled={!result} className="min-h-11">
          Copy Summary
        </Button>
        <TwoStepClear
          question="Clear all inputs?"
          onErase={handleClear}
        />
      </div>
      {result ? (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-sm text-muted-foreground">Effective Hourly Rate</p>
                <p className="text-2xl font-bold">${result.hourlyRate.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Differential Pay per Pay Period</p>
                <p className="text-2xl font-bold text-primary">+${result.diffPerPeriod.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Annual Differential Pay</p>
                <p className="text-2xl font-bold text-primary">+${result.annualDiff.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Projected Annual Total</p>
                <p className="text-2xl font-bold">${result.annualTotal.toFixed(2)}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <h3 className="mb-3 font-semibold">Base vs Differential-Adjusted Pay</h3>
            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-sm">
                  <span>Base Annual</span>
                  <span className="font-medium">${result.base.toFixed(0)}</span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(result.base / maxBar) * 100}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-sm">
                  <span>With Differential</span>
                  <span className="font-medium">${result.annualTotal.toFixed(0)}</span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${(result.annualTotal / maxBar) * 100}%` }}
                  />
                </div>
              </div>
            </div>
            <Badge className="mt-4" variant="secondary">
              +{((result.annualDiff / result.base) * 100).toFixed(1)}% annual increase
            </Badge>
          </Card>
        </div>
      ) : (
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">
            Enter a positive base salary and weekly hours to see your results.
          </p>
        </Card>
      )}
    </div>
  )
}