'use client'

// Circle Crop — crops an image into a perfect circle or ring with
// transparent corners. Everything runs on-device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { shape: 'circle' as 'circle' | 'ring', ringSize: 20 }

export function ImageCropCircleTool() {
  const [settings, set] = useToolSettings('image-crop-circle', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState(512)

  const loadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setSourceName(file.name)
        const maxDim = Math.min(img.naturalWidth, img.naturalHeight, 1024)
        setSize(Math.max(256, Math.min(1024, maxDim)))
        toast.success('Image loaded. Adjust and download.')
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const render = useCallback(() => {
    if (!image || !canvasRef.current) return null
    const canvas = canvasRef.current
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    ctx.clearRect(0, 0, size, size)
    const radius = size / 2

    if (settings.shape === 'ring') {
      const borderWidth = Math.max(2, Math.round((settings.ringSize / 100) * radius))
      ctx.beginPath()
      ctx.arc(radius, radius, radius, 0, Math.PI * 2)
      ctx.fillStyle = '#000'
      ctx.fill()
      ctx.save()
      ctx.beginPath()
      ctx.arc(radius, radius, radius - borderWidth, 0, Math.PI * 2)
      ctx.clip()
    } else {
      ctx.save()
      ctx.beginPath()
      ctx.arc(radius, radius, radius, 0, Math.PI * 2)
      ctx.clip()
    }

    const imgRatio = image.naturalWidth / image.naturalHeight
    const canvasRatio = 1
    let drawW = size
    let drawH = size
    let dx = 0
    let dy = 0
    if (imgRatio > canvasRatio) {
      drawW = size * imgRatio
      dx = (size - drawW) / 2
    } else {
      drawH = size / imgRatio
      dy = (size - drawH) / 2
    }
    ctx.drawImage(image, dx, dy, drawW, drawH)
    ctx.restore()

    canvas.toBlob((blob) => {
      if (blob) setResultBlob(blob)
    }, 'image/png')
    return canvas
  }, [image, size, settings])

  const handleDownload = useCallback(() => {
    if (!resultBlob) {
      toast.error('Render an image first.')
      return
    }
    const base = safeFilename(sourceName.replace(/\.[^.]+$/, ''), 'circle-crop')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(resultBlob)
    a.download = `${base}-circle.png`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('Circle crop downloaded.')
  }, [resultBlob, sourceName])

  const clear = useCallback(() => {
    setImage(null)
    setSourceName('')
    setResultBlob(null)
    setSize(512)
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed by the Canvas API in this tab and never leaves your device." />

      {!image ? (
        <DropZone
          onFiles={(files) => files[0] && loadImage(files[0])}
          title="Drop an image here"
          hint="PNG, JPG, WebP, or GIF — processed locally"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shape-select">Shape</Label>
              <Select
                value={settings.shape}
                onValueChange={(v) => set({ shape: v as 'circle' | 'ring' })}
              >
                <SelectTrigger id="shape-select" className="min-h-11 w-full">
                  <span>{settings.shape === 'circle' ? 'Circle' : 'Ring'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="circle">Circle</SelectItem>
                  <SelectItem value="ring">Ring</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {settings.shape === 'ring' && (
              <div className="space-y-2">
                <Label htmlFor="ring-slider">Border thickness: {settings.ringSize}%</Label>
                <Slider
                  id="ring-slider"
                  min={5}
                  max={50}
                  step={1}
                  value={[settings.ringSize]}
                  onValueChange={([v]) => set({ ringSize: v })}
                  className="min-h-11"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
                Download PNG
              </Button>
              <TwoStepClear
                question="Clear the current image?"
                onErase={clear}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Preview</Label>
            <div className="rounded-lg border bg-background p-4">
              <canvas
                ref={canvasRef}
                className="mx-auto h-auto max-w-full rounded-full"
                style={{ aspectRatio: '1' }}
              />
              {!resultBlob && <p className="text-sm text-muted-foreground">Rendering…</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
