'use client'

// Angle Converter — converts between degrees, radians, gradians, and turns.
// All math runs locally in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Unit = 'degrees' | 'radians' | 'gradians' | 'turns'

const UNIT_LABELS: Record<Unit, string> = {
  degrees: 'Degrees (°)',
  radians: 'Radians (rad)',
  gradians: 'Gradians (gon)',
  turns: 'Turns',
}

const TO_DEGREES: Record<Unit, (v: number) => number> = {
  degrees: (v) => v,
  radians: (v) => (v * 180) / Math.PI,
  gradians: (v) => (v * 9) / 10,
  turns: (v) => v * 360,
}

const FROM_DEGREES: Record<Unit, (v: number) => number> = {
  degrees: (v) => v,
  radians: (v) => (v * Math.PI) / 180,
  gradians: (v) => (v * 10) / 9,
  turns: (v) => v / 360,
}

function formatValue(v: number): string {
  if (!Number.isFinite(v)) return '∞'
  if (Math.abs(v) < 1e-10) return '0'
  if (Math.abs(v) >= 1e9 || Math.abs(v) < 1e-6) return v.toExponential(6)
  return Number(v.toPrecision(10)).toString()
}

export function UnitAngleTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<Unit>('degrees')
  const [copied, setCopied] = useState<Unit | null>(null)

  const [settings, setSettings] = useToolSettings('unit-angle', {
    defaultUnit: 'degrees' as Unit,
  })

  const parsed = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return null
    const n = Number(trimmed)
    if (Number.isNaN(n)) return null
    return n
  }, [value])

  const results = useMemo(() => {
    if (parsed === null) return null
    const degrees = TO_DEGREES[unit](parsed)
    const out = {} as Record<Unit, string>
    ;(Object.keys(FROM_DEGREES) as Unit[]).forEach((u) => {
      out[u] = formatValue(FROM_DEGREES[u](degrees))
    })
    return out
  }, [parsed, unit])

  const handleCopy = useCallback((u: Unit, text: string) => {
    copyWithFeedback(text)
    setCopied(u)
    setTimeout(() => setCopied(null), 1500)
  }, [])

  const handleUnitChange = useCallback((next: string) => {
    setUnit(next as Unit)
  }, [])

  const currentUnitLabel = unit === 'degrees' ? 'degrees' : unit === 'radians' ? 'radians' : unit === 'gradians' ? 'gradians' : 'turns'

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversion math runs in this tab on your device. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="angle-value">Angle value</Label>
        <Input
          id="angle-value"
          type="number"
          step="any"
          inputMode="decimal"
          placeholder="e.g. 45"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
          aria-describedby="angle-help"
        />
        <p id="angle-help" className="text-xs text-muted-foreground">
          Enter a number to convert. Negative values and decimals work too.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="angle-unit">Input unit</Label>
        <Select value={unit} onValueChange={handleUnitChange}>
          <SelectTrigger id="angle-unit" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(UNIT_LABELS) as Unit[]).map((u) => (
              <SelectItem key={u} value={u}>
                {UNIT_LABELS[u]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {parsed === null && value.trim() !== '' && (
        <p className="text-sm text-destructive" role="alert">
          That doesn&apos;t look like a valid number. Please enter a numeric value.
        </p>
      )}

      {results && (
        <div className="space-y-3" aria-live="polite">
          <h3 className="text-sm font-medium text-muted-foreground">
            {formatValue(parsed!)} {currentUnitLabel} equals:
          </h3>
          {(Object.keys(UNIT_LABELS) as Unit[])
            .filter((u) => u !== unit)
            .map((u) => (
              <div key={u} className="flex items-center gap-2">
                <div className="flex-1 rounded-md border bg-background p-3">
                  <div className="text-xs text-muted-foreground">{UNIT_LABELS[u]}</div>
                  <div className="text-base font-mono break-all">{results[u]}</div>
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => handleCopy(u, results[u])}
                  aria-label={`Copy ${UNIT_LABELS[u]} result`}
                >
                  {copied === u ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            ))}
        </div>
      )}

      {!results && value.trim() === '' && (
        <p className="text-sm text-muted-foreground">
          Enter a number above to see conversions for all angle units.
        </p>
      )}
    </div>
  )
}
