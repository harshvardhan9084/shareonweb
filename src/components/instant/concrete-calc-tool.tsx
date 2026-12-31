'use client'

// Concrete Calculator — volume and bag count for slabs and columns.
// Runs entirely in this tab using plain browser math.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  shape: 'slab',
  unit: 'feet',
  bagSize: '60',
  length: '',
  width: '',
  height: '',
  diameter: '',
}

const BAG_VOLUMES: Record<string, number> = {
  '40': 0.0083,
  '60': 0.0125,
  '80': 0.0167,
}

export function ConcreteCalcTool() {
  const [settings, set] = useToolSettings('concrete-calc', DEFAULTS)
  const [result, setResult] = useState<{ volume: string; volumeLabel: string; bagCount: number; bagLabel: string; shape: string } | null>(null)

  const run = useCallback(() => {
    const { shape, unit, bagSize, length, width, height, diameter } = settings
    const isSlab = shape === 'slab'
    const l = parseFloat(length)
    const w = parseFloat(width)
    const h = parseFloat(height)
    const d = parseFloat(diameter)

    if (isSlab) {
      if (!length || !width || !height || isNaN(l) || isNaN(w) || isNaN(h) || l <= 0 || w <= 0 || h <= 0) {
        toast.error('Enter positive numbers for length, width, and height.')
        setResult(null)
        return
      }
    } else {
      if (!diameter || !height || isNaN(d) || isNaN(h) || d <= 0 || h <= 0) {
        toast.error('Enter positive numbers for diameter and height.')
        setResult(null)
        return
      }
    }

    const unitFactor = unit === 'feet' ? 0.0283168 : 1
    let volumeM3: number
    if (isSlab) {
      volumeM3 = l * w * h * unitFactor
    } else {
      const radius = d / 2
      volumeM3 = Math.PI * radius * radius * h * unitFactor
    }

    const bagVolumeM3 = BAG_VOLUMES[bagSize] ?? 0.0125
    const bagCount = Math.ceil(volumeM3 / bagVolumeM3)
    const volumeLabel = unit === 'feet' ? 'ft³' : 'm³'
    const bagLabel = `${bagSize} lb`

    setResult({
      volume: volumeM3.toFixed(2),
      volumeLabel,
      bagCount,
      bagLabel,
      shape: isSlab ? 'Slab' : 'Column',
    })
  }, [settings])

  const copySummary = useCallback(() => {
    if (!result) return
    const summary = `${result.shape}: ${result.volume} ${result.volumeLabel}, ${result.bagCount} bags (${result.bagLabel})`
    copyWithFeedback(summary)
  }, [result])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All calculations happen in this tab. Your dimensions never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="shape-select">Shape</Label>
        <Select value={settings.shape} onValueChange={(v) => set({ shape: v })}>
          <SelectTrigger id="shape-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select shape" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="slab">Slab</SelectItem>
            <SelectItem value="column">Column</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="unit-select">Unit</Label>
        <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
          <SelectTrigger id="unit-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select unit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="feet">Feet</SelectItem>
            <SelectItem value="meters">Meters</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.shape === 'slab' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="length">Length</Label>
            <Input id="length" type="number" min="0" step="0.01" placeholder="0"
              value={settings.length} onChange={(e) => set({ length: e.target.value })}
              className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="width">Width</Label>
            <Input id="width" type="number" min="0" step="0.01" placeholder="0"
              value={settings.width} onChange={(e) => set({ width: e.target.value })}
              className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height">Thickness</Label>
            <Input id="height" type="number" min="0" step="0.01" placeholder="0"
              value={settings.height} onChange={(e) => set({ height: e.target.value })}
              className="min-h-11" />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="diameter">Diameter</Label>
            <Input id="diameter" type="number" min="0" step="0.01" placeholder="0"
              value={settings.diameter} onChange={(e) => set({ diameter: e.target.value })}
              className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height-col">Height</Label>
            <Input id="height-col" type="number" min="0" step="0.01" placeholder="0"
              value={settings.height} onChange={(e) => set({ height: e.target.value })}
              className="min-h-11" />
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="bag-select">Bag Size</Label>
        <Select value={settings.bagSize} onValueChange={(v) => set({ bagSize: v })}>
          <SelectTrigger id="bag-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select bag size" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="40">40 lb</SelectItem>
            <SelectItem value="60">60 lb</SelectItem>
            <SelectItem value="80">80 lb</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>

      {result && (
        <div className="rounded-md border bg-background p-4">
          <p className="text-sm">
            {result.shape}: <strong>{result.volume} {result.volumeLabel}</strong>
          </p>
          <p className="text-sm mt-1">
            Bags needed: <strong>{result.bagCount}</strong> ({result.bagLabel})
          </p>
          <Button variant="outline" size="sm" className="min-h-11 mt-3" onClick={copySummary}>
            Copy Summary
          </Button>
        </div>
      )}
    </div>
  )
}
