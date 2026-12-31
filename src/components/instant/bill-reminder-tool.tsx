'use client'

// Bill Reminder List — track recurring bill due dates with urgency colors.
// Everything runs on this device; bills are stored in browser local storage.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Trash2 } from 'lucide-react'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  bills: [] as { id: number; name: string; amount: string; dueDay: number; frequency: string }[],
}

type Bill = { id: number; name: string; amount: string; dueDay: number; frequency: string }

function nextDueDate(dueDay: number, frequency: string): Date {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  let year = currentYear
  let month = currentMonth

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const day = Math.min(dueDay, daysInMonth)

  if (frequency === 'one-time') {
    const candidate = new Date(year, month, day)
    if (candidate < new Date(year, month, now.getDate())) {
      return new Date(year, month + 1, day)
    }
    return candidate
  }

  if (frequency === 'weekly') {
    const target = new Date(year, month, day)
    const diff = (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    if (diff < 0) {
      target.setDate(target.getDate() + 7 * Math.ceil(-diff / 7))
    }
    return target
  }

  // monthly or yearly
  if (frequency === 'yearly') {
    const candidate = new Date(year, month, day)
    if (candidate < new Date(year, month, now.getDate())) {
      return new Date(year + 1, month, day)
    }
    return candidate
  }

  // monthly default
  const candidate = new Date(year, month, day)
  if (candidate < new Date(year, month, now.getDate())) {
    return new Date(year, month + 1, day)
  }
  return candidate
}

function daysUntil(date: Date): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

function urgencyColor(days: number): string {
  if (days <= 0) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
  if (days <= 3) return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
  return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
}

export function BillReminderTool() {
  const [settings, set] = useToolSettings('bill-reminder', DEFAULTS)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDay, setDueDay] = useState('1')
  const [frequency, setFrequency] = useState('monthly')

  const bills = useMemo(() => settings.bills || [], [settings.bills])

  const addBill = useCallback(() => {
    const trimmedName = name.trim()
    const dueDayNum = parseInt(dueDay, 10)
    if (!trimmedName) {
      toast.error('Enter a bill name first.')
      return
    }
    if (isNaN(dueDayNum) || dueDayNum < 1 || dueDayNum > 31) {
      toast.error('Due day must be between 1 and 31.')
      return
    }
    const newBill: Bill = {
      id: Date.now(),
      name: trimmedName,
      amount: amount.trim(),
      dueDay: dueDayNum,
      frequency,
    }
    set({ bills: [...bills, newBill] })
    setName('')
    setAmount('')
    setDueDay('1')
    setFrequency('monthly')
    toast.success('Bill added.')
  }, [name, amount, dueDay, frequency, bills, set])

  const removeBill = useCallback(
    (id: number) => {
      set({ bills: bills.filter((b) => b.id !== id) })
    },
    [bills, set]
  )

  const downloadCSV = useCallback(() => {
    if (bills.length === 0) {
      toast.error('Add at least one bill first.')
      return
    }
    const header = 'Name,Amount,Due Day,Frequency,Next Due Date,Days Remaining\n'
    const rows = bills
      .map((b) => {
        const next = nextDueDate(b.dueDay, b.frequency)
        const days = daysUntil(next)
        return `${b.name},${b.amount},${b.dueDay},${b.frequency},${next.toLocaleDateString()},${days}`
      })
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('bill-reminders.csv'))
  }, [bills])

  const billEntries = useMemo(() => {
    return bills.map((b) => {
      const next = nextDueDate(b.dueDay, b.frequency)
      const days = daysUntil(next)
      return { ...b, next, days }
    })
  }, [bills])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your bills are stored only in this browser's local storage. Nothing is sent anywhere." />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bill-name">Bill name</Label>
          <Input
            id="bill-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Electricity"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bill-amount">Amount (optional)</Label>
          <Input
            id="bill-amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 49.99"
            inputMode="decimal"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bill-due-day">Due day</Label>
          <Input
            id="bill-due-day"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            type="number"
            min={1}
            max={31}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bill-frequency">Frequency</Label>
          <Select value={frequency} onValueChange={(v) => setFrequency(v)}>
            <SelectTrigger id="bill-frequency" className="min-h-11 w-full">
              <SelectValue placeholder="Frequency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="one-time">One-time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button onClick={addBill} className="min-h-11 w-full sm:w-auto">
        Add bill
      </Button>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Your bills</h2>
        {billEntries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bills added yet. Add your first bill above.</p>
        ) : (
          <ul className="space-y-2">
            {billEntries.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-md border border-border p-3"
              >
                <span
                  className={`inline-flex h-2 w-2 shrink-0 rounded-full ${urgencyColor(b.days)}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {b.amount ? `${b.amount} · ` : ''}
                    Due {b.next.toLocaleDateString()} · {b.days <= 0 ? 'overdue' : `${b.days} day${b.days === 1 ? '' : 's'} left`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => removeBill(b.id)}
                  aria-label={`Remove ${b.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="min-h-11" onClick={downloadCSV}>
          Download CSV
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => copyWithFeedback(
            billEntries
              .map((b) => `${b.name} — ${b.amount ? b.amount + ' ' : ''}due ${b.next.toLocaleDateString()}`)
              .join('\n')
          )}
          disabled={billEntries.length === 0}
        >
          Copy summary
        </Button>
      </div>
    </div>
  )
}
