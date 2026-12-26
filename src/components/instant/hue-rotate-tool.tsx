'use client'

// Hue Rotator — rotates the hue of every pixel in an image by a given number
// of degrees. Uses the Canvas API to read pixels, shift their hue, and draw
// the result. Everything happens on this device; no image ever leaves the tab.

import { useCallback, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function HueRotateTool() {
  const [src, setSrc] = useState<string | null>(null)
  const [output, setOutput] = useState<string | null>(null)
  const fileRef = useRef<File | null>(null)
  const { settings, update } = useToolSettings('hue-rotate-settings-v1', { angle: 180 })

  const processImage = useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imageData.data
      const rad = (settings.angle * Math.PI) / 180
      const cos = Math.cos(rad)
      const sin = Math.sin(rad)
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const y = 0.299 * r + 0.587 * g + 0.114 * b
        const cb = -0.168736 * r - 0.331264 * g + 0.5 * b
        const cr = 0.5 * r - 0.418688 * g - 0.081312 * b
        const cb2 = cb * cos + cr * sin
        const cr2 = -cb * sin + cr * cos
        const r2 = y + 1.402 * cr2
        const g2 = y - 0.344136 * cb2 - 0.714136 * cr2
        const b2 = y + 1.772 * cb2
        data[i] = Math.max(0, Math.min(255, Math.round(r2)))
        data[i + 1] = Math.max(0, Math.min(255, Math.round(g2)))
        data[i + 2] = Math.max(0, Math.min(255, Math.round(b2)))
      }
      ctx.putImageData(imageData, 0, 0)
      setOutput(canvas.toDataURL('image/png'))
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not load that image. Try another file.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [settings.angle])

  const onFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    fileRef.current = file
    setSrc(URL.createObjectURL(file))
    processImage(file)
  }, [processImage])

  const onAngleChange = useCallback((value: number[]) => {
    const angle = value[0] ?? 180
    update({ angle })
    if (fileRef.current) processImage(fileRef.current)
  }, [processImage, update])

  const download = useCallback(() => {
    if (!output) return
    const name = fileRef.current ? safeFilename(fileRef.current.name.replace(/\.[^.]+$/, '') + '-hue.png') : 'hue-rotated.png'
    downloadBlob(output, name)
  }, [output])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <DropZone onFile={onFile} accept="image/*" className="min-h-44" />
      {src && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Original</Label>
              <img src={src} alt="Original" className="w-full rounded-md border border-border object-contain" />
            </div>
            <div className="space-y-2">
              <Label>Rotated</Label>
              {output ? (
                <img src={output} alt="Hue rotated" className="w-full rounded-md border border-border object-contain" />
              ) : (
                <div className="flex min-h-40 items-center justify-center rounded-md border border-border">
                  <p className="text-sm text-muted-foreground">Processing…</p>
                </div>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="hue-slider">Hue shift: {settings.angle}°</Label>
            <Slider
              id="hue-slider"
              min={0}
              max={360}
              step={1}
              value={[settings.angle]}
              onValueChange={onAngleChange}
              className="min-h-11"
            />
          </div>
          <Button onClick={download} disabled={!output} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
