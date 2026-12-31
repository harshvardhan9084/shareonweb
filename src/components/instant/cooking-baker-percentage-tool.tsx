'use client'

// Baker's Percentage — turn ingredient amounts into baker's percentages and
// rescale to a target hydration or total dough weight. All math is done in
// this tab with plain browser APIs; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { hydration: 70, totalWeight: 1000, method: 'target-hydration' }

const INGREDIENT_DEFAULTS: { key: string; label: string; placeholder: string }[] = [
  { key: 'flour', label: 'Flour', placeholder: '500 g' },
  { key: 'water', label: 'Water', placeholder: '350 g' },
  { key: 'salt', label: 'Salt', placeholder: '10 g' },
  { key: 'yeast', label: 'Yeast', placeholder: '5 g' },
  { key: 'sugar', label: 'Sugar', placeholder: '15 g' },
  { key: 'butter', label: 'Butter', placeholder: '30 g' },
]

export function CookingBakerPercentageTool() {
  const [settings, set] = useToolSettings('cooking-baker-percentage', DEFAULTS)
  const [amounts, setAmounts] = useState<Record<string, string>>({
    flour: '500',
    water: '350',
    salt: '10',
    yeast: '5',
    sugar: '',
    butter: '',
  })

  const parseAmount = useCallback((raw: string): number | null => {
    if (!raw.trim()) return null
    const n = Number(raw)
    if (!Number.isFinite(n) || n < 0) return null
    return n
  }, [])

  const flour = parseAmount(amounts.flour ?? '') ?? 0
  const flourInvalid = flour <= 0

  const ingredientRows = useMemo(() => {
    return INGREDIENT_DEFAULTS.map((item) => {
      const value = parseAmount(amounts[item.key] ?? '')
      const pct = !flourInvalid && value !== null ? (value / flour) * 100 : null
      return { ...item, value, pct }
    })
  }, [amounts, flour, flourInvalid, parseAmount])

  const currentTotal = useMemo(() => {
    return ingredientRows.reduce((sum, row) => sum + (row.value ?? 0), 0)
  }, [ingredientRows])

  const targetHydration = parseAmount(String(settings.hydration))
  const targetTotal = parseAmount(String(settings.totalWeight))

  const recalculated = useMemo(() => {
    if (flourInvalid) return null
    if (settings.method === 'target-hydration') {
      if (targetHydration === null) return null
      const waterTarget = (flour * targetHydration) / 100
      return ingredientRows.map((row) =>
        row.key === 'water' ? { ...row, value: waterTarget, pct: targetHydration } : row,
      )
    }
    if (settings.method === 'total-weight') {
      if (targetTotal === null || targetTotal <= 0) return null
      if (currentTotal <= 0) return null
      const scale = targetTotal / currentTotal
      return ingredientRows.map((row) => ({
        ...row,
        value: row.value === null ? null : row.value * scale,
        pct: row.pct,
      }))
    }
    return ingredientRows
  }, [flourInvalid, settings.method, targetHydration, targetTotal, currentTotal, ingredientRows, flour])

  const copyTable = useCallback(async () => {
    if (flourInvalid) {
      toast.error('Enter a flour amount greater than zero.')
      return
    }
    if (!recalculated) {
      toast.error('Check your target values.')
      return
    }
    const lines = recalculated
      .filter((row) => row.value !== null)
      .map((row) => `${row.label}: ${row.value?.toFixed(1)} g (${row.pct?.toFixed(1)}%)`)
    const ok = await copyWithFeedback(lines.join('\n'))
    if (!ok) toast.error('Could not copy table.')
  }, [flourInvalid, recalculated])

  const setAmount = useCallback((key: string, raw: string) => {
    setAmounts((prev) => ({ ...prev, [key]: raw }))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All percentages and scaling happen in this tab. Nothing is sent anywhere." />

      <div className="rounded-lg border border-border p-4 space-y-4">
        <div className="font-medium">Ingredient amounts</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {INGREDIENT_DEFAULTS.map((item) => (
            <div key={item.key} className="space-y-1.5">
              <Label htmlFor={`ing-${item.key}`}>{item.label}</Label>
              <div className="flex items-center gap-2">
                <Input
                  id={`ing-${item.key}`}
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder={item.placeholder}
                  value={amounts[item.key] ?? ''}
                  onChange={(e) => setAmount(item.key, e.target.value)}
                  className="min-h-11"
                />
                <span className="text-sm text-muted-foreground w-6">g</span>
              </div>
            </div>
          ))}
        </div>
        {flourInvalid && (
          <p className="text-sm text-destructive" role="alert">
            Flour must be greater than zero to calculate percentages.
          </p>
        )}
      </div>

      <div className="rounded-lg border border-border p-4 space-y-3">
        <div className="font-medium">Scaling</div>
        <div className="space-y-1.5">
          <Label htmlFor="scale-method">Method</Label>
          <Select
            value={settings.method}
            onValueChange={(v) => set({ method: v })}
          >
            <SelectTrigger id="scale-method" className="min-h-11 w-full">
              <span>{settings.method === 'target-hydration' ? 'Target hydration' : 'Target total weight'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="target-hydration">Target hydration</SelectItem>
              <SelectItem value="total-weight">Target total weight</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {settings.method === 'target-hydration' ? (
          <div className="space-y-1.5">
            <Label htmlFor="target-hydration">Hydration (%)</Label>
            <Input
              id="target-hydration"
              type="number"
              min="0"
              step="1"
              value={settings.hydration}
              onChange={(e) => set({ hydration: Number(e.target.value) })}
              className="min-h-11"
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="target-total">Total dough weight (g)</Label>
            <Input
              id="target-total"
              type="number"
              min="1"
              step="1"
              value={settings.totalWeight}
              onChange={(e) => set({ totalWeight: Number(e.target.value) })}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      {!flourInvalid && recalculated && (
        <div className="rounded-lg border border-border p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-medium">Recipe card</div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyTable}>
              Copy percentage table
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium">Ingredient</th>
                  <th className="text-right py-2 pr-4 font-medium">Amount (g)</th>
                  <th className="text-right py-2 font-medium">% of flour</th>
                </tr>
              </thead>
              <tbody>
                {recalculated
                  .filter((row) => row.value !== null)
                  .map((row) => (
                    <tr key={row.key} className="border-b last:border-0">
                      <td className="py-2 pr-4">{row.label}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{row.value?.toFixed(1)}</td>
                      <td className="py-2 text-right tabular-nums">{row.pct?.toFixed(1)}%</td>
                    </tr>
                  ))}
                <tr className="font-medium">
                  <td className="py-2 pr-4">Total</td>
                  <td className="py-2 pr-4 text-right tabular-nums">
                    {recalculated.reduce((s, r) => s + (r.value ?? 0), 0).toFixed(1)}
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {recalculated.reduce((s, r) => s + (r.pct ?? 0), 0).toFixed(1)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 pt-1">
            <Button className="min-h-11 flex-1 sm:flex-none" onClick={() => window.print()}>
              Print recipe
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
