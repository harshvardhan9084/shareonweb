'use client'

// Cosmetic Expiry Decoder — decodes the PAO symbol on cosmetics and
// calculates a real expiry date based on category, packaging, and open date.
// All logic runs locally in the browser; no data is transmitted.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  category: 'cream',
  packaging: 'jar',
  pao: '6',
  openDate: '',
}

const CATEGORY_MONTHS: Record<string, number> = {
  cream: 6,
  serum: 6,
  sunscreen: 12,
  mascara: 3,
  foundation: 6,
  lipstick: 18,
  lotion: 12,
  cleanser: 12,
}

const PACKAGING_FACTOR: Record<string, number> = {
  jar: 0.8,
  pump: 1,
  tube: 1.1,
}

interface ProductRow {
  name: string
  category: string
  packaging: string
  pao: number
  openDate: Date
  expiry: Date
  remainingDays: number
}

function getExpiryDate(pao: number, category: string, packaging: string, openDate: Date): Date {
  const baseMonths = CATEGORY_MONTHS[category] ?? 6
  const factor = PACKAGING_FACTOR[packaging] ?? 1
  const months = Math.max(1, Math.round(baseMonths * factor * (pao / 6)))
  const expiry = new Date(openDate)
  expiry.setMonth(expiry.getMonth() + months)
  return expiry
}

function formatDate(d: Date): string {
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`
}

function safeFilename(name: string): string {
  return name.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 30) || 'product'
}

export function CosmeticExpiryDecoderTool() {
  const [settings, set] = useToolSettings('cosmetic-expiry-decoder', DEFAULTS)
  const [products, setProducts] = useState<ProductRow[]>([])
  const [productName, setProductName] = useState('')

  const addProduct = useCallback(() => {
    const pao = parseInt(settings.pao, 10)
    if (isNaN(pao) || pao < 0 || pao > 24) {
      toast.error('PAO must be a number between 0 and 24.')
      return
    }
    if (!settings.openDate) {
      toast.error('Please pick the date you opened the product.')
      return
    }
    const openDate = new Date(settings.openDate)
    if (isNaN(openDate.getTime())) {
      toast.error('Please pick a valid open date.')
      return
    }
    const expiry = getExpiryDate(pao, settings.category, settings.packaging, openDate)
    const remainingDays = Math.max(0, Math.floor((expiry.getTime() - Date.now()) / 86400000))
    const row: ProductRow = {
      name: productName.trim() || `${settings.category} (${formatDate(openDate)})`,
      category: settings.category,
      packaging: settings.packaging,
      pao,
      openDate,
      expiry,
      remainingDays,
    }
    setProducts((prev) => [...prev, row])
    setProductName('')
    if (remainingDays === 0) {
      toast.warning('This product is past its safe usage window.')
    } else {
      toast.success('Product added to your list.')
    }
  }, [settings, productName])

  const removeProduct = useCallback((index: number) => {
    setProducts((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const downloadLabel = useCallback((p: ProductRow) => {
    const labelText = `USE BY: ${formatDate(p.expiry)}\nProduct: ${p.name}\nCategory: ${p.category} (${p.packaging})\nOpened: ${formatDate(p.openDate)}\nPAO: ${p.pao} months\nRemaining: ${p.remainingDays} days`
    const blob = new Blob([labelText], { type: 'text/plain' })
    downloadBlob(blob, `use-by-${safeFilename(p.name)}.txt`)
  }, [])

  const printAll = useCallback(() => {
    const text = products.map((p) => `USE BY: ${formatDate(p.expiry)} — ${p.name} (${p.category}, ${p.packaging}, opened ${formatDate(p.openDate)})`).join('\n')
    if (!text) {
      toast.error('Add a product first.')
      return
    }
    const win = window.open('', '_blank')
    if (win) {
      win.document.write(`<pre>${text}</pre>`)
      win.document.close()
      win.print()
    }
  }, [products])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your product data never leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="product-name">Product name (optional)</Label>
          <Input id="product-name" value={productName} onChange={(e) => setProductName(e.target.value)} placeholder="e.g. Night cream" className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category-select">Product category</Label>
          <Select value={settings.category} onValueChange={(v) => set({ category: v })}>
            <SelectTrigger id="category-select" className="min-h-11">
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {Object.keys(CATEGORY_MONTHS).map((c) => (
                <SelectItem key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="packaging-select">Packaging</Label>
          <Select value={settings.packaging} onValueChange={(v) => set({ packaging: v })}>
            <SelectTrigger id="packaging-select" className="min-h-11">
              <SelectValue placeholder="Select packaging" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="jar">Jar</SelectItem>
              <SelectItem value="pump">Pump</SelectItem>
              <SelectItem value="tube">Tube</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="pao-input">PAO number (0–24 months)</Label>
          <Input id="pao-input" type="number" min={0} max={24} value={settings.pao} onChange={(e) => set({ pao: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="open-date">Date opened</Label>
          <Input id="open-date" type="date" value={settings.openDate} onChange={(e) => set({ openDate: e.target.value })} className="min-h-11" />
        </div>
      </div>
      <Button onClick={addProduct} className="min-h-11 w-full sm:w-auto">Add product</Button>
      {products.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={printAll}>Print all labels</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setProducts([])}>Clear all</Button>
          </div>
          <div className="rounded-md border divide-y">
            {products.map((p, i) => (
              <div key={i} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{p.category} · {p.packaging} · PAO {p.pao}m</p>
                  <p className="text-sm">Opened {formatDate(p.openDate)} · Use by <span className="font-semibold">{formatDate(p.expiry)}</span></p>
                  {p.remainingDays === 0 ? (
                    <p className="text-sm font-semibold text-destructive">⚠ Past safe usage window</p>
                  ) : (
                    <p className="text-sm text-muted-foreground">{p.remainingDays} days remaining</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => downloadLabel(p)}>Label</Button>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeProduct(i)}>Remove</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
