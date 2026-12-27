'use client'

// Wrench Size Converter — converts between SAE fractional, decimal, metric,
// and Whitworth wrench sizes, with a fastener head fit chart. Everything runs
// locally in this tab using plain browser logic.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// Wrench size data: each entry has fractional (SAE), decimal (inches),
// metric (mm), and Whitworth (BSW) equivalents where applicable.
const WRENCH_SIZES = [
  { frac: '1/4', dec: '0.250', metric: '6.35', whit: '1/8 BSW', hex: '1/4', bolt: '1/4' },
  { frac: '5/16', dec: '0.3125', metric: '7.94', whit: '3/16 BSW', hex: '5/16', bolt: '5/16' },
  { frac: '3/8', dec: '0.375', metric: '9.53', whit: '1/4 BSW', hex: '3/8', bolt: '3/8' },
  { frac: '7/16', dec: '0.4375', metric: '11.11', whit: '5/16 BSW', hex: '7/16', bolt: '7/16' },
  { frac: '1/2', dec: '0.500', metric: '12.70', whit: '3/8 BSW', hex: '1/2', bolt: '1/2' },
  { frac: '9/16', dec: '0.5625', metric: '14.29', whit: '7/16 BSW', hex: '9/16', bolt: '9/16' },
  { frac: '5/8', dec: '0.625', metric: '15.88', whit: '1/2 BSW', hex: '5/8', bolt: '5/8' },
  { frac: '11/16', dec: '0.6875', metric: '17.46', whit: '9/16 BSW', hex: '11/16', bolt: '11/16' },
  { frac: '3/4', dec: '0.750', metric: '19.05', whit: '5/8 BSW', hex: '3/4', bolt: '3/4' },
  { frac: '13/16', dec: '0.8125', metric: '20.64', whit: '11/16 BSW', hex: '13/16', bolt: '13/16' },
  { frac: '7/8', dec: '0.875', metric: '22.23', whit: '3/4 BSW', hex: '7/8', bolt: '7/8' },
  { frac: '15/16', dec: '0.9375', metric: '23.81', whit: '13/16 BSW', hex: '15/16', bolt: '15/16' },
  { frac: '1', dec: '1.000', metric: '25.40', whit: '7/8 BSW', hex: '1', bolt: '1' },
  { frac: '1 1/16', dec: '1.0625', metric: '26.99', whit: '15/16 BSW', hex: '1 1/16', bolt: '1 1/16' },
  { frac: '1 1/8', dec: '1.125', metric: '28.58', whit: '1 BSW', hex: '1 1/8', bolt: '1 1/8' },
  { frac: '1 3/16', dec: '1.1875', metric: '30.16', whit: '1 1/16 BSW', hex: '1 3/16', bolt: '1 3/16' },
  { frac: '1 1/4', dec: '1.250', metric: '31.75', whit: '1 1/8 BSW', hex: '1 1/4', bolt: '1 1/4' },
  { frac: '1 5/16', dec: '1.3125', metric: '33.34', whit: '1 3/16 BSW', hex: '1 5/16', bolt: '1 5/16' },
  { frac: '1 3/8', dec: '1.375', metric: '34.93', whit: '1 1/4 BSW', hex: '1 3/8', bolt: '1 3/8' },
  { frac: '1 7/16', dec: '1.4375', metric: '36.51', whit: '1 5/16 BSW', hex: '1 7/16', bolt: '1 7/16' },
  { frac: '1 1/2', dec: '1.500', metric: '38.10', whit: '1 3/8 BSW', hex: '1 1/2', bolt: '1 1/2' },
  { frac: '1 9/16', dec: '1.5625', metric: '39.69', whit: '1 7/16 BSW', hex: '1 9/16', bolt: '1 9/16' },
  { frac: '1 5/8', dec: '1.625', metric: '41.28', whit: '1 1/2 BSW', hex: '1 5/8', bolt: '1 5/8' },
  { frac: '1 11/16', dec: '1.6875', metric: '42.86', whit: '1 9/16 BSW', hex: '1 11/16', bolt: '1 11/16' },
  { frac: '1 3/4', dec: '1.750', metric: '44.45', whit: '1 5/8 BSW', hex: '1 3/4', bolt: '1 3/4' },
  { frac: '1 13/16', dec: '1.8125', metric: '46.04', whit: '1 11/16 BSW', hex: '1 13/16', bolt: '1 13/16' },
  { frac: '1 7/8', dec: '1.875', metric: '47.63', whit: '1 3/4 BSW', hex: '1 7/8', bolt: '1 7/8' },
  { frac: '1 15/16', dec: '1.9375', metric: '49.21', whit: '1 13/16 BSW', hex: '1 15/16', bolt: '1 15/16' },
  { frac: '2', dec: '2.000', metric: '50.80', whit: '1 7/8 BSW', hex: '2', bolt: '2' },
]

