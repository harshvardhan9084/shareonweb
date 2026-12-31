'use client'

// Temperature Converter — converts between Celsius, Fahrenheit, Kelvin and Rankine
// entirely on-device using plain arithmetic. No network, no servers.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { from: 'celsius', to: 'fahrenheit' }

const SCALES = {
  celsius: { label: 'Celsius (°C)', toKelvin: (v: number) => v + 273.15, fromKelvin: (k: number) => k - 273.15 },
  fahrenheit: { label: 'Fahrenheit (°F)', toKelvin: (v: number) => (v - 32) * 5 / 9 + 273.15, fromKelvin: (k: number) => (k - 273.15) * 9 / 5 + 32 },
  kelvin: { label: 'Kelvin (K)', toKelvin: (v: number) => v, fromKelvin: (k: number) => k },
  rankine: { label: 'Rankine (°R)', toKelvin: (v: number) => v * 5 / 9, fromKelvin: (k: number) => k * 9 / 5 },
} as const

export function UnitTemperatureTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('unit-temperature', DEFAULTS)

  const fromScale = SCALES[settings.from as keyof typeof SCALES]
  const toScale = SCALES[settings.to as keyof typeof SCALES]

  const result = useMemo(() => {
    const trimmed = value.trim()
    if (trimmed === '') return ''
    const v = Number(trimmed)
    if (Number.isNaN(v)) return ''
    const kelvin = fromScale.toKelvin(v)
    const out = toScale.fromKelvin(kelvin)
    if (!Number.isFinite(out)) return ''
    return out.toLocaleString(undefined, { maximumFractionDigits: 4 })
  }, [value, fromScale, toScale])

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Input cleared.')
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid number first.')
      return
    }
    void copyWithFeedback(result)
  }, [result])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleCopy()
  }, [handleCopy])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab using plain math. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="temp-value">Temperature value</Label>
        <Input
          id="temp-value"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 100"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="from-scale">From</Label>
          <Select value={settings.from} onValueChange={(v) => set({ from: v })}>
            <SelectTrigger id="from-scale" className="min-h-11 w-full">
              <SelectValue placeholder="Select scale" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SCALES).map(([key, scale]) => (
                <SelectItem key={key} value={key}>{scale.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="to-scale">To</Label>
          <Select value={settings.to} onValueChange={(v) => set({ to: v })}>
            <SelectTrigger id="to-scale" className="min-h-11 w-full">
              <SelectValue placeholder="Select scale" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SCALES).map(([key, scale]) => (
                <SelectItem key={key} value={key}>{scale.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleCopy} className="min-h-11">Copy result</Button>
        <TwoStepClear question="Clear the current temperature input?" onErase={handleClear} confirmLabel="Clear" keepLabel="Cancel" />
      </div>

      {result !== '' && (
        <div className="rounded-md border border-border bg-background p-4">
          <p className="text-sm text-muted-foreground">
            {value} {fromScale.label} =
          </p>
          <p className="mt-1 text-2xl font-semibold">{result} {toScale.label}</p>
        </div>
      )}
    </div>
  )
}