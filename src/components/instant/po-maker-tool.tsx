'use client'

// Purchase Order Maker — compose POs with item tables and approval lines.
// Everything runs in this tab: no servers, no uploads.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  currency: 'USD',
  taxRate: 0,
}

interface LineItem {
  id: number
  description: string
  qty: number
  price: number
}

const CURRENCIES = [
  { value: 'USD', label: 'USD $' },
  { value: 'EUR', label: 'EUR €' },
  { value: 'GBP', label: 'GBP £' },
  { value: 'INR', label: 'INR ₹' },
  { value: 'JPY', label: 'JPY ¥' },
]

export function PoMakerTool() {
  const [settings, set] = useToolSettings('po-maker', DEFAULTS)
  const [buyer, setBuyer] = useState('')
  const [vendor, setVendor] = useState('')
  const [poNumber, setPoNumber] = useState('PO-1001')
  const [items, setItems] = useState<LineItem[]>([
    { id: 1, description: '', qty: 1, price: 0 },
  ])
  const [approver, setApprover] = useState('')

  const addItem = useCallback(() => {
    setItems((prev) => [
      ...prev,
      { id: Date.now(), description: '', qty: 1, price: 0 },
    ])
  }, [])

  const updateItem = useCallback((id: number, field: keyof LineItem, value: string | number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    )
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0), 0),
    [items]
  )

  const tax = useMemo(() => (subtotal * settings.taxRate) / 100, [subtotal, settings.taxRate])
  const total = subtotal + tax

  const fmt = useCallback(
    (n: number) =>
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: settings.currency,
      }).format(n),
    [settings.currency]
  )

  const buildText = useCallback(() => {
    const lines = [
      'PURCHASE ORDER',
      `PO Number: ${poNumber}`,
      `Date: ${new Date().toLocaleDateString()}`,
      '',
      `Buyer: ${buyer || '—'}`,
      `Vendor: ${vendor || '—'}`,
      '',
      'Item | Description | Qty | Unit Price | Amount',
    ]

    items.forEach((item, i) => {
      const amount = (Number(item.qty) || 0) * (Number(item.price) || 0)
      lines.push(
        `${i + 1} | ${item.description || '—'} | ${item.qty} | ${fmt(Number(item.price) || 0)} | ${fmt(amount)}`
      )
    })

    lines.push('')
    lines.push(`Subtotal: ${fmt(subtotal)}`)
    lines.push(`Tax (${settings.taxRate}%): ${fmt(tax)}`)
    lines.push(`Total: ${fmt(total)}`)
    lines.push('')
    lines.push('APPROVALS')
    lines.push('Vendor signature: ______________________')
    lines.push(`Approver signature: ${approver || '______________________'}`)
    return lines.join('\n')
  }, [poNumber, buyer, vendor, items, subtotal, tax, total, settings, approver, fmt])

  const handleCopy = useCallback(async () => {
    if (!buyer.trim() || !vendor.trim()) {
      toast.error('Add a buyer and vendor first.')
      return
    }
    if (items.some((item) => !item.description.trim())) {
      toast.error('Every item needs a description.')
      return
    }
    await copyWithFeedback(buildText())
  }, [buildText, buyer, vendor, items])

  const handleDownload = useCallback(() => {
    if (!buyer.trim() || !vendor.trim()) {
      toast.error('Add a buyer and vendor first.')
      return
    }
    if (items.some((item) => !item.description.trim())) {
      toast.error('Every item needs a description.')
      return
    }
    const blob = new Blob([buildText()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `${poNumber || 'purchase-order'}.txt`)
  }, [buildText, buyer, vendor, items, poNumber])

  const clearAll = useCallback(() => {
    setBuyer('')
    setVendor('')
    setPoNumber('PO-1001')
    setApprover('')
    setItems([{ id: 1, description: '', qty: 1, price: 0 }])
    set({ currency: 'USD', taxRate: 0 })
    toast.success('Form cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your PO data stays in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="buyer">Buyer</Label>
          <Input
            id="buyer"
            placeholder="Your company name"
            value={buyer}
            onChange={(e) => setBuyer(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vendor">Vendor</Label>
          <Input
            id="vendor"
            placeholder="Supplier name"
            value={vendor}
            onChange={(e) => setVendor(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="po-number">PO Number</Label>
          <Input
            id="po-number"
            value={poNumber}
            onChange={(e) => setPoNumber(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select
            value={settings.currency}
            onValueChange={(v) => set({ currency: v })}
          >
            <SelectTrigger id="currency" className="min-h-11">
              {CURRENCIES.find((c) => c.value === settings.currency)?.label}
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {CURRENCIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="tax-rate">Tax Rate (%)</Label>
        <Input
          id="tax-rate"
          type="number"
          min="0"
          max="100"
          value={settings.taxRate}
          onChange={(e) => set({ taxRate: Number(e.target.value) || 0 })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Line Items</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addItem}>
            Add Item
          </Button>
        </div>
        {items.map((item) => (
          <div key={item.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_90px_110px_110px_44px]">
            <Input
              placeholder="Description"
              value={item.description}
              onChange={(e) => updateItem(item.id, 'description', e.target.value)}
              className="min-h-11"
            />
            <Input
              type="number"
              min="0"
              placeholder="Qty"
              value={item.qty}
              onChange={(e) => updateItem(item.id, 'qty', Number(e.target.value))}
              className="min-h-11"
            />
            <Input
              type="number"
              min="0"
              placeholder="Price"
              value={item.price}
              onChange={(e) => updateItem(item.id, 'price', Number(e.target.value))}
              className="min-h-11"
            />
            <div className="flex items-center text-sm font-medium">
              {fmt((Number(item.qty) || 0) * (Number(item.price) || 0))}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => removeItem(item.id)}
              disabled={items.length === 1}
            >
              ✕
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="approver">Approver Name</Label>
        <Input
          id="approver"
          placeholder="Who approves this PO?"
          value={approver}
          onChange={(e) => setApprover(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="rounded-md border bg-background p-4">
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
          <div className="flex justify-between"><span>Tax ({settings.taxRate}%)</span><span>{fmt(tax)}</span></div>
          <div className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{fmt(total)}</span></div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button className="min-h-11" onClick={handleCopy}>
          Copy PO
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload}>
          Download .txt
        </Button>
        <TwoStepClear
          question="Clear the entire form?"
          onErase={clearAll}
          trigger="Clear all"
          confirmLabel="Yes, clear"
          keepLabel="Keep"
        />
      </div>
    </div>
  )
}