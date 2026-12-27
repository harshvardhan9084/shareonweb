'use client'

// Length Converter — convert between metric and imperial length units with
// adjustable precision. All math happens locally in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  from: 'meter',
  to: 'foot',
  precision: 4,
}

const UNITS: Record<string, { label: string; factor: number }> = {
  millimeter: { label: 'Millimeters (mm)', factor: 0.001 },
  centimeter: { label: 'Centimeters (cm)', factor: 0.01 },
  meter: { label: 'Meters (m)', factor: 1 },
  kilometer: { label: 'Kilometers (km)', factor: 1000 },
  inch: { label: 'Inches (in)', factor: 0.0254 },
  foot: { label: 'Feet (ft)', factor: 0.3048 },
  yard: { label: 'Yards (yd)', factor: 0.9144 },
  mile: { label: 'Miles (mi)', factor: 1609.344 },
  nauticalMile: { label: 'Nautical miles (nmi)', factor: 1852 },
}

export function UnitLengthTool() {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [settings, set] = useToolSettings('unit-length', DEFAULTS)

  const convert = useCallback(() => {
    const cleaned = value.trim().replace(/,/g, '')
    const num = parseFloat(cleaned)
    if (!cleaned || isNaN(num) || !isFinite(num)) {
      toast.error('Enter a valid number first.')
      setResult(null)
      return
    }
    const meters = num * UNITS[settings.from].factor
    const out = meters / UNITS[settings.to].factor
    const factor = Math.pow(10, settings.precision)
    setResult((Math.round(out * factor) / factor).toFixed(settings.precision))
  }, [value, settings.from, settings.to, settings.precision])

  const formatResult = useCallback(() => {
    if (result === null) return ''
    return `${value.trim()} ${UNITS[settings.from].label.split(' (')[0].toLowerCase()} = ${result} ${UNITS[settings.to].label.split(' (')[0].toLowerCase()}`
  }, [result, value, settings.from, settings.to])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab with plain math. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="length-value">Value</Label>
        <Input
          id="length-value"
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          placeholder="e.g. 12.5"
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
              {UNITS[settings.from].label}
            </SelectTrigger>
            <SelectContent>
              {Object.entries(UNITS).map(([key, unit]) => (
                <SelectItem key={key} value={key}>{unit.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="to-unit">To</Label>
          <Select value={settings.to} onValueChange={(v) => set({ to: v })}>
            <SelectTrigger id="to-unit" className="min-h-11 w-full">
              {UNITS[settings.to].label}
            </SelectTrigger>
            <SelectContent>
              {Object.entries(UNITS).map(([key, unit]) => (
                <SelectItem key={key} value={key}>{unit.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="precision">Precision: {settings.precision} decimals</Label>
        </div>
        <Slider
          id="precision"
          min={0}
          max={8}
          step={1}
          value={[settings.precision]}
          onValueChange={(v) => set({ precision: v[0] })}
          className="py-2"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={convert} className="min-h-11 flex-1">Convert</Button>
        <TwoStepClear
          question="Clear value?"
          onErase={() => {
            setValue('')
            setResult(null)
          }}
          className="min-h-11"
        />
      </div>

      {result !== null && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1 rounded-md border bg-background p-3">
            <p className="text-sm text-muted-foreground">{formatResult()}</p>
            <p className="mt-1 text-lg font-semibold">{result} {UNITS[settings.to].label.split(' (')[0].toLowerCase()}</p>
          </div>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => copyWithFeedback(formatResult())}
          >
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
