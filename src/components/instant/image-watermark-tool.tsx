'use client'

// Watermark Images — add text or a logo watermark to an image with full control
// over position, size, and opacity. Everything is drawn with the Canvas API
// on this device; your images never leave this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DropZone, PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  text: '© Your Name',
  size: 20,
  opacity: 60,
  textTab: true,
}

interface WatermarkPos {
  x: number
  y: number
}

export function ImageWatermarkTool() {
  const [settings, set] = useToolSettings('image-watermark', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const [logoName, setLogoName] = useState('')
  const [pos, setPos] = useState<WatermarkPos>({ x: 0.5, y: 0.5 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const previewRef = useRef<HTMLCanvasElement>(null)

  const draw = useCallback(() => {
    if (!image || !canvasRef.current || !previewRef.current) return
    const canvas = canvasRef.current
    const preview = previewRef.current
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(image, 0, 0)

    const wm = settings.textTab ? settings.text : logo
    if (!wm) return

    ctx.globalAlpha = settings.opacity / 100
    const size = settings.size / 100

    if (settings.textTab) {
      const fontSize = Math.max(12, canvas.width * size * 0.1)
      ctx.font = `bold ${fontSize}px sans-serif`
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const x = canvas.width * pos.x
      const y = canvas.height * pos.y
      ctx.fillText(settings.text, x, y)
    } else if (logo) {
      const maxW = canvas.width * size
      const maxH = canvas.height * size
      const scale = Math.min(maxW / logo.width, maxH / logo.height, 1)
      const w = logo.width * scale
      const h = logo.height * scale
      const x = canvas.width * pos.x - w / 2
      const y = canvas.height * pos.y - h / 2
      ctx.drawImage(logo, x, y, w, h)
    }
    ctx.globalAlpha = 1

    preview.width = 640
    preview.height = Math.round(640 * (canvas.height / canvas.width))
    const pctx = preview.getContext('2d')
    if (!pctx) return
    pctx.drawImage(canvas, 0, 0, preview.width, preview.height)
  }, [image, logo, settings, pos])

  const handleImage = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setSourceName(file.name)
      URL.revokeObjectURL(url)
      setTimeout(draw, 50)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not load that image. Try a different file.')
    }
    img.src = url
  }, [draw])

  const handleLogo = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setLogo(img)
      setLogoName(file.name)
      URL.revokeObjectURL(url)
      setTimeout(draw, 50)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not load that logo. Try a different file.')
    }
    img.src = url
  }, [draw])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image.')
        return
      }
      const base = sourceName.replace(/\.[^.]+$/, '') || 'image'
      downloadBlob(blob, `${base}-watermarked.png`)
    }, 'image/png')
  }, [sourceName])

  const handleCopy = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) {
        toast.error('Could not copy the image.')
        return
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        toast.success('Image copied to clipboard.')
      } catch {
        toast.error('Could not copy. Try downloading instead.')
      }
    }, 'image/png')
  }, [])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setPos({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    })
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave your device." />

      {!image ? (
        <DropZone
          onFiles={handleImage}
          title="Drop an image to watermark"
          hint="PNG or JPG works best"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <Tabs value={settings.textTab ? 'text' : 'logo'} onValueChange={(v) => set({ textTab: v === 'text' })}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="text" className="min-h-11">Text</TabsTrigger>
              <TabsTrigger value="logo" className="min-h-11">Logo</TabsTrigger>
            </TabsList>
            <TabsContent value="text" className="space-y-2">
              <Label htmlFor="wm-text">Watermark text</Label>
              <Input
                id="wm-text"
                value={settings.text}
                onChange={(e) => set({ text: e.target.value })}
                className="min-h-11"
                placeholder="© Your Name"
              />
            </TabsContent>
            <TabsContent value="logo" className="space-y-2">
              {logo ? (
                <div className="flex items-center gap-2">
                  <span className="flex-1 truncate text-sm text-muted-foreground">{logoName}</span>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setLogo(null); setLogoName('') }}>
                    Remove
                  </Button>
                </div>
              ) : (
                <DropZone
                  onFiles={handleLogo}
                  title="Upload a logo"
                  hint="PNG with transparency works best"
                  accept="image/*"
                  multiple={false}
                />
              )}
            </TabsContent>
          </Tabs>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="wm-size">Size: {settings.size}%</Label>
              <Slider
                id="wm-size"
                value={[settings.size]}
                min={10}
                max={100}
                step={1}
                onValueChange={([v]) => set({ size: v })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wm-opacity">Opacity: {settings.opacity}%</Label>
              <Slider
                id="wm-opacity"
                value={[settings.opacity]}
                min={5}
                max={100}
                step={5}
                onValueChange={([v]) => set({ opacity: v })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Preview — click to position watermark</Label>
            <canvas
              ref={previewRef}
              onClick={handleCanvasClick}
              className="w-full cursor-crosshair rounded-md border border-border"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload} className="min-h-11">Download PNG</Button>
            <Button variant="outline" onClick={handleCopy} className="min-h-11">Copy</Button>
            <Button variant="outline" onClick={() => { setImage(null); setSourceName(''); setLogo(null); setLogoName(''); setPos({ x: 0.5, y: 0.5 }) }} className="min-h-11">
              New image
            </Button>
          </div>

          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
    </div>
  )
}
