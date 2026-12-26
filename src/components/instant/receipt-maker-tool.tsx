'use client'

// Receipt Maker — builds a clean itemized receipt from line items, tax,
// discount, and an optional footer note. Everything runs on-device.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface LineItem { id: number; desc: string; amount: string }

function fmt(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function ReceiptMakerTool() {
  const settings = useToolSettings('sow-receipt-maker-settings-v1', {
    businessName: 'My Business',
    taxPct: '8',
    discount: '0',
    footer: 'Thank you for your business!',
  })

  const [items, setItems] = useState<LineItem[]>([
    { id: 1, desc: '', amount: '' },
  ])
  const [nextId, setNextId] = useState(2)

  const update = useCallback((id: number, patch: Partial<LineItem>) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, ...patch } : i))
  }, [])

  const addItem = useCallback(() => {
    setItems(prev => [...prev, { id: nextId, desc: '', amount: '' }])
    setNextId(n => n + 1)
  }, [nextId])

  const removeItem = useCallback((id: number) => {
    setItems(prev => prev.filter(i => i.id !== id))
  }, [])

  const total = items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0)
  const taxPct = Math.max(0, parseFloat(settings.taxPct) || 0)
  const discount = Math.max(0, parseFloat(settings.discount) || 0)
  const taxAmt = (total - discount) * (taxPct / 100)
  const grandTotal = Math.max(0, total - discount + taxAmt)

  const buildReceipt = useCallback((): string => {
    const line = '─'.repeat(38)
    const rows = items
      .filter(i => i.desc.trim() || i.amount.trim())
      .map(i => `${i.desc.trim() || '(item)'}\n  ${fmt(parseFloat(i.amount) || 0)}`)
      .join('\n')
    return [
      settings.businessName.trim() || 'My Business',
      line,
      rows,
      line,
      `Subtotal: ${fmt(total)}`,
      discount > 0 ? `Discount: -${fmt(discount)}` : '',
      `Tax (${taxPct}%): ${fmt(taxAmt)}`,
      `TOTAL: ${fmt(grandTotal)}`,
      '',
      settings.footer.trim(),
    ].filter(Boolean).join('\n')
  }, [items, total, discount, taxAmt, taxPct, grandTotal, settings])

  const copyReceipt = useCallback(() => {
    const text = buildReceipt()
    if (!text.trim()) { toast.error('Add at least one line item first.'); return }
    copyWithFeedback(text)
  }, [buildReceipt])

  const downloadReceipt = useCallback(() => {
    const text = buildReceipt()
    if (!text.trim()) { toast.error('Add at least one line item first.'); return }
    const html = `<html><body style="font-family:monospace;white-space:pre-wrap;padding:2rem;">${text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</body></html>`
    downloadBlob(new Blob([html], { type: 'text/html' }), safeFilename('receipt.html'))
  }, [buildReceipt])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="biz">Business name</Label>
            <Input id="biz" value={settings.businessName} onChange={e => settings.set({ businessName: e.target.value })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label>Line items</Label>
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={item.id} className="flex gap-2">
                  <Input
                    aria-label={`Item ${idx + 1} description`}
                    placeholder="Description"
                    value={item.desc}
                    onChange={e => update(item.id, { desc: e.target.value })}
                    className="min-h-11 flex-1"
                  />
                  <Input
                    aria-label={`Item ${idx + 1} amount`}
                    placeholder="0.00"
                    type="number"
                    inputMode="decimal"
                    value={item.amount}
                    onChange={e => update(item.id, { amount: e.target.value })}
                    className="min-h-11 w-24"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-11 min-w-11"
                    aria-label={`Remove item ${idx + 1}`}
                    onClick={() => removeItem(item.id)}
                    disabled={items.length === 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addItem}>
              <Plus className="mr-2 h-4 w-4" /> Add item
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="tax">Tax %</Label>
              <Input id="tax" type="number" inputMode="decimal" value={settings.taxPct} onChange={e => settings.set({ taxPct: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="disc">Discount $</Label>
              <Input id="disc" type="number" inputMode="decimal" value={settings.discount} onChange={e => settings.set({ discount: e.target.value })} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="foot">Footer note</Label>
            <Textarea id="foot" value={settings.footer} onChange={e => settings.set({ footer: e.target.value })} className="min-h-11" rows={2} />
          </div>
        </div>
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4 font-mono text-sm whitespace-pre-wrap">
            {buildReceipt()}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copyReceipt} className="min-h-11">
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" onClick={downloadReceipt} className="min-h-11">
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
