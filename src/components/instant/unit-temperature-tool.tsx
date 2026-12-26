'use client'

// Temperature Converter — converts between Celsius, Fahrenheit, Kelvin, and
// Rankine entirely on-device using plain formula math. No network, no server.

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Scale = 'C' | 'F' | 'K' | 'R'

const SCALES: { value: Scale; label: string }[] = [
  { value: 'C', label: 'Celsius (°C)' },
  { value: 'F', label: 'Fahrenheit (°F)' },
  { value: 'K', label: 'Kelvin (K)' },
  { value: 'R', label: 'Rankine (°R)' },
]

function toCelsius(value: number, from: Scale): number {
  switch (from) {
    case 'C': return value
    case 'F': return (value - 32) * 5 / 9
    case 'K': return value - 273.15
    case 'R': return (value - 491.67) * 5 / 9
  }
}

function fromCelsius(celsius: number, to: Scale): number {
  switch (to) {
    case 'C': return celsius
    case 'F': return celsius * 9 / 5 + 32
    case 'K': return celsius + 273.15
    case 'R': return (celsius + 273.15) * 9 / 5
  }
}

export function UnitTemperatureTool() {
  const [value, setValue] = useState('')
  const [from, setFrom] = useState<Scale>('C')
  const [to, setTo] = useState<Scale>('F')
  const [settings, setSettings] = useToolSettings('unit-temperature', {})

  const result = useMemo(() => {
    const trimmed = value.trim()
    if (trimmed === '') return null
    const num = Number(trimmed)
    if (Number.isNaN(num) || !Number.isFinite(num)) return null
    const celsius = toCelsius(num, from)
    return fromCelsius(celsius, to)
  }, [value, from, to])

  const resultText = useMemo(() => {
    if (result === null) return ''
    if (!Number.isFinite(result)) return 'Result is too large to display.'
    const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 }).format(result)
    return `${formatted} °${to}`
  }, [result, to])

  const swap = useCallback(() => {
    setFrom(to)
    setTo(from)
  }, [from, to])

  const download = useCallback(() => {
    if (resultText === '' || resultText === 'Result is too large to display.') {
      toast.error('Enter a valid number first.')
      return
    }
    const content = `${value} °${from} = ${resultText}\nConverted with Temperature Converter (on-device).`
    downloadBlob(new Blob([content], { type: 'text/plain' }), safeFilename('temperature-result.txt'))
  }, [value, from, resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="temp-value">Value</Label>
          <Input
            id="temp-value"
            type="number"
            inputMode="decimal"
            placeholder="e.g. 100"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="temp-from">From</Label>
          <Select value={from} onValueChange={(v) => setFrom(v as Scale)}>
            <SelectTrigger id="temp-from" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SCALES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="temp-to">To</Label>
          <Select value={to} onValueChange={(v) => setTo(v as Scale)}>
            <SelectTrigger id="temp-to" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SCALES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
          <Button variant="outline" onClick={swap} className="min-h-11 w-full">
            <ArrowRightLeft className="mr-2 h-4 w-4" />
            Swap units
          </Button>
        </div>
      </div>

      <div className="rounded-md border bg-background p-4">
        <Label className="text-sm text-muted-foreground">Result</Label>
        <p className="mt-1 text-2xl font-semibold break-all" aria-live="polite">
          {resultText || '—'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => copyWithFeedback(resultText)}
          disabled={!resultText || resultText === 'Result is too large to display.'}
          className="min-h-11 flex-1 sm:flex-none"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy
        </Button>
        <Button
          variant="outline"
          onClick={download}
          disabled={!resultText || resultText === 'Result is too large to display.'}
          className="min-h-11 flex-1 sm:flex-none"
        >
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
    </div>
  )
}
