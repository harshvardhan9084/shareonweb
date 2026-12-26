'use client'

// Power Converter — converts between watts, kilowatts, horsepower and BTU/h
// using fixed conversion factors. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = {
  W: 'Watts (W)',
  kW: 'Kilowatts (kW)',
  hp: 'Horsepower (hp)',
  BTU: 'BTU/h',
} as const

type UnitKey = keyof typeof UNITS

// All conversions go through watts as the base.
const TO_WATTS: Record<UnitKey, number> = {
  W: 1,
  kW: 1000,
  hp: 745.699872,
  BTU: 0.29307107,
}

const FACTORS: Record<UnitKey, number> = {
  W: 1,
  kW: 0.001,
  hp: 1 / 745.699872,
  BTU: 1 / 0.29307107,
}

export function UnitPowerTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<UnitKey>('W')
  const settings = useToolSettings('sow-unit-power-settings-v1', { unit: 'W' as UnitKey })

  const parsed = useMemo(() => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const n = Number(trimmed)
    if (!Number.isFinite(n)) return null
    return n
  }, [value])

  const watts = useMemo(() => {
    if (parsed === null) return null
    return parsed * TO_WATTS[unit]
  }, [parsed, unit])

  const results = useMemo(() => {
    if (watts === null) return null
    const out = {} as Record<UnitKey, string>
    ;(Object.keys(UNITS) as UnitKey[]).forEach((key) => {
      const val = watts * FACTORS[key]
      out[key] = Number.isFinite(val) && Math.abs(val) >= 1e15
        ? val.toExponential(4)
        : val.toLocaleString(undefined, { maximumFractionDigits: 4 })
    })
    return out
  }, [watts])

  const run = useCallback(() => {
    if (parsed === null) {
      toast.error('Enter a valid number first.')
      return
    }
    if (parsed < 0) {
      toast.error('Power can\'t be negative.')
      return
    }
    if (parsed > 1e12) {
      toast.error('Value is too large.')
      return
    }
    settings.set({ unit })
  }, [parsed, unit, settings])

  const copyResult = useCallback((key: UnitKey) => {
    if (!results) return
    copyWithFeedback(`${results[key]} ${key}`)
  }, [results])

  const downloadAll = useCallback(() => {
    if (!results || parsed === null) return
    const lines = (Object.keys(UNITS) as UnitKey[]).map(
      (key) => `${UNITS[key]}: ${results[key]}`
    )
    const blob = new Blob([`Power: ${value} ${UNITS[unit]}\n` + lines.join('\n')], {
      type: 'text/plain',
    })
    downloadBlob(blob, safeFilename('power-conversion.txt'))
  }, [results, parsed, value, unit])

  const clear = useCallback(() => {
    setValue('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <div className="space-y-2">
          <Label htmlFor="power-value">Value</Label>
          <Input
            id="power-value"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="e.g. 750"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="power-unit">Input unit</Label>
          <Select value={unit} onValueChange={(v) => setUnit(v as UnitKey)}>
            {(Object.keys(UNITS) as UnitKey[]).map((key) => (
              <option key={key} value={key}>{UNITS[key]}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Convert</Button>
        <Button variant="outline" onClick={clear} className="min-h-11" aria-label="Clear input">
          <Trash2 className="size-4" />
          Clear
        </Button>
      </div>

      {results && (
        <div className="space-y-2">
          {(Object.keys(UNITS) as UnitKey[]).map((key) => (
            <div key={key} className="flex items-center gap-2">
              <div className="flex-1 rounded-md border bg-background p-3">
                <div className="text-xs text-muted-foreground">{UNITS[key]}</div>
                <div className="text-sm font-medium break-all">{results[key]}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyResult(key)}
                aria-label={`Copy ${UNITS[key]}`}
              >
                <Copy className="size-4" />
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button variant="outline" onClick={downloadAll} className="min-h-11">
              <Download className="size-4" />
              Download all
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
