'use client'

// Box Art Remixer — remixes a board game box cover into cartoon, pixel art,
// duotone, or glitch styles using canvas filters. Everything runs on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'cartoon', size: '1024', ratio: '1:1' }

const SIZES = ['512', '1024', '2048']
const RATIOS = ['1:1', '3:4', '4:3']

function applyStyle(ctx: CanvasRenderingContext2D, width: number, height: number, style: string) {
  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data

  if (style === 'cartoon') {
    for (let i = 0; i < data.length; i += 4) {
      const gray = (data[i] + data[i + 1] + data[i + 2]) / 3
      const level = gray > 200 ? 255 : gray > 120 ? 160 : gray > 60 ? 80 : 20
      data[i] = data[i + 1] = data[i + 2] = level
    }
    ctx.putImageData(imageData, 0, 0)
    ctx.filter = 'contrast(1.4) saturate(1.6) brightness(0.95)'
    ctx.drawImage(ctx.canvas, 0, 0)
    ctx.filter = 'none'
  } else if (style === 'pixel') {
    const block = Math.max(4, Math.floor(Math.min(width, height) / 80))
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(ctx.canvas, 0, 0, width, height, 0, 0, Math.floor(width / block), Math.floor(height / block))
    ctx.drawImage(ctx.canvas, 0, 0, Math.floor(width / block), Math.floor(height / block), 0, 0, width, height)
  } else if (style === 'duotone') {
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      data[i] = gray
      data[i + 1] = gray * 0.6
      data[i + 2] = gray * 0.9
    }
    ctx.putImageData(imageData, 0, 0)
    ctx.filter = 'contrast(1.2) saturate(2.2)'
    ctx.drawImage(ctx.canvas, 0, 0)
    ctx.filter = 'none'
  } else if (style === 'glitch') {
    ctx.filter = 'hue-rotate(20deg) contrast(1.3) saturate(1.8)'
    ctx.drawImage(ctx.canvas, 0, 0)
    ctx.filter = 'none'
    const temp = document.createElement('canvas')
    temp.width = width
    temp.height = height
    const tctx = temp.getContext('2d')!
    tctx.drawImage(ctx.canvas, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(temp, -6, 0)
    ctx.fillStyle = 'rgba(255,0,0,0.6)'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(temp, 6, 0)
    ctx.fillStyle = 'rgba(0,0,255,0.6)'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(temp, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
  }
}

export function BoardGameBoxArtRemixTool() {
  const [settings, set] = useToolSettings('board-game-box-art-remix', DEFAULTS)
  const [original, setOriginal] = useState<HTMLImageElement | null>(null)
  const [preview, setPreview] = useState<string>('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const renderPreview = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const maxDim = 480
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    applyStyle(ctx, canvas.width, canvas.height, settings.style)
    setPreview(canvas.toDataURL('image/png'))
  }, [settings.style])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const img = new Image()
    img.onload = () => {
      setOriginal(img)
      renderPreview(img)
    }
    img.onerror = () => toast.error('Could not read that image. Try a PNG or JPG.')
    img.src = URL.createObjectURL(file)
  }, [renderPreview])

  const handleExport = useCallback(() => {
    if (!original) {
      toast.error('Upload a box cover first.')
      return
    }
    const size = parseInt(settings.size, 10)
    const [rw, rh] = settings.ratio.split(':').map(Number)
    const canvas = document.createElement('canvas')
    let width = size
    let height = size
    if (rw > rh) height = Math.round((rh / rw) * size)
    else width = Math.round((rw / rh) * size)
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(original, 0, 0, width, height)
    applyStyle(ctx, width, height, settings.style)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'box-art-remix.png')
      else toast.error('Export failed. Try a smaller resolution.')
    }, 'image/png')
  }, [original, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed locally with Canvas filters — nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop your board game box cover here"
        hint="PNG or JPG, up to 2048px recommended"
        accept="image/*"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="style-select">Art style</Label>
        <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
          <SelectTrigger id="style-select" className="min-h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="cartoon">Cartoon</SelectItem>
            <SelectItem value="pixel">Pixel art</SelectItem>
            <SelectItem value="duotone">Duotone</SelectItem>
            <SelectItem value="glitch">Glitch</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="size-select">Export resolution</Label>
          <Select value={settings.size} onValueChange={(v) => set({ size: v })}>
            <SelectTrigger id="size-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SIZES.map((s) => (
                <SelectItem key={s} value={s}>{s}px</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ratio-select">Aspect ratio</Label>
          <Select value={settings.ratio} onValueChange={(v) => set({ ratio: v })}>
            <SelectTrigger id="ratio-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RATIOS.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {preview && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border bg-background">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Styled box art preview" className="mx-auto max-h-96 w-auto" />
          </div>
          <Button onClick={handleExport} className="min-h-11 w-full sm:w-auto">Download PNG</Button>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
