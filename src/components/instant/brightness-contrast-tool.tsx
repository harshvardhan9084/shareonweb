'use client'

// Brightness & Contrast — adjust brightness, contrast, and gamma with a live
// histogram preview. Everything stays on this device using the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { brightness: 0, contrast: 0, gamma: 1 }

function drawHistogram(ctx: CanvasRenderingContext2D, width: number, height: number): number[][] {
  const data = ctx.getImageData(0, 0, width, height).data
  const hist: number[][] = [0, 0, 0].map(() => new Array(256).fill(0))
  for (let i = 0; i < data.length; i += 4) {
    hist[0][data[i]]++
    hist[1][data[i + 1]]++
    hist[2][data[i + 2]]++
  }
  return hist
}

function renderHistogram(canvas: HTMLCanvasElement, hist: number[][]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)
  const colors = ['rgba(255,0,0,0.6)', 'rgba(0,255,0,0.6)', 'rgba(0,0,255,0.6)']
  for (let c = 0; c < 3; c++) {
    const max = Math.max(...hist[c])
    if (max === 0) continue
    ctx.fillStyle = colors[c]
    for (let x = 0; x < 256; x++) {
      const barH = (hist[c][x] / max) * h
      ctx.fillRect(x * (w / 256), h - barH, w / 256, barH)
    }
  }
}

export function BrightnessContrastTool() {
  const [settings, set] = useToolSettings('brightness-contrast', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [histogram, setHistogram] = useState<number[][] | null>(null)
  const previewRef = useRef<HTMLCanvasElement | null>(null)
  const histRef = useRef<HTMLCanvasElement | null>(null)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        const canvas = previewRef.current
        if (canvas) {
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(img, 0, 0)
            setHistogram(drawHistogram(ctx, img.width, img.height))
          }
        }
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })

  const applyAdjustments = useCallback(() => {
    const canvas = previewRef.current
    if (!canvas || !image) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width
    const h = canvas.height
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const b = settings.brightness
    const c = settings.contrast
    const g = settings.gamma
    const factor = (259 * (c + 255)) / (255 * (259 - c))
    for (let i = 0; i < data.length; i += 4) {
      for (let j = 0; j < 3; j++) {
        let v = data[i + j]
        v = factor * (v - 128) + 128 + b
        v = 255 * Math.pow(Math.max(0, v) / 255, 1 / g)
        data[i + j] = Math.max(0, Math.min(255, v))
      }
    }
    ctx.putImageData(imageData, 0, 0)
    setHistogram(drawHistogram(ctx, w, h))
  }, [image, settings])

  const download = useCallback(() => {
    const canvas = previewRef.current
    if (!canvas || !image) {
      toast.error('Load an image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'brightness-contrast.png')
    }, 'image/png')
  }, [image])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab with the Canvas API. Your image never leaves this device." />
      {input}
      <div className="flex flex-wrap gap-2">
        <Button onClick={pick} className="min-h-11">Load Image</Button>
        {image && (
          <Button onClick={applyAdjustments} className="min-h-11">Apply Adjustments</Button>
        )}
        {image && (
          <Button onClick={download} variant="outline" className="min-h-11">Download PNG</Button>
        )}
      </div>
      {!image && <p className="text-sm text-muted-foreground">Pick an image to start adjusting it.</p>}
      {image && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Preview</Label>
            <canvas ref={previewRef} className="max-w-full rounded-md border border-border" />
          </div>
          <div className="space-y-2">
            <Label>Histogram</Label>
            <canvas ref={histRef} width={256} height={128} className="w-full rounded-md border border-border" />
          </div>
        </div>
      )}
      {image && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-2">
            <Label>Brightness: {settings.brightness}</Label>
            <Slider
              value={[settings.brightness]}
              min={-100}
              max={100}
              step={1}
              onValueChange={(v) => {
                set({ brightness: v[0] })
                applyAdjustments()
              }}
            />
          </div>
          <div className="space-y-2">
            <Label>Contrast: {settings.contrast}</Label>
            <Slider
              value={[settings.contrast]}
              min={-100}
              max={100}
              step={1}
              onValueChange={(v) => {
                set({ contrast: v[0] })
                applyAdjustments()
              }}
            />
          </div>
          <div className="space-y-2">
            <Label>Gamma: {settings.gamma.toFixed(2)}</Label>
            <Slider
              value={[settings.gamma]}
              min={0.1}
              max={3}
              step={0.01}
              onValueChange={(v) => {
                set({ gamma: v[0] })
                applyAdjustments()
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
