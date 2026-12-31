'use client'

// Pocket Money Ledger — track allowance, chores, and spending for kids.
// All data is kept in browser storage and never sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { children: [] as Array<{ name: string; balance: number }>, transactions: [] as Array<{ child: string; type: 'allowance' | 'chore' | 'spending'; amount: number; note: string }> }

export function AllowanceLedgerTool() {
  const [settings, set] = useToolSettings('allowance-ledger', DEFAULTS)
  const [childName, setChildName] = useState('')
  const [txChild, setTxChild] = useState('')
  const [txType, setTxType] = useState<'allowance' | 'chore' | 'spending'>('allowance')
  const [txAmount, setTxAmount] = useState('')
  const [txNote, setTxNote] = useState('')

  const addChild = useCallback(() => {
    const name = childName.trim()
    if (!name) {
      toast.error('Enter a child\'s name first.')
      return
    }
    if (settings.children.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      toast.error('That child already exists.')
      return
    }
    set({ children: [...settings.children, { name, balance: 0 }] })
    setChildName('')
    toast.success('Child added.')
  }, [childName, settings.children, set])

  const addTransaction = useCallback(() => {
    if (!txChild) {
      toast.error('Pick a child.')
      return
    }
    const amount = parseFloat(txAmount)
    if (isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount greater than zero.')
      return
    }
    const delta = txType === 'spending' ? -amount : amount
    const updatedChildren = settings.children.map((c) =>
      c.name === txChild ? { ...c, balance: c.balance + delta } : c
    )
    set({
      children: updatedChildren,
      transactions: [
        ...settings.transactions,
        { child: txChild, type: txType, amount, note: txNote.trim() },
      ],
    })
    setTxAmount('')
    setTxNote('')
    toast.success('Transaction recorded.')
  }, [txChild, txType, txAmount, txNote, settings, set])

  const exportJSON = useCallback(() => {
    const data = { children: settings.children, transactions: settings.transactions }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'allowance-ledger.json')
  }, [settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All ledger data stays in this browser tab — nothing is uploaded." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Children</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <div className="flex-1 space-y-2">
              <Label htmlFor="child-name">Child&apos;s name</Label>
              <Input
                id="child-name"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="e.g. Mia"
                className="min-h-11"
              />
            </div>
            <Button onClick={addChild} className="mt-7 min-h-11">Add</Button>
          </div>
          {settings.children.length === 0 ? (
            <p className="text-sm text-muted-foreground">No children yet. Add one above.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {settings.children.map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-md border p-3">
                  <span className="font-medium">{c.name}</span>
                  <Badge variant="secondary" className="min-h-8">
                    {c.balance.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add Transaction</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tx-child">Child</Label>
              <Select value={txChild} onValueChange={(v) => setTxChild(v)}>
                <SelectTrigger id="tx-child" className="min-h-11 w-full">
                  <SelectValue placeholder="Select child" />
                </SelectTrigger>
                <SelectContent>
                  {settings.children.map((c) => (
                    <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tx-type">Type</Label>
              <Select value={txType} onValueChange={(v) => setTxType(v as 'allowance' | 'chore' | 'spending')}>
                <SelectTrigger id="tx-type" className="min-h-11 w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="allowance">Allowance</SelectItem>
                  <SelectItem value="chore">Chore</SelectItem>
                  <SelectItem value="spending">Spending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tx-amount">Amount</Label>
              <Input
                id="tx-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="0.00"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tx-note">Note (optional)</Label>
              <Input
                id="tx-note"
                value={txNote}
                onChange={(e) => setTxNote(e.target.value)}
                placeholder="e.g. vacuumed"
                className="min-h-11"
              />
            </div>
          </div>
          <Button onClick={addTransaction} className="min-h-11 w-full sm:w-auto">Record</Button>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportJSON} className="min-h-11">Download JSON</Button>
        <TwoStepClear
          question="Clear all children and transactions?"
          onErase={() => set({ children: [], transactions: [] })}
        />
      </div>
    </div>
  )
}
