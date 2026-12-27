'use client'

// Vignette Effect — adds a soft dark or colored vignette around the edges of
// an image using radial gradients on a canvas. Everything runs in the browser;
// no image data leaves this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  color: 'dark',
  intensity: 50,
}

const COLORS = {
  dark: '#000000',
  white: '#ffffff',
  sepia: '#704214',
  blue: '#1e3a5f',
  green: '#1b4332',
  purple: '#3b1f4e',
}

export function ImageVignetteTool() {
  const [settings, set] = useToolSettings('image-vignette', DEFAULTS)
  const [srcImage, setSrcImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const render = useCallback(() => {
    if (!srcImage || !canvasRef.current) return
    const canvas = canvasRef.current
    const scale = Math.min(1000 / srcImage.width, 1000 / srcImage.height, 1)
    canvas.width = Math.round(srcImage.width * scale)
    canvas.height = Math.round(srcImage.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(srcImage, 0, 0, canvas.width, canvas.height)
    const hex = COLORS[settings.color as keyof typeof COLORS] ?? COLORS.dark
    const r = parseInt(hex.slice(1, 3), 16)
    const g = parseInt(hex.slice(3, 5), 16)
    const b = parseInt(hex.slice(5, 7), 16)
    const alpha = settings.intensity / 100
    const grad = ctx.createRadialGradient(
      canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.4,
      canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75
    )
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`)
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, ${alpha})`)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [srcImage, settings.color, settings.intensity])

  useEffect(() => {
    render()
  }, [render])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setSrcImage(img)
      setFileName(file.name)
      setFileSize(file.size)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not load that image.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not generate the image.')
        return
      }
      const base = fileName.replace(/\.[^.]*$/, '') || 'image'
      downloadBlob(blob, `${base}-vignette.png`)
    }, 'image/png')
  }, [fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Image processing happens on this device with the Canvas API — nothing is uploaded." />
      {!srcImage ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="PNG, JPEG or WebP"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="vignette-color">Vignette color</Label>
            <Select
              value={settings.color}
              onValueChange={(v) => set({ color: v })}
            >
              <SelectTrigger id="vignette-color" className="min-h-11 w-full">
                <SelectValue placeholder="Choose a color" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="white">White</SelectItem>
                <SelectItem value="sepia">Sepia</SelectItem>
                <SelectItem value="blue">Blue</SelectItem>
                <SelectItem value="green">Green</SelectItem>
                <SelectItem value="purple">Purple</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="vignette-intensity">Intensity: {settings.intensity}%</Label>
            <Slider
              id="vignette-intensity"
              min={0}
              max={100}
              step={1}
              value={[settings.intensity]}
              onValueChange={(v) => set({ intensity: v[0] })}
              className="py-2"
            />
          </div>
          <div className="rounded-lg border bg-background p-2">
            <canvas ref={canvasRef} className="h-auto max-w-full rounded" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="truncate">{fileName}</span>
            <span>{formatBytes(fileSize)}</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={handleDownload} className="min-h-11 flex-1">
              Download PNG
            </Button>
            <Button variant="outline" onClick={() => { setSrcImage(null); setFileName(''); setFileSize(0) }} className="min-h-11 flex-1">
              Choose another image
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
