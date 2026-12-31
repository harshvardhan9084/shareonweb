'use client'

// Cafe Receipt Builder — builds a printable receipt from line items,
// tax, tip, and guest split. All math and PNG generation happen here.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tipPercent: 15, taxPercent: 8, guests: 1 }

interface LineItem {
  id: number
  name: string
  qty: number
  price: number
}

export function CafeOrderReceiptGeneratorTool() {
  const [items, setItems] = useState<LineItem[]>([{ id: 1, name: '', qty: 1, price: 0 }])
  const [settings, set] = useToolSettings('cafe-order-receipt-generator', DEFAULTS)

  const updateItem = useCallback((id: number, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }, [])

  const addItem = useCallback(() => {
    setItems((prev) => [...prev, { id: Date.now(), name: '', qty: 1, price: 0 }])
  }, [])

  const removeItem = useCallback((id: number) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
  }, [])

  const subtotal = items.reduce((sum, it) => sum + (it.qty || 0) * (it.price || 0), 0)
  const tax = subtotal * (settings.taxPercent / 100)
  const tip = subtotal * (settings.tipPercent / 100)
  const total = subtotal + tax + tip
  const perGuest = settings.guests > 0 ? total / settings.guests : total

  const validItems = items.filter((it) => it.name.trim() && it.qty > 0 && it.price >= 0)

  const buildReceiptText = useCallback(() => {
    const lines = [
      'CAFE RECEIPT',
      '==============================',
      ...validItems.map((it) => `${it.name} x${it.qty} — $${(it.qty * it.price).toFixed(2)}`),
      '------------------------------',
      `Subtotal: $${subtotal.toFixed(2)}`,
      `Tax (${settings.taxPercent}%): $${tax.toFixed(2)}`,
      `Tip (${settings.tipPercent}%): $${tip.toFixed(2)}`,
      `TOTAL: $${total.toFixed(2)}`,
    ]
    if (settings.guests > 1) {
      lines.push(`Per guest (${settings.guests}): $${perGuest.toFixed(2)}`)
    }
    return lines.join('\n')
  }, [validItems, subtotal, tax, tip, total, perGuest, settings])

  const downloadPng = useCallback(() => {
    if (!validItems.length) {
      toast.error('Add at least one line item with a name and price.')
      return
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="${600 + validItems.length * 20}">` +
      `<rect width="100%" height="100%" fill="white"/>` +
      `<text x="20" y="40" font-family="monospace" font-size="18" font-weight="bold">CAFE RECEIPT</text>` +
      `<line x1="20" y1="55" x2="380" y2="55" stroke="black" stroke-dasharray="4 2"/>` +
      validItems.map((it, i) => {
        const y = 80 + i * 20
        return `<text x="20" y="${y}" font-family="monospace" font-size="14">${it.name} x${it.qty}</text>` +
          `<text x="380" y="${y}" font-family="monospace" font-size="14" text-anchor="end">$${(it.qty * it.price).toFixed(2)}</text>`
      }).join('') +
      `<line x1="20" y1="${90 + validItems.length * 20}" x2="380" y2="${90 + validItems.length * 20}" stroke="black" stroke-dasharray="4 2"/>` +
      `<text x="20" y="${115 + validItems.length * 20}" font-family="monospace" font-size="14">Subtotal</text>` +
      `<text x="380" y="${115 + validItems.length * 20}" font-family="monospace" font-size="14" text-anchor="end">$${subtotal.toFixed(2)}</text>` +
      `<text x="20" y="${135 + validItems.length * 20}" font-family="monospace" font-size="14">Tax (${settings.taxPercent}%)</text>` +
      `<text x="380" y="${135 + validItems.length * 20}" font-family="monospace" font-size="14" text-anchor="end">$${tax.toFixed(2)}</text>` +
      `<text x="20" y="${155 + validItems.length * 20}" font-family="monospace" font-size="14">Tip (${settings.tipPercent}%)</text>` +
      `<text x="380" y="${155 + validItems.length * 20}" font-family="monospace" font-size="14" text-anchor="end">$${tip.toFixed(2)}</text>` +
      `<text x="20" y="${180 + validItems.length * 20}" font-family="monospace" font-size="16" font-weight="bold">TOTAL</text>` +
      `<text x="380" y="${180 + validItems.length * 20}" font-family="monospace" font-size="16" font-weight="bold" text-anchor="end">$${total.toFixed(2)}</text>` +
      (settings.guests > 1 ? `<text x="20" y="${205 + validItems.length * 20}" font-family="monospace" font-size="14">Per guest (${settings.guests})</text>` +
        `<text x="380" y="${205 + validItems.length * 20}" font-family="monospace" font-size="14" text-anchor="end">$${perGuest.toFixed(2)}</text>` : '') +
      `</svg>`
    const img = new Image()
    const svgBlob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(svgBlob)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 400
      canvas.height = 600 + validItems.length * 20
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      URL.revokeObjectURL(url)
      canvas.toBlob((blob) => {
        if (!blob) return
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = 'cafe-receipt.png'
        link.click()
        URL.revokeObjectURL(link.href)
        toast.success('Receipt downloaded as PNG.')
      }, 'image/png')
    }
    img.src = url
  }, [validItems, subtotal, tax, tip, total, perGuest, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your items never leave your device." />

      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={item.id} className="grid grid-cols-[1fr_64px_80px_36px] items-center gap-2">
            <div className="space-y-1">
              <Label htmlFor={`item-name-${item.id}`} className="text-xs text-muted-foreground">Item {idx + 1}</Label>
              <Input
                id={`item-name-${item.id}`}
                value={item.name}
                onChange={(e) => updateItem(item.id, { name: e.target.value })}
                placeholder="Item name"
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`item-qty-${item.id}`} className="text-xs text-muted-foreground">Qty</Label>
              <Input
                id={`item-qty-${item.id}`}
                type="number"
                min="1"
                value={item.qty}
                onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`item-price-${item.id}`} className="text-xs text-muted-foreground">Price</Label>
              <Input
                id={`item-price-${item.id}`}
                type="number"
                min="0"
                step="0.01"
                value={item.price}
                onChange={(e) => updateItem(item.id, { price: Number(e.target.value) })}
                className="min-h-11"
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11 mt-5"
              onClick={() => removeItem(item.id)}
              aria-label={`Remove item ${idx + 1}`}
            >
              ✕
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11 w-full" onClick={addItem}>
          + Add item
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label htmlFor="tax-percent">Tax %</Label>
          <Input
            id="tax-percent"
            type="number"
            min="0"
            step="0.5"
            value={settings.taxPercent}
            onChange={(e) => set({ taxPercent: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="tip-percent">Tip %</Label>
          <Input
            id="tip-percent"
            type="number"
            min="0"
            step="1"
            value={settings.tipPercent}
            onChange={(e) => set({ tipPercent: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="guests">Guests</Label>
          <Input
            id="guests"
            type="number"
            min="1"
            step="1"
            value={settings.guests}
            onChange={(e) => set({ guests: Math.max(1, Number(e.target.value)) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4 space-y-1 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Tax ({settings.taxPercent}%)</span><span>${tax.toFixed(2)}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Tip ({settings.tipPercent}%)</span><span>${tip.toFixed(2)}</span></div>
        <div className="flex justify-between font-semibold text-base pt-1 border-t"><span>Total</span><span>${total.toFixed(2)}</span></div>
        {settings.guests > 1 && (
          <div className="flex justify-between text-muted-foreground"><span>Per guest ({settings.guests})</span><span>${perGuest.toFixed(2)}</span></div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <Button onClick={downloadPng} className="min-h-11 flex-1">Download PNG</Button>
        <Button variant="outline" onClick={() => copyWithFeedback(buildReceiptText())} className="min-h-11 flex-1">Copy text</Button>
      </div>
    </div>
  )
}
