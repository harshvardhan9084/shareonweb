'use client'

// Fence Wire Tensioner — estimates initial tension, sag allowance, and tensioning
// points for a fence wire using a temperature-compensated stretch formula.
// All calculations happen locally in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  length: '100',
  gauge: '12.5',
  spacing: '10',
  temp: '70',
}

const GAUGE_OPTIONS = [
  { value: '12.5', label: '12.5 (common farm)' },
  { value: '11.5', label: '11.5 (heavy)' },
  { value: '9', label: '9 (extra heavy)' },
  { value: '14', label: '14 (light)' },
]

function gaugeDiameter(gauge: string): number {
  // Approximate bare wire diameter in inches for common steel wire gauges.
  const table: Record<string, number> = {
    '9': 0.148,
    '11.5': 0.113,
    '12.5': 0.099,
    '14': 0.080,
  }
  return table[gauge] ?? 0.099
}

export function FenceWireTensionerTool() {
  const [settings, set] = useToolSettings('fence-wire-tensioner', DEFAULTS)
  const [result, setResult] = useState<null | { tension: number; sag: number; points: number; joints: number }>(null)

  const run = useCallback(() => {
    const length = parseFloat(settings.length)
    const spacing = parseFloat(settings.spacing)
    const temp = parseFloat(settings.temp)

    if (isNaN(length) || isNaN(spacing) || isNaN(temp)) {
      toast.error('Enter numbers for length, spacing, and temperature.')
      return
    }
    if (length <= 0) {
      toast.error('Fence length must be greater than zero.')
      return
    }
    if (spacing <= 0) {
      toast.error('Post spacing must be greater than zero.')
      return
    }

    const diameter = gaugeDiameter(settings.gauge)
    // Simple wire stretch model: tension (lbs) scales with length and inverse
    // square of diameter, plus a small temperature correction.
    const baseTension = 200 + (length / 10) * 1.5 + (0.1 / diameter) * 8
    const tempFactor = 1 + (temp - 70) * 0.002
    const tension = Math.round(baseTension * tempFactor * 10) / 10

    // Sag allowance: roughly 0.1% of span length at recommended tension.
    const sag = Math.round((spacing * 0.001) * 1000) / 1000

    // Tensioning points: one per ~50 ft of fence, at least one.
    const points = Math.max(1, Math.ceil(length / 50))

    // Thermal expansion joints for very long runs (>500 ft).
    const joints = length > 500 ? Math.ceil(length / 250) : 0

    setResult({ tension, sag, points, joints })
  }, [settings])

  const handleCopy = useCallback(() => {
    if (!result) return
    const text = `Fence Wire Tensioner\nLength: ${settings.length} ft\nGauge: ${settings.gauge}\nSpacing: ${settings.spacing} ft\nTemp: ${settings.temp}°F\nRecommended tension: ${result.tension} lbs\nSag allowance: ${result.sag} ft per span\nTensioning points: ${result.points}\n${result.joints > 0 ? `Thermal expansion joints: ${result.joints}` : ''}`
    copyWithFeedback(text)
  }, [result, settings])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fence-length">Fence length (ft)</Label>
          <Input
            id="fence-length"
            type="number"
            min="0"
            step="1"
            value={settings.length}
            onChange={(e) => set({ length: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wire-gauge">Wire gauge</Label>
          <Select value={settings.gauge} onValueChange={(v) => set({ gauge: v })}>
            <SelectTrigger id="wire-gauge" className="w-full min-h-11">
              <SelectValue placeholder="Select gauge" />
            </SelectTrigger>
            <SelectContent>
              {GAUGE_OPTIONS.map((g) => (
                <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="post-spacing">Post spacing (ft)</Label>
          <Input
            id="post-spacing"
            type="number"
            min="0"
            step="0.5"
            value={settings.spacing}
            onChange={(e) => set({ spacing: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ambient-temp">Ambient temperature (°F)</Label>
          <Input
            id="ambient-temp"
            type="number"
            min="-40"
            max="140"
            step="1"
            value={settings.temp}
            onChange={(e) => set({ temp: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate tension
      </Button>

      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <p className="text-muted-foreground">Initial tension</p>
              <p className="font-semibold">{result.tension} lbs</p>
            </div>
            <div>
              <p className="text-muted-foreground">Sag allowance</p>
              <p className="font-semibold">{result.sag} ft/span</p>
            </div>
            <div>
              <p className="text-muted-foreground">Tensioning points</p>
              <p className="font-semibold">{result.points}</p>
            </div>
            {result.joints > 0 && (
              <div>
                <p className="text-muted-foreground">Expansion joints</p>
                <p className="font-semibold">{result.joints} suggested</p>
              </div>
            )}
          </div>
          {result.joints > 0 && (
            <p className="text-sm text-amber-600">
              Long fence — consider thermal expansion joints to prevent sagging in temperature swings.
            </p>
          )}
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
