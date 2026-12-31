'use client'

// Firewood Calculator — estimates wood volume, log count, and split size
// for a fire pit. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  diameter: '4',
  duration: '2',
  woodType: 'hardwood' as 'hardwood' | 'softwood',
  unitSystem: 'imperial' as 'imperial' | 'metric',
  timeUnit: 'hours' as 'hours' | 'minutes',
}

export function FirewoodCalculatorTool() {
  const [settings, set] = useToolSettings('firewood-calculator', DEFAULTS)

  const setField = useCallback((field: keyof typeof DEFAULTS, value: string) => {
    set({ [field]: value } as Partial<typeof DEFAULTS>)
  }, [set])

  const diameter = parseFloat(settings.diameter)
  const duration = parseFloat(settings.duration)
  const diameterValid = !isNaN(diameter) && diameter > 0
  const durationValid = !isNaN(duration) && duration >= 0

  const result = useMemo(() => {
    if (!diameterValid || !durationValid) return null
    const d = settings.unitSystem === 'metric' ? diameter / 3.28084 : diameter
    const area = Math.PI * Math.pow(d / 2, 2)
    const hours = settings.timeUnit === 'minutes' ? duration / 60 : duration
    const burnRate = settings.woodType === 'softwood' ? 0.5 : 0.35
    const volume = area * burnRate * hours
    const logVolume = settings.woodType === 'softwood' ? 0.075 : 0.1
    const logs = Math.ceil(volume / logVolume)
    const armloads = Math.ceil(logs / 12)
    const splitSize = volume < 0.5 ? 'Kindling' : volume < 2 ? 'Small splits (3-4 in)' : 'Full logs (6-8 in)'
    const logDiameters = [2, 3, 4, 5, 6]
    const totalBurn = logDiameters.reduce((s, x) => s + x, 0)
    const pie = logDiameters.map((x) => ({
      label: `${x} in`,
      value: x,
      pct: (x / totalBurn) * 100,
    }))
    return { volume, logs, armloads, splitSize, pie }
  }, [diameterValid, durationValid, diameter, duration, settings.unitSystem, settings.timeUnit, settings.woodType])

  const run = useCallback(() => {
    if (!diameterValid) {
      toast.error('Enter a valid fire pit diameter.')
      return
    }
    if (!durationValid) {
      toast.error('Enter a valid burn duration.')
      return
    }
    if (duration === 0 && result) {
      toast('Zero burn time — here are safety reminders anyway.')
    }
  }, [diameterValid, durationValid, duration, result])

  const summaryText = result
    ? `Wood volume: ${result.volume.toFixed(2)} cu ft | Logs: ${result.logs} | Armloads: ${result.armloads} | Split: ${result.splitSize}`
    : ''

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="diameter">Fire pit diameter</Label>
          <div className="flex gap-2">
            <Input
              id="diameter"
              type="number"
              min="0"
              step="0.1"
              value={settings.diameter}
              onChange={(e) => setField('diameter', e.target.value)}
              className="min-h-11"
            />
            <Select value={settings.unitSystem} onValueChange={(v) => setField('unitSystem', v)}>
              <SelectTrigger className="min-h-11 w-28" aria-label="Unit system">
                <span>{settings.unitSystem === 'imperial' ? 'ft' : 'm'}</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration">Burn duration</Label>
          <div className="flex gap-2">
            <Input
              id="duration"
              type="number"
              min="0"
              step="0.5"
              value={settings.duration}
              onChange={(e) => setField('duration', e.target.value)}
              className="min-h-11"
            />
            <Select value={settings.timeUnit} onValueChange={(v) => setField('timeUnit', v)}>
              <SelectTrigger className="min-h-11 w-28" aria-label="Time unit">
                <span>{settings.timeUnit === 'hours' ? 'hrs' : 'min'}</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="wood-type">Wood type</Label>
        <Select value={settings.woodType} onValueChange={(v) => setField('woodType', v)}>
          <SelectTrigger id="wood-type" className="min-h-11 w-full">
            <span>{settings.woodType === 'hardwood' ? 'Hardwood (oak, maple)' : 'Softwood (pine, fir)'}</span>
          </SelectTrigger>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>
      {result && (
        <div className="space-y-4">
          <div className="grid gap-4 rounded-lg border bg-background p-4 sm:grid-cols-2">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Wood volume</p>
              <p className="text-2xl font-bold">{result.volume.toFixed(2)} cu ft</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Logs / Armloads</p>
              <p className="text-2xl font-bold">{result.logs} / {result.armloads}</p>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <p className="text-sm text-muted-foreground">Suggested split size</p>
              <p className="text-lg font-semibold">{result.splitSize}</p>
            </div>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <p className="mb-2 text-sm font-medium">Burn time by log diameter</p>
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted">
              {result.pie.map((slice) => (
                <div
                  key={slice.label}
                  className="h-full"
                  style={{ width: `${slice.pct}%`, backgroundColor: `hsl(${slice.label === '2 in' ? 0 : slice.label === '3 in' ? 30 : slice.label === '4 in' ? 60 : slice.label === '5 in' ? 120 : 200}, 70%, 50%)` }}
                  title={`${slice.label}: ${slice.pct.toFixed(0)}%`}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {result.pie.map((slice) => (
                <span key={slice.label} className="text-xs text-muted-foreground">
                  {slice.label} ({slice.pct.toFixed(0)}%)
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(summaryText)}
            >
              Copy summary
            </Button>
          </div>
        </div>
      )}
      {duration === 0 && durationValid && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
          <p className="font-semibold">Campfire safety reminders</p>
          <ul className="mt-1 list-disc pl-4">
            <li>Never leave a fire unattended.</li>
            <li>Keep water or a shovel nearby.</li>
            <li>Check local burn bans before lighting.</li>
            <li>Keep the fire at least 10 ft from structures.</li>
          </ul>
        </div>
      )}
    </div>
  )
}
