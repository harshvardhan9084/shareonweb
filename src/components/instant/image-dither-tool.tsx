'use client'

// Image Dithering — apply Floyd-Steinberg or Bayer dithering to a photo
// for a retro pixel look. All pixel math runs on this device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  algorithm: 'floyd',
  size: 256,
  threshold: 128,
  strength: 100,
  twoColor: false,
}

function bayerMatrix(size: number): number[] {
  const m = new Array(size * size).fill(0)
  if (size === 2) {
    m[0] = 0; m[1] = 2; m[2] = 3; m[3] = 1
    return m
  }
  const half = size / 2
  const sub = bayerMatrix(half)
  for (let y = 0; y < half; y++) {
    for (let x = 0; x < half; x++) {
      const v = sub[y * half + x] * 4
      m[y * size + x] = v
      m[y * size + x + half] = v + 2
      m[(y + half) * size + x] = v + 3
      m[(y + half) * size + x + half] = v + 1
    }
  }
  return m
}

function floydDither(src: ImageData, strength: number, twoColor: boolean): ImageData {
  const { width, height, data } = src
  const out = new Uint8ClampedArray(data)
  const total = strength / 100
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const gray = 0.299 * out[i] + 0.587 * out[i + 1] + 0.114 * out[i + 2]
      const newGray = gray < 128 ? 0 : 255
      const err = gray - newGray
      if (twoColor) {
        out[i] = out[i + 1] = out[i + 2] = newGray
      } else {
        out[i] = out[i] + (newGray - gray) * total
        out[i + 1] = out[i + 1] + (newGray - gray) * total
        out[i + 2] = out[i + 2] + (newGray - gray) * total
      }
      const distribute = (xi: number, yi: number, w: number) => {
        if (xi >= 0 && xi < width && yi >= 0 && yi < height) {
          const j = (yi * width + xi) * 4
          out[j] += err * w
          out[j + 1] += err * w
          out[j + 2] += err * w
        }
      }
      distribute(x + 1, y, 7 / 16)
      distribute(x - 1, y + 1, 3 / 16)
      distribute(x, y + 1, 5 / 16)
      distribute(x + 1, y + 1, 1 / 16)
    }
  }
  return new ImageData(out, width, height)
}

function bayerDither(src: ImageData, threshold: number, twoColor: boolean): ImageData {
  const { width, height, data } = src
  const out = new Uint8ClampedArray(data)
  const size = 4
  const matrix = bayerMatrix(size)
  const max = size * size
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const gray = 0.299 * out[i] + 0.587 * out[i + 1] + 0.114 * out[i + 2]
      const m = matrix[(y % size) * size + (x % size)]
      const t = threshold + (m / max) * 255 - 127.5
      const newGray = gray < t ? 0 : 255
      if (twoColor) {
        out[i] = out[i + 1] = out[i + 2] = newGray
      } else {
        out[i] = out[i] + (newGray - gray) * 0.5
        out[i + 1] = out[i + 1] + (newGray - gray) * 0.5
        out[i + 2] = out[i + 2] + (newGray - gray) * 0.5
      }
    }
  }
  return new ImageData(out, width, height)
}

export function ImageDitherTool() {
  const [settings, set] = useToolSettings('image-dither', DEFAULTS)
  const [preview, setPreview] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const process = useCallback(() => {
    const img = imgRef.current
    if (!img || !canvasRef.current) return
    const canvas = canvasRef.current
    const scale = settings.size / Math.max(img.naturalWidth, img.naturalHeight)
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(img, 0, 0, w, h)
    const src = ctx.getImageData(0, 0, w, h)
    const dithered = settings.algorithm === 'floyd'
      ? floydDither(src, settings.strength, settings.twoColor)
      : bayerDither(src, settings.threshold, settings.twoColor)
    ctx.putImageData(dithered, 0, 0)
    setPreview(canvas.toDataURL('image/png'))
  }, [settings])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        setFileName(file.name.replace(/\.[^.]+$/, ''))
        process()
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [process])

  const handleDownload = useCallback(() => {
    if (!preview || !canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${fileName || 'dithered'}.png`)
    }, 'image/png')
  }, [preview, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {!preview ? (
        <DropZone onFiles={handleFiles} title="Drop an image here" hint="PNG, JPG or WebP — processed on this device" accept="image/*" multiple={false} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-h-11 rounded-md border bg-background px-3 py-2 text-sm text-muted-foreground">
              {fileName}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-11" onClick={() => { setPreview(null); imgRef.current = null }}>New image</Button>
              <Button className="min-h-11" onClick={handleDownload} disabled={!preview}>Download PNG</Button>
            </div>
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <div className="rounded-lg border bg-background p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Dithered preview" className="w-full rounded-md" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="algorithm-select">Algorithm</Label>
              <Select value={settings.algorithm} onValueChange={(v) => set({ algorithm: v })}>
                <SelectTrigger id="algorithm-select" className="min-h-11 w-full">
                  <span>{settings.algorithm === 'floyd' ? 'Floyd-Steinberg' : 'Bayer'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="floyd">Floyd-Steinberg</SelectItem>
                  <SelectItem value="bayer">Bayer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="size-slider">Output size: {settings.size}px</Label>
              <Slider id="size-slider" min={64} max={512} step={16} value={[settings.size]} onValueChange={([v]) => set({ size: v })} className="py-3" />
            </div>
            {settings.algorithm === 'bayer' && (
              <div className="space-y-2">
                <Label htmlFor="threshold-slider">Threshold: {settings.threshold}</Label>
                <Slider id="threshold-slider" min={0} max={255} step={1} value={[settings.threshold]} onValueChange={([v]) => set({ threshold: v })} className="py-3" />
              </div>
            )}
            {settings.algorithm === 'floyd' && (
              <div className="space-y-2">
                <Label htmlFor="strength-slider">Palette strength: {settings.strength}%</Label>
                <Slider id="strength-slider" min={0} max={100} step={5} value={[settings.strength]} onValueChange={([v]) => set({ strength: v })} className="py-3" />
              </div>
            )}
            <div className="flex items-center justify-between gap-4 rounded-md border p-3">
              <Label htmlFor="two-color-switch" className="cursor-pointer">Two-color output</Label>
              <Switch id="two-color-switch" checked={settings.twoColor} onCheckedChange={(v) => set({ twoColor: v })} />
            </div>
          </div>
          <Button className="min-h-11 w-full" onClick={process}>Re-apply</Button>
        </div>
      )}
    </div>
  )
}
