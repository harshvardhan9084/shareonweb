'use client'

// Mosaic Photo Grid — build a dense mosaic wall from many small photos.
// All image decoding and compositing happens in this tab with the Canvas API;
// nothing is sent to a server.

import { useCallback, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  PrivacyStrip,
  useFilePick,
  downloadBlob,
  safeFilename,
  formatBytes,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Photo = {
  url: string
  name: string
  size: number
}

export function MosaicPhotoGridTool() {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [settings, setSettings] = useToolSettings('mosaic-photo-grid', {
    columns: 4,
    gap: 4,
  })

  const addFiles = useCallback((files: File[]) => {
    if (!files.length) return
    const valid = files.filter((f) => f.type.startsWith('image/'))
    if (!valid.length) {
      toast.error('Please choose image files.')
      return
    }
    const mapped: Photo[] = valid.map((f) => ({
      url: URL.createObjectURL(f),
      name: f.name,
      size: f.size,
    }))
    setPhotos((prev) => [...prev, ...mapped])
  }, [])

  const { open } = useFilePick({ multiple: true, accept: 'image/*' })

  const buildMosaic = useCallback(async () => {
    if (!photos.length) {
      toast.error('Add at least one photo first.')
      return
    }

    const cols = Math.min(settings.columns, photos.length)
    const gap = settings.gap
    const cell = 200
    const width = cols * cell + (cols - 1) * gap
    const rows = Math.ceil(photos.length / cols)
    const height = rows * cell + (rows - 1) * gap
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas is not available.')
      return
    }

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    const images = await Promise.all(
      photos.map(
        (p) =>
          new Promise<HTMLImageElement | null>((resolve) => {
            const img = new Image()
            img.onload = () => resolve(img)
            img.onerror = () => resolve(null)
            img.src = p.url
          }),
      ),
    )

    images.forEach((img, i) => {
      if (!img) return
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = col * (cell + gap)
      const y = row * (cell + gap)
      const scale = Math.max(cell / img.width, cell / img.height)
      const w = img.width * scale
      const h = img.height * scale
      const dx = x + (cell - w) / 2
      const dy = y + (cell - h) / 2
      ctx.drawImage(img, dx, dy, w, h)
    })

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const newUrl = canvas.toDataURL('image/png')
    setPreviewUrl(newUrl)
  }, [photos, settings.columns, settings.gap, previewUrl])

  const download = useCallback(() => {
    if (!previewUrl) return
    const bytes = atob(previewUrl.split(',')[1])
    const arr = new Uint8Array(bytes.length)
    for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i)
    const blob = new Blob([arr], { type: 'image/png' })
    downloadBlob(blob, safeFilename('mosaic-grid.png'))
  }, [previewUrl])

  const clearAll = useCallback(() => {
    photos.forEach((p) => URL.revokeObjectURL(p.url))
    setPhotos([])
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
  }, [photos, previewUrl])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your photos never leave this device." />

      <DropZone
        onFiles={addFiles}
        label="Drop photos here or click to browse"
        accept="image/*"
        multiple
      />

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" className="min-h-11" onClick={open}>
          <ImagePlus className="mr-2 h-4 w-4" />
          Add photos
        </Button>
        {photos.length > 0 && (
          <Button variant="outline" size="sm" className="min-h-11" onClick={clearAll}>
            Clear all ({photos.length})
          </Button>
        )}
      </div>

      {photos.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Columns: {settings.columns}</Label>
            <span className="text-xs text-muted-foreground">
              {photos.length} photos · {formatBytes(photos.reduce((s, p) => s + p.size, 0))}
            </span>
          </div>
          <Slider
            value={[settings.columns]}
            min={2}
            max={12}
            step={1}
            onValueChange={(v) => setSettings({ columns: v[0] })}
            className="min-h-11"
          />
          <div className="flex items-center justify-between">
            <Label>Gap: {settings.gap}px</Label>
          </div>
          <Slider
            value={[settings.gap]}
            min={0}
            max={20}
            step={1}
            onValueChange={(v) => setSettings({ gap: v[0] })}
            className="min-h-11"
          />
        </div>
      )}

      {photos.length > 0 && (
        <Button onClick={buildMosaic} className="min-h-11 w-full sm:w-auto">
          Build mosaic
        </Button>
      )}

      {previewUrl && (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Mosaic preview" className="h-auto w-full" />
          </div>
          <div className="flex flex-wrap gap-3">
            <Button className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
