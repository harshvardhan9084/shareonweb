'use client'

// Ohm's Law Calculator — solves voltage, current, resistance, and power
// from any two known values. All math happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Quantity = 'voltage' | 'current' | 'resistance' | 'power'

type ResultPair = { value: string; label: string; unit: string }

const QUANTITIES: { id: Quantity; label: string; unit: string; symbol: string }[] = [
  { id: 'voltage', label: 'Voltage', unit: 'V', symbol: 'V' },
  { id: 'current', label: 'Current', unit: 'A', symbol: 'I' },
  { id: 'resistance', label: 'Resistance', unit: 'Ω', symbol: 'R' },
  { id: 'power', label: 'Power', unit: 'W', symbol: 'P' },
]

const PREFIXES: { label: string; factor: number }[] = [
  { label: 'pico (p)', factor: 1e-12 },
  { label: 'nano (n)', factor: 1e-9 },
  { label: 'micro (µ)', factor: 1e-6 },
  { label: 'milli (m)', factor: 1e-3 },
  { label: 'base', factor: 1 },
  { label: 'kilo (k)', factor: 1e3 },
  { label: 'mega (M)', factor: 1e6 },
  { label: 'giga (G)', factor: 1e9 },
]

export function OhmsLawTool() {
  const settings = useToolSettings('sow-ohms-law-settings-v1', {
    q1: 'voltage' as Quantity,
    q2: 'current' as Quantity,
    unit1: 4,
    unit2: 4,
  })

  const [val1, setVal1] = useState('')
  const [val2, setVal2] = useState('')

  const q1 = QUANTITIES.find((q) => q.id === settings.q1) ?? QUANTITIES[0]
  const q2 = QUANTITIES.find((q) => q.id === settings.q2) ?? QUANTITIES[1]

  const result = useMemo<ResultPair[]>(() => {
    const n1 = parseFloat(val1)
    const n2 = parseFloat(val2)
    if (!val1 || !val2 || isNaN(n1) || isNaN(n2)) return []
    if (n1 <= 0 || n2 <= 0) return []

    const f1 = n1 * PREFIXES[settings.unit1].factor
    const f2 = n2 * PREFIXES[settings.unit2].factor

    const known: Record<Quantity, number> = { voltage: 0, current: 0, resistance: 0, power: 0 }
    known[settings.q1] = f1
    known[settings.q2] = f2

    const missing = QUANTITIES.filter((q) => q.id !== settings.q1 && q.id !== settings.q2)
    const results: ResultPair[] = []

    if (settings.q1 === 'voltage' && settings.q2 === 'current') {
      known.resistance = f1 / f2
      known.power = f1 * f2
    } else if (settings.q1 === 'voltage' && settings.q2 === 'resistance') {
      known.current = f1 / f2
      known.power = (f1 * f1) / f2
    } else if (settings.q1 === 'voltage' && settings.q2 === 'power') {
      known.current = f2 / f1
      known.resistance = (f1 * f1) / f2
    } else if (settings.q1 === 'current' && settings.q2 === 'resistance') {
      known.voltage = f1 * f2
      known.power = f1 * f1 * f2
    } else if (settings.q1 === 'current' && settings.q2 === 'power') {
      known.voltage = f2 / f1
      known.resistance = f2 / (f1 * f1)
    } else if (settings.q1 === 'resistance' && settings.q2 === 'power') {
      known.voltage = Math.sqrt(f1 * f2)
      known.current = Math.sqrt(f2 / f1)
    } else if (settings.q1 === 'resistance' && settings.q2 === 'voltage') {
      known.current = f2 / f1
      known.power = (f2 * f2) / f1
    } else if (settings.q1 === 'power' && settings.q2 === 'voltage') {
      known.current = f1 / f2
      known.resistance = (f2 * f2) / f1
    } else if (settings.q1 === 'power' && settings.q2 === 'current') {
      known.voltage = f1 / f2
      known.resistance = f1 / (f2 * f2)
    } else if (settings.q1 === 'power' && settings.q2 === 'resistance') {
      known.voltage = Math.sqrt(f1 * f2)
      known.current = Math.sqrt(f1 / f2)
    } else if (settings.q1 === 'current' && settings.q2 === 'voltage') {
      known.resistance = f2 / f1
      known.power = f1 * f2
    } else if (settings.q1 === 'resistance' && settings.q2 === 'current') {
      known.voltage = f1 * f2
      known.power = f1 * f2 * f2
    }

    for (const q of missing) {
      const v = known[q.id]
      if (isFinite(v) && v > 0) {
        results.push({ value: v.toPrecision(4), label: q.label, unit: q.unit })
      }
    }
    return results
  }, [val1, val2, settings.q1, settings.q2, settings.unit1, settings.unit2])

  const handleQ1Change = useCallback(
    (v: string) => {
      const next = v as Quantity
      if (next === settings.q2) {
        const prevQ2 = settings.q2
        settings.q1 = prevQ2
        settings.q2 = next
      } else {
        settings.q1 = next
      }
    },
    [settings],
  )

  const handleQ2Change = useCallback(
    (v: string) => {
      const next = v as Quantity
      if (next === settings.q1) {
        const prevQ1 = settings.q1
        settings.q2 = prevQ1
        settings.q1 = next
      } else {
        settings.q2 = next
      }
    },
    [settings],
  )

  const clearAll = useCallback(() => {
    setVal1('')
    setVal2('')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations run in this tab. Nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="q1">First known value</Label>
          <Select value={settings.q1} onValueChange={handleQ1Change}>
            <SelectTrigger id="q1" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUANTITIES.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  {q.label} ({q.symbol})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Input
              type="number"
              min="0"
              step="any"
              placeholder="Value"
              value={val1}
              onChange={(e) => setVal1(e.target.value)}
              className="min-h-11 flex-1"
              aria-label={`${q1.label} value`}
            />
            <Select value={String(settings.unit1)} onValueChange={(v) => (settings.unit1 = Number(v))}>
              <SelectTrigger className="w-28 min-h-11" aria-label={`${q1.label} unit`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PREFIXES.map((p, i) => (
                  <SelectItem key={i} value={String(i)}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="q2">Second known value</Label>
          <Select value={settings.q2} onValueChange={handleQ2Change}>
            <SelectTrigger id="q2" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUANTITIES.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  {q.label} ({q.symbol})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Input
              type="number"
              min="0"
              step="any"
              placeholder="Value"
              value={val2}
              onChange={(e) => setVal2(e.target.value)}
              className="min-h-11 flex-1"
              aria-label={`${q2.label} value`}
            />
            <Select value={String(settings.unit2)} onValueChange={(v) => (settings.unit2 = Number(v))}>
              <SelectTrigger className="w-28 min-h-11" aria-label={`${q2.label} unit`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PREFIXES.map((p, i) => (
                  <SelectItem key={i} value={String(i)}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {(!val1 || !val2 || isNaN(parseFloat(val1)) || isNaN(parseFloat(val2)) || parseFloat(val1) <= 0 || parseFloat(val2) <= 0) && (val1 !== '' || val2 !== '') && (
        <p className="text-sm text-destructive" role="alert">
          Please enter two positive numbers.
        </p>
      )}

      <Button variant="outline" onClick={clearAll} className="min-h-11">
        <Trash2 className="mr-2 h-4 w-4" />
        Clear
      </Button>

      {result.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Results</h3>
          {result.map((r) => (
            <div key={r.label} className="flex items-center gap-2">
              <div className="flex-1 rounded-md border bg-background p-3">
                <div className="text-xs text-muted-foreground">{r.label}</div>
                <div className="text-lg font-semibold">
                  {r.value} {r.unit}
                </div>
              </div>
              <Button
                variant="outline"
                size="icon"
                className="min-h-11 min-w-11"
                onClick={() => copyWithFeedback(`${r.label}: ${r.value} ${r.unit}`)}
                aria-label={`Copy ${r.label} result`}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
