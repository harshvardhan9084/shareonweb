'use client'

// Meme Maker — adds classic top/bottom meme captions to an image entirely in the
// browser. The image is drawn to a canvas, text is layered on top with outline
// stroke, and the result is exported as a PNG. Nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  top: 'TOP TEXT',
  bottom: 'BOTTOM TEXT',
  font: 'Impact',
  size: 48,
  stroke: 8,
}

const FONT_OPTIONS = [
  { value: 'Impact', label: 'Impact' },
  { value: 'Arial Black', label: 'Arial Black' },
  { value: 'Georgia', label: 'Georgia' },
  { value: 'Courier New', label: 'Courier New' },
]

export function MemeMakerTool() {
  const [settings, set] = useToolSettings('meme-maker', DEFAULTS)
  const [imageData, setImageData] = useState<string | null>(null)
  const [imageName, setImageName] = useState('meme')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setImageData(reader.result as string)
      setImageName(file.name.replace(/\.[^.]+$/, '') || 'meme')
      toast.success('Image loaded')
    }
    reader.readAsDataURL(file)
  })

  const drawMeme = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !imageData) return

    const img = new Image()
    img.onload = () => {
      const w = Math.min(img.width, 1200)
      const h = Math.round((w / img.width) * img.height)
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.drawImage(img, 0, 0, w, h)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `bold ${settings.size}px ${settings.font}`
      ctx.lineWidth = settings.stroke
      ctx.strokeStyle = 'black'
      ctx.fillStyle = 'white'

      if (settings.top.trim()) {
        ctx.strokeText(settings.top, w / 2, settings.size * 0.8, w - 16)
        ctx.fillText(settings.top, w / 2, settings.size * 0.8, w - 16)
      }
      if (settings.bottom.trim()) {
        ctx.strokeText(settings.bottom, w / 2, h - settings.size * 0.8, w - 16)
        ctx.fillText(settings.bottom, w / 2, h - settings.size * 0.8, w - 16)
      }
    }
    img.src = imageData
  }, [imageData, settings.top, settings.bottom, settings.font, settings.size, settings.stroke])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Add an image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) {
        const { downloadBlob } = require('@/lib/download') as typeof import('@/lib/download')
        downloadBlob(blob, `${imageName}-meme.png`)
      }
    }, 'image/png')
  }, [imageName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image and captions are processed locally in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label>Image</Label>
        <Button variant="outline" onClick={pick} className="min-h-11 w-full sm:w-auto">
          {imageData ? 'Choose another image' : 'Pick an image'}
        </Button>
        {input}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="top-text">Top caption</Label>
          <input
            id="top-text"
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            value={settings.top}
            onChange={(e) => set({ top: e.target.value })}
            onBlur={drawMeme}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bottom-text">Bottom caption</Label>
          <input
            id="bottom-text"
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            value={settings.bottom}
            onChange={(e) => set({ bottom: e.target.value })}
            onBlur={drawMeme}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label>Font</Label>
          <Select value={settings.font} onValueChange={(v) => { set({ font: v }); drawMeme() }}>
            <SelectTrigger id="font-select" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Text size: {settings.size}px</Label>
          <Slider
            min={20}
            max={120}
            step={2}
            value={[settings.size]}
            onValueChange={(v) => set({ size: v[0] })}
            onValueCommit={drawMeme}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Stroke: {settings.stroke}px</Label>
          <Slider
            min={0}
            max={20}
            step={1}
            value={[settings.stroke]}
            onValueChange={(v) => set({ stroke: v[0] })}
            onValueCommit={drawMeme}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Preview</Label>
        {imageData ? (
          <canvas
            ref={canvasRef}
            className="w-full rounded-md border border-border bg-background"
            onLoad={drawMeme}
          />
        ) : (
          <div className="flex min-h-40 items-center justify-center rounded-md border border-dashed border-border text-sm text-muted-foreground">
            Pick an image to see your meme here
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={drawMeme} disabled={!imageData} className="min-h-11">
          Redraw
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!imageData} className="min-h-11">
          Download PNG
        </Button>
        <DownloadAllButton
          files={[{ name: `${imageName}-meme.png`, blob: new Blob() }]}
          archiveName="meme-batch.zip"
        />
      </div>
    </div>
  )
}
