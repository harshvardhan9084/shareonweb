'use client'

// Grid Guide Overlay — draws a CSS grid overlay on an uploaded screenshot,
// generates the matching grid-template-columns CSS, and exports a PNG guide.
// All image processing happens on-device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { useFilePick, copyWithFeedback, PrivacyStrip, DropZone, formatBytes } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { columns: 12, gutter: 20, margin: 40, baseline: 8, maxWidth: 1280 }

export function LayoutGridGuidesTool() {
  const [settings, set] = useToolSettings('layout-grid-guides', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const drawGrid = useCallback((img: HTMLImageElement, cols: number, gutter: number, margin: number, baseline: number, maxWidth: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scale = Math.min(1, 900 / img.naturalWidth)
    const w = Math.round(img.naturalWidth * scale)
    const h = Math.round(img.naturalHeight * scale)
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0, w, h)
    const actualMax = Math.min(maxWidth * scale, w)
    const left = (w - actualMax) / 2
    const right = left + actualMax
    const gutterScaled = gutter * scale
    const marginScaled = margin * scale
    const innerLeft = left + marginScaled
    const innerRight = right - marginScaled
    const innerWidth = innerRight - innerLeft
    const colWidth = (innerWidth - (cols - 1) * gutterScaled) / cols
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.7)'
    ctx.lineWidth = 1
    for (let i = 0; i <= cols; i++) {
      const x = innerLeft + i * (colWidth + gutterScaled) - (i === cols ? gutterScaled : 0)
      ctx.beginPath()
      ctx.moveTo(x, marginScaled)
      ctx.lineTo(x, h - marginScaled)
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)'
    ctx.setLineDash([4, 4])
    ctx.strokeRect(left, marginScaled, actualMax, h - 2 * marginScaled)
    ctx.setLineDash([])
    if (baseline > 0) {
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)'
      const step = baseline * scale
      for (let y = marginScaled; y <= h - marginScaled; y += step) {
        ctx.beginPath()
        ctx.moveTo(left, y)
        ctx.lineTo(right, y)
        ctx.stroke()
      }
    }
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setImageName(file.name)
        setImageSize(file.size)
        drawGrid(img, settings.columns, settings.gutter, settings.margin, settings.baseline, settings.maxWidth)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [settings, drawGrid])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const updateSettings = useCallback((patch: Partial<typeof DEFAULTS>) => {
    set(patch)
    if (image) {
      drawGrid(image, patch.columns ?? settings.columns, patch.gutter ?? settings.gutter, patch.margin ?? settings.margin, patch.baseline ?? settings.baseline, patch.maxWidth ?? settings.maxWidth)
    }
  }, [image, settings, set, drawGrid])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Upload an image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'grid-overlay.png')
      }
    }, 'image/png')
  }, [])

  const cssBlock = `max-width: ${settings.maxWidth}px;\ngrid-template-columns: repeat(${settings.columns}, 1fr);\ngrid-gap: ${settings.gutter}px;\npadding: ${settings.margin}px;`

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your screenshot is read with the Canvas API in this tab and never leaves your device." />
      {input}
      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a screenshot here"
          hint="PNG or JPG — stays on this device"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="truncate max-w-40">{imageName}</span>
            <span>{formatBytes(imageSize)}</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={pick}>Replace image</Button>
          </div>
          <div className="rounded-md border border-border p-2">
            <canvas ref={canvasRef} className="w-full h-auto rounded" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="columns">Columns: {settings.columns}</Label>
              <Slider
                id="columns"
                min={1}
                max={24}
                step={1}
                value={[settings.columns]}
                onValueChange={(v) => updateSettings({ columns: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gutter">Gutter: {settings.gutter}px</Label>
              <Slider
                id="gutter"
                min={0}
                max={120}
                step={4}
                value={[settings.gutter]}
                onValueChange={(v) => updateSettings({ gutter: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="margin">Margin: {settings.margin}px</Label>
              <Slider
                id="margin"
                min={0}
                max={200}
                step={8}
                value={[settings.margin]}
                onValueChange={(v) => updateSettings({ margin: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="baseline">Baseline: {settings.baseline}px</Label>
              <Slider
                id="baseline"
                min={0}
                max={64}
                step={4}
                value={[settings.baseline]}
                onValueChange={(v) => updateSettings({ baseline: v[0] })}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="maxwidth">Max width: {settings.maxWidth}px</Label>
            <Input
              id="maxwidth"
              type="number"
              min={320}
              max={3840}
              step={16}
              value={settings.maxWidth}
              onChange={(e) => updateSettings({ maxWidth: Math.max(320, Math.min(3840, Number(e.target.value) || 1280)) })}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPng} className="min-h-11">Export PNG</Button>
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(cssBlock)}>Copy CSS</Button>
          </div>
          <div className="rounded-md border bg-background p-3">
            <pre className="text-xs whitespace-pre-wrap break-all font-mono">{cssBlock}</pre>
          </div>
        </div>
      )}
    </div>
  )
}
