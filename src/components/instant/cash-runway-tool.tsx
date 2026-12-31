'use client'

// Runway Calculator — calculates months of runway from cash balance and monthly burn.
// Everything runs on-device; no data leaves the browser.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { cash: '250000', revenue: '20000', expenses: '35000' }

export function CashRunwayTool() {
  const [settings, set] = useToolSettings('cash-runway', DEFAULTS)
  const [cash, setCash] = useState(settings.cash)
  const [revenue, setRevenue] = useState(settings.revenue)
  const [expenses, setExpenses] = useState(settings.expenses)

  const cashNum = parseFloat(cash)
  const revenueNum = parseFloat(revenue)
  const expensesNum = parseFloat(expenses)

  const valid = !isNaN(cashNum) && !isNaN(revenueNum) && !isNaN(expensesNum) && cashNum >= 0 && revenueNum >= 0 && expensesNum >= 0

  const netBurn = valid ? expensesNum - revenueNum : NaN
  const runwayMonths = valid && netBurn > 0 ? Math.floor(cashNum / netBurn) : null

  const projection = useMemo(() => {
    if (!valid || netBurn <= 0) return []
    const months: { month: number; balance: number }[] = []
    let balance = cashNum
    for (let i = 1; i <= 24; i++) {
      balance -= netBurn
      if (balance <= 0) {
        months.push({ month: i, balance: 0 })
        break
      }
      months.push({ month: i, balance: Math.round(balance) })
    }
    return months
  }, [valid, cashNum, netBurn])

  const maxBalance = useMemo(() => Math.max(cashNum, ...projection.map((p) => p.balance)), [cashNum, projection])

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Please enter valid non-negative numbers for all fields.')
      return
    }
    set({ cash, revenue, expenses })
    if (netBurn <= 0) {
      toast.success('You are not burning cash — your runway is unlimited!')
    } else {
      toast.success(`Runway: ${runwayMonths} month${runwayMonths === 1 ? '' : 's'}`)
    }
  }, [valid, cash, revenue, expenses, netBurn, runwayMonths, set])

  const download = useCallback(() => {
    if (!valid || netBurn <= 0) {
      toast.error('Enter valid numbers with positive burn first.')
      return
    }
    const lines = [
      'Runway Projection',
      `Cash balance: $${cashNum.toLocaleString()}`,
      `Monthly revenue: $${revenueNum.toLocaleString()}`,
      `Monthly expenses: $${expensesNum.toLocaleString()}`,
      `Net burn: $${netBurn.toLocaleString()}/month`,
      `Runway: ${runwayMonths} month${runwayMonths === 1 ? '' : 's'}`,
      '',
      'Month, Balance',
      `0, $${cashNum.toLocaleString()}`,
      ...projection.map((p) => `${p.month}, $${p.balance.toLocaleString()}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, 'runway-projection.txt')
  }, [valid, cashNum, revenueNum, expensesNum, netBurn, runwayMonths, projection])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab — your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="cash-balance">Cash on hand ($)</Label>
          <Input
            id="cash-balance"
            type="number"
            min="0"
            step="1000"
            value={cash}
            onChange={(e) => setCash(e.target.value)}
            className="min-h-11"
            placeholder="250000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthly-revenue">Monthly revenue ($)</Label>
          <Input
            id="monthly-revenue"
            type="number"
            min="0"
            step="100"
            value={revenue}
            onChange={(e) => setRevenue(e.target.value)}
            className="min-h-11"
            placeholder="20000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthly-expenses">Monthly expenses ($)</Label>
          <Input
            id="monthly-expenses"
            type="number"
            min="0"
            step="100"
            value={expenses}
            onChange={(e) => setExpenses(e.target.value)}
            className="min-h-11"
            placeholder="35000"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Calculate Runway</Button>
        <Button variant="outline" onClick={download} className="min-h-11">Download Projection</Button>
      </div>

      {valid && (
        <div className="rounded-lg border p-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Net burn / month</p>
              <p className="text-2xl font-semibold">${netBurn.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Runway</p>
              <p className="text-2xl font-semibold">
                {netBurn <= 0 ? 'Unlimited' : `${runwayMonths} month${runwayMonths === 1 ? '' : 's'}`}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Months of cash</p>
              <p className="text-2xl font-semibold">{projection.length || 24}</p>
            </div>
          </div>

          {projection.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Cash projection</p>
              <div className="flex items-end gap-1 h-32">
                {projection.map((p) => (
                  <div
                    key={p.month}
                    className="flex-1 rounded-t bg-primary/20 hover:bg-primary/40 transition-colors"
                    style={{ height: `${Math.max(4, (p.balance / maxBalance) * 100)}%` }}
                    title={`Month ${p.month}: $${p.balance.toLocaleString()}`}
                  />
                ))}
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Now</span>
                <span>Month {projection[projection.length - 1].month}</span>
              </div>
            </div>
          )}

          {runwayMonths !== null && (
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
                Runway: {runwayMonths} month{runwayMonths === 1 ? '' : 's'} (net burn ${netBurn.toLocaleString()}/mo)
              </code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(`Runway: ${runwayMonths} month${runwayMonths === 1 ? '' : 's'} (net burn $${netBurn.toLocaleString()}/mo)`)}
              >
                Copy
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
