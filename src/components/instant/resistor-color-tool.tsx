'use client'

// Resistor Color Code — reads 4- and 5-band resistor values from color
// pickers. All color-to-value mapping happens locally with plain JS.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const BAND_COLORS = [
  { name: 'Black', value: 0, multiplier: 1, color: '#000000' },
  { name: 'Brown', value: 1, multiplier: 10, color: '#7a4a1f' },
  { name: 'Red', value: 2, multiplier: 100, color: '#d32f2f' },
  { name: 'Orange', value: 3, multiplier: 1000, color: '#f57c00' },
  { name: 'Yellow', value: 4, multiplier: 10000, color: '#fbc02d' },
  { name: 'Green', value: 5, multiplier: 100000, color: '#388e3c' },
  { name: 'Blue', value: 6, multiplier: 1000000, color: '#1976d2' },
  { name: 'Violet', value: 7, multiplier: 10000000, color: '#7b1fa2' },
  { name: 'Gray', value: 8, multiplier: 100000000, color: '#9e9e9e' },
  { name: 'White', value: 9, multiplier: 1000000000, color: '#f5f5f5' },
]

const TOLERANCES: { name: string; value: string; color: string }[] = [
  { name: 'Brown', value: '±1%', color: '#7a4a1f' },
  { name: 'Red', value: '±2%', color: '#d32f2f' },
  { name: 'Green', value: '±0.5%', color: '#388e3c' },
  { name: 'Blue', value: '±0.25%', color: '#1976d2' },
  { name: 'Violet', value: '±0.1%', color: '#7b1fa2' },
  { name: 'Gray', value: '±0.05%', color: '#9e9e9e' },
  { name: 'Gold', value: '±5%', color: '#ffd700' },
  { name: 'Silver', value: '±10%', color: '#c0c0c0' },
  { name: 'None', value: '±20%', color: '#ffffff' },
]

const DEFAULT_BANDS = ['brown', 'black', 'red', 'gold']
const DEFAULT_BANDS_5 = ['brown', 'black', 'black', 'red', 'gold']

export function ResistorColorTool() {
  const [bandCount, setBandCount] = useState<'4' | '5'>('4')
  const [bands, setBands] = useState<string[]>(DEFAULT_BANDS)
  const settings = useToolSettings('sow-resistor-color-settings-v1', { bandCount: '4' as '4' | '5' })

  const setBand = useCallback(
    (index: number, color: string) => {
      setBands((prev) => {
        const next = [...prev]
        next[index] = color
        return next
      })
    },
    []
  )

  const handleBandCountChange = useCallback(
    (value: string) => {
      const count = value as '4' | '5'
      setBandCount(count)
      settings.bandCount = count
      setBands(count === '4' ? DEFAULT_BANDS : DEFAULT_BANDS_5)
    },
    [settings]
  )

  const result = useMemo(() => {
    const digits = bands.slice(0, bandCount === '4' ? 2 : 3)
    const multiplierBand = bands[bandCount === '4' ? 2 : 3]
    const toleranceBand = bands[bandCount === '4' ? 3 : 4]

    const digitValues = digits.map((color) => BAND_COLORS.find((b) => b.name.toLowerCase() === color)?.value)
    if (digitValues.some((v) => v === undefined)) return null
    const multiplier = BAND_COLORS.find((b) => b.name.toLowerCase() === multiplierBand)?.multiplier
    if (multiplier === undefined) return null
    const tolerance = TOLERANCES.find((t) => t.name.toLowerCase() === toleranceBand)?.value
    if (!tolerance) return null

    const raw = digitValues.reduce((acc, v) => acc * 10 + (v ?? 0), 0) * multiplier
    let value: string
    if (raw >= 1000000) value = (raw / 1000000).toFixed(2).replace(/\.?0+$/, '') + ' MΩ'
    else if (raw >= 1000) value = (raw / 1000).toFixed(2).replace(/\.?0+$/, '') + ' kΩ'
    else value = raw.toString() + ' Ω'

    return { value, tolerance, raw }
  }, [bands, bandCount])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(`${result.value} ${result.tolerance}`)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const content = `Resistor color code\nBands: ${bands.join(', ')}\nValue: ${result.value}\nTolerance: ${result.tolerance}\n`
    const blob = new Blob([content], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('resistor-value.txt'))
  }, [result, bands])

  const handleClear = useCallback(() => {
    setBands(bandCount === '4' ? DEFAULT_BANDS : DEFAULT_BANDS_5)
    toast.success('Bands reset to defaults')
  }, [bandCount])

  const bandLabels = bandCount === '4' ? ['Band 1', 'Band 2', 'Multiplier', 'Tolerance'] : ['Band 1', 'Band 2', 'Band 3', 'Multiplier', 'Tolerance']

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No resistor data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="band-count">Bands</Label>
        <Select value={bandCount} onValueChange={handleBandCountChange}>
          <SelectTrigger id="band-count" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Select band count" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4">4 bands</SelectItem>
            <SelectItem value="5">5 bands</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {bands.map((band, index) => (
          <div key={index} className="space-y-2">
            <Label htmlFor={`band-${index}`}>{bandLabels[index]}</Label>
            <Select value={band} onValueChange={(v) => setBand(index, v)}>
              <SelectTrigger id={`band-${index}`} className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(index === (bandCount === '4' ? 3 : 4) ? TOLERANCES : BAND_COLORS).map((option) => (
                  <SelectItem key={option.name} value={option.name.toLowerCase()}>
                    <span className="flex items-center gap-2">
                      <span className="inline-block h-3 w-3 rounded-full border border-border" style={{ backgroundColor: option.color }} />
                      {option.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button variant="outline" onClick={handleClear} className="min-h-11 sm:w-auto">
          <Trash2 className="mr-2 h-4 w-4" />
          Reset
        </Button>
        <Button onClick={handleCopy} disabled={!result} className="min-h-11 sm:w-auto">
          <Copy className="mr-2 h-4 w-4" />
          Copy result
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!result} className="min-h-11 sm:w-auto">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>

      {result && (
        <div className="rounded-md border border-border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm text-muted-foreground">Resistance</p>
              <p className="text-2xl font-semibold">{result.value}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Tolerance</p>
              <p className="text-2xl font-semibold">{result.tolerance}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
