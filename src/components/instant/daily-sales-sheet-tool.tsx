'use client'

// Daily Sales Sheet — a spreadsheet-style daily sales recorder that auto-calculates
// line totals, revenue, tax, and payment split. All math and export/print happen in
// this tab with plain browser APIs — nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

type PaymentMethod = 'cash' | 'card' | 'online'

interface SaleRow {
  id: number
  item: string
  quantity: number
  price: number
  method: PaymentMethod
}

const DEFAULTS = { taxRate: 8.25 }

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'online', label: 'Online' },
]

let nextId = 1

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function DailySalesSheetTool() {
  const [settings, set] = useToolSettings('daily-sales-sheet', DEFAULTS)
  const [rows, setRows] = useState<SaleRow[]>([])
  const [item, setItem] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [price, setPrice] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [taxRateInput, setTaxRateInput] = useState(String(settings.taxRate))

  const addRow = useCallback(() => {
    const qty = Number(quantity)
    const unitPrice = Number(price)
    const name = item.trim()
    if (!name) {
      toast.error('Enter an item name.')
      return
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      toast.error('Quantity must be a positive number.')
      return
    }
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      toast.error('Price must be a non-negative number.')
      return
    }
    setRows((prev) => [
      ...prev,
      { id: nextId++, item: name, quantity: qty, price: unitPrice, method },
    ])
    setItem('')
    setQuantity('1')
    setPrice('')
  }, [item, quantity, price, method])

  const updateRow = useCallback((id: number, patch: Partial<SaleRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)))
  }, [])

  const removeRow = useCallback((id: number) => {
    setRows((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const totals = useMemo(() => {
    const subtotal = rows.reduce((sum, r) => sum + r.quantity * r.price, 0)
    const taxRate = Number(taxRateInput)
    const tax = Number.isFinite(taxRate) && taxRate >= 0 ? subtotal * (taxRate / 100) : 0
    const total = subtotal + tax
    const split: Record<PaymentMethod, number> = { cash: 0, card: 0, online: 0 }
    for (const r of rows) split[r.method] += r.quantity * r.price
    return { subtotal, tax, total, split }
  }, [rows, taxRateInput])

  const applyTaxRate = useCallback(() => {
    const rate = Number(taxRateInput)
    if (!Number.isFinite(rate) || rate < 0) {
      toast.error('Tax rate must be a non-negative number.')
      return
    }
    set({ taxRate: rate })
    toast.success('Tax rate updated.')
  }, [taxRateInput, set])

  const exportCsv = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one sale first.')
      return
    }
    const header = 'Item,Quantity,Price,Line Total,Payment Method\n'
    const lines = rows.map((r) =>
      [
        `"${r.item.replace(/"/g, '""')}"`,
        r.quantity,
        r.price.toFixed(2),
        (r.quantity * r.price).toFixed(2),
        r.method,
      ].join(',')
    )
    const footer = [
      '',
      '',
      '',
      totals.subtotal.toFixed(2),
      '',
    ].join(',') + '\n'
    const taxLine = `,,,Tax (${taxRateInput}%),${totals.tax.toFixed(2)}\n`
    const totalLine = `,,,Total,${totals.total.toFixed(2)}\n`
    const csv = header + lines.join('\n') + '\n' + footer + taxLine + totalLine
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const date = new Date().toISOString().slice(0, 10)
    downloadBlob(blob, `daily-sales-${date}.csv`)
  }, [rows, totals, taxRateInput])

  const printSummary = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one sale to print.')
      return
    }
    const date = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
    const lineRows = rows
      .map((r) => {
        const lineTotal = r.quantity * r.price
        return `    ${r.item} — ${r.quantity} × ${formatMoney(r.price)} = ${formatMoney(lineTotal)} (${r.method})`
      })
      .join('\n')
    const split = METHODS.map(
      (m) => `    ${m.label}: ${formatMoney(totals.split[m.value])}`
    ).join('\n')
    const html = `<html><head><title>Daily Sales Summary</title><style>
      body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
      h1 { font-size: 20px; margin-bottom: 4px; }
      .date { color: #555; margin-bottom: 16px; }
      h2 { font-size: 14px; margin-top: 20px; text-transform: uppercase; letter-spacing: 0.5px; }
      .rows { white-space: pre-wrap; font-size: 13px; line-height: 1.6; }
      .totals { margin-top: 20px; border-top: 1px solid #ddd; padding-top: 12px; font-size: 14px; }
      .split { margin-top: 8px; font-size: 13px; color: #333; }
      @media print { body { padding: 0; } }
    </style></head><body>
      <h1>Daily Sales Summary</h1>
      <div class="date">${date}</div>
      <h2>Sales</h2>
      <div class="rows">${lineRows}</div>
      <div class="totals">
        <div>Subtotal: ${formatMoney(totals.subtotal)}</div>
        <div>Tax (${taxRateInput}%): ${formatMoney(totals.tax)}</div>
        <div><strong>Total: ${formatMoney(totals.total)}</strong></div>
      </div>
      <div class="split">
        <h2>Payment Split</h2>
        <div class="rows">${split}</div>
      </div>
    </body></html>`
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Pop-up blocked. Allow pop-ups to print.')
      return
    }
    win.document.write(html)
    win.document.close()
    win.focus()
    win.print()
  }, [rows, totals, taxRateInput])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All sales data stays in this tab — nothing is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a Sale</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-2 lg:col-span-2">
              <Label htmlFor="sale-item">Item</Label>
              <Input
                id="sale-item"
                value={item}
                onChange={(e) => setItem(e.target.value)}
                placeholder="e.g. Coffee"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sale-qty">Quantity</Label>
              <Input
                id="sale-qty"
                type="number"
                min="0"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sale-price">Price ($)</Label>
              <Input
                id="sale-price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sale-method">Payment</Label>
              <Select value={method} onValueChange={(v: PaymentMethod) => setMethod(v)}>
                <SelectTrigger id="sale-method" className="min-h-11 w-full">
                  <SelectValue placeholder="Method" />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={addRow} className="min-h-11 w-full sm:w-auto">
            Add Sale
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today&apos;s Sales</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No sales yet. Add your first sale above.
            </p>
          ) : (
            <div className="space-y-2">
              {rows.map((r) => {
                const lineTotal = r.quantity * r.price
                return (
                  <div
                    key={r.id}
                    className="grid grid-cols-2 items-center gap-2 rounded-md border p-3 sm:grid-cols-6"
                  >
                    <Input
                      value={r.item}
                      onChange={(e) => updateRow(r.id, { item: e.target.value })}
                      aria-label={`Item name for row ${r.id}`}
                      className="min-h-11 col-span-2 sm:col-span-2"
                    />
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={r.quantity}
                      onChange={(e) =>
                        updateRow(r.id, { quantity: Number(e.target.value) })
                      }
                      aria-label={`Quantity for ${r.item}`}
                      className="min-h-11"
                    />
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={r.price}
                      onChange={(e) =>
                        updateRow(r.id, { price: Number(e.target.value) })
                      }
                      aria-label={`Price for ${r.item}`}
                      className="min-h-11"
                    />
                    <div className="text-sm font-medium">
                      {formatMoney(lineTotal)}
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={r.method}
                        onValueChange={(v: PaymentMethod) =>
                          updateRow(r.id, { method: v })
                        }
                      >
                        <SelectTrigger
                          aria-label={`Payment method for ${r.item}`}
                          className="min-h-11"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {METHODS.map((m) => (
                            <SelectItem key={m.value} value={m.value}>
                              {m.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeRow(r.id)}
                        aria-label={`Remove ${r.item}`}
                        className="min-h-11 min-w-11"
                      >
                        ✕
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="tax-rate">Tax Rate (%)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="tax-rate"
                  type="number"
                  min="0"
                  step="0.01"
                  value={taxRateInput}
                  onChange={(e) => setTaxRateInput(e.target.value)}
                  className="min-h-11 w-28"
                />
                <Button
                  variant="outline"
                  onClick={applyTaxRate}
                  className="min-h-11"
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
          <Separator />
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatMoney(totals.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-muted-foreground">Tax</span>
              <span className="font-medium">{formatMoney(totals.tax)}</span>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <span className="text-muted-foreground">Total</span>
              <span className="font-semibold">{formatMoney(totals.total)}</span>
            </div>
            <div className="space-y-1 rounded-md border p-3">
              <span className="text-muted-foreground">Payment Split</span>
              <div className="flex flex-wrap gap-1">
                {METHODS.map((m) => (
                  <Badge key={m.value} variant="secondary">
                    {m.label}: {formatMoney(totals.split[m.value])}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportCsv} className="min-h-11">
              Export CSV
            </Button>
            <Button
              variant="outline"
              onClick={printSummary}
              className="min-h-11"
            >
              Print Summary
            </Button>
            <TwoStepClear
              question="Clear all sales?"
              onErase={() => setRows([])}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
