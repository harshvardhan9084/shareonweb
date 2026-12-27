'use client'

// Gear Ratio Cadence — computes gear ratio, gear inches, development, and
// cadence from chainring teeth, cassette teeth, wheel size, and speed.
// Everything runs locally in the browser; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  chainring: '50',
  cassette: '16',
  wheel: '700c',
  speed: '25'
}

const WHEEL_SIZES = [
  { value: '700c', label: '700c (622mm)', diameter: 0.622 },
  { value: '650b', label: '650b (584mm)', diameter: 0.584 },
  { value: '26', label: '26" (559mm)', diameter: 0.559 },
  { value: '27.5', label: '27.5" (584mm)', diameter: 0.584 },
  { value: '29', label: '29" (622mm)', diameter: 0.622 }
]

const TIRE_DIAMETER = 0.03 // avg tire adds ~30mm to wheel diameter

export function GearRatioCadenceTool() {
  const [settings, set] = useToolSettings('gear-ratio-cadence', DEFAULTS)
  const [chainring, setChainring] = useState(settings.chainring)
  const [cassette, setCassette] = useState(settings.cassette)
  const [wheel, setWheel] = useState(settings.wheel)
  const [speed, setSpeed] = useState(settings.speed)
  const [result, setResult] = useState<{
    ratio: number
    inches: number
    development: number
    cadence: number
    level: 'easy' | 'middle' | 'hard'
  } | null>(null)

  const run = useCallback(() => {
    const cr = Number.parseInt(chainring, 10)
    const cs = Number.parseInt(cassette, 10)
    const sp = Number.parseFloat(speed)
    const wheelEntry = WHEEL_SIZES.find(w => w.value === wheel)

    if (!cr || !cs || !sp || !wheelEntry) {
      toast.error('Enter valid numbers for chainring, cassette, wheel, and speed.')
      return
    }
    if (cr < 10 || cr > 80) {
      toast.error('Chainring teeth should be between 10 and 80.')
      return
    }
    if (cs < 5 || cs > 60) {
      toast.error('Cassette teeth should be between 5 and 60.')
      return
    }
    if (sp < 1 || sp > 120) {
      toast.error('Speed should be between 1 and 120 km/h.')
      return
    }

    const ratio = cr / cs
    const wheelDiameter = wheelEntry.diameter + TIRE_DIAMETER
    const inches = ratio * wheelDiameter * 39.37
    const development = ratio * Math.PI * wheelDiameter
    const cadence = (sp / 3.6) / development * 60
    const level: 'easy' | 'middle' | 'hard' = ratio < 2 ? 'easy' : ratio > 3.5 ? 'hard' : 'middle'

    setResult({ ratio, inches, development, cadence, level })
    set({ chainring, cassette, wheel, speed })
  }, [chainring, cassette, wheel, speed, set])

  const reset = useCallback(() => {
    setChainring(DEFAULTS.chainring)
    setCassette(DEFAULTS.cassette)
    setWheel(DEFAULTS.wheel)
    setSpeed(DEFAULTS.speed)
    setResult(null)
    set({})
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All gear math runs in this tab. Your numbers never leave this device." />
      <div className="space-y-2">
        <Label htmlFor="chainring">Chainring teeth</Label>
        <Input
          id="chainring"
          type="number"
          inputMode="numeric"
          min={10}
          max={80}
          value={chainring}
          onChange={(e) => setChainring(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cassette">Cassette teeth</Label>
        <Input
          id="cassette"
          type="number"
          inputMode="numeric"
          min={5}
          max={60}
          value={cassette}
          onChange={(e) => setCassette(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="wheel-select">Wheel size</Label>
        <Select value={wheel} onValueChange={setWheel}>
          <SelectTrigger id="wheel-select" className="min-h-11 w-full">
            <span>{WHEEL_SIZES.find(w => w.value === wheel)?.label}</span>
          </SelectTrigger>
          <SelectContent>
            {WHEEL_SIZES.map(w => (
              <SelectItem key={w.value} value={w.value}>{w.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="speed">Riding speed (km/h)</Label>
        <Input
          id="speed"
          type="number"
          inputMode="decimal"
          min={1}
          max={120}
          step="0.1"
          value={speed}
          onChange={(e) => setSpeed(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 flex-1">Calculate</Button>
        <TwoStepClear question="Clear all inputs and results?" onErase={reset} className="min-h-11" />
      </div>
      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Results</h3>
            <Badge variant={result.level === 'easy' ? 'secondary' : result.level === 'hard' ? 'destructive' : 'default'}>
              {result.level === 'easy' ? 'Easy' : result.level === 'hard' ? 'Hard' : 'Middle'}
            </Badge>
          </div>
          <div className="space-y-1 text-sm">
            <p><span className="text-muted-foreground">Gear ratio:</span> {result.ratio.toFixed(2)}</p>
            <p><span className="text-muted-foreground">Gear inches:</span> {result.inches.toFixed(1)}</p>
            <p><span className="text-muted-foreground">Development:</span> {result.development.toFixed(2)} m</p>
            <p><span className="text-muted-foreground">Cadence:</span> {result.cadence.toFixed(0)} rpm</p>
          </div>
          <div className="flex items-end justify-center gap-1 pt-2">
            <div className="flex flex-col items-center">
              <div className="h-8 w-8 rounded-full border-2 border-border bg-background" />
              <span className="mt-1 text-[10px] text-muted-foreground">Chainring</span>
            </div>
            <div className="h-0.5 w-12 bg-border" />
            <div className="flex flex-col items-center">
              <div className="h-12 w-12 rounded-full border-2 border-border bg-background" />
              <span className="mt-1 text-[10px] text-muted-foreground">Cassette</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}