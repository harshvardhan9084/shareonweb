'use client'

// Image Auto Levels — auto-corrects tonal range by stretching the luminance
// histogram, plus manual black/white point sliders. All processing happens in
// this tab via the Canvas API; no image leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageAutoLevelsTool() {
  const [srcUrl, setSrcUrl] = useState<string | null>(null)
  const [srcName, setSrcName] = useState('')
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [settings, setSettings] = useToolSettings('image-auto-levels', {
    black: 0,
    white: 255,
    auto: true,
  })

  const pickFile = useFilePick((file) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    if (file.size > 40 * 1024 * 1024) {
      toast.error('Image is too large — please use one under 40 MB.')
      return
    }
    const url = URL.createObjectURL(file)
    setSrcUrl(url)
    setSrcName(file.name)
    setResultUrl(null)
  })

  const processImage = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    // Compute luminance histogram
    const hist = new Uint32Array(256)
    for (let i = 0; i < data.length; i += 4) {
      const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
      hist[lum]++
    }

    let black = settings.black
    let white = settings.white
    if (settings.auto) {
      // Find 0.5% percentile for black and white points
      const total = data.length / 4
      const cutoff = total * 0.005
      let acc = 0
      black = 0
      for (let i = 0; i < 256; i++) {
        acc += hist[i]
        if (acc >= cutoff) {
          black = i
          break
        }
      }
      acc = 0
      white = 255
      for (let i = 255; i >= 0; i--) {
        acc += hist[i]
        if (acc >= cutoff) {
          white = i
          break
        }
      }
    }

    if (white <= black) {
      white = Math.min(255, black + 1)
    }

    const range = white - black
    for (let i = 0; i < data.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        const v = data[i + c]
        const mapped = v <= black ? 0 : v >= white ? 255 : ((v - black) * 255) / range
        data[i + c] = Math.round(mapped)
      }
    }

    ctx.putImageData(imageData, 0, 0)
    setResultUrl(canvas.toDataURL('image/png'))
  }, [settings])

  const onImageLoad = useCallback(() => {
    if (imageRef.current) {
      processImage(imageRef.current)
    }
  }, [processImage])

  const applySettings = useCallback((next: { black?: number; white?: number; auto?: boolean }) => {
    const merged = { ...settings, ...next }
    setSettings(merged)
    if (imageRef.current) {
      processImage(imageRef.current)
    }
  }, [settings, processImage])

  const handleDownload = useCallback(() => {
    if (!resultUrl) return
    const base = safeFilename(srcName.replace(/\.(png|jpe?g|webp)$/i, '') || 'image')
    downloadBlob(resultUrl, `${base}-auto-levels.png`)
    toast.success('Downloaded auto-levels image')
  }, [resultUrl, srcName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo is never uploaded." />
      <DropZone
        accept="image/*"
        onFile={pickFile}
        label="Drop an image here or click to browse"
      />
      {srcUrl && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="black-point">Black point: {settings.black}</Label>
            <Slider
              id="black-point"
              min={0}
              max={settings.white - 1}
              step={1}
              value={[settings.black]}
              onValueChange={([v]) => applySettings({ black: v, auto: false })}
              aria-label="Black point"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="white-point">White point: {settings.white}</Label>
            <Slider
              id="white-point"
              min={settings.black + 1}
              max={255}
              step={1}
              value={[settings.white]}
              onValueChange={([v]) => applySettings({ white: v, auto: false })}
              aria-label="White point"
            />
          </div>
          <Button
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
            onClick={() => applySettings({ auto: true })}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Auto Levels
          </Button>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium">Original</p>
              <img
                src={srcUrl}
                alt="Original uploaded image"
                className="max-h-80 w-full rounded-md border object-contain"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Result</p>
              {resultUrl ? (
                <img
                  src={resultUrl}
                  alt="Auto-levels corrected image"
                  className="max-h-80 w-full rounded-md border object-contain"
                />
              ) : (
                <div className="flex h-80 items-center justify-center rounded-md border border-dashed">
                  <p className="text-sm text-muted-foreground">Processing…</p>
                </div>
              )}
            </div>
          </div>
          {resultUrl && (
            <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
          )}
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
      {srcUrl && (
        <img
          ref={imageRef}
          src={srcUrl}
          alt=""
          className="hidden"
          onLoad={onImageLoad}
        />
      )}
    </div>
  )
}
