'use client'

// Tilt-Shift Effect — applies a horizontal blur band to make a photo look
// like a miniature model. All pixel work happens in this tab via Canvas.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { bandCenter: 50, bandWidth: 30, blurStrength: 12 }

export function ImageTiltShiftTool() {
  const [settings, set] = useToolSettings('image-tilt-shift', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const render = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const maxW = 1280
    const scale = Math.min(1, maxW / img.naturalWidth)
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    const bandCenterY = (settings.bandCenter / 100) * canvas.height
    const bandHeight = (settings.bandWidth / 100) * canvas.height
    const blurPx = Math.max(1, Math.round(settings.blurStrength * scale))

    ctx.filter = `blur(${blurPx}px)`
    ctx.drawImage(canvas, 0, 0)
    ctx.filter = 'none'

    // Clear the blurred copy outside the band, then redraw the sharp
    // original outside the band with soft edges.
    const top = Math.max(0, bandCenterY - bandHeight / 2)
    const bottom = Math.min(canvas.height, bandCenterY + bandHeight / 2)
    ctx.clearRect(0, 0, canvas.width, top)
    ctx.clearRect(0, bottom, canvas.width, canvas.height - bottom)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    // Soften the band edges by drawing a gradient mask over the boundaries.
    const edge = Math.max(1, Math.round(bandHeight * 0.2))
    const gradTop = ctx.createLinearGradient(0, top - edge, 0, top + edge)
    gradTop.addColorStop(0, 'rgba(255,255,255,1)')
    gradTop.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = gradTop
    ctx.fillRect(0, top - edge, canvas.width, edge * 2)
    const gradBottom = ctx.createLinearGradient(0, bottom - edge, 0, bottom + edge)
    gradBottom.addColorStop(0, 'rgba(255,255,255,0)')
    gradBottom.addColorStop(1, 'rgba(255,255,255,1)')
    ctx.fillStyle = gradBottom
    ctx.fillRect(0, bottom - edge, canvas.width, edge * 2)
    ctx.globalCompositeOperation = 'source-over'

    canvas.toBlob((blob) => {
      if (blob) {
        setOutputBlob(blob)
        setPreviewUrl(canvas.toDataURL('image/png'))
      }
    }, 'image/png')
  }, [settings.bandCenter, settings.bandWidth, settings.blurStrength])

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSource(img)
      render(img)
    }
    img.onerror = () => toast.error('Could not read that image.')
    img.src = url
  }, [render])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your photo is processed entirely in this tab and never leaves your device." />
      {input}
      {!source && (
        <button
          type="button"
          onClick={pick}
          className="min-h-11 w-full rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground hover:border-primary hover:text-primary"
        >
          Drop a photo here or click to browse
        </button>
      )}
      {source && (
        <>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="band-center">Band position</Label>
              <Slider
                id="band-center"
                min={0}
                max={100}
                step={1}
                value={[settings.bandCenter]}
                onValueChange={(v) => set({ bandCenter: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="band-width">Band width</Label>
              <Slider
                id="band-width"
                min={5}
                max={80}
                step={1}
                value={[settings.bandWidth]}
                onValueChange={(v) => set({ bandWidth: v[0] })}
                className="min-h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="blur-strength">Blur strength</Label>
              <Slider
                id="blur-strength"
                min={1}
                max={40}
                step={1}
                value={[settings.blurStrength]}
                onValueChange={(v) => set({ blurStrength: v[0] })}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="overflow-hidden rounded-md border border-border">
            <canvas ref={canvasRef} className="hidden" />
            {previewUrl && <img src={previewUrl} alt="Tilt-shift preview" className="w-full" />}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={pick}>
              Choose another photo
            </Button>
            {outputBlob && (
              <DownloadAllButton
                files={[{ name: `tilt-shift-${Date.now()}.png`, blob: outputBlob }]}
                archiveName="tilt-shift.png"
              />
            )}
          </div>
        </>
      )}
    </div>
  )
}
