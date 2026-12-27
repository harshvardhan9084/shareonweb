'use client'

// Sepia Filter — applies adjustable sepia toning to an image entirely in the
// browser using the Canvas API. The image never leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { intensity: 100 }

export function SepiaFilterTool() {
  const [settings, set] = useToolSettings('sepia-filter', DEFAULTS)
  const [srcImage, setSrcImage] = useState<string | null>(null)
  const [resultBlob, setResultBlob] = useState<Blob | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const applySepia = useCallback((image: HTMLImageElement, intensity: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    ctx.drawImage(image, 0, 0)

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const data = imageData.data
    const t = intensity / 100

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]

      const sr = r * 0.393 + g * 0.769 + b * 0.189
      const sg = r * 0.349 + g * 0.686 + b * 0.168
      const sb = r * 0.272 + g * 0.534 + b * 0.131

      data[i] = r + (sr - r) * t
      data[i + 1] = g + (sg - g) * t
      data[i + 2] = b + (sb - b) * t
    }

    ctx.putImageData(imageData, 0, 0)
    canvas.toBlob((blob) => {
      if (blob) setResultBlob(blob)
    }, 'image/png')
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setSrcImage(reader.result as string)
        applySepia(img, settings.intensity)
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [applySepia, settings.intensity])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const handleIntensityChange = useCallback((value: number[]) => {
    const intensity = value[0] ?? 100
    set({ intensity })
    if (srcImage) {
      const img = new Image()
      img.onload = () => applySepia(img, intensity)
      img.src = srcImage
    }
  }, [applySepia, set, srcImage])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed in this tab and never leaves your device." />
      {input}
      <div className="space-y-4">
        {!srcImage ? (
          <div className="flex min-h-48 items-center justify-center rounded-lg border-2 border-dashed border-border p-6">
            <Button onClick={pick} className="min-h-11">Choose an image</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-lg border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={srcImage} alt="Original" className="w-full" />
              <canvas ref={canvasRef} className="hidden" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sepia-intensity">Sepia intensity: {settings.intensity}%</Label>
              <Slider
                id="sepia-intensity"
                min={0}
                max={100}
                step={1}
                value={[settings.intensity]}
                onValueChange={handleIntensityChange}
                className="min-h-11"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={pick} className="min-h-11">Change image</Button>
              {resultBlob && (
                <DownloadAllButton
                  files={[{ name: 'sepia-filter.png', blob: resultBlob }]}
                  archiveName="sepia-filter.png"
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
