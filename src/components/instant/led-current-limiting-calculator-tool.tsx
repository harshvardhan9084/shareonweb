'use client'

// LED Resistor Mate — calculates series resistor values for LEDs from supply
// voltage, forward voltage, and current, including E12/E24 standard values,
// power dissipation, and multi-LED series/parallel configurations.
// All math happens locally in this tab; nothing is transmitted.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  color: 'red',
  supply: '5',
  current: '20',
  series: 1,
  parallel: 1,
}

const LED_COLORS: Record<string, number> = {
  red: 2.0,
  green: 2.2,
  blue: 3.0,
  white: 3.2,
  ir: 1.3,
  yellow: 2.1,
  orange: 2.0,
  uv: 3.4,
}

const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]
const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1]

function nearestStandard(ohms: number, series: number[]): number {
  const decades = Math.floor(Math.log10(ohms))
  const normalized = ohms / Math.pow(10, decades)
  let best = series[0] * Math.pow(10, decades)
  let bestDiff = Math.abs(best - ohms)
  for (const v of series) {
    const candidate = v * Math.pow(10, decades)
    const diff = Math.abs(candidate - ohms)
    if (diff < bestDiff) {
      best = candidate
      bestDiff = diff
    }
  }
  return Math.round(best * 100) / 100
}

export function LedCurrentLimitingCalculatorTool() {
  const [settings, set] = useToolSettings('led-current-limiting-calculator', DEFAULTS)
  const [customVf, setCustomVf] = useState('')
  const [result, setResult] = useState<{
    ideal: number
    e12: number
    e24: number
    currentE12: number
    currentE24: number
    powerE12: number
    powerE24: number
    warn: boolean
  } | null>(null)

  const forwardVoltage = useMemo(() => {
    if (settings.color === 'custom') {
      const v = parseFloat(customVf)
      return isNaN(v) ? 0 : v
    }
    return LED_COLORS[settings.color] ?? 2.0
  }, [settings.color, customVf])

  const calculate = useCallback(() => {
    const supply = parseFloat(settings.supply)
    const currentMa = parseFloat(settings.current)
    const series = Math.max(1, Math.floor(Number(settings.series) || 1))
    const parallel = Math.max(1, Math.floor(Number(settings.parallel) || 1))

    if (isNaN(supply) || isNaN(currentMa) || supply <= 0 || currentMa <= 0) {
      toast.error('Enter a positive supply voltage and current.')
      return
    }
    if (forwardVoltage <= 0) {
      toast.error('Enter a valid forward voltage.')
      return
    }

    const totalVf = forwardVoltage * series
    if (totalVf >= supply) {
      toast.error('Total forward voltage must be less than supply voltage.')
      return
    }

    const ideal = (supply - totalVf) / (currentMa / 1000) / parallel
    const e12 = nearestStandard(ideal, E12)
    const e24 = nearestStandard(ideal, E24)
    const currentE12 = ((supply - totalVf) / e12 / parallel) * 1000
    const currentE24 = ((supply - totalVf) / e24 / parallel) * 1000
    const powerE12 = Math.pow(currentE12 / 1000, 2) * e12
    const powerE24 = Math.pow(currentE24 / 1000, 2) * e24
    const warn = powerE12 > 0.25 || powerE24 > 0.25

    setResult({ ideal, e12, e24, currentE12, currentE24, powerE12, powerE24, warn })
  }, [settings, forwardVoltage])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `LED Resistor Mate\nSupply: ${settings.supply} V\nForward voltage: ${forwardVoltage.toFixed(2)} V (x${settings.series} series, ${settings.parallel} parallel)\nDesired current: ${settings.current} mA\nIdeal resistor: ${result.ideal.toFixed(1)} Ω\nE12: ${result.e12} Ω → ${result.currentE12.toFixed(1)} mA, ${result.powerE12.toFixed(3)} W\nE24: ${result.e24} Ω → ${result.currentE24.toFixed(1)} mA, ${result.powerE24.toFixed(3)} W${result.warn ? '\nWarning: power > 0.25 W — use a higher wattage resistor.' : ''}`
    copyWithFeedback(text)
  }, [result, settings, forwardVoltage])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. No data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="led-color">LED color</Label>
        <Select value={settings.color} onValueChange={(v) => set({ color: v })}>
          <SelectTrigger id="led-color" className="min-h-11">
            <span>{settings.color === 'custom' ? 'Custom forward voltage' : settings.color.charAt(0).toUpperCase() + settings.color.slice(1)}</span>
          </SelectTrigger>
        </Select>
        {settings.color === 'custom' && (
          <div className="space-y-2">
            <Label htmlFor="led-vf">Forward voltage (V)</Label>
            <Input id="led-vf" type="number" step="0.1" min="0.1" placeholder="e.g. 3.3" value={customVf} onChange={(e) => setCustomVf(e.target.value)} className="min-h-11" />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="led-supply">Supply voltage (V)</Label>
          <Input id="led-supply" type="number" step="0.1" min="0.1" value={settings.supply} onChange={(e) => set({ supply: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="led-current">Desired current (mA)</Label>
          <Input id="led-current" type="number" step="1" min="1" value={settings.current} onChange={(e) => set({ current: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="led-series">LEDs in series</Label>
          <Input id="led-series" type="number" min="1" step="1" value={Number(settings.series)} onChange={(e) => set({ series: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="led-parallel">Parallel strings</Label>
          <Input id="led-parallel" type="number" min="1" step="1" value={Number(settings.parallel)} onChange={(e) => set({ parallel: Number(e.target.value) })} className="min-h-11" />
        </div>
      </div>

      <Button onClick={calculate} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {result && (
        <div className="space-y-3 rounded-lg border border-border p-4">
          <div className="text-sm text-muted-foreground">Ideal resistor: <span className="font-mono font-semibold text-foreground">{result.ideal.toFixed(1)} Ω</span></div>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-md bg-background p-3">
              <div className="font-medium">E12 closest</div>
              <div className="font-mono text-lg">{result.e12} Ω</div>
              <div className="text-muted-foreground">Current: {result.currentE12.toFixed(1)} mA</div>
              <div className="text-muted-foreground">Power: {result.powerE12.toFixed(3)} W</div>
            </div>
            <div className="rounded-md bg-background p-3">
              <div className="font-medium">E24 closest</div>
              <div className="font-mono text-lg">{result.e24} Ω</div>
              <div className="text-muted-foreground">Current: {result.currentE24.toFixed(1)} mA</div>
              <div className="text-muted-foreground">Power: {result.powerE24.toFixed(3)} W</div>
            </div>
          </div>
          {result.warn && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              Power exceeds 1/4 W — use a 1/2 W or higher wattage resistor.
            </div>
          )}
          <Button variant="outline" size="sm" onClick={copyResult} className="min-h-11">Copy result</Button>
        </div>
      )}
    </div>
  )
}