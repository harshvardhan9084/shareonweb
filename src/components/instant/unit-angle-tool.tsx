'use client'

// Angle Converter — converts between degrees, radians, gradians and turns.
// All math happens locally in the browser; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { from: 'degrees' }

const UNITS = ['degrees', 'radians', 'gradians', 'turns'] as const

type Unit = (typeof UNITS)[number]

const TO_RADIANS: Record<Unit, number> = {
  degrees: Math.PI / 180,
  radians: 1,
  gradians: Math.PI / 200,
  turns: 2 * Math.PI,
}

export function UnitAngleTool() {
  const [value, setValue] = useState('')
  const [results, setResults] = useState<{ unit: Unit; value: string }[]>([])
  const [settings, set] = useToolSettings('unit-angle', DEFAULTS)

  const run = useCallback(() => {
    const num = parseFloat(value)
    if (value.trim() === '' || isNaN(num) || !isFinite(num)) {
      toast.error('Enter a valid number first.')
      setResults([])
      return
    }
    const radians = num * TO_RADIANS[settings.from]
    const converted = UNITS.map((unit) => ({
      unit,
      value: (radians / TO_RADIANS[unit]).toFixed(6).replace(/\.?0+$/, ''),
    }))
    setResults(converted)
  }, [value, settings.from])

  useRunShortcut(run)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="angle-value">Value</Label>
          <Input
            id="angle-value"
            type="number"
            step="any"
            inputMode="decimal"
            placeholder="e.g. 180"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="angle-from">From</Label>
          <Select value={settings.from} onValueChange={(v: string) => set({ from: v as Unit })}>
            <SelectTrigger id="angle-from" className="min-h-11">
              <span>{settings.from}</span>
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((unit) => (
                <SelectItem key={unit} value={unit}>
                  {unit}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {results.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Results</h2>
          {results.map((r) => (
            <div key={r.unit} className="flex items-center gap-2">
              <span className="w-24 shrink-0 text-sm text-muted-foreground">{r.unit}</span>
              <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{r.value}</code>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(r.value)}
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
