'use client'

// Image Border — add a solid or gradient border of any width and color around an
// image. Everything is rendered with the Canvas API in this tab; the image never
// leaves this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  style: 'solid' as 'solid' | 'gradient',
  width: 24,
  color1: '#000000',
  color2: '#ffffff',
}

export function ImageBorderTool() {
  const [settings, set] = useToolSettings('image-border', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const render = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = img.naturalWidth
    const h = img.naturalHeight
    const b = settings.width
    canvas.width = w + b * 2
    canvas.height = h + b * 2
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (settings.style === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
      grad.addColorStop(0, settings.color1)
      grad.addColorStop(1, settings.color2)
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = settings.color1
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, b, b)
  }, [settings])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setPreviewUrl(url)
      setFileName(file.name)
      setFileSize(file.size)
      render(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image file.')
    }
    img.src = url
  }, [render])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image file.')
        return
      }
      const base = fileName.replace(/\.[^.]+$/, '') || 'image'
      downloadBlob(blob, `${base}-border.png`)
    }, 'image/png')
  }, [fileName])

  const handleClear = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setImage(null)
    setPreviewUrl('')
    setFileName('')
    setFileSize(0)
  }, [previewUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed in this tab with the Canvas API. It never leaves this device." />

      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="PNG, JPG, WebP, or GIF"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(fileSize)}</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleClear}>
              New image
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="border-style">Style</Label>
              <Select value={settings.style} onValueChange={(v) => set({ style: v as 'solid' | 'gradient' })}>
                <SelectTrigger id="border-style" className="min-h-11">
                  <span>{settings.style === 'solid' ? 'Solid' : 'Gradient'}</span>
                </SelectTrigger>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="border-width">Width: {settings.width}px</Label>
              <Slider
                id="border-width"
                min={1}
                max={200}
                step={1}
                value={[settings.width]}
                onValueChange={(v) => set({ width: v[0] })}
                className="py-3"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color-1">{settings.style === 'solid' ? 'Color' : 'Color 1'}</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="color-1"
                  type="color"
                  value={settings.color1}
                  onChange={(e) => set({ color1: e.target.value })}
                  className="h-11 w-16 p-1"
                />
                <span className="font-mono text-sm text-muted-foreground">{settings.color1}</span>
              </div>
            </div>
            {settings.style === 'gradient' && (
              <div className="space-y-2">
                <Label htmlFor="color-2">Color 2</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="color-2"
                    type="color"
                    value={settings.color2}
                    onChange={(e) => set({ color2: e.target.value })}
                    className="h-11 w-16 p-1"
                  />
                  <span className="font-mono text-sm text-muted-foreground">{settings.color2}</span>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-center rounded-lg border border-border bg-muted/40 p-4">
            <canvas ref={canvasRef} className="max-h-96 max-w-full rounded shadow-sm" />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
              Download PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
