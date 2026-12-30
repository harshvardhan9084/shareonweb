'use client'

// Pattern Grain Match — detects dominant grain direction via Sobel edge gradients,
// lets you rotate the texture in 1° steps to align with 0/45/90° guides, and shows
// a live mismatch heatmap. Everything runs on-device with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { angle: 0, guide: '0', showGrid: true, showHeatmap: true }

const MAX_DIM = 4096

export function PatternGrainMatchTool() {
  const [settings, set] = useToolSettings('pattern-grain-match', DEFAULTS)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [imgName, setImgName] = useState('')
  const [imgSize, setImgSize] = useState(0)
  const [detectedAngle, setDetectedAngle] = useState<number | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const detectGrain = useCallback((image: HTMLImageElement) => {
    const w = image.naturalWidth
    const h = image.naturalHeight
    const off = document.createElement('canvas')
    off.width = Math.min(w, 512)
    off.height = Math.min(h, 512)
    const ctx = off.getContext('2d', { willReadFrequently: true })
    if (!ctx) return 0
    ctx.drawImage(image, 0, 0, off.width, off.height)
    const data = ctx.getImageData(0, 0, off.width, off.height).data
    const gx = new Float32Array(off.width * off.height)
    const gy = new Float32Array(off.width * off.height)
    for (let y = 1; y < off.height - 1; y++) {
      for (let x = 1; x < off.width - 1; x++) {
        const i = (y * off.width + x) * 4
        const tl = data[i - 4 - off.width * 4]
        const t = data[i - off.width * 4]
        const tr = data[i + 4 - off.width * 4]
        const l = data[i - 4]
        const r = data[i + 4]
        const bl = data[i - 4 + off.width * 4]
        const b = data[i + off.width * 4]
        const br = data[i + 4 + off.width * 4]
        gx[y * off.width + x] = -tl - 2 * l - bl + tr + 2 * r + br
        gy[y * off.width + x] = -tl - 2 * t - tr + bl + 2 * b + br
      }
    }
    let sumSin = 0
    let sumCos = 0
    for (let i = 0; i < gx.length; i++) {
      const mag = Math.sqrt(gx[i] * gx[i] + gy[i] * gy[i])
      if (mag < 8) continue
      const ang = Math.atan2(gy[i], gx[i])
      sumSin += Math.sin(2 * ang) * mag
      sumCos += Math.cos(2 * ang) * mag
    }
    let angle = (Math.atan2(sumSin, sumCos) / 2) * (180 / Math.PI)
    angle = (angle + 90) % 180
    if (angle > 90) angle -= 180
    return Math.round(angle)
  }, [])

  const render = useCallback((image: HTMLImageElement, angle: number, guide: string, showGrid: boolean, showHeatmap: boolean) => {
    const w = image.naturalWidth
    const h = image.naturalHeight
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.save()
    ctx.translate(w / 2, h / 2)
    ctx.rotate((angle * Math.PI) / 180)
    ctx.translate(-w / 2, -h / 2)
    ctx.drawImage(image, 0, 0)
    ctx.restore()

    if (showGrid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1
      const guideAngle = guide === '0' ? 0 : guide === '45' ? 45 : 90
      const rad = (guideAngle * Math.PI) / 180
      const len = Math.sqrt(w * w + h * h)
      const cx = w / 2
      const cy = h / 2
      const dx = Math.cos(rad) * len
      const dy = Math.sin(rad) * len
      ctx.beginPath()
      ctx.moveTo(cx - dx, cy - dy)
      ctx.lineTo(cx + dx, cy + dy)
      ctx.stroke()
      const perpRad = rad + Math.PI / 2
      const px = Math.cos(perpRad) * len
      const py = Math.sin(perpRad) * len
      ctx.beginPath()
      ctx.moveTo(cx - px, cy - py)
      ctx.lineTo(cx + px, cy + py)
      ctx.stroke()
    }

    if (showHeatmap) {
      const imgData = ctx.getImageData(0, 0, w, h)
      const d = imgData.data
      const gw = Math.max(1, Math.floor(w / 64))
      const gh = Math.max(1, Math.floor(h / 64))
      for (let by = 0; by < gh; by++) {
        for (let bx = 0; bx < gw; bx++) {
          let gx = 0
          let gy = 0
          let count = 0
          for (let y = by * (h / gh); y < (by + 1) * (h / gh); y += 2) {
            for (let x = bx * (w / gw); x < (bx + 1) * (w / gw); x += 2) {
              const i = (Math.floor(y) * w + Math.floor(x)) * 4
              const r = d[i]
              const g = d[i + 1]
              const b = d[i + 2]
              const lum = 0.299 * r + 0.587 * g + 0.114 * b
              gx += (d[i + 2] - d[i]) * lum
              gy += (d[i + 1] - d[i]) * lum
              count++
            }
          }
          if (count === 0) continue
          gx /= count
          gy /= count
          const localAng = (Math.atan2(gy, gx) * 180) / Math.PI
          const diff = Math.abs(((localAng - angle + 180) % 180) - 90)
          const intensity = Math.min(1, diff / 90)
          const rr = Math.floor(255 * intensity)
          const bb = Math.floor(255 * (1 - intensity))
          ctx.fillStyle = `rgba(${rr},0,${bb},0.25)`
          ctx.fillRect(bx * (w / gw), by * (h / gh), w / gw + 1, h / gh + 1)
        }
      }
    }

    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      if (image.naturalWidth > MAX_DIM || image.naturalHeight > MAX_DIM) {
        toast.error(`Image exceeds ${MAX_DIM}px limit.`)
        URL.revokeObjectURL(url)
        return
      }
      setImg(image)
      setImgName(file.name)
      setImgSize(file.size)
      const detected = detectGrain(image)
      setDetectedAngle(detected)
      set({ angle: detected })
      render(image, detected, settings.guide, settings.showGrid, settings.showHeatmap)
      toast.success(`Grain angle detected: ${detected}°`)
    }
    image.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    image.src = url
  }, [detectGrain, render, settings.guide, settings.showGrid, settings.showHeatmap, set])

  const handleAngleChange = useCallback((value: number[]) => {
    const angle = value[0] ?? 0
    set({ angle })
    if (img) render(img, angle, settings.guide, settings.showGrid, settings.showHeatmap)
  }, [img, render, set, settings.guide, settings.showGrid, settings.showHeatmap])

  const handleGuideChange = useCallback((value: string) => {
    set({ guide: value })
    if (img) render(img, settings.angle, value, settings.showGrid, settings.showHeatmap)
  }, [img, render, set, settings.angle, settings.showGrid, settings.showHeatmap])

  const handleGridToggle = useCallback(() => {
    const next = !settings.showGrid
    set({ showGrid: next })
    if (img) render(img, settings.angle, settings.guide, next, settings.showHeatmap)
  }, [img, render, set, settings.angle, settings.guide, settings.showGrid, settings.showHeatmap])

  const handleHeatmapToggle = useCallback(() => {
    const next = !settings.showHeatmap
    set({ showHeatmap: next })
    if (img) render(img, settings.angle, settings.guide, settings.showGrid, next)
  }, [img, render, set, settings.angle, settings.guide, settings.showGrid, settings.showHeatmap])

  const handleDownloadTexture = useCallback(() => {
    if (!img || !canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate PNG.')
        return
      }
      const base = imgName.replace(/\.\w+$/, '') || 'texture'
      downloadBlob(blob, `${base}-rotated-${settings.angle}deg.png`)
      toast.success('Rotated texture downloaded.')
    }, 'image/png')
  }, [img, imgName, settings.angle])

  const handleDownloadPreview = useCallback(() => {
    if (!previewUrl) return
    const a = document.createElement('a')
    a.href = previewUrl
    a.download = `${imgName.replace(/\.\w+$/, '') || 'texture'}-grain-preview.png`
    a.click()
    toast.success('Preview image downloaded.')
  }, [previewUrl, imgName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The image is analyzed by the Canvas API in this tab. Nothing leaves your device." />
      {!img ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a fabric or wood texture photo"
          hint="JPG or PNG up to 4096px — the grain direction will be detected automatically."
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm">
              <span className="font-medium">{imgName}</span>
              <span className="text-muted-foreground"> ({formatBytes(imgSize)})</span>
            </div>
            {detectedAngle !== null && (
              <div className="rounded-md border border-border bg-muted px-2 py-1 text-xs">
                Detected grain: <span className="font-semibold">{detectedAngle}°</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="angle-slider">Rotation angle</Label>
                  <span className="text-sm font-mono">{settings.angle}°</span>
                </div>
                <Slider
                  id="angle-slider"
                  min={-90}
                  max={90}
                  step={1}
                  value={[settings.angle]}
                  onValueChange={handleAngleChange}
                  className="min-h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="guide-select">Alignment guide</Label>
                <Select value={settings.guide} onValueChange={handleGuideChange}>
                  <SelectTrigger id="guide-select" className="min-h-11 w-full">
                    <span>{settings.guide}°</span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0°</SelectItem>
                    <SelectItem value="45">45°</SelectItem>
                    <SelectItem value="90">90°</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleGridToggle}>
                  {settings.showGrid ? 'Hide' : 'Show'} grid
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleHeatmapToggle}>
                  {settings.showHeatmap ? 'Hide' : 'Show'} heatmap
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="overflow-hidden rounded-md border border-border">
                <canvas ref={canvasRef} className="max-h-[420px] w-full object-contain" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleDownloadTexture} className="min-h-11">
                  Download rotated PNG
                </Button>
                <Button variant="outline" onClick={handleDownloadPreview} className="min-h-11">
                  Save preview
                </Button>
                <Button variant="ghost" onClick={() => { setImg(null); setPreviewUrl(null); setDetectedAngle(null); }} className="min-h-11">
                  New image
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}