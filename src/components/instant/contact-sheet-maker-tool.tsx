'use client'

// Contact Sheet — lays a folder of images into a printable grid with optional
// filename labels. All pixel work happens in this tab via the Canvas API,
// so nothing is uploaded anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { columns: 4, thumbSize: 160, labels: true }

export function ContactSheetMakerTool() {
  const [settings, set] = useToolSettings('contact-sheet-maker', DEFAULTS)
  const [files, setFiles] = useState<File[]>([])
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)

  const buildSheet = useCallback(async (items: File[]) => {
    if (!items.length) {
      toast.error('Pick a folder with at least one image first.')
      return
    }
    const imgs: HTMLImageElement[] = []
    for (const f of items) {
      try {
        const url = URL.createObjectURL(f)
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image()
          i.onload = () => resolve(i)
          i.onerror = () => reject(new Error('bad image'))
          i.src = url
        })
        imgs.push(img)
      } catch {
        toast.error('One or more files could not be read as images.')
        return
      }
    }
    const cols = settings.columns
    const size = settings.thumbSize
    const labelH = settings.labels ? 24 : 0
    const rows = Math.ceil(imgs.length / cols)
    const pad = 12
    const cw = cols * size + (cols + 1) * pad
    const ch = rows * (size + labelH) + (rows + 1) * pad
    const c = document.createElement('canvas')
    c.width = cw
    c.height = ch
    const ctx = c.getContext('2d')
    if (!ctx) {
      toast.error('Canvas is not available in this browser.')
      return
    }
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, cw, ch)
    imgs.forEach((img, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = pad + col * (size + pad)
      const y = pad + row * (size + labelH + pad)
      const ratio = Math.min(size / img.width, size / img.height)
      const w = img.width * ratio
      const h = img.height * ratio
      ctx.fillStyle = '#f5f5f5'
      ctx.fillRect(x, y, size, size)
      ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h)
      if (settings.labels) {
        ctx.fillStyle = '#111'
        ctx.font = '12px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(items[i].name, x + size / 2, y + size + 18)
      }
    })
    setCanvas(c)
  }, [settings])

  const onFiles = useCallback((arr: File[]) => {
    const imgs = arr.filter((f) => f.type.startsWith('image/'))
    if (!imgs.length) {
      toast.error('No image files found in that folder.')
      return
    }
    setFiles(imgs)
    buildSheet(imgs)
  }, [buildSheet])

  const onDownload = useCallback(() => {
    if (!canvas) {
      toast.error('Generate the sheet first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'contact-sheet.png')
    }, 'image/png')
  }, [canvas])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your images never leave your device." />
      <DropZone
        onFiles={onFiles}
        title="Drop a folder of images here"
        hint="or click to browse — I read them all locally"
        accept="image/*"
        multiple
      />
      {files.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {files.length} image{files.length === 1 ? '' : 's'} loaded.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="columns">Columns: {settings.columns}</Label>
          <Slider
            id="columns"
            min={2}
            max={6}
            step={1}
            value={[settings.columns]}
            onValueChange={(v) => set({ columns: v[0] })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="thumbSize">Thumbnail: {settings.thumbSize}px</Label>
          <Slider
            id="thumbSize"
            min={80}
            max={240}
            step={20}
            value={[settings.thumbSize]}
            onValueChange={(v) => set({ thumbSize: v[0] })}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex items-center justify-between rounded-md border p-3">
        <Label htmlFor="labels" className="cursor-pointer">Show filename labels</Label>
        <Switch
          id="labels"
          checked={settings.labels}
          onCheckedChange={(v) => set({ labels: v })}
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => buildSheet(files)} className="min-h-11 sm:w-auto">
          Regenerate
        </Button>
        <Button variant="outline" onClick={onDownload} className="min-h-11 sm:w-auto">
          Download PNG
        </Button>
      </div>
      {canvas && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div className="overflow-auto rounded-md border bg-background p-2">
            <img
              src={canvas.toDataURL()}
              alt="Contact sheet preview"
              className="mx-auto max-w-full"
            />
          </div>
        </div>
      )}
    </div>
  )
}
