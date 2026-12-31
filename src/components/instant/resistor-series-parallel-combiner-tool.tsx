'use client'

// Resistor Combiner — combine resistor values in series or parallel
// with worst-case tolerance propagation and color-code rendering.
// All math happens in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Trash2, Plus } from 'lucide-react'

const DEFAULTS = { mode: 'series' as 'series' | 'parallel' }

type Row = { value: string; tolerance: string }

const TOLERANCES = ['0.1', '0.5', '1', '2', '5', '10', '20']

const BAND_COLORS: [string, string][] = [
  ['black', '#000000'], ['brown', '#8B4513'], ['red', '#FF0000'],
  ['orange', '#FF8C00'], ['yellow', '#FFFF00'], ['green', '#008000'],
  ['blue', '#0000FF'], ['violet', '#8A2BE2'], ['gray', '#808080'],
  ['white', '#FFFFFF'],
]

function parseResistor(s: string): number | null {
  const t = s.trim().toLowerCase().replace(/,/g, '')
  if (!t) return null
  const m = t.match(/^(\d+(?:\.\d+)?)([km]?)(?:Ω|ohm|ohms)?$/)
  if (!m) return null
  let v = parseFloat(m[1])
  if (Number.isNaN(v)) return null
  if (m[2] === 'k') v *= 1000
  if (m[2] === 'm') v *= 1e6
  return v
}

