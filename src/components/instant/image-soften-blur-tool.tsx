'use client'

// Image Softener — Applies a gentle gaussian blur to soften busy backgrounds.
// Runs 100% on-device using the Canvas API; no image ever leaves this tab.

import { useCallback, useRef, useState } from 'react'
import { Download, Copy, Check, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageSoftenBlurTool() {
  const [source, setSource] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const originalImageRef = useRef<HTMLImageElement | null>(null)

  const settings = useToolSettings('sow-image-soften-blur-settings-v1', {
    radius: 6,
    format: 'png',
  })

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error('Image is too large. Please choose one under 25MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const img = new Image()
      img.onload = () => {
        originalImageRef.current = img
        setSource(dataUrl)
        applyBlur(img, settings.radius)
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = dataUrl
    }
    reader.onerror = () => toast.error('Could not read that file.')
    reader.readAsDataURL(file)
  }, [settings.radius, applyBlur])

  const applyBlur = useCallback((img: HTMLImageElement, radius: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.filter = `blur(${radius}px)`
    ctx.drawImage(img, 0, 0)
    setPreview(canvas.toDataURL('image/png'))
  }, [])

  const handleSlider = useCallback((value: number[]) => {
    const r = value[0] ?? settings.radius
    settings.radius = r
    if (originalImageRef.current) applyBlur(originalImageRef.current, r)
  }, [applyBlur, settings])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const mime = settings.format === 'jpg' ? 'image/jpeg' : 'image/png'
    const ext = settings.format === 'jpg' ? 'jpg' : 'png'
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image file.')
        return
      }
      downloadBlob(blob, safeFilename(`softened-image.${ext}`))
      toast.success('Image downloaded.')
    }, mime, 0.92)
  }, [settings.format])

  const handleCopy = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(async (blob) => {
      if (!blob) {
        toast.error('Could not copy the image.')
        return
      }
      try {
        await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })])
        setCopied(true)
        toast.success('Image copied to clipboard.')
        setTimeout(() => setCopied(false), 2000)
      } catch {
        toast.error('Clipboard not available — try downloading instead.')
      }
    }, 'image/png')
  }, [])

  const handleClear = useCallback(() => {
    setSource(null)
    setPreview(null)
    originalImageRef.current = null
    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = 0
      canvas.height = 0
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Canvas API. Nothing is uploaded." />

      {!source ? (
        <DropZone
          onFile={handleFile}
          accept="image/*"
          label="Drop an image here or click to browse"
          className="min-h-44"
        />
      ) : (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-lg border border-border">
            <img
              src={preview ?? source}
              alt="Softened image preview"
              className="w-full h-auto"
            />
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="blur-radius">Blur strength: {settings.radius}px</Label>
            <Slider
              id="blur-radius"
              min={1}
              max={20}
              step={1}
              value={[settings.radius]}
              onValueChange={handleSlider}
              className="w-full"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleDownload} className="min-h-11 flex-1">
              <Download className="mr-2 h-4 w-4" />
              Download PNG
            </Button>
            <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1">
              {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy image'}
            </Button>
            <Button variant="ghost" onClick={handleClear} className="min-h-11 sm:flex-none">
              <Trash2 className="mr-2 h-4 w-4" />
              New image
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
