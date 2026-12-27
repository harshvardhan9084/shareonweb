'use client'

// Crank Angle Timing Calc — converts crankshaft timing degrees to linear
// distributor movement using the distributor shaft diameter. The math is a
// simple arc-length formula: (π × diameter / 360) × degrees. Everything runs
// in this tab, so no data ever leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  diameter: '0.500',
  degrees: '10',
  unit: 'in',
}

export function CrankAngleTimingCalcTool() {
  const [settings, set] = useToolSettings('crank-angle-timing-calc', DEFAULTS)

  const diameter = parseFloat(settings.diameter)
  const degrees = parseFloat(settings.degrees)
  const unit = settings.unit

  const result = useMemo(() => {
    if (!isFinite(diameter) || diameter <= 0 || !isFinite(degrees)) return null
    const circumference = Math.PI * diameter
    const perDegree = circumference / 360
    const inches = perDegree * degrees
    const mm = inches * 25.4
    return { inches, mm, perDegree }
  }, [diameter, degrees])

  const run = useCallback(() => {
    if (!isFinite(diameter) || diameter <= 0) {
      toast.error('Enter a valid distributor shaft diameter.')
      return
    }
    if (!isFinite(degrees)) {
      toast.error('Enter a valid timing value in degrees.')
      return
    }
    if (!result) {
      toast.error('Check your inputs and try again.')
      return
    }
    const unitLabel = unit === 'in' ? 'inches' : 'mm'
    const displayValue = unit === 'in' ? result.inches.toFixed(4) : result.mm.toFixed(2)
    copyWithFeedback(`${displayValue} ${unitLabel} per ${degrees}° crank`)
  }, [diameter, degrees, result, unit])

  const angleRad = (degrees * Math.PI) / 180
  const markX = 50 + Math.sin(angleRad) * 30
  const markY = 50 - Math.cos(angleRad) * 30

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen locally in your browser. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="dist-diameter">Distributor shaft diameter</Label>
        <div className="flex gap-2">
          <Input
            id="dist-diameter"
            type="number"
            min="0.001"
            step="0.001"
            inputMode="decimal"
            value={settings.diameter}
            onChange={(e) => set({ diameter: e.target.value })}
            className="min-h-11"
          />
          <Select value={unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger className="min-h-11 w-24" aria-label="Diameter unit">
              {unit}
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dist-degrees">Timing (crankshaft degrees)</Label>
        <Input
          id="dist-degrees"
          type="number"
          min="0"
          step="0.5"
          inputMode="decimal"
          value={settings.degrees}
          onChange={(e) => set({ degrees: e.target.value })}
          className="min-h-11"
        />
      </div>

      <TwoStepClear
        onErase={() => set({ diameter: '', degrees: '' })}
        question="Clear all inputs?"
      />

      <div className="rounded-xl border bg-background p-4">
        <div className="relative mx-auto aspect-square w-40 max-w-full">
          <svg viewBox="0 0 100 100" className="h-full w-full">
            <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="1" className="text-border" />
            <line x1="50" y1="50" x2="50" y2="12" stroke="currentColor" strokeWidth="0.5" className="text-muted-foreground" />
            <line x1="50" y1="50" x2={markX} y2={markY} stroke="currentColor" strokeWidth="2" className="text-primary" />
            <circle cx={markX} cy={markY} r="3" fill="currentColor" className="text-primary" />
            <circle cx="50" cy="50" r="2" fill="currentColor" className="text-muted-foreground" />
          </svg>
          <div className="absolute inset-x-0 -bottom-1 text-center text-xs text-muted-foreground">
            Timing mark at {isFinite(degrees) ? degrees.toFixed(1) : '0'}°
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className={cn('rounded-md border p-3', !result && 'opacity-50')}>
          <div className="text-sm text-muted-foreground">Linear movement (in)</div>
          <div className="mt-1 text-lg font-semibold">{result ? result.inches.toFixed(4) : '—'}</div>
        </div>
        <div className={cn('rounded-md border p-3', !result && 'opacity-50')}>
          <div className="text-sm text-muted-foreground">Linear movement (mm)</div>
          <div className="mt-1 text-lg font-semibold">{result ? result.mm.toFixed(2) : '—'}</div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">
          Copy result
        </Button>
        <Button
          variant="outline"
          className="min-h-11 flex-1"
          onClick={() => copyWithFeedback(`${result ? result.inches.toFixed(4) : '0'} in per ${degrees}° crank (${result ? result.mm.toFixed(2) : '0'} mm)`)}
        >
          Copy full line
        </Button>
      </div>
    </div>
  )
}