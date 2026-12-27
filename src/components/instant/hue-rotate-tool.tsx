'use client'

// Hue Rotator — shifts the hue of an image by a user-controlled number of degrees.
// All pixel work happens in this tab via the Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { degrees: 90 }

export function HueRotateTool() {
  const [settings, set] = useToolSettings('hue-rotate', DEFAULTS)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const [resultSize, setResultSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const applyHueRotation = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const shift = (settings.degrees / 360) * 255
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const delta = max - min
      let h = 0
      if (delta !== 0) {
        if (max === r) h = ((g - b) / delta) % 6
        else if (max === g) h = (b - r) / delta + 2
        else h = (r - g) / delta + 4
        h *= 60
        if (h < 0) h += 360
      }
      h = (h + settings.degrees) % 360
      if (h < 0) h += 360
      const s = delta === 0 ? 0 : delta / max
      const l = (max + min) / 2
      const c = (1 - Math.abs(2 * l - 1)) * s
      const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
      const m = l - c / 2
      let nr = 0, ng = 0, nb = 0
      if (h < 60) { nr = c; ng = x }
      else if (h < 120) { nr = x; ng = c }
      else if (h < 180) { ng = c; nb = x }
      else if (h < 240) { ng = x; nb = c }
      else if (h < 300) { nr = x; nb = c }
      else { nr = c; nb = x }
      data[i] = Math.round((nr + m) * 255)
      data[i + 1] = Math.round((ng + m) * 255)
      data[i + 2] = Math.round((nb + m) * 255)
    }
    ctx.putImageData(imageData, 0, 0)
    canvas.toBlob((blob) => {
      if (blob) {
        setResultBlob(blob)
        setResultSize(blob.size)
        if (canvasRef.current) {
          canvasRef.current.width = canvas.width
          canvasRef.current.height = canvas.height
          const ctx2 = canvasRef.current.getContext('2d')
          ctx2?.drawImage(canvas, 0, 0)
        }
      }
    }, 'image/png')
  }, [settings.degrees])

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    if (!f.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    setFile(f)
    const url = URL.createObjectURL(f)
    setPreviewUrl(url)
    const img = new Image()
    img.onload = () => {
      applyHueRotation(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [applyHueRotation])

  const handleDownload = useCallback(() => {
    if (!resultBlob) return
    const base = file?.name.replace(/\.[^.]+$/, '') || 'image'
    downloadBlob(resultBlob, `${base}-hue-${settings.degrees}deg.png`)
  }, [resultBlob, file, settings.degrees])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves this device." />
      {!file ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image to shift its hues"
          hint="JPG, PNG, WebP — up to 20MB"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1 space-y-2">
              <Label htmlFor="hue-slider">Hue shift: {settings.degrees}°</Label>
              <Slider
                id="hue-slider"
                min={-180}
                max={180}
                step={1}
                value={[settings.degrees]}
                onValueChange={(v) => set({ degrees: v[0] })}
                className="min-h-11"
              />
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => set({ degrees: 0 })}>
              Reset
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Original</Label>
              {previewUrl && (
                <img src={previewUrl} alt="Original upload" className="w-full rounded-md border object-contain" />
              )}
            </div>
            <div className="space-y-2">
              <Label>Rotated</Label>
              <canvas ref={canvasRef} className="w-full rounded-md border" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleDownload} disabled={!resultBlob} className="min-h-11">
              Download PNG
            </Button>
            {resultSize > 0 && (
              <span className="text-sm text-muted-foreground">{formatBytes(resultSize)}</span>
            )}
            <Button variant="outline" className="min-h-11" onClick={() => { setFile(null); setPreviewUrl(null); setResultBlob(null); setResultSize(0) }}>
              Choose another image
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
