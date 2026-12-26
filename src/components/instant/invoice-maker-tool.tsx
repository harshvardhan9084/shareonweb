'use client'

// Invoice Maker — build clean invoices with line items, GST fields, and PDF export.
// Everything runs in this tab: PDF generation uses pdf-lib and the browser's fonts.

import { useCallback, useState } from 'react'
import { Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

interface LineItem {
  id: number
  description: string
  qty: number
  price: number
}

interface InvoiceSettings {
  business: string
  client: string
  gstRate: number
  useGst: boolean
}

export function InvoiceMakerTool() {
  const settings = useToolSettings<InvoiceSettings>('sow-invoice-maker-settings-v1', {
    business: '',
    client: '',
    gstRate: 18,
    useGst: false,
  })

  const [items, setItems] = useState<LineItem[]>([{ id: 1, description: '', qty: 1, price: 0 }])
  const [business, setBusiness] = useState(settings.business)
  const [client, setClient] = useState(settings.client)
  const [gstRate, setGstRate] = useState(settings.gstRate)
  const [useGst, setUseGst] = useState(settings.useGst)

  const updateItem = useCallback((id: number, patch: Partial<LineItem>) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it))
  }, [])

  const addItem = useCallback(() => {
    setItems(prev => [...prev, { id: Date.now(), description: '', qty: 1, price: 0 }])
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems(prev => prev.filter(it => it.id !== id))
  }, [])

  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.price) || 0), 0)
  const gst = useGst ? subtotal * (gstRate / 100) : 0
  const total = subtotal + gst

  const downloadPdf = useCallback(async () => {
    const validItems = items.filter(it => it.description.trim() && Number(it.qty) > 0 && Number(it.price) >= 0)
    if (!business.trim() || !client.trim() || validItems.length === 0) {
      toast.error('Fill in business, client, and at least one line item.')
      return
    }

    const pdf = await PDFDocument.create()
    const page = pdf.addPage([595, 842])
    const font = await pdf.embedFont(StandardFonts.Helvetica)
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold)

    page.drawText('INVOICE', { x: 50, y: 780, size: 24, font: bold, color: rgb(0.1, 0.1, 0.2) })
    page.drawText(business, { x: 50, y: 750, size: 12, font })
    page.drawText('Bill To:', { x: 50, y: 710, size: 12, font: bold })
    page.drawText(client, { x: 50, y: 690, size: 12, font })

    let y = 640
    page.drawText('Description', { x: 50, y, size: 12, font: bold })
    page.drawText('Qty', { x: 350, y, size: 12, font: bold })
    page.drawText('Price', { x: 420, y, size: 12, font: bold })
    page.drawText('Amount', { x: 500, y, size: 12, font: bold })
    y -= 20

    for (const item of validItems) {
      page.drawText(item.description, { x: 50, y, size: 11, font })
      page.drawText(String(item.qty), { x: 350, y, size: 11, font })
      page.drawText(`$${Number(item.price).toFixed(2)}`, { x: 420, y, size: 11, font })
      page.drawText(`$${(item.qty * item.price).toFixed(2)}`, { x: 500, y, size: 11, font })
      y -= 18

      if (y < 60) {
        const nextPage = pdf.addPage([595, 842])
        y = 800
      }
    }

    y -= 10
    page.drawText(`Subtotal: $${subtotal.toFixed(2)}`, { x: 420, y, size: 12, font: bold })
    if (useGst) {
      y -= 18
      page.drawText(`GST (${gstRate}%): $${gst.toFixed(2)}`, { x: 420, y, size: 12, font })
    }
    y -= 18
    page.drawText(`Total: $${total.toFixed(2)}`, { x: 420, y, size: 14, font: bold, color: rgb(0, 0.4, 0.8) })

    const bytes = await pdf.save()
    const blob = new Blob([bytes], { type: 'application/pdf' })
    downloadBlob(blob, safeFilename(`invoice-${Date.now()}.pdf`))
    toast.success('Invoice PDF downloaded.')
  }, [business, client, items, subtotal, gst, total, useGst, gstRate])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. PDFs are generated locally with no server." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="business">Your business name</Label>
          <Input id="business" placeholder="Acme Inc." value={business} onChange={e => setBusiness(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client">Client name</Label>
          <Input id="client" placeholder="Jane Doe" value={client} onChange={e => setClient(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-md border p-3">
        <Label htmlFor="gst" className="cursor-pointer">Apply GST</Label>
        <Switch id="gst" checked={useGst} onCheckedChange={setUseGst} />
      </div>

      {useGst && (
        <div className="space-y-2">
          <Label htmlFor="rate">GST rate (%)</Label>
          <Input id="rate" type="number" min={0} max={100} value={gstRate} onChange={e => setGstRate(Number(e.target.value))} className="min-h-11" />
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Line items</h3>
          <Button variant="outline" size="sm" onClick={addItem} className="min-h-11"><Plus className="mr-1 h-4 w-4" />Add</Button>
        </div>
        {items.map(item => (
          <div key={item.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_80px_100px_40px]">
            <Input placeholder="Description" value={item.description} onChange={e => updateItem(item.id, { description: e.target.value })} className="min-h-11" aria-label={`Item ${item.id} description`} />
            <Input type="number" min={0} placeholder="Qty" value={item.qty} onChange={e => updateItem(item.id, { qty: Number(e.target.value) })} className="min-h-11" aria-label={`Item ${item.id} quantity`} />
            <Input type="number" min={0} step="0.01" placeholder="Price" value={item.price} onChange={e => updateItem(item.id, { price: Number(e.target.value) })} className="min-h-11" aria-label={`Item ${item.id} price`} />
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeItem(item.id)} aria-label={`Remove item ${item.id}`}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>

      <div className="rounded-md border bg-background p-4 text-sm space-y-1">
        <p className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${subtotal.toFixed(2)}</span></p>
        {useGst && (
          <p className="flex justify-between"><span className="text-muted-foreground">GST ({gstRate}%)</span><span>${gst.toFixed(2)}</span></p>
        )}
        <p className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>${total.toFixed(2)}</span></p>
      </div>

      <Button onClick={downloadPdf} className="min-h-11 w-full sm:w-auto"><Download className="mr-2 h-4 w-4" />Download PDF</Button>
    </div>
  )
}