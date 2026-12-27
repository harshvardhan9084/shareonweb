'use client'

// Child Tax Credit Estimator — estimates the 2025-style Child Tax Credit and
// Dependent Care Credit using simple rules. Everything stays in this tab; no
// data leaves the device. This is an estimate, not tax advice.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Copy, Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  income: '75000',
  careExpenses: '5000',
  children: [{ id: 1 }] as { id: number }[],
}

const MAX_CTC_PER_CHILD = 2000
const CTC_PHASE_OUT_START = 200000
const CTC_PHASE_OUT_RATE = 0.05
const DEPENDENT_CARE_CREDIT_RATE = 0.2
const DEPENDENT_CARE_MAX_EXPENSE = 3000

export function ChildTaxCreditEstimatorTool() {
  const [settings, set] = useToolSettings('child-tax-credit-estimator', DEFAULTS)
  const [nextChildId, setNextChildId] = useState(2)
  const [result, setResult] = useState<{ ctc: number; dcc: number; total: number; monthly: number } | null>(null)

  const addChild = useCallback(() => {
    const newChild = { id: nextChildId }
    setNextChildId((id) => id + 1)
    set({ children: [...settings.children, newChild] })
  }, [nextChildId, settings.children, set])

  const removeChild = useCallback(
    (id: number) => {
      if (settings.children.length <= 1) {
        toast.error('You need at least one child to estimate.')
        return
      }
      set({ children: settings.children.filter((c) => c.id !== id) })
    },
    [settings.children, set]
  )

  const run = useCallback(() => {
    const income = parseFloat(settings.income)
    const care = parseFloat(settings.careExpenses)

    if (isNaN(income) || income < 0) {
      toast.error('Enter a valid household income.')
      return
    }
    if (isNaN(care) || care < 0) {
      toast.error('Enter a valid child care expense amount.')
      return
    }
    if (settings.children.length === 0) {
      toast.error('Add at least one child under 17.')
      return
    }

    const childCount = settings.children.length

    // Child Tax Credit: $2,000 per child, phase out above $200k AGI.
    let ctc = childCount * MAX_CTC_PER_CHILD
    if (income > CTC_PHASE_OUT_START) {
      const excess = income - CTC_PHASE_OUT_START
      const reduction = Math.floor(excess * CTC_PHASE_OUT_RATE)
      ctc = Math.max(0, ctc - reduction)
    }

    // Dependent Care Credit: 20% of eligible expenses, capped at $3,000.
    const eligibleExpenses = Math.min(care, DEPENDENT_CARE_MAX_EXPENSE)
    const dcc = eligibleExpenses * DEPENDENT_CARE_CREDIT_RATE

    const total = ctc + dcc
    const monthly = total / 12

    setResult({ ctc, dcc, total, monthly })
  }, [settings])

  const copySummary = useCallback(() => {
    if (!result) return
    const summary = `Child Tax Credit Estimate\nChild Tax Credit: $${result.ctc.toFixed(2)}\nDependent Care Credit: $${result.dcc.toFixed(2)}\nTotal Estimated Credits: $${result.total.toFixed(2)}\nMonthly Take-Home Impact: $${result.monthly.toFixed(2)}`
    copyWithFeedback(summary)
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This estimator runs entirely on this device. Your income and family details never leave your browser." />

      <div className="rounded-lg border border-border p-4">
        <p className="text-sm text-muted-foreground">
          This is a simple estimate based on 2025-style rules. It is not tax advice — consult a tax professional for your specific situation.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="income">Annual household income ($)</Label>
          <Input
            id="income"
            type="number"
            min="0"
            value={settings.income}
            onChange={(e) => set({ income: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 75000"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="care-expenses">Annual child care expenses ($)</Label>
          <Input
            id="care-expenses"
            type="number"
            min="0"
            value={settings.careExpenses}
            onChange={(e) => set({ careExpenses: e.target.value })}
            className="min-h-11"
            placeholder="e.g. 5000"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Qualifying children (under 17)</Label>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={addChild}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add child
            </Button>
          </div>
          {settings.children.map((child) => (
            <div key={child.id} className="flex items-center gap-2 rounded-md border border-border p-3">
              <span className="flex-1 text-sm font-medium">Child {child.id}</span>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-11"
                onClick={() => removeChild(child.id)}
                aria-label={`Remove child ${child.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Estimate credits
        </Button>
      </div>

      {result && (
        <div className="space-y-4 rounded-lg border border-border p-4">
          <h3 className="text-lg font-semibold">Estimated credits</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-md bg-muted p-3">
              <p className="text-sm text-muted-foreground">Child Tax Credit</p>
              <p className="text-2xl font-bold">${result.ctc.toFixed(0)}</p>
            </div>
            <div className="rounded-md bg-muted p-3">
              <p className="text-sm text-muted-foreground">Dependent Care Credit</p>
              <p className="text-2xl font-bold">${result.dcc.toFixed(0)}</p>
            </div>
            <div className="rounded-md bg-muted p-3">
              <p className="text-sm text-muted-foreground">Monthly take-home impact</p>
              <p className="text-2xl font-bold">${result.monthly.toFixed(2)}</p>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Total estimated credits: <span className="text-lg font-bold">${result.total.toFixed(0)}</span></p>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>
              <Copy className="mr-2 h-4 w-4" />
              Copy summary
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
