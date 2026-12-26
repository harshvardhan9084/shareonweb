'use client'

// Proforma Maker — draft a proforma invoice for an advance payment.
// Everything runs in this tab: no server, no upload, no account.

import { useCallback, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface LineItem {
  description: string
  qty: string
  rate: string
}

export function ProformaMakerTool() {
  const [business, setBusiness] = useState('')
  const [client, setClient] = useState('')
  const [invoiceNo, setInvoiceNo] = useState('')
  const [date, setDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [items, setItems] = useState<LineItem[]>([{ description: '', qty: '1', rate: '' }])
  const [taxRate, setTaxRate] = useState('10')
  const [depositPct, setDepositPct] = useState('50')
  const [note, setNote] = useState('')

  const [settings, setSettings] = useToolSettings('proforma-maker', {
    business: '',
    client: '',
    invoiceNo: '',
    taxRate: '10',
    depositPct: '50',
    note: '',
  })

  const updateItem = useCallback((idx: number, field: keyof LineItem, value: string) => {
    setItems((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)))
  }, [])

  const addItem = useCallback(() => {
    setItems((prev) => [...prev, { description: '', qty: '1', rate: '' }])
  }, [])

  const removeItem = useCallback((idx: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))
  }, [])

  const computeTotals = useCallback(() => {
    const subtotal = items.reduce((sum, item) => {
      const qty = parseFloat(item.qty) || 0
      const rate = parseFloat(item.rate) || 0
      return sum + qty * rate
    }, 0)
    const tax = subtotal * ((parseFloat(taxRate) || 0) / 100)
    const total = subtotal + tax
    const deposit = total * ((parseFloat(depositPct) || 0) / 100)
    return { subtotal, tax, total, deposit }
  }, [items, taxRate, depositPct])

  const buildInvoiceText = useCallback(() => {
    const { subtotal, tax, total, deposit } = computeTotals()
    const today = new Date().toISOString().slice(0, 10)
    const invDate = date || today
    const lines: string[] = []
    lines.push('PROFORMA INVOICE')
    lines.push('')
    lines.push(`Invoice No: ${invoiceNo || 'N/A'}`)
    lines.push(`Date: ${invDate}`)
    lines.push(`Due Date: ${dueDate || 'N/A'}`)
    lines.push('')
    lines.push('From:')
    lines.push(business || 'Your business name')
    lines.push('')
    lines.push('To:')
    lines.push(client || 'Client name')
    lines.push('')
    lines.push('Items:')
    items.forEach((item, idx) => {
      const qty = parseFloat(item.qty) || 0
      const rate = parseFloat(item.rate) || 0
      const amount = qty * rate
      lines.push(`${idx + 1}. ${item.description || 'Item'} — ${item.qty || '0'} × ${item.rate || '0'} = $${amount.toFixed(2)}`)
    })
    lines.push('')
    lines.push(`Subtotal: $${subtotal.toFixed(2)}`)
    lines.push(`Tax (${taxRate}%): $${tax.toFixed(2)}`)
    lines.push(`Total: $${total.toFixed(2)}`)
    lines.push('')
    lines.push(`Advance (${depositPct}%): $${deposit.toFixed(2)}`)
    if (note.trim()) {
      lines.push('')
      lines.push(`Note: ${note.trim()}`)
    }
    return lines.join('\n')
  }, [business, client, invoiceNo, date, dueDate, items, taxRate, depositPct, note, computeTotals])

  const handleCopy = useCallback(() => {
    const text = buildInvoiceText()
    copyWithFeedback(text)
  }, [buildInvoiceText])

  const handleDownload = useCallback(() => {
    const text = buildInvoiceText()
    const filename = safeFilename(`proforma-${invoiceNo || 'invoice'}.txt`)
    downloadBlob(new Blob([text], { type: 'text/plain' }), filename)
  }, [buildInvoiceText, invoiceNo])

  const handleClear = useCallback(() => {
    setBusiness('')
    setClient('')
    setInvoiceNo('')
    setDate('')
    setDueDate('')
    setItems([{ description: '', qty: '1', rate: '' }])
    setTaxRate('10')
    setDepositPct('50')
    setNote('')
    toast.success('Cleared all fields.')
  }, [])

  const { subtotal, tax, total, deposit } = computeTotals()

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="business">Your business details</Label>
          <Textarea id="business" value={business} onChange={(e) => setBusiness(e.target.value)} placeholder="Your name / company" rows={2} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client">Client details</Label>
          <Textarea id="client" value={client} onChange={(e) => setClient(e.target.value)} placeholder="Client name / company" rows={2} className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="invoiceNo">Invoice No.</Label>
          <Input id="invoiceNo" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} placeholder="INV-001" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dueDate">Due date</Label>
          <Input id="dueDate" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Line items</Label>
        {items.map((item, idx) => (
          <div key={idx} className="grid grid-cols-[1fr_70px_90px_auto] items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor={`item-desc-${idx}`} className="text-xs">Description</Label>
              <Input id={`item-desc-${idx}`} value={item.description} onChange={(e) => updateItem(idx, 'description', e.target.value)} placeholder="Item description" className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`item-qty-${idx}`} className="text-xs">Qty</Label>
              <Input id={`item-qty-${idx}`} type="number" min="0" step="1" value={item.qty} onChange={(e) => updateItem(idx, 'qty', e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`item-rate-${idx}`} className="text-xs">Rate</Label>
              <Input id={`item-rate-${idx}`} type="number" min="0" step="0.01" value={item.rate} onChange={(e) => updateItem(idx, 'rate', e.target.value)} className="min-h-11" />
            </div>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeItem(idx)} aria-label="Remove item">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11" onClick={addItem}>Add item</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="taxRate">Tax rate (%)</Label>
          <Input id="taxRate" type="number" min="0" step="0.5" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="depositPct">Deposit (%)</Label>
          <Input id="depositPct" type="number" min="0" max="100" step="5" value={depositPct} onChange={(e) => setDepositPct(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="note">Note</Label>
          <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Payment terms…" className="min-h-11" />
        </div>
      </div>
      <div className="rounded-md border border-border p-4 space-y-1">
        <p className="text-sm text-muted-foreground">Subtotal: ${subtotal.toFixed(2)}</p>
        <p className="text-sm text-muted-foreground">Tax: ${tax.toFixed(2)}</p>
        <p className="text-sm font-medium">Total: ${total.toFixed(2)}</p>
        <p className="text-sm font-medium text-primary">Advance: ${deposit.toFixed(2)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11"><Copy className="mr-2 h-4 w-4" />Copy invoice</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11"><Download className="mr-2 h-4 w-4" />Download .txt</Button>
        <Button variant="ghost" onClick={handleClear} className="min-h-11"><Trash2 className="mr-2 h-4 w-4" />Clear</Button>
      </div>
    </div>
  )
}
