'use client'

// Image Background Color — replace transparency or edges with a solid color
// using only the Canvas API. The image never leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  mode: 'flatten',
  color: '#ffffff',
}

export function ImageBackgroundColorTool() {
  const [settings, set] = useToolSettings('image-background-color', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [resultUrl, setResultUrl] = useState<string>('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const processImage = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const pad = settings.mode === 'border' ? 24 : 0
    canvas.width = img.naturalWidth + pad * 2
    canvas.height = img.naturalHeight + pad * 2

    ctx.fillStyle = settings.color
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, pad, pad)

    setResultUrl(canvas.toDataURL('image/png'))
  }, [settings.mode, settings.color])

  useEffect(() => {
    if (image) processImage(image)
  }, [image, processImage])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('Pick an image file first.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('That file is not an image.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not load that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const handleDownload = useCallback(() => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = 'background-color.png'
    a.click()
  }, [resultUrl])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed with the Canvas API in this tab — nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop an image here"
        hint="PNG with transparency works best, but any image is fine."
        accept="image/*"
        multiple={false}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bg-color">Background color</Label>
          <div className="flex items-center gap-2">
            <Input
              id="bg-color"
              type="color"
              value={settings.color}
              onChange={(e) => set({ color: e.target.value })}
              className="h-11 w-14 p-1"
            />
            <Input
              value={settings.color}
              onChange={(e) => {
                const v = e.target.value
                if (/^#[0-9a-fA-F]{6}$/.test(v)) set({ color: v })
              }}
              className="min-h-11 font-mono"
              aria-label="Hex color code"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mode-select">Mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="mode-select" className="min-h-11">
              <span>{settings.mode === 'flatten' ? 'Flatten' : 'Border'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="flatten">Flatten transparency</SelectItem>
              <SelectItem value="border">Expand with border</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
      {resultUrl && (
        <div className="space-y-3">
          <div className="rounded-md border border-border bg-background p-4">
            <img src={resultUrl} alt="Preview with background color" className="mx-auto max-h-80 rounded object-contain" />
          </div>
          <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
            Download PNG
          </Button>
        </div>
      )}
    </div>
  )
}
