'use client'

// Saturation Tuner — adjusts the color saturation of an image with a live
// preview and one-click download. All pixel manipulation happens on-device
// via the Canvas API; nothing is uploaded anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { amount: 0 }

export function SaturationTuneTool() {
  const [settings, set] = useToolSettings('saturation-tune', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [sourceSize, setSourceSize] = useState(0)
  const [previewUrl, setPreviewUrl] = useState('')
  const [originalUrl, setOriginalUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const process = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = img.naturalWidth
    const h = img.naturalHeight
    if (!w || !h) return
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const s = settings.amount / 100
    const factor = 1 + s
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const gray = 0.299 * r + 0.587 * g + 0.114 * b
      data[i] = gray + (r - gray) * factor
      data[i + 1] = gray + (g - gray) * factor
      data[i + 2] = gray + (b - gray) * factor
    }
    ctx.putImageData(imageData, 0, 0)
    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [settings.amount])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSource(img)
      setSourceName(file.name)
      setSourceSize(file.size)
      setOriginalUrl(url)
      setBusy(true)
      requestAnimationFrame(() => process(img))
      setBusy(false)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image.')
    }
    img.src = url
  }, [process])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the download.')
        return
      }
      const base = sourceName.replace(/\.[^.]+$/, '') || 'image'
      downloadBlob(blob, `${base}-saturation.png`)
    }, 'image/png')
  }, [sourceName])

  const handleClear = useCallback(() => {
    setSource(null)
    setSourceName('')
    setSourceSize(0)
    setPreviewUrl('')
    setOriginalUrl('')
    set({ amount: 0 })
    const canvas = canvasRef.current
    if (canvas) canvas.width = 0
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed pixel-by-pixel in this tab. Nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an image here or click to browse"
        hint="PNG, JPG, or WebP — processed locally"
        accept="image/*"
        multiple={false}
      />
      <canvas ref={canvasRef} className="hidden" />
      {source && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border p-3 text-sm">
            <p className="font-medium break-all">{sourceName}</p>
            <p className="text-muted-foreground">{formatBytes(sourceSize)} · {source.naturalWidth}×{source.naturalHeight}px</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="saturation-slider">Saturation: {settings.amount > 0 ? '+' : ''}{settings.amount}</Label>
            <Slider
              id="saturation-slider"
              min={-100}
              max={100}
              step={1}
              value={[settings.amount]}
              onValueChange={(v) => set({ amount: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Original</p>
              {originalUrl && (
                <img src={originalUrl} alt="Original image" className="w-full rounded-md border border-border object-contain" />
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Adjusted</p>
              {previewUrl && (
                <img src={previewUrl} alt="Adjusted image" className="w-full rounded-md border border-border object-contain" />
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleDownload} disabled={busy} className="min-h-11 flex-1">
              Download PNG
            </Button>
            <TwoStepClear
              question="Clear the current image and reset saturation?"
              onErase={handleClear}
            />
          </div>
        </div>
      )}
    </div>
  )
}