'use client'

// Delivery Note Maker — creates a printable delivery note with item counts and
// signature lines. All rendering happens client-side using the browser's print
// and PDF capabilities, so nothing leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  company: 'Your Company',
  customer: 'Customer Name',
  noteNumber: 'DN-001',
  date: '',
}

interface LineItem { id: number; description: string; qty: string }

export function DeliveryNoteTool() {
  const [settings, set] = useToolSettings('delivery-note', DEFAULTS)
  const [items, setItems] = useState<LineItem[]>([{ id: 1, description: '', qty: '1' }])

  const addItem = useCallback(() => {
    setItems(prev => [...prev, { id: Date.now(), description: '', qty: '1' }])
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const updateItem = useCallback((id: number, field: keyof LineItem, value: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i))
  }, [])

  const totalQty = items.reduce((sum, item) => sum + (parseInt(item.qty) || 0), 0)
  const validItems = items.filter(i => i.description.trim() && i.qty.trim())

  const printNote = useCallback(() => {
    if (validItems.length === 0) {
      toast.error('Add at least one item with a description and quantity.')
      return
    }
    window.print()
  }, [validItems.length])

  const copySummary = useCallback(() => {
    const lines = validItems.map(i => `${i.qty} × ${i.description}`)
    const text = [
      `Delivery Note: ${settings.noteNumber}`,
      `From: ${settings.company}`,
      `To: ${settings.customer}`,
      `Date: ${settings.date || 'Today'}`,
      '',
      ...lines,
      '',
      `Total items: ${totalQty}`,
    ].join('\n')
    copyWithFeedback(text)
  }, [validItems, settings, totalQty])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This note is created entirely in your browser and never sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input id="company" className="min-h-11" value={settings.company} onChange={e => set({ company: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="customer">Customer</Label>
          <Input id="customer" className="min-h-11" value={settings.customer} onChange={e => set({ customer: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="noteNumber">Note #</Label>
          <Input id="noteNumber" className="min-h-11" value={settings.noteNumber} onChange={e => set({ noteNumber: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" className="min-h-11" value={settings.date} onChange={e => set({ date: e.target.value })} />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Line Items</Label>
        {items.map(item => (
          <div key={item.id} className="flex gap-2">
            <Input
              placeholder="Description"
              className="min-h-11 flex-1"
              value={item.description}
              onChange={e => updateItem(item.id, 'description', e.target.value)}
            />
            <Input
              placeholder="Qty"
              type="number"
              min="1"
              className="min-h-11 w-20"
              value={item.qty}
              onChange={e => updateItem(item.id, 'qty', e.target.value)}
            />
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeItem(item.id)} aria-label="Remove item">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11 w-full" onClick={addItem}>
          <Plus className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </div>

      <div className="rounded-md border p-4">
        <div className="mb-2 text-sm font-medium">Preview</div>
        <div className="space-y-1 text-sm">
          <p className="font-semibold">{settings.company}</p>
          <p>Delivery Note: {settings.noteNumber}</p>
          <p>Customer: {settings.customer}</p>
          <p>Date: {settings.date || 'Today'}</p>
          <div className="my-2 border-t" />
          {validItems.length > 0 ? (
            validItems.map(item => (
              <p key={item.id} className="flex justify-between">
                <span>{item.description}</span>
                <span>× {item.qty}</span>
              </p>
            ))
          ) : (
            <p className="text-muted-foreground">No items yet.</p>
          )}
          <div className="my-2 border-t" />
          <p className="flex justify-between font-medium">
            <span>Total items</span>
            <span>{totalQty}</span>
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Delivered by</p>
              <div className="mt-4 border-t border-dashed" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Received by</p>
              <div className="mt-4 border-t border-dashed" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="min-h-11 flex-1" onClick={printNote}>
          Print / Save PDF
        </Button>
        <Button variant="outline" className="min-h-11 flex-1" onClick={copySummary}>
          Copy Summary
        </Button>
      </div>
    </div>
  )
}
