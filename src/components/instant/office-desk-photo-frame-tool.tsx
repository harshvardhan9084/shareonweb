'use client'

// Office Desk Photo Frame — places an uploaded photo in a 3D-looking desk frame
// with an office backdrop, configurable frame color/style/shadow, and an optional
// caption. Everything is drawn with the Canvas API in this tab; no bytes leave
// your device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { downloadBlob } from '@/lib/download'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  frameColor: '#8B5A2B',
  frameStyle: 'classic',
  shadow: 50,
  caption: '',
  backdrop: 'warm',
  showCaption: false,
}

const BACKDROPS = {
  warm: { top: '#f0d9b5', bottom: '#c9a06c', desk: '#a97c50' },
  cool: { top: '#d6e4f0', bottom: '#9db8d0', desk: '#7a95ab' },
}

const FRAME_STYLES = {
  classic: { outer: 24, inner: 8, depth: 14 },
  slim: { outer: 12, inner: 4, depth: 8 },
  bold: { outer: 36, inner: 12, depth: 20 },
  modern: { outer: 18, inner: 6, depth: 10 },
}

export function OfficeDeskPhotoFrameTool() {
  const [settings, set] = useToolSettings('office-desk-photo-frame', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('That file could not be read as an image.')
    }
    img.src = url
  })

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return

    const W = 1200
    const H = 900
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Backdrop
    const bg = BACKDROPS[settings.backdrop as keyof typeof BACKDROPS]
    const grad = ctx.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, bg.top)
    grad.addColorStop(1, bg.bottom)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    // Desk surface
    ctx.fillStyle = bg.desk
    ctx.fillRect(0, H - 260, W, 260)
    ctx.fillStyle = 'rgba(0,0,0,0.15)'
    ctx.fillRect(0, H - 260, W, 6)

    // Frame geometry
    const style = FRAME_STYLES[settings.frameStyle as keyof typeof FRAME_STYLES]
    const imgAspect = image.width / image.height
    let fw = 560
    let fh = fw / imgAspect
    if (fh > 480) {
      fh = 480
      fw = fh * imgAspect
    }
    const fx = (W - fw) / 2
    const fy = 120

    // Shadow
    if (settings.shadow > 0) {
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.4)'
      ctx.shadowBlur = (settings.shadow / 100) * 60
      ctx.shadowOffsetY = 12
      ctx.fillStyle = '#000'
      ctx.fillRect(fx - 4, fy - 4, fw + 8, fh + 8)
      ctx.restore()
    }

    // Outer frame
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.3)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 4
    ctx.fillStyle = settings.frameColor
    ctx.fillRect(fx - style.outer, fy - style.outer, fw + style.outer * 2, fh + style.outer * 2)
    ctx.restore()

    // Inner bevel
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillRect(fx - style.outer, fy - style.outer, fw + style.outer * 2, style.inner)
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.fillRect(fx - style.outer, fy + fh + style.outer - style.inner, fw + style.outer * 2, style.inner)

    // Photo
    ctx.fillStyle = '#fff'
    ctx.fillRect(fx - style.inner, fy - style.inner, fw + style.inner * 2, fh + style.inner * 2)
    ctx.drawImage(image, fx, fy, fw, fh)

    // Caption
    if (settings.showCaption && settings.caption.trim()) {
      ctx.font = '600 40px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const cy = fy + fh + style.outer + 60
      ctx.fillStyle = 'rgba(0,0,0,0.5)'
      ctx.fillText(settings.caption, W / 2 + 2, cy + 2)
      ctx.fillStyle = '#fff'
      ctx.fillText(settings.caption, W / 2, cy)
    }
  }, [image, settings])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) {
      toast.error('Upload a photo first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'office-desk-photo-frame.png')
      else toast.error('Could not create the PNG.')
    }, 'image/png')
  }, [image])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves your device." />
      {input}

      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} className="min-h-11">Upload Photo</Button>
        {image && (
          <Button variant="outline" className="min-h-11" onClick={() => { setImage(null); setFileName('') }}>
            Clear
          </Button>
        )}
      </div>

      {image && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="frame-color">Frame Color</Label>
              <Input
                id="frame-color"
                type="color"
                value={settings.frameColor}
                onChange={(e) => set({ frameColor: e.target.value })}
                className="min-h-11 h-11 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="frame-style">Frame Style</Label>
              <Select value={settings.frameStyle} onValueChange={(v) => set({ frameStyle: v })}>
                <SelectTrigger id="frame-style" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="classic">Classic</SelectItem>
                  <SelectItem value="slim">Slim</SelectItem>
                  <SelectItem value="bold">Bold</SelectItem>
                  <SelectItem value="modern">Modern</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="backdrop">Backdrop</Label>
              <Select value={settings.backdrop} onValueChange={(v) => set({ backdrop: v })}>
                <SelectTrigger id="backdrop" className="min-h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="warm">Warm Wood</SelectItem>
                  <SelectItem value="cool">Cool Office</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="shadow">Shadow Strength</Label>
              <Slider
                id="shadow"
                value={[settings.shadow]}
                onValueChange={(v) => set({ shadow: v[0] })}
                max={100}
                step={1}
                className="py-3"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="show-caption"
              checked={settings.showCaption}
              onCheckedChange={(v) => set({ showCaption: v })}
            />
            <Label htmlFor="show-caption">Add caption</Label>
          </div>

          {settings.showCaption && (
            <div className="space-y-2">
              <Label htmlFor="caption">Caption Text</Label>
              <Input
                id="caption"
                value={settings.caption}
                onChange={(e) => set({ caption: e.target.value })}
                placeholder="Your caption here"
                className="min-h-11"
              />
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={render} className="min-h-11">Render Preview</Button>
            <Button onClick={download} className="min-h-11">Download PNG</Button>
          </div>
          <TwoStepClear
            question="Clear the uploaded photo and reset this tool?"
            onErase={() => { setImage(null); setFileName('') }}
            confirmLabel="Clear"
            keepLabel="Keep"
          />
        </>
      )}
    </div>
  )
}
