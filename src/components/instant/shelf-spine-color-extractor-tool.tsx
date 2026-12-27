'use client'

// Spine Color Extractor — pulls dominant colors from book spine photos
// using the Canvas API. Everything stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { colorCount: 5, orientation: 'portrait' }

interface Swatch { hex: string; ratio: number }

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
}

function quantizeColor(r: number, g: number, b: number): string {
  return rgbToHex(Math.round(r / 32) * 32, Math.round(g / 32) * 32, Math.round(b / 32) * 32)
}

function isWarm(r: number, g: number, b: number): boolean {
  return r > b && r > g
}

function extractPalette(img: HTMLImageElement, count: number): { swatches: Swatch[]; temperature: string; uniform: boolean } {
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return { swatches: [], temperature: 'neutral', uniform: false }
  ctx.drawImage(img, 0, 0)
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const colorCount = new Map<string, number>()
  let warm = 0, cool = 0, neutral = 0
  let total = 0
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    const key = quantizeColor(r, g, b)
    colorCount.set(key, (colorCount.get(key) || 0) + 1)
    total++
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    if (max - min < 30) neutral++
    else if (isWarm(r, g, b)) warm++
    else cool++
  }
  const sorted = [...colorCount.entries()].sort((a, b) => b[1] - a[1])
  const swatches = sorted.slice(0, count).map(([hex, n]) => ({ hex, ratio: n / total }))
  const temperature = warm > cool && warm > neutral ? 'warm' : cool > warm && cool > neutral ? 'cool' : 'neutral'
  const uniform = swatches.length > 0 && swatches[0].ratio > 0.8
  return { swatches, temperature, uniform }
}

export function ShelfSpineColorExtractorTool() {
  const [settings, set] = useToolSettings('shelf-spine-color-extractor', DEFAULTS)
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [temperature, setTemperature] = useState('')
  const [uniform, setUniform] = useState(false)

  const processImage = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const { swatches, temperature, uniform } = extractPalette(img, settings.colorCount)
        if (!swatches.length) {
          toast.error('Could not read colors from this image.')
          return
        }
        setSwatches(swatches)
        setTemperature(temperature)
        setUniform(uniform)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [settings.colorCount])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Please choose an image file.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }
    processImage(file)
  }, [processImage])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Pixels are read with the Canvas API in this tab. Nothing is uploaded." />
      <DropZone onFiles={onFiles} title="Drop a bookshelf photo" hint="or tap to browse — JPG, PNG, WebP" accept="image/*" multiple={false} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="color-count">Number of colors</Label>
          <Select value={String(settings.colorCount)} onValueChange={(v) => set({ colorCount: Number(v) })}>
            <SelectTrigger id="color-count" className="min-h-11 w-full">
              <SelectValue placeholder="Select count" />
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="orientation">Orientation</Label>
          <Select value={settings.orientation} onValueChange={(v) => set({ orientation: v })}>
            <SelectTrigger id="orientation" className="min-h-11 w-full">
              <SelectValue placeholder="Select orientation" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="portrait">Portrait (shelf)</SelectItem>
              <SelectItem value="landscape">Landscape (single spine)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {swatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Shelf temperature:</span>
            <Badge variant="outline" className="capitalize">{temperature}</Badge>
          </div>
          {uniform && (
            <p className="text-sm text-muted-foreground">These colors are quite uniform — consider a lower count for clearer swatches.</p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {swatches.map((s) => (
              <div key={s.hex} className="rounded-lg border bg-background p-2 text-center">
                <div className="h-16 w-full rounded-md border" style={{ backgroundColor: s.hex }} />
                <div className="mt-2 flex items-center justify-center gap-1">
                  <code className="text-xs">{s.hex}</code>
                  <Button variant="ghost" size="sm" className="h-8 min-h-8 px-2" onClick={() => copyWithFeedback(s.hex)}>
                    Copy
                  </Button>
                </div>
                <span className="text-xs text-muted-foreground">{Math.round(s.ratio * 100)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
