'use client'

// Bill Reminder List — track recurring bill due dates with urgency colors.
// Everything runs locally in this tab; bill data is never sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Plus, Trash2, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

type Bill = {
  id: string
  name: string
  amount: string
  dueDay: number
  cycle: 'monthly' | 'yearly'
}

export function BillReminderTool() {
  const [bills, setBills] = useState<Bill[]>([])
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDay, setDueDay] = useState('1')
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly')
  const persisted = useToolSettings('bill-reminder', { bills: [] })
  const settingsBills = (persisted.get() as { bills?: Bill[] }).bills ?? []
  const [loaded, setLoaded] = useState(false)

  if (!loaded && settingsBills.length > 0) {
    setBills(settingsBills)
    setLoaded(true)
  }

  const addBill = useCallback(() => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error('Give this bill a name.')
      return
    }
    if (trimmedName.length > 60) {
      toast.error('Bill name must be 60 characters or fewer.')
      return
    }
    const day = parseInt(dueDay, 10)
    if (isNaN(day) || day < 1 || day > 31) {
      toast.error('Due day must be between 1 and 31.')
      return
    }
    const trimmedAmount = amount.trim()
    if (trimmedAmount && (isNaN(Number(trimmedAmount)) || Number(trimmedAmount) < 0 || Number(trimmedAmount) > 999999)) {
      toast.error('Amount must be a positive number under 999,999.')
      return
    }
    const newBill: Bill = {
      id: crypto.randomUUID(),
      name: trimmedName,
      amount: trimmedAmount || '—',
      dueDay: day,
      cycle,
    }
    const updated = [...bills, newBill]
    setBills(updated)
    persisted.set({ bills: updated })
    setName('')
    setAmount('')
    setDueDay('1')
    toast.success('Bill added.')
  }, [bills, name, amount, dueDay, cycle, persisted])

  const removeBill = useCallback((id: string) => {
    const updated = bills.filter((b) => b.id !== id)
    setBills(updated)
    persisted.set({ bills: updated })
    toast.success('Bill removed.')
  }, [bills, persisted])

  const clearAll = useCallback(() => {
    setBills([])
    persisted.set({ bills: [] })
    toast.success('All bills cleared.')
  }, [persisted])

  const download = useCallback(() => {
    if (bills.length === 0) {
      toast.error('Add a bill first.')
      return
    }
    const data = JSON.stringify({ exportedAt: new Date().toISOString(), bills }, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    downloadBlob(blob, safeFilename('bill-reminder-list.json'))
  }, [bills])

  const daysUntil = useCallback((dueDay: number, cycle: 'monthly' | 'yearly') => {
    const now = new Date()
    const today = now.getDate()
    const thisMonth = now.getMonth()
    const thisYear = now.getFullYear()
    const daysInMonth = new Date(thisYear, thisMonth + 1, 0).getDate()
    const clampedDay = Math.min(dueDay, daysInMonth)
    let target = new Date(thisYear, thisMonth, clampedDay)
    if (target.getTime() < now.getTime()) {
      if (cycle === 'monthly') {
        const nextMonthDays = new Date(thisYear, thisMonth + 2, 0).getDate()
        target = new Date(thisYear, thisMonth + 1, Math.min(dueDay, nextMonthDays))
      } else {
        const nextYearDays = new Date(thisYear + 1, thisMonth + 1, 0).getDate()
        target = new Date(thisYear + 1, thisMonth, Math.min(dueDay, nextYearDays))
      }
    }
    return Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 86400000))
  }, [])

  const urgency = useCallback((days: number) => {
    if (days <= 1) return { label: 'Due soon', className: 'bg-red-100 text-red-700 border-red-200' }
    if (days <= 3) return { label: 'Urgent', className: 'bg-orange-100 text-orange-700 border-orange-200' }
    if (days <= 7) return { label: 'Coming up', className: 'bg-yellow-100 text-yellow-700 border-yellow-200' }
    return { label: 'On track', className: 'bg-green-100 text-green-700 border-green-200' }
  }, [])

  const sortedBills = useMemo(() => {
    return [...bills].sort((a, b) => daysUntil(a.dueDay, a.cycle) - daysUntil(b.dueDay, b.cycle))
  }, [bills, daysUntil])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your bills stay on this device." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bill-name">Bill name</Label>
          <Input id="bill-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Internet" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bill-amount">Amount (optional)</Label>
          <Input id="bill-amount" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 49.99" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bill-day">Due day</Label>
          <Input id="bill-day" type="number" min={1} max={31} value={dueDay} onChange={(e) => setDueDay(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bill-cycle">Cycle</Label>
          <Select value={cycle} onValueChange={(v) => setCycle(v as 'monthly' | 'yearly')}>
            <SelectTrigger id="bill-cycle" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="yearly">Yearly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={addBill} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add bill
      </Button>
      {sortedBills.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Your bills</h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
              <TwoStepClear onConfirm={clearAll} />
            </div>
          </div>
          <ul className="space-y-2">
            {sortedBills.map((bill) => {
              const days = daysUntil(bill.dueDay, bill.cycle)
              const u = urgency(days)
              return (
                <li key={bill.id} className={cn('flex flex-wrap items-center justify-between gap-3 rounded-md border p-3', u.className)}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{bill.name}</p>
                    <p className="text-xs opacity-80">
                      {bill.amount} · day {bill.dueDay} · {bill.cycle} · {days} day{days === 1 ? '' : 's'} left
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border px-2 py-0.5 text-xs font-medium">{u.label}</span>
                    <Button variant="ghost" size="sm" className="min-h-11 px-2" onClick={() => removeBill(bill.id)} aria-label={`Remove ${bill.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
