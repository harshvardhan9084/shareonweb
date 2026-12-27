'use client'

// Volume Converter — convert between liters, gallons, cups, milliliters and
// cooking volumes entirely in this tab. Uses a fixed internal reference unit
// (milliliters) so every conversion is just two steps of plain multiplication.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { sourceUnit: 'liter' }

const UNITS = [
  { id: 'milliliter', label: 'Milliliters (mL)', perMl: 1 },
  { id: 'liter', label: 'Liters (L)', perMl: 1000 },
  { id: 'gallon', label: 'US Gallons (gal)', perMl: 3785.41 },
  { id: 'quart', label: 'US Quarts (qt)', perMl: 946.353 },
  { id: 'pint', label: 'US Pints (pt)', perMl: 473.176 },
  { id: 'cup', label: 'US Cups', perMl: 236.588 },
  { id: 'tablespoon', label: 'Tablespoons (tbsp)', perMl: 14.7868 },
  { id: 'teaspoon', label: 'Teaspoons (tsp)', perMl: 4.92892 },
]

function formatValue(value: number): string {
  if (!Number.isFinite(value)) return '0'
  if (value === 0) return '0'
  if (Math.abs(value) >= 1000 || Math.abs(value) < 0.01) {
    return value.toPrecision(6).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
  }
  return value.toFixed(4).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
}

export function UnitVolumeTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('unit-volume', DEFAULTS)

  const inputNumber = useMemo(() => {
    const trimmed = value.trim().replace(/,/g, '.')
    if (!trimmed) return null
    const n = Number(trimmed)
    if (Number.isNaN(n) || n < 0) return null
    return n
  }, [value])

  const source = useMemo(() => UNITS.find(u => u.id === settings.sourceUnit) ?? UNITS[1], [settings.sourceUnit])

  const results = useMemo(() => {
    if (inputNumber === null) return []
    const totalMl = inputNumber * source.perMl
    return UNITS.map(unit => ({
      ...unit,
      value: formatValue(totalMl / unit.perMl),
    }))
  }, [inputNumber, source])

  const handleClear = () => {
    setValue('')
    toast.success('Cleared')
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All conversions happen in this tab with plain arithmetic. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="volume-input">Volume</Label>
          <Input
            id="volume-input"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={value}
            onChange={e => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="source-unit">From unit</Label>
          <Select
            value={settings.sourceUnit}
            onValueChange={v => set({ sourceUnit: v })}
          >
            <SelectTrigger id="source-unit" className="min-h-11 w-full">
              <span>{source.label}</span>
            </SelectTrigger>
            <SelectContent>
              {UNITS.map(unit => (
                <SelectItem key={unit.id} value={unit.id}>{unit.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <TwoStepClear
          question="Clear the current volume?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      {inputNumber === null && value.trim() !== '' && (
        <p className="text-sm text-destructive" role="alert">Enter a valid number greater than or equal to zero.</p>
      )}

      {inputNumber !== null && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Converted values</h3>
          <ul className="space-y-2">
            {results.map(row => (
              <li key={row.id}>
                <div className={cn(
                  'flex items-center gap-3 rounded-md border bg-background p-3',
                  row.id === source.id && 'border-primary/40 bg-primary/5'
                )}>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{row.label}</p>
                  </div>
                  <code className="text-sm font-mono tabular-nums whitespace-nowrap">{row.value}</code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 px-3"
                    onClick={() => copyWithFeedback(row.value)}
                    aria-label={`Copy ${row.value} ${row.label}`}
                  >
                    Copy
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {inputNumber === null && value.trim() === '' && (
        <p className="text-sm text-muted-foreground">Type a volume above to see conversions for every unit.</p>
      )}
    </div>
  )
}
