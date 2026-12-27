'use client'

// Cash Envelope Budgeter — create virtual envelopes, log cash spending,
// and track remaining balances with progress bars. All in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  envelopes: [] as { id: string; name: string; budget: number }[],
  transactions: [] as { id: string; envelopeId: string; amount: number; note: string }[],
}

export function CashEnvelopeBudgeterTool() {
  const [settings, set] = useToolSettings('cash-envelope-budgeter', DEFAULTS)
  const [newName, setNewName] = useState('')
  const [newBudget, setNewBudget] = useState('')
  const [txEnvelope, setTxEnvelope] = useState('')
  const [txAmount, setTxAmount] = useState('')
  const [txNote, setTxNote] = useState('')

  const addEnvelope = useCallback(() => {
    const name = newName.trim()
    const budget = parseFloat(newBudget)
    if (!name) {
      toast.error('Enter an envelope name.')
      return
    }
    if (isNaN(budget) || budget < 0) {
      toast.error('Enter a valid budget amount.')
      return
    }
    const envelope = { id: crypto.randomUUID(), name, budget }
    set({ envelopes: [...settings.envelopes, envelope] })
    setNewName('')
    setNewBudget('')
    toast.success('Envelope added.')
  }, [newName, newBudget, settings.envelopes, set])

  const addTransaction = useCallback(() => {
    if (!txEnvelope) {
      toast.error('Pick an envelope.')
      return
    }
    const amount = parseFloat(txAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount.')
      return
    }
    const tx = { id: crypto.randomUUID(), envelopeId: txEnvelope, amount, note: txNote.trim() }
    set({ transactions: [...settings.transactions, tx] })
    setTxAmount('')
    setTxNote('')
    toast.success('Transaction logged.')
  }, [txEnvelope, txAmount, txNote, settings.transactions, set])

  const deleteEnvelope = useCallback((id: string) => {
    set({
      envelopes: settings.envelopes.filter((e) => e.id !== id),
      transactions: settings.transactions.filter((t) => t.envelopeId !== id),
    })
    toast.success('Envelope deleted.')
  }, [settings, set])

  const deleteTransaction = useCallback((id: string) => {
    set({ transactions: settings.transactions.filter((t) => t.id !== id) })
  }, [settings.transactions, set])

  const totalCash = settings.envelopes.reduce((sum, e) => {
    const spent = settings.transactions
      .filter((t) => t.envelopeId === e.id)
      .reduce((s, t) => s + t.amount, 0)
    return sum + e.budget - spent
  }, 0)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything stays in this tab — no data is sent anywhere." />

      <div className="rounded-lg border bg-card p-4">
        <p className="text-sm font-medium text-muted-foreground">Total cash on hand</p>
        <p className="mt-1 text-3xl font-bold">${totalCash.toFixed(2)}</p>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">New envelope</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="env-name">Name</Label>
            <Input id="env-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Groceries" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="env-budget">Budget ($)</Label>
            <Input id="env-budget" type="number" min="0" value={newBudget} onChange={(e) => setNewBudget(e.target.value)} placeholder="200" className="min-h-11" />
          </div>
        </div>
        <Button onClick={addEnvelope} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add envelope
        </Button>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Log spending</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="tx-envelope">Envelope</Label>
            <select id="tx-envelope" value={txEnvelope} onChange={(e) => setTxEnvelope(e.target.value)} className="min-h-11 w-full rounded-md border bg-background px-3 text-sm">
              <option value="">Select…</option>
              {settings.envelopes.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-amount">Amount ($)</Label>
            <Input id="tx-amount" type="number" min="0.01" step="0.01" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} placeholder="25" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-note">Note (optional)</Label>
            <Input id="tx-note" value={txNote} onChange={(e) => setTxNote(e.target.value)} placeholder="Milk and eggs" className="min-h-11" />
          </div>
        </div>
        <Button onClick={addTransaction} className="min-h-11 w-full sm:w-auto" disabled={settings.envelopes.length === 0}>
          <Plus className="mr-2 h-4 w-4" /> Log transaction
        </Button>
        {settings.envelopes.length === 0 && (
          <p className="text-sm text-muted-foreground">Add an envelope first.</p>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Envelopes</h2>
        {settings.envelopes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No envelopes yet. Create one above.</p>
        ) : (
          settings.envelopes.map((env) => {
            const txs = settings.transactions.filter((t) => t.envelopeId === env.id)
            const spent = txs.reduce((s, t) => s + t.amount, 0)
            const remaining = env.budget - spent
            const pct = env.budget > 0 ? Math.min(100, (spent / env.budget) * 100) : 0
            const over = remaining < 0
            return (
              <div key={env.id} className="rounded-lg border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{env.name}</h3>
                    <p className="text-sm text-muted-foreground">Budget ${env.budget.toFixed(2)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-lg font-bold ${over ? 'text-red-600' : 'text-foreground'}`}>
                      ${remaining.toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">{over ? 'over' : 'left'}</p>
                  </div>
                </div>
                <Progress value={pct} className={`mt-2 ${over ? 'bg-red-600' : ''}`} />
                {txs.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {txs.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted-foreground">{t.note || 'Spend'}</span>
                        <span className="flex items-center gap-2">
                          <span>-${t.amount.toFixed(2)}</span>
                          <button onClick={() => deleteTransaction(t.id)} className="min-h-11 p-2 text-muted-foreground hover:text-foreground" aria-label="Delete transaction">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <Button variant="ghost" size="sm" className="mt-2 min-h-11" onClick={() => deleteEnvelope(env.id)}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete envelope
                </Button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
