'use client'

// Image Color Picker — sample exact colors from any image with a live zoomed
// magnifier. Everything stays on this device: the image is read locally and
// never uploaded anywhere.

import { useCallback, useRef, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, formatBytes, safeFilename, todayYMD, PrivacyStrip, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

export function ImageColorPickerTool() {
  const [settings, setSettings] = useToolSettings('image-color-picker', {
    format: 'hex',
    zoom: 8,
  })

  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageName, setImageName] = useState('')
  const [imageSize, setImageSize] = useState(0)
  const [color, setColor] = useState({ r: 0, g: 0, b: 0 })
  const [colorLocked, setColorLocked] = useState(false)
  const [magnifierPos, setMagnifierPos] = useState({ x: 0, y: 0 })
  const [magnifierVisible, setMagnifierVisible] = useState(false)
  const [pixelData, setPixelData] = useState<ImageData | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const magnifierRef = useRef<HTMLCanvasElement | null>(null)

  const loadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        setPixelData(ctx.getImageData(0, 0, canvas.width, canvas.height))
        setImageUrl(reader.result as string)
        setImageName(file.name || 'image')
        setImageSize(file.size)
        setColor({ r: 0, g: 0, b: 0 })
        setColorLocked(false)
      }
      img.onerror = () => {
        toast.error('Could not read that image. Try a different file.')
      }
      img.src = reader.result as string
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsDataURL(file)
  }, [])

  const handleMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container || !pixelData) return

    const rect = container.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const x = Math.floor((e.clientX - rect.left) * scaleX)
    const y = Math.floor((e.clientY - rect.top) * scaleY)

    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return

    const idx = (y * canvas.width + x) * 4
    const r = pixelData.data[idx]
    const g = pixelData.data[idx + 1]
    const b = pixelData.data[idx + 2]
    setColor({ r, g, b })
    setMagnifierPos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
    setMagnifierVisible(true)

    const mag = magnifierRef.current
    if (!mag) return
    const size = 96
    mag.width = size
    mag.height = size
    const magCtx = mag.getContext('2d')
    if (!magCtx) return
    const zoom = Math.max(1, settings.zoom)
    const half = size / (2 * zoom)
    magCtx.imageSmoothingEnabled = false
    magCtx.drawImage(
      canvas,
      Math.max(0, x - half), Math.max(0, y - half), Math.min(half * 2, canvas.width), Math.min(half * 2, canvas.height),
      0, 0, size, size
    )
    magCtx.strokeStyle = '#fff'
    magCtx.lineWidth = 2
    magCtx.strokeRect(size / 2 - zoom / 2, size / 2 - zoom / 2, zoom, zoom)
  }, [pixelData, settings.zoom])

  const handleLeave = useCallback(() => {
    setMagnifierVisible(false)
  }, [])

  const handleClick = useCallback(() => {
    setColorLocked(true)
    toast.success('Color locked')
  }, [])

  const hex = `#${color.r.toString(16).padStart(2, '0')}${color.g.toString(16).padStart(2, '0')}${color.b.toString(16).padStart(2, '0')}`
  const rgb = `rgb(${color.r}, ${color.g}, ${color.b})`
  const hsl = (() => {
    const r = color.r / 255
    const g = color.g / 255
    const b = color.b / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2
    if (max === min) return `hsl(0, 0%, ${Math.round(l * 100)}%)`
    const d = max - min
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    let h = 0
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0))
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    return `hsl(${Math.round(h * 60)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`
  })()

  const formatValue = settings.format === 'rgb' ? rgb : settings.format === 'hsl' ? hsl : hex

  const copyColor = useCallback(() => {
    copyWithFeedback(formatValue)
  }, [formatValue])

  const downloadSwatch = useCallback(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = hex
    ctx.fillRect(0, 0, 128, 128)
    canvas.toBlob((blob) => {
      if (!blob) return
      const base = imageName ? imageName.replace(/\.[^.]*$/, '') : 'color'
      const name = safeFilename(`${base}-${hex.slice(1)}-${todayYMD()}.png`)
      downloadBlob(blob, name)
    }, 'image/png')
  }, [hex, imageName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!imageUrl ? (
        <DropZone
          onFile={loadImage}
          accept="image/*"
          label="Drop an image here or click to browse"
          detail="PNG, JPG, WebP, GIF, and more"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{imageName}</Badge>
            <Badge variant="outline">{formatBytes(imageSize)}</Badge>
            <Badge variant="outline" className={cn(colorLocked && 'border-primary text-primary')}>
              {colorLocked ? 'Locked' : 'Move to sample'}
            </Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => {
              setImageUrl(null)
              setPixelData(null)
              setColorLocked(false)
              setMagnifierVisible(false)
            }}>
              New image
            </Button>
          </div>

          <div
            ref={containerRef}
            className="relative cursor-crosshair overflow-hidden rounded-lg border"
            onMouseMove={handleMove}
            onMouseLeave={handleLeave}
            onClick={handleClick}
          >
            <img src={imageUrl} alt="Source image" className="block w-full" />
            <canvas ref={canvasRef} className="hidden" />
            {magnifierVisible && (
              <div
                className="pointer-events-none absolute z-10 h-24 w-24 rounded-full border-4 border-background shadow-lg"
                style={{
                  left: magnifierPos.x,
                  top: magnifierPos.y,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <canvas ref={magnifierRef} className="h-full w-full rounded-full" />
              </div>
            )}
          </div>

          <Card>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center gap-3">
                <div
                  className="h-10 w-10 shrink-0 rounded-md border"
                  style={{ backgroundColor: hex }}
                  aria-label={`Selected color ${hex}`}
                />
                <div className="min-w-0 flex-1">
                  <Label htmlFor="color-output" className="text-xs text-muted-foreground">Selected color</Label>
                  <code id="color-output" className="block truncate text-lg font-semibold">{formatValue}</code>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-11" onClick={copyColor}>
                    <Copy className="mr-1 h-4 w-4" /> Copy
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSwatch}>
                    <Download className="mr-1 h-4 w-4" /> Swatch
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="format-select">Copy format</Label>
                  <Select
                    value={settings.format}
                    onValueChange={(v) => setSettings('format', v)}
                  >
                    <SelectTrigger id="format-select" className="min-h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hex">Hex</SelectItem>
                      <SelectItem value="rgb">RGB</SelectItem>
                      <SelectItem value="hsl">HSL</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="zoom-select">Magnifier zoom</Label>
                  <Select
                    value={String(settings.zoom)}
                    onValueChange={(v) => setSettings('zoom', Number(v))}
                  >
                    <SelectTrigger id="zoom-select" className="min-h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[4, 6, 8, 10, 12].map((z) => (
                        <SelectItem key={z} value={String(z)}>{z}×</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                <span className="rounded bg-muted px-2 py-1">{hex}</span>
                <span className="rounded bg-muted px-2 py-1">{rgb}</span>
                <span className="rounded bg-muted px-2 py-1">{hsl}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}