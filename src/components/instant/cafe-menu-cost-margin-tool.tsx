'use client'

// Cafe Menu Cost Margin — per-plate ingredient cost, gross margin, and target
// price suggestions for menu items. All math runs in this tab via plain
// browser APIs; no data ever leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash2, Download, Copy, Check } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface Ingredient {
  qty: string
  unitCost: string
}

interface MenuItem {
  id: number
  name: string
  ingredients: Ingredient[]
  price: string
  targetMargin: string
}

const DEFAULTS = {
  targetMargin: '70',
  currency: 'USD',
}

export function CafeMenuCostMarginTool() {
  const [settings, set] = useToolSettings('cafe-menu-cost-margin', DEFAULTS)
  const [items, setItems] = useState<MenuItem[]>([])
  const [name, setName] = useState('')
  const [ingredients, setIngredients] = useState<Ingredient[]>([{ qty: '', unitCost: '' }])
  const [price, setPrice] = useState('')
  const [targetMargin, setTargetMargin] = useState(settings.targetMargin)
  const [copiedId, setCopiedId] = useState<number | null>(null)

  const currencyFormatter = useCallback((n: number) => {
    const code = settings.currency
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: code }).format(n)
    } catch {
      return `$${n.toFixed(2)}`
    }
  }, [settings.currency])

  const parseQty = useCallback((qty: string): number => {
    const t = qty.trim()
    if (!t) return 0
    // Handle fractions like 1/4 or 1/2
    if (t.includes('/')) {
      const parts = t.split('/')
      if (parts.length === 2) {
        const num = parseFloat(parts[0])
        const den = parseFloat(parts[1])
        if (!isNaN(num) && !isNaN(den) && den !== 0) return num / den
      }
    }
    const v = parseFloat(t)
    return isNaN(v) ? 0 : v
  }, [])

  const itemCost = useCallback((item: MenuItem): number => {
    return item.ingredients.reduce((sum, ing) => {
      return sum + parseQty(ing.qty) * (parseFloat(ing.unitCost) || 0)
    }, 0)
  }, [parseQty])

  const itemMargin = useCallback((item: MenuItem): number => {
    const cost = itemCost(item)
    const p = parseFloat(item.price)
    if (!p || p <= 0) return 0
    return ((p - cost) / p) * 100
  }, [itemCost])

  const suggestedPrice = useCallback((item: MenuItem): number => {
    const cost = itemCost(item)
    const margin = parseFloat(item.targetMargin)
    if (isNaN(margin) || margin <= 0 || margin >= 100) return cost * 2
    return cost / (1 - margin / 100)
  }, [itemCost])

  const addIngredient = () => {
    setIngredients([...ingredients, { qty: '', unitCost: '' }])
  }

  const updateIngredient = (idx: number, field: keyof Ingredient, value: string) => {
    const next = ingredients.map((ing, i) => (i === idx ? { ...ing, [field]: value } : ing))
    setIngredients(next)
  }

  const removeIngredient = (idx: number) => {
    if (ingredients.length === 1) {
      setIngredients([{ qty: '', unitCost: '' }])
      return
    }
    setIngredients(ingredients.filter((_, i) => i !== idx))
  }

  const addItem = () => {
    if (!name.trim()) {
      toast.error('Give the menu item a name.')
      return
    }
    const hasAnyIngredient = ingredients.some((ing) => parseQty(ing.qty) > 0 && parseFloat(ing.unitCost) > 0)
    if (!hasAnyIngredient) {
      toast.error('Add at least one ingredient with a quantity and unit cost.')
      return
    }
    const parsedPrice = parseFloat(price)
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      toast.error('Enter a valid selling price greater than zero.')
      return
    }
    const parsedTarget = parseFloat(targetMargin)
    if (isNaN(parsedTarget) || parsedTarget <= 0 || parsedTarget >= 100) {
      toast.error('Target margin must be between 1 and 99 percent.')
      return
    }
    const item: MenuItem = {
      id: Date.now(),
      name: name.trim(),
      ingredients: ingredients.map((i) => ({ ...i })),
      price,
      targetMargin: targetMargin || settings.targetMargin,
    }
    setItems([...items, item])
    setName('')
    setIngredients([{ qty: '', unitCost: '' }])
    setPrice('')
    setTargetMargin(settings.targetMargin)
    toast.success('Menu item added.')
  }

  const removeItem = (id: number) => {
    setItems(items.filter((i) => i.id !== id))
  }

  const exportCSV = () => {
    if (items.length === 0) {
      toast.error('Add at least one menu item first.')
      return
    }
    const header = 'Item,Cost per Plate,Current Margin %,Selling Price,Target Margin %,Suggested Price\n'
    const rows = items.map((item) => {
      const cost = itemCost(item)
      const margin = itemMargin(item)
      const suggested = suggestedPrice(item)
      const safeName = item.name.replace(/,/g, ';').replace(/\n/g, ' ').replace(/\r/g, '')
      return `${safeName},${cost.toFixed(2)},${margin.toFixed(1)},${parseFloat(item.price).toFixed(2)},${item.targetMargin},${suggested.toFixed(2)}\n`
    }).join('')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'menu-margin-report.csv')
  }

  const copyItem = async (item: MenuItem) => {
    const cost = itemCost(item)
    const margin = itemMargin(item)
    const suggested = suggestedPrice(item)
    const text = `${item.name}: cost ${currencyFormatter(cost)}, margin ${margin.toFixed(1)}%, suggested price ${currencyFormatter(suggested)}`
    const ok = await copyWithFeedback(text)
    if (ok) {
      setCopiedId(item.id)
      setTimeout(() => setCopiedId(null), 1500)
    }
  }

  const clearAll = () => {
    setItems([])
    setName('')
    setIngredients([{ qty: '', unitCost: '' }])
    setPrice('')
    setTargetMargin(settings.targetMargin)
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All recipe math and currency formatting happen in this tab. Nothing is uploaded." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Add a menu item</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="item-name">Item name</Label>
            <Input
              id="item-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Avocado Toast"
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label>Ingredients</Label>
            {ingredients.map((ing, idx) => (
              <div key={idx} className="flex items-end gap-2">
                <div className="flex-1 space-y-1">
                  <Label htmlFor={`qty-${idx}`} className="text-xs text-muted-foreground">Quantity</Label>
                  <Input
                    id={`qty-${idx}`}
                    value={ing.qty}
                    onChange={(e) => updateIngredient(idx, 'qty', e.target.value)}
                    placeholder="0.5 or 1/4"
                    className="min-h-11"
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <Label htmlFor={`cost-${idx}`} className="text-xs text-muted-foreground">Unit cost</Label>
                  <Input
                    id={`cost-${idx}`}
                    value={ing.unitCost}
                    onChange={(e) => updateIngredient(idx, 'unitCost', e.target.value)}
                    placeholder="2.50"
                    className="min-h-11"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  onClick={() => removeIngredient(idx)}
                  aria-label="Remove ingredient"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="min-h-11" onClick={addIngredient}>
              <Plus className="h-4 w-4 mr-1" /> Add ingredient
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="selling-price">Selling price</Label>
              <Input
                id="selling-price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="12.00"
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="target-margin">Target margin %</Label>
              <Input
                id="target-margin"
                type="number"
                min="1"
                max="99"
                value={targetMargin}
                onChange={(e) => setTargetMargin(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency-select">Currency</Label>
              <Select
                value={settings.currency}
                onValueChange={(v) => set({ currency: v })}
              >
                <SelectTrigger id="currency-select" className="min-h-11">
                  <SelectValue placeholder="Currency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD $</SelectItem>
                  <SelectItem value="EUR">EUR €</SelectItem>
                  <SelectItem value="GBP">GBP £</SelectItem>
                  <SelectItem value="JPY">JPY ¥</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={addItem} className="min-h-11 flex-1">
              <Plus className="h-4 w-4 mr-1" /> Add to menu
            </Button>
            <TwoStepClear
              question="Clear all menu items?"
              onErase={clearAll}
              className="min-h-11"
            />
          </div>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">Menu margin report</CardTitle>
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportCSV}>
              <Download className="h-4 w-4 mr-1" /> Export CSV
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map((item) => {
              const cost = itemCost(item)
              const margin = itemMargin(item)
              const suggested = suggestedPrice(item)
              const marginColor = margin >= 60 ? 'bg-green-100 text-green-800' : margin >= 40 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
              return (
                <div key={item.id} className="rounded-lg border p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.ingredients.length} ingredient{item.ingredients.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="min-h-11 min-w-11"
                        onClick={() => copyItem(item)}
                        aria-label="Copy item summary"
                      >
                        {copiedId === item.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="min-h-11 min-w-11 text-destructive"
                        onClick={() => removeItem(item.id)}
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Cost per plate</p>
                      <p className="font-semibold">{currencyFormatter(cost)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Margin</p>
                      <Badge className={marginColor}>{margin.toFixed(1)}%</Badge>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Selling price</p>
                      <p className="font-semibold">{currencyFormatter(parseFloat(item.price) || 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Suggested price ({item.targetMargin}%)</p>
                      <p className="font-semibold text-primary">{currencyFormatter(suggested)}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
