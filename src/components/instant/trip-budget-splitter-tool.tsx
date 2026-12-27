'use client'

// Trip Budget Splitter — split trip expenses fairly among travelers, compute
// net balances, show a settlement graph, and export the ledger as CSV.
// Everything runs in the browser; no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Plus, Trash2, Check } from 'lucide-react'

const DEFAULTS = {
  travelers: 'Alice, Bob, Charlie',
}

interface Expense {
  id: number
  name: string
  amount: number
  payer: string
  split: 'even' | 'percent' | 'weight'
  weights: Record<string, number>
}

export function TripBudgetSplitterTool() {
  const [settings, set] = useToolSettings('trip-budget-splitter', DEFAULTS)
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [settled, setSettled] = useState<Record<string, boolean>>({})
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [payer, setPayer] = useState('')
  const [split, setSplit] = useState<'even' | 'percent' | 'weight'>('even')
  const [weights, setWeights] = useState<Record<string, string>>({})

  const travelers = useMemo(
    () => settings.travelers.split(',').map((t) => t.trim()).filter(Boolean),
    [settings.travelers],
  )

  const addExpense = useCallback(() => {
    const amt = parseFloat(amount)
    if (!name.trim() || isNaN(amt) || amt <= 0) {
      toast.error('Enter a name and a positive amount.')
      return
    }
    if (!payer || !travelers.includes(payer)) {
      toast.error('Pick a payer from your traveler list.')
      return
    }
    const w: Record<string, number> = {}
    for (const t of travelers) {
      if (split === 'even') {
        w[t] = 1
      } else {
        const val = parseFloat(weights[t] || '0')
        if (isNaN(val) || val < 0) {
          toast.error(`Weight for ${t} must be a positive number.`)
          return
        }
        w[t] = val
      }
    }
    const totalWeight = Object.values(w).reduce((a, b) => a + b, 0)
    if (totalWeight === 0) {
      toast.error('Weights cannot all be zero.')
      return
    }
    setExpenses((prev) => [
      ...prev,
      { id: Date.now(), name: name.trim(), amount: amt, payer, split, weights: w },
    ])
    setName('')
    setAmount('')
    setWeights({})
    setPayer('')
  }, [name, amount, payer, split, weights, travelers])

  const removeExpense = useCallback((id: number) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const balances = useMemo(() => {
    const bal: Record<string, number> = {}
    for (const t of travelers) bal[t] = 0
    for (const e of expenses) {
      const totalWeight = Object.values(e.weights).reduce((a, b) => a + b, 0)
      for (const t of travelers) {
        const share = (e.weights[t] || 0) / totalWeight * e.amount
        bal[t] -= share
        if (t === e.payer) bal[t] += e.amount
      }
    }
    return bal
  }, [expenses, travelers])

  const settlements = useMemo(() => {
    const deb = Object.entries(balances).filter(([, v]) => v < -0.005)
    const cred = Object.entries(balances).filter(([, v]) => v > 0.005)
    const out: { from: string; to: string; amount: number }[] = []
    let i = 0, j = 0
    while (i < deb.length && j < cred.length) {
      const pay = Math.min(-deb[i][1], cred[j][1])
      out.push({ from: deb[i][0], to: cred[j][0], amount: Math.round(pay * 100) / 100 })
      deb[i][1] += pay
      cred[j][1] -= pay
      if (Math.abs(deb[i][1]) < 0.005) i++
      if (Math.abs(cred[j][1]) < 0.005) j++
    }
    return out
  }, [balances])

  const isFullySettled = useMemo(() => {
    return expenses.length > 0 && settlements.length > 0 && settlements.every((s) => settled[`${s.from}->${s.to}`])
  }, [expenses, settlements, settled])

  const exportCsv = useCallback(() => {
    if (expenses.length === 0) {
      toast.error('Add at least one expense first.')
      return
    }
    const header = 'Name,Amount,Payer,Split,Travelers,Weights\n'
    const rows = expenses.map((e) => {
      const t = travelers.join('; ')
      const w = travelers.map((x) => `${x}:${e.weights[x] || 0}`).join('; ')
      return `${e.name},${e.amount.toFixed(2)},${e.payer},${e.split},"${t}","${w}"`
    }).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'trip-budget-ledger.csv')
  }, [expenses, travelers])

  const markSettled = useCallback((from: string, to: string) => {
    const key = `${from}->${to}`
    setSettled((prev) => ({ ...prev, [key]: true }))
    toast.success(`${from} paid ${to} — marked settled.`)
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All expenses and balances are computed in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="travelers">Travelers (comma-separated)</Label>
        <Input
          id="travelers"
          value={settings.travelers}
          onChange={(e) => set({ travelers: e.target.value })}
          className="min-h-11"
          placeholder="Alice, Bob, Charlie"
        />
      </div>

      <Separator />

      <div className="space-y-3 rounded-lg border p-4">
        <h3 className="text-sm font-semibold">Add expense</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="exp-name">Name</Label>
            <Input id="exp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Dinner" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exp-amount">Amount</Label>
            <Input id="exp-amount" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="exp-payer">Payer</Label>
            <Select value={payer} onValueChange={setPayer}>
              <SelectTrigger id="exp-payer" className="min-h-11">
                <span>{payer || 'Select payer'}</span>
              </SelectTrigger>
              <SelectContent>
                {travelers.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="exp-split">Split</Label>
            <Select value={split} onValueChange={(v) => setSplit(v as 'even' | 'percent' | 'weight')}>
              <SelectTrigger id="exp-split" className="min-h-11">
                <span>{split === 'even' ? 'Evenly' : split === 'percent' ? 'By percent' : 'By weight'}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="even">Evenly</SelectItem>
                <SelectItem value="percent">By percent</SelectItem>
                <SelectItem value="weight">By weight</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {split !== 'even' && (
          <div className="grid gap-2 sm:grid-cols-2">
            {travelers.map((t) => (
              <div key={t} className="space-y-1">
                <Label htmlFor={`w-${t}`} className="text-xs">{t}</Label>
                <Input
                  id={`w-${t}`}
                  type="number"
                  min="0"
                  value={weights[t] || ''}
                  onChange={(e) => setWeights((prev) => ({ ...prev, [t]: e.target.value }))}
                  placeholder={split === 'percent' ? 'percent' : 'weight'}
                  className="min-h-11"
                />
              </div>
            ))}
          </div>
        )}

        <Button onClick={addExpense} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add expense
        </Button>
      </div>

      {expenses.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Expenses</h3>
          <div className="space-y-2">
            {expenses.map((e) => (
              <div key={e.id} className="flex items-center gap-2 rounded-md border p-3">
                <div className="flex-1">
                  <p className="text-sm font-medium">{e.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.payer} paid ${e.amount.toFixed(2)} · {e.split}
                  </p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeExpense(e.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {expenses.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Balances</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {travelers.map((t) => (
              <div key={t} className="flex items-center justify-between rounded-md border p-3">
                <span className="text-sm font-medium">{t}</span>
                <Badge variant={balances[t] > 0.005 ? 'default' : balances[t] < -0.005 ? 'destructive' : 'secondary'}>
                  {balances[t] > 0.005 ? `gets $${balances[t].toFixed(2)}` : balances[t] < -0.005 ? `owes $${(-balances[t]).toFixed(2)}` : 'settled'}
                </Badge>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Settlement graph</h4>
            {settlements.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everyone is balanced — nothing owed.</p>
            ) : (
              <div className="space-y-2">
                {settlements.map((s) => {
                  const key = `${s.from}->${s.to}`
                  const isDone = settled[key]
                  return (
                    <div key={key} className="flex items-center gap-2 rounded-md border p-3">
                      <div className="flex-1 text-sm">
                        <span className="font-medium">{s.from}</span> owes <span className="font-medium">{s.to}</span> ${s.amount.toFixed(2)}
                      </div>
                      <Button
                        variant={isDone ? 'outline' : 'default'}
                        size="sm"
                        className="min-h-11"
                        disabled={isDone}
                        onClick={() => markSettled(s.from, s.to)}
                      >
                        {isDone ? (<><Check className="mr-1 h-4 w-4" /> Settled</>) : 'Mark settled'}
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {isFullySettled && (
            <div className="rounded-md border border-green-200 bg-green-50 p-4 text-center">
              <p className="text-sm font-semibold text-green-700">🎉 Fully settled — everyone is even!</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={exportCsv}>
              Export CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
