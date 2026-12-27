'use client'

// Random Map Generator — generates a playable random tile map for board games
// using a simple noise algorithm and post-processing to eliminate isolated
// water/mountain regions. Everything runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  size: 8,
  seed: 'forest',
  waterChance: 0.25,
  mountainChance: 0.2,
  forestChance: 0.2,
  showLegend: true,
}

const TILE_COLORS: Record<string, string> = {
  grass: '#7cb342',
  water: '#2196f3',
  mountain: '#9e9e9e',
  forest: '#2e7d32',
}

const TILE_NAMES: Record<string, string> = {
  grass: 'Grass',
  water: 'Water',
  mountain: 'Mountain',
  forest: 'Forest',
}

function hashSeed(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(a: number): () => number {
  return function () {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generateMap(size: number, seed: string, waterChance: number, mountainChance: number, forestChance: number): string[][] {
  const rng = mulberry32(hashSeed(seed || 'default'))
  const map: string[][] = Array.from({ length: size }, () => Array(size).fill('grass'))

  // Base noise: fill with random tiles weighted by chances
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = rng()
      if (r < waterChance) map[y][x] = 'water'
      else if (r < waterChance + mountainChance) map[y][x] = 'mountain'
      else if (r < waterChance + mountainChance + forestChance) map[y][x] = 'forest'
      else map[y][x] = 'grass'
    }
  }

  // Post-process: remove isolated water/mountain regions (size 1)
  const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]]
  const visited = Array.from({ length: size }, () => Array(size).fill(false))

  const flood = (x: number, y: number, target: string): { cells: [number, number][], border: boolean } => {
    let cells: [number, number][] = []
    let border = false
    const stack: [number, number][] = [[x, y]]
    while (stack.length) {
      const [cx, cy] = stack.pop()!
      if (visited[cy][cx]) continue
      visited[cy][cx] = true
      cells.push([cx, cy])
      for (const [dx, dy] of directions) {
        const nx = cx + dx, ny = cy + dy
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) {
          border = true
          continue
        }
        if (map[ny][nx] === target && !visited[ny][nx]) stack.push([nx, ny])
      }
    }
    return { cells, border }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = map[y][x]
      if ((t === 'water' || t === 'mountain') && !visited[y][x]) {
        const { cells, border } = flood(x, y, t)
        if (cells.length === 1 && !border) {
          const [cx, cy] = cells[0]
          // Replace with grass or forest
          const r = rng()
          map[cy][cx] = r < 0.5 ? 'grass' : 'forest'
        }
      }
    }
  }

  return map
}

function drawMap(canvas: HTMLCanvasElement, map: string[][], showLegend: boolean) {
  const size = map.length
  const cell = 48
  const legendHeight = showLegend ? 48 : 0
  canvas.width = size * cell
  canvas.height = size * cell + legendHeight
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      ctx.fillStyle = TILE_COLORS[map[y][x]] || '#ccc'
      ctx.fillRect(x * cell, y * cell, cell, cell)
      ctx.strokeStyle = 'rgba(0,0,0,0.1)'
      ctx.strokeRect(x * cell, y * cell, cell, cell)
    }
  }

  if (showLegend) {
    const legendY = size * cell + 8
    ctx.font = '12px sans-serif'
    ctx.fillStyle = '#333'
    let x = 8
    for (const [key, name] of Object.entries(TILE_NAMES)) {
      ctx.fillStyle = TILE_COLORS[key]
      ctx.fillRect(x, legendY, 16, 16)
      ctx.fillStyle = '#333'
      ctx.fillText(name, x + 20, legendY + 13)
      x += 20 + ctx.measureText(name).width + 16
    }
  }
}

export function BoardGameRandomMapGeneratorTool() {
  const [settings, set] = useToolSettings('board-game-random-map-generator', DEFAULTS)
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null)

  const size = useMemo(() => Math.max(2, Math.min(20, settings.size || 8)), [settings.size])

  const map = useMemo(() => generateMap(size, settings.seed, settings.waterChance, settings.mountainChance, settings.forestChance), [size, settings.seed, settings.waterChance, settings.mountainChance, settings.forestChance])

  const redraw = useCallback(() => {
    if (canvasRef) {
      drawMap(canvasRef, map, settings.showLegend)
    }
  }, [canvasRef, map, settings.showLegend])

  // Draw whenever map or legend changes
  const drawEffect = useCallback(() => {
    redraw()
  }, [redraw])

  // Use effect to draw after render
  const { useEffect } = require('react') as typeof import('react')
  useEffect(drawEffect, [drawEffect])

  const newSeed = useCallback(() => {
    const s = Math.random().toString(36).slice(2, 8)
    set({ seed: s })
  }, [set])

  const exportPNG = useCallback(() => {
    if (!canvasRef) {
      toast.error('Generate the map first.')
      return
    }
    redraw()
    canvasRef.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'random-map.png')
      } else {
        toast.error('Could not create image.')
      }
    }, 'image/png')
  }, [canvasRef, redraw])

  const setSize = useCallback((v: number) => {
    const clamped = Math.max(2, Math.min(20, v))
    set({ size: clamped })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All generation and export happens in this tab — nothing is uploaded." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="size">Grid size ({size}×{size})</Label>
          <Input
            id="size"
            type="number"
            min={2}
            max={20}
            value={settings.size}
            onChange={(e) => setSize(parseInt(e.target.value) || 8)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="seed">Seed</Label>
          <div className="flex gap-2">
            <Input
              id="seed"
              value={settings.seed}
              onChange={(e) => set({ seed: e.target.value })}
              className="min-h-11 flex-1"
            />
            <Button variant="outline" className="min-h-11" onClick={newSeed}>
              New seed
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="water">Water chance</Label>
          <Input
            id="water"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={settings.waterChance}
            onChange={(e) => set({ waterChance: parseFloat(e.target.value) || 0.25 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mountain">Mountain chance</Label>
          <Input
            id="mountain"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={settings.mountainChance}
            onChange={(e) => set({ mountainChance: parseFloat(e.target.value) || 0.2 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="forest">Forest chance</Label>
          <Input
            id="forest"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={settings.forestChance}
            onChange={(e) => set({ forestChance: parseFloat(e.target.value) || 0.2 })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Switch
            id="legend"
            checked={settings.showLegend}
            onCheckedChange={(v) => set({ showLegend: v })}
          />
          <Label htmlFor="legend" className="text-sm">Show legend in export</Label>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={redraw} className="min-h-11">Generate</Button>
          <Button variant="outline" className="min-h-11" onClick={exportPNG}>
            Export PNG
          </Button>
        </div>
      </div>

      <div className="flex justify-center overflow-x-auto">
        <canvas
          ref={setCanvasRef}
          className="max-w-full rounded-md border border-border shadow-sm"
          aria-label="Generated map preview"
        />
      </div>
    </div>
  )
}
