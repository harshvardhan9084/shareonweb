'use client'

// Receipt Maker — generates clean receipts from line items with totals and footer notes.
// Everything runs on-device: text is composed in the browser and downloaded as a .txt file.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Copy, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { taxRate: 8, footerNote: '' }

interface LineItem {
  id: number
  description: string
  amount: string
}

let nextId = 1

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function ReceiptMakerTool() {
  const [items, setItems] = useState<LineItem[]>([
    { id: nextId++, description: '', amount: '' },
  ])
  const [settings, set] = useToolSettings('receipt-maker', DEFAULTS)

  const updateItem = useCallback((id: number, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }, [])

  const addItem = useCallback(() => {
    setItems((prev) => [...prev, { id: nextId++, description: '', amount: '' }])
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => {
      if (prev.length <= 1) {
        toast.error('Keep at least one line item.')
        return prev
      }
      return prev.filter((item) => item.id !== id)
    })
  }, [])

  const subtotal = items.reduce((sum, item) => {
    const amount = parseFloat(item.amount)
    return sum + (isNaN(amount) ? 0 : amount)
  }, 0)

  const tax = subtotal * (settings.taxRate / 100)
  const total = subtotal + tax
  const receiptNumber = `RCP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`

  const buildReceiptText = useCallback(() => {
    const lines: string[] = []
    lines.push('RECEIPT')
    lines.push(`Number: ${receiptNumber}`)
    lines.push(`Date: ${new Date().toLocaleDateString()}`)
    lines.push('')
    lines.push('Item'.padEnd(30) + 'Amount')
    lines.push('-'.repeat(38))
    items.forEach((item) => {
      const desc = item.description || '(untitled item)'
      const amount = isNaN(parseFloat(item.amount)) ? 0 : parseFloat(item.amount)
      lines.push(desc.slice(0, 28).padEnd(30) + formatMoney(amount))
    })
    lines.push('-'.repeat(38))
    lines.push('Subtotal'.padEnd(30) + formatMoney(subtotal))
    lines.push(`Tax (${settings.taxRate}%)`.padEnd(30) + formatMoney(tax))
    lines.push('Total'.padEnd(30) + formatMoney(total))
    if (settings.footerNote.trim()) {
      lines.push('')
      lines.push(settings.footerNote.trim())
    }
    return lines.join('\n')
  }, [items, subtotal, tax, total, receiptNumber, settings.taxRate, settings.footerNote])

  const handleCopy = useCallback(async () => {
    const text = buildReceiptText()
    const ok = await copyWithFeedback(text)
    if (!ok) toast.error('Could not copy receipt.')
  }, [buildReceiptText])

  const handleDownload = useCallback(() => {
    const text = buildReceiptText()
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${receiptNumber}.txt`)
  }, [buildReceiptText, receiptNumber])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your receipt is never sent anywhere." />

      <div className="space-y-2">
        <Label>Line Items</Label>
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="flex gap-2">
              <Input
                placeholder="Description"
                value={item.description}
                onChange={(e) => updateItem(item.id, { description: e.target.value })}
                className="min-h-11 flex-1"
                aria-label={`Item ${items.indexOf(item) + 1} description`}
              />
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={item.amount}
                onChange={(e) => updateItem(item.id, { amount: e.target.value })}
                className="min-h-11 w-24 sm:w-32"
                aria-label={`Item ${items.indexOf(item) + 1} amount`}
              />
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => removeItem(item.id)}
                aria-label={`Remove item ${items.indexOf(item) + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={addItem}>
          <Plus className="mr-2 h-4 w-4" /> Add Item
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tax-rate">Tax Rate: {settings.taxRate}%</Label>
        <Slider
          id="tax-rate"
          min={0}
          max={25}
          step={1}
          value={[settings.taxRate]}
          onValueChange={(value) => set({ taxRate: value[0] })}
          className="py-2"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="footer-note">Footer Note</Label>
        <Textarea
          id="footer-note"
          placeholder="Thank you for your business! Payment due within 30 days."
          value={settings.footerNote}
          onChange={(e) => set({ footerNote: e.target.value })}
          className="min-h-20"
        />
      </div>

      <div className="rounded-md border bg-background p-4">
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatMoney(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax ({settings.taxRate}%)</span>
            <span>{formatMoney(tax)}</span>
          </div>
          <div className="flex justify-between border-t pt-2 font-semibold">
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy Receipt
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download .txt
        </Button>
      </div>
    </div>
  )
}
