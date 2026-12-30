'use client'

// Safe Area Overlay — draws title-safe and action-safe guides over any frame
// resolution. Everything renders on a canvas in this tab; nothing leaves the device.

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  width: 1920,
  height: 1080,
  titleSafe: 90,
  actionSafe: 80,
  showGrid: true,
  showCrosshair: true,
  color: '#22c55e',
  opacity: 0.6,
}

const PRESETS: { label: string; width: number; height: number }[] = [
  { label: '1920 × 1080', width: 1920, height: 1080 },
  { label: '1280 × 720', width: 1280, height: 720 },
  { label: '3840 × 2160', width: 3840, height: 2160 },
  { label: '1080 × 1080', width: 1080, height: 1080 },
  { label: '1080 × 1920', width: 1080, height: 1920 },
]

function renderOverlay(width: number, height: number, settings: typeof DEFAULTS): Promise<Blob | null> | null {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, width, height)

  const drawSafe = (percent: number, label: string, dashed: boolean) => {
    const inset = (1 - percent / 100) / 2
    const x = width * inset
    const y = height * inset
    const w = width * (percent / 100)
    const h = height * (percent / 100)

    ctx.strokeStyle = settings.color
    ctx.lineWidth = Math.max(1, 2)
    ctx.setLineDash(dashed ? [8, 6] : [])
    ctx.strokeRect(x, y, w, h)

    ctx.setLineDash([])
    ctx.fillStyle = settings.color
    ctx.font = '16px system-ui, sans-serif'
    ctx.textBaseline = 'top'
    ctx.fillText(label, x + 6, y + 6)
  }

  ctx.globalAlpha = settings.opacity
  drawSafe(settings.titleSafe, 'TITLE SAFE', false)
  drawSafe(settings.actionSafe, 'ACTION SAFE', true)

  if (settings.showGrid) {
    ctx.strokeStyle = settings.color
    ctx.lineWidth = 1
    ctx.globalAlpha = settings.opacity * 0.5
    for (let i = 1; i < 3; i++) {
      const x = (width / 3) * i
      const y = (height / 3) * i
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  if (settings.showCrosshair) {
    ctx.strokeStyle = settings.color
    ctx.lineWidth = 1
    ctx.globalAlpha = settings.opacity * 0.7
    ctx.beginPath()
    ctx.moveTo(width / 2, 0)
    ctx.lineTo(width / 2, height)
    ctx.moveTo(0, height / 2)
    ctx.lineTo(width, height / 2)
    ctx.stroke()
  }

  ctx.globalAlpha = 1
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  )
}

