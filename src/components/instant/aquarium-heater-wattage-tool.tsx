'use client'

// Heater Wattage Match — recommends a wattage range for an aquarium heater
// based on tank volume, temperature difference, and room insulation. All
// calculations happen in this tab with plain math; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'gallons',
  room: 'normal',
  targetTemp: 78,
}

export function AquariumHeaterWattageTool() {
  const [volume, setVolume] = useState('')
  const [result, setResult] = useState<{ min: number; max: number; single: boolean; small: boolean } | null>(null)
  const [settings, set] = useToolSettings('aquarium-heater-wattage', DEFAULTS)

  const run = useCallback(() => {
    const vol = parseFloat(volume)
    if (!volume || isNaN(vol) || vol <= 0) {
      toast.error('Enter a valid tank volume.')
      return
    }

    const gallons = settings.unit === 'liters' ? vol / 3.78541 : vol
    const roomFactor = settings.room === 'drafty' ? 1.25 : settings.room === 'insulated' ? 0.8 : 1
    const tempDiff = Math.max(settings.targetTemp - 72, 1)
    const baseMin = 2.5 * gallons * tempDiff * 0.5 * roomFactor
    const baseMax = 5 * gallons * tempDiff * 0.5 * roomFactor
    const min = Math.max(10, Math.round(baseMin / 10) * 10)
    const max = Math.max(25, Math.round(baseMax / 10) * 10)

    const small = gallons < 5
    const single = gallons >= 10 || max <= 200
    setResult({ min, max, single, small })
  }, [volume, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="volume">Tank volume</Label>
        <div className="flex gap-2">
          <Input
            id="volume"
            type="number"
            min="0"
            step="0.5"
            placeholder={settings.unit === 'gallons' ? 'e.g. 20' : 'e.g. 75'}
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger className="min-h-11 w-32" aria-label="Unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gallons">Gallons</SelectItem>
              <SelectItem value="liters">Liters</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Target water temperature</Label>
        <div className="flex items-center gap-3">
          <Slider
            value={[settings.targetTemp]}
            min={64}
            max={86}
            step={1}
            onValueChange={([v]) => set({ targetTemp: v })}
            className="flex-1"
          />
          <span className="w-12 text-right text-sm font-medium tabular-nums">{settings.targetTemp}°F</span>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="room">Room type</Label>
        <Select value={settings.room} onValueChange={(v) => set({ room: v })}>
          <SelectTrigger id="room" className="min-h-11 w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="drafty">Drafty</SelectItem>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="insulated">Insulated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate wattage</Button>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recommended setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {result.small ? (
              <div className="space-y-2">
                <Badge variant="secondary" className="text-xs">Small tank</Badge>
                <p className="text-sm">For tanks under 5 gallons, a USB or betta heater (10–25W) is the safe choice. Avoid oversized units — they can overheat small volumes.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Wattage range</span>
                  <span className="text-sm font-semibold">{result.min}–{result.max} W</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Heater recommendation</span>
                  <span className="text-sm font-semibold">{result.single ? '1 heater' : '2 smaller heaters'}</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {result.single
                    ? 'A single heater in this range is fine for your tank.'
                    : 'Two smaller heaters (split the wattage) are safer — they provide backup and heat more evenly.'}
                </p>
              </>
            )}
            <p className="text-sm text-muted-foreground">
              Tip: place heaters near water flow (filter output) so heat spreads evenly and the thermostat reads accurately.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(`${result.small ? 'USB/betta heater (10–25W)' : `${result.min}–${result.max} W, ${result.single ? '1 heater' : '2 heaters'}`} — place near water flow.`)}
            >
              Copy summary
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
