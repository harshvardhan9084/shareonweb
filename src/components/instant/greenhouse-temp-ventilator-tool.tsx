'use client'

// Greenhouse Ventilator — calculates ventilation needs for a greenhouse based on
// dimensions, outside temperature, solar radiation, and target temperature.
// All calculations happen on-device with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  length: '20',
  width: '10',
  height: '3',
  outsideTemp: '25',
  solarRadiation: '600',
  targetTemp: '30',
  mode: 'summer',
}

export function GreenhouseTempVentilatorTool() {
  const [settings, set] = useToolSettings('greenhouse-temp-ventilator', DEFAULTS)
  const [result, setResult] = useState<{
    cfm: number
    m3h: number
    ventSqFt: number
    ventSqM: number
    runTimeMin: number
    warning?: string
  } | null>(null)

  const parseNum = (v: string) => {
    const n = parseFloat(v)
    return Number.isFinite(n) ? n : NaN
  }

  const run = useCallback(() => {
    const length = parseNum(settings.length)
    const width = parseNum(settings.width)
    const height = parseNum(settings.height)
    const outsideTemp = parseNum(settings.outsideTemp)
    const solarRadiation = parseNum(settings.solarRadiation)
    const targetTemp = parseNum(settings.targetTemp)

    if (!length || !width || !height) {
      toast.error('Please enter valid greenhouse dimensions (all greater than zero).')
      return
    }
    if (!Number.isFinite(outsideTemp)) {
      toast.error('Please enter a valid outside temperature.')
      return
    }
    if (!Number.isFinite(solarRadiation) || solarRadiation < 0) {
      toast.error('Please enter a valid solar radiation level (0 or more W/m²).')
      return
    }
    if (!Number.isFinite(targetTemp)) {
      toast.error('Please enter a valid target inside temperature.')
      return
    }

    const volumeM3 = length * width * height
    const volumeFt3 = volumeM3 * 35.3147

    // Heat load: solar gain + conduction (simplified)
    // Solar gain: 0.8 * solarRadiation * floor area (W)
    // Conduction: U-value ~5.8 W/m²K for single glass
    const floorAreaM2 = length * width
    const wallAreaM2 = 2 * (length + width) * height
    const glassAreaM2 = floorAreaM2 + wallAreaM2
    const solarGainW = 0.8 * solarRadiation * floorAreaM2
    const deltaT = targetTemp - outsideTemp
    const conductionW = 5.8 * glassAreaM2 * Math.abs(deltaT)

    const totalHeatW = settings.mode === 'summer'
      ? solarGainW + (deltaT > 0 ? conductionW : 0)
      : conductionW + solarGainW * 0.3

    // Required air exchange: Q = heat / (rho * cp * deltaT)
    // rho = 1.2 kg/m³, cp = 1005 J/kgK
    const rhoCp = 1.2 * 1005
    const dtForVent = Math.max(Math.abs(deltaT), 1)
    const m3PerSec = totalHeatW / (rhoCp * dtForVent)
    const m3h = m3PerSec * 3600
    const cfm = m3h * 0.5886

    // Vent area: assume 2.5 m/s airspeed through vent
    const ventAreaM2 = m3PerSec / 2.5
    const ventSqFt = ventAreaM2 * 10.7639
    const ventSqM = ventAreaM2

    // Fan run time: time to exchange volume once at required rate (minutes)
    const runTimeMin = (volumeM3 / m3PerSec) / 60

    const warning = outsideTemp >= targetTemp
      ? 'Outside temperature is at or above your target — natural ventilation may not be enough; consider active cooling.'
      : undefined

    setResult({ cfm, m3h, ventSqFt, ventSqM, runTimeMin, warning })
  }, [settings])

  const resultText = useMemo(() => {
    if (!result) return ''
    return `Air exchange: ${result.cfm.toFixed(0)} CFM (${result.m3h.toFixed(0)} m³/h)\nRecommended vent area: ${result.ventSqFt.toFixed(1)} sq ft (${result.ventSqM.toFixed(2)} m²)\nFan run time: ${result.runTimeMin.toFixed(1)} minutes`
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this browser tab. Nothing is uploaded or sent to any server." />
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="length">Length (m)</Label>
              <Input id="length" type="number" min="0.1" step="0.1" value={settings.length} onChange={(e) => set({ length: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="width">Width (m)</Label>
              <Input id="width" type="number" min="0.1" step="0.1" value={settings.width} onChange={(e) => set({ width: e.target.value })} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="height">Height (m)</Label>
            <Input id="height" type="number" min="0.1" step="0.1" value={settings.height} onChange={(e) => set({ height: e.target.value })} className="min-h-11" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="outsideTemp">Outside Temp (°C)</Label>
              <Input id="outsideTemp" type="number" step="0.5" value={settings.outsideTemp} onChange={(e) => set({ outsideTemp: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="targetTemp">Target Temp (°C)</Label>
              <Input id="targetTemp" type="number" step="0.5" value={settings.targetTemp} onChange={(e) => set({ targetTemp: e.target.value })} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="solar">Solar Radiation (W/m²)</Label>
            <Input id="solar" type="number" min="0" step="50" value={settings.solarRadiation} onChange={(e) => set({ solarRadiation: e.target.value })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mode">Mode</Label>
            <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
              <SelectTrigger id="mode" className="min-h-11 w-full">
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="summer">Summer</SelectItem>
                <SelectItem value="winter">Winter</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
        </CardContent>
      </Card>
      {result && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            {result.warning && (
              <Badge variant="destructive" className="w-full justify-center whitespace-normal text-center">
                {result.warning}
              </Badge>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Air Exchange</p>
                <p className="text-lg font-semibold">{result.cfm.toFixed(0)} CFM</p>
                <p className="text-sm text-muted-foreground">{result.m3h.toFixed(0)} m³/h</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Vent Area</p>
                <p className="text-lg font-semibold">{result.ventSqFt.toFixed(1)} sq ft</p>
                <p className="text-sm text-muted-foreground">{result.ventSqM.toFixed(2)} m²</p>
              </div>
            </div>
            <Separator />
            <div>
              <p className="text-sm text-muted-foreground">Fan Run Time (one air exchange)</p>
              <p className="text-lg font-semibold">{result.runTimeMin.toFixed(1)} minutes</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11 flex-1" onClick={() => copyWithFeedback(resultText)}>
                Copy Results
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
