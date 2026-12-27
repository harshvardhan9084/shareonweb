'use client'

// Points Dwell Meter — converts dwell % to distributor cam angle and back
// for 4, 6, or 8-cylinder breaker-point ignitions. All math is local.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { cylinders: '4', mode: 'percent', value: '57' }

const MULTIPLIERS: Record<string, number> = {
  '4': 3.6,
  '6': 2.4,
  '8': 1.8,
}

// Desired dwell ranges (in %) per cylinder count, per typical manuals.
const DESIRED_RANGES: Record<string, [number, number]> = {
  '4': [50, 62],
  '6': [38, 47],
  '8': [28, 36],
}

export function PointsDwellMeterTool() {
  const [settings, set] = useToolSettings('points-dwell-meter', DEFAULTS)
  const [mode, setMode] = useState<'percent' | 'degrees'>('percent')
  const [value, setValue] = useState('57')

  const cylinders = settings.cylinders
  const multiplier = MULTIPLIERS[cylinders] ?? 3.6
  const [minPct, maxPct] = DESIRED_RANGES[cylinders] ?? [50, 62]

  const parsed = parseFloat(value)
  const isValid = !isNaN(parsed) && isFinite(parsed)

  const converted = useMemo(() => {
    if (!isValid) return null
    if (mode === 'percent') {
      return { value: parsed * multiplier, unit: '°' }
    }
    return { value: parsed / multiplier, unit: '%' }
  }, [isValid, mode, parsed, multiplier])

  const inRange = useMemo(() => {
    if (!isValid) return false
    if (mode === 'percent') {
      return parsed >= minPct && parsed <= maxPct
    }
    const pct = parsed / multiplier
    return pct >= minPct && pct <= maxPct
  }, [isValid, mode, parsed, multiplier, minPct, maxPct])

  const brokenFlag = isValid && (parsed === 0 || parsed === 100)

  const copySpecSheet = useCallback(() => {
    if (!converted) {
      toast.error('Enter a valid number first.')
      return
    }
    const lines = [
      'Points Dwell Spec Sheet',
      `Cylinders: ${cylinders}`,
      `Input: ${parsed} ${mode === 'percent' ? '%' : '°'}`,
      `Converted: ${converted.value.toFixed(1)} ${converted.unit}`,
      `Desired dwell range: ${minPct}% – ${maxPct}%`,
      `In range: ${inRange ? 'Yes' : 'No'}`,
      brokenFlag ? 'Warning: possible broken points set (0% or 100%).' : '',
    ]
    copyWithFeedback(lines.filter(Boolean).join('\n'))
  }, [converted, cylinders, parsed, mode, minPct, maxPct, inRange, brokenFlag])

  const scaleMarks = useMemo(() => {
    const marks: { pct: number; label: string }[] = []
    for (let pct = 0; pct <= 100; pct += 10) {
      marks.push({ pct, label: `${pct}` })
    }
    return marks
  }, [])

  const currentPct = mode === 'percent' ? parsed : isValid ? parsed / multiplier : 0

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cylinders">Cylinders</Label>
          <Select value={cylinders} onValueChange={(v) => set({ cylinders: v })}>
            <SelectTrigger id="cylinders" className="min-h-11 w-full">
              <SelectValue placeholder="Select cylinders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="4">4 cylinders</SelectItem>
              <SelectItem value="6">6 cylinders</SelectItem>
              <SelectItem value="8">8 cylinders</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="mode">Input type</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as 'percent' | 'degrees')}>
            <SelectTrigger id="mode" className="min-h-11 w-full">
              <SelectValue placeholder="Select mode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">Dwell %</SelectItem>
              <SelectItem value="degrees">Cam angle (°)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dwell-value">{mode === 'percent' ? 'Dwell percentage' : 'Distributor cam angle (degrees)'}</Label>
        <Input
          id="dwell-value"
          type="number"
          inputMode="decimal"
          min="0"
          max="100"
          step="0.1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11 w-full"
          placeholder={mode === 'percent' ? 'e.g. 57' : 'e.g. 205'}
        />
      </div>

      {isValid && converted && (
        <div className="rounded-md border border-border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">
              {mode === 'percent' ? 'Cam angle' : 'Dwell percentage'}
            </span>
            <span className="text-2xl font-semibold">
              {converted.value.toFixed(1)} {converted.unit}
            </span>
          </div>
          <div className={`mt-2 text-sm font-medium ${inRange ? 'text-green-600' : 'text-amber-600'}`}>
            {inRange ? 'Within desired range.' : 'Outside desired range.'}
          </div>
          {brokenFlag && (
            <div className="mt-2 text-sm font-semibold text-red-600">
              ⚠ Likely broken points set — 0% or 100% dwell.
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Hex angle scale</span>
          <span className="text-xs text-muted-foreground">
            Desired: {minPct}% – {maxPct}%
          </span>
        </div>
        <div className="relative h-16 rounded-md border border-border bg-background">
          <div
            className="absolute inset-y-0 rounded-md bg-green-100/70 dark:bg-green-900/30"
            style={{ left: `${minPct}%`, width: `${maxPct - minPct}%` }}
            aria-hidden
          />
          {scaleMarks.map((mark) => (
            <div
              key={mark.pct}
              className="absolute top-0 h-full w-px bg-border"
              style={{ left: `${mark.pct}%` }}
              aria-hidden
            />
          ))}
          {isValid && currentPct >= 0 && currentPct <= 100 && (
            <div
              className="absolute top-0 h-full w-0.5 bg-primary"
              style={{ left: `${currentPct}%` }}
              role="img"
              aria-label={`Current value at ${currentPct.toFixed(1)}%`}
            />
          )}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      <Button onClick={copySpecSheet} className="min-h-11 w-full sm:w-auto">
        Copy spec sheet
      </Button>
    </div>
  )
}
