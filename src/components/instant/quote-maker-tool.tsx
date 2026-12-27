'use client'

// Quote Maker — create a price quotation with line items, validity window,
// and payment terms. Everything is formatted on-device from plain inputs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Plus, Trash2, Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  businessName: '',
  clientName: '',
  quoteNumber: '',
  validityDays: 30,
  paymentTerms: 'Net 30',
  notes: '',
}

interface LineItem {
  id: number
  description: string
  qty: number
  price: number
}

let nextId = 1

function defaultLineItems(): LineItem[] {
  return [{ id: nextId++, description: '', qty: 1, price: 0 }]
}

export function QuoteMakerTool() {
  const [settings, set] = useToolSettings('quote-maker', DEFAULTS)
  const [lineItems, setLineItems] = useState<LineItem[]>(defaultLineItems)

  const updateItem = useCallback((id: number, patch: Partial<LineItem>) => {
    setLineItems((items) => items.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }, [])

  const addItem = useCallback(() => {
    setLineItems((items) => [...items, { id: nextId++, description: '', qty: 1, price: 0 }])
  }, [])

  const removeItem = useCallback((id: number) => {
    setLineItems((items) => items.filter((it) => it.id !== id))
  }, [])

  const total = lineItems.reduce((sum, item) => sum + (item.qty || 0) * (item.price || 0), 0)
  const isValid = settings.businessName.trim() && settings.clientName.trim() && lineItems.some((it) => it.description.trim() && Number(it.qty) > 0 && Number(it.price) > 0)

  const buildQuoteText = useCallback(() => {
    const today = new Date()
    const validUntil = new Date(today)
    validUntil.setDate(validUntil.getDate() + Math.max(1, Number(settings.validityDays) || 30))
    const dateStr = today.toLocaleDateString()
    const validStr = validUntil.toLocaleDateString()
    const lines = [
      'QUOTATION',
      `Business: ${settings.businessName}`,
      `Client: ${settings.clientName}`,
      `Quote #: ${settings.quoteNumber || 'N/A'}`,
      `Date: ${dateStr}`,
      `Valid until: ${validStr}`,
      `Payment terms: ${settings.paymentTerms}`,
      '',
      'Item | Qty | Unit Price | Line Total',
      '---------------------------------------',
      ...lineItems.map((it) => `${it.description} | ${it.qty} | ${(it.price || 0).toFixed(2)} | ${((it.qty || 0) * (it.price || 0)).toFixed(2)}`),
      '---------------------------------------',
      `TOTAL: ${total.toFixed(2)}`,
    ]
    if (settings.notes.trim()) {
      lines.push('', `Notes: ${settings.notes.trim()}`)
    }
    return lines.join('\n')
  }, [settings, lineItems, total])

  const handleCopy = useCallback(async () => {
    if (!isValid) {
      toast.error('Fill in business, client, and at least one complete line item.')
      return
    }
    const ok = await copyWithFeedback(buildQuoteText())
    if (!ok) toast.error('Copy failed.')
  }, [isValid, buildQuoteText])

  const handleDownload = useCallback(() => {
    if (!isValid) {
      toast.error('Fill in business, client, and at least one complete line item.')
      return
    }
    const data = {
      business: settings.businessName,
      client: settings.clientName,
      quoteNumber: settings.quoteNumber,
      date: new Date().toISOString(),
      validUntil: new Date(Date.now() + Math.max(1, Number(settings.validityDays) || 30) * 86400000).toISOString(),
      paymentTerms: settings.paymentTerms,
      items: lineItems.map((it) => ({ description: it.description, qty: it.qty, price: it.price, total: (it.qty || 0) * (it.price || 0) })),
      total,
      notes: settings.notes,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const filename = `${settings.quoteNumber || 'quote'}.json`
    downloadBlob(blob, filename)
  }, [isValid, settings, lineItems, total])

  const handleClear = useCallback(() => {
    set({ businessName: '', clientName: '', quoteNumber: '', validityDays: 30, paymentTerms: 'Net 30', notes: '' })
    setLineItems(defaultLineItems())
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="business">Business name</Label>
          <Input id="business" value={settings.businessName} onChange={(e) => set({ businessName: e.target.value })} placeholder="Your business" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client">Client name</Label>
          <Input id="client" value={settings.clientName} onChange={(e) => set({ clientName: e.target.value })} placeholder="Client company" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="quote-number">Quote number</Label>
          <Input id="quote-number" value={settings.quoteNumber} onChange={(e) => set({ quoteNumber: e.target.value })} placeholder="e.g. Q-001" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="validity">Validity (days)</Label>
          <Input id="validity" type="number" min={1} value={settings.validityDays} onChange={(e) => set({ validityDays: Number(e.target.value) })} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="terms">Payment terms</Label>
        <Select value={settings.paymentTerms} onValueChange={(v) => set({ paymentTerms: v })}>
          <SelectTrigger id="terms" className="min-h-11 w-full">
            <span>{settings.paymentTerms}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Due on receipt">Due on receipt</SelectItem>
            <SelectItem value="Net 15">Net 15</SelectItem>
            <SelectItem value="Net 30">Net 30</SelectItem>
            <SelectItem value="Net 60">Net 60</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Line items</Label>
          <Button variant="outline" size="sm" onClick={addItem} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add item
          </Button>
        </div>
        {lineItems.map((item) => (
          <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_80px_120px_auto]">
            <Input value={item.description} onChange={(e) => updateItem(item.id, { description: e.target.value })} placeholder="Description" className="min-h-11" aria-label="Item description" />
            <Input type="number" min={0} value={item.qty} onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) })} placeholder="Qty" className="min-h-11" aria-label="Quantity" />
            <Input type="number" min={0} step="0.01" value={item.price} onChange={(e) => updateItem(item.id, { price: Number(e.target.value) })} placeholder="Price" className="min-h-11" aria-label="Unit price" />
            <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)} disabled={lineItems.length === 1} className="min-h-11 min-w-11" aria-label="Remove item">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <div className="text-right text-sm font-medium">Total: ${total.toFixed(2)}</div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea id="notes" value={settings.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Terms, instructions, thanks..." className="min-h-20" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" /> Copy quote
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Download JSON
        </Button>
        <TwoStepClear question="Clear all fields?" onErase={handleClear} />
      </div>

      {isValid && (
        <div className="rounded-md border bg-background p-4">
          <pre className="whitespace-pre-wrap text-sm">{buildQuoteText()}</pre>
        </div>
      )}
    </div>
  )
}