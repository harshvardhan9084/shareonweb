'use client'

// Tile Set Builder — builds a sprite sheet of all unique edge combinations for
// a square base tile. Runs fully on-device with the Canvas API.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { north: 'grass', east: 'grass', south: 'grass', west: 'grass', size: 64 }

const EDGE_STYLES = ['grass', 'road', 'water'] as const
const EDGE_COLORS: Record<string, string> = { grass: '#4ade80', road: '#a8a29e', water: '#38bdf8' }
const EDGE_LABELS: Record<string, string> = { grass: 'Grass', road: 'Road', water: 'Water' }
const EDGE_NAMES = ['north', 'east', 'south', 'west'] as const

export function BoardGameTileSetBuilderTool() {
  const [settings, set] = useToolSettings('board-game-tile-set-builder', DEFAULTS)
  const [tileImage, setTileImage] = useState<string | null>(null)
  const [customColors, setCustomColors] = useState<Record<string, string>>({})

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setTileImage(reader.result as string)
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const isValidColor = useCallback((color: string) => {
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)
  }, [])

  const renderBaseTile = useCallback((ctx: CanvasRenderingContext2D, size: number) => {
    if (tileImage) {
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, size, size)
      }
      img.src = tileImage
    } else {
      ctx.fillStyle = '#e2e8f0'
      ctx.fillRect(0, 0, size, size)
      ctx.strokeStyle = '#94a3b8'
      ctx.lineWidth = 2
      ctx.strokeRect(1, 1, size - 2, size - 2)
    }
  }, [tileImage])

  const drawEdge = useCallback((ctx: CanvasRenderingContext2D, size: number, edge: string, color: string) => {
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineWidth = size / 6
    const inset = size / 12
    if (edge === 'north') {
      ctx.fillRect(0, 0, size, size / 5)
      ctx.beginPath()
      ctx.moveTo(inset, size / 5)
      ctx.lineTo(size - inset, size / 5)
      ctx.stroke()
    } else if (edge === 'east') {
      ctx.fillRect(size - size / 5, 0, size / 5, size)
      ctx.beginPath()
      ctx.moveTo(size - size / 5, inset)
      ctx.lineTo(size - size / 5, size - inset)
      ctx.stroke()
    } else if (edge === 'south') {
      ctx.fillRect(0, size - size / 5, size, size / 5)
      ctx.beginPath()
      ctx.moveTo(inset, size - size / 5)
      ctx.lineTo(size - inset, size - size / 5)
      ctx.stroke()
    } else {
      ctx.fillRect(0, 0, size / 5, size)
      ctx.beginPath()
      ctx.moveTo(size / 5, inset)
      ctx.lineTo(size / 5, size - inset)
      ctx.stroke()
    }
  }, [])

  const generate = useCallback(() => {
    const size = settings.size
    const colors = EDGE_NAMES.map((edge) => {
      const style = settings[edge] as string
      if (style === 'custom') {
        const custom = customColors[edge]
        if (!custom || !isValidColor(custom)) {
          toast.error(`Invalid color for ${edge} edge. Use hex like #ff0000.`)
          return null
        }
        return custom
      }
      return EDGE_COLORS[style]
    })

    if (colors.some((c) => c === null)) return

    const combos: string[][] = []
    const seen = new Set<string>()

    for (let a = 0; a < 4; a++) {
      for (let b = 0; b < 4; b++) {
        for (let c = 0; c < 4; c++) {
          for (let d = 0; d < 4; d++) {
            const combo = [EDGE_NAMES[a], EDGE_NAMES[b], EDGE_NAMES[c], EDGE_NAMES[d]]
            const key = combo.join('-')
            if (!seen.has(key)) {
              seen.add(key)
              combos.push(combo)
            }
          }
        }
      }
    }

    const cols = Math.ceil(Math.sqrt(combos.length))
    const rows = Math.ceil(combos.length / cols)
    const canvas = document.createElement('canvas')
    canvas.width = cols * size
    canvas.height = rows * size
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    combos.forEach((combo, i) => {
      const x = (i % cols) * size
      const y = Math.floor(i / cols) * size
      ctx.save()
      ctx.translate(x, y)
      renderBaseTile(ctx, size)
      combo.forEach((side, j) => {
        drawEdge(ctx, size, side, colors[j] as string)
      })
      ctx.restore()
    })

    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'tile-set-sprite.png')
        toast.success(`Generated ${combos.length} unique tiles.`)
      }
    }, 'image/png')
  }, [settings, customColors, tileImage, renderBaseTile, drawEdge, isValidColor])

  const setEdgeStyle = useCallback((edge: string, value: string) => {
    set({ [edge]: value })
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image and settings are processed entirely in this tab — nothing is sent anywhere." />
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={pick} className="min-h-11">Upload Base Tile</Button>
        <Button variant="outline" onClick={() => setTileImage(null)} className="min-h-11">Use Placeholder</Button>
      </div>
      {input}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {EDGE_NAMES.map((edge) => (
          <div key={edge} className="space-y-2">
            <Label htmlFor={`${edge}-select`} className="capitalize">{edge} Edge</Label>
            <Select value={settings[edge] as string} onValueChange={(v) => setEdgeStyle(edge, v)}>
              <SelectTrigger id={`${edge}-select`} className="min-h-11 w-full">
                <span className="capitalize">{EDGE_LABELS[settings[edge] as string] || 'Custom'}</span>
              </SelectTrigger>
              <SelectContent>
                {EDGE_STYLES.map((style) => (
                  <SelectItem key={style} value={style} className="capitalize">{EDGE_LABELS[style]}</SelectItem>
                ))}
                <SelectItem value="custom">Custom Color</SelectItem>
              </SelectContent>
            </Select>
            {settings[edge] === 'custom' && (
              <Input
                type="text"
                placeholder="#ff0000"
                value={customColors[edge] || ''}
                onChange={(e) => setCustomColors((prev) => ({ ...prev, [edge]: e.target.value }))}
                className="min-h-11 font-mono"
                aria-label={`${edge} custom color hex`}
              />
            )}
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="tile-size">Tile Size (px)</Label>
        <Input
          id="tile-size"
          type="number"
          min={16}
          max={256}
          value={settings.size}
          onChange={(e) => set({ size: Math.min(256, Math.max(16, Number(e.target.value) || 64)) })}
          className="min-h-11 w-32"
        />
      </div>
      <Button onClick={generate} className="min-h-11 w-full sm:w-auto">Generate Sprite Sheet</Button>
    </div>
  )
}
