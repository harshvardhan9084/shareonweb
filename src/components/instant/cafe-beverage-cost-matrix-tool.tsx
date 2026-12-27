'use client'

// Beverage Cost Matrix — per-serving cost tracking for espresso, drip, tea,
// and nitro, with live profit, cost percentage, and recommended pricing.
// All math runs in this tab; nothing is sent anywhere.

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  espressoBeans: '0.45',
  espressoMilk: '0.20',
  espressoCup: '0.15',
  espressoAddons: '0.10',
  espressoPrice: '3.50',
  espressoMargin: '75',
  dripBeans: '0.30',
  dripMilk: '0.10',
  dripCup: '0.15',
  dripAddons: '0.00',
  dripPrice: '2.75',
  dripMargin: '75',
  teaLeaf: '0.25',
  teaMilk: '0.10',
  teaCup: '0.15',
  teaAddons: '0.05',
  teaPrice: '2.50',
  teaMargin: '75',
  nitroBeans: '0.60',
  nitroMilk: '0.00',
  nitroCup: '0.25',
  nitroAddons: '0.20',
  nitroPrice: '4.50',
  nitroMargin: '75'
}

const DRINKS = [
  { id: 'espresso', label: 'Espresso', costFields: ['espressoBeans', 'espressoMilk', 'espressoCup', 'espressoAddons'], priceField: 'espressoPrice', marginField: 'espressoMargin' },
  { id: 'drip', label: 'Drip Coffee', costFields: ['dripBeans', 'dripMilk', 'dripCup', 'dripAddons'], priceField: 'dripPrice', marginField: 'dripMargin' },
  { id: 'tea', label: 'Tea', costFields: ['teaLeaf', 'teaMilk', 'teaCup', 'teaAddons'], priceField: 'teaPrice', marginField: 'teaMargin' },
  { id: 'nitro', label: 'Nitro Cold Brew', costFields: ['nitroBeans', 'nitroMilk', 'nitroCup', 'nitroAddons'], priceField: 'nitroPrice', marginField: 'nitroMargin' }
]

const COST_LABELS: Record<string, string> = {
  espressoBeans: 'Beans', espressoMilk: 'Milk', espressoCup: 'Cup/Sleeve', espressoAddons: 'Add-ons',
  dripBeans: 'Beans', dripMilk: 'Milk', dripCup: 'Cup/Sleeve', dripAddons: 'Add-ons',
  teaLeaf: 'Leaf', teaMilk: 'Milk', teaCup: 'Cup/Sleeve', teaAddons: 'Add-ons',
  nitroBeans: 'Beans', nitroMilk: 'Milk', nitroCup: 'Cup/Sleeve', nitroAddons: 'Add-ons'
}

