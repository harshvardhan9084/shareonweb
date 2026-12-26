'use client'

// Length Converter — converts between metric and imperial length units
// with adjustable precision. All math happens locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const UNITS: Record<string, { label: string; factor: number }> = {
  mm: { label: 'Millimeters (mm)', factor: 0.001 },
  cm: { label: 'Centimeters (cm)', factor: 0.01 },
  m: { label: 'Meters (m)', factor: 1 },
  km: { label: 'Kilometers (km)', factor: 1000 },
  in: { label: 'Inches (in)', factor: 0.0254 },
  ft: { label: 'Feet (ft)', factor: 0.3048 },
  yd: { label: 'Yards (yd)', factor: 0.9144 },
  mi: { label: 'Miles (mi)', factor: 1609.344 },
  nmi: { label: 'Nautical miles (nmi)', factor: 1852 },
  mil: { label: 'Mils (mil)', factor: 0.0000254 },
  rod: { label: 'Rods (rd)', factor: 5.0292 },
  fur: { label: 'Furlongs (fur)', factor: 201.168 },
}

export function UnitLengthTool() {
  const [value, setValue] = useState('')
  const [fromUnit, setFromUnit] = useState('m')
  const [toUnit, setToUnit] = useState('ft')
  const [settings, setSettings] = useToolSettings('unit-length', { precision: 4 })

  const result = useMemo(() => {
    const trimmed = value.trim()
    if (!trimmed) return ''
    const num = Number(trimmed)
    if (!Number.isFinite(num)) return ''
    const meters = num * UNITS[fromUnit].factor
    const converted = meters / UNITS[toUnit].factor
    return converted.toFixed(settings.precision)
  }, [value, fromUnit, toUnit, settings.precision])

  const swap = useCallback(() => {
    setFromUnit(toUnit)
    setToUnit(fromUnit)
  }, [fromUnit, toUnit])

  const copy = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid number first.')
      return
    }
    copyWithFeedback(`${value.trim()} ${fromUnit} = ${result} ${toUnit}`)
  }, [result, value, fromUnit, toUnit])

  const download = useCallback(() => {
    if (!result) {
      toast.error('Enter a valid number first.')
      return
    }
    const content = `${value.trim()} ${fromUnit} = ${result} ${toUnit}\nConverted with Length Converter (on-device).`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('length-conversion.txt'))
  }, [result, value, fromUnit, toUnit])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All conversions happen in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="length-value">Value</Label>
          <Input
            id="length-value"
            type="text"
            inputMode="decimal"
            placeholder="e.g. 10"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="precision">Precision: {settings.precision} decimals</Label>
          <Slider
            id="precision"
            min={0}
            max={6}
            step={1}
            value={[settings.precision]}
            onValueChange={([p]) => setSettings({ precision: p })}
            className="mt-3"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-2">
          <Label htmlFor="from-unit">From</Label>
          <Select value={fromUnit} onValueChange={setFromUnit}>
            {Object.entries(UNITS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            variant="outline"
            size="icon"
            className="min-h-11 min-w-11"
            onClick={swap}
            aria-label="Swap units"
          >
            <ArrowRightLeft className="size-4" />
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor="to-unit">To</Label>
          <Select value={toUnit} onValueChange={setToUnit}>
            {Object.entries(UNITS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4">
        <div className="text-sm text-muted-foreground">Result</div>
        <div className="mt-1 text-2xl font-semibold break-all" aria-live="polite">
          {result ? `${result} ${toUnit}` : '—'}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={copy} variant="outline" className="min-h-11 min-w-44">
          <Copy className="size-4 mr-2" /> Copy
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11 min-w-44">
          <Download className="size-4 mr-2" /> Download
        </Button>
      </div>
    </div>
  )
}