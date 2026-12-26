'use client'

// Volume Converter — converts between liters, milliliters, gallons, quarts,
// pints, cups, fluid ounces, tablespoons, and teaspoons. All math happens in
// this browser tab; nothing is uploaded anywhere.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type UnitKey = 'ml' | 'l' | 'gal' | 'qt' | 'pt' | 'cup' | 'floz' | 'tbsp' | 'tsp'

const UNITS: { key: UnitKey; label: string; toMl: number }[] = [
  { key: 'ml', label: 'Milliliters (mL)', toMl: 1 },
  { key: 'l', label: 'Liters (L)', toMl: 1000 },
  { key: 'gal', label: 'Gallons (gal)', toMl: 3785.41 },
  { key: 'qt', label: 'Quarts (qt)', toMl: 946.353 },
  { key: 'pt', label: 'Pints (pt)', toMl: 473.176 },
  { key: 'cup', label: 'Cups', toMl: 240 },
  { key: 'floz', label: 'Fluid ounces (fl oz)', toMl: 29.5735 },
  { key: 'tbsp', label: 'Tablespoons (tbsp)', toMl: 14.7868 },
  { key: 'tsp', label: 'Teaspoons (tsp)', toMl: 4.92892 },
]

const UNIT_MAP = Object.fromEntries(UNITS.map((u) => [u.key, u])) as Record<UnitKey, (typeof UNITS)[number]>

function formatResult(ml: number): string {
  if (ml >= 1000) {
    return ml.toLocaleString('en-US', { maximumFractionDigits: 2 })
  }
  if (ml >= 1) {
    return ml.toLocaleString('en-US', { maximumFractionDigits: 3 })
  }
  return ml.toLocaleString('en-US', { maximumFractionDigits: 4 })
}

export function UnitVolumeTool() {
  const [value, setValue] = useState('')
  const [fromUnit, setFromUnit] = useState<UnitKey>('cup')
  const [settings, setSettings] = useToolSettings('unit-volume', { defaultUnit: 'cup' as UnitKey })

  const handleFromUnitChange = useCallback((next: string) => {
    setFromUnit(next as UnitKey)
  }, [])

  const numericValue = useMemo(() => {
    if (value.trim() === '') return null
    const n = Number(value)
    return Number.isFinite(n) && n >= 0 ? n : null
  }, [value])

  const results = useMemo(() => {
    if (numericValue === null) return null
    const ml = numericValue * UNIT_MAP[fromUnit].toMl
    return UNITS.map((u) => ({
      ...u,
      display: formatResult(ml / u.toMl),
    }))
  }, [numericValue, fromUnit])

  const swapUnit = useCallback(() => {
    setFromUnit(settings.defaultUnit)
    toast.success('Switched to ' + UNIT_MAP[settings.defaultUnit].label)
  }, [settings.defaultUnit])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversions happen in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="volume-input">Volume amount</Label>
        <Input
          id="volume-input"
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          placeholder="e.g. 2"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit-select">From unit</Label>
        <Select value={fromUnit} onValueChange={handleFromUnitChange}>
          <SelectTrigger id="unit-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            {UNITS.map((u) => (
              <SelectItem key={u.key} value={u.key}>
                {u.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={swapUnit}
          aria-label="Switch to default unit"
        >
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Use {UNIT_MAP[settings.defaultUnit].label.split(' ')[0]}
        </Button>
        {value.trim() !== '' && numericValue === null && (
          <p className="text-sm text-destructive" role="alert">
            Enter a valid number.
          </p>
        )}
        {value.trim() === '' && (
          <p className="text-sm text-muted-foreground" role="status">
            Type a value above to see conversions.
          </p>
        )}
      </div>

      {results && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Results</h2>
          <div className="grid gap-2">
            {results.map((r) => (
              <div
                key={r.key}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-background p-3"
              >
                <span className="text-sm text-muted-foreground">{r.label}</span>
                <div className="flex items-center gap-2">
                  <code className="text-sm font-medium tabular-nums">{r.display}</code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11"
                    aria-label={`Copy ${r.label} result`}
                    onClick={() => copyWithFeedback(r.display)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