export function CafeBeverageCostMatrixTool() {
  const [settings, set] = useToolSettings('cafe-beverage-cost-matrix', DEFAULTS)

  const parseNum = (v: string) => {
    const n = parseFloat(v)
    return Number.isFinite(n) && n >= 0 ? n : 0
  }

  const computeDrink = useCallback((drink: (typeof DRINKS)[number]) => {
    const totalCost = drink.costFields.reduce((sum, f) => sum + parseNum(settings[f]), 0)
    const price = parseNum(settings[drink.priceField])
    const margin = parseNum(settings[drink.marginField]) || 75
    const costPct = price > 0 ? (totalCost / price) * 100 : 0
    const grossProfit = price - totalCost
    const recommended = totalCost > 0 ? totalCost / (1 - margin / 100) : 0
    return { totalCost, price, margin, costPct, grossProfit, recommended }
  }, [settings])

  const results = DRINKS.map(d => ({ drink: d, ...computeDrink(d) }))

  const buildCopyText = useCallback(() => {
    const lines = results.map(({ drink, totalCost, price, margin, costPct, grossProfit, recommended }) => {
      return `${drink.label}|Cost:${totalCost.toFixed(2)}|Price:${price.toFixed(2)}|Margin:${margin}%|Cost%:${costPct.toFixed(1)}|Profit:${grossProfit.toFixed(2)}|Recommended:${recommended.toFixed(2)}`
    })
    return lines.join('\n')
  }, [results])

  const handleBulkCopy = useCallback(async () => {
    const text = buildCopyText()
    if (!text.trim()) {
      toast.error('No drink data to copy.')
      return
    }
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Beverage cost matrix copied.')
  }, [buildCopyText])

  const handlePrint = useCallback(() => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Pop-up blocked. Allow pop-ups to print.')
      return
    }
    const rows = results.map(({ drink, totalCost, price, costPct, recommended }) => {
      return `<tr><td>${drink.label}</td><td>$${totalCost.toFixed(2)}</td><td>$${price.toFixed(2)}</td><td>${costPct.toFixed(1)}%</td><td>$${recommended.toFixed(2)}</td></tr>`
    }).join('')
    printWindow.document.write(`
      <html><head><title>Beverage Cost Sheet</title>
      <style>body{font-family:sans-serif;padding:24px}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #ccc;padding:8px;text-align:left}th{background:#f3f4f6}</style>
      </head><body><h1>Beverage Cost Sheet</h1><table><thead><tr><th>Drink</th><th>Total Cost</th><th>Price</th><th>Cost %</th><th>Recommended Price (75% margin)</th></tr></thead><tbody>${rows}</tbody></table></body></html>`
    )
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
  }, [results])

  const handleClearAll = useCallback(() => {
    set(DEFAULTS)
    toast.info('All drink costs reset to defaults.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All costs and prices are computed in this tab. Nothing is sent anywhere." />

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={handleBulkCopy}>Bulk Copy</Button>
        <Button variant="outline" className="min-h-11" onClick={handlePrint}>Print Sheet</Button>
        <TwoStepClear question="Are you sure you want to reset all beverage costs?" onErase={handleClearAll} confirmLabel="Reset" keepLabel="Cancel" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {results.map(({ drink, totalCost, price, margin, costPct, grossProfit, recommended }) => (
          <div key={drink.id} className="rounded-lg border border-border p-4 space-y-3">
            <h3 className="text-lg font-semibold">{drink.label}</h3>
            <div className="grid grid-cols-2 gap-3">
              {drink.costFields.map(f => (
                <div key={f} className="space-y-1">
                  <Label htmlFor={f} className="text-xs text-muted-foreground">{COST_LABELS[f]}</Label>
                  <Input id={f} type="number" min="0" step="0.01" value={settings[f]} onChange={(e) => set({ [f]: e.target.value })} className="min-h-11" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor={`${drink.id}-price`} className="text-xs text-muted-foreground">Sell Price</Label>
                <Input id={`${drink.id}-price`} type="number" min="0" step="0.01" value={settings[drink.priceField]} onChange={(e) => set({ [drink.priceField]: e.target.value })} className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${drink.id}-margin`} className="text-xs text-muted-foreground">Margin Target %</Label>
                <Select value={String(settings[drink.marginField])} onValueChange={(v) => set({ [drink.marginField]: v })}>
                  <SelectTrigger id={`${drink.id}-margin`} className="min-h-11">
                    <SelectValue placeholder="Margin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="60">60%</SelectItem>
                    <SelectItem value="65">65%</SelectItem>
                    <SelectItem value="70">70%</SelectItem>
                    <SelectItem value="75">75%</SelectItem>
                    <SelectItem value="80">80%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="rounded-md bg-muted p-3 text-sm space-y-1">
              <p><span className="text-muted-foreground">Total cost:</span> <span className="font-medium">${totalCost.toFixed(2)}</span></p>
              <p><span className="text-muted-foreground">Cost %:</span> <span className="font-medium">{costPct.toFixed(1)}%</span></p>
              <p><span className="text-muted-foreground">Gross profit:</span> <span className="font-medium">${grossProfit.toFixed(2)}</span></p>
              <p><span className="text-muted-foreground">Recommended price ({margin}% margin):</span> <span className="font-medium">${recommended.toFixed(2)}</span></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
