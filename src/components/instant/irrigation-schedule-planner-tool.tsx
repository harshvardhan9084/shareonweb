'use client'

// Irrigation Schedule Planner — calculates watering days, minutes, and gallons
// based on crop type, soil type, rainfall, evapotranspiration, and flow rate.
// All math happens in this tab with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  crop: 'tomato',
  soil: 'loam',
  rainfall: 0,
  et: 0.2,
  flow: 2,
}

const CROPS: Record<string, { need: number; label: string }> = {
  tomato: { need: 1.5, label: 'Tomato' },
  pepper: { need: 1.2, label: 'Pepper' },
  lettuce: { need: 1.0, label: 'Lettuce' },
  corn: { need: 2.0, label: 'Corn' },
  squash: { need: 1.8, label: 'Squash' },
  herb: { need: 0.8, label: 'Herbs' },
}

const SOILS: Record<string, { factor: number; label: string }> = {
  clay: { factor: 1.2, label: 'Clay' },
  loam: { factor: 1.0, label: 'Loam' },
  sand: { factor: 0.8, label: 'Sand' },
}

export function IrrigationSchedulePlannerTool() {
  const [settings, set] = useToolSettings('irrigation-schedule-planner', DEFAULTS)
  const [result, setResult] = useState<{ days: number; minutes: number; gallons: number; weekly: { day: string; minutes: number }[] } | null>(null)

  const run = useCallback(() => {
    const crop = CROPS[settings.crop]
    const soil = SOILS[settings.soil]
    if (!crop || !soil) {
      toast.error('Select a valid crop and soil type.')
      return
    }
    const rainfall = Number(settings.rainfall)
    const et = Number(settings.et)
    const flow = Number(settings.flow)
    if (Number.isNaN(rainfall) || Number.isNaN(et) || Number.isNaN(flow)) {
      toast.error('Enter numeric values for rainfall, ET, and flow rate.')
      return
    }
    if (rainfall < 0 || et < 0 || flow < 0) {
      toast.error('Values cannot be negative.')
      return
    }
    if (flow === 0) {
      toast.error('Flow rate must be greater than zero.')
      return
    }
    const weeklyNeed = Math.max(0, crop.need * soil.factor * et * 7 - rainfall)
    if (weeklyNeed === 0) {
      setResult({ days: 0, minutes: 0, gallons: 0, weekly: [] })
      return
    }
    const days = Math.min(7, Math.max(1, Math.round(weeklyNeed / 0.3)))
    const gallons = Math.round(weeklyNeed * 0.623)
    const minutes = Math.max(1, Math.round(gallons / flow))
    const weekly = Array.from({ length: days }, (_, i) => ({
      day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i],
      minutes,
    }))
    setResult({ days, minutes, gallons, weekly })
  }, [settings])

  const clearAll = useCallback(() => {
    set({ ...DEFAULTS })
    setResult(null)
  }, [set])

  const scheduleText = result
    ? `Irrigation Schedule\n${result.days} days/week, ${result.minutes} min/session, ${result.gallons} gallons/session\n` +
      result.weekly.map((d) => `${d.day}: ${d.minutes} min`).join('\n')
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="crop">Crop type</Label>
          <Select value={settings.crop} onValueChange={(v) => set({ crop: v })}>
            <SelectTrigger id="crop" className="min-h-11">
              <span>{CROPS[settings.crop]?.label ?? 'Select'}</span>
            </SelectTrigger>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="soil">Soil type</Label>
          <Select value={settings.soil} onValueChange={(v) => set({ soil: v })}>
            <SelectTrigger id="soil" className="min-h-11">
              <span>{SOILS[settings.soil]?.label ?? 'Select'}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="rainfall">Rainfall (in/week)</Label>
          <Input id="rainfall" type="number" min="0" step="0.1" value={settings.rainfall} onChange={(e) => set({ rainfall: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="et">Evapotranspiration (in/day)</Label>
          <Input id="et" type="number" min="0" step="0.05" value={settings.et} onChange={(e) => set({ et: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="flow">Flow rate (gal/min)</Label>
          <Input id="flow" type="number" min="0" step="0.5" value={settings.flow} onChange={(e) => set({ flow: Number(e.target.value) })} className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Plan Schedule</Button>
        <TwoStepClear question="Clear the current schedule?" onErase={clearAll} />
      </div>
      {result && result.days === 0 && (
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Rainfall already covers your plant's needs. No watering needed this week.</p>
          </CardContent>
        </Card>
      )}
      {result && result.days > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-2xl font-bold">{result.days}</div>
                <div className="text-xs text-muted-foreground">Days/week</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{result.minutes}</div>
                <div className="text-xs text-muted-foreground">Min/session</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{result.gallons}</div>
                <div className="text-xs text-muted-foreground">Gal/session</div>
              </div>
            </div>
            <Separator />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">Weekly Schedule</h3>
              {result.weekly.map((d) => (
                <div key={d.day} className="flex justify-between text-sm">
                  <span>{d.day}</span>
                  <span className="text-muted-foreground">{d.minutes} min</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(scheduleText)}>Copy Schedule</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
