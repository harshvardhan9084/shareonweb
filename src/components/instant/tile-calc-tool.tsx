'use client'

// Tile Calculator — computes how many tiles are needed for a floor area
// given room dimensions, tile size, and a wastage percentage. Everything
// runs on-device in this tab; no data leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  unit: 'm',
  tileSize: '60',
  wastage: 10,
}

const TILE_SIZES = [
  { value: '30', label: '30 × 30 cm' },
  { value: '45', label: '45 × 45 cm' },
  { value: '60', label: '60 × 60 cm' },
  { value: '80', label: '80 × 80 cm' },
  { value: '120', label: '120 × 60 cm' },
]

export function TileCalcTool() {
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [result, setResult] = useState<{ tiles: number; area: number; order: number } | null>(null)
  const [settings, set] = useToolSettings('tile-calc', DEFAULTS)

  const run = useCallback(() => {
    const len = parseFloat(length)
    const wid = parseFloat(width)
    if (!length.trim() || !width.trim() || isNaN(len) || isNaN(wid) || len <= 0 || wid <= 0) {
      toast.error('Enter positive numbers for both length and width.')
      return
    }

    const factor = settings.unit === 'ft' ? 0.3048 : 1
    const lenM = len * factor
    const widM = wid * factor
    const area = lenM * widM

    const tileCm = parseFloat(settings.tileSize)
    if (isNaN(tileCm) || tileCm <= 0) {
      toast.error('Pick a valid tile size.')
      return
    }
    const tileArea = (tileCm / 100) * (tileCm / 100)
    const rawTiles = area / tileArea
    const withWastage = rawTiles * (1 + settings.wastage / 100)
    const tiles = Math.ceil(withWastage)
    const order = Math.ceil(tiles)
    setResult({ tiles, area, order })
  }, [length, width, settings])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `Area: ${result.area.toFixed(2)} m²\nTiles needed (incl. wastage): ${result.tiles}\nOrder quantity: ${result.order}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math happens in this tab. Nothing is sent to any server." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="room-length">Room length</Label>
          <Input
            id="room-length"
            type="number"
            min="0.01"
            step="0.01"
            placeholder={settings.unit === 'm' ? 'e.g. 4.5' : 'e.g. 14'}
            value={length}
            onChange={(e) => setLength(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="room-width">Room width</Label>
          <Input
            id="room-width"
            type="number"
            min="0.01"
            step="0.01"
            placeholder={settings.unit === 'm' ? 'e.g. 3.2' : 'e.g. 10'}
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="unit-select">Unit</Label>
          <Select
            value={settings.unit}
            onValueChange={(v) => set({ unit: v })}
          >
            <SelectTrigger id="unit-select" className="min-h-11 w-full">
              <span>{settings.unit === 'm' ? 'Meters' : 'Feet'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="m">Meters</SelectItem>
              <SelectItem value="ft">Feet</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tile-select">Tile size</Label>
          <Select
            value={settings.tileSize}
            onValueChange={(v) => set({ tileSize: v })}
          >
            <SelectTrigger id="tile-select" className="min-h-11 w-full">
              <span>{TILE_SIZES.find((t) => t.value === settings.tileSize)?.label}</span>
            </SelectTrigger>
            <SelectContent>
              {TILE_SIZES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="wastage">Wastage percentage</Label>
        <div className="flex items-center gap-3">
          <input
            id="wastage"
            type="range"
            min="0"
            max="25"
            step="1"
            value={settings.wastage}
            onChange={(e) => set({ wastage: parseInt(e.target.value, 10) })}
            className="min-h-11 flex-1"
          />
          <span className="w-12 text-right text-sm font-medium">{settings.wastage}%</span>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate tiles
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-xs text-muted-foreground">Area</div>
              <div className="text-lg font-semibold">{result.area.toFixed(2)} m²</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Tiles needed</div>
              <div className="text-lg font-semibold">{result.tiles}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Order</div>
              <div className="text-lg font-semibold">{result.order}</div>
            </div>
          </div>
          <Button variant="outline" size="sm" className="min-h-11 w-full" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}
