'use client'

// Cocktail Cost Sheet — turn a recipe into per-drink costs and menu pricing.
// All math happens in this tab; no data leaves your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Trash2, Download } from 'lucide-react'
import { PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Ingredient {
  id: number
  name: string
  bottlePrice: string
  bottleVolume: string
  pour: string
}

const DEFAULTS = { targetMargin: '20' }

const unitOptions = [
  { value: 'ml', label: 'ml' },
  { value: 'oz', label: 'oz' },
]

function parseNum(v: string): number {
  const n = parseFloat(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function BarRecipeCostCalculatorTool() {
  const [settings, set] = useToolSettings('bar-recipe-cost-calculator', DEFAULTS)
  const [unit, setUnit] = useState('ml')
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { id: 1, name: '', bottlePrice: '', bottleVolume: '', pour: '' },
    { id: 2, name: '', bottlePrice: '', bottleVolume: '', pour: '' },
  ])
  const [nextId, setNextId] = useState(3)

  const updateIngredient = useCallback((id: number, field: keyof Ingredient, value: string) => {
    setIngredients(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item))
  }, [])

  const addIngredient = useCallback(() => {
    setIngredients(prev => [...prev, { id: nextId, name: '', bottlePrice: '', bottleVolume: '', pour: '' }])
    setNextId(id => id + 1)
  }, [nextId])

  const removeIngredient = useCallback((id: number) => {
    setIngredients(prev => {
      const next = prev.filter(item => item.id !== id)
      if (next.length === 0) {
        toast.error('Add at least one ingredient.')
        return prev
      }
      return next
    })
  }, [])

  const rows = ingredients.map(item => {
    const price = parseNum(item.bottlePrice)
    const volume = parseNum(item.bottleVolume)
    const pour = parseNum(item.pour)
    const cost = price > 0 && volume > 0 && pour > 0 ? (price / volume) * pour : 0
    return { ...item, cost }
  })

  const totalCost = rows.reduce((sum, r) => sum + r.cost, 0)
  const targetMargin = parseNum(settings.targetMargin)
  const suggestedPrice = targetMargin > 0 && targetMargin < 100 && totalCost > 0
    ? totalCost / (1 - targetMargin / 100)
    : 0
  const margin = totalCost > 0 && suggestedPrice > 0 ? ((suggestedPrice - totalCost) / suggestedPrice) * 100 : 0

  const exportCsv = useCallback(() => {
    if (ingredients.length === 0) {
      toast.error('Add at least one ingredient first.')
      return
    }
    const header = 'Ingredient,Bottle Price,Bottle Volume,Pour Size,Ingredient Cost\n'
    const body = rows.map(r => {
      const name = r.name.replace(/,/g, ' ')
      return `${name},${r.bottlePrice},${r.bottleVolume},${r.pour},${r.cost.toFixed(4)}`
    }).join('\n')
    const footer = `\nTotal Drink Cost,${totalCost.toFixed(4)}\nTarget Margin %,${targetMargin}\nSuggested Menu Price,${suggestedPrice.toFixed(2)}\n`
    const blob = new Blob([header + body + footer], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('cocktail-cost-sheet.csv'))
  }, [ingredients, rows, totalCost, targetMargin, suggestedPrice])

  const copySummary = useCallback(() => {
    const text = `Cocktail cost sheet — total $${totalCost.toFixed(2)}, suggested $${suggestedPrice.toFixed(2)} at ${targetMargin}% margin`
    navigator.clipboard.writeText(text).then(() => {
      toast.success('Summary copied to clipboard.')
    }).catch(() => {
      toast.error('Failed to copy summary.')
    })
  }, [totalCost, suggestedPrice, targetMargin])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All pricing math runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Volume unit</Label>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger id="unit-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {unitOptions.map(u => (
                <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-margin">Target margin %</Label>
          <Input
            id="target-margin"
            type="number"
            min="1"
            max="99"
            value={settings.targetMargin}
            onChange={e => set({ targetMargin: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-3 py-2 text-left font-medium">Ingredient</th>
                <th className="px-3 py-2 text-left font-medium">Bottle price</th>
                <th className="px-3 py-2 text-left font-medium">Bottle volume ({unit})</th>
                <th className="px-3 py-2 text-left font-medium">Pour ({unit})</th>
                <th className="px-3 py-2 text-right font-medium">Cost</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    <Input
                      value={r.name}
                      onChange={e => updateIngredient(r.id, 'name', e.target.value)}
                      placeholder="Vodka"
                      aria-label={`Ingredient name for row ${r.id}`}
                      className="min-h-11"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={r.bottlePrice}
                      onChange={e => updateIngredient(r.id, 'bottlePrice', e.target.value)}
                      placeholder="0.00"
                      aria-label={`Bottle price for ${r.name || 'ingredient'} ${r.id}`}
                      className="min-h-11"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={r.bottleVolume}
                      onChange={e => updateIngredient(r.id, 'bottleVolume', e.target.value)}
                      placeholder="750"
                      aria-label={`Bottle volume for ${r.name || 'ingredient'} ${r.id}`}
                      className="min-h-11"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={r.pour}
                      onChange={e => updateIngredient(r.id, 'pour', e.target.value)}
                      placeholder="45"
                      aria-label={`Pour size for ${r.name || 'ingredient'} ${r.id}`}
                      className="min-h-11"
                    />
                  </td>
                  <td className="px-3 py-2 text-right font-medium whitespace-nowrap">
                    {r.cost > 0 ? `$${r.cost.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-2 py-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeIngredient(r.id)}
                      aria-label={`Remove ${r.name || 'ingredient'} ${r.id}`}
                      className="min-h-11 min-w-11"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Button variant="outline" onClick={addIngredient} className="min-h-11 w-full sm:w-auto">
        + Add ingredient
      </Button>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">Total drink cost</p>
          <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">Margin at suggested price</p>
          <p className="text-2xl font-bold">{margin > 0 ? margin.toFixed(1) : '—'}%</p>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">Suggested menu price</p>
          <p className="text-2xl font-bold">{suggestedPrice > 0 ? `$${suggestedPrice.toFixed(2)}` : '—'}</p>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={exportCsv} className="min-h-11 flex-1 sm:flex-none">
          <Download className="mr-2 h-4 w-4" />
          Download CSV
        </Button>
        <Button
          variant="outline"
          onClick={copySummary}
          className="min-h-11 flex-1 sm:flex-none"
        >
          Copy summary
        </Button>
      </div>
    </div>
  )
}
