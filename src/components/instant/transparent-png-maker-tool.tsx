'use client'

// Transparent PNG Maker — removes a solid background color from an image and
// makes it transparent, with a tolerance slider and live preview.
// Everything is processed locally with the Canvas API; no data leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tolerance: 32, feather: 1 }

export function TransparentPngMakerTool() {
  const [settings, set] = useToolSettings('transparent-png-maker', DEFAULTS)
  const [original, setOriginal] = useState<HTMLImageElement | null>(null)
  const [processed, setProcessed] = useState<string | null>(null)
  const [targetColor, setTargetColor] = useState('#ffffff')
  const [fileName, setFileName] = useState('image.png')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const { pick, input } = useFilePick('image/*', false, false, async (files) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setOriginal(img)
      setFileName(file.name)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not load that image.')
    }
    img.src = url
  })

  const processImage = useCallback(() => {
    if (!original) {
      toast.error('Drop an image first.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const w = original.naturalWidth
    const h = original.naturalHeight
    if (!w || !h) {
      toast.error('Image dimensions are invalid.')
      return
    }
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(original, 0, 0)
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const tr = parseInt(targetColor.slice(1, 3), 16)
    const tg = parseInt(targetColor.slice(3, 5), 16)
    const tb = parseInt(targetColor.slice(5, 7), 16)
    const tol = settings.tolerance
    const feather = settings.feather
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - tr
      const dg = data[i + 1] - tg
      const db = data[i + 2] - tb
      const dist = Math.sqrt(dr * dr + dg * dg + db * db)
      if (dist <= tol) {
        const alpha = feather === 0 ? 0 : Math.max(0, Math.min(255, (dist / tol) * feather * 255))
        data[i + 3] = alpha
      }
    }
    ctx.putImageData(imageData, 0, 0)
    setProcessed(canvas.toDataURL('image/png'))
  }, [original, targetColor, settings.tolerance, settings.feather])

  useEffect(() => {
    if (original) processImage()
  }, [original, processImage])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !original) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const x = Math.floor((e.clientX - rect.left) * scaleX)
    const y = Math.floor((e.clientY - rect.top) * scaleY)
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const pixel = ctx.getImageData(x, y, 1, 1).data
    const hex = '#' + [pixel[0], pixel[1], pixel[2]].map((v) => v.toString(16).padStart(2, '0')).join('')
    setTargetColor(hex)
  }, [original])

  const download = useCallback(() => {
    if (!processed) {
      toast.error('Process the image first.')
      return
    }
    const a = document.createElement('a')
    a.href = processed
    a.download = fileName.replace(/\.[^.]+$/, '') + '-transparent.png'
    a.click()
  }, [processed, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely in this tab using the Canvas API — nothing is uploaded." />
      {input}
      {!original ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-border p-8 text-center">
          <Button onClick={pick} className="min-h-11">Choose an image</Button>
          <p className="text-sm text-muted-foreground">PNG, JPG, or WebP — stays on your device.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Original</Label>
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="max-h-72 w-full rounded-lg border border-border bg-checker object-contain"
              />
              <p className="text-xs text-muted-foreground">Click the image to pick the color to remove.</p>
            </div>
            <div className="space-y-2">
              <Label>Preview</Label>
              {processed ? (
                <img src={processed} alt="Processed preview" className="max-h-72 w-full rounded-lg border border-border bg-checker object-contain" />
              ) : (
                <div className="flex h-72 items-center justify-center rounded-lg border border-border">
                  <p className="text-sm text-muted-foreground">Processing…</p>
                </div>
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="color-picker">Color to remove</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="color-picker"
                  type="color"
                  value={targetColor}
                  onChange={(e) => setTargetColor(e.target.value)}
                  className="h-11 w-16 p-1"
                />
                <code className="rounded-md border border-border bg-background px-2 py-1 text-sm">{targetColor}</code>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tolerance">Tolerance: {settings.tolerance}</Label>
              <Slider
                id="tolerance"
                min={0}
                max={128}
                step={1}
                value={[settings.tolerance]}
                onValueChange={(v) => set({ tolerance: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="feather">Feather: {settings.feather}</Label>
              <Slider
                id="feather"
                min={0}
                max={10}
                step={1}
                value={[settings.feather]}
                onValueChange={(v) => set({ feather: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={download} className="min-h-11 flex-1">Download PNG</Button>
              <Button variant="outline" onClick={pick} className="min-h-11">New image</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
