'use client'

// Pixel Art Scaler — scales pixel art with nearest-neighbor interpolation
// so edges stay crisp. Runs entirely on-device with the Canvas API.

import { useCallback, useEffect, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PixelArtScalerTool() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [scale, setScale] = useState(4)
  const [previewUrl, setPreviewUrl] = useState('')

  const [settings, setSettings] = useToolSettings('pixel-art-scaler', { scale: 4 })

  useEffect(() => {
    if (settings.scale) setScale(settings.scale)
  }, [settings.scale])

  const handleImage = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        if (img.width > 4096 || img.height > 4096) {
          toast.error('Image is too large. Please use one under 4096px.')
          return
        }
        setSourceImage(img)
        setSourceName(file.name)
        toast.success('Image loaded — ready to scale.')
      }
      img.onerror = () => toast.error('Could not read that image file.')
      img.src = e.target?.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [])

  const renderScaled = useCallback(() => {
    if (!sourceImage) return
    const outWidth = sourceImage.width * scale
    const outHeight = sourceImage.height * scale
    if (outWidth > 16384 || outHeight > 16384) {
      toast.error('Output would be too large. Try a smaller scale.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = outWidth
    canvas.height = outHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(sourceImage, 0, 0, outWidth, outHeight)
    const url = canvas.toDataURL('image/png')
    setPreviewUrl(url)
  }, [sourceImage, scale])

  useEffect(() => {
    renderScaled()
  }, [renderScaled])

  const handleDownload = useCallback(() => {
    if (!previewUrl) {
      toast.error('No preview available yet.')
      return
    }
    const base = sourceName ? safeFilename(sourceName.replace(/\.\w+$/, '')) : 'pixel-art'
    downloadBlob(previewUrl, `${base}-${scale}x.png`)
  }, [previewUrl, sourceName, scale])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. No image ever leaves your device." />

      <DropZone accept="image/*" onFile={handleImage}>
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <ImagePlus className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Drop a pixel art image here</p>
        </div>
      </DropZone>

      {sourceImage && (
        <>
          <div className="space-y-2">
            <Label htmlFor="scale-slider">Scale: {scale}x</Label>
            <Slider
              id="scale-slider"
              min={1}
              max={16}
              step={1}
              value={[scale]}
              onValueChange={(v) => setScale(v[0])}
              className="min-h-11"
            />
            <div className="flex flex-wrap gap-2">
              {[2, 3, 4, 5, 8].map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={scale === s ? 'default' : 'outline'}
                  onClick={() => setScale(s)}
                  className="min-h-11"
                >
                  {s}x
                </Button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Original</Label>
              <div className="rounded-md border bg-background p-2">
                <img
                  src={sourceImage.src}
                  alt="Original pixel art"
                  className="mx-auto max-h-64 w-auto object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {sourceImage.width} × {sourceImage.height}px
              </p>
            </div>
            <div className="space-y-2">
              <Label>Scaled preview</Label>
              <div className="rounded-md border bg-background p-2">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Scaled pixel art preview"
                    className="mx-auto max-h-64 w-auto object-contain"
                    style={{ imageRendering: 'pixelated' }}
                  />
                ) : (
                  <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                    Generating preview…
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {sourceImage.width * scale} × {sourceImage.height * scale}px
              </p>
            </div>
          </div>

          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </>
      )}
    </div>
  )
}
