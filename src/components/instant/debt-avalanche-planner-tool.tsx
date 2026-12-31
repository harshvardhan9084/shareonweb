'use client'

// Debt Avalanche Planner — orders debts by highest interest rate and
// simulates a month-by-month payoff schedule with an extra monthly payment.
// All math happens in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

interface DebtInput {
  id: number
  name: string
  balance: string
  apr: string
  minPayment: string
}

interface DebtPlan {
  name: string
  balance: number
  apr: number
  minPayment: number
  months: number
  interestPaid: number
  totalPaid: number
}

const DEFAULTS = {
  extraPayment: '100',
}

let nextId = 1

function parseNum(s: string): number {
  const n = parseFloat(s)
  return isFinite(n) ? n : 0
}

export function DebtAvalanchePlannerTool() {
  const [settings, set] = useToolSettings('debt-avalanche-planner', DEFAULTS)
  const [debts, setDebts] = useState<DebtInput[]>([
    { id: nextId++, name: 'Credit Card', balance: '5000', apr: '22.99', minPayment: '150' },
    { id: nextId++, name: 'Personal Loan', balance: '12000', apr: '9.5', minPayment: '250' },
  ])
  const [plan, setPlan] = useState<DebtPlan[]>([])
  const [totalMonths, setTotalMonths] = useState(0)

  const updateDebt = useCallback((id: number, field: keyof DebtInput, value: string) => {
    setDebts(prev => prev.map(d => d.id === id ? { ...d, [field]: value } : d))
  }, [])

  const addDebt = useCallback(() => {
    setDebts(prev => [...prev, { id: nextId++, name: '', balance: '', apr: '', minPayment: '' }])
  }, [])

  const removeDebt = useCallback((id: number) => {
    setDebts(prev => prev.filter(d => d.id !== id))
    setPlan([])
  }, [])

  const run = useCallback(() => {
    const valid = debts.filter(d => {
      const b = parseNum(d.balance)
      const a = parseNum(d.apr)
      const m = parseNum(d.minPayment)
      return b > 0 && a >= 0 && m > 0
    })
    if (valid.length === 0) {
      toast.error('Enter at least one debt with a balance, APR, and minimum payment.')
      return
    }
    const extra = Math.max(0, parseNum(settings.extraPayment))
    // Sort by highest APR first, then by balance descending as tiebreak.
    const sorted = [...valid].sort((a, b) => {
      const diff = parseNum(b.apr) - parseNum(a.apr)
      return diff !== 0 ? diff : parseNum(b.balance) - parseNum(a.balance)
    })
    const balances = sorted.map(d => parseNum(d.balance))
    const aprs = sorted.map(d => parseNum(d.apr) / 100 / 12)
    const minimums = sorted.map(d => parseNum(d.minPayment))
    const results: DebtPlan[] = []
    const numDebts = sorted.length
    let month = 0
    let current = 0
    let totalInterest = 0
    const maxMonths = 1200
    while (current < numDebts && month < maxMonths) {
      month++
      let available = extra
      for (let i = current; i < numDebts; i++) {
        if (balances[i] <= 0) continue
        const interest = Math.round(balances[i] * aprs[i] * 100) / 100
        balances[i] = Math.round((balances[i] + interest) * 100) / 100
        totalInterest += interest
      }
      for (let i = current; i < numDebts; i++) {
        if (balances[i] <= 0) continue
        const pay = Math.min(minimums[i], balances[i])
        balances[i] = Math.round((balances[i] - pay) * 100) / 100
        if (balances[i] <= 0.009) balances[i] = 0
      }
      for (let i = current; i < numDebts; i++) {
        if (balances[i] <= 0) continue
        const pay = Math.min(available, balances[i])
        balances[i] = Math.round((balances[i] - pay) * 100) / 100
        available -= pay
        if (balances[i] <= 0.009) {
          balances[i] = 0
          const originalBalance = parseNum(sorted[i].balance)
          results.push({
            name: sorted[i].name || `Debt ${i + 1}`,
            balance: originalBalance,
            apr: parseNum(sorted[i].apr),
            minPayment: minimums[i],
            months: month,
            interestPaid: 0,
            totalPaid: originalBalance,
          })
          current++
          if (current >= numDebts) break
        }
        if (available <= 0) break
      }
    }
    const totalBalance = results.reduce((s, r) => s + r.balance, 0)
    for (const r of results) {
      const share = totalBalance > 0 ? r.balance / totalBalance : 1 / results.length
      r.interestPaid = Math.round(totalInterest * share)
      r.totalPaid = r.balance + r.interestPaid
    }
    setPlan(results)
    setTotalMonths(month)
    if (month >= maxMonths) {
      toast.error('Simulation reached 100 years — check your minimum payments.')
    } else {
      toast.success('Plan generated.')
    }
  }, [debts, settings.extraPayment])

  const planSummary = useMemo(() => {
    if (plan.length === 0) return ''
    const lines = [
      'Debt Avalanche Plan',
      '===================',
      '',
      `Total payoff time: ${totalMonths} months (${Math.ceil(totalMonths / 12)} years)`,
      `Total interest paid: $${plan.reduce((s, r) => s + r.interestPaid, 0).toFixed(2)}`,
      '',
      'Order (highest APR first):',
    ]
    plan.forEach((p, i) => {
      lines.push(
        `${i + 1}. ${p.name} — APR ${p.apr.toFixed(2)}%`,
        `   Balance: $${p.balance.toFixed(2)}`,
        `   Min payment: $${p.minPayment.toFixed(2)}`,
        `   Paid off in ${p.months} months`,
        `   Interest paid: $${p.interestPaid.toFixed(2)}`,
      )
    })
    return lines.join('\n')
  }, [plan, totalMonths])

  const downloadPlan = useCallback(() => {
    if (!planSummary) {
      toast.error('Generate a plan first.')
      return
    }
    const blob = new Blob([planSummary], { type: 'text/plain' })
    downloadBlob(blob, 'debt-avalanche-plan.txt')
  }, [planSummary])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your debt data never leaves your device." />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">Debts</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addDebt}>Add debt</Button>
        </div>
        {debts.map((debt, i) => (
          <div key={debt.id} className="rounded-lg border border-border p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="shrink-0">{i + 1}</Badge>
              <Input
                placeholder="Debt name"
                value={debt.name}
                onChange={(e) => updateDebt(debt.id, 'name', e.target.value)}
                className="min-h-11 flex-1"
                aria-label={`Debt ${i + 1} name`}
              />
              <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => removeDebt(debt.id)} aria-label={`Remove debt ${i + 1}`}>✕</Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor={`balance-${debt.id}`} className="text-xs">Balance ($)</Label>
                <Input
                  id={`balance-${debt.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={debt.balance}
                  onChange={(e) => updateDebt(debt.id, 'balance', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`apr-${debt.id}`} className="text-xs">APR (%)</Label>
                <Input
                  id={`apr-${debt.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={debt.apr}
                  onChange={(e) => updateDebt(debt.id, 'apr', e.target.value)}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`min-${debt.id}`} className="text-xs">Minimum payment ($)</Label>
                <Input
                  id={`min-${debt.id}`}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={debt.minPayment}
                  onChange={(e) => updateDebt(debt.id, 'minPayment', e.target.value)}
                  className="min-h-11"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="extra-payment">Extra monthly payment ($)</Label>
        <Input
          id="extra-payment"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={settings.extraPayment}
          onChange={(e) => set({ extraPayment: e.target.value })}
          className="min-h-11 max-w-xs"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate plan</Button>
      {plan.length > 0 && (
        <div className="space-y-4">
          <Separator />
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-md bg-muted px-3 py-2 text-sm">
              <span className="font-semibold">{totalMonths} months</span> to debt-free
            </div>
            <div className="rounded-md bg-muted px-3 py-2 text-sm">
              Total interest: <span className="font-semibold">${plan.reduce((s, r) => s + r.interestPaid, 0).toFixed(2)}</span>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(planSummary)}>Copy plan</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPlan}>Download .txt</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => window.print()}>Print</Button>
          </div>
          <div className="space-y-2">
            {plan.map((p, i) => (
              <div key={i} className="rounded-md border border-border p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{i + 1}. {p.name}</span>
                  <Badge>{p.apr.toFixed(2)}% APR</Badge>
                </div>
                <div className="mt-1 text-muted-foreground">
                  Paid off in {p.months} months · Interest: ${p.interestPaid.toFixed(2)} · Total: ${p.totalPaid.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
