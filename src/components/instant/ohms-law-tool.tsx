'use client'

// Ohm's Law Calculator — solves for voltage, current, resistance, and power
// from any two known values. All math happens in the browser via plain JS.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Calculator, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fieldA: 'voltage' as 'voltage' | 'current' | 'resistance' | 'power', fieldB: 'current' as 'voltage' | 'current' | 'resistance' | 'power' }

const FIELDS = [
  { key: 'voltage', label: 'Voltage (V)', unit: 'V' },
  { key: 'current', label: 'Current (A)', unit: 'A' },
  { key: 'resistance', label: 'Resistance (Ω)', unit: 'Ω' },
  { key: 'power', label: 'Power (W)', unit: 'W' },
] as const

type FieldKey = typeof FIELDS[number]['key']

function solve(fieldA: FieldKey, fieldB: FieldKey, a: number, b: number): Record<FieldKey, number> | null {
  const has = (f: FieldKey) => f === fieldA || f === fieldB
  const get = (f: FieldKey) => (f === fieldA ? a : b)
  const v = has('voltage') ? get('voltage') : null
  const i = has('current') ? get('current') : null
  const r = has('resistance') ? get('resistance') : null
  const p = has('power') ? get('power') : null

  if (v !== null && i !== null) return { voltage: v, current: i, resistance: v / i, power: v * i }
  if (v !== null && r !== null) return { voltage: v, current: v / r, resistance: r, power: (v * v) / r }
  if (v !== null && p !== null) return { voltage: v, current: p / v, resistance: (v * v) / p, power: p }
  if (i !== null && r !== null) return { voltage: i * r, current: i, resistance: r, power: i * i * r }
  if (i !== null && p !== null) return { voltage: p / i, current: i, resistance: p / (i * i), power: p }
  if (r !== null && p !== null) return { voltage: Math.sqrt(p * r), current: Math.sqrt(p / r), resistance: r, power: p }
  return null
}

export function OhmsLawTool() {
  const [values, setValues] = useState<Record<string, string>>({ voltage: '', current: '', resistance: '', power: '' })
  const [result, setResult] = useState<Record<FieldKey, number> | null>(null)
  const [settings, set] = useToolSettings('ohms-law', DEFAULTS)

  const run = useCallback(() => {
    const a = parseFloat(values[settings.fieldA])
    const b = parseFloat(values[settings.fieldB])
    if (isNaN(a) || isNaN(b) || a <= 0 || b <= 0) {
      toast.error('Enter two positive numbers.')
      return
    }
    if (!isFinite(a) || !isFinite(b)) {
      toast.error('Values are too large.')
      return
    }
    const solved = solve(settings.fieldA, settings.fieldB, a, b)
    if (solved) setResult(solved)
  }, [values, settings])

  const setValue = useCallback((key: string, val: string) => {
    setValues((prev) => ({ ...prev, [key]: val }))
  }, [])

  const formatResult = useCallback(() => {
    if (!result) return ''
    return `Voltage: ${result.voltage.toFixed(3)} V\nCurrent: ${result.current.toFixed(3)} A\nResistance: ${result.resistance.toFixed(3)} Ω\nPower: ${result.power.toFixed(3)} W`
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen on this device. Your values never leave this tab." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="field-a">First known value</Label>
          <Select value={settings.fieldA} onValueChange={(v) => set({ fieldA: v as FieldKey })}>
            <SelectTrigger id="field-a" className="min-h-11">
              <span>{FIELDS.find((f) => f.key === settings.fieldA)?.label}</span>
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {FIELDS.map((f) => (
              <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
            ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            min="0"
            step="any"
            placeholder="0"
            value={values[settings.fieldA]}
            onChange={(e) => setValue(settings.fieldA, e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="field-b">Second known value</Label>
          <Select value={settings.fieldB} onValueChange={(v) => set({ fieldB: v as FieldKey })}>
            <SelectTrigger id="field-b" className="min-h-11">
              <span>{FIELDS.find((f) => f.key === settings.fieldB)?.label}</span>
            </SelectTrigger>
            <SelectContent className="max-h-64">
            {FIELDS.map((f) => (
              <SelectItem key={f.key} value={f.key}>{f.label}</SelectItem>
            ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            min="0"
            step="any"
            placeholder="0"
            value={values[settings.fieldB]}
            onChange={(e) => setValue(settings.fieldB, e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          <Calculator className="mr-2 h-4 w-4" /> Calculate
        </Button>
        <TwoStepClear
          question="Clear all values and result?"
          onErase={() => { setValues({ voltage: '', current: '', resistance: '', power: '' }); setResult(null) }}
        />
      </div>

      {result && (
        <div className="rounded-md border bg-background p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-medium">Solution</h3>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(formatResult())}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key} className="flex justify-between rounded border px-3 py-2">
                <span className="text-muted-foreground">{f.label}</span>
                <span className="font-mono font-medium">{result[f.key].toFixed(3)} {f.unit}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}