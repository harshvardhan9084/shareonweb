'use client'

// Spotlight Focus Frame — Creates a spotlight effect with a soft-edged circular
// or elliptical focus frame on an uploaded image. Uses Canvas API only, so all
// processing stays on this device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, useFilePick, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  radius: 40,
  feather: 30,
  opacity: 70,
  shape: 'circle',
  format: 'png'
}

export function DesignSpotlightFocusFrameTool() {
  const [settings, set] = useToolSettings('design-spotlight-focus-frame', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [focal, setFocal] = useState({ x: 50, y: 50 })
  const [isDragging, setIsDragging] = useState(false)

  const draw = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const maxW = 900
    const scale = Math.min(1, maxW / img.width)
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const cx = (focal.x / 100) * canvas.width
    const cy = (focal.y / 100) * canvas.height
    const rx = (settings.radius / 100) * canvas.width
    const ry = settings.shape === 'circle' ? rx : rx * 0.6
    ctx.save()
    ctx.globalAlpha = settings.opacity / 100
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.restore()
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    const gradient = ctx.createRadialGradient(cx, cy, Math.max(0, Math.min(rx, ry) - settings.feather), cx, cy, Math.max(rx, ry))
    gradient.addColorStop(0, 'rgba(0,0,0,1)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    if (settings.shape === 'circle') {
      ctx.arc(cx, cy, rx, 0, Math.PI * 2)
    } else {
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.restore()
  }, [focal, settings.radius, settings.feather, settings.opacity, settings.shape])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a valid image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setImageName(file.name)
        setImageSize(file.size)
        requestAnimationFrame(() => draw(img))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [draw])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  const renderNow = useCallback(() => {
    if (!image) {
      toast.error('Upload an image first.')
      return
    }
    draw(image)
  }, [image, draw])

  const exportResult = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('No image to export.')
      return
    }
    const mime = settings.format === 'jpeg' ? 'image/jpeg' : 'image/png'
    const ext = settings.format === 'jpeg' ? 'jpg' : 'png'
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Export failed.')
        return
      }
      const base = imageName.replace(/\.[^.]+$/, '') || 'spotlight'
      downloadBlob(blob, `${base}-spotlight.${ext}`)
    }, mime, 0.92)
  }, [settings.format, imageName])

  const copyResult = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('No image to copy.')
      return
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('no blob')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Copied to clipboard.')
    } catch {
      toast.error('Copy failed.')
    }
  }, [])

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setIsDragging(true)
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100))
    setFocal({ x, y })
    if (image) draw(image)
  }, [isDragging, image, draw])

  const onPointerUp = useCallback(() => setIsDragging(false), [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={pick} className="min-h-11">Choose image</Button>
        {input}
        {image && (
          <span className="text-sm text-muted-foreground">
            {imageName} · {formatBytes(imageSize)}
          </span>
        )}
      </div>

      {image && (
        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <div className="relative overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              className="block w-full cursor-crosshair touch-none"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
            />
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="shape-select">Shape</Label>
              <Select value={settings.shape} onValueChange={(v) => set({ shape: v })}>
                <SelectTrigger id="shape-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Shape" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="circle">Circle</SelectItem>
                  <SelectItem value="ellipse">Ellipse</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="radius">Radius — {settings.radius}%</Label>
              <Slider
                id="radius"
                min={10}
                max={100}
                step={1}
                value={[settings.radius]}
                onValueChange={([v]) => set({ radius: v })}
                className="py-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="feather">Feather — {settings.feather}%</Label>
              <Slider
                id="feather"
                min={0}
                max={100}
                step={1}
                value={[settings.feather]}
                onValueChange={([v]) => set({ feather: v })}
                className="py-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="opacity">Dim opacity — {settings.opacity}%</Label>
              <Slider
                id="opacity"
                min={10}
                max={100}
                step={1}
                value={[settings.opacity]}
                onValueChange={([v]) => set({ opacity: v })}
                className="py-2"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="format-select">Export format</Label>
              <Select value={settings.format} onValueChange={(v) => set({ format: v })}>
                <SelectTrigger id="format-select" className="min-h-11 w-full">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="png">PNG</SelectItem>
                  <SelectItem value="jpeg">JPEG</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Button onClick={renderNow} className="min-h-11 w-full">Render</Button>
              <Button onClick={exportResult} variant="outline" className="min-h-11 w-full">Download {settings.format.toUpperCase()}</Button>
              <Button onClick={copyResult} variant="outline" className="min-h-11 w-full">Copy to clipboard</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
