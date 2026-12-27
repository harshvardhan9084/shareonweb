'use client'

// Resistor Color Code — read 4 and 5 band resistor values from color pickers.
// Everything runs in this tab with the browser's own APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const COLORS = [
  { name: 'Black', value: 0, multiplier: 1, tolerance: '', temp: '' },
  { name: 'Brown', value: 1, multiplier: 10, tolerance: '±1%', temp: '100 ppm' },
  { name: 'Red', value: 2, multiplier: 100, tolerance: '±2%', temp: '50 ppm' },
  { name: 'Orange', value: 3, multiplier: 1000, tolerance: '', temp: '15 ppm' },
  { name: 'Yellow', value: 4, multiplier: 10000, tolerance: '', temp: '25 ppm' },
  { name: 'Green', value: 5, multiplier: 100000, tolerance: '±0.5%', temp: '' },
  { name: 'Blue', value: 6, multiplier: 1000000, tolerance: '±0.25%', temp: '10 ppm' },
  { name: 'Violet', value: 7, multiplier: 10000000, tolerance: '±0.1%', temp: '5 ppm' },
  { name: 'Grey', value: 8, multiplier: 100000000, tolerance: '±0.05%', temp: '' },
  { name: 'White', value: 9, multiplier: 1000000000, tolerance: '', temp: '' },
  { name: 'Gold', value: -1, multiplier: 0.1, tolerance: '±5%', temp: '' },
  { name: 'Silver', value: -2, multiplier: 0.01, tolerance: '±10%', temp: '' }
]

const DEFAULTS = { bands: '4' }

export function ResistorColorTool() {
  const [settings, set] = useToolSettings('resistor-color', DEFAULTS)
  const [band1, setBand1] = useState('Brown')
  const [band2, setBand2] = useState('Black')
  const [band3, setBand3] = useState('Red')
  const [band4, setBand4] = useState('Gold')
  const [band5, setBand5] = useState('Brown')
  const [result, setResult] = useState('')

  const getColor = (name: string) => COLORS.find((c) => c.name === name) || COLORS[0]

  const run = useCallback(() => {
    const b1 = getColor(band1)
    const b2 = getColor(band2)
    const b3 = getColor(band3)
    const b4 = getColor(band4)

    if (settings.bands === '4') {
      if (b1.value < 0 || b2.value < 0 || b3.multiplier <= 0 || !b4.tolerance) {
        toast.error('Pick valid colors for all bands.')
        return
      }
      const value = (b1.value * 10 + b2.value) * b3.multiplier
      const formatted = value >= 1000000 ? (value / 1000000).toFixed(2) + ' MΩ' : value >= 1000 ? (value / 1000).toFixed(2) + ' kΩ' : value + ' Ω'
      setResult(`${formatted} ± ${b4.tolerance}`)
    } else {
      const b5 = getColor(band5)
      if (b1.value < 0 || b2.value < 0 || b3.value < 0 || b5.multiplier <= 0 || !b4.tolerance) {
        toast.error('Pick valid colors for all bands.')
        return
      }
      const value = (b1.value * 100 + b2.value * 10 + b3.value) * b5.multiplier
      const formatted = value >= 1000000 ? (value / 1000000).toFixed(2) + ' MΩ' : value >= 1000 ? (value / 1000).toFixed(2) + ' kΩ' : value + ' Ω'
      setResult(`${formatted} ± ${b4.tolerance} (${b5.temp} ppm)`)
    }
  }, [band1, band2, band3, band4, band5, settings.bands])

  const bandSelect = (label: string, value: string, onChange: (v: string) => void, allowMultiplier: boolean) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="min-h-11 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {COLORS.filter((c) => allowMultiplier || c.value >= 0).map((c) => (
            <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your selections never leave your device." />
      <div className="space-y-2">
        <Label>Bands</Label>
        <Select value={settings.bands} onValueChange={(v) => set({ bands: v })}>
          <SelectTrigger className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4">4 Band</SelectItem>
            <SelectItem value="5">5 Band</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {bandSelect('Band 1', band1, setBand1, false)}
        {bandSelect('Band 2', band2, setBand2, false)}
        {settings.bands === '4'
          ? bandSelect('Multiplier', band3, setBand3, true)
          : bandSelect('Band 3', band3, setBand3, false)}
        {bandSelect('Tolerance', band4, setBand4, false)}
        {settings.bands === '5' && bandSelect('Multiplier', band5, setBand5, true)}
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Read Value</Button>
      {result && (
        <div className="flex items-center gap-2">
          <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{result}</code>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
        </div>
      )}
    </div>
  )
}