function formatOhms(v: number): string {
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)} MΩ`
  if (v >= 1000) return `${(v / 1000).toFixed(2)} kΩ`
  if (v >= 1) return `${v.toFixed(2)} Ω`
  return `${(v * 1000).toFixed(2)} mΩ`
}

function colorCode(value: number): { bands: string[]; label: string } {
  let v = value
  let multiplier = 0
  while (v >= 100 && multiplier < 8) { v /= 10; multiplier++ }
  while (v < 10 && multiplier > 0) { v *= 10; multiplier-- }
  let digit1 = Math.floor(v / 10)
  let digit2 = Math.floor(v % 10)
  if (digit1 > 9) { digit1 = 9 }
  if (digit2 > 9) { digit2 = 9 }
  const d1 = BAND_COLORS[digit1]?.[1] ?? '#000000'
  const d2 = BAND_COLORS[digit2]?.[1] ?? '#000000'
  const mult = BAND_COLORS[multiplier]?.[1] ?? '#000000'
  const tol = '#C0C0C0'
  return { bands: [d1, d2, mult, tol], label: `${digit1}${digit2} × 10^${multiplier} ± 10%` }
}

function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b)
  while (b) { [a, b] = [b, a % b] }
  return a || 1
}

function exactFraction(values: number[]): string {
  const denominators = values.map((v) => Math.round(1e6 / v))
  const lcm = denominators.reduce((acc, d) => (acc * d) / gcd(acc, d), 1)
  const numerator = denominators.reduce((acc, d) => acc + lcm / d, 0)
  const g = gcd(numerator, lcm)
  return `${Math.round(numerator / g)} / ${Math.round(lcm / g)}`
}

export function ResistorSeriesParallelCombinerTool() {
  const [rows, setRows] = useState<Row[]>([
    { value: '1k', tolerance: '5' },
    { value: '2.2k', tolerance: '5' },
    { value: '4.7k', tolerance: '5' },
  ])
  const [settings, set] = useToolSettings('resistor-series-parallel-combiner', DEFAULTS)
  const [result, setResult] = useState<{ nominal: number; min: number; max: number; fraction?: string } | null>(null)

  const updateRow = useCallback((i: number, patch: Partial<Row>) => {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }, [])

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, { value: '', tolerance: '5' }])
  }, [])

  const removeRow = useCallback((i: number) => {
    setRows((prev) => (prev.length <= 2 ? prev : prev.filter((_, idx) => idx !== i)))
  }, [])

  const run = useCallback(() => {
    const parsed = rows.map((r) => ({ value: parseResistor(r.value), tol: parseFloat(r.tolerance) }))
    const invalid = parsed.some((p) => p.value === null || p.value <= 0)
    if (invalid) { toast.error('Enter valid resistor values — e.g. 1k, 2.2k, 4.7M.'); return }
    const vals = parsed.map((p) => p.value as number)
    const tols = parsed.map((p) => (Number.isFinite(p.tol) ? p.tol : 5))
    let nominal: number
    let min: number
    let max: number
    let fraction: string | undefined
    if (settings.mode === 'series') {
      nominal = vals.reduce((a, b) => a + b, 0)
      min = vals.reduce((a, v, i) => a + v * (1 - tols[i] / 100), 0)
      max = vals.reduce((a, v, i) => a + v * (1 + tols[i] / 100), 0)
    } else {
      nominal = 1 / vals.reduce((a, v) => a + 1 / v, 0)
      const mins = vals.map((v, i) => v * (1 - tols[i] / 100))
      const maxs = vals.map((v, i) => v * (1 + tols[i] / 100))
      min = 1 / maxs.reduce((a, v) => a + 1 / v, 0)
      max = 1 / mins.reduce((a, v) => a + 1 / v, 0)
      fraction = exactFraction(vals)
    }
    setResult({ nominal, min, max, fraction })
  }, [rows, settings.mode])

  const copyResult = useCallback(() => {
    if (!result) return
    const txt = `Nominal: ${formatOhms(result.nominal)}\nMin: ${formatOhms(result.min)}\nMax: ${formatOhms(result.max)}${result.fraction ? `\nExact: ${result.fraction}` : ''}`
    copyWithFeedback(txt)
  }, [result])

  const bands = result ? colorCode(result.nominal) : null

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All resistor math runs in this tab. Nothing is sent anywhere." />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Label htmlFor="mode-select" className="sr-only">Configuration</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'series' | 'parallel' })}>
          <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="series">Series</SelectItem>
            <SelectItem value="parallel">Parallel</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      </div>
      <div className="space-y-2">
        <div className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_120px_44px]">
          <Label className="hidden sm:block">Resistor value</Label>
          <Label className="hidden sm:block">Tolerance %</Label>
          <span className="hidden sm:block" />
        </div>
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1fr_120px_44px]">
            <div>
              <Label htmlFor={`value-${i}`} className="sr-only">Resistor {i + 1} value</Label>
              <Input id={`value-${i}`} value={row.value} onChange={(e) => updateRow(i, { value: e.target.value })} placeholder="e.g. 1k" className="min-h-11" />
            </div>
            <div>
              <Label htmlFor={`tol-${i}`} className="sr-only">Resistor {i + 1} tolerance</Label>
              <Select value={row.tolerance} onValueChange={(v) => updateRow(i, { tolerance: v })}>
                <SelectTrigger id={`tol-${i}`} className="min-h-11 w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TOLERANCES.map((t) => (
                    <SelectItem key={t} value={t}>{t}%</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeRow(i)} aria-label={`Remove resistor ${i + 1}`}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      <Button variant="outline" onClick={addRow} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add resistor
      </Button>
      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <p className="text-sm font-medium">Nominal: <span className="font-mono">{formatOhms(result.nominal)}</span></p>
              <p className="text-sm text-muted-foreground">Worst-case: <span className="font-mono">{formatOhms(result.min)}</span> – <span className="font-mono">{formatOhms(result.max)}</span></p>
              {result.fraction && <p className="text-sm text-muted-foreground">Exact parallel: <span className="font-mono">{result.fraction}</span> (in units of 1 MΩ)</p>}
            </div>
            <Button variant="outline" size="sm" onClick={copyResult} className="min-h-11">Copy</Button>
          </div>
          {bands && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Color code:</span>
              <div className="flex gap-1">
                {bands.bands.map((c, i) => (
                  <div key={i} className="h-6 w-3 rounded-sm border border-border" style={{ backgroundColor: c }} aria-label={`Band ${i + 1}`} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">{bands.label}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
