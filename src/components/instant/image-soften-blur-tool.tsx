'use client'

// Image Softener — applies a gentle gaussian blur to soften busy backgrounds.
// Everything runs on-device using the Canvas API; no image ever leaves the browser.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, safeFilename, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { radius: 4 }

export function ImageSoftenBlurTool() {
  const [settings, set] = useToolSettings('image-soften-blur', DEFAULTS)
  const [sourceUrl, setSourceUrl] = useState<string | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const applyBlur = useCallback(() => {
    const canvas = canvasRef.current
    const img = imageRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.filter = `blur(${settings.radius}px)`
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    ctx.filter = 'none'
    setPreviewUrl(canvas.toDataURL('image/png'))
  }, [settings.radius])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please pick an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const maxDim = 2000
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      imageRef.current = img
      setSourceUrl(url)
      setSourceName(file.name)
      applyBlur()
    }
    img.onerror = () => toast.error('Could not load that image.')
    img.src = url
  }, [applyBlur])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const handleDownload = useCallback(() => {
    if (!previewUrl) {
      toast.error('No softened image yet.')
      return
    }
    fetch(previewUrl)
      .then((res) => res.blob())
      .then((blob) => {
        downloadBlob(blob, safeFilename(sourceName.replace(/\.\w+$/, '') + '-softened.png', 'softened-image.png'))
      })
      .catch(() => toast.error('Download failed. Try again.'))
  }, [previewUrl, sourceName])

  const handleSliderChange = useCallback((value: number[]) => {
    set({ radius: value[0] })
    if (imageRef.current) applyBlur()
  }, [set, applyBlur])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed in this tab with the Canvas API and never leaves your device." />
      <canvas ref={canvasRef} className="hidden" />
      {input}
      {!sourceUrl ? (
        <button
          type="button"
          onClick={pick}
          className="flex min-h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background p-6 text-center transition-colors hover:border-primary hover:bg-accent"
        >
          <span className="text-sm text-muted-foreground">Click to choose an image</span>
          <span className="text-xs text-muted-foreground">PNG, JPG, or WebP</span>
        </button>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-background p-3">
            {previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Softened preview" className="max-h-96 w-full rounded-lg object-contain" />
            )}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="blur-radius">Blur radius</Label>
              <span className="text-sm text-muted-foreground">{settings.radius}px</span>
            </div>
            <Slider
              id="blur-radius"
              value={[settings.radius]}
              onValueChange={handleSliderChange}
              min={0}
              max={20}
              step={0.5}
              className="min-h-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
              Download PNG
            </Button>
            <Button variant="outline" onClick={() => { setSourceUrl(null); setPreviewUrl(null); imageRef.current = null }} className="min-h-11 flex-1 sm:flex-none">
              Choose another
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
