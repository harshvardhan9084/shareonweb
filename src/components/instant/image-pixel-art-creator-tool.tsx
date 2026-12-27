'use client'

// Pixel Art Creator — draw on a grid canvas with a custom palette, then
// upscale with nearest-neighbor and download as PNG. All pixel math runs
// in this tab via the Canvas API; nothing leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  gridSize: 16,
  outputSize: 512,
  showGrid: true,
  currentColor: '#000000',
}

const PRESET_COLORS = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff']

export function ImagePixelArtCreatorTool() {
  const [settings, set] = useToolSettings('image-pixel-art-creator', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tool, setTool] = useState<'paint' | 'eraser' | 'picker'>('paint')
  const [isDrawing, setIsDrawing] = useState(false)

  const paintPixel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const cell = Math.floor(rect.width / settings.gridSize)
    const x = Math.floor((e.clientX - rect.left) / cell)
    const y = Math.floor((e.clientY - rect.top) / cell)
    if (x < 0 || y < 0 || x >= settings.gridSize || y >= settings.gridSize) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (tool === 'picker') {
      const data = ctx.getImageData(x * cell, y * cell, 1, 1).data
      const hex = `#${[data[0], data[1], data[2]].map(n => n.toString(16).padStart(2, '0')).join('')}`
      set({ currentColor: hex })
      setTool('paint')
      return
    }
    ctx.fillStyle = tool === 'eraser' ? '#ffffff' : settings.currentColor
    ctx.fillRect(x * cell, y * cell, cell, cell)
    if (settings.showGrid) {
      ctx.strokeStyle = 'rgba(0,0,0,0.1)'
      ctx.strokeRect(x * cell, y * cell, cell, cell)
    }
  }, [settings.gridSize, settings.currentColor, settings.showGrid, tool, set])

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const size = Math.min(480, settings.gridSize * 16)
    canvas.width = size
    canvas.height = size
    clearCanvas()
  }, [settings.gridSize, clearCanvas])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scale = settings.outputSize / settings.gridSize
    const out = document.createElement('canvas')
    out.width = settings.outputSize
    out.height = settings.outputSize
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvas, 0, 0, settings.outputSize, settings.outputSize)
    if (settings.showGrid) {
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'
      ctx.lineWidth = 1
      for (let i = 1; i < settings.gridSize; i++) {
        ctx.beginPath()
        ctx.moveTo(i * scale, 0)
        ctx.lineTo(i * scale, settings.outputSize)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, i * scale)
        ctx.lineTo(settings.outputSize, i * scale)
        ctx.stroke()
      }
    }
    out.toBlob(blob => {
      if (blob) downloadBlob(blob, 'pixel-art.png')
      else toast.error('Could not generate the PNG.')
    })
  }, [settings.outputSize, settings.gridSize, settings.showGrid])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All drawing and upscaling happens in this tab — nothing is uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="grid-size">Grid size</Label>
          <Select value={String(settings.gridSize)} onValueChange={(v) => set({ gridSize: Number(v) })}>
            <SelectTrigger id="grid-size" className="min-h-11">
              <span>{settings.gridSize}×{settings.gridSize}</span>
            </SelectTrigger>
            <SelectContent>
              {[8, 16, 24, 32, 48, 64].map(n => (
                <SelectItem key={n} value={String(n)}>{n}×{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="output-size">Output size (px)</Label>
          <Input
            id="output-size"
            type="number"
            min={16}
            max={2048}
            step={16}
            value={settings.outputSize}
            onChange={(e) => set({ outputSize: Math.max(16, Math.min(2048, Number(e.target.value))) })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(['paint', 'eraser', 'picker'] as const).map(t => (
          <Button
            key={t}
            variant={tool === t ? 'default' : 'outline'}
            className="min-h-11 capitalize"
            onClick={() => setTool(t)}
          >
            {t === 'picker' ? 'Eyedropper' : t}
          </Button>
        ))}
        <Button variant="outline" className="min-h-11" onClick={clearCanvas}>Clear</Button>
      </div>
      <div className="space-y-2">
        <Label>Palette</Label>
        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.map(color => (
            <button
              key={color}
              type="button"
              aria-label={`Select color ${color}`}
              className={`h-11 w-11 rounded-md border-2 ${settings.currentColor === color ? 'border-ring' : 'border-border'}`}
              style={{ backgroundColor: color }}
              onClick={() => set({ currentColor: color })}
            />
          ))}
          <Input
            type="color"
            aria-label="Custom color"
            value={settings.currentColor}
            onChange={(e) => set({ currentColor: e.target.value })}
            className="h-11 w-12 cursor-pointer border-border p-1"
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="show-grid"
            checked={settings.showGrid}
            onCheckedChange={(v) => set({ showGrid: v })}
          />
          <Label htmlFor="show-grid">Show grid</Label>
        </div>
        <Button className="min-h-11" onClick={exportPng}>Download PNG</Button>
      </div>
      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          className="max-w-full touch-none rounded-md border border-border"
          style={{ aspectRatio: '1 / 1', width: 'min(100%, 480px)' }}
          onPointerDown={(e) => { setIsDrawing(true); paintPixel(e) }}
          onPointerMove={(e) => { if (isDrawing) paintPixel(e) }}
          onPointerUp={() => setIsDrawing(false)}
          onPointerLeave={() => setIsDrawing(false)}
        />
      </div>
    </div>
  )
}
