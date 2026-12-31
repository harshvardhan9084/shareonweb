'use client'

// Area Converter — convert between square meters, feet, acres, bigha and hectares.
// All math happens locally with plain JavaScript; nothing leaves this device.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fromUnit: 'sqm' }

const UNITS = {
  sqm: { label: 'Square meters', toSqm: 1 },
  sqft: { label: 'Square feet', toSqm: 0.092903 },
  acre: { label: 'Acres', toSqm: 4046.86 },
  bigha: { label: 'Bigha', toSqm: 1337.8 },
  hectare: { label: 'Hectares', toSqm: 10000 },
} as const

type UnitKey = keyof typeof UNITS

const unitKeys = Object.keys(UNITS) as UnitKey[]

function formatResult(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) >= 10000) return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  if (Math.abs(value) >= 100) return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return value.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

export function UnitAreaTool() {
  const [amount, setAmount] = useState('')
  const [settings, set] = useToolSettings('unit-area', DEFAULTS)

  const results = useMemo(() => {
    const value = parseFloat(amount)
    if (!amount || Number.isNaN(value) || value < 0) return null
    const sqm = value * UNITS[settings.fromUnit as UnitKey].toSqm
    const entries = unitKeys.map((key) => ({ key, label: UNITS[key].label, value: sqm / UNITS[key].toSqm }))
    entries.sort((a, b) => b.value - a.value)
    return entries
  }, [amount, settings.fromUnit])

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw !== '' && !/^\d*\.?\d*$/.test(raw)) {
      toast.error('Enter a valid positive number.')
      return
    }
    setAmount(raw)
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All conversions happen in this tab on your device — nothing is ever sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="amount">Value</Label>
        <Input
          id="amount"
          type="text"
          inputMode="decimal"
          placeholder="e.g. 100"
          value={amount}
          onChange={handleAmountChange}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="from-unit">Convert from</Label>
        <Select value={settings.fromUnit} onValueChange={(v) => set({ fromUnit: v })}>
          <SelectTrigger id="from-unit" className="min-h-11 w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            {unitKeys.map((key) => (
              <SelectItem key={key} value={key}>{UNITS[key].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <Button className="min-h-11" onClick={() => { if (amount) toast.success('Ready to convert'); else toast.error('Enter a value first.') }}>
          Convert
        </Button>
      </div>
      {results && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Results</p>
          {results.map(({ key, label, value }) => (
            <div key={key} className="flex items-center gap-2 rounded-md border bg-background p-3">
              <div className="flex-1">
                <p className="text-sm font-medium">{label}</p>
                <p className="text-sm text-muted-foreground">{formatResult(value)}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(formatResult(value))}
              >
                Copy
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
