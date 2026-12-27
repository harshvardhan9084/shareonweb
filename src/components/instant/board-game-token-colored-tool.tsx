'use client'

// Token Colorizer — recolor plain game tokens or meeples by hue similarity.
// Everything runs on-device with the Canvas API; no uploads.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  tolerance: 30,
  targetColor: '#d4a373',
  newColor: '#e63946',
  brushSize: 20,
  mode: 'replace' as 'replace' | 'mask',
}

export function BoardGameTokenColoredTool() {
  const [settings, set] = useToolSettings('board-game-token-colored', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [original, setOriginal] = useState<ImageData | null>(null)
  const [mask, setMask] = useState<ImageData | null>(null)
  const [result, setResult] = useState<ImageData | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const resultCanvasRef = useRef<HTMLCanvasElement>(null)
  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0)
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
        setOriginal(data)
        setMask(new ImageData(new Uint8ClampedArray(data.width * data.height * 4), data.width, data.height))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })

  const applyColor = useCallback((source: ImageData, maskData: ImageData | null) => {
    const out = new ImageData(new Uint8ClampedArray(source.data), source.width, source.height)
    const t = settings.targetColor.match(/\d+/g)?.map(Number) ?? [0, 0, 0]
    const n = settings.newColor.match(/\d+/g)?.map(Number) ?? [0, 0, 0]
    const tol = settings.tolerance / 100 * 360
    for (let i = 0; i < source.data.length; i += 4) {
      const r = source.data[i], g = source.data[i + 1], b = source.data[i + 2]
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const delta = max - min
      let hue = 0
      if (delta !== 0) {
        if (max === r) hue = ((g - b) / delta) % 6
        else if (max === g) hue = (b - r) / delta + 2
        else hue = (r - g) / delta + 4
        hue *= 60
        if (hue < 0) hue += 360
      }
      const tHue = ((Math.atan2(Math.sqrt(3) * (t[1] - t[2]), 2 * t[0] - t[1] - t[2]) * 180 / Math.PI) + 360) % 360
      let diff = Math.abs(hue - tHue)
      if (diff > 180) diff = 360 - diff
      const inMask = maskData ? maskData.data[i + 3] > 128 : true
      if (diff <= tol && inMask) {
        out.data[i] = n[0]
        out.data[i + 1] = n[1]
        out.data[i + 2] = n[2]
      }
    }
    return out
  }, [settings.targetColor, settings.newColor, settings.tolerance])

  useEffect(() => {
    if (!original) return
    const out = applyColor(original, mask)
    setResult(out)
    const canvas = resultCanvasRef.current
    if (canvas && out) {
      canvas.width = out.width
      canvas.height = out.height
      canvas.getContext('2d')?.putImageData(out, 0, 0)
    }
  }, [original, mask, applyColor])

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!mask || !canvasRef.current) return
    setIsDrawing(true)
    drawOnMask(e, true)
  }

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    drawOnMask(e, settings.mode === 'mask')
  }

  const drawOnMask = (e: React.MouseEvent<HTMLCanvasElement>, add: boolean) => {
    const canvas = canvasRef.current
    if (!canvas || !mask) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.floor((e.clientX - rect.left) * canvas.width / rect.width)
    const y = Math.floor((e.clientY - rect.top) * canvas.height / rect.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const newMask = new ImageData(new Uint8ClampedArray(mask.data), mask.width, mask.height)
    const rad = settings.brushSize
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy > rad * rad) continue
        const px = x + dx, py = y + dy
        if (px < 0 || py < 0 || px >= mask.width || py >= mask.height) continue
        const idx = (py * mask.width + px) * 4
        newMask.data[idx + 3] = add ? 255 : 0
      }
    }
    setMask(newMask)
  }

  const download = () => {
    if (!result || !resultCanvasRef.current) return
    const canvas = resultCanvasRef.current
    canvas.toBlob((blob) => {
      if (blob) {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = safeFilename('token-colorized.png', 'token-colorized.png')
        a.click()
        URL.revokeObjectURL(a.href)
      }
    }, 'image/png')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {input}
      {!image && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Upload an image of game tokens or meeples.</p>
          <Button onClick={pick} className="mt-4 min-h-11">Choose Image</Button>
        </div>
      )}
      {image && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Original</Label>
            <canvas ref={canvasRef} className="max-w-full rounded-md border"
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={() => setIsDrawing(false)}
              onMouseLeave={() => setIsDrawing(false)} />
          </div>
          <div className="space-y-2">
            <Label>Result</Label>
            <canvas ref={resultCanvasRef} className="max-w-full rounded-md border" />
          </div>
        </div>
      )}
      {image && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="target-color">Target Color (eyedropper sample)</Label>
              <Input id="target-color" type="color" value={settings.targetColor}
                onChange={(e) => set({ targetColor: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-color">New Color</Label>
              <Input id="new-color" type="color" value={settings.newColor}
                onChange={(e) => set({ newColor: e.target.value })} className="min-h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tolerance">Tolerance: {settings.tolerance}%</Label>
            <Slider id="tolerance" min={0} max={100} step={1} value={[settings.tolerance]}
              onValueChange={(v) => set({ tolerance: v[0] })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mode">Interaction Mode</Label>
            <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'replace' | 'mask' })}>
              <SelectTrigger id="mode" className="min-h-11 w-full">
                <SelectValue placeholder="Select mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="replace">Replace Color</SelectItem>
                <SelectItem value="mask">Draw Mask</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="brush-size">Brush Size: {settings.brushSize}px</Label>
            <Slider id="brush-size" min={5} max={50} step={1} value={[settings.brushSize]}
              onValueChange={(v) => set({ brushSize: v[0] })} className="min-h-11" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={download} className="min-h-11">Download PNG</Button>
          </div>
        </div>
      )}
    </div>
  )
}
