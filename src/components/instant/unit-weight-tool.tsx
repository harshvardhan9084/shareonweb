'use client'

// Weight Converter — converts between kg, lb, oz, g, stone, and more instantly
// as you type. All math happens locally in the browser; nothing leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = [
  { id: 'kg', label: 'Kilograms (kg)', toKg: 1 },
  { id: 'g', label: 'Grams (g)', toKg: 0.001 },
  { id: 'lb', label: 'Pounds (lb)', toKg: 0.45359237 },
  { id: 'oz', label: 'Ounces (oz)', toKg: 0.028349523125 },
  { id: 'st', label: 'Stone (st)', toKg: 6.35029318 },
  { id: 'mg', label: 'Milligrams (mg)', toKg: 0.000001 },
  { id: 't', label: 'Metric tons (t)', toKg: 1000 },
  { id: 'us-ton', label: 'US tons', toKg: 907.18474 },
] as const

export function UnitWeightTool() {
  const [value, setValue] = useState('1')
  const [fromUnit, setFromUnit] = useState('kg')
  const [toUnit, setToUnit] = useState('lb')
  const [settings, setSettings] = useToolSettings('unit-weight', { precision: 4 })

  const parsed = useMemo(() => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const n = Number(trimmed)
    return Number.isFinite(n) ? n : null
  }, [value])

  const results = useMemo(() => {
    if (parsed === null) return []
    const from = UNITS.find(u => u.id === fromUnit)!
    const kg = parsed * from.toKg
    return UNITS.map(u => ({
      unit: u,
      value: kg / u.toKg,
    }))
  }, [parsed, fromUnit])

  const convert = useCallback(() => {
    if (parsed === null) {
      toast.error('Enter a valid number first.')
      return
    }
    const from = UNITS.find(u => u.id === fromUnit)!
    const to = UNITS.find(u => u.id === toUnit)!
    const kg = parsed * from.toKg
    const result = kg / to.toKg
    const text = `${result.toFixed(settings.precision)} ${to.label}`
    copyWithFeedback(text)
  }, [parsed, fromUnit, toUnit, settings.precision])

  const download = useCallback(() => {
    if (parsed === null) {
      toast.error('Enter a valid number first.')
      return
    }
    const header = `Weight conversion for ${value} ${fromUnit}`
    const lines = results.map(r => `${r.unit.label}: ${r.value.toFixed(settings.precision)}`)
    const csv = [header, ...lines].join('\n')
    const blob = new Blob([csv], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`weight-conversion-${value}${fromUnit}.txt`))
  }, [parsed, value, fromUnit, results, settings.precision])

  const clear = useCallback(() => {
    setValue('')
    setFromUnit('kg')
    setToUnit('lb')
  }, [])

  const swap = useCallback(() => {
    setFromUnit(toUnit)
    setToUnit(fromUnit)
  }, [fromUnit, toUnit])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="weight-value">Value</Label>
        <Input
          id="weight-value"
          type="number"
          inputMode="decimal"
          placeholder="Enter a weight…"
          value={value}
          onChange={e => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="from-unit">From</Label>
          <Select value={fromUnit} onValueChange={setFromUnit}>
            <SelectTrigger id="from-unit" className="min-h-11">
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="to-unit">To</Label>
          <Select value={toUnit} onValueChange={setToUnit}>
            <SelectTrigger id="to-unit" className="min-h-11">
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={swap} variant="outline" className="min-h-11">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Swap
        </Button>
        <Button onClick={convert} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" />
          Copy Result
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download Table
        </Button>
        <Button onClick={clear} variant="ghost" className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {parsed !== null && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">All conversions</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {results.map(r => (
              <div
                key={r.unit.id}
                className="flex items-center justify-between rounded-md border bg-background p-3"
              >
                <span className="text-sm text-muted-foreground">{r.unit.label}</span>
                <span className="font-mono text-sm">{r.value.toFixed(settings.precision)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
