'use client'

// Power Converter — convert watts, kilowatts, horsepower and BTU/h live in
// the browser. All arithmetic happens locally with plain JavaScript; no data
// ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fromUnit: 'W' }

const UNITS = [
  { value: 'W', label: 'Watts (W)' },
  { value: 'kW', label: 'Kilowatts (kW)' },
  { value: 'hp', label: 'Horsepower (hp)' },
  { value: 'BTU/h', label: 'BTU per hour (BTU/h)' },
]

const TO_WATTS: Record<string, number> = {
  W: 1,
  kW: 1000,
  hp: 745.699872,
  'BTU/h': 0.29307107,
}

function formatValue(n: number): string {
  if (!Number.isFinite(n)) return '—'
  if (Math.abs(n) >= 1e6 || (Math.abs(n) < 1e-4 && n !== 0)) {
    return n.toExponential(4)
  }
  return n.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

export function UnitPowerTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('unit-power', DEFAULTS)

  const parsed = parseFloat(value)
  const valid = value.trim() !== '' && Number.isFinite(parsed)
  const watts = valid ? parsed * TO_WATTS[settings.fromUnit] : null

  const results = watts === null ? [] : UNITS.map((u) => ({
    ...u,
    display: formatValue(watts / TO_WATTS[u.value]),
  }))

  const handleCopy = useCallback(async (text: string) => {
    await copyWithFeedback(text)
  }, [])

  const handleClear = useCallback(() => {
    setValue('')
    set({ fromUnit: 'W' })
  }, [set])

  const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw === '' || /^\d*\.?\d*$/.test(raw)) {
      setValue(raw)
    } else {
      toast.error('Numbers only, please.')
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen on this device. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="power-value">Value</Label>
        <Input
          id="power-value"
          inputMode="decimal"
          placeholder="e.g. 250"
          value={value}
          onChange={handleInput}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="power-unit">From</Label>
        <Select value={settings.fromUnit} onValueChange={(v) => set({ fromUnit: v })}>
          <SelectTrigger id="power-unit" className="min-h-11 w-full">
            <span>{UNITS.find((u) => u.value === settings.fromUnit)?.label}</span>
          </SelectTrigger>
          <SelectContent>
            {UNITS.map((u) => (
              <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!valid && value.trim() !== '' && (
        <p className="text-sm text-muted-foreground">Enter a valid number.</p>
      )}

      {valid && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Converted values</p>
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.value} className="flex items-center gap-2">
                <div className="flex-1 rounded-md border bg-background p-3">
                  <p className="text-xs text-muted-foreground">{r.label}</p>
                  <p className="text-lg font-semibold">{r.display}</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => handleCopy(`${r.display} ${r.value}`)}
                >
                  Copy
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <TwoStepClear
        question="Clear all values?"
        onErase={handleClear}
        confirmLabel="Clear"
        keepLabel="Keep"
      />
    </div>
  )
}