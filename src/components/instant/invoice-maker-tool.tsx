'use client'

// Invoice Maker — build a professional invoice with line items, GST and PDF export.
// Everything is generated in the browser using the Canvas API and pdf-lib.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Plus, Trash2 } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  businessName: 'Your Business',
  clientName: 'Client Name',
  gstRate: '0',
}

interface LineItem {
  desc: string
  qty: number
  price: number
}

export function InvoiceMakerTool() {
  const [settings, set] = useToolSettings('invoice-maker', DEFAULTS)
  const [items, setItems] = useState<LineItem[]>([{ desc: 'Service', qty: 1, price: 100 }])

  const gst = parseFloat(settings.gstRate) || 0
  const subtotal = items.reduce((s, it) => s + it.qty * it.price, 0)
  const tax = subtotal * (gst / 100)
  const total = subtotal + tax

  const updateItem = useCallback((i: number, patch: Partial<LineItem>) => {
    setItems(prev => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)))
  }, [])

  const addItem = useCallback(() => {
    setItems(prev => [...prev, { desc: '', qty: 1, price: 0 }])
  }, [])

  const removeItem = useCallback((i: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== i))
  }, [])

  const validate = useCallback(() => {
    if (!settings.businessName.trim()) {
      toast.error('Business name is required.')
      return false
    }
    if (!settings.clientName.trim()) {
      toast.error('Client name is required.')
      return false
    }
    if (items.length === 0 || items.some(it => !it.desc.trim() || it.qty <= 0 || it.price < 0)) {
      toast.error('Add at least one valid line item.')
      return false
    }
    return true
  }, [settings.businessName, settings.clientName, items])

  const renderPdf = useCallback(async () => {
    if (!validate()) return
    const { PDFDocument, rgb } = await import('pdf-lib')
    const doc = await PDFDocument.create()
    const page = doc.addPage([595, 842])
    const black = rgb(0.1, 0.1, 0.1)
    const gray = rgb(0.45, 0.45, 0.45)

    page.drawText(settings.businessName.slice(0, 60), { x: 50, y: 780, size: 24, color: black })
    page.drawText(`Invoice for ${settings.clientName.slice(0, 60)}`, { x: 50, y: 750, size: 14, color: gray })
    page.drawText(`GST Rate: ${gst}%`, { x: 50, y: 730, size: 12, color: gray })

    let y = 680
    page.drawText('Description', { x: 50, y, size: 12, color: black })
    page.drawText('Qty', { x: 350, y, size: 12, color: black })
    page.drawText('Price', { x: 430, y, size: 12, color: black })
    page.drawText('Amount', { x: 510, y, size: 12, color: black })
    y -= 20

    for (const item of items) {
      page.drawText(item.desc.slice(0, 40), { x: 50, y, size: 11, color: black })
      page.drawText(String(item.qty), { x: 350, y, size: 11, color: black })
      page.drawText(item.price.toFixed(2), { x: 430, y, size: 11, color: black })
      page.drawText((item.qty * item.price).toFixed(2), { x: 510, y, size: 11, color: black })
      y -= 18
      if (y < 60) break
    }

    y -= 20
    page.drawText(`Subtotal: $${subtotal.toFixed(2)}`, { x: 430, y, size: 12, color: black })
    y -= 16
    page.drawText(`GST (${gst}%): $${tax.toFixed(2)}`, { x: 430, y, size: 12, color: black })
    y -= 16
    page.drawText(`Total: $${total.toFixed(2)}`, { x: 430, y, size: 14, color: black })

    const bytes = await doc.save()
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'invoice.pdf')
  }, [settings.businessName, settings.clientName, gst, items, subtotal, tax, total, validate])

  const copySummary = useCallback(async () => {
    if (!validate()) return
    const lines = [
      `Invoice from ${settings.businessName}`,
      `Client: ${settings.clientName}`,
      `GST: ${gst}%`,
      '',
      ...items.map(it => `${it.desc} x${it.qty} @ $${it.price.toFixed(2)} = $${(it.qty * it.price).toFixed(2)}`),
      '',
      `Subtotal: $${subtotal.toFixed(2)}`,
      `GST: $${tax.toFixed(2)}`,
      `Total: $${total.toFixed(2)}`,
    ]
    await copyWithFeedback(lines.join('\n'))
  }, [settings.businessName, settings.clientName, gst, items, subtotal, tax, total, validate])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your invoice data stays in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="biz">Business Name</Label>
        <Input id="biz" value={settings.businessName} onChange={(e) => set({ businessName: e.target.value })} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="client">Client Name</Label>
        <Input id="client" value={settings.clientName} onChange={(e) => set({ clientName: e.target.value })} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="gst">GST Rate (%)</Label>
        <Select value={settings.gstRate} onValueChange={(v) => set({ gstRate: v })}>
          <SelectTrigger id="gst" className="min-h-11 w-full">
            <span>{settings.gstRate}%</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">0%</SelectItem>
            <SelectItem value="5">5%</SelectItem>
            <SelectItem value="12">12%</SelectItem>
            <SelectItem value="18">18%</SelectItem>
            <SelectItem value="28">28%</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Line Items</Label>
        {items.map((item, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center">
            <Input
              placeholder="Description"
              value={item.desc}
              onChange={(e) => updateItem(i, { desc: e.target.value })}
              className="min-h-11 flex-1"
              aria-label={`Item ${i + 1} description`}
            />
            <Input
              type="number"
              min="1"
              placeholder="Qty"
              value={item.qty}
              onChange={(e) => updateItem(i, { qty: parseInt(e.target.value) || 0 })}
              className="min-h-11 w-20"
              aria-label={`Item ${i + 1} quantity`}
            />
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder="Price"
              value={item.price}
              onChange={(e) => updateItem(i, { price: parseFloat(e.target.value) || 0 })}
              className="min-h-11 w-28"
              aria-label={`Item ${i + 1} price`}
            />
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeItem(i)} aria-label={`Remove item ${i + 1}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11 w-full" onClick={addItem}>
          <Plus className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </div>
      <div className="rounded-md border bg-muted p-4 text-sm space-y-1">
        <p className="flex justify-between"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></p>
        <p className="flex justify-between"><span>GST ({gst}%)</span><span>${tax.toFixed(2)}</span></p>
        <p className="flex justify-between font-semibold text-base"><span>Total</span><span>${total.toFixed(2)}</span></p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={renderPdf} className="min-h-11 flex-1">Download PDF</Button>
        <Button variant="outline" onClick={copySummary} className="min-h-11 flex-1">Copy Summary</Button>
      </div>
    </div>
  )
}
