'use client'

// Energy Converter — converts between joules, calories, kWh, and BTU
// entirely in the browser. No network requests; all math happens locally.

import { useCallback, useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS = [
  { id: 'j', label: 'Joules', toJoules: 1 },
  { id: 'cal', label: 'Calories', toJoules: 4.184 },
  { id: 'kwh', label: 'Kilowatt-hours', toJoules: 3_600_000 },
  { id: 'btu', label: 'BTU', toJoules: 1055.06 },
] as const

type UnitId = (typeof UNITS)[number]['id']

const FORMATTER = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 10,
})

function formatValue(v: number): string {
  if (!Number.isFinite(v)) return '—'
  if (v === 0) return '0'
  if (Math.abs(v) >= 1e9 || Math.abs(v) < 1e-6) {
    return v.toExponential(4)
  }
  return FORMATTER.format(v)
}

export function UnitEnergyTool() {
  const [value, setValue] = useState('')
  const [fromUnit, setFromUnit] = useState<UnitId>('j')
  const settings = useToolSettings('sow-unit-energy-settings-v1', {
    fromUnit: 'j' as UnitId,
  })

  const fromUnitKey = settings.fromUnit ?? fromUnit

  const results = useMemo(() => {
    const parsed = Number(value)
    const trimmed = value.trim()
    if (trimmed === '' || !Number.isFinite(parsed)) return null
    const from = UNITS.find((u) => u.id === fromUnitKey)
    if (!from) return null
    const joules = parsed * from.toJoules
    return UNITS.map((u) => ({
      unit: u,
      value: joules / u.toJoules,
    }))
  }, [value, fromUnitKey])

  const handleUnitChange = useCallback(
    (next: string) => {
      const id = next as UnitId
      setFromUnit(id)
      settings.set({ ...settings, fromUnit: id })
    },
    [settings],
  )

  const handleCopy = useCallback(
    (text: string, label: string) => {
      if (!text || text === '—') {
        toast.error('No valid result to copy yet.')
        return
      }
      copyWithFeedback(text)
      toast.success(`${label} copied.`)
    },
    [],
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="energy-value">Amount</Label>
        <Input
          id="energy-value"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 1000"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="energy-unit">Unit</Label>
        <Select
          id="energy-unit"
          value={fromUnitKey}
          onValueChange={handleUnitChange}
        >
          {UNITS.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {UNITS.map((u) => {
          const row = results?.find((r) => r.unit.id === u.id)
          const display = row ? formatValue(row.value) : '—'
          const isSource = u.id === fromUnitKey
          return (
            <div
              key={u.id}
              className="flex items-center justify-between gap-2 rounded-lg border bg-background p-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium">{u.label}</div>
                <div className="text-xs text-muted-foreground">
                  {isSource ? 'source' : 'result'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <code className="break-all text-sm">{display}</code>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => handleCopy(display, u.label)}
                  aria-label={`Copy ${u.label} result`}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
