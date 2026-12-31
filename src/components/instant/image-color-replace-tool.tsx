'use client'

// Color Replacer — swaps one color for another in an image with tolerance control.
// All pixel processing happens locally via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  sourceColor: '#ff0000',
  replaceColor: '#00ff00',
  tolerance: 30,
}

export function ImageColorReplaceTool() {
  const [settings, set] = useToolSettings('image-color-replace', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not load that image. Try another file.')
    }
    img.src = url
  }, [])

  const process = useCallback(() => {
    if (!image || !canvasRef.current) return
    const canvas = canvasRef.current
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(image, 0, 0)

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data

    const src = {
      r: parseInt(settings.sourceColor.slice(1, 3), 16),
      g: parseInt(settings.sourceColor.slice(3, 5), 16),
      b: parseInt(settings.sourceColor.slice(5, 7), 16),
    }
    const rep = {
      r: parseInt(settings.replaceColor.slice(1, 3), 16),
      g: parseInt(settings.replaceColor.slice(3, 5), 16),
      b: parseInt(settings.replaceColor.slice(5, 7), 16),
    }
    const tol = settings.tolerance

    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - src.r
      const dg = data[i + 1] - src.g
      const db = data[i + 2] - src.b
      const dist = Math.sqrt(dr * dr + dg * dg + db * db)
      if (dist <= tol) {
        const t = dist / tol
        data[i] = Math.round(rep.r * (1 - t) + data[i] * t)
        data[i + 1] = Math.round(rep.g * (1 - t) + data[i + 1] * t)
        data[i + 2] = Math.round(rep.b * (1 - t) + data[i + 2] * t)
      }
    }

    ctx.putImageData(imageData, 0, 0)
  }, [image, settings])

  const download = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'color-replaced.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Image processing happens entirely in this tab. Nothing is uploaded." />
      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="PNG, JPG, or WebP — processed locally"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="source">Source color</Label>
              <Input
                id="source"
                type="color"
                value={settings.sourceColor}
                onChange={(e) => set({ sourceColor: e.target.value })}
                className="h-11 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="replace">Replacement color</Label>
              <Input
                id="replace"
                type="color"
                value={settings.replaceColor}
                onChange={(e) => set({ replaceColor: e.target.value })}
                className="h-11 w-full"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tolerance">Tolerance: {settings.tolerance}</Label>
              <Input
                id="tolerance"
                type="range"
                min={0}
                max={100}
                value={settings.tolerance}
                onChange={(e) => set({ tolerance: Number(e.target.value) })}
                className="h-11 w-full"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={process} className="min-h-11 flex-1">
              Apply
            </Button>
            <Button variant="outline" onClick={download} className="min-h-11 flex-1">
              Download PNG
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setImage(null)
              }}
              className="min-h-11"
            >
              New image
            </Button>
          </div>
          <canvas ref={canvasRef} className="max-w-full rounded-md border border-border" />
        </>
      )}
    </div>
  )
}
