'use client'

// Title Card Factory — creates a 720p/1080p title card as PNG or a 5-second MP4
// with editable fields and 10 motion presets. Everything runs on-device via Canvas.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  width: 1280,
  height: 720,
  bgType: 'gradient',
  color1: '#111827',
  color2: '#4f46e5',
  motion: 'slide-in',
  title: 'My Video Title',
  subtitle: 'A short subtitle',
  channel: 'My Channel',
  date: '',
}

const MOTIONS = ['slide-in', 'fade', 'pop', 'zoom', 'pan']

export function VideoTitleCardFactoryTool() {
  const [settings, set] = useToolSettings('video-title-card-factory', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [frame, setFrame] = useState(0)

  const draw = useCallback((progress: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width, height, bgType, color1, color2, motion, title, subtitle, channel, date } = settings
    canvas.width = width
    canvas.height = height

    // background
    const grad = ctx.createLinearGradient(0, 0, width, height)
    if (bgType === 'gradient') {
      grad.addColorStop(0, color1)
      grad.addColorStop(1, color2)
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = color1
    }
    ctx.fillRect(0, 0, width, height)

    // simple animated overlay
    const p = Math.min(1, Math.max(0, progress))
    ctx.save()
    if (motion === 'slide-in') ctx.translate((1 - p) * width * 0.2, 0)
    if (motion === 'fade') ctx.globalAlpha = p
    if (motion === 'pop') ctx.scale(0.8 + 0.2 * p, 0.8 + 0.2 * p)
    if (motion === 'zoom') ctx.scale(p, p)
    if (motion === 'pan') ctx.translate((1 - p) * width * 0.1, (1 - p) * height * 0.1)

    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // auto-shrink title
    let titleSize = Math.floor(height * 0.12)
    ctx.font = `700 ${titleSize}px Inter, system-ui, sans-serif`
    while (ctx.measureText(title).width > width * 0.8 && titleSize > 20) {
      titleSize -= 2
      ctx.font = `700 ${titleSize}px Inter, system-ui, sans-serif`
    }
    ctx.fillText(title, width / 2, height * 0.4)

    let subtitleSize = Math.floor(height * 0.045)
    ctx.font = `400 ${subtitleSize}px Inter, system-ui, sans-serif`
    while (ctx.measureText(subtitle).width > width * 0.7 && subtitleSize > 14) {
      subtitleSize -= 2
      ctx.font = `400 ${subtitleSize}px Inter, system-ui, sans-serif`
    }
    ctx.fillText(subtitle, width / 2, height * 0.55)

    ctx.font = `500 ${Math.floor(height * 0.035)}px Inter, system-ui, sans-serif`
    ctx.fillText(channel, width / 2, height * 0.72)
    if (date) ctx.fillText(date, width / 2, height * 0.82)
    ctx.restore()
  }, [settings])

  useEffect(() => {
    draw(1)
  }, [draw])

  useEffect(() => {
    const id = setInterval(() => setFrame((f) => f + 1), 50)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const p = (frame % 100) / 100
    draw(p)
  }, [frame, draw])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      downloadBlob(blob, 'title-card.png')
    }, 'image/png')
  }, [])

  const exportMp4 = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setIsExporting(true)
    const stream = canvas.captureStream(30)
    const rec = new MediaRecorder(stream, { mimeType: 'video/mp4' })
    const chunks: BlobPart[] = []
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/mp4' })
      downloadBlob(blob, 'title-card.mp4')
      setIsExporting(false)
    }
    rec.start()
    const start = performance.now()
    await new Promise((resolve) => {
      const tick = () => {
        const t = (performance.now() - start) / 5000
        draw(Math.min(1, t))
        if (t < 1) requestAnimationFrame(tick)
        else resolve(null)
      }
      tick()
    })
    rec.stop()
  }, [draw])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your text and images never leave your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="title">Main title</Label>
          <Input id="title" value={settings.title} onChange={(e) => set({ title: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="subtitle">Subtitle</Label>
          <Input id="subtitle" value={settings.subtitle} onChange={(e) => set({ subtitle: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="channel">Channel name</Label>
          <Input id="channel" value={settings.channel} onChange={(e) => set({ channel: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" value={settings.date} onChange={(e) => set({ date: e.target.value })} placeholder="Optional" className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="resolution">Resolution</Label>
          <Select value={`${settings.width}x${settings.height}`} onValueChange={(v) => {
            const [w, h] = v.split('x').map(Number)
            set({ width: w, height: h })
          }}>
            <SelectTrigger id="resolution" className="min-h-11"><span>{settings.width}×{settings.height}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="1280x720">720p</SelectItem>
              <SelectItem value="1920x1080">1080p</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bg">Background</Label>
          <Select value={settings.bgType} onValueChange={(v) => set({ bgType: v })}>
            <SelectTrigger id="bg" className="min-h-11"><span>{settings.bgType === 'gradient' ? 'Gradient' : 'Solid'}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="gradient">Gradient</SelectItem>
              <SelectItem value="solid">Solid</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="motion">Motion preset</Label>
          <Select value={settings.motion} onValueChange={(v) => set({ motion: v })}>
            <SelectTrigger id="motion" className="min-h-11"><span>{settings.motion.replace('-', ' ')}</span></SelectTrigger>
            <SelectContent>
              {MOTIONS.map((m) => (
                <SelectItem key={m} value={m}>{m.replace('-', ' ')}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="color1">Color 1</Label>
          <Input id="color1" type="color" value={settings.color1} onChange={(e) => set({ color1: e.target.value })} className="min-h-11 h-11 w-full" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="color2">Color 2</Label>
          <Input id="color2" type="color" value={settings.color2} onChange={(e) => set({ color2: e.target.value })} className="min-h-11 h-11 w-full" />
        </div>
      </div>
      <div className="rounded-lg border bg-muted/50 p-3">
        <canvas ref={canvasRef} className="w-full rounded-md border" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportPng} className="min-h-11">Export PNG</Button>
        <Button onClick={exportMp4} disabled={isExporting} className="min-h-11">
          {isExporting ? 'Rendering…' : 'Export MP4'}
        </Button>
      </div>
    </div>
  )
}
