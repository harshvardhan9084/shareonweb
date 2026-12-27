'use client'

// Fuel Economy Converter — converts between km/L, MPG, and L/100km.
// All conversions happen locally with plain math; no data leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { precision: 2 }

const KM_PER_MILE = 1.609344
const LITERS_PER_GALLON = 3.785411784

function kmlToMpg(kml: number): number {
  return kml * (LITERS_PER_GALLON / KM_PER_MILE)
}

function kmlToL100(kml: number): number {
  return kml > 0 ? 100 / kml : 0
}

function mpgToKml(mpg: number): number {
  return mpg * (KM_PER_MILE / LITERS_PER_GALLON)
}

function mpgToL100(mpg: number): number {
  const kml = mpgToKml(mpg)
  return kml > 0 ? 100 / kml : 0
}

function l100ToKml(l100: number): number {
  return l100 > 0 ? 100 / l100 : 0
}

function l100ToMpg(l100: number): number {
  const kml = l100ToKml(l100)
  return kmlToMpg(kml)
}

function parseInput(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  if (!Number.isFinite(n) || n <= 0) return null
  return n
}

function format(value: number, precision: number): string {
  if (!Number.isFinite(value) || value <= 0) return ''
  return value.toFixed(precision)
}

export function UnitFuelTool() {
  const [kml, setKml] = useState('')
  const [mpg, setMpg] = useState('')
  const [l100, setL100] = useState('')
  const [settings, set] = useToolSettings('unit-fuel', DEFAULTS)

  const handleKmlChange = useCallback((value: string) => {
    setKml(value)
    const n = parseInput(value)
    if (n === null) {
      setMpg('')
      setL100('')
      return
    }
    const m = kmlToMpg(n)
    const l = kmlToL100(n)
    setMpg(format(m, settings.precision))
    setL100(format(l, settings.precision))
  }, [settings.precision])

  const handleMpgChange = useCallback((value: string) => {
    setMpg(value)
    const n = parseInput(value)
    if (n === null) {
      setKml('')
      setL100('')
      return
    }
    const k = mpgToKml(n)
    const l = mpgToL100(n)
    setKml(format(k, settings.precision))
    setL100(format(l, settings.precision))
  }, [settings.precision])

  const handleL100Change = useCallback((value: string) => {
    setL100(value)
    const n = parseInput(value)
    if (n === null) {
      setKml('')
      setMpg('')
      return
    }
    const k = l100ToKml(n)
    const m = l100ToMpg(n)
    setKml(format(k, settings.precision))
    setMpg(format(m, settings.precision))
  }, [settings.precision])

  const clearAll = useCallback(() => {
    setKml('')
    setMpg('')
    setL100('')
  }, [])

  const copyKml = useCallback(() => {
    if (!kml) {
      toast.error('Type a value first.')
      return
    }
    copyWithFeedback(kml)
  }, [kml])

  const copyMpg = useCallback(() => {
    if (!mpg) {
      toast.error('Type a value first.')
      return
    }
    copyWithFeedback(mpg)
  }, [mpg])

  const copyL100 = useCallback(() => {
    if (!l100) {
      toast.error('Type a value first.')
      return
    }
    copyWithFeedback(l100)
  }, [l100])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="kml">Kilometers per liter (km/L)</Label>
        <div className="flex gap-2">
          <Input
            id="kml"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 15"
            value={kml}
            onChange={(e) => handleKmlChange(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyKml}>
            Copy
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="mpg">Miles per gallon (MPG)</Label>
        <div className="flex gap-2">
          <Input
            id="mpg"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 35"
            value={mpg}
            onChange={(e) => handleMpgChange(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyMpg}>
            Copy
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="l100">Liters per 100 km (L/100km)</Label>
        <div className="flex gap-2">
          <Input
            id="l100"
            type="number"
            min="0"
            step="0.1"
            placeholder="e.g. 6.5"
            value={l100}
            onChange={(e) => handleL100Change(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyL100}>
            Copy
          </Button>
        </div>
      </div>
      <TwoStepClear
        question="Clear all values?"
        onErase={clearAll}
        confirmLabel="Clear"
        keepLabel="Cancel"
      />
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="precision">Decimal places</Label>
        <Input
          id="precision"
          type="number"
          min="0"
          max="6"
          value={settings.precision}
          onChange={(e) => set({ precision: Math.max(0, Math.min(6, Number(e.target.value) || 0)) })}
          className="min-h-11 w-24"
        />
      </div>
    </div>
  )
}