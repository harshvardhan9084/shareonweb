'use client'

// Clothing Size Converter — converts clothing sizes across US, UK, EU, and
// international standards for tops, bottoms, and dresses. All logic runs
// in the browser; no data ever leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { type: 'top', from: 'US' }

const TOP_SIZES: Record<string, string[]> = {
  US: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  UK: ['6', '8', '10', '12', '14', '16'],
  EU: ['34', '36', '38', '40', '42', '44'],
  INT: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
}

const BOTTOM_SIZES: Record<string, string[]> = {
  US: ['24', '26', '28', '30', '32', '34', '36'],
  UK: ['6', '8', '10', '12', '14', '16', '18'],
  EU: ['34', '36', '38', '40', '42', '44', '46'],
  INT: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
}

const DRESS_SIZES: Record<string, string[]> = {
  US: ['0', '2', '4', '6', '8', '10', '12', '14'],
  UK: ['4', '6', '8', '10', '12', '14', '16', '18'],
  EU: ['32', '34', '36', '38', '40', '42', '44', '46'],
  INT: ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'],
}

const SIZE_MAPS: Record<string, Record<string, string[]>> = {
  top: TOP_SIZES,
  bottom: BOTTOM_SIZES,
  dress: DRESS_SIZES,
}

const ALL_REGIONS = ['US', 'UK', 'EU', 'INT'] as const

export function ClothesSizeConvertTool() {
  const [settings, set] = useToolSettings('clothes-size-convert', DEFAULTS)
  const [size, setSize] = useState('')
  const [result, setResult] = useState<Record<string, string> | null>(null)

  const sizing = useMemo(() => SIZE_MAPS[settings.type], [settings.type])

  const convert = useCallback(() => {
    const cleanSize = size.trim()
    if (!cleanSize) {
      toast.error('Enter a size first.')
      return
    }

    const currentSizes = sizing[settings.from]
    const index = currentSizes.indexOf(cleanSize)
    if (index === -1) {
      toast.error(`Size "${cleanSize}" not found in ${settings.from} ${settings.type} sizes.`)
      return
    }

    const conversions: Record<string, string> = {}
    for (const region of ALL_REGIONS) {
      conversions[region] = sizing[region][index] ?? '—'
    }
    setResult(conversions)
  }, [size, settings.from, settings.type, sizing])

  const resultText = useMemo(() => {
    if (!result) return ''
    return ALL_REGIONS.map((r) => `${r}: ${result[r]}`).join('\n')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your sizes and measurements are processed locally and never leave this device." />

      <div className="space-y-2">
        <Label htmlFor="type">Clothing type</Label>
        <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
          <SelectTrigger id="type" className="min-h-11">
            <span>{settings.type === 'top' ? 'Tops' : settings.type === 'bottom' ? 'Bottoms' : 'Dresses'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="top">Tops</SelectItem>
            <SelectItem value="bottom">Bottoms</SelectItem>
            <SelectItem value="dress">Dresses</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="from">From system</Label>
        <Select value={settings.from} onValueChange={(v) => set({ from: v })}>
          <SelectTrigger id="from" className="min-h-11">
            <span>{settings.from === 'INT' ? 'International' : settings.from}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="US">US</SelectItem>
            <SelectItem value="UK">UK</SelectItem>
            <SelectItem value="EU">EU</SelectItem>
            <SelectItem value="INT">International</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="size">Your size</Label>
        <Input
          id="size"
          value={size}
          onChange={(e) => setSize(e.target.value)}
          placeholder={`e.g. ${sizing[settings.from][Math.floor(sizing[settings.from].length / 2)]}`}
          className="min-h-11"
        />
      </div>

      <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>

      {result && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {ALL_REGIONS.map((region) => (
              <div key={region} className="rounded-md border bg-background p-3">
                <p className="text-xs font-medium text-muted-foreground">
                  {region === 'INT' ? 'International' : region}
                </p>
                <p className="text-lg font-semibold">{result[region]}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(resultText)}
            >
              Copy all sizes
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}