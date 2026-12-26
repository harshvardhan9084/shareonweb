'use client'

// Contact Sheet — lays a folder of images into a printable contact sheet with
// filename labels. Everything is drawn on a canvas in this tab; no uploads.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Images } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ContactSheetMakerTool() {
  const [images, setImages] = useState<{ url: string; name: string; w: number; h: number }[]>([])
  const [preview, setPreview] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, setSettings] = useToolSettings('contact-sheet-maker', { columns: 4, labelSize: 14 })

  const drawSheet = useCallback(
    (src: { url: string; name: string; w: number; h: number }[]) => {
      const canvas = canvasRef.current
      if (!canvas || src.length === 0) return
      const cols = Math.min(Math.max(1, settings.columns), Math.max(1, src.length))
      const labelH = settings.labelSize + 10
      const thumbW = 240
      const thumbH = 180
      const pad = 16
      const rows = Math.ceil(src.length / cols)
      canvas.width = cols * (thumbW + pad) + pad
      canvas.height = rows * (thumbH + labelH + pad) + pad
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      src.forEach((img, i) => {
        const col = i % cols
        const row = Math.floor(i / cols)
        const x = pad + col * (thumbW + pad)
        const y = pad + row * (thumbH + labelH + pad)
        ctx.fillStyle = '#f4f4f5'
        ctx.fillRect(x, y, thumbW, thumbH)
        const scale = Math.min(thumbW / img.w, thumbH / img.h)
        const dw = img.w * scale
        const dh = img.h * scale
        const dx = x + (thumbW - dw) / 2
        const dy = y + (thumbH - dh) / 2
        const image = new Image()
        image.onload = () => ctx.drawImage(image, dx, dy, dw, dh)
        image.src = img.url
        ctx.fillStyle = '#111111'
        ctx.font = `600 ${settings.labelSize}px system-ui, sans-serif`
        const name = img.name.length > 30 ? img.name.slice(0, 27) + '…' : img.name
        ctx.fillText(name, x, y + thumbH + labelH - 3)
      })
      setPreview(canvas.toDataURL('image/png'))
    },
    [settings.columns, settings.labelSize],
  )

  const renderSheet = useCallback(
    async (files: File[]) => {
      const valid = files.filter((f) => f.type.startsWith('image/'))
      if (valid.length === 0) {
        toast.error('No valid images found in that folder.')
        return
      }
      const loaded = await Promise.all(
        valid.map(
          (f) =>
            new Promise<{ url: string; name: string; w: number; h: number }>((resolve) => {
              const url = URL.createObjectURL(f)
              const img = new Image()
              img.onload = () => resolve({ url, name: f.name, w: img.naturalWidth, h: img.naturalHeight })
              img.onerror = () => resolve({ url, name: f.name, w: 1, h: 1 })
              img.src = url
            }),
        ),
      )
      setImages(loaded)
      requestAnimationFrame(() => drawSheet(loaded))
    },
    [drawSheet],
  )

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.url))
    }
  }, [images])

  const handleDownload = useCallback(() => {
    if (!preview) {
      toast.error('Generate a sheet first.')
      return
    }
    downloadBlob(preview, safeFilename('contact-sheet') + '.png')
  }, [preview])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All images are processed in this tab. Nothing is uploaded." />
      <DropZone onFiles={renderSheet} accept="image/*" multiple />
      {images.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cols">Columns</Label>
              <Slider
                id="cols"
                min={1}
                max={8}
                step={1}
                value={[settings.columns]}
                onValueChange={(v) => setSettings({ columns: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="labelsize">Label size</Label>
              <Slider
                id="labelsize"
                min={10}
                max={24}
                step={1}
                value={[settings.labelSize]}
                onValueChange={(v) => setSettings({ labelSize: v[0] })}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => drawSheet(images)} className="min-h-11">
              <Images className="mr-2 h-4 w-4" />
              Render sheet
            </Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11">
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
          </div>
          <canvas ref={canvasRef} className="hidden" />
          {preview && (
            <div className="rounded-lg border border-border bg-background p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Contact sheet preview" className="w-full rounded-md" />
            </div>
          )}
        </>
      )}
    </div>
  )
}
