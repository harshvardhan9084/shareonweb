'use client'

// Aquarium Volume Calculator — computes water volume in US gallons, imperial gallons,
// and liters from tank dimensions. Runs entirely on-device with plain browser math.

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { shape: 'rectangle', unit: 'in', glass: 0 }

const SHAPES = [
  { value: 'rectangle', label: 'Rectangle' },
  { value: 'bowfront', label: 'Bowfront' },
  { value: 'cylinder', label: 'Cylinder' },
  { value: 'hexagon', label: 'Hexagon' },
]

const SHAPE_FACTORS: Record<string, number> = {
  rectangle: 1,
  bowfront: 0.87,
  cylinder: 0.785,
  hexagon: 0.866,
}

export function AquariumGallonageTool() {
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [settings, set] = useToolSettings('aquarium-gallonage', DEFAULTS)

  const dims = useMemo(() => {
    const l = parseFloat(length)
    const w = parseFloat(width)
    const h = parseFloat(height)
    const valid = !isNaN(l) && !isNaN(w) && !isNaN(h) && l > 0 && w > 0 && h > 0
    return { l, w, h, valid }
  }, [length, width, height])

  const volumes = useMemo(() => {
    if (!dims.valid) return null
    const factor = SHAPE_FACTORS[settings.shape] ?? 1
    const glass = settings.glass > 0 ? settings.glass : 0
    let innerLength = dims.l - 2 * glass
    let innerWidth = dims.w - 2 * glass
    let innerHeight = dims.h - glass
    if (innerLength <= 0 || innerWidth <= 0 || innerHeight <= 0) return null
    const cm = settings.unit === 'in' ? 2.54 : 1
    const volCm3 = innerLength * cm * innerWidth * cm * innerHeight * cm * factor
    const usGallons = volCm3 / 3785.41
    const imperialGallons = volCm3 / 4546.09
    const liters = volCm3 / 1000
    return { usGallons, imperialGallons, liters }
  }, [dims, settings])

  const resultText = useMemo(() => {
    if (!volumes) return ''
    return `US gallons: ${volumes.usGallons.toFixed(2)}\nImperial gallons: ${volumes.imperialGallons.toFixed(2)}\nLiters: ${volumes.liters.toFixed(2)}\nActual water (~10% less): ${(volumes.usGallons * 0.9).toFixed(2)} US gal`
  }, [volumes])

  const handleCopy = async () => {
    if (!resultText) return
    const ok = await copyWithFeedback(resultText)
    if (ok) toast.success('Results copied to clipboard')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen locally on your device — nothing is transmitted." />

      <div className="space-y-2">
        <Label htmlFor="shape">Tank shape</Label>
        <Select value={settings.shape} onValueChange={(v) => set({ shape: v })}>
          <SelectTrigger id="shape" className="min-h-11 w-full">
            <SelectValue placeholder="Select shape" />
          </SelectTrigger>
          <SelectContent>
            {SHAPES.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit" className="min-h-11 w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="in">Inches</SelectItem>
            <SelectItem value="cm">Centimeters</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="length">Length ({settings.unit})</Label>
          <Input id="length" type="number" min="0" step="0.1" placeholder="0" value={length} onChange={(e) => setLength(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="width">Width ({settings.unit})</Label>
          <Input id="width" type="number" min="0" step="0.1" placeholder="0" value={width} onChange={(e) => setWidth(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height">Height ({settings.unit})</Label>
          <Input id="height" type="number" min="0" step="0.1" placeholder="0" value={height} onChange={(e) => setHeight(e.target.value)} className="min-h-11" />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="glass">Glass thickness ({settings.unit}) — optional</Label>
        <Input id="glass" type="number" min="0" step="0.1" placeholder="0" value={settings.glass || ''} onChange={(e) => set({ glass: parseFloat(e.target.value) || 0 })} className="min-h-11" />
      </div>

      <Button onClick={handleCopy} disabled={!volumes || !resultText} className="min-h-11 w-full sm:w-auto">
        {volumes ? 'Copy results' : 'Enter valid dimensions'}
      </Button>

      {!dims.valid && (length || width || height) && (
        <p className="text-sm text-muted-foreground">Please enter positive numbers for all dimensions.</p>
      )}

      {volumes && (
        <div className="rounded-lg border bg-background p-4 space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">US gallons</p>
              <p className="text-2xl font-semibold">{volumes.usGallons.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Imperial gallons</p>
              <p className="text-2xl font-semibold">{volumes.imperialGallons.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Liters</p>
              <p className="text-2xl font-semibold">{volumes.liters.toFixed(2)}</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Actual water volume is ~10% less due to substrate and decor: {volumes.usGallons * 0.9} US gal.
          </p>
        </div>
      )}
    </div>
  )
}
