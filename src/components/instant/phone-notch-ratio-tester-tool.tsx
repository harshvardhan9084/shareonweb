'use client'

// Notch Ratio Tester — preview a notch or punch-hole overlay on your own
// image and export a scaled PNG. All pixel work happens in this tab via the
// Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { width: 160, height: 44, radius: 18 }

export function PhoneNotchRatioTesterTool() {
  const [settings, set] = useToolSettings('phone-notch-ratio-tester', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageName, setImageName] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setImageName(file.name)
      setPreviewUrl(url)
    }
    img.src = url
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    ctx.drawImage(image, 0, 0)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)'
    const x = (canvas.width - settings.width) / 2
    const y = 0
    const r = settings.radius
    const w = settings.width
    const h = settings.height
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + r)
    ctx.lineTo(x + w, y + h - r)
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    ctx.lineTo(x + r, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - r)
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    ctx.closePath()
    ctx.fill()
  }, [image, settings])

  const exportPng = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    )
    if (!blob) {
      toast.error('Could not create the PNG.')
      return
    }
    const base = imageName.replace(/\.[^.]+$/, '') || 'notch-overlay'
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${base}-notch.png`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('PNG downloaded.')
  }, [imageName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely in this tab with the Canvas API — it never leaves your device." />
      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here or click to browse"
          hint="PNG or JPG — it stays on this device."
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="notch-width">Notch width (px): {settings.width}</Label>
            <Slider
              id="notch-width"
              min={40}
              max={600}
              step={2}
              value={[settings.width]}
              onValueChange={(v) => set({ width: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notch-height">Notch height (px): {settings.height}</Label>
            <Slider
              id="notch-height"
              min={10}
              max={200}
              step={1}
              value={[settings.height]}
              onValueChange={(v) => set({ height: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notch-radius">Corner radius (px): {settings.radius}</Label>
            <Slider
              id="notch-radius"
              min={0}
              max={100}
              step={1}
              value={[settings.radius]}
              onValueChange={(v) => set({ radius: v[0] })}
              className="min-h-11"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Live canvas</Label>
              <canvas
                ref={canvasRef}
                className="max-h-96 w-full rounded-md border border-border object-contain"
              />
            </div>
            <div className="space-y-2">
              <Label>Scaled preview</Label>
              <div className="flex items-center justify-center rounded-md border border-border bg-background p-4">
                <img
                  src={previewUrl}
                  alt="Preview with notch overlay"
                  className="max-h-96 max-w-full rounded-md object-contain"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPng} className="min-h-11">Download PNG</Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setImage(null)
                setPreviewUrl('')
                setImageName('')
              }}
            >
              Choose another image
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
