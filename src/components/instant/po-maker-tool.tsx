'use client'

// Purchase Order Maker — compose POs with item tables and approval lines.
// Fully on-device: all calculations and formatting happen in this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Line = { id: string; desc: string; qty: string; price: string }

const emptyLine = (): Line => ({ id: crypto.randomUUID(), desc: '', qty: '1', price: '' })

function fmt(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function PoMakerTool() {
  const [settings, setSettings] = useToolSettings('po-maker', {
    company: 'Acme Inc.',
    poNumber: 'PO-1001',
    vendor: 'Vendor Name',
    date: new Date().toISOString().slice(0, 10),
    taxRate: '8',
  })

  const [company, setCompany] = useState(settings.company)
  const [poNumber, setPoNumber] = useState(settings.poNumber)
  const [vendor, setVendor] = useState(settings.vendor)
  const [date, setDate] = useState(settings.date)
  const [taxRate, setTaxRate] = useState(settings.taxRate)
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()])

  const updateLine = useCallback((id: string, patch: Partial<Line>) => {
    setLines(prev => prev.map(l => l.id === id ? { ...l, ...patch } : l))
  }, [])

  const addLine = useCallback(() => setLines(prev => [...prev, emptyLine()]), [])

  const removeLine = useCallback((id: string) => {
    setLines(prev => prev.length > 1 ? prev.filter(l => l.id !== id) : prev)
  }, [])

  const subtotal = lines.reduce((sum, l) => {
    const qty = parseFloat(l.qty) || 0
    const price = parseFloat(l.price) || 0
    return sum + qty * price
  }, 0)

  const tax = subtotal * ((parseFloat(taxRate) || 0) / 100)
  const total = subtotal + tax

  const buildText = useCallback((): string => {
    const hr = '─'.repeat(56)
    const linesText = lines.map((l, i) => {
      const qty = parseFloat(l.qty) || 0
      const price = parseFloat(l.price) || 0
      const amt = qty * price
      const desc = l.desc.trim() || '(no description)'
      return `${String(i + 1).padStart(2, ' ')}  ${desc.padEnd(28, ' ').slice(0, 28)} ${String(qty).padStart(5, ' ')} ${fmt(price).padStart(10, ' ')} ${fmt(amt).padStart(10, ' ')}`
    }).join('\n')

    return [
      company,
      `Purchase Order  ${poNumber}`,
      `Date: ${date}`,
      `Vendor: ${vendor}`,
      '',
      '#  Description                     Qty     Unit Price      Amount',
      hr,
      linesText,
      hr,
      `Subtotal:${fmt(subtotal).padStart(46, ' ')}`,
      `Tax (${taxRate}%):${fmt(tax).padStart(42, ' ')}`,
      `TOTAL:${fmt(total).padStart(51, ' ')}`,
      '',
      'Approvals:',
      'Requester: ______________________  Date: ____________',
      'Approver:  ______________________  Date: ____________',
    ].join('\n')
  }, [company, poNumber, vendor, date, taxRate, lines, subtotal, tax, total])

  const copy = useCallback(() => {
    copyWithFeedback(buildText())
  }, [buildText])

  const download = useCallback(() => {
    const name = safeFilename(`${poNumber || 'purchase-order'}.txt`)
    const blob = new Blob([buildText()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, name)
  }, [buildText, poNumber])

  const validate = useCallback((): boolean => {
    if (!company.trim() || !vendor.trim() || !poNumber.trim()) {
      toast.error('Fill in company, vendor, and PO number.')
      return false
    }
    const hasItem = lines.some(l => l.desc.trim() && (parseFloat(l.qty) || 0) > 0 && (parseFloat(l.price) || 0) >= 0)
    if (!hasItem) {
      toast.error('Add at least one item with a description and quantity.')
      return false
    }
    return true
  }, [company, vendor, poNumber, lines])

  const handleCopy = useCallback(() => {
    if (validate()) copy()
  }, [validate, copy])

  const handleDownload = useCallback(() => {
    if (validate()) download()
  }, [validate, download])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="po-company">Company</Label>
          <Input id="po-company" value={company} onChange={e => setCompany(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="po-number">PO Number</Label>
          <Input id="po-number" value={poNumber} onChange={e => setPoNumber(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="po-vendor">Vendor</Label>
          <Input id="po-vendor" value={vendor} onChange={e => setVendor(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="po-date">Date</Label>
          <Input id="po-date" type="date" value={date} onChange={e => setDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="po-tax">Tax Rate (%)</Label>
          <Input id="po-tax" type="number" min="0" step="0.5" value={taxRate} onChange={e => setTaxRate(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Line Items</span>
          <Button variant="outline" size="sm" onClick={addLine} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add Item
          </Button>
        </div>

        {lines.map((line, idx) => (
          <div key={line.id} className="grid grid-cols-12 gap-2">
            <div className="col-span-12 sm:col-span-5">
              <Label htmlFor={`po-desc-${line.id}`} className="sr-only">Description {idx + 1}</Label>
              <Input
                id={`po-desc-${line.id}`}
                placeholder="Description"
                value={line.desc}
                onChange={e => updateLine(line.id, { desc: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Label htmlFor={`po-qty-${line.id}`} className="sr-only">Quantity {idx + 1}</Label>
              <Input
                id={`po-qty-${line.id}`}
                type="number"
                min="0"
                placeholder="Qty"
                value={line.qty}
                onChange={e => updateLine(line.id, { qty: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Label htmlFor={`po-price-${line.id}`} className="sr-only">Unit Price {idx + 1}</Label>
              <Input
                id={`po-price-${line.id}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                value={line.price}
                onChange={e => updateLine(line.id, { price: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="col-span-3 flex items-center justify-end sm:col-span-2">
              <span className="text-sm font-medium">{fmt((parseFloat(line.qty) || 0) * (parseFloat(line.price) || 0))}</span>
            </div>
            <div className="col-span-1 flex items-center justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeLine(line.id)}
                disabled={lines.length === 1}
                className="min-h-11 min-w-11"
                aria-label={`Remove item ${idx + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-md border p-4 space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{fmt(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Tax ({taxRate}%)</span>
          <span>{fmt(tax)}</span>
        </div>
        <div className="flex justify-between font-semibold text-base pt-2 border-t">
          <span>Total</span>
          <span>{fmt(total)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy PO
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
    </div>
  )
}
