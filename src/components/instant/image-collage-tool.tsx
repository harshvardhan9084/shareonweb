'use client'

// Photo Collage — merge multiple images into a grid collage with spacing and
// border options. Everything is rendered with the Canvas API in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  columns: 3,
  spacing: 12,
  borderWidth: 0,
  borderColor: '#ffffff',
}

export function ImageCollageTool() {
  const [images, setImages] = useState<File[]>([])
  const [settings, set] = useToolSettings('image-collage', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const loadImage = (file: File) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        URL.revokeObjectURL(url)
        resolve(img)
      }
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = url
    })

  const render = useCallback(async () => {
    if (images.length === 0) {
      toast.error('Add at least one image first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return

    const loaded = await Promise.all(images.map(loadImage))
    const cols = Math.min(settings.columns, loaded.length)
    const rows = Math.ceil(loaded.length / cols)
    const cellW = 400
    const cellH = 300
    const totalW = cols * cellW + (cols - 1) * settings.spacing
    const totalH = rows * cellH + (rows - 1) * settings.spacing

    canvas.width = totalW
    canvas.height = totalH
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, totalW, totalH)

    loaded.forEach((img, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = col * (cellW + settings.spacing)
      const y = row * (cellH + settings.spacing)

      if (settings.borderWidth > 0) {
        ctx.fillStyle = settings.borderColor
        ctx.fillRect(
          x - settings.borderWidth,
          y - settings.borderWidth,
          cellW + settings.borderWidth * 2,
          cellH + settings.borderWidth * 2
        )
      }

      const scale = Math.max(cellW / img.width, cellH / img.height)
      const w = img.width * scale
      const h = img.height * scale
      ctx.drawImage(img, x + (cellW - w) / 2, y + (cellH - h) / 2, w, h)
    })
  }, [images, settings])

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'photo-collage.png')
    }, 'image/png')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your photos are processed with the Canvas API in this tab and never leave your device." />

      <div className="space-y-2">
        <Label>Images</Label>
        <DropZone
          onFiles={(files) => {
            setImages(files)
            setTimeout(() => render(), 50)
          }}
          title="Drop images here or click to browse"
          hint="PNG or JPG, any count"
          accept="image/*"
          multiple={true}
        />
        {images.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {images.length} image{images.length !== 1 ? 's' : ''} loaded
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="columns">Columns</Label>
          <Select
            value={String(settings.columns)}
            onValueChange={(v) => set({ columns: Number(v) })}
          >
            <SelectTrigger id="columns" className="min-h-11 w-full">
              <span>{settings.columns}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
              <SelectItem value="5">5</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="spacing">Spacing (px)</Label>
          <Input
            id="spacing"
            type="number"
            min={0}
            max={40}
            value={settings.spacing}
            onChange={(e) => set({ spacing: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="borderWidth">Border width (px)</Label>
          <Input
            id="borderWidth"
            type="number"
            min={0}
            max={20}
            value={settings.borderWidth}
            onChange={(e) => set({ borderWidth: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="borderColor">Border color</Label>
          <Input
            id="borderColor"
            type="color"
            value={settings.borderColor}
            onChange={(e) => set({ borderColor: e.target.value })}
            className="h-11 w-full"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => render()} className="min-h-11">
          Render collage
        </Button>
        <Button
          variant="outline"
          onClick={download}
          className="min-h-11"
          disabled={images.length === 0}
        >
          Download PNG
        </Button>
      </div>

      <div className="overflow-auto rounded-lg border border-border bg-background p-2">
        <canvas ref={canvasRef} className="mx-auto max-w-full" />
      </div>
    </div>
  )
}
