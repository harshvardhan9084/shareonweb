'use client'

// Image Sharpener — applies an unsharp-mask filter to a dropped image using
// the Canvas API. All processing happens in this tab; no uploads.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageSharpenTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const srcRef = useRef<HTMLCanvasElement | null>(null)
  const [hasImage, setHasImage] = useState(false)
  const [fileName, setFileName] = useState('')
  const [settings, setSettings] = useToolSettings('image-sharpen', { strength: 40 })

  const pickFile = useFilePick(async (file: File) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const src = document.createElement('canvas')
      src.width = img.naturalWidth
      src.height = img.naturalHeight
      const ctx = src.getContext('2d')
      if (!ctx) { toast.error('Could not read image.'); return }
      ctx.drawImage(img, 0, 0)
      srcRef.current = src
      setFileName(file.name)
      setHasImage(true)
      applySharpen(src, settings.strength)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => { toast.error('That file is not a readable image.'); URL.revokeObjectURL(url) }
    img.src = url
  })

  const applySharpen = useCallback((src: HTMLCanvasElement, strength: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = src.width
    canvas.height = src.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(src, 0, 0)
    if (strength <= 0) return
    const w = src.width, h = src.height
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const copy = new Uint8ClampedArray(data)
    const amt = strength / 25
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4
        for (let c = 0; c < 3; c++) {
          const center = copy[i + c]
          const neighbors = copy[(i - w * 4) + c] + copy[(i + w * 4) + c] +
            copy[(i - 4) + c] + copy[(i + 4) + c]
          const avg = (center * 4 + neighbors) / 8
          const diff = center - avg
          data[i + c] = Math.max(0, Math.min(255, center + diff * amt))
        }
      }
    }
    ctx.putImageData(imageData, 0, 0)
  }, [])

  const onStrengthChange = useCallback((value: number[]) => {
    const strength = value[0] ?? 0
    setSettings({ strength })
    if (srcRef.current) applySharpen(srcRef.current, strength)
  }, [settings, applySharpen])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) { toast.error('Add an image first.'); return }
    canvas.toBlob((blob) => {
      if (!blob) { toast.error('Could not export image.'); return }
      const base = fileName.replace(/\.[^.]+$/, '') || 'image'
      downloadBlob(blob, safeFilename(`${base}-sharpened.png`))
    }, 'image/png')
  }, [fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo is never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="strength">Sharpening strength: {settings.strength}</Label>
        <Slider
          id="strength"
          min={0}
          max={100}
          step={1}
          value={[settings.strength]}
          onValueChange={onStrengthChange}
          className="min-h-11"
        />
      </div>
      {!hasImage ? (
        <Button onClick={pickFile} className="min-h-11 w-full sm:w-auto">
          <ImagePlus className="mr-2 h-4 w-4" /> Pick an image
        </Button>
      ) : (
        <div className="space-y-2">
          <canvas ref={canvasRef} className="max-w-full rounded-md border bg-background" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={pickFile}>Replace</Button>
            <Button className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" /> Download PNG
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
