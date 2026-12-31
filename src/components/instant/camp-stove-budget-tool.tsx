'use client'

// Camp Stove Budget — compares estimated fuel weight, cost per trip, and
// boil time across up to four stove types. Runs fully client-side with
// plain browser math; the export is built with Blob and anchor download.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  stoveType: 'canister',
  mealsPerDay: 3,
  cookMinutesPerMeal: 10,
  tripDays: 3,
  includeStoveCost: false,
}

const STOVE_DATA: Record<string, { label: string; fuelGramsPerMin: number; costPer100g: number; stovePrice: number; baseBoilMin: number; fuelLabel: string }> = {
  canister: { label: 'Canister', fuelGramsPerMin: 1.2, costPer100g: 1.5, stovePrice: 45, baseBoilMin: 3.5, fuelLabel: 'grams' },
  liquid: { label: 'Liquid Fuel', fuelGramsPerMin: 1.0, costPer100g: 0.9, stovePrice: 120, baseBoilMin: 4.0, fuelLabel: 'grams' },
  alcohol: { label: 'Alcohol', fuelGramsPerMin: 1.8, costPer100g: 0.6, stovePrice: 25, baseBoilMin: 8.0, fuelLabel: 'grams' },
  wood: { label: 'Wood', fuelGramsPerMin: 2.5, costPer100g: 0, stovePrice: 15, baseBoilMin: 6.0, fuelLabel: 'grams' },
}

function formatCurrency(n: number) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function formatGrams(n: number) {
  return `${Math.round(n)} g`
}

