'use client'

// Pressure Converter — converts between bar, PSI, pascal, atmosphere and torr
// entirely on-device with plain math. No data leaves this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'bar' }

const UNITS = {
  bar: { label: 'Bar', toPascal: 100000 },
  psi: { label: 'PSI', toPascal: 6894.757 },
  pascal: { label: 'Pascal', toPascal: 1 },
  atm: { label: 'Atmosphere', toPascal: 101325 },
  torr: { label: 'Torr', toPascal: 133.322 },
} as const

export function UnitPressureTool() {
  const [value, setValue] = useState('')
  const [results, setResults] = useState<Partial<Record<keyof typeof UNITS, string>> | null>(null)
  const [settings, set] = useToolSettings('unit-pressure', DEFAULTS)

  const convert = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Enter a number to convert.')
      setResults(null)
      return
    }
    const num = Number(trimmed)
    if (!Number.isFinite(num) || num < 0) {
      toast.error('Enter a positive number to convert.')
      setResults(null)
      return
    }
    const pascals = num * UNITS[settings.unit].toPascal
    const next: Partial<Record<keyof typeof UNITS, string>> = {}
    for (const key of Object.keys(UNITS) as Array<keyof typeof UNITS>) {
      next[key] = (pascals / UNITS[key].toPascal).toLocaleString('en-US', { maximumFractionDigits: 6 })
    }
    setResults(next)
  }, [value, settings.unit])

  useRunShortcut(convert)

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Conversions happen locally in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="pressure-value">Value</Label>
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 1.5"
          id="pressure-value"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="pressure-unit">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v as keyof typeof UNITS })}>
          <SelectTrigger id="pressure-unit" className="min-h-11 w-full">
            <span>{UNITS[settings.unit].label}</span>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(UNITS) as Array<keyof typeof UNITS>).map((key) => (
              <SelectItem key={key} value={key}>{UNITS[key].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={convert} className="min-h-11 w-full sm:w-auto">Convert</Button>
      {results && (
        <div className="space-y-2">
          {(Object.keys(UNITS) as Array<keyof typeof UNITS>).map((key) => (
            results[key] !== undefined && (
              <div key={key} className="flex items-center gap-2 rounded-md border bg-background p-3">
                <div className="flex-1">
                  <div className="text-sm font-medium">{UNITS[key].label}</div>
                  <div className="text-sm text-muted-foreground break-all">{results[key]}</div>
                </div>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(results[key] as string)}>Copy</Button>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  )
}
