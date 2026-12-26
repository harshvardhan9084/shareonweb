'use client'

// Vignette Effect — adds a soft dark or colored vignette to the edges
// of an image. All processing happens on-device via the Canvas API;
// no pixels leave this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageVignetteTool() {
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imageName, setImageName] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const [settings, setSettings] = useToolSettings('image-vignette', {
    intensity: 50,
    color: '#000000',
    useColor: false,
  })

  const pickFile = useFilePick()

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    setImageSrc(url)
    setImageName(file.name)
    setPreviewUrl(url)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  const renderVignette = useCallback(() => {
    const canvas = canvasRef.current
    const img = imageRef.current
    if (!canvas || !img) return

    const maxW = 1200
    const scale = Math.min(1, maxW / img.naturalWidth)
    const w = Math.round(img.naturalWidth * scale)
    const h = Math.round(img.naturalHeight * scale)

    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(img, 0, 0, w, h)

    const intensity = settings.intensity / 100
    const color = settings.useColor ? settings.color : '#000000'
    const [r, g, b] = [
      parseInt(color.slice(1, 3), 16),
      parseInt(color.slice(3, 5), 16),
      parseInt(color.slice(5, 7), 16),
    ]

    const gradient = ctx.createRadialGradient(
      w / 2, h / 2, Math.min(w, h) * 0.35,
      w / 2, h / 2, Math.max(w, h) * 0.72
    )
    gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
    gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${intensity})`)

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
  }, [settings.intensity, settings.color, settings.useColor])

  useEffect(() => {
    if (imageSrc && previewUrl) {
      const img = new Image()
      img.onload = () => {
        imageRef.current = img
        renderVignette()
      }
      img.src = imageSrc
    }
  }, [imageSrc, previewUrl, renderVignette])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = imageName ? imageName.replace(/\.[^.]+$/, '') : 'image'
      downloadBlob(blob, safeFilename(`${base}-vignette.png`))
    }, 'image/png')
  }, [imageName])

  const clearAll = useCallback(() => {
    if (imageSrc) URL.revokeObjectURL(imageSrc)
    setImageSrc(null)
    setImageName('')
    setPreviewUrl(null)
    imageRef.current = null
  }, [imageSrc])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      {!imageSrc ? (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border p-6 text-center"
        >
          <ImagePlus className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Drop an image here or pick one below.</p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => pickFile(handleFile)}
          >
            Choose Image
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-lg border border-border">
            <canvas ref={canvasRef} className="block h-auto w-full" />
            <Button
              variant="outline"
              size="icon"
              className="absolute right-2 top-2 min-h-11 min-w-11"
              onClick={clearAll}
              aria-label="Remove image"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-4 rounded-lg border border-border p-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="vignette-intensity">Intensity</Label>
                <span className="text-sm text-muted-foreground">{settings.intensity}%</span>
              </div>
              <Slider
                id="vignette-intensity"
                min={0}
                max={100}
                value={[settings.intensity]}
                onValueChange={(v) => setSettings({ intensity: v[0] })}
                className="min-h-11"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="vignette-color-switch" className="cursor-pointer">Custom color</Label>
              <Switch
                id="vignette-color-switch"
                checked={settings.useColor}
                onCheckedChange={(v) => setSettings({ useColor: v })}
              />
            </div>

            {settings.useColor && (
              <div className="space-y-2">
                <Label htmlFor="vignette-color">Vignette color</Label>
                <div className="flex items-center gap-3">
                  <Input
                    id="vignette-color"
                    type="color"
                    value={settings.color}
                    onChange={(e) => setSettings({ color: e.target.value })}
                    className="h-11 w-20 p-1"
                  />
                  <span className="text-sm text-muted-foreground">{settings.color}</span>
                </div>
              </div>
            )}
          </div>

          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
