'use client'

// Color Counter — Counts distinct colors in an image and ranks the most used ones.
// The image is drawn to a canvas and every pixel is sampled client-side.
// Nothing is ever uploaded; all processing happens in this tab.

import { useCallback, useRef, useState } from 'react'
import { Copy, Download, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  formatBytes,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type ColorEntry = {
  hex: string
  count: number
  pct: number
}

const MAX_COLORS = 20

export function ImageCountColorsTool() {
  const [image, setImage] = useState<{ name: string; size: number; dataUrl: string } | null>(null)
  const [colors, setColors] = useState<ColorEntry[]>([])
  const [totalPixels, setTotalPixels] = useState(0)
  const [distinctCount, setDistinctCount] = useState(0)
  const [analyzing, setAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const settings = useToolSettings('image-count-colors-settings-v1', { sampleEvery: 1 })

  const analyzeImage = useCallback(
    (dataUrl: string) => {
      const img = new Image()
      img.onload = () => {
        const canvas = canvasRef.current
        if (!canvas) return
        const maxDim = 800
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          toast.error('Canvas not supported in this browser.')
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const data = imageData.data
        const map = new Map<string, number>()
        const step = Math.max(1, settings.sampleEvery)
        const total = Math.ceil(data.length / 4 / step)
        let processed = 0
        setAnalyzing(true)
        setProgress(0)
        // Process in chunks so the UI stays responsive
        const chunk = 20000
        let i = 0
        const processChunk = () => {
          const end = Math.min(data.length / 4, i + chunk)
          for (; i < end; i += step) {
            const idx = i * 4
            const r = data[idx]
            const g = data[idx + 1]
            const b = data[idx + 2]
            const a = data[idx + 3]
            if (a < 128) continue
            const hex = '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
            map.set(hex, (map.get(hex) ?? 0) + 1)
          }
          processed += end - i
          setProgress(Math.min(100, Math.round((processed / total) * 100)))
          if (i < data.length / 4) {
            requestAnimationFrame(processChunk)
          } else {
            const entries = [...map.entries()]
              .sort((a, b) => b[1] - a[1])
              .slice(0, MAX_COLORS)
              .map(([hex, count]) => ({ hex, count, pct: (count / total) * 100 }))
            setColors(entries)
            setDistinctCount(map.size)
            setTotalPixels(total)
            setAnalyzing(false)
            setProgress(100)
          }
        }
        processChunk()
      }
      img.onerror = () => {
        setAnalyzing(false)
        toast.error('Could not read that image file.')
      }
      img.src = dataUrl
    },
    [settings.sampleEvery]
  )

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        toast.error('Please choose an image file.')
        return
      }
      const reader = new FileReader()
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string
        setImage({ name: file.name, size: file.size, dataUrl })
        setColors([])
        setDistinctCount(0)
        setTotalPixels(0)
        analyzeImage(dataUrl)
      }
      reader.onerror = () => toast.error('Could not read that file.')
      reader.readAsDataURL(file)
    },
    [analyzeImage]
  )

  const clearAll = useCallback(() => {
    setImage(null)
    setColors([])
    setDistinctCount(0)
    setTotalPixels(0)
    setProgress(0)
  }, [])

  const downloadResults = useCallback(() => {
    if (!colors.length) {
      toast.error('Nothing to download yet.')
      return
    }
    const lines = [
      'Color Counter Results',
      `Image: ${image?.name ?? 'unknown'}`,
      `Distinct colors: ${distinctCount}`,
      `Pixels sampled: ${totalPixels}`,
      '---',
      ...colors.map((c, i) => `${i + 1}. ${c.hex} — ${c.pct.toFixed(2)}% (${c.count} px)`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const base = safeFilename(image?.name ?? 'image')
    downloadBlob(blob, `${base}-colors.txt`)
  }, [colors, distinctCount, totalPixels, image])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Every pixel is analyzed right here in this tab. Nothing is uploaded." />
      <canvas ref={canvasRef} className="hidden" />
      {!image ? (
        <DropZone
          onFile={handleFile}
          accept="image/*"
          label="Drop an image here or click to browse"
        />
      ) : (
        <Card>
          <CardContent className="space-y-3 pt-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img src={image.dataUrl} alt="Selected image preview" className="h-14 w-14 rounded-md border object-cover" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{image.name}</p>
                  <p className="text-xs text-muted-foreground">{formatBytes(image.size)}</p>
                </div>
              </div>
              <Button variant="outline" size="icon" onClick={clearAll} className="min-h-11 min-w-11" aria-label="Clear image">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            {analyzing ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Analyzing pixels…</p>
                <Progress value={progress} className="h-2" />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {distinctCount.toLocaleString()} distinct colors
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {totalPixels.toLocaleString()} pixels sampled
                </Badge>
                <Button variant="outline" size="sm" onClick={downloadResults} className="min-h-11 ml-auto">
                  <Download className="h-4 w-4 mr-1" /> Download
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      {colors.length > 0 && (
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Top {colors.length} Colors</Label>
          <div className="space-y-2">
            {colors.map((c, i) => (
              <div
                key={c.hex}
                className="flex items-center gap-3 rounded-md border bg-background p-2"
              >
                <span
                  className="h-8 w-8 shrink-0 rounded border"
                  style={{ backgroundColor: c.hex }}
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-xs font-medium">{c.hex}</code>
                    <span className="text-xs text-muted-foreground">{c.pct.toFixed(2)}%</span>
                  </div>
                  <Progress value={Math.min(100, c.pct)} className="mt-1 h-1.5" />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11 shrink-0"
                  onClick={() => copyWithFeedback(c.hex)}
                  aria-label={`Copy ${c.hex}`}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
      {image && !analyzing && colors.length === 0 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ImagePlus className="h-4 w-4" />
          <span>No opaque pixels found in that image.</span>
        </div>
      )}
    </div>
  )
}