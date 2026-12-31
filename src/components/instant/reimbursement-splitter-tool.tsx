'use client'

// Reimbursement Splitter — split shared expenses and see who owes whom.
// All calculations happen in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { currency: '$' }

interface Expense {
  id: number
  payer: string
  amount: number
  category: string
}

interface PersonBalance {
  name: string
  net: number
}

interface Transfer {
  from: string
  to: string
  amount: number
}

export function ReimbursementSplitterTool() {
  const [settings, set] = useToolSettings('reimbursement-splitter', DEFAULTS)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [payer, setPayer] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('Food')
  const [nextId, setNextId] = useState(1)
  const [result, setResult] = useState('')

  const addExpense = useCallback(() => {
    const trimmedPayer = payer.trim()
    if (!trimmedPayer) {
      toast.error('Enter a payer name.')
      return
    }
    const amt = parseFloat(amount)
    if (!amt || amt <= 0 || isNaN(amt)) {
      toast.error('Enter a valid amount greater than zero.')
      return
    }
    setExpenses(prev => [...prev, { id: nextId, payer: trimmedPayer, amount: Math.round(amt * 100) / 100, category }])
    setPayer('')
    setAmount('')
    setNextId(id => id + 1)
    toast.success('Expense added.')
  }, [payer, amount, category, nextId])

  const removeExpense = useCallback((id: number) => {
    setExpenses(prev => prev.filter(e => e.id !== id))
  }, [])

  const balances = useMemo<PersonBalance[]>(() => {
    const map = new Map<string, number>()
    for (const e of expenses) {
      if (!e.payer.trim() || !e.amount) continue
      map.set(e.payer.trim(), (map.get(e.payer.trim()) || 0) + e.amount)
    }
    if (map.size === 0) return []
    const total = [...map.values()].reduce((a, b) => a + b, 0)
    const share = total / map.size
    return [...map.entries()].map(([name, paid]) => ({ name, net: Math.round((paid - share) * 100) / 100 }))
  }, [expenses])

  const transfers = useMemo<Transfer[]>(() => {
    const debtors = balances.filter(b => b.net < -0.005).map(b => ({ name: b.name, amount: -b.net }))
    const creditors = balances.filter(b => b.net > 0.005).map(b => ({ name: b.name, amount: b.net }))
    const out: Transfer[] = []
    let i = 0, j = 0
    while (i < debtors.length && j < creditors.length) {
      const amt = Math.min(debtors[i].amount, creditors[j].amount)
      if (amt > 0.005) {
        out.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(amt * 100) / 100 })
      }
      debtors[i].amount -= amt
      creditors[j].amount -= amt
      if (debtors[i].amount < 0.005) i++
      if (creditors[j].amount < 0.005) j++
    }
    return out
  }, [balances])

  const buildSummary = useCallback((): string => {
    const lines: string[] = []
    lines.push('Reimbursement Settlement Summary')
    lines.push('===============================')
    lines.push('')
    lines.push('Expenses:')
    for (const e of expenses) {
      if (e.payer.trim() && e.amount) {
        lines.push(`  ${e.payer.trim()} paid ${settings.currency}${e.amount.toFixed(2)} — ${e.category}`)
      }
    }
    lines.push('')
    lines.push('Net balances:')
    for (const b of balances) {
      const sign = b.net >= 0 ? 'is owed' : 'owes'
      lines.push(`  ${b.name} ${sign} ${settings.currency}${Math.abs(b.net).toFixed(2)}`)
    }
    lines.push('')
    lines.push('Settle-up transfers:')
    if (transfers.length === 0) {
      lines.push('  Everyone is settled up — no transfers needed.')
    } else {
      for (const t of transfers) {
        lines.push(`  ${t.from} pays ${t.to} ${settings.currency}${t.amount.toFixed(2)}`)
      }
    }
    return lines.join('\n')
  }, [expenses, balances, transfers, settings.currency])

  const run = useCallback(() => {
    if (expenses.filter(e => e.payer.trim() && e.amount).length < 2) {
      toast.error('Add at least two expenses with a payer and amount.')
      return
    }
    const summary = buildSummary()
    setResult(summary)
  }, [expenses, buildSummary])

  const downloadFiles = useMemo(() => {
    if (!result) return []
    return [{ name: 'reimbursement-summary.txt', blob: new Blob([result], { type: 'text/plain' }) }]
  }, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All expense data stays in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Add an expense</Label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="payer">Who paid?</Label>
            <Input id="payer" value={payer} onChange={e => setPayer(e.target.value)} placeholder="e.g. Alex" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input id="amount" type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="category" className="min-h-11">
                <span>{category}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Food">Food</SelectItem>
                <SelectItem value="Transport">Transport</SelectItem>
                <SelectItem value="Lodging">Lodging</SelectItem>
                <SelectItem value="Activities">Activities</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={addExpense} className="min-h-11 w-full">
              <Plus className="mr-2 h-4 w-4" /> Add
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Added expenses</Label>
        {expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground">No expenses yet.</p>
        ) : (
          <ul className="space-y-2">
            {expenses.map(e => (
              <li key={e.id} className="flex items-center gap-3 rounded-md border bg-background p-3">
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium">{e.payer || 'Unnamed payer'}</p>
                  <p className="text-xs text-muted-foreground">{e.category} · {settings.currency}{e.amount.toFixed(2)}</p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11 min-w-11" onClick={() => removeExpense(e.id)} aria-label={`Remove expense from ${e.payer}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate settlement</Button>

      {balances.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-md border bg-background p-4">
            <p className="mb-2 text-sm font-medium">Net balances</p>
            <ul className="space-y-1">
              {balances.map(b => (
                <li key={b.name} className="text-sm">
                  <span className="font-medium">{b.name}</span>{' '}
                  <span className={b.net >= 0 ? 'text-green-600' : 'text-red-600'}>
                    {b.net >= 0 ? 'is owed' : 'owes'} {settings.currency}{Math.abs(b.net).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-md border bg-background p-4">
            <p className="mb-2 text-sm font-medium">Settle-up transfers</p>
            {transfers.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everyone is settled up — no transfers needed.</p>
            ) : (
              <ul className="space-y-1">
                {transfers.map((t, i) => (
                  <li key={i} className="text-sm">
                    <span className="font-medium">{t.from}</span> pays <span className="font-medium">{t.to}</span> {settings.currency}{t.amount.toFixed(2)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-3">
          <Label htmlFor="summary">Settlement summary</Label>
          <textarea
            id="summary"
            readOnly
            value={result}
            className="min-h-32 w-full rounded-md border bg-background p-3 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy summary</Button>
            <DownloadAllButton files={downloadFiles} archiveName="reimbursement.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
