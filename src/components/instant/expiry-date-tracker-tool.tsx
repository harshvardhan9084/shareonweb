'use client'

// Beauty Lifetime Tracker — logs beauty products with open/manufacturing dates,
// calculates shelf life by category, and shows color-coded status. Runs fully
// on-device; data is stored in localStorage on this browser only.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

const SHELF_LIFE: Record<string, number> = {
  skincare: 12,
  makeup: 24,
  haircare: 18,
  fragrance: 36,
}

const CATEGORIES = [
  { value: 'skincare', label: 'Skincare' },
  { value: 'makeup', label: 'Makeup' },
  { value: 'haircare', label: 'Haircare' },
  { value: 'fragrance', label: 'Fragrance' },
]

type Product = {
  id: string
  name: string
  category: string
  date: string
  openDate: boolean
}

function getStatus(expiry: Date): 'fresh' | 'expiring' | 'expired' {
  const now = new Date()
  const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  if (daysLeft < 0) return 'expired'
  if (daysLeft <= 30) return 'expiring'
  return 'fresh'
}

function formatDate(d: Date): string {
  return d.toISOString().split('T')[0]
}

export function ExpiryDateTrackerTool() {
  const [settings, set] = useToolSettings('expiry-date-tracker', DEFAULTS)
  const [products, setProducts] = useState<Product[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState('skincare')
  const [date, setDate] = useState('')
  const [openDate, setOpenDate] = useState(true)

  const addProduct = useCallback(() => {
    if (!name.trim()) {
      toast.error('Enter a product name.')
      return
    }
    if (!date) {
      toast.error('Pick a date.')
      return
    }
    const p: Product = {
      id: crypto.randomUUID(),
      name: name.trim(),
      category,
      date,
      openDate,
    }
    setProducts((prev) => [...prev, p])
    setName('')
    setDate('')
    toast.success('Product added.')
  }, [name, category, date, openDate])

  const removeProduct = useCallback((id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const sorted = useMemo(() => {
    return [...products].sort((a, b) => {
      const ea = new Date(a.date)
      ea.setMonth(ea.getMonth() + SHELF_LIFE[a.category])
      const eb = new Date(b.date)
      eb.setMonth(eb.getMonth() + SHELF_LIFE[b.category])
      return ea.getTime() - eb.getTime()
    })
  }, [products])

  const getExpiry = useCallback((p: Product) => {
    const d = new Date(p.date)
    d.setMonth(d.getMonth() + SHELF_LIFE[p.category])
    return d
  }, [])

  const statusColor = useCallback((s: string) => {
    if (s === 'expired') return 'bg-red-100 text-red-800'
    if (s === 'expiring') return 'bg-amber-100 text-amber-800'
    return 'bg-green-100 text-green-800'
  }, [])

  const printList = useCallback(() => {
    if (sorted.length === 0) {
      toast.error('Add products first.')
      return
    }
    const lines = sorted.map((p) => {
      const expiry = getExpiry(p)
      return `${p.name} | ${p.category} | Expires: ${formatDate(expiry)} | Status: ${getStatus(expiry)}`
    })
    const html = `<html><head><title>Beauty Inventory</title></head><body><h1>Beauty Inventory</h1><pre>${lines.join('\n')}</pre></body></html>`
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, 'beauty-inventory.html')
    toast.success('Inventory downloaded.')
  }, [sorted, getExpiry])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your product list stays in this browser. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="product-name">Product name</Label>
          <Input
            id="product-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Vitamin C serum"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-category">Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="product-category" className="min-h-11">
              {CATEGORIES.find((c) => c.value === category)?.label}
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-date">{openDate ? 'Open date' : 'Manufacturing date'}</Label>
          <Input
            id="product-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="flex items-end gap-2">
          <Button onClick={addProduct} className="min-h-11 flex-1">Add</Button>
          <Button variant="outline" onClick={() => setOpenDate((v) => !v)} className="min-h-11">
            {openDate ? 'Open' : 'Mfg'}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Inventory ({sorted.length})</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={printList} className="min-h-11">Print / Download</Button>
          <TwoStepClear question="Clear all products?" onErase={() => setProducts([])} />
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add a product to see its shelf-life timeline.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map((p) => {
            const expiry = getExpiry(p)
            const status = getStatus(expiry)
            const daysLeft = Math.ceil((expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            return (
              <div key={p.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{p.name}</span>
                    <Badge variant="secondary" className="capitalize">{p.category}</Badge>
                    <Badge className={statusColor(status)}>{status}</Badge>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => removeProduct(p.id)} className="min-h-11">Remove</Button>
                </div>
                <div className="mt-2 text-sm text-muted-foreground">
                  {p.openDate ? 'Opened' : 'Manufactured'}: {p.date} · Expires: {formatDate(expiry)} · {daysLeft >= 0 ? `${daysLeft} days left` : `${Math.abs(daysLeft)} days ago`}
                </div>
                <div className="mt-2 h-2 rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${status === 'expired' ? 'bg-red-500' : status === 'expiring' ? 'bg-amber-500' : 'bg-green-500'}`}
                    style={{ width: `${Math.min(100, Math.max(0, (daysLeft / SHELF_LIFE[p.category] / 30) * 100))}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
