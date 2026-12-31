'use client'

// Video Grain Mixer — adds adjustable film grain, noise, and vignette to a
// video frame image. Runs entirely on this device using the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  grainAmount: 35,
  grainSize: 2,
  monochrome: true,
  vignette: 25,
  seed: 42,
}

const MAX_DIM = 2000
const MIN_DIM = 100

export function VideoNoiseGrainMixerTool() {
  const [settings, set] = useToolSettings('video-noise-grain-mixer', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [originalName, setOriginalName] = useState('')
  const [originalFormat, setOriginalFormat] = useState('image/png')
  const [originalSize, setOriginalSize] = useState(0)
  const [downscaled, setDownscaled] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const renderPreview = useCallback(() => {
    if (!source || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const scale = Math.min(1, MAX_DIM / Math.max(source.naturalWidth, source.naturalHeight))
    const w = Math.round(source.naturalWidth * scale)
    const h = Math.round(source.naturalHeight * scale)
    canvas.width = w
    canvas.height = h
    ctx.drawImage(source, 0, 0, w, h)

    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const grainAmount = settings.grainAmount
    const grainSize = Math.max(1, Math.round(settings.grainSize))
    const mono = settings.monochrome
    const vignette = settings.vignette
    const seed = settings.seed

    // Simple deterministic pseudo-random generator
    let s = seed >>> 0
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }

    // Grain
    const grainStep = grainSize
    for (let y = 0; y < h; y += grainStep) {
      for (let x = 0; x < w; x += grainStep) {
        const offset = (rand() - 0.5) * 2 * grainAmount * 1.5
        for (let gy = 0; gy < grainStep; gy++) {
          for (let gx = 0; gx < grainStep; gx++) {
            const px = Math.min(w - 1, x + gx)
            const py = Math.min(h - 1, y + gy)
            const i = (py * w + px) * 4
            if (mono) {
              const v = data[i] + offset
              data[i] = data[i + 1] = data[i + 2] = Math.max(0, Math.min(255, v))
            } else {
              data[i] = Math.max(0, Math.min(255, data[i] + offset))
              data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + offset))
              data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + offset))
            }
          }
        }
      }
    }

    // Vignette
    if (vignette > 0) {
      const cx = w / 2
      const cy = h / 2
      const maxDist = Math.sqrt(cx * cx + cy * cy)
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = (x - cx) / cx
          const dy = (y - cy) / cy
          const dist = Math.sqrt(dx * dx + dy * dy)
          const factor = 1 - (dist * dist * vignette) / 200
          const i = (y * w + x) * 4
          data[i] *= factor
          data[i + 1] *= factor
          data[i + 2] *= factor
        }
      }
    }

    ctx.putImageData(imageData, 0, 0)
    setPreviewUrl(canvas.toDataURL(originalFormat, 0.92))
  }, [source, settings, originalFormat])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.')
      return
    }
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      if (img.naturalWidth < MIN_DIM || img.naturalHeight < MIN_DIM) {
        toast.warning('Image is smaller than 100px — quality may be low.')
      }
      const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight))
      setDownscaled(scale < 1)
      setSource(img)
      setOriginalName(file.name)
      const fmt = file.type || 'image/png'
      setOriginalFormat(fmt)
      setOriginalSize(file.size)
      URL.revokeObjectURL(url)
      requestAnimationFrame(() => {
        renderPreview()
      })
    }
    img.onerror = () => {
      toast.error('Could not read that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [renderPreview])

  // Re-render on settings change. The draw runs inside an animation-frame
  // callback so the canvas is painted after the DOM has committed.
  useEffect(() => {
    if (!source) return
    const raf = requestAnimationFrame(renderPreview)
    return () => cancelAnimationFrame(raf)
  }, [source, renderPreview])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current || !previewUrl) {
      toast.error('Process an image first.')
      return
    }
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create download.')
        return
      }
      const ext = originalFormat.includes('jpeg') ? 'jpg' : originalFormat.includes('webp') ? 'webp' : 'png'
      const base = safeFilename(originalName.replace(/\.[^.]+$/, ''), 'frame')
      const blob2 = new Blob([blob], { type: originalFormat })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob2)
      a.download = `${base}-grain.${ext}`
      a.click()
      URL.revokeObjectURL(a.href)
      toast.success('Processed image downloaded.')
    }, originalFormat, 0.92)
  }, [previewUrl, originalFormat, originalName])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!source ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop a video frame image"
          hint="PNG, JPEG, or WebP"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {originalName} · {formatBytes(originalSize)}
            </span>
            {downscaled && (
              <span className="rounded bg-yellow-500/10 px-2 py-1 text-xs text-yellow-600">
                Downscaled to 2000px max
              </span>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="grain-amount">Grain amount — {settings.grainAmount}</Label>
                <Slider
                  id="grain-amount"
                  min={0}
                  max={100}
                  step={1}
                  value={[settings.grainAmount]}
                  onValueChange={([v]) => set({ grainAmount: v })}
                  className="min-h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="grain-size">Grain size — {settings.grainSize}px</Label>
                <Slider
                  id="grain-size"
                  min={1}
                  max={8}
                  step={1}
                  value={[settings.grainSize]}
                  onValueChange={([v]) => set({ grainSize: v })}
                  className="min-h-11"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="mono">Monochrome grain</Label>
                <Switch
                  id="mono"
                  checked={settings.monochrome}
                  onCheckedChange={(v) => set({ monochrome: v })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vignette">Vignette — {settings.vignette}</Label>
                <Slider
                  id="vignette"
                  min={0}
                  max={100}
                  step={1}
                  value={[settings.vignette]}
                  onValueChange={([v]) => set({ vignette: v })}
                  className="min-h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="seed">Seed</Label>
                <Input
                  id="seed"
                  type="number"
                  value={settings.seed}
                  onChange={(e) => set({ seed: Number(e.target.value) || 0 })}
                  className="min-h-11"
                />
              </div>
            </div>

            <div className="space-y-3">
              <canvas ref={canvasRef} className="hidden" />
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Processed preview"
                  className="w-full rounded-lg border border-border object-contain"
                />
              ) : (
                <div className="flex min-h-[200px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                  Rendering preview…
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleDownload} className="min-h-11">
              Download processed image
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setSource(null)
                setPreviewUrl('')
                setOriginalName('')
              }}
            >
              Choose another image
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