export function CropSafeZonesTool() {
  const [settings, set] = useToolSettings('crop-safe-zones', DEFAULTS)
  const [widthInput, setWidthInput] = useState(String(settings.width))
  const [heightInput, setHeightInput] = useState(String(settings.height))

  const width = Math.min(1200, Math.max(1, Number(widthInput) || settings.width))
  const height = Math.min(1200, Math.max(1, Number(heightInput) || settings.height))

  const canvasRef = useCallback((node: HTMLCanvasElement | null) => {
    if (!node) return
    const ctx = node.getContext('2d')
    if (!ctx) return

    const scale = Math.min(1, 640 / width, 640 / height)
    const cw = Math.round(width * scale)
    const ch = Math.round(height * scale)
    node.width = cw
    node.height = ch

    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, cw, ch)

    const drawSafe = (percent: number, label: string, dashed: boolean) => {
      const inset = (1 - percent / 100) / 2
      const x = cw * inset
      const y = ch * inset
      const w = cw * (percent / 100)
      const h = ch * (percent / 100)

      ctx.strokeStyle = settings.color
      ctx.lineWidth = Math.max(1, 2 * scale)
      ctx.setLineDash(dashed ? [6 * scale, 4 * scale] : [])
      ctx.strokeRect(x, y, w, h)

      ctx.setLineDash([])
      ctx.fillStyle = settings.color
      ctx.font = `${Math.max(10, 14 * scale)}px system-ui, sans-serif`
      ctx.textBaseline = 'top'
      ctx.fillText(label, x + 4 * scale, y + 4 * scale)
    }

    ctx.globalAlpha = settings.opacity
    drawSafe(settings.titleSafe, 'TITLE SAFE', false)
    drawSafe(settings.actionSafe, 'ACTION SAFE', true)

    if (settings.showGrid) {
      ctx.strokeStyle = settings.color
      ctx.lineWidth = Math.max(0.5, 1 * scale)
      ctx.globalAlpha = settings.opacity * 0.5
      for (let i = 1; i < 3; i++) {
        const x = (cw / 3) * i
        const y = (ch / 3) * i
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, ch)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(cw, y)
        ctx.stroke()
      }
    }

    if (settings.showCrosshair) {
      ctx.strokeStyle = settings.color
      ctx.lineWidth = Math.max(0.5, 1 * scale)
      ctx.globalAlpha = settings.opacity * 0.7
      ctx.beginPath()
      ctx.moveTo(cw / 2, 0)
      ctx.lineTo(cw / 2, ch)
      ctx.moveTo(0, ch / 2)
      ctx.lineTo(cw, ch / 2)
      ctx.stroke()
    }

    ctx.globalAlpha = 1
  }, [width, height, settings])

  const [overlayBlob, setOverlayBlob] = useState<Promise<Blob | null> | null>(null)

  useEffect(() => {
    setOverlayBlob(renderOverlay(width, height, settings))
  }, [width, height, settings])

  const handleDownload = useCallback(async () => {
    if (!overlayBlob) {
      toast.error('Could not render the overlay.')
      return
    }
    const blob = await overlayBlob
    if (!blob) {
      toast.error('Could not render the overlay.')
      return
    }
    downloadBlob(blob, `safe-area-${width}x${height}.png`)
  }, [overlayBlob, width, height])

  const handleCopy = useCallback(() => {
    const titleInset = ((100 - settings.titleSafe) / 2).toFixed(2)
    const actionInset = ((100 - settings.actionSafe) / 2).toFixed(2)
    const text = `Title safe: ${settings.titleSafe}% (inset ${titleInset}%)\nAction safe: ${settings.actionSafe}% (inset ${actionInset}%)`
    copyWithFeedback(text)
  }, [settings])

  const handlePreset = (value: string) => {
    const p = PRESETS.find((x) => `${x.width}x${x.height}` === value)
    if (!p) return
    set({ width: p.width, height: p.height })
    setWidthInput(String(p.width))
    setHeightInput(String(p.height))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The preview and PNG export are rendered on this device with the Canvas API — nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="width-input">Width (px)</Label>
          <Input
            id="width-input"
            type="number"
            min={1}
            max={8000}
            value={widthInput}
            onChange={(e) => setWidthInput(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="height-input">Height (px)</Label>
          <Input
            id="height-input"
            type="number"
            min={1}
            max={8000}
            value={heightInput}
            onChange={(e) => setHeightInput(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="preset-select">Preset</Label>
          <Select value={`${width}x${height}`} onValueChange={handlePreset}>
            <SelectTrigger id="preset-select" className="min-h-11 w-full">
              <SelectValue placeholder="Pick a preset" />
            </SelectTrigger>
            <SelectContent>
              {PRESETS.map((p) => (
                <SelectItem key={`${p.width}x${p.height}`} value={`${p.width}x${p.height}`}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="title-slider">Title safe: {settings.titleSafe}%</Label>
        </div>
        <Slider
          id="title-slider"
          min={50}
          max={100}
          step={1}
          value={[settings.titleSafe]}
          onValueChange={([v]) => set({ titleSafe: v })}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="action-slider">Action safe: {settings.actionSafe}%</Label>
        </div>
        <Slider
          id="action-slider"
          min={50}
          max={100}
          step={1}
          value={[settings.actionSafe]}
          onValueChange={([v]) => set({ actionSafe: v })}
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center justify-between rounded-md border p-3">
          <Label htmlFor="grid-switch">Show grid</Label>
          <Switch
            id="grid-switch"
            checked={settings.showGrid}
            onCheckedChange={(v) => set({ showGrid: v })}
          />
        </div>
        <div className="flex items-center justify-between rounded-md border p-3">
          <Label htmlFor="crosshair-switch">Show crosshair</Label>
          <Switch
            id="crosshair-switch"
            checked={settings.showCrosshair}
            onCheckedChange={(v) => set({ showCrosshair: v })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="color-input">Overlay color</Label>
        <div className="flex items-center gap-3">
          <Input
            id="color-input"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="h-11 w-20"
          />
          <span className="text-sm text-muted-foreground">{settings.color}</span>
        </div>
      </div>

      <canvas ref={canvasRef} className="w-full rounded-md border bg-black" aria-label="Safe area overlay preview" />

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleDownload} className="min-h-11 flex-1">
          Download PNG
        </Button>
        <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1">
          Copy coordinates
        </Button>
      </div>
    </div>
  )
}
