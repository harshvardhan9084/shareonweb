'use client'

// Sticker Maker — cut out an image with a white outline sticker border
// for chat apps. Fully on-device using Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  thickness: 16,
  roundness: 8,
  stroke: 'solid',
}

export function StickerMakerTool() {
  const [settings, set] = useToolSettings('sticker-maker', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const processImage = useCallback((file: File) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setFileSize(file.size)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image.')
    }
    img.src = url
  }, [])

  const handlePaste = useCallback((text: string) => {
    try {
      const url = text.trim()
      if (!url) {
        toast.error('Paste an image URL or drop an image.')
        return
      }
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        setImage(img)
        setFileName('pasted-image')
      }
      img.onerror = () => toast.error('Could not load that image URL.')
      img.src = url
    } catch {
      toast.error('Could not read that image.')
    }
  }, [])

  const drawSticker = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return

    const pad = settings.thickness * 2 + 8
    const maxSide = 1024
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
    const w = Math.round(image.width * scale)
    const h = Math.round(image.height * scale)

    canvas.width = w + pad * 2
    canvas.height = h + pad * 2
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Draw white rounded-rect outline
    const borderWidth = settings.thickness
    const radius = Math.max(0, settings.roundness)
    ctx.save()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = borderWidth
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    if (settings.stroke === 'dashed') {
      ctx.setLineDash([borderWidth * 1.5, borderWidth * 0.8])
    } else if (settings.stroke === 'double') {
      ctx.lineWidth = borderWidth / 2
    }

    const x = pad - borderWidth / 2
    const y = pad - borderWidth / 2
    const rw = w + borderWidth
    const rh = h + borderWidth
    const rr = Math.min(radius, rw / 2, rh / 2)

    ctx.beginPath()
    ctx.moveTo(x + rr, y)
    ctx.lineTo(x + rw - rr, y)
    ctx.quadraticCurveTo(x + rw, y, x + rw, y + rr)
    ctx.lineTo(x + rw, y + rh - rr)
    ctx.quadraticCurveTo(x + rw, y + rh, x + rw - rr, y + rh)
    ctx.lineTo(x + rr, y + rh)
    ctx.quadraticCurveTo(x, y + rh, x, y + rh - rr)
    ctx.lineTo(x, y + rr)
    ctx.quadraticCurveTo(x, y, x + rr, y)
    ctx.closePath()
    ctx.stroke()

    if (settings.stroke === 'double') {
      ctx.lineWidth = borderWidth / 6
      ctx.stroke()
    }
    ctx.restore()

    // Draw the image inside
    ctx.drawImage(image, pad, pad, w, h)
  }, [image, settings])

  useEffect(() => {
    if (image) drawSticker()
  }, [image, drawSticker])

  const download = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the sticker.')
        return
      }
      const base = fileName.replace(/\.[^.]+$/, '') || 'sticker'
      downloadBlob(blob, `${base}-sticker.png`)
    }, 'image/png')
  }, [fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!image && (
        <>
          <DropZone
            onFiles={(files) => {
              const f = files[0]
              if (f) processImage(f)
            }}
            title="Drop an image here"
            hint="or pick a file — PNG, JPG, WebP"
            accept="image/*"
            multiple={false}
          />
          <div className="text-center text-sm text-muted-foreground">
            or{' '}
            <button
              type="button"
              className="text-primary underline underline-offset-4 min-h-11"
              onClick={() => {
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = 'image/*'
                input.onchange = () => {
                  const f = input.files?.[0]
                  if (f) processImage(f)
                }
                input.click()
              }}
            >
              browse files
            </button>
          </div>
        </>
      )}

      {image && (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background p-4">
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">{formatBytes(fileSize)}</p>
            </div>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setImage(null)
                setFileName('')
                setFileSize(0)
              }}
            >
              Replace
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="thickness">Border thickness: {settings.thickness}px</Label>
                <Slider
                  id="thickness"
                  min={4}
                  max={48}
                  step={1}
                  value={[settings.thickness]}
                  onValueChange={(v) => set({ thickness: v[0] })}
                  className="min-h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="roundness">Corner roundness: {settings.roundness}px</Label>
                <Slider
                  id="roundness"
                  min={0}
                  max={60}
                  step={1}
                  value={[settings.roundness]}
                  onValueChange={(v) => set({ roundness: v[0] })}
                  className="min-h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="stroke">Stroke style</Label>
                <Select value={settings.stroke} onValueChange={(v) => set({ stroke: v })}>
                  <SelectTrigger id="stroke" className="min-h-11 w-full">
                    <SelectValue placeholder="Solid" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="solid">Solid</SelectItem>
                    <SelectItem value="dashed">Dashed</SelectItem>
                    <SelectItem value="double">Double</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={download} className="min-h-11 w-full">
                Download PNG
              </Button>
            </div>

            <div className="flex items-center justify-center rounded-lg border border-border bg-muted/40 p-4 min-h-64">
              <canvas ref={canvasRef} className="max-w-full h-auto rounded" />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
