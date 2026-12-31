'use client'

// Noise Texture Maker — generates seamless noise/grain texture PNGs
// entirely in the browser using the Canvas API. No servers involved.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  size: '512',
  intensity: 35,
  color: false,
}

const SIZES = [
  { value: '128', label: '128 × 128' },
  { value: '256', label: '256 × 256' },
  { value: '512', label: '512 × 512' },
  { value: '1024', label: '1024 × 1024' },
]

export function NoiseTextureMakerTool() {
  const [settings, set] = useToolSettings('noise-texture-maker', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [seed, setSeed] = useState(0)

  const generate = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const size = parseInt(settings.size, 10)
    if (Number.isNaN(size) || size < 1) {
      toast.error('Please choose a valid size.')
      return
    }

    canvas.width = size
    canvas.height = size

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      toast.error('Canvas not supported in this browser.')
      return
    }

    const imageData = ctx.createImageData(size, size)
    const data = imageData.data
    const intensity = Math.min(Math.max(settings.intensity, 0), 100) / 100

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 256)
      const diff = (v - 128) * intensity
      const base = 128 + diff

      if (settings.color) {
        data[i] = base + (Math.random() - 0.5) * 60
        data[i + 1] = base + (Math.random() - 0.5) * 60
        data[i + 2] = base + (Math.random() - 0.5) * 60
      } else {
        data[i] = base
        data[i + 1] = base
        data[i + 2] = base
      }
      data[i + 3] = 255
    }

    ctx.putImageData(imageData, 0, 0)
  }, [settings.size, settings.intensity, settings.color])

  useEffect(() => {
    generate()
  }, [generate, seed])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      downloadBlob(blob, `noise-texture-${settings.size}.png`)
    }, 'image/png')
  }, [settings.size])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Canvas API. No settings or images leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="size-select">Size</Label>
          <Select value={settings.size} onValueChange={(v) => set({ size: v })}>
            <SelectTrigger id="size-select" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SIZES.map((s) => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="intensity-slider">Intensity: {settings.intensity}%</Label>
          <Slider
            id="intensity-slider"
            min={5}
            max={100}
            step={5}
            value={[settings.intensity]}
            onValueChange={([v]) => set({ intensity: v })}
            className="py-3"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="color-switch" className="text-sm font-medium">Color noise</Label>
          <p className="text-xs text-muted-foreground">Add subtle color variation</p>
        </div>
        <Switch
          id="color-switch"
          checked={settings.color}
          onCheckedChange={(v) => set({ color: v })}
        />
      </div>

      <div className="flex items-center justify-center rounded-lg border bg-muted/30 p-4">
        <canvas
          ref={canvasRef}
          className="max-w-full rounded-md shadow-sm"
          style={{ maxHeight: '320px' }}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => setSeed((s) => s + 1)} className="min-h-11 flex-1">
          Regenerate
        </Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
          Download PNG
        </Button>
      </div>
    </div>
  )
}
