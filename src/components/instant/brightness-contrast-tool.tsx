'use client'

// Brightness & Contrast — adjust brightness, contrast and gamma with a live histogram.
// Everything runs on-device via the Canvas API; no image leaves the tab.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function BrightnessContrastTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [brightness, setBrightness] = useState(0)
  const [contrast, setContrast] = useState(0)
  const [gamma, setGamma] = useState(1)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const histCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [histogram, setHistogram] = useState<number[]>([])
  const settings = useToolSettings('sow-brightness-contrast-settings-v1', { brightness: 0, contrast: 0, gamma: 1 })

  useEffect(() => {
    setBrightness(settings.brightness)
    setContrast(settings.contrast)
    setGamma(settings.gamma)
  }, [])

  const pickFile = useFilePick((file) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setFileName(file.name)
      }
      img.onerror = () => toast.error('Could not read that image file.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  })

  const clear = useCallback(() => {
    setImage(null)
    setFileName('')
    setHistogram([])
    const canvas = canvasRef.current
    if (canvas) canvas.width = 0
    const hc = histCanvasRef.current
    if (hc) hc.width = 0
  }, [])

  const draw = useCallback(() => {
    if (!image || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const maxW = 640
    const scale = Math.min(1, maxW / image.naturalWidth)
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const b = brightness / 100
    const c = contrast / 100
    const g = Math.max(0.1, gamma)
    const factor = (259 * (c + 255)) / (255 * (259 - c))
    const bins = new Array(256).fill(0)

    for (let i = 0; i < data.length; i += 4) {
      for (let j = 0; j < 3; j++) {
        let v = data[i + j]
        v = factor * (v - 128) + 128 + b * 255
        v = 255 * Math.pow(v / 255, 1 / g)
        v = Math.max(0, Math.min(255, v))
        data[i + j] = Math.round(v)
      }
      const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
      bins[Math.max(0, Math.min(255, lum))]++
    }

    ctx.putImageData(imageData, 0, 0)
    setHistogram(bins)

    const hc = histCanvasRef.current
    if (hc) {
      const hctx = hc.getContext('2d')
      if (hctx) {
        hc.width = 256
        hc.height = 100
        hctx.clearRect(0, 0, 256, 100)
        hctx.fillStyle = 'rgba(0,0,0,0.05)'
        hctx.fillRect(0, 0, 256, 100)
        const max = Math.max(...bins, 1)
        hctx.fillStyle = '#3b82f6'
        for (let i = 0; i < 256; i++) {
          const h = (bins[i] / max) * 100
          hctx.fillRect(i, 100 - h, 1, h)
        }
      }
    }
  }, [image, brightness, contrast, gamma])

  useEffect(() => {
    draw()
  }, [draw])

  const download = useCallback(() => {
    if (!canvasRef.current || !fileName) {
      toast.error('Add an image first.')
      return
    }
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = fileName.replace(/\.[^.]+$/, '')
      const name = safeFilename(`${base}-adjusted.png`)
      downloadBlob(blob, name)
    }, 'image/png')
  }, [fileName])

  const histogramBars = useMemo(() => {
    if (histogram.length === 0) return null
    const max = Math.max(...histogram, 1)
    return (
      <div className="flex h-20 items-end gap-px">
        {histogram.map((count, i) => (
          <div
            key={i}
            className="flex-1 bg-blue-500/80"
            style={{ height: `${(count / max) * 100}%` }}
          />
        ))}
      </div>
    )
  }, [histogram])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {!image ? (
        <DropZone
          onPick={pickFile}
          accept="image/*"
          label="Drop an image here or click to browse"
        />
      ) : (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="truncate text-sm text-muted-foreground">{fileName}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={clear}>
                <Trash2 className="mr-2 h-4 w-4" /> Clear
              </Button>
              <Button size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <canvas ref={canvasRef} className="w-full rounded-md border border-border" />
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="brightness">Brightness: {brightness}</Label>
                <Slider
                  id="brightness"
                  min={-100}
                  max={100}
                  step={1}
                  value={[brightness]}
                  onValueChange={(v) => setBrightness(v[0])}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contrast">Contrast: {contrast}</Label>
                <Slider
                  id="contrast"
                  min={-100}
                  max={100}
                  step={1}
                  value={[contrast]}
                  onValueChange={(v) => setContrast(v[0])}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gamma">Gamma: {gamma.toFixed(2)}</Label>
                <Slider
                  id="gamma"
                  min={0.1}
                  max={3}
                  step={0.01}
                  value={[gamma]}
                  onValueChange={(v) => setGamma(v[0])}
                />
              </div>
              <div className="space-y-2">
                <Label>Histogram</Label>
                <div className="h-20 rounded-md border border-border bg-muted p-1">
                  {histogramBars}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
