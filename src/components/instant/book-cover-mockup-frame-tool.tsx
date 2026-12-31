'use client'

// Book Cover Mockup — renders a 3D perspective mockup of a book cover on a
// canvas. All pixels are drawn locally via the Canvas API; nothing leaves the
// device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  width: 6,
  height: 9,
  spine: 0.5,
  perspective: 25,
  bgType: 'gradient' as 'plain' | 'gradient',
  bgColor: '#f0f0f0',
  shadow: true,
}

export function BookCoverMockupFrameTool() {
  const [settings, set] = useToolSettings('book-cover-mockup-frame', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [coverImg, setCoverImg] = useState<HTMLImageElement | null>(null)
  const [coverLoaded, setCoverLoaded] = useState(false)
  const [title, setTitle] = useState('My Book Title')
  const [author, setAuthor] = useState('Jane Doe')

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = side
      canvas.height = side
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, side, side)
      const cropped = new Image()
      cropped.onload = () => {
        setCoverImg(cropped)
        setCoverLoaded(true)
        URL.revokeObjectURL(url)
      }
      cropped.src = canvas.toDataURL('image/png')
    }
    img.src = url
  })

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const W = canvas.width
    const H = canvas.height

    // Background
    const grad = ctx.createLinearGradient(0, 0, W, H)
    if (settings.bgType === 'gradient') {
      grad.addColorStop(0, settings.bgColor)
      grad.addColorStop(1, '#ffffff')
    } else {
      grad.addColorStop(0, settings.bgColor)
      grad.addColorStop(1, settings.bgColor)
    }
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    const ar = settings.height / settings.width
    const baseH = H * 0.55
    const coverH = baseH
    const coverW = coverH / ar
    const spineW = (settings.spine / settings.width) * coverW
    const angle = (settings.perspective * Math.PI) / 180
    const skewX = Math.tan(angle) * coverH * 0.35
    const totalW = coverW + spineW + skewX
    const startX = (W - totalW) / 2
    const startY = (H - coverH) / 2

    ctx.save()

    if (settings.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.35)'
      ctx.shadowBlur = 40
      ctx.shadowOffsetX = 12
      ctx.shadowOffsetY = 18
    }

    // Spine
    if (spineW > 0.5) {
      ctx.fillStyle = '#333'
      ctx.beginPath()
      ctx.moveTo(startX + coverW, startY)
      ctx.lineTo(startX + coverW + spineW, startY + skewX)
      ctx.lineTo(startX + coverW + spineW, startY + coverH + skewX)
      ctx.lineTo(startX + coverW, startY + coverH)
      ctx.closePath()
      ctx.fill()
    }

    // Cover face
    ctx.shadowColor = 'transparent'
    ctx.save()
    ctx.transform(1, 0, skewX / coverH, 1, startX + spineW, startY)
    if (coverImg) {
      ctx.drawImage(coverImg, 0, 0, coverW, coverH)
    } else {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, coverW, coverH)
      ctx.fillStyle = '#444'
      ctx.font = `bold ${Math.min(coverW * 0.12, 36)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.fillText(title, coverW / 2, coverH * 0.4)
      ctx.font = `${Math.min(coverW * 0.07, 20)}px sans-serif`
      ctx.fillText(author, coverW / 2, coverH * 0.6)
    }
    ctx.restore()

    ctx.restore()
  }, [settings, coverImg, title, author])

  useEffect(() => {
    draw()
  }, [draw])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'book-cover-mockup.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your cover image is drawn on a canvas in this tab. It never leaves your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div>
            <Button variant="outline" className="min-h-11 w-full" onClick={pick}>
              {coverLoaded ? 'Replace Cover Image' : 'Upload Cover Image'}
            </Button>
            {input}
            {!coverLoaded && (
              <p className="mt-2 text-xs text-muted-foreground">No image yet — a sample cover will be shown.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="width">Width (in)</Label>
              <Input id="width" type="number" min="1" max="20" step="0.5" value={settings.width} onChange={(e) => set({ width: Number(e.target.value) })} className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="height">Height (in)</Label>
              <Input id="height" type="number" min="1" max="30" step="0.5" value={settings.height} onChange={(e) => set({ height: Number(e.target.value) })} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Spine width (in): {settings.spine.toFixed(1)}</Label>
            <Slider min={0} max={2} step={0.1} value={[settings.spine]} onValueChange={([v]) => set({ spine: v })} />
          </div>
          <div className="space-y-2">
            <Label>Perspective angle: {settings.perspective}°</Label>
            <Slider min={0} max={45} step={1} value={[settings.perspective]} onValueChange={([v]) => set({ perspective: v })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bgtype">Background</Label>
            <Select value={settings.bgType} onValueChange={(v) => set({ bgType: v as 'plain' | 'gradient' })}>
              <SelectTrigger id="bgtype" className="min-h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="plain">Plain</SelectItem>
                <SelectItem value="gradient">Gradient</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bgcolor">Background color</Label>
            <Input id="bgcolor" type="color" value={settings.bgColor} onChange={(e) => set({ bgColor: e.target.value })} className="min-h-11 h-11 w-full" />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="shadow">Drop shadow</Label>
            <Switch id="shadow" checked={settings.shadow} onCheckedChange={(v) => set({ shadow: v })} />
          </div>
          <Button onClick={download} className="min-h-11 w-full">Download PNG</Button>
        </div>
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="rounded-lg border bg-background p-2">
            <canvas ref={canvasRef} width={640} height={480} className="h-auto w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}
