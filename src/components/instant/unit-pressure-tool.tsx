'use client'

// Pressure Converter — converts between bar, PSI, pascal, atmosphere, and torr
// entirely in the browser. No server calls, no data leaves this tab.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = [
  { value: 'bar', label: 'Bar' },
  { value: 'psi', label: 'PSI' },
  { value: 'pa', label: 'Pascal' },
  { value: 'atm', label: 'Atmosphere' },
  { value: 'torr', label: 'Torr' },
] as const

type Unit = (typeof UNITS)[number]['value']

// Conversion factors to pascal (base unit)
const TO_PASCAL: Record<Unit, number> = {
  bar: 100000,
  psi: 6894.757,
  pa: 1,
  atm: 101325,
  torr: 133.322,
}

// Pascal to each unit
const FROM_PASCAL: Record<Unit, number> = {
  bar: 1 / 100000,
  psi: 1 / 6894.757,
  pa: 1,
  atm: 1 / 101325,
  torr: 1 / 133.322,
}

export function UnitPressureTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<Unit>('bar')
  const settings = useToolSettings('sow-unit-pressure-settings-v1', { unit: 'bar' as Unit })

  const numberValue = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return null
    const n = Number(trimmed)
    if (Number.isNaN(n)) return null
    return n
  }, [value])

  const results = useMemo(() => {
    if (numberValue === null) return null
    const pascals = numberValue * TO_PASCAL[unit]
    const out: Record<Unit, string> = { bar: '', psi: '', pa: '', atm: '', torr: '' }
    ;(Object.keys(FROM_PASCAL) as Unit[]).forEach((u) => {
      const converted = pascals * FROM_PASCAL[u]
      out[u] = converted.toLocaleString(undefined, {
        maximumFractionDigits: 6,
        useGrouping: true,
      })
    })
    return out
  }, [numberValue, unit])

  const handleUnitChange = useCallback(
    (u: Unit) => {
      setUnit(u)
      settings.unit = u
    },
    [settings],
  )

  const handleClear = useCallback(() => {
    setValue('')
    toast.info('Cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="pressure-value">Value</Label>
        <div className="flex gap-2">
          <Input
            id="pressure-value"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 2.5"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11 flex-1"
          />
          <Select value={unit} onValueChange={handleUnitChange}>
            {UNITS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" onClick={handleClear} className="min-h-11 flex-1">
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {results ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Results</span>
          </div>
          {UNITS.filter((u) => u.value !== unit).map((u) => (
            <div key={u.value} className="flex items-center gap-2">
              <div className="flex-1 rounded-md border bg-background p-3">
                <div className="text-xs font-medium text-muted-foreground">{u.label}</div>
                <div className="text-sm font-mono break-all">{results[u.value]}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                aria-label={`Copy ${u.label} result`}
                onClick={() => copyWithFeedback(results[u.value])}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          {value && numberValue === null
            ? 'Enter a valid number to see conversions.'
            : 'Enter a value to see live conversions.'}
        </div>
      )}
    </div>
  )
}
