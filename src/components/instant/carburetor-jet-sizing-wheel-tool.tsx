'use client'

// Carburetor Jet Sizing Wheel — computes a corrected main jet size using a
// standard altitude/temperature compensation formula. Everything runs in this
// tab with plain browser APIs; no data leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { jet: 140, temp: 20, elevation: 500, mixture: 0 }

export function CarburetorJetSizingWheelTool() {
  const [settings, set] = useToolSettings('carburetor-jet-sizing-wheel', DEFAULTS)
  const [jetInput, setJetInput] = useState(String(DEFAULTS.jet))
  const [tempInput, setTempInput] = useState(String(DEFAULTS.temp))
  const [elevInput, setElevInput] = useState(String(DEFAULTS.elevation))

  const jet = Number(jetInput)
  const temp = Number(tempInput)
  const elevation = Number(elevInput)
  const valid = Number.isFinite(jet) && jet > 0 && Number.isFinite(temp) && temp >= -50 && temp <= 60 && Number.isFinite(elevation) && elevation >= 0 && elevation <= 5000

  const corrected = useMemo(() => {
    if (!valid) return null
    // Standard correction: 1% per 300m above sea level, 1% per 8°C above 20°C
    const altFactor = 1 + (elevation / 300) * 0.01
    const tempFactor = 1 + ((temp - 20) / 8) * 0.01
    const mixtureFactor = 1 + settings.mixture / 100
    const raw = jet * altFactor * tempFactor * mixtureFactor
    return Math.round(raw / 2) * 2 // jets come in even numbers
  }, [jet, temp, elevation, settings.mixture, valid])

  const shift = useMemo(() => {
    if (!valid || corrected === null) return null
    return ((corrected - jet) / jet) * 100
  }, [valid, corrected, jet])

  const run = useCallback(() => {
    if (!valid) {
      toast.error('Enter a valid jet size, temperature, and elevation.')
      return
    }
    toast.success(`Recommended jet: ${corrected}`)
  }, [valid, corrected])

  const downloadCard = useCallback(() => {
    if (!valid || corrected === null || shift === null) {
      toast.error('Fix the inputs before downloading.')
      return
    }
    const card = [
      'Carburetor Jet Sizing Reference Card',
      '----------------------------------------',
      `Current jet: ${jet}`,
      `Air temp: ${temp}°C`,
      `Elevation: ${elevation} m`,
      `Mixture target: ${settings.mixture > 0 ? 'richer' : settings.mixture < 0 ? 'leaner' : 'stock'} (${settings.mixture > 0 ? '+' : ''}${settings.mixture}%)`,
      `Recommended jet: ${corrected}`,
      `Fuel-air shift: ${shift.toFixed(1)}%`,
      '',
      'Formula: jet × (1 + elev/300 × 1%) × (1 + (temp-20)/8 × 1%) × mixture',
    ].join('\n')
    const blob = new Blob([card], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('jet-sizing-card.txt'))
  }, [valid, corrected, shift, jet, temp, elevation, settings.mixture])

  const copyResult = useCallback(() => {
    if (corrected === null) return
    copyWithFeedback(String(corrected))
  }, [corrected])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This calculator runs entirely on this device. No data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="jet">Current main jet</Label>
          <Input
            id="jet"
            type="number"
            inputMode="numeric"
            min="1"
            step="2"
            value={jetInput}
            onChange={(e) => setJetInput(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="temp">Air temperature (°C)</Label>
          <Input
            id="temp"
            type="number"
            inputMode="numeric"
            min="-50"
            max="60"
            value={tempInput}
            onChange={(e) => setTempInput(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="elevation">Elevation (m)</Label>
          <Input
            id="elevation"
            type="number"
            inputMode="numeric"
            min="0"
            max="5000"
            value={elevInput}
            onChange={(e) => setElevInput(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="mixture-slider">Mixture target</Label>
        <div className="flex items-center gap-3">
          <span className="w-16 text-xs text-muted-foreground">Leaner</span>
          <Slider
            id="mixture-slider"
            min={-10}
            max={10}
            step={1}
            value={[settings.mixture]}
            onValueChange={(v) => set({ mixture: v[0] })}
            className="flex-1"
          />
          <span className="w-16 text-xs text-muted-foreground">Richer</span>
        </div>
        <p className="text-xs text-muted-foreground">
          {settings.mixture > 0 ? `+${settings.mixture}% richer` : settings.mixture < 0 ? `${settings.mixture}% leaner` : 'Stock mixture'}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <Button variant="outline" onClick={downloadCard} className="min-h-11">Download reference card</Button>
        {corrected !== null && (
          <Button variant="ghost" onClick={copyResult} className="min-h-11">Copy jet number</Button>
        )}
      </div>

      {corrected !== null && shift !== null && (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <p className="text-sm font-medium">Recommended jet: <span className="font-mono text-lg">{corrected}</span></p>
          <p className="text-sm text-muted-foreground">
            Fuel-air mixture shift:{ ' '}
            <span className={shift >= 0 ? 'text-green-600' : 'text-red-600'}>
              {shift > 0 ? '+' : ''}{shift.toFixed(1)}%
            </span>
            {' '}({shift > 0 ? 'richer' : shift < 0 ? 'leaner' : 'unchanged'})
          </p>
        </div>
      )}
    </div>
  )
}
