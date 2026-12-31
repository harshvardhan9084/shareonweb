'use client'

// Bike Reach Stack Fitter — computes cockpit stack and reach from frame fit,
// stem length/angle and head tube spacers. All math happens in this tab.

import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  unit: 'mm',
  frameStack: '540',
  frameReach: '390',
  stemLength: '100',
  stemAngle: '6',
  spacers: '20',
}

export function BikeReachStackFitterTool() {
  const [settings, set] = useToolSettings('bike-reach-stack-fitter', DEFAULTS)

  const compute = useCallback(() => {
    const toMM = (v: string) => {
      const n = parseFloat(v)
      if (Number.isNaN(n) || n < 0) return null
      return settings.unit === 'in' ? n * 25.4 : n
    }
    const frameStack = toMM(settings.frameStack)
    const frameReach = toMM(settings.frameReach)
    const stemLength = toMM(settings.stemLength)
    const stemAngle = parseFloat(settings.stemAngle)
    const spacers = toMM(settings.spacers)

    if (frameStack === null || frameReach === null || stemLength === null || Number.isNaN(stemAngle) || spacers === null) {
      toast.error('Enter valid numbers for all fields.')
      return null
    }

    const angleRad = (stemAngle * Math.PI) / 180
    const reachDelta = stemLength * Math.cos(angleRad)
    const stackDelta = stemLength * Math.sin(angleRad) + spacers

    return { reach: frameReach + reachDelta, stack: frameStack + stackDelta, reachDelta, stackDelta }
  }, [settings])

  const result = compute()

  const summary = result
    ? `${result.reachDelta > 0.5 ? 'longer' : result.reachDelta < -0.5 ? 'shorter' : 'same reach'}, ${result.stackDelta > 0.5 ? 'higher' : result.stackDelta < -0.5 ? 'lower' : 'same stack'} cockpit`
    : ''

  const fmt = useCallback((n: number) => `${n.toFixed(1)} ${settings.unit}`, [settings.unit])

  const copyResult = useCallback(() => {
    if (!result) return
    copyWithFeedback(
      `Frame: ${fmt(result.stack - result.stackDelta)} stack, ${fmt(result.reach - result.reachDelta)} reach\nCockpit: ${fmt(result.stack)} stack, ${fmt(result.reach)} reach\nDelta: ${fmt(result.stackDelta)} stack, ${fmt(result.reachDelta)} reach\n${summary}`
    )
  }, [result, fmt, summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All fit math runs on this device — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="unit">Units</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
            <SelectTrigger id="unit" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="mm">Metric (mm)</SelectItem>
              <SelectItem value="in">Imperial (in)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="frame-stack">Frame stack</Label>
          <Input id="frame-stack" type="number" min="0" step="0.1" value={settings.frameStack} onChange={(e) => set({ frameStack: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="frame-reach">Frame reach</Label>
          <Input id="frame-reach" type="number" min="0" step="0.1" value={settings.frameReach} onChange={(e) => set({ frameReach: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stem-length">Stem length</Label>
          <Input id="stem-length" type="number" min="0" step="0.1" value={settings.stemLength} onChange={(e) => set({ stemLength: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stem-angle">Stem angle (°)</Label>
          <Input id="stem-angle" type="number" min="-90" max="90" step="0.5" value={settings.stemAngle} onChange={(e) => set({ stemAngle: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="spacers">Spacer stack (total height)</Label>
          <Input id="spacers" type="number" min="0" step="1" value={settings.spacers} onChange={(e) => set({ spacers: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border p-4">
          <p className="text-sm font-medium text-muted-foreground">Frame</p>
          <p className="mt-1 text-lg font-semibold">{result ? `${fmt(result.stack - result.stackDelta)} stack · ${fmt(result.reach - result.reachDelta)} reach` : '—'}</p>
        </div>
        <div className="rounded-md border border-primary/40 bg-primary/5 p-4">
          <p className="text-sm font-medium text-primary">Cockpit</p>
          <p className="mt-1 text-lg font-semibold">{result ? `${fmt(result.stack)} stack · ${fmt(result.reach)} reach` : '—'}</p>
        </div>
      </div>

      {result && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Delta: <span className="font-medium text-foreground">{fmt(result.stackDelta)} stack</span> · <span className="font-medium text-foreground">{fmt(result.reachDelta)} reach</span> — {summary}
          </p>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>Copy result</Button>
        </div>
      )}

      <TwoStepClear
        question="Clear all bike fit values?"
        onErase={() => set({ frameStack: DEFAULTS.frameStack, frameReach: DEFAULTS.frameReach, stemLength: DEFAULTS.stemLength, stemAngle: DEFAULTS.stemAngle, spacers: DEFAULTS.spacers })}
      />
    </div>
  )
}