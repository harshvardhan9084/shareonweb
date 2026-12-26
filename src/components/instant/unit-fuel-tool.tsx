'use client'

// Fuel Economy Converter — converts between km/L, MPG (US), and L/100km
// entirely on-device. Uses simple unit math; no network calls.

import { useCallback, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Unit = 'kmpl' | 'mpg' | 'l100km'

export function UnitFuelTool() {
  const [value, setValue] = useState('')
  const [unit, setUnit] = useState<Unit>('kmpl')
  const [settings, setSettings] = useToolSettings('unit-fuel', { decimals: 2 })

  const parseInput = useCallback((): number | null => {
    const n = Number(value)
    if (value.trim() === '' || !Number.isFinite(n) || n <= 0) {
      toast.error('Enter a positive number.')
      return null
    }
    return n
  }, [value])

  const converted = useMemo(() => {
    const n = parseInput()
    if (n === null) return null
    const d = settings.decimals
    if (unit === 'kmpl') {
      return {
        kmpl: n.toFixed(d),
        mpg: (n * 2.35215).toFixed(d),
        l100km: (100 / n).toFixed(d),
      }
    }
    if (unit === 'mpg') {
      return {
        kmpl: (n / 2.35215).toFixed(d),
        mpg: n.toFixed(d),
        l100km: (235.215 / n).toFixed(d),
      }
    }
    return {
      kmpl: (100 / n).toFixed(d),
      mpg: (235.215 / n).toFixed(d),
      l100km: n.toFixed(d),
    }
  }, [value, unit, settings.decimals, parseInput])

  const handleDownload = useCallback(() => {
    if (!converted) return
    const text = [
      'Fuel Economy Conversion',
      `Input: ${value} ${unit}`,
      `km/L: ${converted.kmpl}`,
      `MPG (US): ${converted.mpg}`,
      `L/100km: ${converted.l100km}`,
    ].join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('fuel-economy.txt'))
  }, [converted, value, unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Fuel economy math runs entirely in this tab. Nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="fuel-value">Value</Label>
        <Input
          id="fuel-value"
          type="number"
          inputMode="decimal"
          placeholder="e.g. 12.5"
          min="0"
          step="any"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="fuel-unit">Input unit</Label>
        <Select value={unit} onValueChange={(v: Unit) => setUnit(v)}>
          <SelectTrigger id="fuel-unit" className="min-h-11 w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="kmpl">km/L</SelectItem>
            <SelectItem value="mpg">MPG (US)</SelectItem>
            <SelectItem value="l100km">L/100km</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {converted && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { label: 'km/L', value: converted.kmpl },
              { label: 'MPG (US)', value: converted.mpg },
              { label: 'L/100km', value: converted.l100km },
            ].map((r) => (
              <div key={r.label} className="rounded-md border border-border bg-background p-3 text-center">
                <div className="text-xs text-muted-foreground">{r.label}</div>
                <div className="mt-1 text-lg font-semibold">{r.value}</div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 min-h-11 w-full"
                  onClick={() => copyWithFeedback(r.value)}
                >
                  Copy
                </Button>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={handleDownload}
          >
            <Download className="mr-2 h-4 w-4" />
            Download results
          </Button>
        </div>
      )}
    </div>
  )
}
