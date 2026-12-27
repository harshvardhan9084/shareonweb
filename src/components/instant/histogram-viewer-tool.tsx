'use client'

// Image Histogram — plots RGB and luminance histograms for any image using the
// Canvas API. All pixel analysis happens locally in this tab; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { Checkbox } from '@/components/ui/checkbox'

const DEFAULTS = { overlay: false }

const CHANNELS = [
  { key: 'r', label: 'Red', color: '#ef4444' },
  { key: 'g', label: 'Green', color: '#22c55e' },
  { key: 'b', label: 'Blue', color: '#3b82f6' },
] as const

export function HistogramViewerTool() {
  const [settings, set] = useToolSettings('histogram-viewer', DEFAULTS)
  const [chartUrl, setChartUrl] = useState<string | null>(null)
  const [fileName, setFileName] = useState('histogram.png')

  const drawHistogram = useCallback((image: HTMLImageElement, name: string) => {
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      toast.error('Could not read the image.')
      return
    }
    ctx.drawImage(image, 0, 0)

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    const bins = { r: new Array(256).fill(0), g: new Array(256).fill(0), b: new Array(256).fill(0), l: new Array(256).fill(0) }
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      bins.r[r]++
      bins.g[g]++
      bins.b[b]++
      bins.l[Math.round(0.299 * r + 0.587 * g + 0.114 * b)]++
    }

    const W = 720
    const H = 400
    const pad = 40
    const chart = document.createElement('canvas')
    chart.width = W
    chart.height = H
    const cctx = chart.getContext('2d')
    if (!cctx) return

    cctx.fillStyle = '#ffffff'
    cctx.fillRect(0, 0, W, H)

    const plotW = W - pad * 2
    const plotH = H - pad * 2
    const maxCount = Math.max(...bins.l, ...bins.r, ...bins.g, ...bins.b)

    const drawChannel = (arr: number[], color: string, alpha: number) => {
      cctx.strokeStyle = color
      cctx.globalAlpha = alpha
      cctx.lineWidth = 2
      cctx.beginPath()
      for (let x = 0; x < 256; x++) {
        const px = pad + (x / 255) * plotW
        const py = pad + plotH - (arr[x] / maxCount) * plotH
        if (x === 0) cctx.moveTo(px, py)
        else cctx.lineTo(px, py)
      }
      cctx.stroke()
      cctx.globalAlpha = 1
    }

    if (settings.overlay) {
      CHANNELS.forEach((ch) => drawChannel(bins[ch.key], ch.color, 0.6))
    } else {
      CHANNELS.forEach((ch) => drawChannel(bins[ch.key], ch.color, 1))
    }
    drawChannel(bins.l, '#111111', 0.9)

    cctx.fillStyle = '#666666'
    cctx.font = '12px sans-serif'
    cctx.fillText('0', pad - 10, H - pad + 20)
    cctx.fillText('255', W - pad - 20, H - pad + 20)
    cctx.fillText('Dark', pad, pad - 10)
    cctx.fillText('Bright', W - pad - 30, pad - 10)

    cctx.strokeStyle = '#e5e7eb'
    cctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = pad + (plotH / 4) * i
      cctx.beginPath()
      cctx.moveTo(pad, y)
      cctx.lineTo(pad + plotW, y)
      cctx.stroke()
    }

    const url = chart.toDataURL('image/png')
    setChartUrl(url)
    setFileName(name.replace(/\.[^.]+$/, '') + '-histogram.png')
  }, [settings.overlay])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      drawHistogram(img, file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not load that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [drawHistogram])

  const downloadChart = useCallback(async () => {
    if (!chartUrl) return
    const res = await fetch(chartUrl)
    const blob = await res.blob()
    downloadBlob(blob, fileName)
  }, [chartUrl, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All pixel analysis happens in this tab with the Canvas API. Your image never leaves your device." />
      <DropZone onFiles={handleFiles} title="Drop an image here" hint="PNG, JPG, or WebP — processed locally" accept="image/*" multiple={false} />
      <div className="flex items-center space-x-2">
        <Checkbox
          id="overlay"
          checked={settings.overlay}
          onCheckedChange={(checked) => set({ overlay: checked === true })}
          className="h-5 w-5"
        />
        <Label htmlFor="overlay" className="text-sm">Overlay channels</Label>
      </div>
      {chartUrl && (
        <div className="space-y-3">
          <img src={chartUrl} alt="Histogram chart" className="w-full rounded-md border border-border" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={downloadChart} className="min-h-11">
              Download PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
