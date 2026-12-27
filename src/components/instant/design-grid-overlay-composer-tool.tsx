'use client'

// Grid Overlay Composer — overlays a customizable grid (columns, gutter, margin,
// baseline) onto a pasted/uploaded image or blank canvas. Everything is drawn
// with the Canvas API in this tab; nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  columns: 12,
  gutter: 20,
  margin: 24,
  baseline: 8,
  opacity: 0.3,
  color: '#3b82f6',
  showBaseline: true,
  canvasWidth: 1200,
  canvasHeight: 800,
  mode: 'image' as 'image' | 'blank',
}

export function DesignGridOverlayComposerTool() {
  const [settings, set] = useToolSettings('design-grid-overlay-composer', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => setImage(img)
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }, [])

  const drawGrid = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.clearRect(0, 0, w, h)
    if (image) {
      ctx.drawImage(image, 0, 0, w, h)
    }
    ctx.globalAlpha = settings.opacity
    ctx.strokeStyle = settings.color
    ctx.lineWidth = 1

    const innerWidth = w - settings.margin * 2
    const usableWidth = innerWidth - settings.gutter * (settings.columns - 1)
    const colWidth = usableWidth / settings.columns

    for (let i = 0; i <= settings.columns; i++) {
      const x = settings.margin + i * (colWidth + settings.gutter)
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }

    if (settings.showBaseline && settings.baseline > 0) {
      for (let y = 0; y <= h; y += settings.baseline) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }, [image, settings])

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = settings.mode === 'blank' ? settings.canvasWidth : image?.naturalWidth || settings.canvasWidth
    const h = settings.mode === 'blank' ? settings.canvasHeight : image?.naturalHeight || settings.canvasHeight
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawGrid(ctx, w, h)
  }, [drawGrid, settings, image])

  const handlePaste = useCallback((text: string) => {
    try {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        set({ mode: 'image' })
      }
      img.src = text
    } catch {
      toast.error('Could not read pasted image.')
    }
  }, [set])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'grid-overlay.png')
    }, 'image/png')
  }, [])

  const cssDescription = useCallback(() => {
    const grid = `display: grid;\ngrid-template-columns: repeat(${settings.columns}, 1fr);\ngap: ${settings.gutter}px;\npadding: ${settings.margin}px;`
    const baseline = settings.showBaseline ? `\n/* baseline: ${settings.baseline}px */` : ''
    return grid + baseline
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything is drawn on this device with the Canvas API. Your image never leaves this tab." />

      <div className="space-y-2">
        <Label>Source</Label>
        <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'image' | 'blank' })}>
          <SelectTrigger id="mode" className="min-h-11">
            <SelectValue placeholder="Select source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="image">Image</SelectItem>
            <SelectItem value="blank">Blank canvas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.mode === 'image' && !image && (
        <DropZone
          onFiles={(files) => {
            const file = files[0]
            if (!file) return
            handleFile(file)
          }}
          title="Drop an image here"
          hint="or click to browse, paste with Ctrl+V"
          accept="image/*"
          multiple={false}
        />
      )}

      {settings.mode === 'image' && image && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => {
            const input = document.createElement('input')
            input.type = 'file'
            input.accept = 'image/*'
            input.onchange = () => {
              const file = input.files?.[0]
              if (file) handleFile(file)
            }
            input.click()
          }}>Replace image</Button>
          <TwoStepClear question="Clear image?" onErase={() => setImage(null)} />
        </div>
      )}

      {settings.mode === 'blank' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="canvas-width">Width</Label>
            <Input
              id="canvas-width"
              type="number"
              min={64}
              value={settings.canvasWidth}
              onChange={(e) => set({ canvasWidth: Number(e.target.value) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="canvas-height">Height</Label>
            <Input
              id="canvas-height"
              type="number"
              min={64}
              value={settings.canvasHeight}
              onChange={(e) => set({ canvasHeight: Number(e.target.value) })}
              className="min-h-11"
            />
          </div>
        </div>
      )}

      <div className="space-y-4 rounded-lg border p-4">
        <Label>Grid settings</Label>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="columns">Columns</Label>
            <Input
              id="columns"
              type="number"
              min={1}
              max={24}
              value={settings.columns}
              onChange={(e) => set({ columns: Math.max(1, Number(e.target.value)) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gutter">Gutter (px)</Label>
            <Input
              id="gutter"
              type="number"
              min={0}
              value={settings.gutter}
              onChange={(e) => set({ gutter: Math.max(0, Number(e.target.value)) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="margin">Margin (px)</Label>
            <Input
              id="margin"
              type="number"
              min={0}
              value={settings.margin}
              onChange={(e) => set({ margin: Math.max(0, Number(e.target.value)) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="baseline">Baseline (px)</Label>
            <Input
              id="baseline"
              type="number"
              min={0}
              value={settings.baseline}
              onChange={(e) => set({ baseline: Math.max(0, Number(e.target.value)) })}
              className="min-h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Opacity</Label>
          <Slider
            value={[settings.opacity]}
            min={0.05}
            max={1}
            step={0.05}
            onValueChange={([v]) => set({ opacity: v })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="grid-color">Grid color</Label>
          <Input
            id="grid-color"
            type="color"
            value={settings.color}
            onChange={(e) => set({ color: e.target.value })}
            className="min-h-11 w-24"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="show-baseline"
            type="checkbox"
            checked={settings.showBaseline}
            onChange={(e) => set({ showBaseline: e.target.checked })}
            className="h-5 w-5"
          />
          <Label htmlFor="show-baseline" className="mb-0">Show baseline</Label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={render} className="min-h-11">Render grid</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download PNG</Button>
        <Button variant="outline" onClick={() => copyWithFeedback(cssDescription())} className="min-h-11">Copy CSS</Button>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
