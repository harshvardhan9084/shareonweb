'use client'

// URL Mock Frame — wraps a pasted screenshot in a realistic browser chrome
// (tabs, address bar, nav buttons) and exports the composite as PNG.
// All rendering happens locally on a canvas — no uploads.

import { useCallback, useRef, useState, useEffect } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  url: 'https://example.com',
  title: 'Example Site',
  theme: 'light' as 'light' | 'dark',
  width: 1280,
  scale: 1,
}

export function UrlScreenshotMockGeneratorTool() {
  const [settings, set] = useToolSettings('url-screenshot-mock-generator', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageName, setImageName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setImageName(file.name)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const compose = useCallback(() => {
    if (!image) return null
    const canvas = canvasRef.current
    if (!canvas) return null

    const pad = 20
    const barH = 88
    const tabH = 36
    const navW = 90
    const addrH = 32
    const imgW = settings.width
    const imgH = image.height * (settings.width / image.width)
    const totalW = Math.ceil((imgW + pad * 2) * settings.scale)
    const totalH = Math.ceil((barH + imgH + pad * 2) * settings.scale)

    canvas.width = totalW
    canvas.height = totalH
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const s = settings.scale
    ctx.scale(s, s)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'

    const bg = settings.theme === 'dark' ? '#1e1e2e' : '#f2f2f7'
    const fg = settings.theme === 'dark' ? '#e5e5ea' : '#1c1c1e'
    const muted = settings.theme === 'dark' ? '#8e8e93' : '#6c6c70'
    const border = settings.theme === 'dark' ? '#3a3a4a' : '#d0d0d8'
    const tabActive = settings.theme === 'dark' ? '#2d2d3d' : '#ffffff'
    const tabInactive = settings.theme === 'dark' ? '#28283a' : '#e4e4ea'

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, imgW + pad * 2, barH + imgH + pad * 2)

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, imgW + pad * 2, barH)

    ctx.fillStyle = tabInactive
    ctx.beginPath()
    ctx.roundRect(pad, 10, 120, tabH, 8)
    ctx.fill()
    ctx.fillStyle = tabActive
    ctx.beginPath()
    ctx.roundRect(pad + 128, 10, 160, tabH, 8)
    ctx.fill()
    ctx.fillStyle = muted
    ctx.font = '12px system-ui'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('New Tab', pad + 14, 10 + tabH / 2)
    ctx.fillStyle = fg
    const titleText = settings.title.length > 20 ? settings.title.slice(0, 20) + '…' : settings.title
    ctx.fillText(titleText, pad + 128 + 14, 10 + tabH / 2)

    ctx.fillStyle = border
    ctx.fillRect(0, 10 + tabH + 6, imgW + pad * 2, 1)

    ctx.fillStyle = fg
    const cy = 10 + tabH + 6 + 14
    ctx.beginPath()
    ctx.moveTo(pad + 14, cy)
    ctx.lineTo(pad + 22, cy - 6)
    ctx.lineTo(pad + 22, cy + 6)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(pad + 30, cy)
    ctx.lineTo(pad + 22, cy - 6)
    ctx.lineTo(pad + 22, cy + 6)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = fg
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(pad + 46, cy, 5, 0, Math.PI * 1.5)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(pad + 42, cy - 6)
    ctx.lineTo(pad + 46, cy - 8)
    ctx.lineTo(pad + 48, cy - 4)
    ctx.stroke()

    ctx.fillStyle = settings.theme === 'dark' ? '#3a3a4a' : '#e4e4ea'
    ctx.beginPath()
    ctx.roundRect(pad + navW, 10 + tabH + 6 + 4, imgW - navW, addrH, 16)
    ctx.fill()
    ctx.fillStyle = muted
    ctx.font = '13px system-ui'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const urlText = settings.url.length > 40 ? settings.url.slice(0, 40) + '…' : settings.url
    ctx.fillText(urlText, pad + navW + 16, 10 + tabH + 6 + 4 + addrH / 2)

    ctx.drawImage(image, pad, barH, imgW, imgH)

    ctx.strokeStyle = border
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, imgW + pad * 2 - 1, barH + imgH + pad * 2 - 1)
  }, [image, settings])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!image || !canvas) {
      toast.error('Add a screenshot image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) return
      downloadBlob(blob, 'mock-frame.png')
    }, 'image/png')
  }, [image])

  useEffect(() => {
    if (image) compose()
  }, [image, settings, compose])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your screenshot never leaves your device." />

      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a screenshot"
          hint="PNG, JPG, or WebP"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="url">URL</Label>
              <Input
                id="url"
                value={settings.url}
                onChange={(e) => set({ url: e.target.value })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={settings.title}
                onChange={(e) => set({ title: e.target.value })}
                className="min-h-11"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="theme">Theme</Label>
              <Select value={settings.theme} onValueChange={(v) => set({ theme: v as 'light' | 'dark' })}>
                <SelectTrigger id="theme" className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="width">Device width: {settings.width}px</Label>
              <Slider
                id="width"
                min={640}
                max={1920}
                step={80}
                value={[settings.width]}
                onValueChange={([v]) => set({ width: v })}
                className="py-3"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scale">Scale: {settings.scale}×</Label>
              <Slider
                id="scale"
                min={0.5}
                max={3}
                step={0.25}
                value={[settings.scale]}
                onValueChange={([v]) => set({ scale: v })}
                className="py-3"
              />
            </div>
          </div>

          <canvas ref={canvasRef} className="hidden" />

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleDownload} className="min-h-11">
              Download PNG
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => { setImage(null); setImageName('') }}>
              Replace image
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
