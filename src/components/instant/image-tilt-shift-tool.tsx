'use client'

// Tilt-Shift Effect — applies a miniature-model blur band over a photo.
// Everything runs on-device via Canvas; the photo never leaves the tab.

import { useCallback, useRef, useState } from 'react'
import { Download, ImagePlus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function ImageTiltShiftTool() {
  const [src, setSrc] = useState<string | null>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [blur, setBlur] = useState(12)
  const [height, setHeight] = useState(30)
  const [position, setPosition] = useState(50)
  const settings = useToolSettings('sow-image-tilt-shift-settings-v1', { blur: 12, height: 30, position: 50 })

  const render = useCallback((image: HTMLImageElement, b: number, h: number, p: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const maxW = 1200
    const scale = Math.min(1, maxW / image.naturalWidth)
    const w = Math.round(image.naturalWidth * scale)
    const hh = Math.round(image.naturalHeight * scale)
    canvas.width = w
    canvas.height = hh
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(image, 0, 0, w, hh)
    const half = (h / 100) * hh * 0.5
    const center = (p / 100) * hh
    const grad = ctx.createLinearGradient(0, center - half, 0, center + half)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(0.5, 'rgba(0,0,0,0.35)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, hh)
    ctx.filter = `blur(${b}px)`
    ctx.drawImage(canvas, 0, 0)
    ctx.filter = 'none'
  }, [])

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      setImg(image)
      setSrc(url)
      render(image, settings.blur, settings.height, settings.position)
    }
    image.onerror = () => {
      toast.error('Could not load that image. Try another file.')
      URL.revokeObjectURL(url)
    }
    image.src = url
  }, [render, settings])

  const updateBlur = useCallback((v: number[]) => {
    const b = v[0] ?? 12
    setBlur(b)
    if (img) render(img, b, height, position)
  }, [img, render, height, position])

  const updateHeight = useCallback((v: number[]) => {
    const h = v[0] ?? 30
    setHeight(h)
    if (img) render(img, blur, h, position)
  }, [img, render, blur, position])

  const updatePosition = useCallback((v: number[]) => {
    const p = v[0] ?? 50
    setPosition(p)
    if (img) render(img, blur, height, p)
  }, [img, render, blur, height])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('tilt-shift.png'))
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab using the Canvas API. Your photo never leaves your device." />
      {!src ? (
        <DropZone onFile={handleFile} accept="image/*" label="Drop a photo here or tap to browse" />
      ) : (
        <>
          <div className="flex items-center gap-2">
            <ImagePlus className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">New photo</span>
            <Button variant="outline" size="sm" className="min-h-11 ml-auto" onClick={() => { setSrc(null); setImg(null) }}>
              Change
            </Button>
          </div>
          <div className="space-y-2">
            <Label htmlFor="blur-slider">Blur strength: {blur}px</Label>
            <Slider id="blur-slider" min={1} max={40} step={1} value={[blur]} onValueChange={updateBlur} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height-slider">Focus band height: {height}%</Label>
            <Slider id="height-slider" min={5} max={80} step={1} value={[height]} onValueChange={updateHeight} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="position-slider">Band position: {position}%</Label>
            <Slider id="position-slider" min={0} max={100} step={1} value={[position]} onValueChange={updatePosition} className="min-h-11" />
          </div>
          <div className="rounded-lg border border-border overflow-hidden">
            <canvas ref={canvasRef} className="block w-full h-auto" />
          </div>
          <Button onClick={download} className="min-h-11 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download PNG
          </Button>
        </>
      )}
    </div>
  )
}
