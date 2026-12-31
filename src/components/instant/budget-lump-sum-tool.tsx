'use client'

// Lump Sum Budgeter — distributes a one-time windfall across monthly expenses until the money runs out.
// All math happens in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Expense {
  id: number
  label: string
  amount: number
}

const DEFAULTS = {}

export function BudgetLumpSumTool() {
  const [lump, setLump] = useState('')
  const [expenses, setExpenses] = useState<Expense[]>([
    { id: 1, label: 'Rent', amount: 1200 },
    { id: 2, label: 'Groceries', amount: 400 },
  ])
  const [newLabel, setNewLabel] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [settings, set] = useToolSettings('budget-lump-sum', DEFAULTS)

  const addExpense = useCallback(() => {
    const amount = parseFloat(newAmount)
    if (!newLabel.trim()) {
      toast.error('Enter a label for the expense.')
      return
    }
    if (!newAmount || isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount greater than zero.')
      return
    }
    setExpenses((prev) => [
      ...prev,
      { id: Date.now(), label: newLabel.trim(), amount },
    ])
    setNewLabel('')
    setNewAmount('')
  }, [newLabel, newAmount])

  const updateExpense = useCallback((id: number, field: 'label' | 'amount', value: string) => {
    setExpenses((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e
        if (field === 'amount') {
          const num = parseFloat(value)
          return { ...e, amount: isNaN(num) ? 0 : num }
        }
        return { ...e, label: value }
      })
    )
  }, [])

  const removeExpense = useCallback((id: number) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const lumpNum = parseFloat(lump)
  const totalMonthly = expenses.reduce((sum, e) => sum + (isNaN(e.amount) ? 0 : e.amount), 0)

  const rows = (() => {
    let balance = isNaN(lumpNum) ? 0 : lumpNum
    const result: { label: string; amount: number; balance: number }[] = []
    for (const e of expenses) {
      if (balance <= 0) break
      const paid = Math.min(e.amount, balance)
      balance -= paid
      result.push({ label: e.label, amount: paid, balance })
    }
    return result
  })()

  const monthsCovered = rows.length
  const exhausted = !isNaN(lumpNum) && lumpNum > 0 && rows.length < expenses.length

  const buildPlanText = useCallback(() => {
    const lines = [`Lump Sum: $${lumpNum.toFixed(2)}`, '']
    rows.forEach((r) => {
      lines.push(`${r.label}: $${r.amount.toFixed(2)} — remaining $${r.balance.toFixed(2)}`)
    })
    lines.push('', `Months covered: ${monthsCovered}`)
    return lines.join('\n')
  }, [lumpNum, rows, monthsCovered])

  const copyPlan = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Nothing to copy yet — add expenses first.')
      return
    }
    void copyWithFeedback(buildPlanText())
  }, [rows, buildPlanText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your amounts and expenses are calculated in this tab and never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="lump">Lump sum amount ($)</Label>
        <Input
          id="lump"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 5000"
          value={lump}
          onChange={(e) => setLump(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">Monthly expenses</Label>
          <TwoStepClear
            onErase={() => {
              setExpenses([])
              setNewLabel('')
              setNewAmount('')
            }}
            question="Clear all expenses?"
            confirmLabel="Clear all"
          />
        </div>

        {expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No expenses yet. Add one below.</p>
        ) : (
          <ul className="space-y-2">
            {expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-2">
                <Input
                  value={e.label}
                  onChange={(ev) => updateExpense(e.id, 'label', ev.target.value)}
                  placeholder="Label"
                  className="min-h-11 flex-1"
                  aria-label={`Expense label for ${e.label || 'unnamed expense'}`}
                />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={isNaN(e.amount) ? '' : e.amount}
                  onChange={(ev) => updateExpense(e.id, 'amount', ev.target.value)}
                  placeholder="0.00"
                  className="min-h-11 w-28"
                  aria-label={`Amount for ${e.label || 'unnamed expense'}`}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => removeExpense(e.id)}
                  aria-label={`Remove ${e.label || 'expense'}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Expense label"
            className="min-h-11 flex-1"
            aria-label="New expense label"
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Amount"
            className="min-h-11 w-full sm:w-28"
            aria-label="New expense amount"
          />
          <Button onClick={addExpense} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" />
            Add
          </Button>
        </div>
      </div>

      {(rows.length > 0 || (lump && !isNaN(lumpNum))) && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <h3 className="text-sm font-semibold">Allocation plan</h3>

          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {expenses.length === 0
                ? 'Add expenses to see how far your lump sum goes.'
                : 'Your lump sum is 0 or has a negative value — enter a positive amount.'}
            </p>
          ) : (
            <>
              <ul className="space-y-2">
                {rows.map((r, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <span className="w-6 shrink-0 text-muted-foreground">{i + 1}.</span>
                    <span className="flex-1 truncate">{r.label}</span>
                    <span className="font-medium">${r.amount.toFixed(2)}</span>
                    <span className="w-24 text-right text-muted-foreground">
                      left ${r.balance.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t pt-3 text-sm">
                <p>
                  <span className="font-medium">{monthsCovered}</span>
                  {monthsCovered === 1 ? ' month' : ' months'} covered
                </p>
                {exhausted && (
                  <p className="text-muted-foreground">
                    Funds run out before all expenses are paid.
                  </p>
                )}
                {!exhausted && expenses.length > 0 && (
                  <p className="text-muted-foreground">
                    All listed expenses covered{' '}
                    {rows.length > 0 && (
                      <>
                        with{' '}
                        <span className="font-medium text-foreground">
                          ${rows[rows.length - 1].balance.toFixed(2)}
                        </span>{' '}
                        remaining.
                      </>
                    )}
                  </p>
                )}
              </div>
            </>
          )}

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={copyPlan}
              disabled={rows.length === 0}
            >
              Copy plan
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}