'use client'

// Image Captioner — adds a wrapping caption bar below an image using the
// Canvas API. All pixels and text are processed in this tab; nothing is
// uploaded anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, useFilePick, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  bg: '#111111',
  fg: '#ffffff',
  size: 28,
  padding: 24,
  align: 'center'
}

export function ImageCaptionAddTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [caption, setCaption] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('image-caption-add', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setSourceName(file.name)
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    const maxWidth = 800
    const scale = Math.min(1, maxWidth / image.naturalWidth)
    const imgW = Math.round(image.naturalWidth * scale)
    const imgH = Math.round(image.naturalHeight * scale)
    const fontPx = Math.max(12, settings.size)
    const pad = Math.max(8, settings.padding)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.font = `600 ${fontPx}px system-ui, sans-serif`
    const lines = caption.split('\n').flatMap(line => {
      const words = line.split(' ')
      const out: string[] = []
      let current = ''
      for (const word of words) {
        const test = current ? current + ' ' + word : word
        if (ctx.measureText(test).width > imgW - pad * 2 && current) {
          out.push(current)
          current = word
        } else {
          current = test
        }
      }
      if (current) out.push(current)
      return out
    })
    const lineHeight = fontPx * 1.35
    const barH = lines.length ? pad * 2 + lines.length * lineHeight : pad * 2
    canvas.width = imgW
    canvas.height = imgH + barH
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, imgW, imgH)
    ctx.fillStyle = settings.bg
    ctx.fillRect(0, imgH, imgW, barH)
    ctx.fillStyle = settings.fg
    ctx.font = `600 ${fontPx}px system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    lines.forEach((line, i) => {
      const y = imgH + pad + lineHeight * i + lineHeight / 2
      const x = settings.align === 'left' ? pad : settings.align === 'right' ? imgW - pad - ctx.measureText(line).width : (imgW - ctx.measureText(line).width) / 2
      ctx.fillText(line, x, y)
    })
  }, [image, caption, settings])

  const render = useCallback(() => {
    if (!image) {
      toast.error('Choose an image first.')
      return
    }
    draw()
  }, [image, draw])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) {
      toast.error('Render the image first.')
      return
    }
    canvas.toBlob(blob => {
      if (!blob) {
        toast.error('Could not create the PNG.')
        return
      }
      const base = sourceName.replace(/\.[^.]+$/, '') || 'image'
      downloadBlob(blob, `${base}-captioned.png`)
    }, 'image/png')
  }, [image, sourceName])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image and caption never leave your device." />
      {!image ? (
        <DropZone onFiles={handleFiles} title="Drop an image here" hint="or click to browse — PNG, JPG, WebP" accept="image/*" multiple={false} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground truncate max-w-[220px]">{sourceName}</span>
            <Button variant="outline" size="sm" className="min-h-11" onClick={pick}>Replace</Button>
          </div>
          <canvas ref={canvasRef} className="max-w-full rounded-lg border border-border" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={render} className="min-h-11">Render</Button>
            <Button variant="outline" className="min-h-11" onClick={download}>Download PNG</Button>
          </div>
        </div>
      )}
      {input}
      <div className="space-y-2">
        <Label htmlFor="caption">Caption text</Label>
        <Input id="caption" value={caption} onChange={e => setCaption(e.target.value)} placeholder="Type your caption…" className="min-h-11" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bg-color">Bar color</Label>
          <Input id="bg-color" type="color" value={settings.bg} onChange={e => set({ bg: e.target.value })} className="min-h-11 h-11 p-1" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fg-color">Text color</Label>
          <Input id="fg-color" type="color" value={settings.fg} onChange={e => set({ fg: e.target.value })} className="min-h-11 h-11 p-1" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="font-size">Font size — {settings.size}px</Label>
        <Slider id="font-size" min={12} max={64} step={1} value={[settings.size]} onValueChange={([v]) => set({ size: v })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="padding">Padding — {settings.padding}px</Label>
        <Slider id="padding" min={8} max={64} step={2} value={[settings.padding]} onValueChange={([v]) => set({ padding: v })} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="align">Text alignment</Label>
        <Select value={settings.align} onValueChange={v => set({ align: v })}>
          <SelectTrigger id="align" className="min-h-11 w-full">
            <SelectValue placeholder="Choose alignment" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="left">Left</SelectItem>
            <SelectItem value="center">Center</SelectItem>
            <SelectItem value="right">Right</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {image && (
        <div className="flex gap-2">
          <Button onClick={render} className="min-h-11 flex-1">Render</Button>
          <Button variant="outline" onClick={download} className="min-h-11 flex-1">Download</Button>
        </div>
      )}
    </div>
  )
}
