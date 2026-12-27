'use client'

// Pattern Tile Maker — creates seamless repeating pattern tiles using the Canvas API.
// Everything runs on-device; no images are uploaded anywhere.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  shape: 'circle',
  size: 128,
  spacing: 16,
  offset: false,
  background: '#f8fafc',
  color: '#0f172a',
}

const SHAPES = [
  { value: 'circle', label: 'Circle' },
  { value: 'square', label: 'Square' },
  { value: 'diamond', label: 'Diamond' },
  { value: 'plus', label: 'Plus' },
  { value: 'star', label: 'Star' },
]

export function PatternTileMakerTool() {
  const [settings, set] = useToolSettings('pattern-tile-maker', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tileUrl, setTileUrl] = useState<string>('')

  const drawShape = useCallback((ctx: CanvasRenderingContext2D, shape: string, x: number, y: number, r: number) => {
    ctx.beginPath()
    switch (shape) {
      case 'circle':
        ctx.arc(x, y, r, 0, Math.PI * 2)
        break
      case 'square':
        ctx.rect(x - r, y - r, r * 2, r * 2)
        break
      case 'diamond':
        ctx.moveTo(x, y - r)
        ctx.lineTo(x + r, y)
        ctx.lineTo(x, y + r)
        ctx.lineTo(x - r, y)
        ctx.closePath()
        break
      case 'plus':
        ctx.rect(x - r / 3, y - r, (r * 2) / 3, r * 2)
        ctx.rect(x - r, y - r / 3, r * 2, (r * 2) / 3)
        break
      case 'star':
        const spikes = 5
        const outer = r
        const inner = r * 0.4
        for (let i = 0; i < spikes * 2; i++) {
          const rad = (i * Math.PI) / spikes - Math.PI / 2
          const len = i % 2 === 0 ? outer : inner
          const px = x + Math.cos(rad) * len
          const py = y + Math.sin(rad) * len
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        break
    }
    ctx.fill()
  }, [])

  const drawTile = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const size = settings.size
    const spacing = settings.spacing
    canvas.width = size
    canvas.height = size

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = settings.background
    ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = settings.color

    const cell = size + spacing
    const rows = Math.ceil((size + cell) / cell) + 1
    const cols = Math.ceil((size + cell) / cell) + 1

    for (let r = -1; r < rows; r++) {
      for (let c = -1; c < cols; c++) {
        let x = c * cell + (size / 2)
        let y = r * cell + (size / 2)
        if (settings.offset && r % 2 === 1) x += cell / 2
        if (x < -size || x > size + size || y < -size || y > size + size) continue
        drawShape(ctx, settings.shape, x, y, size / 2)
      }
    }

    setTileUrl(canvas.toDataURL('image/png'))
  }, [settings, drawShape])

  useEffect(() => {
    drawTile()
  }, [drawTile])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('No tile to download yet.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'pattern-tile.png')
      else toast.error('Could not create image.')
    }, 'image/png')
  }

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Patterns are generated with the Canvas API on this device — nothing is uploaded." />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shape">Shape</Label>
            <Select value={settings.shape} onValueChange={(v) => set({ shape: v })}>
              <SelectTrigger id="shape" className="min-h-11">
                <SelectValue placeholder="Pick a shape" />
              </SelectTrigger>
              <SelectContent>
                {SHAPES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="size">Tile size: {settings.size}px</Label>
            <Slider
              id="size"
              min={64}
              max={512}
              step={16}
              value={[settings.size]}
              onValueChange={([v]) => set({ size: v })}
              className="min-h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="spacing">Spacing: {settings.spacing}px</Label>
            <Slider
              id="spacing"
              min={0}
              max={128}
              step={4}
              value={[settings.spacing]}
              onValueChange={([v]) => set({ spacing: v })}
              className="min-h-11"
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="space-y-2 flex-1">
              <Label htmlFor="background">Background</Label>
              <Input
                id="background"
                type="color"
                value={settings.background}
                onChange={(e) => set({ background: e.target.value })}
                className="min-h-11 w-full"
              />
            </div>
            <div className="space-y-2 flex-1">
              <Label htmlFor="color">Shape color</Label>
              <Input
                id="color"
                type="color"
                value={settings.color}
                onChange={(e) => set({ color: e.target.value })}
                className="min-h-11 w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="offset"
              type="checkbox"
              checked={settings.offset}
              onChange={(e) => set({ offset: e.target.checked })}
              className="h-5 w-5"
            />
            <Label htmlFor="offset" className="text-sm">Offset odd rows (brick pattern)</Label>
          </div>

          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>

        <div className="space-y-4">
          <Label>Live tile preview</Label>
          <div className="rounded-lg border p-4">
            <canvas ref={canvasRef} className="mx-auto block max-w-full rounded" />
          </div>
          {tileUrl && (
            <div className="space-y-2">
              <Label>Seamless repeat preview</Label>
              <div
                className="rounded-lg border"
                style={{
                  backgroundImage: `url(${tileUrl})`,
                  backgroundSize: `${settings.size}px ${settings.size}px`,
                  height: 200,
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
