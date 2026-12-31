'use client'

// CO2 Bubble Rate Guide — calculates a recommended bubble-per-second range for
// a standard ceramic diffuser at 1 bar, estimates ppm from any BPS, and builds
// a dosage chart for DIY citric acid/baking soda reactors. All math is local.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  volume: '100',
  unit: 'L',
  targetPpm: '30',
  dropColor: 'green',
}

// Bubble rate model: at 1 bar through a standard ceramic diffuser, a rough
// rule is ~1 BPS per 10 liters for ~30 ppm. We scale linearly with volume and
// ppm (relative to 30 ppm baseline). This is an approximation, not lab-grade.
function bpsForPpm(volumeL: number, ppm: number): { low: number; high: number } {
  const base = volumeL / 10 * (ppm / 30)
  return { low: Math.max(0.1, +(base * 0.8).toFixed(1)), high: Math.max(0.2, +(base * 1.2).toFixed(1)) }
}

function ppmForBps(volumeL: number, bps: number): number {
  if (volumeL <= 0) return 0
  return Math.round((bps * 10 / volumeL) * 30 * 10) / 10
}

// DIY citric acid + baking soda reactor: 1 part citric acid to 1.4 parts
// baking soda by weight produces ~0.24 g CO2 per g citric acid. We estimate
// daily CO2 demand from tank volume and target ppm (roughly 0.5 g per 10 L
// per day for 30 ppm).
function reactorDoses(volumeL: number, ppm: number): { citricG: number; sodaG: number; dailyG: number } {
  const dailyG = Math.max(0.5, volumeL / 10 * 0.5 * (ppm / 30))
  const citricG = dailyG / 0.24
  const sodaG = citricG * 1.4
  return { citricG: +citricG.toFixed(1), sodaG: +sodaG.toFixed(1), dailyG: +dailyG.toFixed(1) }
}

export function AquariumCo2BubbleTool() {
  const [settings, set] = useToolSettings('aquarium-co2-bubble', DEFAULTS)
  const [bpsInput, setBpsInput] = useState('1.0')

  const volumeL = useMemo(() => {
    const v = parseFloat(settings.volume)
    if (isNaN(v) || v <= 0) return 0
    return settings.unit === 'gal' ? v * 3.78541 : v
  }, [settings.volume, settings.unit])

  const targetPpm = useMemo(() => {
    const p = parseFloat(settings.targetPpm)
    if (isNaN(p)) return 0
    return Math.min(100, Math.max(0, p))
  }, [settings.targetPpm])

  const dropColorPpm = useMemo(() => {
    if (settings.dropColor === 'blue') return 15
    if (settings.dropColor === 'yellow') return 50
    return 30 // green
  }, [settings.dropColor])

  const effectivePpm = dropColorPpm !== targetPpm ? targetPpm : targetPpm
  const range = useMemo(() => bpsForPpm(volumeL, effectivePpm), [volumeL, effectivePpm])
  const estPpm = useMemo(() => ppmForBps(volumeL, parseFloat(bpsInput) || 0), [volumeL, bpsInput])
  const dose = useMemo(() => reactorDoses(volumeL, effectivePpm), [volumeL, effectivePpm])

  const isUnsafe = effectivePpm < 5 || effectivePpm > 50

  const run = useCallback(() => {
    if (!settings.volume || !settings.targetPpm) {
      toast.error('Enter both tank volume and target ppm.')
      return
    }
    if (isNaN(parseFloat(settings.volume)) || parseFloat(settings.volume) <= 0) {
      toast.error('Volume must be a positive number.')
      return
    }
    if (isNaN(parseFloat(settings.targetPpm)) || parseFloat(settings.targetPpm) < 0) {
      toast.error('Target ppm must be a non-negative number.')
      return
    }
    toast.success(`Recommended range: ${range.low}–${range.high} BPS`)
  }, [settings, range])

  const copySummary = useCallback(() => {
    const text = `CO2 Bubble Rate Summary\nTank: ${settings.volume} ${settings.unit}\nTarget: ${effectivePpm} ppm (drop checker: ${settings.dropColor})\nRecommended BPS: ${range.low}–${range.high}\nDIY daily dose: ${dose.citricG} g citric acid + ${dose.sodaG} g baking soda`
    copyWithFeedback(text)
  }, [settings, effectivePpm, range, dose])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab — your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="volume">Tank volume</Label>
          <div className="flex gap-2">
            <Input id="volume" inputMode="decimal" placeholder="e.g. 100" value={settings.volume} onChange={(e) => set({ volume: e.target.value })} className="min-h-11 flex-1" />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger id="unit" className="min-h-11 w-24">
                <span>{settings.unit}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="L">Liters</SelectItem>
                <SelectItem value="gal">Gallons</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="targetPpm">Target CO2 concentration (ppm)</Label>
          <Input id="targetPpm" inputMode="decimal" placeholder="30" value={settings.targetPpm} onChange={(e) => set({ targetPpm: e.target.value })} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="dropColor">Drop checker target color</Label>
        <Select value={settings.dropColor} onValueChange={(v) => set({ dropColor: v })}>
          <SelectTrigger id="dropColor" className="min-h-11 w-full">
            <span>{settings.dropColor}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="blue">Blue (low CO2, ~15 ppm)</SelectItem>
            <SelectItem value="green">Green (ideal, ~30 ppm)</SelectItem>
            <SelectItem value="yellow">Yellow (high CO2, ~50 ppm)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isUnsafe && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          ⚠️ Safety warning: {effectivePpm} ppm is outside the safe range for most freshwater fauna. Fish may show signs of distress or suffocation at levels above 50 ppm, and below 5 ppm plants will struggle. Consider adjusting your target.
        </div>
      )}

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate recommended BPS</Button>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recommended bubble rate</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">For {settings.volume} {settings.unit} at {effectivePpm} ppm:</p>
            <p className="text-2xl font-semibold">{range.low} – {range.high} BPS</p>
            <p className="text-xs text-muted-foreground">Standard ceramic diffuser at 1 bar.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Live BPS → ppm estimate</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="bpsInput">Your bubble rate (BPS)</Label>
            <Input id="bpsInput" inputMode="decimal" value={bpsInput} onChange={(e) => setBpsInput(e.target.value)} className="min-h-11" />
            <p className="text-sm">Estimated CO2: <span className="font-semibold">{estPpm} ppm</span></p>
            <Badge variant={estPpm >= 5 && estPpm <= 50 ? 'default' : 'destructive'}>{estPpm < 5 ? 'Too low' : estPpm > 50 ? 'Too high' : 'In range'}</Badge>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">DIY reactor dosage chart</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Daily ingredients for citric acid + baking soda reactor (approx.):</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md border p-2">
              <p className="text-xs text-muted-foreground">Citric acid</p>
              <p className="text-lg font-semibold">{dose.citricG} g</p>
            </div>
            <div className="rounded-md border p-2">
              <p className="text-xs text-muted-foreground">Baking soda</p>
              <p className="text-lg font-semibold">{dose.sodaG} g</p>
            </div>
            <div className="rounded-md border p-2">
              <p className="text-xs text-muted-foreground">CO2 produced</p>
              <p className="text-lg font-semibold">{dose.dailyG} g</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">For a 7-day batch: mix {Math.round(dose.citricG * 7)} g citric acid with {Math.round(dose.sodaG * 7)} g baking soda. Always use a reactor with a pressure relief valve.</p>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copySummary}>Copy summary</Button>
        </CardContent>
      </Card>
    </div>
  )
}
