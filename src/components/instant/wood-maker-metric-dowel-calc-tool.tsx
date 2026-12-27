'use client'

// Woodworking Metric Converter — converts imperial fractions to millimeters,
// shows a dual-scale ruler, and calculates board foot volume. All math runs
// in this tab; nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const FRACTIONS = [
  { label: '1/16', mm: 1.5875 },
  { label: '1/8', mm: 3.175 },
  { label: '3/16', mm: 4.7625 },
  { label: '1/4', mm: 6.35 },
  { label: '5/16', mm: 7.9375 },
  { label: '3/8', mm: 9.525 },
  { label: '7/16', mm: 11.1125 },
  { label: '1/2', mm: 12.7 },
  { label: '9/16', mm: 14.2875 },
  { label: '5/8', mm: 15.875 },
  { label: '11/16', mm: 17.4625 },
  { label: '3/4', mm: 19.05 },
  { label: '13/16', mm: 20.6375 },
  { label: '7/8', mm: 22.225 },
  { label: '15/16', mm: 23.8125 },
  { label: '1', mm: 25.4 },
]

const DEFAULTS = { unit: 'inch' }

function parseFractionToInches(input: string): number | null {
  const trimmed = input.trim().replace(/\s+/g, ' ')
  if (!trimmed) return null
  const mixed = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) {
    const whole = parseInt(mixed[1], 10)
    const num = parseInt(mixed[2], 10)
    const den = parseInt(mixed[3], 10)
    if (!den) return null
    return whole + num / den
  }
  const simple = trimmed.match(/^(\d+)\/(\d+)$/)
  if (simple) {
    const num = parseInt(simple[1], 10)
    const den = parseInt(simple[2], 10)
    if (!den) return null
    return num / den
  }
  const decimal = parseFloat(trimmed)
  if (!Number.isNaN(decimal) && decimal > 0) return decimal
  return null
}

export function WoodMakerMetricDowelCalcTool() {
  const [settings, set] = useToolSettings('wood-maker-metric-dowel-calc', DEFAULTS)
  const [fractionInput, setFractionInput] = useState('')
  const [selectedFraction, setSelectedFraction] = useState('3/8')
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [thickness, setThickness] = useState('')

  const mmResult = useMemo(() => {
    if (!fractionInput) return null
    const inches = parseFractionToInches(fractionInput)
    if (inches === null) return null
    return inches * 25.4
  }, [fractionInput])

  const boardFeet = useMemo(() => {
    const l = parseFloat(length)
    const w = parseFloat(width)
    const t = parseFloat(thickness)
    if (Number.isNaN(l) || Number.isNaN(w) || Number.isNaN(t)) return null
    if (l <= 0 || w <= 0 || t <= 0) return null
    return settings.unit === 'inch' ? (l * w * t) / 144 : (l * w * t) / 1000000 * 423.776
  }, [length, width, thickness, settings.unit])

  const handleFractionTap = useCallback((label: string, mm: number) => {
    setSelectedFraction(label)
    setFractionInput(label)
    copyWithFeedback(`${label} = ${mm.toFixed(2)} mm`)
  }, [])

  const handleConvert = useCallback(() => {
    if (!fractionInput) {
      toast.error('Enter a fraction or decimal inches first.')
      return
    }
    if (mmResult === null) {
      toast.error('That does not look like a valid size.')
      return
    }
    copyWithFeedback(`${fractionInput} = ${mmResult.toFixed(2)} mm`)
  }, [fractionInput, mmResult])

  const handleBoardFeet = useCallback(() => {
    if (boardFeet === null) {
      toast.error('Enter positive numbers for length, width, and thickness.')
      return
    }
    copyWithFeedback(`${boardFeet.toFixed(2)} board feet`)
  }, [boardFeet])

  const rulerMarks = useMemo(() => {
    const marks: { mm: number; label: string }[] = []
    for (let i = 1; i <= 12; i += 1) {
      marks.push({ mm: i * 25.4, label: `${i}"` })
    }
    return marks
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This converter runs entirely on this device — no measurements are sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit system for board foot inputs</Label>
        <Select
          value={settings.unit}
          onValueChange={(v: string) => set({ unit: v })}
        >
          <SelectTrigger id="unit-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Choose units" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="inch">Inches</SelectItem>
            <SelectItem value="metric">Millimeters</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <section aria-labelledby="fraction-heading" className="space-y-3">
        <h2 id="fraction-heading" className="text-lg font-semibold">Fraction to Millimeter</h2>
        <div className="flex flex-wrap gap-2">
          {FRACTIONS.map((f) => (
            <Button
              key={f.label}
              variant={selectedFraction === f.label ? 'default' : 'outline'}
              size="sm"
              className="min-h-11"
              onClick={() => handleFractionTap(f.label, f.mm)}
            >
              {f.label}"
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label htmlFor="fraction-input">Custom fraction or decimal inches</Label>
            <Input
              id="fraction-input"
              value={fractionInput}
              onChange={(e) => setFractionInput(e.target.value)}
              placeholder="e.g. 3/8 or 0.375"
              className="min-h-11"
            />
          </div>
          <Button onClick={handleConvert} className="min-h-11">Convert to mm</Button>
        </div>
        {mmResult !== null && (
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {fractionInput} = <span className="font-mono text-foreground">{mmResult.toFixed(2)} mm</span>
          </p>
        )}
      </section>

      <section aria-labelledby="ruler-heading" className="space-y-3">
        <h2 id="ruler-heading" className="text-lg font-semibold">Visual Ruler</h2>
        <div className="overflow-x-auto rounded-md border border-border p-4">
          <div className="flex items-end gap-1 min-w-[600px]">
            {rulerMarks.map((mark) => (
              <div key={mark.mm} className="flex flex-col items-center">
                <div className="h-8 w-px bg-foreground" />
                <span className="mt-1 text-[10px] text-muted-foreground">{mark.label}</span>
                <span className="text-[10px] text-muted-foreground">{mark.mm.toFixed(0)} mm</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Each inch is 25.4 mm. The marks show imperial inches on top and metric millimeters below.
          </p>
        </div>
      </section>

      <section aria-labelledby="boardfeet-heading" className="space-y-3">
        <h2 id="boardfeet-heading" className="text-lg font-semibold">Board Foot Volume</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="length">Length ({settings.unit === 'inch' ? 'in' : 'mm'})</Label>
            <Input id="length" type="number" min="0" step="0.01" value={length} onChange={(e) => setLength(e.target.value)} placeholder="0" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="width">Width ({settings.unit === 'inch' ? 'in' : 'mm'})</Label>
            <Input id="width" type="number" min="0" step="0.01" value={width} onChange={(e) => setWidth(e.target.value)} placeholder="0" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="thickness">Thickness ({settings.unit === 'inch' ? 'in' : 'mm'})</Label>
            <Input id="thickness" type="number" min="0" step="0.01" value={thickness} onChange={(e) => setThickness(e.target.value)} placeholder="0" className="min-h-11" />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button onClick={handleBoardFeet} className="min-h-11">Calculate Board Feet</Button>
          {boardFeet !== null && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Volume = <span className="font-mono text-foreground">{boardFeet.toFixed(2)} board ft</span>
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
