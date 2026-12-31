'use client'

// Phone Dark Mode Checker — simulates a dark-mode rendering of a screenshot
// entirely on-device. The image is read via the Canvas API and never leaves
// this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip, useFilePick, DropZone } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { brightness: 70 }

export function PhoneDarkModeCheckerTool() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [settings, set] = useToolSettings('phone-dark-mode-checker', DEFAULTS)

  const renderComparison = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = img.naturalWidth
    const h = img.naturalHeight
    if (!w || !h) {
      toast.error('That image has invalid dimensions.')
      return
    }
    const scale = Math.min(1, 640 / w)
    const cw = Math.max(1, Math.round(w * scale * 2))
    const ch = Math.max(1, Math.round(h * scale))
    canvas.width = cw
    canvas.height = ch
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, cw, ch)
    ctx.drawImage(img, 0, 0, cw / 2, ch)
    const imgData = ctx.getImageData(cw / 2, 0, cw / 2, ch)
    const data = imgData.data
    const b = settings.brightness / 100
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const bl = data[i + 2]
      const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255
      data[i] = 255 - r
      data[i + 1] = 255 - g
      data[i + 2] = 255 - bl
      const adj = lum * b
      data[i] = Math.round(data[i] * (1 - adj) + 0 * adj)
      data[i + 1] = Math.round(data[i + 1] * (1 - adj) + 0 * adj)
      data[i + 2] = Math.round(data[i + 2] * (1 - adj) + 0 * adj)
    }
    ctx.putImageData(imgData, cw / 2, 0)
  }, [settings.brightness])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) {
      toast.error('No file selected.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSourceImage(img)
      renderComparison(img)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image file.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [renderComparison])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const handlePaste = useCallback((e: ClipboardEvent) => {
    const items = e.clipboardData?.items
    if (!items) return
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          handleFiles([file])
          e.preventDefault()
          break
        }
      }
    }
  }, [handleFiles])

  useEffect(() => {
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [handlePaste])

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      downloadBlob(blob, 'dark-mode-comparison.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="The selected image is processed entirely on this device with the Canvas API — nothing is ever uploaded." />
      {input}
      {!sourceImage && (
        <DropZone
          onFiles={handleFiles}
          title="Drop a screenshot here"
          hint="or paste from clipboard — PNG, JPG, or WebP"
          accept="image/*"
          multiple={false}
        />
      )}
      {sourceImage && (
        <>
          <div className="space-y-2">
            <Label htmlFor="brightness">Simulation intensity: {settings.brightness}%</Label>
            <Slider
              id="brightness"
              min={0}
              max={100}
              step={1}
              value={[settings.brightness]}
              onValueChange={([v]) => set({ brightness: v })}
              className="min-h-11"
            />
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <canvas ref={canvasRef} className="block h-auto w-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleDownload} className="min-h-11">Download PNG</Button>
            <Button variant="outline" className="min-h-11" onClick={pick}>Replace image</Button>
            <Button variant="ghost" className="min-h-11" onClick={() => setSourceImage(null)}>Start over</Button>
          </div>
        </>
      )}
    </div>
  )
}