// Metric-only sizes (common in modern fasteners)
const METRIC_ONLY = [
  { frac: '—', dec: '0.236', metric: '6', whit: '—', hex: '6 mm', bolt: 'M6' },
  { frac: '—', dec: '0.276', metric: '7', whit: '—', hex: '7 mm', bolt: 'M7' },
  { frac: '—', dec: '0.315', metric: '8', whit: '—', hex: '8 mm', bolt: 'M8' },
  { frac: '—', dec: '0.354', metric: '9', whit: '—', hex: '9 mm', bolt: 'M9' },
  { frac: '—', dec: '0.394', metric: '10', whit: '—', hex: '10 mm', bolt: 'M10' },
  { frac: '—', dec: '0.433', metric: '11', whit: '—', hex: '11 mm', bolt: 'M11' },
  { frac: '—', dec: '0.472', metric: '12', whit: '—', hex: '12 mm', bolt: 'M12' },
  { frac: '—', dec: '0.512', metric: '13', whit: '—', hex: '13 mm', bolt: 'M13' },
  { frac: '—', dec: '0.551', metric: '14', whit: '—', hex: '14 mm', bolt: 'M14' },
  { frac: '—', dec: '0.591', metric: '15', whit: '—', hex: '15 mm', bolt: 'M15' },
  { frac: '—', dec: '0.630', metric: '16', whit: '—', hex: '16 mm', bolt: 'M16' },
  { frac: '—', dec: '0.669', metric: '17', whit: '—', hex: '17 mm', bolt: 'M17' },
  { frac: '—', dec: '0.709', metric: '18', whit: '—', hex: '18 mm', bolt: 'M18' },
  { frac: '—', dec: '0.748', metric: '19', whit: '—', hex: '19 mm', bolt: 'M19' },
  { frac: '—', dec: '0.787', metric: '20', whit: '—', hex: '20 mm', bolt: 'M20' },
  { frac: '—', dec: '0.827', metric: '21', whit: '—', hex: '21 mm', bolt: 'M21' },
  { frac: '—', dec: '0.866', metric: '22', whit: '—', hex: '22 mm', bolt: 'M22' },
  { frac: '—', dec: '0.906', metric: '23', whit: '—', hex: '23 mm', bolt: 'M23' },
  { frac: '—', dec: '0.945', metric: '24', whit: '—', hex: '24 mm', bolt: 'M24' },
  { frac: '—', dec: '0.984', metric: '25', whit: '—', hex: '25 mm', bolt: 'M25' },
]

const ALL_SIZES = [...WRENCH_SIZES, ...METRIC_ONLY]

const DEFAULTS = { system: 'frac', selected: '1/2' }

