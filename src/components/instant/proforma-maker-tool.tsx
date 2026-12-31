'use client'

// Proforma Invoice — drafts a proforma invoice for advance payments entirely
// in the browser. All data stays on the device; no network calls.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Trash2 } from 'lucide-react'

const DEFAULTS = {
  company: 'Your Company',
  companyAddress: '',
  client: '',
  clientAddress: '',
  invoiceNumber: 'PRO-001',
  date: new Date().toISOString().slice(0, 10),
  depositPercent: '50',
  terms: 'Net 15',
  notes: ''
}

interface LineItem {
  desc: string
  qty: string
  price: string
}

export function ProformaMakerTool() {
  const [settings, set] = useToolSettings('proforma-maker', DEFAULTS)
  const [items, setItems] = useState<LineItem[]>([{ desc: '', qty: '1', price: '' }])

  const updateItem = useCallback((index: number, field: keyof LineItem, value: string) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item))
  }, [])

  const addItem = useCallback(() => {
    setItems(prev => [...prev, { desc: '', qty: '1', price: '' }])
  }, [])

  const removeItem = useCallback((index: number) => {
    setItems(prev => prev.length > 1 ? prev.filter((_, i) => i !== index) : prev)
  }, [])

  const buildInvoice = useCallback((): string => {
    const lines: string[] = []
    lines.push('PROFORMA INVOICE')
    lines.push('')
    lines.push(`Invoice No: ${settings.invoiceNumber}`)
    lines.push(`Date: ${settings.date}`)
    lines.push('')
    lines.push('From:')
    lines.push(settings.company)
    if (settings.companyAddress) lines.push(settings.companyAddress)
    lines.push('')
    lines.push('Bill To:')
    lines.push(settings.client || '—')
    if (settings.clientAddress) lines.push(settings.clientAddress)
    lines.push('')
    lines.push('Item                    Qty     Unit Price     Amount')
    lines.push('-' . repeat(60))

    let subtotal = 0
    items.forEach((item, idx) => {
      const qty = parseFloat(item.qty) || 0
      const price = parseFloat(item.price) || 0
      const amount = qty * price
      subtotal += amount
      const desc = item.desc || `Item ${idx + 1}`
      lines.push(`${desc.padEnd(22)} ${qty.toString().padStart(4)}  ${price.toFixed(2).padStart(10)}  ${amount.toFixed(2).padStart(10)}`)
    })

    lines.push('-' . repeat(60))
    lines.push(`Subtotal: ${subtotal.toFixed(2)}`)
    const depositPct = parseFloat(settings.depositPercent) || 0
    const deposit = subtotal * depositPct / 100
    lines.push(`Deposit (${depositPct}%): ${deposit.toFixed(2)}`)
    lines.push(`Balance Due: ${(subtotal - deposit).toFixed(2)}`)
    lines.push('')
    lines.push(`Payment Terms: ${settings.terms}`)
    if (settings.notes) {
      lines.push('')
      lines.push('Notes:')
      lines.push(settings.notes)
    }
    lines.push('')
    lines.push('Thank you for your business!')
    return lines.join('\n')
  }, [settings, items])

  const handleCopy = useCallback(() => {
    const text = buildInvoice()
    copyWithFeedback(text)
  }, [buildInvoice])

  const handleDownload = useCallback(() => {
    const text = buildInvoice()
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, `${settings.invoiceNumber}.txt`)
  }, [buildInvoice, settings.invoiceNumber])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything you type stays in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input id="company" value={settings.company} onChange={(e) => set({ company: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company-address">Company Address</Label>
          <Input id="company-address" value={settings.companyAddress} onChange={(e) => set({ companyAddress: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client">Client / Company</Label>
          <Input id="client" value={settings.client} onChange={(e) => set({ client: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client-address">Client Address</Label>
          <Input id="client-address" value={settings.clientAddress} onChange={(e) => set({ clientAddress: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="invoice-number">Invoice Number</Label>
          <Input id="invoice-number" value={settings.invoiceNumber} onChange={(e) => set({ invoiceNumber: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" value={settings.date} onChange={(e) => set({ date: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deposit">Deposit %</Label>
          <Input id="deposit" type="number" min="0" max="100" value={settings.depositPercent} onChange={(e) => set({ depositPercent: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="terms">Payment Terms</Label>
          <Select value={settings.terms} onValueChange={(v) => set({ terms: v })}>
            <SelectTrigger id="terms" className="min-h-11"><SelectValue placeholder="Select terms" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Net 7">Net 7</SelectItem>
              <SelectItem value="Net 15">Net 15</SelectItem>
              <SelectItem value="Net 30">Net 30</SelectItem>
              <SelectItem value="Due on receipt">Due on receipt</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Line Items</h3>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addItem}>Add item</Button>
        </div>
        {items.map((item, idx) => (
          <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_80px_100px_auto]">
            <Input placeholder="Description" value={item.desc} onChange={(e) => updateItem(idx, 'desc', e.target.value)} className="min-h-11" aria-label={`Item ${idx + 1} description`} />
            <Input type="number" min="0" placeholder="Qty" value={item.qty} onChange={(e) => updateItem(idx, 'qty', e.target.value)} className="min-h-11" aria-label={`Item ${idx + 1} quantity`} />
            <Input type="number" min="0" step="0.01" placeholder="Price" value={item.price} onChange={(e) => updateItem(idx, 'price', e.target.value)} className="min-h-11" aria-label={`Item ${idx + 1} price`} />
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeItem(idx)} aria-label={`Remove item ${idx + 1}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" value={settings.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Optional notes…" className="min-h-11" />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy invoice</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download</Button>
      </div>
    </div>
  )
}
