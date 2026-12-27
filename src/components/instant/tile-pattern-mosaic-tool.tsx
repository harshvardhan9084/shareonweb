'use client'

// Tile Pattern Mosaic — generate a deterministic mosaic pattern from a palette.
// Uses a seeded PRNG and Canvas API. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  tileSize: 20,
  symmetry: 'mirror',
  seed: 1,
  width: 600,
  height: 600,
  format: 'png',
}

function hashSeed(seed: number): number {
  let h = seed >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  h ^= h >>> 16
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let a = hashSeed(seed)
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generateMosaic(colors: string[], tileSize: number, symmetry: string, seed: number, cols: number, rows: number): string[][] {
  const random = mulberry32(seed)
  const halfCols = Math.ceil(cols / 2)
  const halfRows = Math.ceil(rows / 2)
  const grid: string[][] = Array.from({ length: rows }, () => Array(cols).fill(colors[0]))

  for (let y = 0; y < halfRows; y++) {
    for (let x = 0; x < halfCols; x++) {
      const color = colors[Math.floor(random() * colors.length)]
      const mirrorX = symmetry === 'mirror' || symmetry === 'rotational'
      const mirrorY = symmetry === 'mirror' || symmetry === 'rotational'

      const xs = mirrorX ? [x, cols - 1 - x] : [x]
      const ys = mirrorY ? [y, rows - 1 - y] : [y]

      for (const yy of ys) {
        for (const xx of xs) {
          grid[yy][xx] = color
        }
      }
    }
  }

  return grid
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function TilePatternMosaicTool() {
  const [settings, set] = useToolSettings('tile-pattern-mosaic', DEFAULTS)
  const [colors, setColors] = useState<string[]>([])
  const [colorInput, setColorInput] = useState('#4f46e5')

  const effectiveColors = useMemo(() => {
    if (colors.length >= 2) return colors
    const ramp = ['#111111', '#333333', '#666666', '#999999', '#cccccc', '#eeeeee']
    return colors.length === 1 ? [colors[0], '#333333', '#666666', '#999999', '#cccccc', '#eeeeee'] : ramp
  }, [colors])

  const cols = Math.max(1, Math.floor(settings.width / settings.tileSize))
  const rows = Math.max(1, Math.floor(settings.height / settings.tileSize))
  const grid = useMemo(
    () => generateMosaic(effectiveColors, settings.tileSize, settings.symmetry, settings.seed, cols, rows),
    [effectiveColors, settings.tileSize, settings.symmetry, settings.seed, cols, rows]
  )

  const renderPng = useCallback((): Blob => {
    const canvas = document.createElement('canvas')
    canvas.width = settings.width
    canvas.height = settings.height
    const ctx = canvas.getContext('2d')!
    const size = settings.tileSize
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        ctx.fillStyle = grid[y][x]
        ctx.fillRect(x * size, y * size, size, size)
      }
    }
    const blob = canvas.toBlob((b) => b, 'image/png')
    return blob!
  }, [grid, settings.width, settings.height, settings.tileSize, rows, cols])

  const renderSvg = useCallback((): Blob => {
    const size = settings.tileSize
    let rects = ''
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        rects += `<rect x="${x * size}" y="${y * size}" width="${size}" height="${size}" fill="${grid[y][x]}"/>`
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${settings.width}" height="${settings.height}" viewBox="0 0 ${settings.width} ${settings.height}">${rects}</svg>`
    return new Blob([svg], { type: 'image/svg+xml' })
  }, [grid, settings.width, settings.height, settings.tileSize, rows, cols])

  const download = useCallback(() => {
    const ext = settings.format
    if (ext === 'svg') {
      downloadBlob(renderSvg(), `mosaic-${settings.seed}.svg`)
    } else {
      downloadBlob(renderPng(), `mosaic-${settings.seed}.png`)
    }
    toast.success(`Downloaded mosaic.${ext}`)
  }, [settings.format, settings.seed, renderSvg, renderPng])

  const addColor = useCallback(() => {
    if (colors.length >= 8) {
      toast.error('Maximum 8 colors allowed.')
      return
    }
    setColors((prev) => [...prev, colorInput])
  }, [colors.length, colorInput])

  const removeColor = useCallback((index: number) => {
    setColors((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const updateSeed = useCallback((value: string) => {
    const n = parseInt(value, 10)
    if (Number.isNaN(n)) {
      set({ seed: 1 })
      toast.error('Seed must be a number.')
    } else {
      set({ seed: n })
    }
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This pattern is generated entirely on this device. Nothing is uploaded." />

      <div className="space-y-2">
        <Label>Palette (2-8 colors)</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            value={colorInput}
            onChange={(e) => setColorInput(e.target.value)}
            className="h-11 w-16"
            aria-label="Pick a palette color"
          />
          <Button variant="outline" onClick={addColor} className="min-h-11">Add color</Button>
        </div>
        {colors.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {colors.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => removeColor(i)}
                className="h-11 min-w-11 rounded-md border px-2 text-xs font-medium text-white"
                style={{ backgroundColor: c }}
                aria-label={`Remove color ${c}`}
              >
                ✕
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="tile-size">Tile size (px)</Label>
          <Input
            id="tile-size"
            type="number"
            min={4}
            max={100}
            value={settings.tileSize}
            onChange={(e) => set({ tileSize: Math.max(4, Math.min(100, parseInt(e.target.value, 10) || 20)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seed">Seed</Label>
          <Input
            id="seed"
            type="number"
            value={settings.seed}
            onChange={(e) => updateSeed(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="symmetry">Symmetry</Label>
          <Select value={settings.symmetry} onValueChange={(v) => set({ symmetry: v })}>
            <SelectTrigger id="symmetry" className="min-h-11">
              <SelectValue placeholder="Symmetry" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="mirror">Mirror</SelectItem>
              <SelectItem value="rotational">Rotational</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="format">Format</Label>
          <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
            <SelectTrigger id="format" className="min-h-11">
              <SelectValue placeholder="Format" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="png">PNG</SelectItem>
              <SelectItem value="svg">SVG</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="width">Width (px)</Label>
          <Input
            id="width"
            type="number"
            min={100}
            max={2000}
            value={settings.width}
            onChange={(e) => set({ width: Math.max(100, Math.min(2000, parseInt(e.target.value, 10) || 600)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height">Height (px)</Label>
          <Input
            id="height"
            type="number"
            min={100}
            max={2000}
            value={settings.height}
            onChange={(e) => set({ height: Math.max(100, Math.min(2000, parseInt(e.target.value, 10) || 600)) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-md border border-border p-4">
        <div
          className="mx-auto grid h-64 w-full max-w-md"
          style={{
            gridTemplateColumns: `repeat(${Math.min(cols, 60)}, 1fr)`,
            gridTemplateRows: `repeat(${Math.min(rows, 60)}, 1fr)`,
          }}
        >
          {grid.slice(0, 60).map((row, y) =>
            row.slice(0, 60).map((color, x) => (
              <div key={`${y}-${x}`} style={{ backgroundColor: color }} />
            ))
          )}
        </div>
      </div>

      <Button onClick={download} className="min-h-11 w-full sm:w-auto">
        Download {settings.format.toUpperCase()}
      </Button>
    </div>
  )
}
