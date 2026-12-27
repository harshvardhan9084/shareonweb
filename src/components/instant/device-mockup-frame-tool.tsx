'use client'

// Device Mockup — frame a screenshot inside a phone or laptop mockup.
// The frame is drawn with the Canvas API in this tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { frame: 'phone', background: '#e2e8f0' }

const FRAME_PRESETS = {
  phone: { width: 360, height: 740, bezel: 18, radius: 36 },
  laptop: { width: 720, height: 460, bezel: 16, radius: 12 },
}

function drawMockup(canvas: HTMLCanvasElement, img: HTMLImageElement, frame: string, background: string) {
  const preset = FRAME_PRESETS[frame as keyof typeof FRAME_PRESETS]
  const scale = Math.min((preset.width - preset.bezel * 2) / img.width, (preset.height - preset.bezel * 2) / img.height)
  const drawW = Math.round(img.width * scale)
  const drawH = Math.round(img.height * scale)
  const x = Math.round((preset.width - drawW) / 2)
  const y = Math.round((preset.height - drawH) / 2)

  canvas.width = preset.width
  canvas.height = preset.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = background
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x - preset.bezel, y - preset.bezel, drawW + preset.bezel * 2, drawH + preset.bezel * 2, preset.radius)
  ctx.clip()
  ctx.fillStyle = '#000'
  ctx.fillRect(x - preset.bezel, y - preset.bezel, drawW + preset.bezel * 2, drawH + preset.bezel * 2)
  ctx.restore()

  ctx.drawImage(img, x, y, drawW, drawH)

  ctx.strokeStyle = 'rgba(0,0,0,0.15)'
  ctx.lineWidth = 1
  ctx.strokeRect(x - 0.5, y - 0.5, drawW + 1, drawH + 1)
}

export function DeviceMockupFrameTool() {
  const [settings, set] = useToolSettings('device-mockup-frame', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useCallback((node: HTMLCanvasElement | null) => {
    if (node && image) {
      drawMockup(node, image, settings.frame, settings.background)
    }
  }, [image, settings.frame, settings.background])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image. Try a PNG, JPG, or WebP.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const handleDownload = useCallback(() => {
    const canvas = document.querySelector('canvas[data-mockup]') as HTMLCanvasElement | null
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = fileName.replace(/\.[^.]+$/, '') || 'screenshot'
      downloadBlob(blob, `${base}-mockup.png`)
    }, 'image/png')
  }, [fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves this device." />

      <DropZone onFiles={handleFiles} title="Drop a screenshot here" hint="PNG, JPG, or WebP" accept="image/*" multiple={false} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="frame-select">Frame</Label>
          <Select value={settings.frame} onValueChange={(v) => set({ frame: v })}>
            <SelectTrigger id="frame-select" className="min-h-11 w-full">
              <span>{settings.frame === 'phone' ? 'Phone' : 'Laptop'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="phone">Phone</SelectItem>
              <SelectItem value="laptop">Laptop</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bg-color">Background</Label>
          <div className="flex items-center gap-2">
            <input
              id="bg-color"
              type="color"
              value={settings.background}
              onChange={(e) => set({ background: e.target.value })}
              className="h-11 w-14 cursor-pointer rounded-md border border-border bg-background p-1"
            />
            <span className="text-sm text-muted-foreground">{settings.background}</span>
          </div>
        </div>
      </div>

      {image ? (
        <div className="space-y-4">
          <div className="flex justify-center rounded-lg border border-border bg-muted p-4">
            <canvas data-mockup ref={canvasRef} className="max-w-full rounded-md shadow-sm" />
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Upload an image to see the preview.</p>
      )}
    </div>
  )
}
