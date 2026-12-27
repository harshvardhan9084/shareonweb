'use client'

// Break Even Calculator — calculates units to break even from fixed cost,
// price and variable cost. All math happens in the browser with plain JS.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fixed: '10000', price: '25', variable: '15' }

export function BreakEvenCalcTool() {
  const [settings, set] = useToolSettings('break-even-calc', DEFAULTS)
  const [result, setResult] = useState<{ units: string; margin: string; revenue: string } | null>(null)

  const run = useCallback(() => {
    const fixed = parseFloat(settings.fixed)
    const price = parseFloat(settings.price)
    const variable = parseFloat(settings.variable)

    if (Number.isNaN(fixed) || fixed <= 0) {
      toast.error('Enter a fixed cost greater than zero.')
      return
    }
    if (Number.isNaN(price) || price <= 0) {
      toast.error('Enter a price greater than zero.')
      return
    }
    if (Number.isNaN(variable) || variable < 0) {
      toast.error('Variable cost cannot be negative.')
      return
    }
    if (variable >= price) {
      toast.error('Variable cost must be less than price.')
      return
    }

    const margin = price - variable
    const units = Math.ceil(fixed / margin)
    const revenue = units * price

    setResult({
      units: units.toLocaleString(),
      margin: margin.toLocaleString(undefined, { maximumFractionDigits: 2 }),
      revenue: revenue.toLocaleString(undefined, { maximumFractionDigits: 2 }),
    })
  }, [settings])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Break-even units: ${result.units}\nContribution margin per unit: ${result.margin}\nBreak-even revenue: ${result.revenue}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="fixed">Fixed cost ($)</Label>
          <Input
            id="fixed"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={settings.fixed}
            onChange={(e) => set({ fixed: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Price per unit ($)</Label>
          <Input
            id="price"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={settings.price}
            onChange={(e) => set({ price: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="variable">Variable cost per unit ($)</Label>
          <Input
            id="variable"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={settings.variable}
            onChange={(e) => set({ variable: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate break-even
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Break-even units</p>
            <p className="text-2xl font-bold">{result.units}</p>
          </div>
          <div className="flex items-center justify-between gap-2 border-t pt-3">
            <p className="text-sm text-muted-foreground">Contribution margin per unit</p>
            <p className="font-semibold">${result.margin}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Break-even revenue</p>
            <p className="font-semibold">${result.revenue}</p>
          </div>
          <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copyResult}>
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
