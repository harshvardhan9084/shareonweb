'use client'

// Pixel Art Scaler — scales images with nearest-neighbor interpolation so
// pixel art stays crisp. All processing happens in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  downloadBlob,
  formatBytes,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { scale: 4 }

export function PixelArtScalerTool() {
  const [settings, set] = useToolSettings('pixel-art-scaler', DEFAULTS)
  const [srcImage, setSrcImage] = useState<HTMLImageElement | null>(null)
  const [srcName, setSrcName] = useState('')
  const [srcSize, setSrcSize] = useState(0)
  const [resultUrl, setResultUrl] = useState('')
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSrcImage(img)
      setSrcName(file.name)
      setSrcSize(file.size)
      setResultUrl('')
      setResultBlob(null)
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const run = useCallback(() => {
    if (!srcImage) {
      toast.error('Drop an image first.')
      return
    }
    const scale = settings.scale
    const w = srcImage.naturalWidth * scale
    const h = srcImage.naturalHeight * scale
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas not supported here.')
      return
    }
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(srcImage, 0, 0, w, h)
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Export failed.')
        return
      }
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultBlob(blob)
      toast.success('Scaled image ready.')
    }, 'image/png')
  }, [srcImage, settings.scale])

  const download = useCallback(() => {
    if (!resultBlob) return
    const base = srcName.replace(/\.[^.]+$/, '') || 'pixel-art'
    downloadBlob(resultBlob, `${base}-${settings.scale}x.png`)
  }, [resultBlob, srcName, settings.scale])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your image is processed only on this device and never leaves your browser." />
      {!srcImage ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop your pixel art here"
          hint="PNG, JPG, GIF or WebP"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{srcName}</span>
            <span>·</span>
            <span>{formatBytes(srcSize)}</span>
            <span>·</span>
            <span>
              {srcImage.naturalWidth}×{srcImage.naturalHeight}
            </span>
          </div>
          <div className="space-y-2">
            <Label htmlFor="scale-slider">Scale: {settings.scale}×</Label>
            <Slider
              id="scale-slider"
              min={2}
              max={16}
              step={1}
              value={[settings.scale]}
              onValueChange={(v) => set({ scale: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={run} className="min-h-11 flex-1">
              Scale Image
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSrcImage(null)
                setSrcName('')
                setSrcSize(0)
                setResultUrl('')
                setResultBlob(null)
              }}
              className="min-h-11 flex-1"
            >
              Choose Another
            </Button>
          </div>
          {resultUrl && (
            <div className="space-y-3">
              <div className="rounded-lg border bg-background p-3">
                <img
                  src={resultUrl}
                  alt="Scaled pixel art result"
                  className="max-h-80 w-full object-contain"
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button onClick={download} className="min-h-11 flex-1">
                  Download PNG
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
