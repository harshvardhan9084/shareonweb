'use client'

// Petty Cash Log — track petty cash expenses with a running balance,
// per-category totals, and CSV export. All data stays in this browser tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { float: 100, category: 'Office Supplies' }

const CATEGORIES = ['Office Supplies', 'Travel', 'Meals', 'Utilities', 'Other']

interface Entry {
  date: string
  amount: number
  vendor: string
  category: string
  note: string
}

function csvCell(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function makeCsv(entries: Entry[]): string {
  const header = ['Date', 'Amount', 'Vendor', 'Category', 'Note']
  const rows = entries.map(e => [e.date, e.amount.toFixed(2), e.vendor, e.category, e.note].map(csvCell).join(','))
  return [header.join(','), ...rows].join('\n')
}

export function PettyCashReceiptLogTool() {
  const [settings, set] = useToolSettings('petty-cash-receipt-log', DEFAULTS)
  const [entries, setEntries] = useState<Entry[]>([])
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [amount, setAmount] = useState('')
  const [vendor, setVendor] = useState('')
  const [note, setNote] = useState('')

  const totalSpent = useMemo(() => entries.reduce((sum, e) => sum + e.amount, 0), [entries])
  const balance = settings.float - totalSpent
  const overFloat = balance < 0

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {}
    for (const e of entries) totals[e.category] = (totals[e.category] || 0) + e.amount
    return totals
  }, [entries])

  const addEntry = useCallback(() => {
    const amt = Number(amount)
    if (!date) { toast.error('Pick a date.'); return }
    if (!amount || Number.isNaN(amt) || amt <= 0) { toast.error('Enter a valid amount.'); return }
    if (!vendor.trim()) { toast.error('Enter a vendor name.'); return }
    const entry: Entry = { date, amount: amt, vendor: vendor.trim(), category: settings.category, note: note.trim() }
    setEntries(prev => [...prev, entry])
    setAmount(''); setVendor(''); setNote('')
    if (settings.float - totalSpent - amt < 0) toast.warning('This expense puts you over your float.')
  }, [date, amount, vendor, note, settings.category, settings.float, totalSpent])

  const csvBlob = useMemo(() => new Blob([makeCsv(entries)], { type: 'text/csv;charset=utf-8' }), [entries])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All entries stay on this device. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="float">Starting float ($)</Label>
          <Input id="float" type="number" min="0" step="0.01" value={settings.float} onChange={e => set({ float: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select value={settings.category} onValueChange={v => set({ category: v })}>
            <SelectTrigger id="category" className="min-h-11">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 rounded-lg border bg-background p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="expense-date">Date</Label>
            <Input id="expense-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expense-amount">Amount ($)</Label>
            <Input id="expense-amount" type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} className="min-h-11" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="expense-vendor">Vendor</Label>
          <Input id="expense-vendor" placeholder="e.g. Office Depot" value={vendor} onChange={e => setVendor(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expense-note">Note (optional)</Label>
          <Textarea id="expense-note" rows={2} placeholder="What was this for?" value={note} onChange={e => setNote(e.target.value)} className="min-h-11" />
        </div>
        <Button onClick={addEntry} className="min-h-11 w-full sm:w-auto">Add Expense</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Running Balance</p>
          <p className={`text-2xl font-bold ${overFloat ? 'text-destructive' : ''}`}>${balance.toFixed(2)}</p>
          {overFloat && <p className="text-xs text-destructive mt-1">Over float — check spending.</p>}
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Total Spent</p>
          <p className="text-2xl font-bold">${totalSpent.toFixed(2)}</p>
        </div>
        <div className="rounded-lg border p-4">
          <p className="text-sm text-muted-foreground">Entries</p>
          <p className="text-2xl font-bold">{entries.length}</p>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="rounded-lg border p-4 space-y-2">
          <p className="text-sm font-medium">Category Totals</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(categoryTotals).map(([cat, total]) => (
              <div key={cat} className="flex justify-between text-sm">
                <span className="text-muted-foreground">{cat}</span>
                <span className="font-medium">${total.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <DownloadAllButton files={[{ name: 'petty-cash-log.csv', blob: csvBlob }]} archiveName="petty-cash-log.zip" />
            <TwoStepClear
              question="Clear all entries?"
              onErase={() => setEntries([])}
              confirmLabel="Clear"
              keepLabel="Cancel"
            />
          </div>
          <div className="max-h-64 overflow-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted text-left">
                <tr>
                  <th className="p-2">Date</th>
                  <th className="p-2">Amount</th>
                  <th className="p-2">Vendor</th>
                  <th className="p-2">Category</th>
                  <th className="p-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-2">{e.date}</td>
                    <td className="p-2">${e.amount.toFixed(2)}</td>
                    <td className="p-2">{e.vendor}</td>
                    <td className="p-2">{e.category}</td>
                    <td className="p-2">{e.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
