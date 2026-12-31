'use client'

// Vacuum Gauge Interpreter — maps a numeric vacuum reading (inHg) and an optional
// engine note to one of 12 classic diagnostic conditions, with a live needle
// animation. All logic runs in this tab using plain browser math.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { note: 'steady' }

const CONDITIONS = [
  { id: 'steady-low', label: 'Steady low (5–10 inHg)', note: 'steady', min: 5, max: 10, verdict: 'Steady low vacuum usually points to retarded ignition timing or a vacuum leak. Check timing first, then look for a cracked hose or a loose intake gasket.' },
  { id: 'steady-very-low', label: 'Steady very low (below 5 inHg)', note: 'steady', min: 0, max: 4.9, verdict: 'Steady very low vacuum indicates a major vacuum leak, a stuck-open throttle, or a severely retarded cam. Inspect the intake manifold gasket and all vacuum lines.' },
  { id: 'steady-normal', label: 'Steady normal (17–21 inHg)', note: 'steady', min: 17, max: 21, verdict: 'Steady normal vacuum at idle means the engine is in good mechanical shape. Timing, valve lash, and compression are likely fine.' },
  { id: 'steady-high', label: 'Steady high (22+ inHg)', note: 'steady', min: 22, max: 30, verdict: 'Steady high vacuum often means the throttle is nearly closed at idle — check for a fast idle speed or an over-advanced timing that is pulling too hard.' },
  { id: 'fluctuating', label: 'Fluctuating needle (5–20 inHg)', note: 'fluctuating', min: 5, max: 20, verdict: 'A needle that drifts or wanders suggests a worn valve guide, a weak valve spring, or an intermittent misfire. A compression test and a leak-down test will narrow it down.' },
  { id: 'drops-to-zero', label: 'Drops to zero on acceleration', note: 'drops', min: 0, max: 15, verdict: 'If the needle falls to near zero when you snap the throttle open, the rings or the throttle shaft are likely worn. Check compression on each cylinder.' },
  { id: 'rises-slowly', label: 'Rises slowly on acceleration', note: 'rises', min: 10, max: 25, verdict: 'A slow rise after you open the throttle points to a restricted exhaust, a plugged catalytic converter, or a partially clogged muffler.' },
  { id: 'needle-shakes', label: 'Needle shakes at idle', note: 'shakes', min: 10, max: 20, verdict: 'A shaking needle at idle is usually caused by a lean mixture, a vacuum leak, or an ignition misfire on one cylinder. Clean the carb and check the plugs and wires.' },
  { id: 'steady-lower-than-normal', label: 'Steady slightly low (10–16 inHg)', note: 'steady', min: 10, max: 16, verdict: 'Steady vacuum that is slightly below normal suggests a small vacuum leak, late ignition timing, or a carboned-up intake. Retard the timing slightly and re-check.' },
  { id: 'needle-bounces', label: 'Needle bounces rapidly', note: 'bounces', min: 5, max: 20, verdict: 'Rapid bouncing usually indicates a sticky valve or a worn cam lobe. Remove the valve cover and inspect the rocker arms and springs.' },
  { id: 'falls-then-recovers', label: 'Falls then recovers at idle', note: 'falls-recovers', min: 5, max: 20, verdict: 'A needle that dips and recovers at a steady idle is a classic sign of a sticking valve. A quick valve adjustment may fix it.' },
  { id: 'low-at-speed', label: 'Low at cruising speed', note: 'low-speed', min: 5, max: 15, verdict: 'Low vacuum at cruising speed indicates a restricted exhaust or a fuel delivery problem. Check the fuel filter and the exhaust backpressure.' }
]

function matchCondition(reading: number, note: string) {
  const num = Number(reading)
  if (isNaN(num) || num < 0 || num > 30) return null
  return CONDITIONS.find((c) => c.note === note && num >= c.min && num <= c.max) || null
}

export function VacuumGaugeInterpreterTool() {
  const [reading, setReading] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [settings, set] = useToolSettings('vacuum-gauge-interpreter', DEFAULTS)

  const needleAngle = useMemo(() => {
    if (!result) return -90
    const num = Number(reading)
    if (isNaN(num)) return -90
    return -90 + (num / 30) * 180
  }, [result, reading])

  const run = useCallback(() => {
    const num = Number(reading)
    if (!reading.trim()) {
      toast.error('Enter a vacuum reading first.')
      setResult(null)
      return
    }
    if (isNaN(num) || num < 0 || num > 30) {
      toast.error('Reading must be between 0 and 30 inHg.')
      setResult(null)
      return
    }
    const match = matchCondition(num, settings.note)
    if (!match) {
      toast.error('No diagnosis matches that combination — try a different note.')
      setResult(null)
      return
    }
    setResult(match.verdict)
  }, [reading, settings.note])

  const copyDiagnosis = useCallback(() => {
    if (!result) return
    const text = `Vacuum reading: ${reading} inHg\nEngine note: ${settings.note}\n\n${result}`
    copyWithFeedback(text)
  }, [result, reading, settings.note])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No reading or note is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="vacuum-reading">Vacuum reading (inHg)</Label>
        <Input
          id="vacuum-reading"
          type="number"
          min="0"
          max="30"
          step="0.1"
          placeholder="e.g. 15.5"
          value={reading}
          onChange={(e) => setReading(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="engine-note">Engine note</Label>
        <Select value={settings.note} onValueChange={(v) => set({ note: v })}>
          <SelectTrigger id="engine-note" className="min-h-11 w-full">
            <SelectValue placeholder="Choose a note" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="steady">Steady</SelectItem>
            <SelectItem value="fluctuating">Fluctuating</SelectItem>
            <SelectItem value="drops">Drops on acceleration</SelectItem>
            <SelectItem value="rises">Rises slowly</SelectItem>
            <SelectItem value="shakes">Shakes at idle</SelectItem>
            <SelectItem value="bounces">Bounces rapidly</SelectItem>
            <SelectItem value="falls-recovers">Falls then recovers</SelectItem>
            <SelectItem value="low-speed">Low at speed</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Interpret</Button>
        <TwoStepClear question="Clear the current reading and result?" onErase={() => { setReading(''); setResult(null) }} />
      </div>
      <div className="relative mx-auto h-40 w-72">
        <div className="absolute inset-0 rounded-full border-4 border-border">
          <div className="absolute left-1/2 top-1/2 h-20 w-1 origin-bottom -translate-x-1/2 -translate-y-full rounded bg-foreground transition-transform duration-500" style={{ transform: `translateX(-50%) translateY(-100%) rotate(${needleAngle}deg)` }} />
          <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" />
        </div>
        <div className="absolute inset-x-0 bottom-1 text-center text-xs text-muted-foreground">0 — 30 inHg</div>
      </div>
      {result && (
        <div className="space-y-2">
          <div className="rounded-md border bg-background p-4 text-sm">{result}</div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copyDiagnosis}>Copy Diagnosis</Button>
        </div>
      )}
    </div>
  )
}