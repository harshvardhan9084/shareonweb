'use client'

// Travel Route Gradient — extracts dominant colors from a map/skyline photo,
// renders a vertical gradient strip with a route line, and outputs PNG + CSS.
// All pixel work happens locally via the Canvas API in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { useFilePick, copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { stops: 4, height: 400, opacity: 85 }

const MAX_STOPS = 8

export function TravelRouteGradientTool() {
  const [settings, set] = useToolSettings('travel-route-gradient', DEFAULTS)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [cssCode, setCssCode] = useState('')
  const [pngBlob, setPngBlob] = useState<Blob | null>(null)
  const [routePts, setRoutePts] = useState<{ x: number; y: number }[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const palRef = useRef<string[]>([])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file (PNG, JPG, WebP).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setImageUrl(reader.result as string)
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const extractPalette = useCallback((img: HTMLImageElement, numStops: number): string[] => {
    const w = 64
    const h = 64
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return ['#333', '#888', '#ccc']
    ctx.drawImage(img, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h).data

    // Bucket pixels into a coarse histogram (quantize to 4 bits per channel)
    const buckets = new Map<number, { r: number; g: number; b: number; count: number }>()
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
      const entry = buckets.get(key)
      if (entry) {
        entry.r += r
        entry.g += g
        entry.b += b
        entry.count++
      } else {
        buckets.set(key, { r, g, b, count: 1 })
      }
    }

    // Sort by count, pick top stops, average the colors in each bucket
    const sorted = [...buckets.values()].sort((a, b) => b.count - a.count)
    const top = sorted.slice(0, numStops)
    const palette = top.map((e) => {
      const n = e.count
      const r = Math.round(e.r / n)
      const g = Math.round(e.g / n)
      const b = Math.round(e.b / n)
      return `rgb(${r}, ${g}, ${b})`
    })

    // If not enough buckets, fill with grays
    while (palette.length < numStops) {
      palette.push(`rgb(${Math.floor(Math.random() * 200 + 30)}, ${Math.floor(Math.random() * 200 + 30)}, ${Math.floor(Math.random() * 200 + 30)})`)
    }
    return palette
  }, [])

  const computeLuminance = useCallback((rgb: string): number => {
    const m = rgb.match(/\d+/g)
    if (!m || m.length < 3) return 0.5
    const r = +m[0] / 255
    const g = +m[1] / 255
    const b = +m[2] / 255
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }, [])

  const renderGradient = useCallback(() => {
    if (!imageUrl) {
      toast.error('Upload a map or skyline photo first.')
      return
    }
    const img = new Image()
    img.onload = () => {
      imgRef.current = img
      const palette = extractPalette(img, settings.stops)
      palRef.current = palette

      // Auto brightness lift for very dark images
      const avgLum = palette.reduce((acc, c) => acc + computeLuminance(c), 0) / palette.length
      const lifted = avgLum < 0.25 ? palette.map((c) => {
        const m = c.match(/\d+/g)
        if (!m) return c
        const r = Math.min(255, +m[0] + 40)
        const g = Math.min(255, +m[1] + 40)
        const b = Math.min(255, +m[2] + 40)
        return `rgb(${r}, ${g}, ${b})`
      }) : palette
      palRef.current = lifted

      const canvas = canvasRef.current
      if (!canvas) return
      const width = 800
      const height = settings.height
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Draw vertical gradient strip
      const grad = ctx.createLinearGradient(0, 0, 0, height)
      lifted.forEach((color, i) => {
        const pos = i / (lifted.length - 1)
        grad.addColorStop(pos, color)
      })
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, width, height)

      // Route line: a gentle sine-like path across the strip
      ctx.strokeStyle = `rgba(255,255,255,${settings.opacity / 100})`
      ctx.lineWidth = 6
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      const pts: { x: number; y: number }[] = []
      ctx.beginPath()
      for (let x = 0; x <= width; x += 10) {
        const y = height * (0.3 + 0.4 * Math.abs(Math.sin(x / 90)))
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        pts.push({ x, y })
      }
      ctx.stroke()
      setRoutePts(pts)

      // Small node dots at each stop
      lifted.forEach((_, i) => {
        const x = (i / (lifted.length - 1)) * width
        const y = height * (0.3 + 0.4 * Math.abs(Math.sin(x / 90)))
        ctx.beginPath()
        ctx.arc(x, y, 8, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.fill()
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'
        ctx.lineWidth = 2
        ctx.stroke()
      })

      // Build CSS code
      const stopsCss = lifted.map((c, i) => `${c} ${Math.round((i / (lifted.length - 1)) * 100)}%`).join(', ')
      const css = `background: linear-gradient(to bottom, ${stopsCss});`
      setCssCode(css)

      canvas.toBlob((blob) => {
        if (blob) setPngBlob(blob)
      }, 'image/png')
    }
    img.onerror = () => toast.error('Could not load that image.')
    img.src = imageUrl
  }, [imageUrl, settings.stops, settings.height, settings.opacity, extractPalette, computeLuminance])

  const handleDownload = useCallback(() => {
    if (!pngBlob) {
      toast.error('Generate the gradient first.')
      return
    }
    downloadBlob(pngBlob, 'travel-route-gradient.png')
  }, [pngBlob])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All image processing happens in this tab — nothing is uploaded." />

      {input}
      <div className="space-y-2">
        <Label>Map or skyline photo</Label>
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
          {imageUrl ? 'Change photo' : 'Upload photo'}
        </Button>
      </div>

      {imageUrl && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="stops">Color stops: {settings.stops}</Label>
              <Slider
                id="stops"
                min={2}
                max={MAX_STOPS}
                step={1}
                value={[settings.stops]}
                onValueChange={(v) => set({ stops: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Gradient height: {settings.height}px</Label>
              <Slider
                id="height"
                min={200}
                max={800}
                step={20}
                value={[settings.height]}
                onValueChange={(v) => set({ height: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="opacity">Route opacity: {settings.opacity}%</Label>
              <Slider
                id="opacity"
                min={20}
                max={100}
                step={5}
                value={[settings.opacity]}
                onValueChange={(v) => set({ opacity: v[0] })}
                className="min-h-11"
              />
            </div>
          </div>

          <Button onClick={renderGradient} className="min-h-11 w-full sm:w-auto">
            Generate gradient
          </Button>

          {routePts.length > 0 && (
            <div className="space-y-4">
              <canvas ref={canvasRef} className="w-full rounded-md border border-border" />
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleDownload} className="min-h-11">Download PNG</Button>
                <Button variant="outline" onClick={() => copyWithFeedback(cssCode)} className="min-h-11">Copy CSS</Button>
                {pngBlob && (
                  <DownloadAllButton files={[{ name: 'travel-route-gradient.png', blob: pngBlob }]} archiveName="travel-route-gradient.zip" />
                )}
              </div>
              {cssCode && (
                <div className="flex items-center gap-2">
                  <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{cssCode}</code>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(cssCode)}>Copy</Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
