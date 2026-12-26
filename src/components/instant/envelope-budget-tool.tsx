'use client'

// Envelope Budget — allocate income into envelope buckets and track spending.
// All math happens in this tab; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { Plus, Trash2, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Envelope {
  id: string
  name: string
  amount: number
  spent: number
}

export function EnvelopeBudgetTool() {
  const settings = useToolSettings('sow-envelope-budget-settings-v1', { income: '' })
  const [income, setIncome] = useState(settings.income)
  const [envelopes, setEnvelopes] = useState<Envelope[]>([
    { id: 'env-1', name: 'Groceries', amount: 400, spent: 0 },
    { id: 'env-2', name: 'Rent', amount: 1200, spent: 0 },
    { id: 'env-3', name: 'Fun', amount: 150, spent: 0 },
  ])
  const [newName, setNewName] = useState('')
  const [newAmount, setNewAmount] = useState('')

  const totalBudget = envelopes.reduce((s, e) => s + e.amount, 0)
  const totalSpent = envelopes.reduce((s, e) => s + e.spent, 0)
  const totalLeft = totalBudget - totalSpent

  const addEnvelope = useCallback(() => {
    const name = newName.trim()
    const amount = Number(newAmount)
    if (!name) {
      toast.error('Give the envelope a name.')
      return
    }
    if (!newAmount || Number.isNaN(amount) || amount <= 0) {
      toast.error('Enter a positive budget amount.')
      return
    }
    setEnvelopes((prev) => [
      ...prev,
      { id: `env-${Date.now()}`, name, amount, spent: 0 },
    ])
    setNewName('')
    setNewAmount('')
  }, [newName, newAmount])

  const updateEnvelope = useCallback((id: string, patch: Partial<Envelope>) => {
    setEnvelopes((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)))
  }, [])

  const removeEnvelope = useCallback((id: string) => {
    setEnvelopes((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const addSpending = useCallback((id: string, amountStr: string) => {
    const amount = Number(amountStr)
    if (!amountStr || Number.isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid spending amount.')
      return
    }
    setEnvelopes((prev) =>
      prev.map((e) => (e.id === id ? { ...e, spent: e.spent + amount } : e)),
    )
  }, [])

  const clearAll = useCallback(() => {
    setEnvelopes((prev) => prev.map((e) => ({ ...e, spent: 0 })))
    toast.success('Spending cleared.')
  }, [])

  const downloadSummary = useCallback(() => {
    const lines = [
      `Monthly income: $${Number(income) || 0}`,
      `Total budget: $${totalBudget}`,
      `Total spent: $${totalSpent}`,
      `Total left: $${totalLeft}`,
      '',
      'Envelope breakdown:',
      ...envelopes.map(
        (e) => `${e.name}: $${e.amount} budget, $${e.spent} spent, $${e.amount - e.spent} left`,
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('envelope-budget-summary.txt'))
  }, [income, envelopes, totalBudget, totalSpent, totalLeft])

  const copySummary = useCallback(() => {
    const text = [
      `Monthly income: $${Number(income) || 0}`,
      `Total budget: $${totalBudget}`,
      `Total spent: $${totalSpent}`,
      `Total left: $${totalLeft}`,
      '',
      'Envelope breakdown:',
      ...envelopes.map(
        (e) => `${e.name}: $${e.amount} budget, $${e.spent} spent, $${e.amount - e.spent} left`,
      ),
    ].join('\n')
    copyWithFeedback(text)
  }, [income, envelopes, totalBudget, totalSpent, totalLeft])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your budget and spending stay in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="income">Monthly income</Label>
        <Input
          id="income"
          type="number"
          min="0"
          placeholder="0.00"
          value={income}
          onChange={(e) => setIncome(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Total left</span>
        </div>
        <span className={`text-lg font-semibold ${totalLeft < 0 ? 'text-red-500' : ''}`}>
          ${totalLeft.toFixed(2)}
        </span>
      </div>

      <div className="space-y-3">
        {envelopes.map((env) => (
          <div key={env.id} className="space-y-2 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-2">
              <Input
                value={env.name}
                onChange={(e) => updateEnvelope(env.id, { name: e.target.value })}
                className="min-h-11 flex-1 font-medium"
                aria-label={`Envelope name`}
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                onClick={() => removeEnvelope(env.id)}
                aria-label={`Remove ${env.name} envelope`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor={`budget-${env.id}`} className="text-xs">Budget</Label>
                <Input
                  id={`budget-${env.id}`}
                  type="number"
                  min="0"
                  value={env.amount}
                  onChange={(e) => updateEnvelope(env.id, { amount: Number(e.target.value) })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`left-${env.id}`} className="text-xs">Left</Label>
                <div className="flex min-h-11 items-center rounded-md border bg-muted/40 px-3 text-sm font-medium">
                  ${(env.amount - env.spent).toFixed(2)}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <Label htmlFor={`spend-${env.id}`} className="text-xs">Add spending</Label>
                <Input
                  id={`spend-${env.id}`}
                  type="number"
                  min="0"
                  placeholder="0.00"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      addSpending(env.id, (e.target as HTMLInputElement).value)
                      ;(e.target as HTMLInputElement).value = ''
                    }
                  }}
                  className="min-h-11"
                />
              </div>
              <Button
                variant="outline"
                className="min-h-11 self-end"
                onClick={(e) => {
                  const input = e.currentTarget.previousElementSibling?.querySelector('input') as HTMLInputElement | null
                  if (input) {
                    addSpending(env.id, input.value)
                    input.value = ''
                  }
                }}
              >
                Add
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border p-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="new-env-name" className="text-xs">New envelope name</Label>
            <Input
              id="new-env-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Dining out"
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="new-env-amount" className="text-xs">Budget amount</Label>
            <Input
              id="new-env-amount"
              type="number"
              min="0"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="0.00"
              className="min-h-11"
            />
          </div>
        </div>
        <Button onClick={addEnvelope} className="min-h-11 w-full">
          <Plus className="mr-2 h-4 w-4" /> Add envelope
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="min-h-11 flex-1" onClick={copySummary}>
          Copy summary
        </Button>
        <Button variant="outline" className="min-h-11 flex-1" onClick={downloadSummary}>
          Download summary
        </Button>
        <Button variant="ghost" className="min-h-11 flex-1" onClick={clearAll}>
          Clear spending
        </Button>
      </div>
    </div>
  )
}
