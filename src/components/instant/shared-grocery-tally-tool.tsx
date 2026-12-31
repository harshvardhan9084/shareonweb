'use client'

// Shared Grocery Tally — log shared grocery purchases with payer and itemized
// cost, then see who owes whom. Everything runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Trash2, Download, Copy } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { roommates: ['Alex', 'Sam', 'Jordan'] }

interface Entry {
  id: string
  item: string
  amount: number
  payer: string
  split: string[]
}

export function SharedGroceryTallyTool() {
  const [settings, set] = useToolSettings('shared-grocery-tally', DEFAULTS)
  const [entries, setEntries] = useState<Entry[]>([])
  const [item, setItem] = useState('')
  const [amount, setAmount] = useState('')
  const [payer, setPayer] = useState(settings.roommates[0] || '')
  const [split, setSplit] = useState<string[]>(settings.roommates)
  const [newRoommate, setNewRoommate] = useState('')

  const addEntry = useCallback(() => {
    const amt = parseFloat(amount)
    if (!item.trim()) {
      toast.error('Enter an item name.')
      return
    }
    if (isNaN(amt)) {
      toast.error('Enter a valid amount.')
      return
    }
    if (!payer) {
      toast.error('Pick who paid.')
      return
    }
    if (split.length === 0) {
      toast.error('Select at least one person to split with.')
      return
    }
    const entry: Entry = {
      id: crypto.randomUUID(),
      item: item.trim(),
      amount: amt,
      payer,
      split,
    }
    setEntries((prev) => [...prev, entry])
    setItem('')
    setAmount('')
  }, [item, amount, payer, split])

  const removeEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }, [])

  const toggleSplit = useCallback((person: string) => {
    setSplit((prev) =>
      prev.includes(person) ? prev.filter((p) => p !== person) : [...prev, person]
    )
  }, [])

  const addRoommate = useCallback(() => {
    const name = newRoommate.trim()
    if (!name) return
    if (settings.roommates.includes(name)) {
      toast.error('That person already exists.')
      return
    }
    set({ roommates: [...settings.roommates, name] })
    setSplit((prev) => [...prev, name])
    setNewRoommate('')
  }, [newRoommate, settings.roommates, set])

  const balances = useMemo(() => {
    const map = new Map<string, number>()
    settings.roommates.forEach((p) => map.set(p, 0))
    entries.forEach((e) => {
      const share = e.amount / e.split.length
      e.split.forEach((p) => {
        map.set(p, (map.get(p) || 0) - share)
      })
      map.set(e.payer, (map.get(e.payer) || 0) + e.amount)
    })
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [entries, settings.roommates])

  const summary = useMemo(() => {
    const lines: string[] = []
    for (let i = 0; i < balances.length; i++) {
      for (let j = i + 1; j < balances.length; j++) {
        const [a, balA] = balances[i]
        const [b, balB] = balances[j]
        if (balA > balB) {
          lines.push(`${a} owes ${b} ${(balA - balB).toFixed(2)}`)
        } else if (balB > balA) {
          lines.push(`${b} owes ${a} ${(balB - balA).toFixed(2)}`)
        }
      }
    }
    return lines
  }, [balances])

  const downloadCSV = useCallback(() => {
    if (entries.length === 0) {
      toast.error('No entries to download yet.')
      return
    }
    const header = 'Item,Amount,Payer,Split\n'
    const rows = entries
      .map((e) => `${e.item},${e.amount.toFixed(2)},${e.payer},"${e.split.join('; ')}"`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'grocery-tally.csv')
  }, [entries])

  const copySummary = useCallback(() => {
    if (summary.length === 0) {
      toast.error('Nothing to summarize yet.')
      return
    }
    copyWithFeedback(summary.join('\n'))
  }, [summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All data stays in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Roommates</Label>
        <div className="flex flex-wrap gap-2">
          {settings.roommates.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => toggleSplit(p)}
              className={`min-h-11 rounded-md border px-3 py-2 text-sm ${
                split.includes(p)
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={newRoommate}
            onChange={(e) => setNewRoommate(e.target.value)}
            placeholder="Add roommate"
            className="min-h-11"
            aria-label="New roommate name"
          />
          <Button variant="outline" className="min-h-11" onClick={addRoommate}>
            Add
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item</Label>
          <Input
            id="item-name"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            placeholder="Milk"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">Amount ($)</Label>
          <Input
            id="amount"
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="payer">Paid by</Label>
          <Select value={payer} onValueChange={setPayer}>
            <SelectTrigger id="payer" className="min-h-11 w-full">
              {payer}
            </SelectTrigger>
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={addEntry} className="min-h-11 w-full">
            Add entry
          </Button>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="rounded-md border">
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Payer</th>
                  <th className="px-3 py-2">Split</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id} className="border-b last:border-0">
                    <td className="px-3 py-2">{e.item}</td>
                    <td className="px-3 py-2">${e.amount.toFixed(2)}</td>
                    <td className="px-3 py-2">{e.payer}</td>
                    <td className="px-3 py-2">{e.split.join(', ')}</td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => removeEntry(e.id)}
                        aria-label={`Remove ${e.item}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {summary.length > 0 && (
        <div className="space-y-2 rounded-md border p-3">
          <h3 className="font-medium">Who pays what</h3>
          <ul className="space-y-1 text-sm">
            {summary.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={copySummary}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadCSV}>
              <Download className="mr-2 h-4 w-4" /> CSV
            </Button>
          </div>
        </div>
      )}

      <TwoStepClear
        question="Clear all entries?"
        onErase={() => {
          setEntries([])
          setSplit(settings.roommates)
        }}
      />
    </div>
  )
}