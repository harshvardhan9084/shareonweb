'use client'

// JPEG Quality Tuner — tune JPEG compression with a live size/quality readout.
// Uses the Canvas API to re-encode the image on-device, so nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { quality: 80 }

export function JpegQualityTuneTool() {
  const [settings, set] = useToolSettings('jpeg-quality-tune', DEFAULTS)
  const [original, setOriginal] = useState<{ url: string; size: number } | null>(null)
  const [compressed, setCompressed] = useState<{ blob: Blob; dataUrl: string; size: number } | null>(null)
  const originalRef = useRef<HTMLImageElement | null>(null)

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      originalRef.current = img
      setOriginal({ url, size: file.size })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0)
      canvas.toBlob((blob) => {
        if (!blob) return
        setCompressed({
          blob,
          dataUrl: canvas.toDataURL('image/jpeg', settings.quality / 100),
          size: blob.size,
        })
      }, 'image/jpeg', settings.quality / 100)
    }
    img.onerror = () => {
      toast.error('Could not load that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [settings.quality])

  const handleQualityChange = useCallback((value: number[]) => {
    const q = value[0]
    set({ quality: q })
    if (originalRef.current) {
      const canvas = document.createElement('canvas')
      canvas.width = originalRef.current.naturalWidth
      canvas.height = originalRef.current.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(originalRef.current, 0, 0)
      canvas.toBlob((blob) => {
        if (!blob) return
        setCompressed({
          blob,
          dataUrl: canvas.toDataURL('image/jpeg', q / 100),
          size: blob.size,
        })
      }, 'image/jpeg', q / 100)
    }
  }, [set])

  const handleDownload = useCallback(() => {
    if (compressed) {
      downloadBlob(compressed.blob, 'tuned.jpeg')
    }
  }, [compressed])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your image is processed entirely in this tab — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="jpeg-file">Choose image</Label>
        <input
          id="jpeg-file"
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
          }}
          className="min-h-11 w-full cursor-pointer rounded-md border border-border bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium"
        />
      </div>

      {original && (
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="quality-slider">Quality</Label>
              <span className="text-sm font-medium text-muted-foreground">{settings.quality}%</span>
            </div>
            <Slider
              id="quality-slider"
              min={1}
              max={100}
              step={1}
              value={[settings.quality]}
              onValueChange={handleQualityChange}
              className="min-h-11"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-lg border border-border p-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">Original</p>
              <p className="text-sm text-muted-foreground">{formatBytes(original.size)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Compressed</p>
              <p className="text-sm font-semibold text-primary">{compressed ? formatBytes(compressed.size) : '…'}</p>
            </div>
          </div>

          {compressed && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Original preview</p>
                <img src={original.url} alt="Original" className="max-h-64 w-full rounded-md border border-border object-contain" />
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Tuned preview</p>
                <img src={compressed.dataUrl} alt="Compressed" className="max-h-64 w-full rounded-md border border-border object-contain" />
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={handleDownload} disabled={!compressed} className="min-h-11 flex-1">
              Download JPEG
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
