'use client'

// Brick Calculator — estimates bricks, mortar, and sand for a wall.
// Everything runs on this device; no data leaves the browser.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  wallHeight: 3,
  wallLength: 10,
  brickPreset: 'modular',
  brickLength: 8,
  brickHeight: 2.25,
  jointThickness: 0.375,
  openingArea: 0,
  wastePercent: 10,
}

const BRICK_PRESETS = {
  modular: { length: 8, height: 2.25, name: 'Modular (8" × 2¼")' },
  queen: { length: 8, height: 2.75, name: 'Queen (8" × 2¾")' },
  standard: { length: 8, height: 2.67, name: 'Standard (8" × 2⅔")' },
  king: { length: 10, height: 2.75, name: 'King (10" × 2¾")' },
}

export function BrickCalcTool() {
  const [settings, set] = useToolSettings('brick-calc', DEFAULTS)

  const handlePresetChange = useCallback((value: string) => {
    const preset = BRICK_PRESETS[value as keyof typeof BRICK_PRESETS]
    if (!preset) return
    set({
      brickPreset: value,
      brickLength: preset.length,
      brickHeight: preset.height,
    })
  }, [set])

  const result = useMemo(() => {
    const wallHeight = Math.max(0, settings.wallHeight || 0)
    const wallLength = Math.max(0, settings.wallLength || 0)
    const openingArea = Math.max(0, settings.openingArea || 0)
    const jointThickness = Math.max(0, settings.jointThickness || 0)
    const brickLength = Math.max(0.001, settings.brickLength || 0.001)
    const brickHeight = Math.max(0.001, settings.brickHeight || 0.001)

    const wallArea = wallHeight * wallLength
    const netArea = Math.max(0, wallArea - openingArea)
    const brickAreaSqIn = (brickLength + jointThickness) * (brickHeight + jointThickness)
    const brickAreaSqFt = brickAreaSqIn / 144
    const bricksExact = brickAreaSqFt > 0 ? netArea / brickAreaSqFt : 0
    const bricksWithWaste = Math.ceil(bricksExact * (1 + settings.wastePercent / 100))
    const mortarCuFt = netArea * 0.0208
    const sandCuFt = mortarCuFt * 4
    const mortarBags = Math.ceil(mortarCuFt / 1.1)
    return {
      wallArea,
      netArea,
      bricksExact,
      bricksWithWaste: isFinite(bricksWithWaste) ? bricksWithWaste : 0,
      mortarCuFt,
      sandCuFt,
      mortarBags: isFinite(mortarBags) ? mortarBags : 0,
    }
  }, [settings])

  const summaryText = useMemo(() => {
    return [
      'Brick Wall Estimate',
      '-------------------',
      `Wall area: ${result.wallArea.toFixed(2)} sq ft`,
      `Net area: ${result.netArea.toFixed(2)} sq ft`,
      `Bricks needed: ${result.bricksWithWaste} (incl. ${settings.wastePercent}% waste)`,
      `Mortar: ${result.mortarCuFt.toFixed(2)} cu ft (${result.mortarBags} bags)`,
      `Sand: ${result.sandCuFt.toFixed(2)} cu ft`,
    ].join('\n')
  }, [result, settings.wastePercent])

  const handleDownload = useCallback(() => {
    const blob = new Blob([summaryText], { type: 'text/plain' })
    downloadBlob(blob, 'brick-estimate.txt')
  }, [summaryText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations happen in this tab. Your dimensions never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="wall-height">Wall height (ft)</Label>
          <Input
            id="wall-height"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.wallHeight}
            onChange={(e) => set({ wallHeight: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="wall-length">Wall length (ft)</Label>
          <Input
            id="wall-length"
            type="number"
            min="0.1"
            step="0.1"
            value={settings.wallLength}
            onChange={(e) => set({ wallLength: parseFloat(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="brick-preset">Brick size</Label>
        <Select value={settings.brickPreset} onValueChange={handlePresetChange}>
          <SelectTrigger id="brick-preset" className="min-h-11 w-full">
            {BRICK_PRESETS[settings.brickPreset as keyof typeof BRICK_PRESETS]?.name ?? 'Select'}
          </SelectTrigger>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="joint-thickness">Joint thickness: {settings.jointThickness} in</Label>
        <Slider
          id="joint-thickness"
          min={0.25}
          max={0.75}
          step={0.125}
          value={[settings.jointThickness]}
          onValueChange={(v) => set({ jointThickness: v[0] })}
          className="py-4"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="opening-area">Openings (sq ft, e.g. doors/windows)</Label>
        <Input
          id="opening-area"
          type="number"
          min="0"
          step="0.5"
          value={settings.openingArea}
          onChange={(e) => set({ openingArea: parseFloat(e.target.value) || 0 })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label>Waste: {settings.wastePercent}%</Label>
        <Slider
          min={0}
          max={20}
          step={1}
          value={[settings.wastePercent]}
          onValueChange={(v) => set({ wastePercent: v[0] })}
          className="py-4"
        />
      </div>

      <div className="rounded-lg border bg-card p-4 space-y-1">
        <p className="text-sm text-muted-foreground">Wall area: {result.wallArea.toFixed(2)} sq ft</p>
        <p className="text-sm text-muted-foreground">Net area: {result.netArea.toFixed(2)} sq ft</p>
        <p className="text-lg font-semibold">Bricks: {result.bricksWithWaste} <span className="text-sm font-normal text-muted-foreground">(incl. waste)</span></p>
        <p className="text-sm text-muted-foreground">Mortar: {result.mortarCuFt.toFixed(2)} cu ft ({result.mortarBags} bags)</p>
        <p className="text-sm text-muted-foreground">Sand: {result.sandCuFt.toFixed(2)} cu ft</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => copyWithFeedback(summaryText)} className="min-h-11">
          Copy estimate
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">
          Download as text
        </Button>
      </div>
    </div>
  )
}