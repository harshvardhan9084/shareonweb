'use client'

// Colorize Grayscale — Tint a black-and-white photo with up to three color layers.
// Each layer blends by the source pixel's luminance, with adjustable strength.
// All processing uses the Canvas API in this tab; nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MAX_LAYERS = 3

interface ColorLayer { hue: number; sat: number; strength: number }

const defaultLayers = (): ColorLayer[] => [
  { hue: 30, sat: 70, strength: 0.5 },
  { hue: 200, sat: 60, strength: 0.3 },
  { hue: 0, sat: 0, strength: 0 },
]

export function ImageColorizeBwTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [layers, setLayers] = useState<ColorLayer[]>(defaultLayers)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const settings = useToolSettings('sow-image-colorize-bw-settings-v1', { layers: defaultLayers() })

  const applyLayers = useCallback((img: HTMLImageElement, layerSet: ColorLayer[]) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const px = data.data
    for (let i = 0; i < px.length; i += 4) {
      const lum = (px[i] + px[i + 1] + px[i + 2]) / 3
      let r = px[i], g = px[i + 1], b = px[i + 2]
      for (const layer of layerSet) {
        if (layer.strength <= 0) continue
        const rad = (layer.hue * Math.PI) / 180
        const cr = Math.cos(rad)
        const sr = Math.sin(rad)
        const tintR = (lum * (1 - layer.sat / 100) + layer.sat / 100 * lum * (0.5 + 0.5 * cr))
        const tintG = (lum * (1 - layer.sat / 100) + layer.sat / 100 * lum * (0.5 + 0.5 * Math.sin(rad + (2 * Math.PI) / 3)))
        const tintB = (lum * (1 - layer.sat / 100) + layer.sat / 100 * lum * (0.5 + 0.5 * Math.sin(rad + (4 * Math.PI) / 3)))
        r = r + (tintR - r) * layer.strength
        g = g + (tintG - g) * layer.strength
        b = b + (tintB - b) * layer.strength
      }
      px[i] = r
      px[i + 1] = g
      px[i + 2] = b
    }
    ctx.putImageData(data, 0, 0)
  }, [])

  const handleDrop = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please drop an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        applyLayers(img, layers)
      }
      img.onerror = () => toast.error('Could not read that image file.')
      img.src = reader.result as string
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [applyLayers, layers])

  const updateLayer = useCallback((index: number, patch: Partial<ColorLayer>) => {
    setLayers(prev => {
      const next = prev.map((l, i) => (i === index ? { ...l, ...patch } : l))
      if (image) applyLayers(image, next)
      return next
    })
  }, [applyLayers, image])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(blob => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      downloadBlob(blob, safeFilename('colorized-photo.png'))
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your photo never leaves your device." />
      <DropZone onDrop={handleDrop} accept="image/*" />
      {image && (
        <div className="space-y-4">
          <canvas ref={canvasRef} className="max-w-full rounded-md border border-border" />
          <div className="space-y-3">
            {layers.map((layer, i) => (
              <div key={i} className="space-y-2 rounded-md border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`layer-${i}-color`} className="text-sm font-medium">Layer {i + 1}</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id={`layer-${i}-color`}
                      type="color"
                      value={`hsl(${layer.hue}, ${layer.sat}%, 50%)`}
                      onChange={e => {
                        const hex = e.target.value
                        const r = parseInt(hex.slice(1, 3), 16) / 255
                        const g = parseInt(hex.slice(3, 5), 16) / 255
                        const b = parseInt(hex.slice(5, 7), 16) / 255
                        const max = Math.max(r, g, b)
                        const min = Math.min(r, g, b)
                        const l = (max + min) / 2
                        const d = max - min
                        let h = 0
                        let s = 0
                        if (d !== 0) {
                          s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
                          if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60
                          else if (max === g) h = ((b - r) / d + 2) * 60
                          else h = ((r - g) / d + 4) * 60
                        }
                        updateLayer(i, { hue: Math.round(h), sat: Math.round(s * 100) })
                      }}
                      className="h-11 w-11 cursor-pointer rounded border border-border bg-background"
                      aria-label={`Layer ${i + 1} color`}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      onClick={() => updateLayer(i, { strength: 0 })}
                      aria-label={`Clear layer ${i + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Strength</span>
                    <span>{Math.round(layer.strength * 100)}%</span>
                  </div>
                  <Slider
                    value={[layer.strength]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={([v]) => updateLayer(i, { strength: v })}
                    aria-label={`Layer ${i + 1} strength`}
                  />
                </div>
              </div>
            ))}
          </div>
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
