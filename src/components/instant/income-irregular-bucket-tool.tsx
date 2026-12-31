'use client'

// Irregular Income Buckets — deduct fixed expenses from an irregular income
// amount in chronological order, with a visual bar and copyable ledger.
// All math happens in this tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Trash2, Plus, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface Expense {
  id: number
  name: string
  amount: string
  due: string
}

interface LedgerRow {
  name: string
  amount: number
  remaining: number
  flagged: boolean
}

export function IncomeIrregularBucketTool() {
  const [income, setIncome] = useState('')
  const [expenses, setExpenses] = useState<Expense[]>([
    { id: 1, name: '', amount: '', due: '' },
  ])
  const [ledger, setLedger] = useState<LedgerRow[] | null>(null)
  const [usedTotal, setUsedTotal] = useState(0)
  const [remainingTotal, setRemainingTotal] = useState(0)
  const [settings, set] = useToolSettings('income-irregular-bucket', DEFAULTS)

  const addExpense = useCallback(() => {
    setExpenses((prev) => [
      ...prev,
      { id: Date.now(), name: '', amount: '', due: '' },
    ])
  }, [])

  const removeExpense = useCallback((id: number) => {
    setExpenses((prev) => {
      if (prev.length === 1) {
        toast.error('At least one expense is required.')
        return prev
      }
      return prev.filter((e) => e.id !== id)
    })
  }, [])

  const updateExpense = useCallback((id: number, field: keyof Omit<Expense, 'id'>, value: string) => {
    setExpenses((prev) => prev.map((e) => e.id === id ? { ...e, [field]: value } : e))
  }, [])

  const run = useCallback(() => {
    const incomeNum = parseFloat(income)
    if (isNaN(incomeNum) || incomeNum <= 0) {
      toast.error('Enter a valid income amount greater than zero.')
      return
    }

    const validExpenses = expenses
      .map((e, i) => ({ ...e, index: i }))
      .filter((e) => e.name.trim() && e.amount.trim() && e.due.trim())

    if (validExpenses.length === 0) {
      toast.error('Add at least one expense with a name, amount, and due date.')
      return
    }

    const parsed = validExpenses.map((e) => ({
      ...e,
      amountNum: parseFloat(e.amount),
      dueDate: new Date(e.due + 'T00:00:00'),
    })).filter((e) => !isNaN(e.amountNum) && e.amountNum > 0 && !isNaN(e.dueDate.getTime()))

    if (parsed.length === 0) {
      toast.error('Each expense needs a valid amount and date.')
      return
    }

    const sorted = [...parsed].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())

    let remaining = incomeNum
    const rows: LedgerRow[] = sorted.map((e) => {
      const flagged = e.amountNum > remaining
      const nextRemaining = flagged ? remaining : remaining - e.amountNum
      const row: LedgerRow = {
        name: e.name,
        amount: e.amountNum,
        remaining: nextRemaining,
        flagged,
      }
      remaining = nextRemaining
      return row
    })

    setLedger(rows)
    setUsedTotal(incomeNum - rows[rows.length - 1].remaining)
    setRemainingTotal(rows[rows.length - 1].remaining)
  }, [income, expenses])

  const copyLedger = useCallback(() => {
    if (!ledger) return
    const lines = [
      `Income: $${parseFloat(income).toFixed(2)}`,
      '---',
      ...ledger.map((r) => 
        `${r.name} ($${r.amount.toFixed(2)}): ${r.flagged ? 'FLAGGED — exceeds remaining' : 'ok'} — remaining $${r.remaining.toFixed(2)}`
      ),
      '---',
      `Total used: $${usedTotal.toFixed(2)}`,
      `Final remaining: $${remainingTotal.toFixed(2)}`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [ledger, income, usedTotal, remainingTotal])

  const maxAmount = Math.max(1, ...(ledger || []).map((r) => r.amount), parseFloat(income) || 1)

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="income">Irregular income amount</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
          <Input
            id="income"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="min-h-11 pl-7"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Upcoming fixed expenses</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addExpense}>
            <Plus className="h-4 w-4" /> Add expense
          </Button>
        </div>

        {expenses.map((expense) => (
          <div key={expense.id} className="grid grid-cols-1 gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_120px_140px_auto]">
            <div className="space-y-1.5">
              <Label htmlFor={`name-${expense.id}`} className="text-xs">Name</Label>
              <Input
                id={`name-${expense.id}`}
                placeholder="Rent"
                value={expense.name}
                onChange={(e) => updateExpense(expense.id, 'name', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`amount-${expense.id}`} className="text-xs">Amount</Label>
              <Input
                id={`amount-${expense.id}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={expense.amount}
                onChange={(e) => updateExpense(expense.id, 'amount', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`due-${expense.id}`} className="text-xs">Due date</Label>
              <Input
                id={`due-${expense.id}`}
                type="date"
                value={expense.due}
                onChange={(e) => updateExpense(expense.id, 'due', e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="flex items-end">
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeExpense(expense.id)}
                aria-label={`Remove expense ${expense.name || expense.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate buckets
      </Button>

      {ledger && (
        <div className="space-y-4">
          <div className="rounded-md border border-border p-4">
            <h3 className="mb-3 text-sm font-medium">Bucket bar</h3>
            <div className="flex h-6 w-full overflow-hidden rounded-md">
              {ledger.map((row, i) => (
                <div
                  key={i}
                  className={row.flagged ? 'bg-destructive' : 'bg-primary'}
                  style={{ width: `${(row.amount / maxAmount) * 100}%` }}
                  title={`${row.name}: $${row.amount.toFixed(2)}${row.flagged ? ' (flagged)' : ''}`}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-1 text-xs text-muted-foreground sm:grid-cols-2">
              <span>Total used: <span className="font-medium text-foreground">${usedTotal.toFixed(2)}</span></span>
              <span>Final remaining: <span className="font-medium text-foreground">${remainingTotal.toFixed(2)}</span></span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Ledger</h3>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyLedger}>
                <Copy className="h-4 w-4" /> Copy ledger
              </Button>
            </div>
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-3 py-2 text-left font-medium">Expense</th>
                    <th className="px-3 py-2 text-right font-medium">Amount</th>
                    <th className="px-3 py-2 text-right font-medium">Remaining</th>
                    <th className="px-3 py-2 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((row, i) => (
                    <tr key={i} className="border-b border-border last:border-0">
                      <td className="px-3 py-2">{row.name}</td>
                      <td className="px-3 py-2 text-right">${row.amount.toFixed(2)}</td>
                      <td className="px-3 py-2 text-right font-medium">${row.remaining.toFixed(2)}</td>
                      <td className="px-3 py-2">
                        {row.flagged ? (
                          <span className="text-destructive">Flagged</span>
                        ) : (
                          <span className="text-muted-foreground">OK</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
