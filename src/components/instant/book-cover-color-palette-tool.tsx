'use client'

// Book Cover Palette Extractor — reads a cover image's pixels via the Canvas
// API, clusters them with k-means into 5 dominant colors, and shows contrast
// ratings for text pairing. Everything stays on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, copyWithFeedback, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Palette } from 'lucide-react'

const DEFAULTS = { colors: 5 }

interface Swatch {
  hex: string
  r: number
  g: number
  b: number
  luminance: number
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const v = parseInt(hex.slice(1), 16)
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 }
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')
}

function luminance(r: number, g: number, b: number): number {
  const [rl, gl, bl] = [r, g, b].map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
}

function kMeans(points: number[][], k: number, maxIter = 20): number[][] {
  const n = points.length
  if (n === 0) return []
  const centers = points.filter((_, i) => i % Math.max(1, Math.floor(n / k)) === 0).slice(0, k)
  while (centers.length < k) centers.push(points[Math.floor(Math.random() * n)])
  let assignments = new Array(n).fill(0)
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false
    for (let i = 0; i < n; i++) {
      let best = 0
      let bestDist = Infinity
      for (let j = 0; j < k; j++) {
        const d = (points[i][0] - centers[j][0]) ** 2 + (points[i][1] - centers[j][1]) ** 2 + (points[i][2] - centers[j][2]) ** 2
        if (d < bestDist) { bestDist = d; best = j }
      }
      if (assignments[i] !== best) { assignments[i] = best; changed = true }
    }
    if (!changed) break
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0])
    for (let i = 0; i < n; i++) {
      const a = assignments[i]
      sums[a][0] += points[i][0]
      sums[a][1] += points[i][1]
      sums[a][2] += points[i][2]
      sums[a][3]++
    }
    for (let j = 0; j < k; j++) {
      if (sums[j][3] > 0) {
        centers[j] = [Math.round(sums[j][0] / sums[j][3]), Math.round(sums[j][1] / sums[j][3]), Math.round(sums[j][2] / sums[j][3])]
      }
    }
  }
  return centers
}

function extractPalette(img: HTMLImageElement, k: number): Swatch[] {
  const canvas = document.createElement('canvas')
  const maxDim = 200
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
  canvas.width = Math.max(1, Math.round(img.width * scale))
  canvas.height = Math.max(1, Math.round(img.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  const points: number[][] = []
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a < 128) continue
    points.push([data[i], data[i + 1], data[i + 2]])
  }
  const centers = kMeans(points, k)
  return centers.map((c) => {
    const [r, g, b] = c
    return { hex: rgbToHex(r, g, b), r, g, b, luminance: luminance(r, g, b) }
  })
}

export function BookCoverColorPaletteTool() {
  const [settings] = useToolSettings('book-cover-color-palette', DEFAULTS)
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const palette = extractPalette(img, settings.colors)
      if (palette.length === 0) {
        toast.error('Could not read colors from this image.')
      } else {
        setSwatches(palette)
        setFileName(file.name)
        setFileSize(file.size)
      }
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Failed to load that image.')
    }
    img.src = url
  }, [settings.colors])

  const cssBlock = swatches.length
    ? ':root {\n' + swatches.map((s, i) => `  --cover-${i + 1}: ${s.hex};`).join('\n') + '\n}'
    : ''

  const downloadPng = useCallback(() => {
    if (swatches.length === 0) return
    const canvas = document.createElement('canvas')
    const swatchW = 120
    const swatchH = 80
    const pad = 16
    canvas.width = pad * 2 + swatchW * swatches.length
    canvas.height = pad * 2 + swatchH + 28
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    swatches.forEach((s, i) => {
      const x = pad + i * swatchW
      ctx.fillStyle = s.hex
      ctx.fillRect(x, pad, swatchW - 4, swatchH)
      ctx.fillStyle = '#111'
      ctx.font = '12px monospace'
      ctx.fillText(s.hex, x, pad + swatchH + 18)
    })
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'book-cover-palette.png')
    }, 'image/png')
  }, [swatches])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The image is read by the Canvas API in this tab and never leaves your device." />
      <DropZone
        onFiles={(files) => {
          if (files[0]) processFile(files[0])
        }}
        title="Drop a book cover image"
        hint="PNG, JPG, or WebP — processed locally"
        accept="image/*"
        multiple={false}
      />
      {swatches.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Palette className="h-4 w-4" />
            <span>{fileName} · {formatBytes(fileSize)}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            {swatches.map((s, i) => (
              <div key={s.hex + i} className="w-28 space-y-2">
                <div className="h-20 rounded-lg border border-border" style={{ backgroundColor: s.hex }} />
                <div className="space-y-1 text-center">
                  <div className="font-mono text-xs">{s.hex}</div>
                  <div className="text-xs text-muted-foreground">
                    {s.luminance > 0.5 ? 'Black text ✓' : 'White text ✓'}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 break-all rounded-md border border-border bg-background p-3 text-xs">{cssBlock}</code>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(cssBlock)}>Copy CSS</Button>
              <Button variant="outline" className="min-h-11" onClick={downloadPng}>Download PNG</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
