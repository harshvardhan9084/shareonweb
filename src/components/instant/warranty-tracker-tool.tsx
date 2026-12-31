'use client'

// Warranty Tracker — track purchases, warranty end dates, and receipt notes
// locally in the browser. All data stays in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface WarrantyItem {
  id: string
  name: string
  purchaseDate: string
  warrantyMonths: number
  notes: string
  endDate: string
}

const DEFAULTS = { items: [] as WarrantyItem[] }

function calcEndDate(purchaseDate: string, months: number): string {
  const d = new Date(purchaseDate + 'T00:00:00')
  if (isNaN(d.getTime())) return ''
  d.setMonth(d.getMonth() + months)
  return d.toISOString().slice(0, 10)
}

function daysUntil(dateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr + 'T00:00:00')
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function WarrantyTrackerTool() {
  const [settings, set] = useToolSettings('warranty-tracker', DEFAULTS)
  const [name, setName] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [warrantyMonths, setWarrantyMonths] = useState('12')
  const [notes, setNotes] = useState('')

  const items = useMemo(() => {
    return [...settings.items].sort((a, b) => a.endDate.localeCompare(b.endDate))
  }, [settings.items])

  const addItem = useCallback(() => {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error('Enter an item name.')
      return
    }
    if (!purchaseDate) {
      toast.error('Pick a purchase date.')
      return
    }
    const months = parseInt(warrantyMonths, 10)
    if (isNaN(months) || months < 0) {
      toast.error('Warranty length must be 0 or more months.')
      return
    }
    const endDate = calcEndDate(purchaseDate, months)
    if (!endDate) {
      toast.error('Invalid date.')
      return
    }
    const item: WarrantyItem = {
      id: crypto.randomUUID(),
      name: trimmedName,
      purchaseDate,
      warrantyMonths: months,
      notes: notes.trim(),
      endDate,
    }
    set({ items: [...settings.items, item] })
    setName('')
    setPurchaseDate('')
    setWarrantyMonths('12')
    setNotes('')
    toast.success('Item added.')
  }, [name, purchaseDate, warrantyMonths, notes, settings.items, set])

  const removeItem = useCallback((id: string) => {
    set({ items: settings.items.filter((i) => i.id !== id) })
  }, [settings.items, set])

  const copyAll = useCallback(() => {
    if (items.length === 0) {
      toast.error('Nothing to copy yet.')
      return
    }
    const lines = items.map((i) => {
      const status = daysUntil(i.endDate) < 0 ? 'Expired' : daysUntil(i.endDate) <= 30 ? 'Expiring soon' : 'Active'
      return `${i.name} | Purchase: ${i.purchaseDate} | Ends: ${i.endDate} | ${status}${i.notes ? ' | Notes: ' + i.notes : ''}`
    })
    copyWithFeedback(lines.join('\n'))
  }, [items])

  const clearAll = useCallback(() => {
    set({ items: [] })
    toast.success('All items cleared.')
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your warranty data stays in this tab on this device. Nothing is uploaded." />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item name</Label>
          <Input id="item-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Laptop" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchase-date">Purchase date</Label>
          <Input id="purchase-date" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="warranty-months">Warranty length (months)</Label>
          <Input id="warranty-months" type="number" min={0} value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="item-notes">Receipt notes (optional)</Label>
          <Textarea id="item-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Store, serial number, return policy..." className="min-h-20" />
        </div>
      </div>
      <Button onClick={addItem} className="min-h-11 w-full sm:w-auto">Add item</Button>
      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyAll} className="min-h-11">Copy list</Button>
            <TwoStepClear
              question="Are you sure you want to clear all items?"
              onErase={clearAll}
              className="min-h-11"
            />
          </div>
          <ul className="space-y-2">
            {items.map((item) => {
              const days = daysUntil(item.endDate)
              const status = days < 0 ? 'expired' : days <= 30 ? 'soon' : 'active'
              return (
                <li key={item.id} className="rounded-md border bg-background p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Purchased {item.purchaseDate} · Warranty ends {item.endDate}
                      </p>
                      {item.notes && <p className="mt-1 text-sm text-muted-foreground">{item.notes}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={status === 'expired' ? 'destructive' : status === 'soon' ? 'secondary' : 'default'}>
                        {status === 'expired' ? 'Expired' : status === 'soon' ? 'Expiring soon' : 'Active'}
                      </Badge>
                      <Button variant="ghost" size="sm" onClick={() => removeItem(item.id)} className="min-h-11">Remove</Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">No items yet. Add your first purchase above.</p>
      )}
    </div>
  )
}