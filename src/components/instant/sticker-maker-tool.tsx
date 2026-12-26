'use client'

// Sticker Maker — trims the background off an image and adds a white sticker
// border, fully on-device with Canvas pixel math. No uploads, no servers.

import { useCallback, useState } from 'react'
import { Download, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function StickerMakerTool() {
  const settings = useToolSettings('sow-sticker-maker-settings-v1', { threshold: 32, border: 12 })
  const [src, setSrc] = useState<string | null>(null)
  const [outUrl, setOutUrl] = useState<string | null>(null)
  const [threshold, setThreshold] = useState(settings.threshold)
  const [border, setBorder] = useState(settings.border)
  const { pick } = useFilePick()

  const loadImage = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSrc(url)
      setOutUrl(null)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('That file could not be read as an image.')
    }
    img.src = url
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) loadImage(file)
  }, [loadImage])

  const onPick = useCallback(async () => {
    const file = await pick({ accept: 'image/*' })
    if (file) loadImage(file)
  }, [pick, loadImage])

  const trim = useCallback(() => {
    if (!src) {
      toast.error('Add an image first.')
      return
    }
    const img = new Image()
    img.onload = () => {
      const maxDim = 2048
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const px = data.data
      const tol = threshold
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i]
        const g = px[i + 1]
        const b = px[i + 2]
        const alpha = Math.max(r, g, b)
        if (alpha < 255 - tol) {
          px[i + 3] = 0
        } else {
          px[i] = 255
          px[i + 1] = 255
          px[i + 2] = 255
        }
      }
      ctx.putImageData(data, 0, 0)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = border * 2
      ctx.strokeRect(-border, -border, canvas.width + border * 2, canvas.height + border * 2)
      const out = canvas.toDataURL('image/png')
      setOutUrl(out)
    }
    img.onerror = () => toast.error('Could not process that image.')
    img.src = src
  }, [src, threshold, border])

  const download = useCallback(() => {
    if (!outUrl) return
    const a = document.createElement('a')
    a.href = outUrl
    a.download = safeFilename('sticker.png')
    a.click()
  }, [outUrl])

  const clear = useCallback(() => {
    if (src) URL.revokeObjectURL(src)
    setSrc(null)
    setOutUrl(null)
  }, [src])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div
        onDrop={onDrop}
        onDragOver={(e) => e.preventDefault()}
        className="flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background p-4 text-center transition-colors hover:border-primary/40"
        role="button"
        tabIndex={0}
        onClick={onPick}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onPick() }}
      >
        {src ? (
          <img src={src} alt="Selected image preview" className="max-h-48 max-w-full rounded-md object-contain" />
        ) : (
          <>
            <ImagePlus className="h-8 w-8 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Drop an image here or click to choose</span>
          </>
        )}
      </div>
      {src && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="threshold">Background tolerance</Label>
              <span className="text-xs text-muted-foreground">{threshold}</span>
            </div>
            <Slider
              id="threshold"
              min={0}
              max={100}
              step={1}
              value={[threshold]}
              onValueChange={(v) => setThreshold(v[0])}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="border">Border thickness</Label>
              <span className="text-xs text-muted-foreground">{border}px</span>
            </div>
            <Slider
              id="border"
              min={0}
              max={40}
              step={1}
              value={[border]}
              onValueChange={(v) => setBorder(v[0])}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={trim} className="min-h-11">Make sticker</Button>
            <Button variant="outline" onClick={clear} className="min-h-11">
              <Trash2 className="h-4 w-4" /> Clear
            </Button>
          </div>
        </div>
      )}
      {outUrl && (
        <div className="space-y-3">
          <img src={outUrl} alt="Sticker result" className="max-h-64 max-w-full rounded-md border border-border object-contain bg-[repeating-conic-gradient(#f0f0f0_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px]" />
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="h-4 w-4" /> Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