export function WrenchSizeConverterTool() {
  const [settings, set] = useToolSettings('wrench-size-converter', DEFAULTS)
  const [result, setResult] = useState<string | null>(null)

  const currentEntry =
    ALL_SIZES.find((s) => {
      if (settings.system === 'frac') return s.frac === settings.selected
      if (settings.system === 'dec') return s.dec === settings.selected
      if (settings.system === 'metric') return s.metric === settings.selected
      return s.whit === settings.selected
    }) || ALL_SIZES[0]

  const handleSystemChange = useCallback(
    (value: string) => {
      const sys = value
      const first = ALL_SIZES.find((s) => {
        if (sys === 'frac') return s.frac !== '—'
        if (sys === 'dec') return s.dec !== '—'
        if (sys === 'metric') return s.metric !== '—'
        return s.whit !== '—'
      })
      set({ system: sys, selected: first ? (sys === 'frac' ? first.frac : sys === 'dec' ? first.dec : sys === 'metric' ? first.metric : first.whit) : '' })
      setResult(null)
    },
    [set]
  )

  const handleSizeChange = useCallback(
    (value: string) => {
      set({ selected: value })
      setResult(null)
    },
    [set]
  )

  const copyResult = useCallback(() => {
    const text = `SAE: ${currentEntry.frac} (${currentEntry.dec} in) → Metric: ${currentEntry.metric} mm → Whitworth: ${currentEntry.whit}`
    copyWithFeedback(text)
    setResult(text)
  }, [currentEntry])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All conversions happen right in this tab — your selections never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="system-select">System</Label>
          <Select value={settings.system} onValueChange={handleSystemChange}>
            <SelectTrigger id="system-select" className="min-h-11">
              <SelectValue placeholder="Choose system" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="frac">SAE Fractional</SelectItem>
              <SelectItem value="dec">SAE Decimal</SelectItem>
              <SelectItem value="metric">Metric</SelectItem>
              <SelectItem value="whit">Whitworth</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="size-select">Size</Label>
          <Select value={settings.selected} onValueChange={handleSizeChange}>
            <SelectTrigger id="size-select" className="min-h-11">
              <SelectValue placeholder="Choose size" />
            </SelectTrigger>
            <SelectContent>
              {ALL_SIZES
                .filter((s) => {
                  if (settings.system === 'frac') return s.frac !== '—'
                  if (settings.system === 'dec') return s.dec !== '—'
                  if (settings.system === 'metric') return s.metric !== '—'
                  return s.whit !== '—'
                })
                .map((s) => (
                  <SelectItem
                    key={settings.system === 'frac' ? s.frac : settings.system === 'dec' ? s.dec : settings.system === 'metric' ? s.metric : s.whit}
                    value={settings.system === 'frac' ? s.frac : settings.system === 'dec' ? s.dec : settings.system === 'metric' ? s.metric : s.whit}
                  >
                    {settings.system === 'frac' ? s.frac : settings.system === 'dec' ? s.dec : settings.system === 'metric' ? s.metric : s.whit}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4">
        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">SAE Fractional</p>
            <p className="font-mono text-lg font-semibold">{currentEntry.frac}</p>
          </div>
          <div>
            <p className="text-muted-foreground">SAE Decimal</p>
            <p className="font-mono text-lg font-semibold">{currentEntry.dec} in</p>
          </div>
          <div>
            <p className="text-muted-foreground">Metric</p>
            <p className="font-mono text-lg font-semibold">{currentEntry.metric} mm</p>
          </div>
          <div>
            <p className="text-muted-foreground">Whitworth</p>
            <p className="font-mono text-lg font-semibold">{currentEntry.whit}</p>
          </div>
        </div>
      </div>

      <Button onClick={copyResult} className="min-h-11 w-full sm:w-auto">
        Copy converted size
      </Button>

      {result && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Copied: {result}
        </p>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Fastener head fit chart</h3>
        <div className="max-h-64 overflow-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-2 text-left font-medium">Wrench size</th>
                <th className="p-2 text-left font-medium">Hex head fits</th>
                <th className="p-2 text-left font-medium">Bolt fits</th>
              </tr>
            </thead>
            <tbody>
              {ALL_SIZES.slice(0, 20).map((s) => (
                <tr key={s.frac} className="border-t">
                  <td className="p-2 font-mono">{s.frac}</td>
                  <td className="p-2">{s.hex}</td>
                  <td className="p-2">{s.bolt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
