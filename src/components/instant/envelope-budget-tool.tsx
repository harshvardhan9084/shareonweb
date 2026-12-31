'use client'

// Envelope Budget — allocate income into envelope buckets and track spending.
// Everything runs on this device: no uploads, no servers, no account.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Trash2, Plus } from 'lucide-react'

const DEFAULTS = { income: '3000' }

interface Envelope {
  id: string
  name: string
  percent: number
  color: string
}

interface Spend {
  envId: string
  amount: number
}

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#f59e0b', '#06b6d4', '#ec4899', '#84cc16']

export function EnvelopeBudgetTool() {
  const [settings, set] = useToolSettings('envelope-budget', DEFAULTS)
  const [envelopes, setEnvelopes] = useState<Envelope[]>([
    { id: 'e1', name: 'Rent', percent: 30, color: COLORS[0] },
    { id: 'e2', name: 'Groceries', percent: 20, color: COLORS[1] },
    { id: 'e3', name: 'Fun', percent: 10, color: COLORS[3] },
  ])
  const [spends, setSpends] = useState<Spend[]>([])
  const [newName, setNewName] = useState('')
  const [newPercent, setNewPercent] = useState('')
  const [spendEnv, setSpendEnv] = useState('e1')
  const [spendAmt, setSpendAmt] = useState('')

  const income = useMemo(() => {
    const v = parseFloat(settings.income)
    return isNaN(v) || v < 0 ? 0 : v
  }, [settings.income])

  const totalPercent = useMemo(() => envelopes.reduce((s, e) => s + e.percent, 0), [envelopes])

  const envAmount = useCallback((e: Envelope) => (income * e.percent) / 100, [income])

  const envSpent = useCallback(
    (id: string) => spends.filter((s) => s.envId === id).reduce((s, x) => s + x.amount, 0),
    [spends]
  )

  const envLeft = useCallback((e: Envelope) => envAmount(e) - envSpent(e.id), [envAmount, envSpent])

  const addEnvelope = useCallback(() => {
    const name = newName.trim()
    const pct = parseFloat(newPercent)
    if (!name) {
      toast.error('Give the envelope a name.')
      return
    }
    if (isNaN(pct) || pct < 0 || pct > 100) {
      toast.error('Percent must be between 0 and 100.')
      return
    }
    if (totalPercent + pct > 100) {
      toast.error(`Total percent would exceed 100 (currently ${totalPercent}%).`)
      return
    }
    const env: Envelope = {
      id: `e${Date.now()}`,
      name,
      percent: pct,
      color: COLORS[envelopes.length % COLORS.length],
    }
    setEnvelopes((prev) => [...prev, env])
    setNewName('')
    setNewPercent('')
  }, [newName, newPercent, totalPercent, envelopes.length])

  const removeEnvelope = useCallback((id: string) => {
    setEnvelopes((prev) => prev.filter((e) => e.id !== id))
    setSpends((prev) => prev.filter((s) => s.envId !== id))
    if (spendEnv === id) setSpendEnv(envelopes[0]?.id ?? '')
  }, [envelopes, spendEnv])

  const logSpend = useCallback(() => {
    const amt = parseFloat(spendAmt)
    if (isNaN(amt) || amt < 0) {
      toast.error('Enter a valid spending amount.')
      return
    }
    if (!spendEnv) {
      toast.error('Pick an envelope first.')
      return
    }
    const env = envelopes.find((e) => e.id === spendEnv)
    if (!env) return
    if (amt > envLeft(env)) {
      toast.warning('That amount exceeds the envelope balance. Logging anyway.')
    }
    setSpends((prev) => [...prev, { envId: spendEnv, amount: amt }])
    setSpendAmt('')
  }, [spendAmt, spendEnv, envelopes, envLeft])

  const csvBlob = useMemo(() => {
    const rows: string[][] = [
      ['Envelope', 'Percent', 'Allocated', 'Spent', 'Left'],
      ...envelopes.map((e) => [
        e.name,
        `${e.percent}%`,
        envAmount(e).toFixed(2),
        envSpent(e.id).toFixed(2),
        envLeft(e).toFixed(2),
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    return new Blob([csv], { type: 'text/csv' })
  }, [envelopes, envAmount, envSpent, envLeft])

  const handleIncome = useCallback((v: string) => {
    if (/^\d*\.?\d*$/.test(v) || v === '') set({ income: v })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your budget and spending data never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="income">Income for this period</Label>
        <Input
          id="income"
          inputMode="decimal"
          placeholder="e.g. 3000"
          value={settings.income}
          onChange={(e) => handleIncome(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">Envelopes</h3>
        {envelopes.length === 0 && (
          <p className="text-sm text-muted-foreground">No envelopes yet. Add one below.</p>
        )}
        <div className="space-y-2">
          {envelopes.map((e) => {
            const allocated = envAmount(e)
            const spent = envSpent(e.id)
            const left = envLeft(e)
            return (
              <div key={e.id} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="size-3 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                    <span className="font-medium truncate">{e.name}</span>
                    <span className="text-sm text-muted-foreground">{e.percent}%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm text-muted-foreground">${left.toFixed(2)} left</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="min-h-11 min-w-11"
                      onClick={() => removeEnvelope(e.id)}
                      aria-label={`Remove ${e.name}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, (spent / Math.max(allocated, 0.01)) * 100)}%`,
                      backgroundColor: e.color,
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>${spent.toFixed(2)} spent</span>
                  <span>of ${allocated.toFixed(2)}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="rounded-lg border border-border p-3 space-y-2">
        <h3 className="text-sm font-medium">Add envelope</h3>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <div className="space-y-1">
            <Label htmlFor="new-name" className="text-xs">Name</Label>
            <Input
              id="new-name"
              placeholder="e.g. Savings"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="new-percent" className="text-xs">Percent</Label>
            <Input
              id="new-percent"
              inputMode="decimal"
              placeholder="10"
              value={newPercent}
              onChange={(e) => setNewPercent(e.target.value)}
              className="min-h-11 w-24"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={addEnvelope} className="min-h-11 w-full sm:w-auto">
              <Plus className="size-4 mr-1" /> Add
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Allocated {totalPercent}% of income.{" "}
          {totalPercent > 100 ? 'Over 100% — reduce some envelopes.' : totalPercent < 100 ? `${100 - totalPercent}% unallocated.` : 'Fully allocated.'}
        </p>
      </div>

      <div className="rounded-lg border border-border p-3 space-y-2">
        <h3 className="text-sm font-medium">Log spending</h3>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <div className="space-y-1">
            <Label htmlFor="spend-env" className="text-xs">Envelope</Label>
            <select
              id="spend-env"
              value={spendEnv}
              onChange={(e) => setSpendEnv(e.target.value)}
              className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
            >
              {envelopes.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="spend-amt" className="text-xs">Amount</Label>
            <Input
              id="spend-amt"
              inputMode="decimal"
              placeholder="0.00"
              value={spendAmt}
              onChange={(e) => setSpendAmt(e.target.value)}
              className="min-h-11 w-32"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={logSpend} className="min-h-11 w-full sm:w-auto">Log</Button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <DownloadAllButton files={[{ name: 'envelope-budget.csv', blob: csvBlob }]} archiveName="envelope-budget.zip" />
      </div>
    </div>
  )
}
