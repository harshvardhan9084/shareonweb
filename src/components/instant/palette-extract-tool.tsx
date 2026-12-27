'use client'

// Palette Extractor — extracts dominant colors from an image using the Canvas API.
// The image is read locally in the browser; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { colors: 6, merge: true }

interface Swatch {
  hex: string
  r: number
  g: number
  b: number
  count: number
}

export function PaletteExtractTool() {
  const [settings, set] = useToolSettings('palette-extract', DEFAULTS)
  const [swatches, setSwatches] = useState<Swatch[]>([])
  const [fileName, setFileName] = useState('')

  const extractPalette = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    const maxDim = 400
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      toast.error('Could not read the image.')
      return
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data

    const buckets = new Map<string, { r: number; g: number; b: number; count: number }>()
    const bucketSize = settings.merge ? 24 : 12
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      if (r + g + b > 30) {
        const key = `${Math.floor(r / bucketSize)},${Math.floor(g / bucketSize)},${Math.floor(b / bucketSize)}`
        const bucket = buckets.get(key)
        if (bucket) {
          bucket.r += r
          bucket.g += g
          bucket.b += b
          bucket.count += 1
        } else {
          buckets.set(key, { r, g, b, count: 1 })
        }
      }
    }

    const palette: Swatch[] = Array.from(buckets.values())
      .map((b) => ({
        r: Math.round(b.r / b.count),
        g: Math.round(b.g / b.count),
        b: Math.round(b.b / b.count),
        count: b.count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, settings.colors)
      .map((c) => ({
        ...c,
        hex: `#${c.r.toString(16).padStart(2, '0')}${c.g.toString(16).padStart(2, '0')}${c.b.toString(16).padStart(2, '0')}`.toUpperCase(),
      }))

    setSwatches(palette)
    if (palette.length === 0) {
      toast.error('No colors found in that image.')
    }
  }, [settings.colors, settings.merge])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setFileName(file.name)
      extractPalette(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not load that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [extractPalette])

  const handleCopy = useCallback((hex: string) => {
    copyWithFeedback(hex)
  }, [])

  const handleDownload = useCallback(() => {
    if (swatches.length === 0) {
      toast.error('Extract a palette first.')
      return
    }
    const text = swatches.map((s) => s.hex).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const base = fileName.replace(/\.[^.]+$/, '') || 'palette'
    downloadBlob(blob, `${base}-palette.txt`)
  }, [swatches, fileName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed entirely in this tab with the Canvas API. It never leaves your device." />

      <DropZone
        onFiles={handleFiles}
        title="Drop an image here"
        hint="or click to browse — JPG, PNG, WebP"
        accept="image/*"
        multiple={false}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="color-count">Number of colors</Label>
          <Select
            value={String(settings.colors)}
            onValueChange={(v) => set({ colors: Number(v) })}
          >
            <SelectTrigger id="color-count" className="min-h-11 w-full">
              <SelectValue placeholder="Select count" />
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 5, 6, 8, 10, 12].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} colors
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-end">
          <div className="flex items-center gap-2 pb-1">
            <Switch
              id="merge-colors"
              checked={settings.merge}
              onCheckedChange={(v) => set({ merge: v })}
            />
            <Label htmlFor="merge-colors">Merge similar colors</Label>
          </div>
        </div>
      </div>

      {swatches.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {swatches.map((s) => (
              <button
                key={s.hex}
                type="button"
                onClick={() => handleCopy(s.hex)}
                className="group min-h-11 overflow-hidden rounded-lg border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Copy ${s.hex}`}
              >
                <div
                  className="h-14 w-full"
                  style={{ backgroundColor: s.hex }}
                />
                <div className="bg-background px-3 py-2 text-left">
                  <span className="font-mono text-sm">{s.hex}</span>
                  <span className="ml-2 text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    Copy
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleDownload} className="min-h-11 flex-1">
              Download palette as text
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => setSwatches([])}
            >
              Clear
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}