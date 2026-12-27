'use client'

// Rounded Corners — applies a rounded-rectangle mask to an image with an
// adjustable radius, previews it on a checkerboard, and lets the user
// download a transparent PNG or copy it to the clipboard.
// All processing uses the Canvas API in this tab; nothing leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { radius: 20 }

export function ImageRoundedCornersTool() {
  const [settings, set] = useToolSettings('image-rounded-corners', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const renderRounded = useCallback((img: HTMLImageElement) => {
    const size = Math.min(img.naturalWidth, img.naturalHeight)
    const radius = Math.round((settings.radius / 100) * size)
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.beginPath()
    ctx.roundRect(0, 0, canvas.width, canvas.height, radius)
    ctx.clip()
    ctx.drawImage(img, 0, 0)
    canvasRef.current = canvas
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return canvas.toDataURL('image/png')
    })
  }, [settings.radius])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file || !file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      renderRounded(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => toast.error('Could not read that image.')
    img.src = url
  }, [renderRounded])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) {
      toast.error('Load an image first.')
      return
    }
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'rounded-corners.png')
    }, 'image/png')
  }, [])

  const handleCopy = useCallback(async () => {
    if (!canvasRef.current) {
      toast.error('Load an image first.')
      return
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvasRef.current!.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('no blob')
      const item = new ClipboardItem({ 'image/png': blob })
      await navigator.clipboard.write([item])
      toast.success('Image copied to clipboard.')
    } catch {
      toast.error('Could not copy the image.')
    }
  }, [])

  useEffect(() => {
    if (source) renderRounded(source)
  }, [source, renderRounded])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This tool runs entirely in this tab — no image ever leaves your device." />
      {!source && (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="PNG, JPG, WebP — anything with pixels"
          accept="image/*"
          multiple={false}
        />
      )}
      {source && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" className="min-h-11" onClick={() => { setSource(null); setPreviewUrl(null) }}>
            Choose another
          </Button>
        </div>
      )}
      {previewUrl && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="radius-slider">Corner radius: {settings.radius}%</Label>
            <Slider
              id="radius-slider"
              min={0}
              max={50}
              step={1}
              value={[settings.radius]}
              onValueChange={([v]) => set({ radius: v })}
              className="min-h-11"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2 rounded-md border border-border overflow-hidden" style={{ background: 'repeating-conic-gradient(#e5e7eb 0% 25%, #fff 0% 50%) 50% / 16px 16px' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Rounded corners preview" className="block w-full h-auto" />
            </div>
            <div className="flex flex-col gap-3">
              <Button onClick={handleDownload} className="min-h-11 w-full">
                Download PNG
              </Button>
              <Button variant="outline" onClick={handleCopy} className="min-h-11 w-full">
                Copy image
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
