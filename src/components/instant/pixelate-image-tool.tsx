'use client'

// Pixelate Image — Censor or stylize a region of an image by pixelating it.
// The user drops an image, draws a rectangular selection, and adjusts block size.
// Everything is drawn on a canvas locally; no data leaves the device.

import { useCallback, useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob, safeFilename, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function PixelateImageTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [imageName, setImageName] = useState('')
  const [selection, setSelection] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const settings = useToolSettings('sow-pixelate-image-settings-v1', { blockSize: 10 })

  const pickFile = useFilePick((file) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setImageName(file.name)
        setSelection(null)
        requestAnimationFrame(() => drawCanvas(img, null, settings.blockSize))
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })

  const drawCanvas = useCallback((img: HTMLImageElement, sel: { x: number; y: number; w: number; h: number } | null, block: number) => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    const maxW = Math.min(containerRef.current?.clientWidth || 600, 600)
    const scale = Math.min(maxW / img.width, 400 / img.height, 1)
    const w = Math.max(1, Math.floor(img.width * scale))
    const h = Math.max(1, Math.floor(img.height * scale))
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(img, 0, 0, w, h)
    if (sel && sel.w > 2 && sel.h > 2) {
      const bw = Math.max(2, Math.floor(block * scale))
      const bx = Math.floor(sel.x)
      const by = Math.floor(sel.y)
      const bw2 = Math.min(bw, Math.floor(sel.w))
      const bh2 = Math.min(bw, Math.floor(sel.h))
      ctx.imageSmoothingEnabled = false
      for (let y = by; y < by + sel.h; y += bh2) {
        for (let x = bx; x < bx + sel.w; x += bw2) {
          const cw = Math.min(bw2, bx + sel.w - x)
          const ch = Math.min(bh2, by + sel.h - y)
          const sample = ctx.getImageData(x, y, 1, 1).data
          ctx.fillStyle = `rgb(${sample[0]},${sample[1]},${sample[2]})`
          ctx.fillRect(x, y, cw, ch)
        }
      }
    }
  }, [])

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setIsDrawing(true)
    setStartPoint({ x, y })
    setSelection({ x, y, w: 0, h: 0 })
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startPoint || !image) return
    const rect = canvasRef.current!.getBoundingClientRect()
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width))
    const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height))
    const sel = {
      x: Math.min(startPoint.x, x),
      y: Math.min(startPoint.y, y),
      w: Math.abs(x - startPoint.x),
      h: Math.abs(y - startPoint.y),
    }
    setSelection(sel)
    drawCanvas(image, sel, settings.blockSize)
  }

  const handleMouseUp = () => {
    setIsDrawing(false)
    setStartPoint(null)
  }

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file) {
      toast.error('Drop an image file first.')
      return
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please drop an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setImage(img)
        setImageName(file.name)
        setSelection(null)
        requestAnimationFrame(() => drawCanvas(img, null, settings.blockSize))
      }
      img.onerror = () => toast.error('Could not load that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas || !image) {
      toast.error('Load an image first.')
      return
    }
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the file.')
        return
      }
      const base = safeFilename(imageName.replace(/\.\w+$/, '') || 'pixelated')
      downloadBlob(blob, `${base}-pixelated.png`)
    }, 'image/png')
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <div
        className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border p-4 text-center"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleFileDrop}
      >
        {!image ? (
          <>
            <Upload className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Drop an image here or pick one</p>
            <Button onClick={pickFile} className="min-h-11">Choose image</Button>
          </>
        ) : (
          <>
            <div ref={containerRef} className="w-full max-w-[600px] touch-none">
              <canvas
                ref={canvasRef}
                className="max-w-full cursor-crosshair rounded-md border border-border"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={(e) => {
                  const touch = e.touches[0]
                  const rect = canvasRef.current!.getBoundingClientRect()
                  const x = touch.clientX - rect.left
                  const y = touch.clientY - rect.top
                  setIsDrawing(true)
                  setStartPoint({ x, y })
                  setSelection({ x, y, w: 0, h: 0 })
                }}
                onTouchMove={(e) => {
                  if (!isDrawing || !startPoint || !image) return
                  const touch = e.touches[0]
                  const rect = canvasRef.current!.getBoundingClientRect()
                  const x = Math.max(0, Math.min(touch.clientX - rect.left, rect.width))
                  const y = Math.max(0, Math.min(touch.clientY - rect.top, rect.height))
                  const sel = {
                    x: Math.min(startPoint.x, x),
                    y: Math.min(startPoint.y, y),
                    w: Math.abs(x - startPoint.x),
                    h: Math.abs(y - startPoint.y),
                  }
                  setSelection(sel)
                  drawCanvas(image, sel, settings.blockSize)
                }}
                onTouchEnd={handleMouseUp}
              />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="block-size" className="text-sm">Block size</Label>
                <Slider
                  id="block-size"
                  className="w-32"
                  min={2}
                  max={50}
                  step={1}
                  value={[settings.blockSize]}
                  onValueChange={(v) => {
                    settings.blockSize = v[0]
                    if (image) drawCanvas(image, selection, v[0])
                  }}
                />
                <span className="text-sm text-muted-foreground">{settings.blockSize}px</span>
              </div>
              <Button variant="outline" onClick={pickFile} className="min-h-11">Change image</Button>
              <Button onClick={download} className="min-h-11">
                <Download className="mr-2 h-4 w-4" />
                Download PNG
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
