'use client'

// Lease Break-Even Analyzer — compares current vs new rent to find the month
// you break even on moving costs. All math happens in this tab; nothing is sent
// anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  currentRent: '1800',
  newRent: '1500',
  monthsLeft: '10',
  movingCosts: '1200',
  penalty: '800',
}

export function LeaseBreakEvenAnalyzerTool() {
  const [settings, set] = useToolSettings('lease-break-even-analyzer', DEFAULTS)
  const [result, setResult] = useState<{
    monthlySavings: number
    breakEvenMonth: number
    totalCost: number
    cumulativeCosts: number[]
    cumulativeSavings: number[]
    exceedsLease: boolean
  } | null>(null)

  const run = useCallback(() => {
    const current = parseFloat(settings.currentRent)
    const next = parseFloat(settings.newRent)
    const months = parseFloat(settings.monthsLeft)
    const upfront = parseFloat(settings.movingCosts) || 0
    const penalty = parseFloat(settings.penalty) || 0

    if (!current || current <= 0 || !next || next < 0 || !months || months <= 0) {
      toast.error('Enter valid rent amounts and months remaining.')
      return
    }

    const monthlySavings = current - next
    const totalCost = upfront + penalty
    const breakEvenMonth = monthlySavings > 0 ? Math.ceil(totalCost / monthlySavings) : Infinity

    const cumulativeCosts: number[] = []
    const cumulativeSavings: number[] = []
    let costSoFar = 0
    let savingsSoFar = 0
    for (let i = 1; i <= Math.max(months, breakEvenMonth === Infinity ? 0 : breakEvenMonth); i++) {
      costSoFar = totalCost
      savingsSoFar = monthlySavings * i
      cumulativeCosts.push(costSoFar)
      cumulativeSavings.push(savingsSoFar)
    }

    const exceedsLease = breakEvenMonth > months
    setResult({
      monthlySavings,
      breakEvenMonth,
      totalCost,
      cumulativeCosts,
      cumulativeSavings,
      exceedsLease,
    })
  }, [settings])

  const maxBar = result ? Math.max(...result.cumulativeCosts, ...result.cumulativeSavings, 1) : 1

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations run in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current-rent">Current monthly rent</Label>
          <Input
            id="current-rent"
            type="number"
            min="0"
            inputMode="decimal"
            value={settings.currentRent}
            onChange={(e) => set({ currentRent: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-rent">New monthly rent</Label>
          <Input
            id="new-rent"
            type="number"
            min="0"
            inputMode="decimal"
            value={settings.newRent}
            onChange={(e) => set({ newRent: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="months-left">Months remaining on lease</Label>
          <Input
            id="months-left"
            type="number"
            min="1"
            inputMode="numeric"
            value={settings.monthsLeft}
            onChange={(e) => set({ monthsLeft: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="moving-costs">Upfront costs (moving, deposit, broker)</Label>
          <Input
            id="moving-costs"
            type="number"
            min="0"
            inputMode="decimal"
            value={settings.movingCosts}
            onChange={(e) => set({ movingCosts: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="penalty">Lease break penalty (optional)</Label>
          <Input
            id="penalty"
            type="number"
            min="0"
            inputMode="decimal"
            value={settings.penalty}
            onChange={(e) => set({ penalty: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <TwoStepClear
        question="Clear inputs and results?"
        onErase={() => { set(DEFAULTS); setResult(null) }}
      />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Analyze move</Button>
        {result && (
          <Button
            variant="outline"
            className="min-h-11 flex-1"
            onClick={() =>
              copyWithFeedback(
                `Monthly savings: $${result.monthlySavings}\nBreak-even month: ${result.breakEvenMonth === Infinity ? 'never' : result.breakEvenMonth}\nTotal cost: $${result.totalCost}`
              )
            }
          >
            Copy summary
          </Button>
        )}
      </div>

      {result && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Monthly savings</p>
              <p className="text-2xl font-semibold">${result.monthlySavings.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Break-even month</p>
              <p className="text-2xl font-semibold">
                {result.breakEvenMonth === Infinity ? 'Never' : result.breakEvenMonth}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total cost to break</p>
              <p className="text-2xl font-semibold">${result.totalCost.toLocaleString()}</p>
            </div>
          </div>

          {result.exceedsLease && (
            <p className="rounded-md bg-muted p-3 text-sm">
              Your break-even month is beyond your lease term. You might want to wait or negotiate the new rent before moving.
            </p>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium">Cumulative costs vs savings</p>
            {result.cumulativeCosts.map((cost, i) => {
              const month = i + 1
              const savings = result.cumulativeSavings[i] ?? 0
              return (
                <div key={month} className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Month {month}</span>
                    <span>${savings.toLocaleString()} saved</span>
                  </div>
                  <div className="flex h-3 gap-1">
                    <div
                      className="rounded bg-muted-foreground"
                      style={{ width: `${(cost / maxBar) * 100}%` }}
                      title={`Cost $${cost.toLocaleString()}`}
                    />
                    <div
                      className="rounded bg-primary"
                      style={{ width: `${(savings / maxBar) * 100}%` }}
                      title={`Savings $${savings.toLocaleString()}`}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
