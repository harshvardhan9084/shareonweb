'use client'

// Warranty Tracker — a local, on-device log of purchases, warranty end dates,
// and receipt notes. Data persists in localStorage so nothing leaves your browser.

import { useCallback, useMemo, useState } from 'react'
import { CalendarClock, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

type WarrantyItem = {
  id: string
  name: string
  purchaseDate: string
  months: number
  notes: string
}

export function WarrantyTrackerTool() {
  const [items, setItems] = useState<WarrantyItem[]>(() => {
    try {
      const raw = localStorage.getItem('sow-warranty-tracker-v1')
      const parsed = raw ? (JSON.parse(raw) as WarrantyItem[]) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })
  const [name, setName] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [months, setMonths] = useState('12')
  const [notes, setNotes] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'expired'>('all')

  const saveItems = useCallback((next: WarrantyItem[]) => {
    setItems(next)
    try {
      localStorage.setItem('sow-warranty-tracker-v1', JSON.stringify(next))
    } catch {
      toast.error('Could not save to local storage.')
    }
  }, [])

  const endDate = useCallback((purchase: string, monthsCount: number) => {
    const d = new Date(purchase + 'T00:00:00')
    d.setMonth(d.getMonth() + monthsCount)
    return d
  }, [])

  const remainingDays = useCallback((end: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return Math.ceil((end.getTime() - today.getTime()) / 86400000)
  }, [])

  const addItem = useCallback(() => {
    if (!name.trim()) {
      toast.error('Enter an item name.')
      return
    }
    if (!purchaseDate) {
      toast.error('Pick a purchase date.')
      return
    }
    const monthsNum = Number(months)
    if (!Number.isFinite(monthsNum) || monthsNum <= 0 || monthsNum > 1200) {
      toast.error('Warranty length must be between 1 and 1200 months.')
      return
    }
    if (name.trim().length > 200) {
      toast.error('Item name is too long (max 200 characters).')
      return
    }
    if (notes.trim().length > 2000) {
      toast.error('Notes are too long (max 2000 characters).')
      return
    }
    const item: WarrantyItem = {
      id: crypto.randomUUID(),
      name: name.trim(),
      purchaseDate,
      months: monthsNum,
      notes: notes.trim().slice(0, 2000),
    }
    saveItems([item, ...items])
    setName('')
    setPurchaseDate('')
    setMonths('12')
    setNotes('')
    toast.success('Warranty added.')
  }, [name, purchaseDate, months, notes, items, saveItems])

  const removeItem = useCallback((id: string) => {
    saveItems(items.filter((i) => i.id !== id))
    toast.success('Item removed.')
  }, [items, saveItems])

  const enriched = useMemo(() => {
    return items
      .map((item) => {
        const end = endDate(item.purchaseDate, item.months)
        const days = remainingDays(end)
        return { ...item, end, days }
      })
      .sort((a, b) => a.days - b.days)
  }, [items, endDate, remainingDays])

  const filtered = useMemo(() => {
    if (filter === 'active') return enriched.filter((i) => i.days >= 0)
    if (filter === 'expired') return enriched.filter((i) => i.days < 0)
    return enriched
  }, [enriched, filter])

  const activeCount = enriched.filter((i) => i.days >= 0).length

  const todayStr = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All warranty data stays in this browser's local storage." />
      <div className="flex items-center gap-2">
        <CalendarClock className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Warranty Tracker</h2>
      </div>

      <div className="grid gap-3 rounded-lg border p-4">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item name</Label>
          <Input
            id="item-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Laptop"
            className="min-h-11"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="purchase-date">Purchase date</Label>
            <Input
              id="purchase-date"
              type="date"
              max={todayStr}
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="warranty-months">Warranty (months)</Label>
            <select
              id="warranty-months"
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className="min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="3">3 months</option>
              <option value="6">6 months</option>
              <option value="12">12 months</option>
              <option value="24">24 months</option>
              <option value="36">36 months</option>
              <option value="60">60 months</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="receipt-notes">Receipt notes</Label>
          <Textarea
            id="receipt-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Store number, serial, receipt details…"
            rows={2}
            className="min-h-11"
          />
        </div>
        <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add Warranty
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline">{activeCount} active</Badge>
          <Badge variant="outline">{enriched.length - activeCount} expired</Badge>
        </div>
        <div className="flex gap-1" role="group" aria-label="Filter warranties">
          {(['all', 'active', 'expired'] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter(f)}
              className="min-h-11 capitalize"
              aria-pressed={filter === f}
            >
              {f}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">No warranties {filter} yet. Add one above.</p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((item) => (
            <li key={item.id} className="rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium break-words">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Bought {item.purchaseDate} · {item.months} mo
                  </p>
                  <p className="text-xs">
                    Ends {item.end.toLocaleDateString()} ·{' '}
                    <span className={cn(item.days < 0 ? 'text-destructive' : 'text-emerald-600')}>
                      {item.days >= 0 ? `${item.days} days left` : `${Math.abs(item.days)} days ago`}
                    </span>
                  </p>
                  {item.notes && <p className="mt-1 break-words text-xs text-muted-foreground">{item.notes}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeItem(item.id)}
                  aria-label={`Remove ${item.name}`}
                  className="min-h-11 min-w-11 shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && (
        <>
          <Separator />
          <TwoStepClear
            onClear={() => saveItems([])}
            confirmLabel="Clear all warranties?"
            className="w-full sm:w-auto"
          />
        </>
      )}
    </div>
  )
}
