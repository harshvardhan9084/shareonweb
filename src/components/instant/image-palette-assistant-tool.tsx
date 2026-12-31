'use client'

// Image Palette Assistant — extracts dominant colors from an uploaded image using
// k-means clustering on Canvas pixel data. Runs entirely on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { DropZone, PrivacyStrip, copyWithFeedback, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { clusters: 5 }

interface Swatch {
  hex: string
  rgb: string
  hsl: string
  contrastWhite: number
  contrastBlack: number
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return '#' + toHex(r) + toHex(g) + toHex(b)
}

function rgbToHsl(r: number, g: number, b: number): string {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (max + min) / 2
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      default: h = (r - g) / d + 4
    }
    h *= 60
  }
  return `${Math.round(h)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`
}

function contrastRatio(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const lum = (r: number, g: number, b: number) => {
    const f = (c: number) => {
      const v = c / 255
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  const l1 = lum(r1, g1, b1)
  const l2 = lum(r2, g2, b2)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

function kMeans(pixels: number[][], k: number, iterations = 10): number[][] {
  if (pixels.length === 0) return []
  let centroids: number[][] = []
  for (let i = 0; i < k; i++) {
    centroids.push([...pixels[Math.floor(Math.random() * pixels.length)]])
  }
  for (let iter = 0; iter < iterations; iter++) {
    const clusters: number[][][] = Array.from({ length: k }, () => [])
    for (const p of pixels) {
      let best = 0
      let bestDist = Infinity
      for (let i = 0; i < k; i++) {
        const d = (p[0] - centroids[i][0]) ** 2 + (p[1] - centroids[i][1]) ** 2 + (p[2] - centroids[i][2]) ** 2
        if (d < bestDist) { bestDist = d; best = i }
      }
      clusters[best].push(p)
    }
    for (let i = 0; i < k; i++) {
      if (clusters[i].length === 0) continue
      const sum = clusters[i].reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]], [0, 0, 0])
      centroids[i] = sum.map(v => Math.round(v / clusters[i].length))
    }
  }
  return centroids
}

export function ImagePaletteAssistantTool() {
  const [settings, set] = useToolSettings('image-palette-assistant', DEFAULTS)
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)

  const processImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.')
      return
    }
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const maxDim = 200
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) { toast.error('Canvas not supported.'); URL.revokeObjectURL(url); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const pixels: number[][] = []
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 128) pixels.push([data[i], data[i + 1], data[i + 2]])
      }
      if (pixels.length === 0) { toast.error('No visible pixels found.'); URL.revokeObjectURL(url); return }
      const centroids = kMeans(pixels, settings.clusters)
      const sorted = centroids.sort((a, b) => (b[0] + b[1] + b[2]) - (a[0] + a[1] + a[2]))
      const out: Swatch[] = sorted.map(([r, g, b]) => ({
        hex: rgbToHex(r, g, b),
        rgb: `${r}, ${g}, ${b}`,
        hsl: rgbToHsl(r, g, b),
        contrastWhite: Number(contrastRatio(r, g, b, 255, 255, 255).toFixed(2)),
        contrastBlack: Number(contrastRatio(r, g, b, 0, 0, 0).toFixed(2)),
      }))
      setSwatches(out)
      setFileName(file.name)
      setFileSize(file.size)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => { toast.error('Could not read that image.'); URL.revokeObjectURL(url) }
    img.src = url
  }, [settings.clusters])

  const makePaletteBlob = useCallback((): Promise<Blob> => {
    const w = 640
    const h = Math.max(80, swatches.length * 80)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    const swatchH = h / swatches.length
    swatches.forEach((s, i) => {
      ctx.fillStyle = s.hex
      ctx.fillRect(0, i * swatchH, w, swatchH)
      ctx.fillStyle = '#000000'
      ctx.font = '16px monospace'
      ctx.fillText(s.hex, 16, i * swatchH + swatchH / 2 + 6)
    })
    return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
  }, [swatches])

  const downloadPalette = useCallback(async () => {
    if (swatches.length === 0) { toast.error('Extract a palette first.'); return }
    const blob = await makePaletteBlob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'palette.png'
    a.click()
    URL.revokeObjectURL(a.href)
  }, [swatches, makePaletteBlob])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="I read your image with the Canvas API on this device — nothing is uploaded or shared." />
      <DropZone
        onFiles={(files) => { if (files[0]) processImage(files[0]) }}
        title="Drop an image here"
        hint="PNG, JPG, or WebP — processed locally"
        accept="image/*"
        multiple={false}
      />
      {fileName && (
        <p className="text-sm text-muted-foreground">
          {fileName} · {formatBytes(fileSize)}
        </p>
      )}
      <div className="space-y-2">
        <Label htmlFor="cluster-select">Number of colors</Label>
        <Select
          value={String(settings.clusters)}
          onValueChange={(v) => set({ clusters: parseInt(v, 10) })}
        >
          <SelectTrigger id="cluster-select" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select count" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 16 }, (_, i) => i + 1).map(n => (
              <SelectItem key={n} value={String(n)}>{n}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {swatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadPalette} className="min-h-11">Download PNG sheet</Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {swatches.map((s, i) => (
              <div key={i} className="flex items-start gap-3 rounded-lg border border-border p-3">
                <div
                  className="h-14 w-14 shrink-0 rounded-md border border-border"
                  style={{ backgroundColor: s.hex }}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <button
                    className="block min-h-11 w-full truncate text-left font-mono text-sm hover:underline"
                    onClick={() => copyWithFeedback(s.hex)}
                    title="Copy hex"
                  >
                    {s.hex}
                  </button>
                  <p className="text-xs text-muted-foreground">RGB {s.rgb}</p>
                  <p className="text-xs text-muted-foreground">HSL {s.hsl}</p>
                  <p className="text-xs text-muted-foreground">
                    Contrast: white {s.contrastWhite} · black {s.contrastBlack}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => copyWithFeedback(s.rgb)}
                    >
                      Copy RGB
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => copyWithFeedback(s.hsl)}
                    >
                      Copy HSL
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
