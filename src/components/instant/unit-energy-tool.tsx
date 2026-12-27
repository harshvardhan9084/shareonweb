'use client'

// Energy Converter — convert between joules, calories, kWh and BTU.
// All math happens in this tab with plain JavaScript; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { from: 'joules', to: 'calories' }

const TO_JOULE: Record<string, number> = {
  joules: 1,
  calories: 4.184,
  foodCalories: 4184,
  kwh: 3600000,
  btu: 1055.05585,
}

const UNIT_LABELS: Record<string, string> = {
  joules: 'Joules (J)',
  calories: 'Calories (thermochemical)',
  foodCalories: 'Calories (food / kcal)',
  kwh: 'Kilowatt-hours (kWh)',
  btu: 'BTU',
}

export function UnitEnergyTool() {
  const [value, setValue] = useState('')
  const [settings, set] = useToolSettings('unit-energy', DEFAULTS)

  const result = useMemo(() => {
    const num = Number(value)
    if (!value.trim() || !Number.isFinite(num)) return ''
    const joules = num * TO_JOULE[settings.from]
    const out = joules / TO_JOULE[settings.to]
    return out.toPrecision(8).replace(/\.?0+$/, '')
  }, [value, settings.from, settings.to])

  const handleClear = useCallback(() => {
    setValue('')
  }, [])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid number first.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="energy-value">Value</Label>
        <Input
          id="energy-value"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 1000"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="from-unit">From</Label>
          <Select value={settings.from} onValueChange={(v) => set({ from: v })}>
            <SelectTrigger id="from-unit" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(UNIT_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="to-unit">To</Label>
          <Select value={settings.to} onValueChange={(v) => set({ to: v })}>
            <SelectTrigger id="to-unit" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(UNIT_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">
            {result} {settings.to}
          </code>
          <Button variant="outline" className="min-h-11" onClick={handleCopy}>
            Copy
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <TwoStepClear
          question="Clear the input?"
          onErase={handleClear}
          className="min-h-11"
        />
      </div>
    </div>
  )
}