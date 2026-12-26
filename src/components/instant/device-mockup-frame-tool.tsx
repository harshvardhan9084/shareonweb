'use client'

// Device Mockup Frame — wraps user screenshots in phone or laptop frames
// entirely on-device using the Canvas API. No images leave this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const FRAME_TYPES = { phone: 'Phone', laptop: 'Laptop' }

export function DeviceMockupFrameTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = useToolSettings('sow-device-mockup-frame-settings-v1', {
    frameType: 'phone' as 'phone' | 'laptop',
    frameColor: '#1e293b',
    scale: 0.8,
  })

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return

    const isPhone = settings.frameType === 'phone'
    const imgW = image.naturalWidth
    const imgH = image.naturalHeight
    if (!imgW || !imgH) return
    const aspect = imgW / imgH

    const frameW = isPhone ? 420 : 640
    const frameH = isPhone ? 820 : 480
    const bezel = isPhone ? 28 : 24
    const innerW = frameW - bezel * 2
    const innerH = frameH - bezel * 2

    let drawW = innerW * settings.scale
    let drawH = drawW / aspect
    if (drawH > innerH * settings.scale) {
      drawH = innerH * settings.scale
      drawW = drawH * aspect
    }
    const ox = (frameW - drawW) / 2
    const oy = (frameH - drawH) / 2

    canvas.width = frameW
    canvas.height = frameH
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = settings.frameColor
    ctx.fillRect(0, 0, frameW, frameH)

    ctx.fillStyle = '#0f172a'
    ctx.fillRect(bezel - 8, bezel - 8, innerW + 16, innerH + 16)

    ctx.save()
    ctx.beginPath()
    ctx.roundRect(bezel, bezel, innerW, innerH, 12)
    ctx.clip()
    ctx.drawImage(image, ox, oy, drawW, drawH)
    ctx.restore()

    if (isPhone) {
      ctx.beginPath()
      ctx.arc(frameW / 2, 16, 6, 0, Math.PI * 2)
      ctx.fillStyle = '#0f172a'
      ctx.fill()
    } else {
      ctx.fillStyle = settings.frameColor
      ctx.fillRect(0, frameH - 28, frameW, 28)
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(20, frameH - 22, frameW - 40, 12)
    }
  }, [image, settings])

  useEffect(() => {
    if (image) render()
  }, [image, render])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not load that image.')
    }
    img.src = url
  }, [])

  const pickFile = useFilePick(handleFile)

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      downloadBlob(blob, safeFilename('device-mockup.png'))
    })
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything renders in this tab. No image ever leaves your device." />

      <DropZone onFile={handleFile} label="Drop a screenshot here or click to browse" />
      <Button variant="outline" className="min-h-11 w-full" onClick={pickFile}>
        <ImagePlus className="mr-2 h-4 w-4" /> Choose image
      </Button>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="frame-type">Frame style</Label>
          <Select
            id="frame-type"
            value={settings.frameType}
            onValueChange={(v) => settings.set({ frameType: v as 'phone' | 'laptop' })}
            className="min-h-11"
          >
            {Object.entries(FRAME_TYPES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="frame-color">Device color</Label>
          <input
            id="frame-color"
            type="color"
            value={settings.frameColor}
            onChange={(e) => settings.set({ frameColor: e.target.value })}
            className="h-11 w-full cursor-pointer rounded-md border border-border bg-background"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="scale">Image size: {Math.round(settings.scale * 100)}%</Label>
        <Slider
          id="scale"
          min={0.3}
          max={1}
          step={0.05}
          value={[settings.scale]}
          onValueChange={(v) => settings.set({ scale: v[0] })}
        />
      </div>

      <div className="flex flex-col items-center gap-3">
        {image ? (
          <>
            <canvas ref={canvasRef} className="max-w-full rounded-lg border border-border shadow-sm" />
            <Button onClick={download} className="min-h-11 w-full sm:w-auto">
              <Download className="mr-2 h-4 w-4" /> Download PNG
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Your mockup preview will appear here.</p>
        )}
      </div>
    </div>
  )
}
