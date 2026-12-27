'use client'

// RotateImageTool — rotates an image by preset or custom angles with
// background fill options. Everything runs locally with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { angle: 90, fill: 'transparent' }

export function RotateImageTool() {
  const [settings, set] = useToolSettings('rotate-image', DEFAULTS)
  const [srcUrl, setSrcUrl] = useState('')
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 })
  const fileRef = useRef<File | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    fileRef.current = file
    const url = URL.createObjectURL(file)
    setSrcUrl(url)
    const img = new Image()
    img.onload = () => setImgSize({ w: img.naturalWidth, h: img.naturalHeight })
    img.src = url
  }, [])

  const renderRotated = useCallback(() => {
    if (!srcUrl || !canvasRef.current) return null
    const img = new Image()
    img.src = srcUrl
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const rad = (settings.angle * Math.PI) / 180
    const cos = Math.abs(Math.cos(rad))
    const sin = Math.abs(Math.sin(rad))
    const w = Math.round(imgSize.w * cos + imgSize.h * sin)
    const h = Math.round(imgSize.w * sin + imgSize.h * cos)
    canvas.width = w
    canvas.height = h
    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.rotate(rad)
    ctx.drawImage(img, -imgSize.w / 2, -imgSize.h / 2)
    ctx.restore()
    return { w, h }
  }, [srcUrl, imgSize, settings.angle])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('No image loaded yet.')
      return
    }
    const size = renderRotated()
    if (!size) {
      toast.error('Something went wrong while rendering.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image file.')
        return
      }
      const base = fileRef.current?.name.replace(/\.[^.]+$/, '') || 'rotated-image'
      downloadBlob(blob, `${base}-rotated-${settings.angle}.png`)
    }, 'image/png')
  }, [renderRotated, settings.angle])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Rotation happens in this tab using the Canvas API. Your image never leaves this device." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an image here or click to browse"
        hint="PNG, JPG, WebP, or GIF"
        accept="image/*"
        multiple={false}
      />
      {srcUrl && (
        <div className="space-y-4">
          <div className="space-y-3">
            <Label>Angle</Label>
            <div className="flex flex-wrap gap-2">
              {[90, 180, 270].map((a) => (
                <Button
                  key={a}
                  variant={settings.angle === a ? 'default' : 'outline'}
                  className="min-h-11"
                  onClick={() => set({ angle: a })}
                >
                  {a}°
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <Slider
                value={[settings.angle]}
                min={0}
                max={359}
                step={1}
                className="flex-1"
                onValueChange={(v) => set({ angle: v[0] })}
              />
              <span className="w-12 text-right text-sm font-medium tabular-nums">
                {settings.angle}°
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fill-select">Background fill</Label>
            <Select value={settings.fill} onValueChange={(v) => set({ fill: v })}>
              <SelectTrigger id="fill-select" className="min-h-11 w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="transparent">Transparent</SelectItem>
                <SelectItem value="white">White</SelectItem>
                <SelectItem value="black">Black</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-center rounded-lg border bg-muted/40 p-4">
            <canvas ref={canvasRef} className="max-w-full rounded-md shadow-sm" />
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
