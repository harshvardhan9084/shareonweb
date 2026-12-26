'use client'

// Image Dithering — applies Floyd–Steinberg or Bayer dithering to an image
// for a retro pixel look. Runs entirely in the browser via the Canvas API,
// so no image data ever leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageDitherTool() {
  const settings = useToolSettings('sow-image-dither-settings-v1', {
    algorithm: 'floyd',
    levels: 4,
    strength: 100,
  })

  const [src, setSrc] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

  const applyDither = useCallback((image: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const maxW = 1280
    const maxH = 1280
    let w = image.naturalWidth
    let h = image.naturalHeight
    if (w === 0 || h === 0) {
      toast.error('That image has no usable dimensions.')
      return
    }
    const ratio = Math.min(1, maxW / w, maxH / h)
    w = Math.max(1, Math.round(w * ratio))
    h = Math.max(1, Math.round(h * ratio))

    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Could not initialize the canvas.')
      return
    }

    ctx.drawImage(image, 0, 0, w, h)
    let imageData
    try {
      imageData = ctx.getImageData(0, 0, w, h)
    } catch {
      toast.error('This image cannot be processed in this browser.')
      return
    }
    const data = imageData.data

    const levels = clamp(Math.round(settings.levels), 2, 16)
    const step = 255 / (levels - 1)
    const strength = clamp(settings.strength, 0, 100) / 100

    if (settings.algorithm === 'bayer') {
      const bayer4 = [
        0, 8, 2, 10,
        12, 4, 14, 6,
        3, 11, 1, 9,
        15, 7, 13, 5,
      ]
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          const threshold = ((bayer4[(y % 4) * 4 + (x % 4)] + 0.5) / 16) * step
          for (let c = 0; c < 3; c++) {
            const orig = data[i + c]
            const adjusted = orig + (threshold - step / 2) * strength
            const quantized = Math.round(adjusted / step) * step
            data[i + c] = clamp(quantized, 0, 255)
          }
        }
      }
    } else {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          for (let c = 0; c < 3; c++) {
            const oldPixel = data[i + c]
            const newPixel = Math.round(oldPixel / step) * step
            data[i + c] = newPixel
            const err = (oldPixel - newPixel) * strength
            if (x + 1 < w) data[i + 4 + c] = clamp(data[i + 4 + c] + err * (7 / 16), 0, 255)
            if (y + 1 < h) {
              if (x > 0) data[i + 4 * w - 4 + c] = clamp(data[i + 4 * w - 4 + c] + err * (3 / 16), 0, 255)
              data[i + 4 * w + c] = clamp(data[i + 4 * w + c] + err * (5 / 16), 0, 255)
              if (x + 1 < w) data[i + 4 * w + 4 + c] = clamp(data[i + 4 * w + 4 + c] + err * (1 / 16), 0, 255)
            }
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0)
    setResult(canvas.toDataURL('image/png'))
  }, [settings.algorithm, settings.levels, settings.strength])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setSrc(reader.result as string)
        setFileName(file.name)
        setFileSize(file.size)
        applyDither(img)
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [applyDither])

  const handleDownload = useCallback(() => {
    if (!result || !fileName) {
      toast.error('Generate a result first.')
      return
    }
    const base = safeFilename(fileName.replace(/\.[^.]+$/, ''))
    fetch(result)
      .then((r) => r.blob())
      .then((blob) => downloadBlob(Promise.resolve(blob), `${base}-dithered.png`))
      .catch(() => toast.error('Could not prepare the download.'))
  }, [result, fileName])

  const handleSliderChange = useCallback((key: 'levels' | 'strength', value: number[]) => {
    const v = value[0]
    if (v === undefined) return
    settings.set({ [key]: v })
  }, [settings])

  const handleAlgorithmChange = useCallback((v: string) => {
    settings.set({ algorithm: v })
  }, [settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No image is uploaded anywhere." />
      <canvas ref={canvasRef} className="hidden" />
      <DropZone onFile={handleFile} accept="image/*" />

      {src && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="algorithm">Algorithm</Label>
              <Select
                value={settings.algorithm}
                onValueChange={handleAlgorithmChange}
              >
                <SelectTrigger id="algorithm" className="min-h-11 w-full">
                  <SelectValue placeholder="Choose algorithm" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="floyd">Floyd–Steinberg</SelectItem>
                  <SelectItem value="bayer">Bayer (ordered)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="levels">Color depth: {settings.levels} levels</Label>
              <Slider
                id="levels"
                min={2}
                max={16}
                step={1}
                value={[settings.levels]}
                onValueChange={(v) => handleSliderChange('levels', v)}
                className="min-h-11 py-3"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="strength">Strength: {settings.strength}%</Label>
            <Slider
              id="strength"
              min={0}
              max={100}
              step={1}
              value={[settings.strength]}
              onValueChange={(v) => handleSliderChange('strength', v)}
              className="min-h-11 py-3"
            />
          </div>

          {result && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={result} alt="Dithered result" className="block w-full" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
                  <Download className="mr-2 h-4 w-4" />
                  Download PNG
                </Button>
                <span className="text-sm text-muted-foreground">
                  {fileName} · {formatBytes(fileSize)} → {formatBytes(Math.round(result.length * 0.75))}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
