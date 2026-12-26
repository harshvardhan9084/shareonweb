'use client'

// Safe Area Overlay — draws title-safe and action-safe guides on a canvas
// for any resolution. Everything is computed locally with the Canvas API;
// no pixels or dimensions leave this device.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const PRESETS = [
  { label: 'HD 720p', width: 1280, height: 720 },
  { label: 'Full HD 1080p', width: 1920, height: 1080 },
  { label: '4K UHD', width: 3840, height: 2160 },
  { label: 'Vertical 9:16', width: 1080, height: 1920 },
  { label: 'Square 1:1', width: 1080, height: 1080 },
]

export function CropSafeZonesTool() {
  const [settings, setSettings] = useToolSettings('crop-safe-zones', {
    width: 1920,
    height: 1080,
    titleSafe: 80,
    actionSafe: 90,
    preset: 'Full HD 1080p',
  })

  const [width, setWidth] = useState(settings.width)
  const [height, setHeight] = useState(settings.height)
  const [titleSafe, setTitleSafe] = useState(settings.titleSafe)
  const [actionSafe, setActionSafe] = useState(settings.actionSafe)
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null)

  const draw = useCallback(() => {
    if (!canvasRef) return
    const canvas = canvasRef
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = width
    const h = height

    if (w < 1 || h < 1 || w > 10000 || h > 10000) return

    canvas.width = w
    canvas.height = h

    // Checkerboard background (lighter than pure white to reduce eye strain)
    const tile = 24
    ctx.fillStyle = '#f4f4f5'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#e4e4e7'
    for (let y = 0; y < h; y += tile) {
      for (let x = 0; x < w; x += tile) {
        if ((Math.floor(x / tile) + Math.floor(y / tile)) % 2 === 0) {
          ctx.fillRect(x, y, tile, tile)
        }
      }
    }

    // Action-safe rectangle (outer, green)
    const aw = w * (actionSafe / 100)
    const ah = h * (actionSafe / 100)
    const ax = (w - aw) / 2
    const ay = (h - ah) / 2
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.85)'
    ctx.lineWidth = Math.max(2, Math.round(w / 480))
    ctx.strokeRect(ax, ay, aw, ah)

    // Title-safe rectangle (inner, red)
    const tw = w * (titleSafe / 100)
    const th = h * (titleSafe / 100)
    const tx = (w - tw) / 2
    const ty = (h - th) / 2
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'
    ctx.lineWidth = Math.max(2, Math.round(w / 480))
    ctx.strokeRect(tx, ty, tw, th)

    // Corner tick marks on action-safe
    const tick = Math.max(12, Math.round(w / 80))
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.9)'
    ctx.lineWidth = Math.max(2, Math.round(w / 640))
    const corners = [
      [ax, ay], [ax + aw, ay], [ax, ay + ah], [ax + aw, ay + ah],
    ]
    for (const [cx, cy] of corners) {
      ctx.beginPath()
      ctx.moveTo(cx - tick, cy)
      ctx.lineTo(cx + tick, cy)
      ctx.moveTo(cx, cy - tick)
      ctx.lineTo(cx, cy + tick)
      ctx.stroke()
    }

    // Center crosshair (subtle)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(w / 2, h / 2 - 16)
    ctx.lineTo(w / 2, h / 2 + 16)
    ctx.moveTo(w / 2 - 16, h / 2)
    ctx.lineTo(w / 2 + 16, h / 2)
    ctx.stroke()
  }, [canvasRef, width, height, titleSafe, actionSafe])

  useEffect(() => {
    draw()
  }, [draw])

  const applyPreset = useCallback((label: string) => {
    const preset = PRESETS.find((p) => p.label === label)
    if (!preset) return
    setWidth(preset.width)
    setHeight(preset.height)
    setTitleSafe(80)
    setActionSafe(90)
    settings.preset = label
    settings.width = preset.width
    settings.height = preset.height
    settings.titleSafe = 80
    settings.actionSafe = 90
  }, [settings])

  const handleWidthChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw === '') {
      setWidth(0)
      return
    }
    const v = Number(raw)
    if (!Number.isFinite(v) || v < 1) {
      toast.error('Width must be a positive number.')
      return
    }
    if (v > 10000) {
      toast.error('Width is too large (max 10000).')
      return
    }
    setWidth(Math.round(v))
    settings.width = Math.round(v)
  }, [settings])

  const handleHeightChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (raw === '') {
      setHeight(0)
      return
    }
    const v = Number(raw)
    if (!Number.isFinite(v) || v < 1) {
      toast.error('Height must be a positive number.')
      return
    }
    if (v > 10000) {
      toast.error('Height is too large (max 10000).')
      return
    }
    setHeight(Math.round(v))
    settings.height = Math.round(v)
  }, [settings])

  const handleTitleSafeChange = useCallback((v: number[]) => {
    setTitleSafe(v[0])
    settings.titleSafe = v[0]
  }, [settings])

  const handleActionSafeChange = useCallback((v: number[]) => {
    setActionSafe(v[0])
    settings.actionSafe = v[0]
  }, [settings])

  const downloadPng = useCallback(() => {
    if (!canvasRef) return
    if (width < 1 || height < 1) {
      toast.error('Enter a valid resolution first.')
      return
    }
    canvasRef.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const name = `safe-area-${width}x${height}.png`
      downloadBlob(blob, name)
    }, 'image/png')
  }, [canvasRef, width, height])

  const resetToDefaults = useCallback(() => {
    setWidth(1920)
    setHeight(1080)
    setTitleSafe(80)
    setActionSafe(90)
    settings.preset = 'Full HD 1080p'
    settings.width = 1920
    settings.height = 1080
    settings.titleSafe = 80
    settings.actionSafe = 90
  }, [settings])

  const previewText = useMemo(() => `${width} × ${height}`, [width, height])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your frame is never uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="preset">Preset</Label>
          <Select value={settings.preset} onValueChange={applyPreset}>
            <SelectTrigger id="preset" className="min-h-11">
              <SelectValue placeholder="Choose a preset" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={p.label} value={p.label}>{p.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="width-input">Width (px)</Label>
          <div className="flex items-center gap-2">
            <Input
              id="width-input"
              type="number"
              min={1}
              max={10000}
              value={width || ''}
              onChange={handleWidthChange}
              className="min-h-11"
            />
            <span aria-hidden="true" className="text-muted-foreground">×</span>
            <Input
              id="height-input"
              type="number"
              min={1}
              max={10000}
              value={height || ''}
              onChange={handleHeightChange}
              aria-label="Height (px)"
              className="min-h-11"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="title-safe">Title Safe ({titleSafe}%)</Label>
          </div>
          <Slider
            id="title-safe"
            min={50}
            max={98}
            step={1}
            value={[titleSafe]}
            onValueChange={handleTitleSafeChange}
            className="py-2"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="action-safe">Action Safe ({actionSafe}%)</Label>
          </div>
          <Slider
            id="action-safe"
            min={60}
            max={99}
            step={1}
            value={[actionSafe]}
            onValueChange={handleActionSafeChange}
            className="py-2"
          />
        </div>
      </div>

      <div className="rounded-lg border border-border p-3">
        <canvas
          ref={setCanvasRef}
          className="h-auto w-full rounded-md"
          aria-label={`Safe area overlay preview at ${previewText}`}
          role="img"
        />
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Preview: {previewText} — red = title-safe, green = action-safe
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          onClick={downloadPng}
          className="min-h-11 flex-1 sm:flex-none"
        >
          <Download className="mr-2 h-4 w-4" />
          Download PNG
        </Button>
        <Button
          variant="outline"
          onClick={resetToDefaults}
          className="min-h-11 flex-1 sm:flex-none"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>
    </div>
  )
}
