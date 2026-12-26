'use client'

// Image Histogram — plots RGB luminance histograms for any image to judge
// exposure, entirely on-device with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function HistogramViewerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [imageName, setImageName] = useState('')
  const [stats, setStats] = useState<{ pixels: number; range: number } | null>(null)
  const [histData, setHistData] = useState<{ r: number[]; g: number[]; b: number[]; l: number[] } | null>(null)
  const [settings, setSettings] = useToolSettings('histogram-viewer', { bins: 256 })

  const drawHistograms = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const w = img.naturalWidth
    const h = img.naturalHeight
    if (!w || !h) return

    canvas.width = 600
    canvas.height = 320
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const off = document.createElement('canvas')
    off.width = w
    off.height = h
    const octx = off.getContext('2d', { willReadFrequently: true })
    if (!octx) return
    octx.drawImage(img, 0, 0)
    const data = octx.getImageData(0, 0, w, h).data

    const bins = settings.bins
    const r = new Array(bins).fill(0)
    const g = new Array(bins).fill(0)
    const b = new Array(bins).fill(0)
    const l = new Array(bins).fill(0)

    for (let i = 0; i < data.length; i += 4) {
      const ri = data[i]
      const gi = data[i + 1]
      const bi = data[i + 2]
      const li = Math.round(0.299 * ri + 0.587 * gi + 0.114 * bi)
      const idx = Math.floor((ri / 255) * (bins - 1))
      const ig = Math.floor((gi / 255) * (bins - 1))
      const ib = Math.floor((bi / 255) * (bins - 1))
      const il = Math.floor((li / 255) * (bins - 1))
      r[idx]++
      g[ig]++
      b[ib]++
      l[il]++
    }

    const max = Math.max(...r, ...g, ...b, ...l, 1)
    const colors = ['#ef4444', '#22c55e', '#3b82f6', '#a855f7']
    const series = [r, g, b, l]
    const labels = ['R', 'G', 'B', 'L']

    ctx.clearRect(0, 0, 600, 320)
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(0, 0, 600, 320)

    const pad = 40
    const plotW = 600 - pad * 2
    const plotH = 240
    const baseY = 280

    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = baseY - (plotH / 4) * i
      ctx.beginPath()
      ctx.moveTo(pad, y)
      ctx.lineTo(600 - pad, y)
      ctx.stroke()
    }

    series.forEach((arr, si) => {
      ctx.strokeStyle = colors[si]
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (let i = 0; i < bins; i++) {
        const x = pad + (i / (bins - 1)) * plotW
        const y = baseY - (arr[i] / max) * plotH
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.fillStyle = colors[si]
      ctx.font = '11px sans-serif'
      ctx.fillText(labels[si], pad + si * 30 - 5, baseY + 18)
    })

    ctx.fillStyle = '#64748b'
    ctx.font = '11px sans-serif'
    ctx.fillText('0', pad - 20, baseY + 4)
    ctx.fillText('255', 600 - pad - 10, baseY + 4)
    ctx.fillText('Shadows', pad + 10, 20)
    ctx.fillText('Highlights', 600 - pad - 70, 20)

    const totalPixels = w * h
    const minLum = Math.min(...l.filter((v, i) => v > 0 && i < bins * 0.02))
    const maxLum = Math.max(...l.filter((v, i) => v > 0 && i > bins * 0.98))
    const range = maxLum - minLum

    setHistData({ r, g, b, l })
    setStats({ pixels: totalPixels, range })
  }, [settings.bins])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      drawHistograms(img)
      setImageName(file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [drawHistograms])

  const downloadChart = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const name = safeFilename(imageName || 'histogram', 'png')
      downloadBlob(blob, name)
    }, 'image/png')
  }, [imageName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <DropZone accept="image/*" onFile={handleFile} label="Drop an image here or click to browse" />
      <div className="space-y-2">
        <Label htmlFor="hist-canvas">Histogram</Label>
        <Card>
          <CardContent className="pt-4">
            <canvas ref={canvasRef} id="hist-canvas" className="w-full rounded-md border border-border" aria-label="RGB luminance histogram chart" />
          </CardContent>
        </Card>
      </div>
      {stats && histData && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{stats.pixels.toLocaleString()} pixels</Badge>
          <Badge variant="secondary">Range: {stats.range}</Badge>
          <Button variant="outline" size="sm" className="min-h-11" onClick={downloadChart}>
            <Download className="mr-2 h-4 w-4" /> PNG
          </Button>
        </div>
      )}
    </div>
  )
}
