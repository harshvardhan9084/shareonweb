'use client'

// Photo Caption Reflow — adds a reflowed caption band to an image.
// Everything stays on this device: pixels are read and written by the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { useFilePick, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  measure: 80,
  fontSize: 24,
  padding: 16,
  bandOpacity: 0.7,
  showCaption: true,
  align: 'center' as 'left' | 'center' | 'right',
}

export function PhotoCaptionReflowTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [caption, setCaption] = useState('')
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => setImage(img)
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })

  const [settings, set] = useToolSettings('photo-caption-reflow', DEFAULTS)

  const renderCaption = useCallback(() => {
    if (!image) {
      toast.error('Pick an image first.')
      return
    }
    if (!caption.trim()) {
      toast.error('Write a caption first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    ctx.drawImage(image, 0, 0)

    const maxWidth = Math.max(20, canvas.width * (settings.measure / 100))
    const font = `${settings.fontSize}px system-ui, sans-serif`
    ctx.font = font

    const words = caption.trim().split(/\s+/)
    const lines: string[] = []
    let line = ''
    for (const word of words) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line)
        line = word
      } else {
        line = test
      }
    }
    if (line) lines.push(line)

    const lineHeight = settings.fontSize * 1.2
    const textHeight = lines.length * lineHeight
    const bandHeight = textHeight + settings.padding * 2
    const y = Math.max(0, canvas.height - bandHeight)

    ctx.fillStyle = `rgba(0, 0, 0, ${settings.bandOpacity})`
    ctx.fillRect(0, y, canvas.width, bandHeight)

    ctx.fillStyle = '#ffffff'
    ctx.textBaseline = 'middle'
    lines.forEach((line, i) => {
      const lineY = y + settings.padding + lineHeight * i + lineHeight / 2
      const textWidth = ctx.measureText(line).width
      let x = settings.padding
      if (settings.align === 'center') x = (canvas.width - textWidth) / 2
      if (settings.align === 'right') x = canvas.width - textWidth - settings.padding
      ctx.fillText(line, x, lineY)
    })

    const url = canvas.toDataURL('image/png')
    setResultUrl(url)
  }, [image, caption, settings])

  const handleDownload = useCallback(() => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = 'caption-reflow.png'
    a.click()
  }, [resultUrl])

  const handlePaste = useCallback((text: string) => {
    setCaption(text)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image and caption never leave your device." />
      <div className="space-y-2">
        <Label>Photo</Label>
        <div className="flex flex-wrap gap-2">
          <Button onClick={pick} variant="outline" className="min-h-11">Pick image</Button>
          {input}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="caption">Caption</Label>
        <Input
          id="caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Type a caption…"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="measure">Text measure: {settings.measure}%</Label>
        <Slider
          id="measure"
          min={20}
          max={100}
          step={5}
          value={[settings.measure]}
          onValueChange={(v) => set({ measure: v[0] })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="fontSize">Font size: {settings.fontSize}px</Label>
        <Slider
          id="fontSize"
          min={12}
          max={48}
          step={2}
          value={[settings.fontSize]}
          onValueChange={(v) => set({ fontSize: v[0] })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="padding">Padding: {settings.padding}px</Label>
        <Slider
          id="padding"
          min={4}
          max={48}
          step={2}
          value={[settings.padding]}
          onValueChange={(v) => set({ padding: v[0] })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bandOpacity">Band opacity: {Math.round(settings.bandOpacity * 100)}%</Label>
        <Slider
          id="bandOpacity"
          min={0}
          max={100}
          step={5}
          value={[Math.round(settings.bandOpacity * 100)]}
          onValueChange={(v) => set({ bandOpacity: v[0] / 100 })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="align">Alignment</Label>
        <Select value={settings.align} onValueChange={(v) => set({ align: v as 'left' | 'center' | 'right' })}>
          <SelectTrigger id="align" className="min-h-11 w-full">
            <span>{settings.align}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="left">Left</SelectItem>
            <SelectItem value="center">Center</SelectItem>
            <SelectItem value="right">Right</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id="showCaption"
          checked={settings.showCaption}
          onCheckedChange={(v) => set({ showCaption: v })}
        />
        <Label htmlFor="showCaption">Show caption in preview</Label>
      </div>
      <Button
        onClick={renderCaption}
        className="min-h-11 w-full sm:w-auto"
      >
        Render caption
      </Button>
      {image && (
        <div className="space-y-2">
          <canvas ref={canvasRef} className="hidden" />
          {settings.showCaption && resultUrl && (
            <img src={resultUrl} alt="Preview with caption" className="w-full rounded-md border" />
          )}
          {!settings.showCaption && (
            <img src={image.src} alt="Original" className="w-full rounded-md border" />
          )}
        </div>
      )}
      {resultUrl && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleDownload} className="min-h-11">Download PNG</Button>
        </div>
      )}
    </div>
  )
}