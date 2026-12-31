'use client'

// Weight Converter — converts between kg, lb, oz, stone, g, mg, t, and more
// instantly as you type. All math happens in the browser; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, PasteButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Copy } from 'lucide-react'

const UNITS = [
  { id: 'kg', label: 'Kilograms (kg)', toBase: 1 },
  { id: 'g', label: 'Grams (g)', toBase: 0.001 },
  { id: 'mg', label: 'Milligrams (mg)', toBase: 0.000001 },
  { id: 't', label: 'Metric tons (t)', toBase: 1000 },
  { id: 'lb', label: 'Pounds (lb)', toBase: 0.45359237 },
  { id: 'oz', label: 'Ounces (oz)', toBase: 0.028349523125 },
  { id: 'st', label: 'Stones (st)', toBase: 6.35029318 },
  { id: 'qtr', label: 'Quarters (qtr)', toBase: 12.70058636 },
  { id: 'cwt', label: 'Hundredweights (cwt)', toBase: 50.80234544 },
  { id: 'ton', label: 'Imperial tons (ton)', toBase: 1016.0469088 },
]

const DEFAULTS = { unit: 'kg' }

export function UnitWeightTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('unit-weight', DEFAULTS)

  const parsed = useMemo(() => {
    const n = Number(value)
    return value.trim() !== '' && Number.isFinite(n) ? n : null
  }, [value])

  const results = useMemo(() => {
    if (parsed === null) return []
    const base = parsed * (UNITS.find(u => u.id === settings.unit)?.toBase ?? 1)
    return UNITS.map(u => ({ unit: u, value: base / u.toBase }))
  }, [parsed, settings.unit])

  const handlePaste = useCallback((text: string) => {
    const cleaned = text.replace(/[^0-9.\-]/g, '')
    if (!cleaned) {
      toast.error('No number found in pasted text.')
      return
    }
    setValue(cleaned)
    toast.success('Pasted value ready.')
  }, [])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Conversions are calculated right here in this tab. Nothing you type ever leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="weight-input">Value</Label>
        <Input
          id="weight-input"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 70"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit-select">From unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit-select" className="min-h-11 w-full">
            <span>{UNITS.find(u => u.id === settings.unit)?.label}</span>
          </SelectTrigger>
          <SelectContent>
            {UNITS.map(u => (
              <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-wrap gap-2">
        <PasteButton target="weight input" onPaste={handlePaste} />
        <TwoStepClear
          question="Clear the current value?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      {value.trim() === '' ? (
        <p className="text-sm text-muted-foreground">Type a number above to see live conversions.</p>
      ) : parsed === null ? (
        <p className="text-sm text-destructive">Enter a valid number to convert.</p>
      ) : (
        <div className="rounded-lg border bg-card p-3 space-y-1">
          {results.map(({ unit, value: v }) => {
            const display = v >= 1000 || v <= 0.001 ? v.toExponential(4) : v.toLocaleString(undefined, { maximumFractionDigits: 4 })
            return (
              <div key={unit.id} className="flex items-center gap-2 py-1">
                <span className="flex-1 text-sm">{unit.label}</span>
                <code className="rounded bg-muted px-2 py-1 text-sm">{display}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 h-9"
                  onClick={() => copyWithFeedback(display)}
                  aria-label={`Copy ${display} ${unit.label}`}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
