'use client'

// Event Banner Generator — design a horizontal event banner with live preview
// and PNG export. Everything runs on this device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  bgType: 'gradient',
  colorA: '#6d28d9',
  colorB: '#ec4899',
  fontSize: 56,
  icon: 'sparkles',
}

const ICONS = {
  sparkles: '✦',
  zap: '⚡',
  music: '♪',
  star: '★',
  heart: '♥',
  flag: '⚑',
}

export function EventBannerGeneratorTool() {
  const [title, setTitle] = useState('Summer Music Fest')
  const [date, setDate] = useState('Aug 15, 2025')
  const [location, setLocation] = useState('Golden Gate Park')
  const [settings, set] = useToolSettings('event-banner-generator', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const drawBanner = useCallback((width: number, height: number) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // Background
    if (settings.bgType === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, width, height)
      grad.addColorStop(0, settings.colorA)
      grad.addColorStop(1, settings.colorB)
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = settings.colorA
    }
    ctx.fillRect(0, 0, width, height)

    // Decorative icon
    const iconChar = ICONS[settings.icon as keyof typeof ICONS]
    if (iconChar) {
      const iconSize = Math.round(height * 0.22)
      const iconX = Math.round(width * 0.82)
      const iconY = Math.round(height * 0.5)
      ctx.fillStyle = 'rgba(255,255,255,0.15)'
      ctx.beginPath()
      ctx.arc(iconX, iconY, iconSize / 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.font = `${iconSize}px system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(iconChar, iconX, iconY)
    }

    // Title
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    const titleSize = Math.round(height * (settings.fontSize / 100))
    ctx.font = `bold ${titleSize}px system-ui, sans-serif`
    const safeTitle = title.trim() || 'Your Event'
    ctx.fillText(safeTitle, Math.round(width * 0.06), Math.round(height * 0.35), Math.round(width * 0.6))

    // Date and location
    const subSize = Math.round(height * 0.055)
    ctx.font = `${subSize}px system-ui, sans-serif`
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    const safeDate = date.trim() || 'Date TBD'
    const safeLocation = location.trim() || 'Location TBD'
    ctx.fillText(`📅 ${safeDate}`, Math.round(width * 0.06), Math.round(height * 0.6), Math.round(width * 0.6))
    ctx.fillText(`📍 ${safeLocation}`, Math.round(width * 0.06), Math.round(height * 0.72), Math.round(width * 0.6))

    return canvas
  }, [title, date, location, settings])

  const exportPng = useCallback((width: number, height: number) => {
    const canvas = drawBanner(width, height)
    if (!canvas) {
      toast.error('Could not render the banner.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image file.')
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `event-banner-${width}x${height}.png`
      a.click()
      URL.revokeObjectURL(url)
      toast.success(`Banner exported (${formatBytes(blob.size)}).`)
    }, 'image/png')
  }, [drawBanner])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your banner is drawn with the Canvas API in this tab — nothing is uploaded." />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="event-title">Event name</Label>
            <Input id="event-title" value={title} onChange={(e) => setTitle(e.target.value)} className="min-h-11" placeholder="e.g. Summer Music Fest" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-date">Date</Label>
            <Input id="event-date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" placeholder="e.g. Aug 15, 2025" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-location">Location</Label>
            <Input id="event-location" value={location} onChange={(e) => setLocation(e.target.value)} className="min-h-11" placeholder="e.g. Golden Gate Park" />
          </div>

          <div className="space-y-2">
            <Label>Background</Label>
            <Select value={settings.bgType} onValueChange={(v) => set({ bgType: v })}>
              <SelectTrigger id="bg-type" className="min-h-11">
                <span>{settings.bgType === 'gradient' ? 'Gradient' : 'Solid color'}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gradient">Gradient</SelectItem>
                <SelectItem value="solid">Solid color</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="color-a">{settings.bgType === 'gradient' ? 'Color A' : 'Color'}</Label>
              <Input id="color-a" type="color" value={settings.colorA} onChange={(e) => set({ colorA: e.target.value })} className="h-11 w-full cursor-pointer" />
            </div>
            {settings.bgType === 'gradient' && (
              <div className="space-y-2">
                <Label htmlFor="color-b">Color B</Label>
                <Input id="color-b" type="color" value={settings.colorB} onChange={(e) => set({ colorB: e.target.value })} className="h-11 w-full cursor-pointer" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="font-size">Title size: {settings.fontSize}px</Label>
            <Slider id="font-size" min={32} max={96} step={2} value={[settings.fontSize]} onValueChange={(v) => set({ fontSize: v[0] })} className="min-h-11" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="icon-pick">Decorative icon</Label>
            <Select value={settings.icon} onValueChange={(v) => set({ icon: v })}>
              <SelectTrigger id="icon-pick" className="min-h-11">
                <span className="capitalize">{settings.icon}</span>
              </SelectTrigger>
              <SelectContent>
                {Object.keys(ICONS).map((key) => (
                  <SelectItem key={key} value={key}>
                    <span className="capitalize">{key}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4">
            <p className="mb-2 text-sm text-muted-foreground">Live preview</p>
            <canvas ref={canvasRef} className="w-full rounded-md border" style={{ aspectRatio: '2/1' }} />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={() => exportPng(1200, 600)} className="min-h-11">Export 1200×600</Button>
            <Button variant="outline" onClick={() => exportPng(1920, 1080)} className="min-h-11">Export 1920×1080</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
