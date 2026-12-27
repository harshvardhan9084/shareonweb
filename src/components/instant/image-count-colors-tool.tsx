'use client'

// Color Counter — counts distinct colors in an image and ranks them by frequency.
// All pixel reading happens on this device with the Canvas API. No uploads.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropZone, PrivacyStrip, downloadBlob, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { maxColors: 10 }

interface ColorCount {
  hex: string
  count: number
  pct: number
}

export function ImageCountColorsTool() {
  const [colors, setColors] = useState<ColorCount[]>([])
  const [totalDistinct, setTotalDistinct] = useState(0)
  const [totalPixels, setTotalPixels] = useState(0)
  const [imageName, setImageName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [settings, set] = useToolSettings('image-count-colors', DEFAULTS)

  const processImage = useCallback((file: File) => {
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        toast.error('Could not read this image.')
        return
      }
      ctx.drawImage(img, 0, 0)
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const map = new Map<string, number>()
      for (let i = 0; i < data.length; i += 4) {
        const a = data[i + 3]
        if (a === 0) continue
        const hex = '#' + [data[i], data[i + 1], data[i + 2]]
          .map((v) => v.toString(16).padStart(2, '0')).join('')
        map.set(hex, (map.get(hex) ?? 0) + 1)
      }
      const total = Array.from(map.values()).reduce((s, n) => s + n, 0)
      setTotalPixels(total)
      setTotalDistinct(map.size)
      const sorted = Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, settings.maxColors)
        .map(([hex, count]) => ({ hex, count, pct: (count / total) * 100 }))
      setColors(sorted)
      setImageName(file.name)
      toast.success(`Found ${map.size} distinct colors.`)
    }
    img.onerror = () => toast.error('That file could not be opened as an image.')
    img.src = URL.createObjectURL(file)
    return () => URL.revokeObjectURL(img.src)
  }, [settings.maxColors])

  const downloadReport = useCallback(() => {
    if (colors.length === 0) return
    const lines = [
      `Color Counter report — ${imageName || 'image'}`,
      `Distinct colors: ${totalDistinct}`,
      `Total pixels: ${totalPixels}`,
      '',
      'Rank, Hex, Pixels, Percent',
      ...colors.map((c, i) => `${i + 1}, ${c.hex}, ${c.count}, ${c.pct.toFixed(2)}%`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'color-count.txt')
  }, [colors, imageName, totalDistinct, totalPixels])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All pixel analysis happens in this tab. Your image never leaves your device." />
      <canvas ref={canvasRef} className="hidden" />
      <DropZone
        onFiles={(files) => {
          const file = files[0]
          if (file) processImage(file)
          else toast.error('Choose an image file.')
        }}
        title="Drop an image to count its colors"
        hint="JPG, PNG, WebP, or GIF"
        accept="image/*"
        multiple={false}
      />
      <div className="space-y-2">
        <label htmlFor="max-colors" className="text-sm font-medium">Max colors to rank</label>
        <input
          id="max-colors"
          type="range"
          min={1}
          max={50}
          value={settings.maxColors}
          onChange={(e) => set({ maxColors: Number(e.target.value) })}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">{settings.maxColors} colors</p>
      </div>
      {colors.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-sm font-medium">{imageName}</p>
              <p className="text-xs text-muted-foreground">
                {totalDistinct} distinct colors · {totalPixels.toLocaleString()} pixels
              </p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadReport}>
              Download report
            </Button>
          </div>
          <ul className="space-y-2">
            {colors.map((c, i) => (
              <li key={c.hex} className="flex items-center gap-3 rounded-md border p-2">
                <span
                  className="h-8 w-8 shrink-0 rounded border"
                  style={{ backgroundColor: c.hex }}
                  aria-hidden="true"
                />
                <span className="w-6 text-sm text-muted-foreground">{i + 1}</span>
                <code className="flex-1 text-sm">{c.hex}</code>
                <span className="text-xs text-muted-foreground">
                  {c.count.toLocaleString()} ({c.pct.toFixed(1)}%)
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={() => copyWithFeedback(c.hex)}
                  aria-label={`Copy ${c.hex}`}
                >
                  Copy
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
