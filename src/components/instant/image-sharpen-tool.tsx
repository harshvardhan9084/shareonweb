'use client'

// Image Sharpener — sharpens blurry photos with an unsharp-mask strength dial.
// All pixel work happens on-device via the Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Download } from 'lucide-react'

const DEFAULTS = { strength: 60 }

function unsharpMask(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number) {
  const src = ctx.getImageData(0, 0, width, height)
  const data = src.data
  const copy = new Uint8ClampedArray(data)
  const r = 1
  const blur = new Float32Array((2 * r + 1) * (2 * r + 1))
  let sum = 0
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const w = 1 / (dx * dx + dy * dy + 1)
      blur[(dy + r) * (2 * r + 1) + (dx + r)] = w
      sum += w
    }
  }
  for (let i = 0; i < blur.length; i++) blur[i] /= sum

  const out = new Uint8ClampedArray(data.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      let br = 0, bg = 0, bb = 0
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = Math.min(width - 1, Math.max(0, x + dx))
          const ny = Math.min(height - 1, Math.max(0, y + dy))
          const nIdx = (ny * width + nx) * 4
          const w = blur[(dy + r) * (2 * r + 1) + (dx + r)]
          br += copy[nIdx] * w
          bg += copy[nIdx + 1] * w
          bb += copy[nIdx + 2] * w
        }
      }
      out[idx] = data[idx] + (data[idx] - br) * amount
      out[idx + 1] = data[idx + 1] + (data[idx + 1] - bg) * amount
      out[idx + 2] = data[idx + 2] + (data[idx + 2] - bb) * amount
      out[idx + 3] = data[idx + 3]
    }
  }
  ctx.putImageData(new ImageData(out, width, height), 0, 0)
}

export function ImageSharpenTool() {
  const [settings, set] = useToolSettings('image-sharpen', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [hasImage, setHasImage] = useState(false)
  const [fileName, setFileName] = useState('')

  const process = useCallback((file: File) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      unsharpMask(ctx, canvas.width, canvas.height, settings.strength / 100)
      setHasImage(true)
      setFileName(file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image. Try a JPG, PNG, or WebP.')
    }
    img.src = url
  }, [settings.strength])

  const onFiles = useCallback((files: File[]) => {
    if (!files.length) return
    process(files[0])
  }, [process])

  const handleStrength = useCallback((value: number[]) => {
    set({ strength: value[0] })
  }, [set])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !hasImage) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not export the image.')
        return
      }
      const base = fileName.replace(/\.[^.]+$/, '') || 'sharpened'
      downloadBlob(blob, `${base}-sharpened.png`)
    }, 'image/png')
  }, [hasImage, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <canvas ref={canvasRef} className="hidden" />
      <DropZone
        onFiles={onFiles}
        title="Drop a blurry photo here"
        hint="JPG, PNG, or WebP — processed on your device"
        accept="image/*"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="strength">Strength</Label>
        <Slider
          id="strength"
          min={0}
          max={200}
          step={5}
          value={[settings.strength]}
          onValueChange={handleStrength}
          className="min-h-11"
        />
        <p className="text-sm text-muted-foreground">{settings.strength}%</p>
      </div>
      {hasImage && (
        <Button onClick={download} className="min-h-11 w-full sm:w-auto">
          <Download className="mr-2 h-4 w-4" />
          Download PNG
        </Button>
      )}
    </div>
  )
}
