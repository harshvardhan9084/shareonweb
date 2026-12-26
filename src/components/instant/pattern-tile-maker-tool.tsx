'use client'

// Pattern Tile Maker — generates a seamless repeating tile from a shape and colors.
// All rendering happens on a canvas in this tab; no data leaves the device.

import { useCallback, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Shape = 'circle' | 'square' | 'diamond'

export function PatternTileMakerTool() {
  const settings = useToolSettings('pattern-tile-maker-settings-v1', {
    shape: 'circle' as Shape,
    tileSize: 256,
    bgColor: '#f0f0f0',
    shapeColor: '#3b82f6',
    shapeSize: 80,
    rotation: 0,
  })

  const [previewUrl, setPreviewUrl] = useState<string>('')

  const dataURLToBlob = useCallback((dataURL: string) => {
    const arr = dataURL.split(',')
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png'
    const bstr = atob(arr[1])
    let n = bstr.length
    const u8arr = new Uint8Array(n)
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n)
    }
    return new Blob([u8arr], { type: mime })
  }, [])

  const drawTile = useCallback(() => {
    const size = settings.tileSize
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas is not available in this browser.')
      return
    }

    ctx.fillStyle = settings.bgColor
    ctx.fillRect(0, 0, size, size)

    const half = size / 2
    const s = Math.min(settings.shapeSize, size / 2)
    ctx.fillStyle = settings.shapeColor

    const drawShape = (cx: number, cy: number, angle: number) => {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate((angle * Math.PI) / 180)
      ctx.fillStyle = settings.shapeColor
      if (settings.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(0, 0, s / 2, 0, Math.PI * 2)
        ctx.fill()
      } else if (settings.shape === 'square') {
        ctx.fillRect(-s / 2, -s / 2, s, s)
      } else {
        ctx.beginPath()
        ctx.moveTo(0, -s / 2)
        ctx.lineTo(s / 2, 0)
        ctx.lineTo(0, s / 2)
        ctx.lineTo(-s / 2, 0)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }

    // Draw center shape plus corner copies for seamless tiling
    drawShape(half, half, settings.rotation)
    drawShape(0, 0, settings.rotation)
    drawShape(size, 0, settings.rotation)
    drawShape(0, size, settings.rotation)
    drawShape(size, size, settings.rotation)

    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!previewUrl) {
      toast.error('Generate a pattern first.')
      return
    }
    const blob = dataURLToBlob(previewUrl)
    downloadBlob(blob, `pattern-tile-${settings.tileSize}.png`)
  }, [previewUrl, settings.tileSize, dataURLToBlob])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your pattern never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="shape-select">Shape</Label>
          <Select
            value={settings.shape}
            onValueChange={(v) => settings.set({ shape: v as Shape })}
          >
            <SelectTrigger id="shape-select" className="min-h-11 w-full">
              <SelectValue placeholder="Choose a shape" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="circle">Circle</SelectItem>
              <SelectItem value="square">Square</SelectItem>
              <SelectItem value="diamond">Diamond</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tile-size">Tile Size: {settings.tileSize}px</Label>
          <Slider
            id="tile-size"
            min={64}
            max={1024}
            step={32}
            value={[settings.tileSize]}
            onValueChange={([v]) => settings.set({ tileSize: v })}
            className="py-3"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="bg-color">Background Color</Label>
          <div className="flex items-center gap-2">
            <Input
              id="bg-color"
              type="color"
              value={settings.bgColor}
              onChange={(e) => settings.set({ bgColor: e.target.value })}
              className="min-h-11 w-16 p-1"
            />
            <code className="rounded border bg-background px-2 py-1 text-xs">{settings.bgColor}</code>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="shape-color">Shape Color</Label>
          <div className="flex items-center gap-2">
            <Input
              id="shape-color"
              type="color"
              value={settings.shapeColor}
              onChange={(e) => settings.set({ shapeColor: e.target.value })}
              className="min-h-11 w-16 p-1"
            />
            <code className="rounded border bg-background px-2 py-1 text-xs">{settings.shapeColor}</code>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="shape-size">Shape Size: {settings.shapeSize}px</Label>
          <Slider
            id="shape-size"
            min={16}
            max={settings.tileSize / 2}
            step={4}
            value={[settings.shapeSize]}
            onValueChange={([v]) => settings.set({ shapeSize: v })}
            className="py-3"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="rotation">Rotation: {settings.rotation}°</Label>
          <Slider
            id="rotation"
            min={0}
            max={360}
            step={5}
            value={[settings.rotation]}
            onValueChange={([v]) => settings.set({ rotation: v })}
            className="py-3"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={drawTile} className="min-h-11">
          Generate Pattern
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11" disabled={!previewUrl}>
          <Download className="mr-2 h-4 w-4" />
          Download PNG
        </Button>
      </div>

      {previewUrl && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="rounded-md border bg-background p-4">
            <img src={previewUrl} alt="Generated pattern tile" className="mx-auto aspect-square max-h-64 rounded shadow-sm" />
          </div>
        </div>
      )}
    </div>
  )
}
