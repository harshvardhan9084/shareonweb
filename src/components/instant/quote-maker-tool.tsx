'use client'

// Quote Maker — creates a professional price quotation with client details,
// line items, validity, and terms. Everything runs on-device in this tab.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface LineItem {
  desc: string
  qty: string
  price: string
}

const emptyItem = (): LineItem => ({ desc: '', qty: '1', price: '' })

const fmtMoney = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

export function QuoteMakerTool() {
  const settings = useToolSettings('sow-quote-maker-settings-v1', {
    business: '',
    client: '',
    quoteNum: 'Q-1001',
    validity: '30 days',
    terms: 'Payment due within 30 days of invoice date.',
    taxRate: '0',
  })

  const [lines, setLines] = useState<LineItem[]>([emptyItem()])
  const [note, setNote] = useState('')

  const updateLine = useCallback((i: number, patch: Partial<LineItem>) => {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  }, [])

  const addLine = useCallback(() => setLines((prev) => [...prev, emptyItem()]), [])

  const removeLine = useCallback((i: number) => {
    setLines((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== i)))
  }, [])

  const subtotal = lines.reduce(
    (sum, l) => sum + (parseFloat(l.qty) || 0) * (parseFloat(l.price) || 0),
    0,
  )
  const tax = (subtotal * (parseFloat(settings.taxRate) || 0)) / 100
  const total = subtotal + tax

  const buildQuote = useCallback(() => {
    if (!settings.business.trim()) {
      toast.error('Enter your business name first.')
      return ''
    }
    if (!settings.client.trim()) {
      toast.error('Enter the client name first.')
      return ''
    }
    const validLines = lines.filter((l) => l.desc.trim() && (parseFloat(l.qty) || 0) > 0)
    if (validLines.length === 0) {
      toast.error('Add at least one line item with a description and quantity.')
      return ''
    }

    const today = new Date()
    const validityMatch = settings.validity.match(/(\d+)/)
    const validityDays = validityMatch ? parseInt(validityMatch[1], 10) : 30
    const expires = new Date(today)
    expires.setDate(expires.getDate() + validityDays)

    const rows = validLines
      .map(
        (l, i) =>
          `${i + 1}. ${l.desc} — ${l.qty} × ${fmtMoney(parseFloat(l.price) || 0)} = ${fmtMoney((parseFloat(l.qty) || 0) * (parseFloat(l.price) || 0))}`,
      )
      .join('\n')

    const taxAmt = tax > 0 ? `\nTax (${settings.taxRate}%): ${fmtMoney(tax)}` : ''

    return [
      settings.business.trim(),
      `Quote #${settings.quoteNum} — ${fmtDate(today)}`,
      `Client: ${settings.client.trim()}`,
      '',
      rows,
      '',
      `Subtotal: ${fmtMoney(subtotal)}`,
      taxAmt,
      `TOTAL: ${fmtMoney(total)}`,
      '',
      `Validity: ${settings.validity} (expires ${fmtDate(expires)})`,
      `Terms: ${settings.terms}`,
      note.trim() ? `Note: ${note.trim()}` : '',
    ]
      .filter((line) => line !== '')
      .join('\n')
  }, [settings, lines, note, subtotal, tax, total])

  const handleCopy = useCallback(() => {
    const quote = buildQuote()
    if (quote) copyWithFeedback(quote)
  }, [buildQuote])

  const handleDownload = useCallback(() => {
    const quote = buildQuote()
    if (!quote) return
    const filename = safeFilename(`quote-${settings.quoteNum}-${settings.client.trim().toLowerCase().replace(/\s+/g, '-')}.txt`)
    downloadBlob(new Blob([quote], { type: 'text/plain' }), filename)
  }, [buildQuote, settings])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="business">Business name</Label>
          <Input
            id="business"
            value={settings.business}
            onChange={(e) => settings.set({ business: e.target.value })}
            placeholder="Acme Widgets"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="client">Client name</Label>
          <Input
            id="client"
            value={settings.client}
            onChange={(e) => settings.set({ client: e.target.value })}
            placeholder="Jane Doe"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="quoteNum">Quote number</Label>
          <Input
            id="quoteNum"
            value={settings.quoteNum}
            onChange={(e) => settings.set({ quoteNum: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="validity">Validity</Label>
          <Select
            id="validity"
            value={settings.validity}
            onValueChange={(v) => settings.set({ validity: v })}
            className="min-h-11"
          >
            <option value="15 days">15 days</option>
            <option value="30 days">30 days</option>
            <option value="60 days">60 days</option>
            <option value="90 days">90 days</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="taxRate">Tax rate (%)</Label>
          <Input
            id="taxRate"
            type="number"
            min="0"
            max="100"
            value={settings.taxRate}
            onChange={(e) => settings.set({ taxRate: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Line items</Label>
        {lines.map((line, i) => (
          <div key={i} className="grid grid-cols-[1fr_70px_90px_40px] gap-2 items-end">
            <div className="space-y-1">
              <Label htmlFor={`desc-${i}`} className="sr-only">Description</Label>
              <Input
                id={`desc-${i}`}
                value={line.desc}
                onChange={(e) => updateLine(i, { desc: e.target.value })}
                placeholder="Item description"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`qty-${i}`} className="sr-only">Quantity</Label>
              <Input
                id={`qty-${i}`}
                type="number"
                min="0"
                value={line.qty}
                onChange={(e) => updateLine(i, { qty: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`price-${i}`} className="sr-only">Unit price</Label>
              <Input
                id={`price-${i}`}
                type="number"
                min="0"
                step="0.01"
                value={line.price}
                onChange={(e) => updateLine(i, { price: e.target.value })}
                placeholder="0.00"
                className="min-h-11"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeLine(i)}
              aria-label="Remove line item"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11" onClick={addLine}>
          <Plus className="mr-2 size-4" /> Add item
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="terms">Payment terms</Label>
        <Textarea
          id="terms"
          value={settings.terms}
          onChange={(e) => settings.set({ terms: e.target.value })}
          rows={2}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Note (optional)</Label>
        <Textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="min-h-11"
        />
      </div>

      <div className="rounded-md border bg-muted/40 p-4 text-sm">
        <div className="flex justify-between"><span>Subtotal</span><span>{fmtMoney(subtotal)}</span></div>
        {tax > 0 && (
          <div className="flex justify-between mt-1"><span>Tax</span><span>{fmtMoney(tax)}</span></div>
        )}
        <div className="flex justify-between mt-2 border-t pt-2 font-semibold">
          <span>Total</span><span>{fmtMoney(total)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button className="min-h-11 flex-1" onClick={handleCopy}>
          <Copy className="mr-2 size-4" /> Copy quote
        </Button>
        <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
          <Download className="mr-2 size-4" /> Download
        </Button>
      </div>
    </div>
  )
}
