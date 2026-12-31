'use client'

// Image Cropper — crop images freely or with fixed aspect ratios using a
// draggable region. All pixel work happens on-device via the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { ratio: 'free' }

interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

export function CropImageTool() {
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [crop, setCrop] = useState<CropRect | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('crop-image', DEFAULTS)

  // Keep crop within bounds for the selected aspect ratio
  const fitCrop = useCallback((c: CropRect, img: HTMLImageElement, ratioKey: string): CropRect => {
    if (ratioKey === 'free') return c
    const [rw, rh] = ratioKey.split(':').map(Number)
    const ratio = rw / rh
    const maxW = img.naturalWidth
    const maxH = img.naturalHeight
    let w = c.w
    let h = c.h
    if (w / h > ratio) h = w / ratio
    else w = h * ratio
    if (w > maxW) { w = maxW; h = w / ratio }
    if (h > maxH) { h = maxH; w = h * ratio }
    return { x: Math.min(c.x, maxW - w), y: Math.min(c.y, maxH - h), w, h }
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const img = new Image()
    img.onload = () => {
      setSource(img)
      setFileName(file.name.replace(/\.[^.]+$/, '') || 'image')
      const w = Math.min(img.naturalWidth, 600)
      const h = Math.min(img.naturalHeight, 450)
      setCrop(fitCrop({ x: 0, y: 0, w, h }, img, settings.ratio))
      setPreview(null)
    }
    img.onerror = () => toast.error('Could not read that image.')
    img.src = URL.createObjectURL(file)
  }, [fitCrop, settings.ratio])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!crop) return
    setDragging(true)
    setDragStart({ x: e.clientX - crop.x, y: e.clientY - crop.y })
  }, [crop])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging || !source || !crop) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = source.naturalWidth / rect.width
    const scaleY = source.naturalHeight / rect.height
    const x = Math.max(0, Math.min((e.clientX - dragStart.x) * scaleX, source.naturalWidth - crop.w))
    const y = Math.max(0, Math.min((e.clientY - dragStart.y) * scaleY, source.naturalHeight - crop.h))
    setCrop({ ...crop, x, y })
  }, [dragging, source, crop, dragStart])

  const drawImage = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !source) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const maxW = 600
    const maxH = 450
    const scale = Math.min(maxW / source.naturalWidth, maxH / source.naturalHeight, 1)
    canvas.width = Math.round(source.naturalWidth * scale)
    canvas.height = Math.round(source.naturalHeight * scale)
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    if (!crop) return
    const sx = crop.x * scale
    const sy = crop.y * scale
    const sw = crop.w * scale
    const sh = crop.h * scale
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2)
    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    ctx.fillRect(0, 0, canvas.width, sy)
    ctx.fillRect(0, sy + sh, canvas.width, canvas.height - sy - sh)
    ctx.fillRect(0, sy, sx, sh)
    ctx.fillRect(sx + sw, sy, canvas.width - sx - sw, sh)
  }, [source, crop])

  useEffect(() => {
    drawImage()
  }, [drawImage])

  const doCrop = useCallback(() => {
    if (!source || !crop) return
    const out = document.createElement('canvas')
    out.width = Math.round(crop.w)
    out.height = Math.round(crop.h)
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, out.width, out.height)
    out.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      setPreview(url)
      downloadBlob(blob, `${fileName}-cropped.png`)
    }, 'image/png')
  }, [source, crop, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      {!source ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image here"
          hint="or click to browse — PNG, JPG, WebP"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label htmlFor="ratio-select">Aspect ratio</Label>
              <Select
                value={settings.ratio}
                onValueChange={(v) => {
                  set({ ratio: v })
                  if (source && crop) setCrop(fitCrop(crop, source, v))
                }}
              >
                <SelectTrigger id="ratio-select" className="min-h-11 w-40">
                  <span>{settings.ratio === 'free' ? 'Freeform' : settings.ratio}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Freeform</SelectItem>
                  <SelectItem value="1:1">1:1</SelectItem>
                  <SelectItem value="4:3">4:3</SelectItem>
                  <SelectItem value="16:9">16:9</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" className="min-h-11" onClick={() => { setSource(null); setCrop(null); setPreview(null) }}>
              New image
            </Button>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              className="block w-full cursor-move touch-none"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
              onTouchStart={(e) => { const t = e.touches[0]; handleMouseDown({ clientX: t.clientX, clientY: t.clientY } as React.MouseEvent) }}
              onTouchMove={(e) => { const t = e.touches[0]; handleMouseMove({ clientX: t.clientX, clientY: t.clientY } as React.MouseEvent) }}
              onTouchEnd={() => setDragging(false)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={doCrop} className="min-h-11">Crop &amp; download</Button>
            {preview && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Preview:</span>
                <img src={preview} alt="Cropped result" className="h-16 w-auto rounded border border-border" />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