export function CampStoveBudgetTool() {
  const [settings, set] = useToolSettings('camp-stove-budget', DEFAULTS)
  const [mealsInput, setMealsInput] = useState(String(DEFAULTS.mealsPerDay))
  const [cookInput, setCookInput] = useState(String(DEFAULTS.cookMinutesPerMeal))
  const [tripInput, setTripInput] = useState(String(DEFAULTS.tripDays))
  const [showAll, setShowAll] = useState(false)

  const meals = parseInt(mealsInput, 10)
  const cookMin = parseInt(cookInput, 10)
  const tripDays = parseInt(tripInput, 10)

  const valid = meals > 0 && cookMin > 0 && tripDays > 0

  const rows = useMemo(() => {
    if (!valid) return []
    const types = showAll ? Object.keys(STOVE_DATA) : [settings.stoveType]
    return types.map((key) => {
      const d = STOVE_DATA[key]
      const totalCookMin = meals * cookMin * tripDays
      const weatherFactor = key === 'wood' ? 1.3 : 1.0
      const adjCookMin = totalCookMin * weatherFactor
      const fuelGrams = adjCookMin * d.fuelGramsPerMin
      const fuelCost = (fuelGrams / 100) * d.costPer100g
      const boilMin = d.baseBoilMin * weatherFactor
      const tco = fuelCost + d.stovePrice
      return { key, ...d, fuelGrams, fuelCost, boilMin, tco }
    })
  }, [valid, meals, cookMin, tripDays, settings.stoveType, showAll])

  const handleExportCSV = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Enter valid numbers first.')
      return
    }
    const header = 'Stove Type,Fuel Weight (g),Fuel Cost ($),Boil Time (min),Total Cost of Ownership ($)'
    const lines = rows.map(
      (r) => `${r.label},${Math.round(r.fuelGrams)},${r.fuelCost.toFixed(2)},${r.boilMin.toFixed(1)},${r.tco.toFixed(2)}`
    )
    const csv = [header, ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = safeFilename('camp-stove-budget.csv', 'camp-stove-budget.csv')
    a.click()
    URL.revokeObjectURL(url)
    toast.success('CSV downloaded.')
  }, [rows])

  const handleExportPDF = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Enter valid numbers first.')
      return
    }
    const html = `<html><body><h1>Camp Stove Budget</h1><table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>Type</th><th>Fuel Weight</th><th>Fuel Cost</th><th>Boil Time</th><th>TCO</th></tr>${rows
      .map(
        (r) =>
          `<tr><td>${r.label}</td><td>${Math.round(r.fuelGrams)} g</td><td>${formatCurrency(r.fuelCost)}</td><td>${r.boilMin.toFixed(1)} min</td><td>${formatCurrency(r.tco)}</td></tr>`
      )
      .join('')}</table></body></html>`
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = safeFilename('camp-stove-budget.html', 'camp-stove-budget.html')
    a.click()
    URL.revokeObjectURL(url)
    toast.success('PDF (HTML) downloaded.')
  }, [rows])

  const exportBlobs = [
    { name: 'camp-stove-budget.csv', blob: new Blob([rows.map((r) => `${r.label},${Math.round(r.fuelGrams)},${r.fuelCost.toFixed(2)},${r.boilMin.toFixed(1)},${r.tco.toFixed(2)}`).join('\n')], { type: 'text/csv' }) },
    { name: 'camp-stove-budget.html', blob: new Blob([`<html><body><table>${rows.map((r) => `<tr><td>${r.label}</td><td>${Math.round(r.fuelGrams)}</td><td>${r.fuelCost.toFixed(2)}</td><td>${r.boilMin.toFixed(1)}</td><td>${r.tco.toFixed(2)}</td></tr>`).join('')}</table></body></html>`], { type: 'text/html' }) },
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab with your browser's own math. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="stove-select">Stove type</Label>
          <Select
            value={settings.stoveType}
            onValueChange={(v) => set({ stoveType: v })}
          >
            <SelectTrigger id="stove-select" className="min-h-11">
              <span>{STOVE_DATA[settings.stoveType].label}</span>
            </SelectTrigger>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="meals">Meals per day</Label>
          <Input
            id="meals"
            type="number"
            min="1"
            value={mealsInput}
            onChange={(e) => setMealsInput(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cook">Cook time per meal (min)</Label>
          <Input
            id="cook"
            type="number"
            min="1"
            value={cookInput}
            onChange={(e) => setCookInput(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="trip">Trip length (days)</Label>
          <Input
            id="trip"
            type="number"
            min="1"
            value={tripInput}
            onChange={(e) => setTripInput(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="show-all"
            checked={showAll}
            onCheckedChange={setShowAll}
          />
          <Label htmlFor="show-all" className="text-sm">Compare all four stove types</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="include-tco"
            checked={settings.includeStoveCost}
            onCheckedChange={(v) => set({ includeStoveCost: v })}
          />
          <Label htmlFor="include-tco" className="text-sm">Include stove price in total cost</Label>
        </div>
      </div>

      {!valid && (
        <p className="text-sm text-muted-foreground">Enter positive numbers for meals, cook time, and trip length to see the comparison.</p>
      )}

      {valid && rows.length > 0 && (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4">Stove</th>
                  <th className="text-right py-2 pr-4">Fuel weight</th>
                  <th className="text-right py-2 pr-4">Fuel cost</th>
                  <th className="text-right py-2 pr-4">Boil time</th>
                  {settings.includeStoveCost && <th className="text-right py-2">Total cost</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-b">
                    <td className="py-2 pr-4 font-medium">{r.label}</td>
                    <td className="py-2 pr-4 text-right">{formatGrams(r.fuelGrams)}</td>
                    <td className="py-2 pr-4 text-right">{formatCurrency(r.fuelCost)}</td>
                    <td className="py-2 pr-4 text-right">{r.boilMin.toFixed(1)} min</td>
                    {settings.includeStoveCost && (
                      <td className="py-2 text-right">{formatCurrency(r.tco)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {settings.stoveType === 'wood' && (
            <Badge variant="outline">Wood fuel costs $0; cook time adjusted +30% for weather.</Badge>
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleExportCSV} className="min-h-11" variant="outline">Export CSV</Button>
            <Button onClick={handleExportPDF} className="min-h-11" variant="outline">Export PDF</Button>
            <DownloadAllButton files={exportBlobs} archiveName="camp-stove-budget.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
