'use client'

// Bar Recipe Cost Card — calculates per-drink cost and suggested menu price
// from ingredient costs, volumes, and spillage. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  currency: '$',
  includeGlassware: false,
  glasswareCost: 0.25,
  targetCostPercent: 25,
  recipeName: 'House Cocktail',
}

interface Ingredient {
  id: number
  name: string
  bottleCost: string
  bottleVolume: string
  pourMl: string
  spillagePercent: string
}

const emptyIngredient = (id: number): Ingredient => ({
  id,
  name: '',
  bottleCost: '',
  bottleVolume: '',
  pourMl: '',
  spillagePercent: '',
})

function parseNum(s: string): number {
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

export function BarRecipeCostCardTool() {
  const [settings, set] = useToolSettings('bar-recipe-cost-card', DEFAULTS)
  const [ingredients, setIngredients] = useState<Ingredient[]>([emptyIngredient(1), emptyIngredient(2)])
  const [nextId, setNextId] = useState(3)
  const [result, setResult] = useState<{ total: number; suggested: number; perIngredient: { name: string; cost: number }[] } | null>(null)

  const updateIngredient = useCallback((id: number, field: keyof Ingredient, value: string) => {
    setIngredients(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i))
  }, [])

  const addIngredient = useCallback(() => {
    setIngredients(prev => [...prev, emptyIngredient(nextId)])
    setNextId(prev => prev + 1)
  }, [nextId])

  const removeIngredient = useCallback((id: number) => {
    setIngredients(prev => prev.filter(i => i.id !== id))
  }, [])

  const calculate = useCallback(() => {
    const valid = ingredients.filter(i => i.name.trim() && parseNum(i.bottleCost) > 0 && parseNum(i.bottleVolume) > 0 && parseNum(i.pourMl) > 0)
    if (valid.length === 0) {
      toast.error('Add at least one ingredient with a name, bottle cost, volume, and pour size.')
      return
    }
    const perIngredient = valid.map(i => {
      const bottleCost = parseNum(i.bottleCost)
      const bottleVolume = parseNum(i.bottleVolume)
      const pourMl = parseNum(i.pourMl)
      const spillage = parseNum(i.spillagePercent) / 100
      const costPerMl = bottleCost / bottleVolume
      const pourCost = costPerMl * pourMl * (1 + spillage)
      return { name: i.name, cost: pourCost }
    })
    const ingredientsTotal = perIngredient.reduce((s, i) => s + i.cost, 0)
    const total = settings.includeGlassware ? ingredientsTotal + parseNum(String(settings.glasswareCost)) : ingredientsTotal
    const suggested = total / (settings.targetCostPercent / 100)
    setResult({ total, suggested, perIngredient })
    toast.success('Cost calculated.')
  }, [ingredients, settings])

  const printCard = useCallback(() => {
    if (!result) {
      toast.error('Calculate first.')
      return
    }
    const win = window.open('', '_blank')
    if (!win) return
    const rows = result.perIngredient.map(i => `<tr><td>${i.name}</td><td>${settings.currency}${i.cost.toFixed(2)}</td></tr>`).join('')
    win.document.write(`<html><head><title>${settings.recipeName} — Recipe Card</title><style>body{font-family:sans-serif;padding:40px}h1{font-size:24px}table{width:100%;border-collapse:collapse;margin-top:20px}td,th{border:1px solid #ccc;padding:8px;text-align:left}th{background:#f5f5f5}.total{font-weight:bold;margin-top:20px}</style></head><body><h1>${settings.recipeName}</h1><table><tr><th>Ingredient</th><th>Pour Cost</th></tr>${rows}</table><p class="total">Total Drink Cost: ${settings.currency}${result.total.toFixed(2)}</p><p class="total">Suggested Menu Price: ${settings.currency}${result.suggested.toFixed(2)}</p></body></html>`)
    win.document.close()
    win.print()
  }, [result, settings])

  const exportPriceList = useCallback(() => {
    if (!result) {
      toast.error('Calculate first.')
      return
    }
    const lines = [
      `${settings.recipeName} — Bar Price List`,
      '',
      `Total Drink Cost: ${settings.currency}${result.total.toFixed(2)}`,
      `Suggested Menu Price: ${settings.currency}${result.suggested.toFixed(2)}`,
      '',
      'Ingredient,Pour Cost',
      ...result.perIngredient.map(i => `${i.name},${settings.currency}${i.cost.toFixed(2)}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    const safeName = settings.recipeName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    downloadBlob(blob, `price-list-${safeName || 'drink'}.csv`)
    toast.success('Price list exported.')
  }, [result, settings])

  const totals = useMemo(() => result, [result])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All cost calculations happen in this tab. No ingredient data leaves your device." />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recipe Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="recipe-name">Recipe Name</Label>
              <Input id="recipe-name" value={settings.recipeName} onChange={e => set({ recipeName: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Select value={settings.currency} onValueChange={v => set({ currency: v })}>
                <SelectTrigger id="currency" className="min-h-11">
                  <span>{settings.currency}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="$">$ (USD)</SelectItem>
                  <SelectItem value="€">€ (EUR)</SelectItem>
                  <SelectItem value="£">£ (GBP)</SelectItem>
                  <SelectItem value="¥">¥ (JPY)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="target-cost">Target Cost %</Label>
              <Input id="target-cost" type="number" min="1" max="100" value={settings.targetCostPercent} onChange={e => set({ targetCostPercent: parseFloat(e.target.value) || 25 })} className="min-h-11" />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="space-y-1">
                <Label htmlFor="glassware-toggle" className="text-sm font-medium">Include Glassware / Ice</Label>
                <p className="text-xs text-muted-foreground">Add fixed cost per drink</p>
              </div>
              <Switch id="glassware-toggle" checked={settings.includeGlassware} onCheckedChange={v => set({ includeGlassware: v })} />
            </div>
            {settings.includeGlassware && (
              <div className="space-y-2">
                <Label htmlFor="glassware-cost">Glassware / Ice Cost ({settings.currency})</Label>
                <Input id="glassware-cost" type="number" step="0.01" min="0" value={settings.glasswareCost} onChange={e => set({ glasswareCost: parseFloat(e.target.value) || 0 })} className="min-h-11" />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg">Ingredients</CardTitle>
          <Button variant="outline" size="sm" className="min-h-11" onClick={addIngredient}>
            <Plus className="mr-2 h-4 w-4" /> Add Ingredient
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {ingredients.map((ing, idx) => (
            <div key={ing.id} className="rounded-md border p-3 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="secondary">Ingredient {idx + 1}</Badge>
                <Button variant="ghost" size="sm" className="min-h-11 h-11 w-11 p-0" onClick={() => removeIngredient(ing.id)} disabled={ingredients.length === 1}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-2">
                  <Label htmlFor={`ing-name-${ing.id}`}>Name</Label>
                  <Input id={`ing-name-${ing.id}`} placeholder="e.g. Gin" value={ing.name} onChange={e => updateIngredient(ing.id, 'name', e.target.value)} className="min-h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`ing-cost-${ing.id}`}>Bottle Cost ({settings.currency})</Label>
                  <Input id={`ing-cost-${ing.id}`} type="number" step="0.01" min="0" placeholder="0.00" value={ing.bottleCost} onChange={e => updateIngredient(ing.id, 'bottleCost', e.target.value)} className="min-h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`ing-volume-${ing.id}`}>Bottle Volume (ml)</Label>
                  <Input id={`ing-volume-${ing.id}`} type="number" step="1" min="0" placeholder="750" value={ing.bottleVolume} onChange={e => updateIngredient(ing.id, 'bottleVolume', e.target.value)} className="min-h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`ing-pour-${ing.id}`}>Pour (ml)</Label>
                  <Input id={`ing-pour-${ing.id}`} type="number" step="1" min="0" placeholder="45" value={ing.pourMl} onChange={e => updateIngredient(ing.id, 'pourMl', e.target.value)} className="min-h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`ing-spillage-${ing.id}`}>Spillage %</Label>
                  <Input id={`ing-spillage-${ing.id}`} type="number" step="0.5" min="0" placeholder="0" value={ing.spillagePercent} onChange={e => updateIngredient(ing.id, 'spillagePercent', e.target.value)} className="min-h-11" />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={calculate} className="min-h-11 flex-1">Calculate Cost</Button>
        <Button variant="outline" onClick={printCard} className="min-h-11 flex-1" disabled={!totals}>Print Recipe Card</Button>
        <Button variant="outline" onClick={exportPriceList} className="min-h-11 flex-1" disabled={!totals}>
          <Download className="mr-2 h-4 w-4" /> Export Price List
        </Button>
      </div>

      {totals && (
        <Card className="bg-muted/50">
          <CardContent className="pt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Total Drink Cost</p>
                <p className="text-2xl font-bold">{settings.currency}{totals.total.toFixed(2)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Suggested Menu Price</p>
                <p className="text-2xl font-bold">{settings.currency}{totals.suggested.toFixed(2)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Cost %</p>
                <p className="text-2xl font-bold">{((totals.total / totals.suggested) * 100).toFixed(1)}%</p>
              </div>
            </div>
            <div className="rounded-md border bg-background p-4">
              <p className="text-sm font-medium mb-2">Pour Cost Breakdown</p>
              <div className="space-y-1">
                {totals.perIngredient.map((i, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span>{i.name}</span>
                    <span className="font-mono">{settings.currency}{i.cost.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
