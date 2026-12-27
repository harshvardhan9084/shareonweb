'use client'

// Daily Special Pricer — price a menu item from recipe cost, target food cost
// percentage, and competitor price. All math happens in this tab via plain
// browser APIs; nothing is sent to any server.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  recipeCost: '4.50',
  foodCostPct: '30',
  competitorPrice: '16.00',
}

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function DailySpecialCalculatorTool() {
  const [settings, set] = useToolSettings('daily-special-calculator', DEFAULTS)
  const [recipeCost, setRecipeCost] = useState(settings.recipeCost)
  const [foodCostPct, setFoodCostPct] = useState(settings.foodCostPct)
  const [competitorPrice, setCompetitorPrice] = useState(settings.competitorPrice)

  const result = useMemo(() => {
    const cost = parseFloat(recipeCost)
    const pct = parseFloat(foodCostPct)
    const comp = parseFloat(competitorPrice)
    if (isNaN(cost) || isNaN(pct) || isNaN(comp)) return null
    if (cost <= 0 || pct <= 0 || comp <= 0) return null
    const recommended = cost / (pct / 100)
    const minimum = cost * 1.2
    const profit1 = recommended - cost
    const profit10 = profit1 * 10
    const profit50 = profit1 * 50
    const breakevenUnits = Math.max(1, Math.ceil(cost / (recommended - cost)))
    return { recommended, minimum, profit1, profit10, profit50, breakevenUnits }
  }, [recipeCost, foodCostPct, competitorPrice])

  const copySummary = useCallback(() => {
    if (!result) {
      toast.error('Enter valid numbers for all three fields first.')
      return
    }
    const line = `Daily special: recommended ${formatMoney(result.recommended)}, min ${formatMoney(result.minimum)}, profit/portion ${formatMoney(result.profit1)}, breakeven ${result.breakevenUnits} units`
    copyWithFeedback(line)
  }, [result])

  const save = useCallback(() => {
    set({ recipeCost, foodCostPct, competitorPrice })
    toast.success('Settings saved on this device.')
  }, [recipeCost, foodCostPct, competitorPrice, set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="recipe-cost">Base recipe cost ($)</Label>
          <Input
            id="recipe-cost"
            type="number"
            min="0"
            step="0.01"
            value={recipeCost}
            onChange={(e) => setRecipeCost(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="food-cost-pct">Target food cost (%)</Label>
          <Input
            id="food-cost-pct"
            type="number"
            min="1"
            max="100"
            step="1"
            value={foodCostPct}
            onChange={(e) => setFoodCostPct(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="competitor-price">Competitor price ($)</Label>
          <Input
            id="competitor-price"
            type="number"
            min="0"
            step="0.01"
            value={competitorPrice}
            onChange={(e) => setCompetitorPrice(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="grid gap-3 rounded-lg border bg-background p-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Recommended price</p>
              <p className="text-2xl font-semibold">{formatMoney(result.recommended)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Minimum price</p>
              <p className="text-2xl font-semibold">{formatMoney(result.minimum)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">vs competitor</p>
              <p className="text-2xl font-semibold">
                {result.recommended < parseFloat(competitorPrice)
                  ? 'Under'
                  : result.recommended > parseFloat(competitorPrice)
                    ? 'Over'
                    : 'Match'}
              </p>
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-3 text-sm font-medium">Gross profit</h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">1 portion</p>
                <p className="font-semibold">{formatMoney(result.profit1)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">10 portions</p>
                <p className="font-semibold">{formatMoney(result.profit10)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">50 portions</p>
                <p className="font-semibold">{formatMoney(result.profit50)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <h3 className="mb-3 text-sm font-medium">Breakeven units</h3>
            <p className="text-sm text-muted-foreground">
              Sell at least <span className="font-semibold text-foreground">{result.breakevenUnits}</span> portions to cover the recipe cost.
            </p>
            <div className="mt-3 space-y-2">
              {Array.from({ length: Math.min(result.breakevenUnits, 10) }, (_, i) => i + 1).map((unit) => (
                <div key={unit} className="flex items-center gap-2">
                  <span className="w-8 text-right text-xs text-muted-foreground">{unit}</span>
                  <div
                    className="h-4 rounded-sm bg-primary"
                    style={{ width: `${(unit / Math.max(result.breakevenUnits, 1)) * 100}%` }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={copySummary} className="min-h-11 flex-1">Copy summary</Button>
            <Button variant="outline" onClick={save} className="min-h-11 flex-1">Save inputs</Button>
          </div>
        </div>
      )}
    </div>
  )
}
