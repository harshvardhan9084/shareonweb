'use client'

// Aspect Ratio Crop Guide — draws a draggable crop overlay on an image or
// video frame with a fixed aspect ratio, shows the resulting pixel dimensions,
// and lets you export the PNG or copy the crop coordinates. Everything runs
// on-device with the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { ratio: '16:9' }

const RATIOS: Record<string, { w: number; h: number }> = {
  '16:9': { w: 16, h: 9 },
  '1:1': { w: 1, h: 1 },
  '9:16': { w: 9, h: 16 },
  '4:3': { w: 4, h: 3 },
  '21:9': { w: 21, h: 9 },
  '3:2': { w: 3, h: 2 },
}

export function AspectRatioCropGuideTool() {
  const [settings, set] = useToolSettings('aspect-ratio-crop-guide', DEFAULTS)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 0, h: 0 })
  const [drag, setDrag] = useState<null | 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const ratio = RATIOS[settings.ratio] ?? RATIOS['16:9']

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const img = imgRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const cw = canvas.width
    const ch = canvas.height
    ctx.clearRect(0, 0, cw, ch)
    ctx.drawImage(img, 0, 0, cw, ch)

    // Dim outside the crop
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(0, 0, cw, crop.y)
    ctx.fillRect(0, crop.y + crop.h, cw, ch - crop.y - crop.h)
    ctx.fillRect(0, crop.y, crop.x, crop.h)
    ctx.fillRect(crop.x + crop.w, crop.y, cw - crop.x - crop.w, crop.h)

    // Crop border
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.strokeRect(crop.x, crop.y, crop.w, crop.h)

    // Rule of thirds grid
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'
    ctx.lineWidth = 1
    for (let i = 1; i < 3; i++) {
      const x = crop.x + (crop.w * i) / 3
      const y = crop.y + (crop.h * i) / 3
      ctx.beginPath()
      ctx.moveTo(x, crop.y)
      ctx.lineTo(x, crop.y + crop.h)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(crop.x, y)
      ctx.lineTo(crop.x + crop.w, y)
      ctx.stroke()
    }

    // Corner handles
    ctx.fillStyle = '#ffffff'
    const hs = 6
    const corners = [
      [crop.x, crop.y],
      [crop.x + crop.w, crop.y],
      [crop.x, crop.y + crop.h],
      [crop.x + crop.w, crop.y + crop.h],
    ]
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs)
    }
  }, [crop])

  useEffect(() => {
    draw()
  }, [draw, image])

  const initCrop = useCallback(() => {
    const img = imgRef.current
    if (!img) return
    const cw = img.naturalWidth
    const ch = img.naturalHeight
    const r = ratio.w / ratio.h
    let w = cw
    let h = cw / r
    if (h > ch) {
      h = ch
      w = ch * r
    }
    const x = (cw - w) / 2
    const y = (ch - h) / 2
    setCrop({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) })
  }, [ratio])

  const onFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        setImage(img)
        setDims({ w: img.naturalWidth, h: img.naturalHeight })
        setFileName(file.name)
        const canvas = canvasRef.current
        if (canvas) {
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
        }
        initCrop()
        URL.revokeObjectURL(url)
      }
      img.onerror = () => {
        toast.error('Could not load that file as an image.')
        URL.revokeObjectURL(url)
      }
      img.src = url
    },
    [initCrop]
  )

  const clampCrop = useCallback(
    (next: { x: number; y: number; w: number; h: number }) => {
      const img = imgRef.current
      if (!img) return
      const cw = img.naturalWidth
      const ch = img.naturalHeight
      const min = 20
      let { x, y, w, h } = next
      if (w < min) w = min
      if (h < min) h = min
      if (x < 0) x = 0
      if (y < 0) y = 0
      if (x + w > cw) x = cw - w
      if (y + h > ch) y = ch - h
      setCrop({ x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) })
    },
    []
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      if (!canvas || !imgRef.current) return
      const rect = canvas.getBoundingClientRect()
      const scaleX = canvas.width / rect.width
      const scaleY = canvas.height / rect.height
      const mx = (e.clientX - rect.left) * scaleX
      const my = (e.clientY - rect.top) * scaleY
      const { x, y, w, h } = crop
      const edge = 12
      const near = (a: number, b: number) => Math.abs(a - b) < edge
      if (near(mx, x) && near(my, y)) setDrag('nw')
      else if (near(mx, x + w) && near(my, y)) setDrag('ne')
      else if (near(mx, x) && near(my, y + h)) setDrag('sw')
      else if (near(mx, x + w) && near(my, y + h)) setDrag('se')
      else if (near(mx, x)) setDrag('w')
      else if (near(mx, x + w)) setDrag('e')
      else if (near(my, y)) setDrag('n')
      else if (near(my, y + h)) setDrag('s')
      else if (mx >= x && mx <= x + w && my >= y && my <= y + h) setDrag('move')
    },
    [crop]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!drag) return
      const canvas = canvasRef.current
      const img = imgRef.current
      if (!canvas || !img) return
      const rect = canvas.getBoundingClientRect()
      const scaleX = canvas.width / rect.width
      const scaleY = canvas.height / rect.height
      const mx = (e.clientX - rect.left) * scaleX
      const my = (e.clientY - rect.top) * scaleY
      const r = ratio.w / ratio.h
      const { x, y, w, h } = crop
      let next = { x, y, w, h }
      if (drag === 'move') {
        const dx = mx - (x + w / 2)
        const dy = my - (y + h / 2)
        next = { x: x + dx, y: y + dy, w, h }
      } else if (drag === 'e') {
        next = { x, y, w: mx - x, h: (mx - x) / r }
      } else if (drag === 's') {
        next = { x, y, w, h: my - y }
      } else if (drag === 'w') {
        const nw = x + w - mx
        next = { x: mx, y, w: nw, h: nw / r }
      } else if (drag === 'n') {
        const nh = y + h - my
        next = { x, y: my, w, h: nh }
      } else if (drag === 'ne') {
        const nw = mx - x
        next = { x, y, w: nw, h: nw / r }
      } else if (drag === 'nw') {
        const nw = x + w - mx
        const nh = y + h - my
        const s = Math.min(nw, nh * r)
        next = { x: x + w - s, y: y + h - s / r, w: s, h: s / r }
      } else if (drag === 'se') {
        const nw = mx - x
        const nh = my - y
        const s = Math.min(nw, nh * r)
        next = { x, y, w: s, h: s / r }
      } else if (drag === 'sw') {
        const nw = x + w - mx
        const nh = my - y
        const s = Math.min(nw, nh * r)
        next = { x: x + w - s, y, w: s, h: s / r }
      }
      clampCrop(next)
    },
    [drag, crop, ratio, clampCrop]
  )

  const handleMouseUp = useCallback(() => setDrag(null), [])

  const exportPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const out = document.createElement('canvas')
    out.width = crop.w
    out.height = crop.h
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.drawImage(canvas, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h)
    out.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not create the image file.')
        return
      }
      downloadBlob(blob, fileName ? fileName.replace(/\.[^.]+$/, '') + '-cropped.png' : 'cropped.png')
    }, 'image/png')
  }, [crop, fileName])

  const copyCoords = useCallback(() => {
    const text = `${crop.x}, ${crop.y}, ${crop.w}, ${crop.h}`
    copyWithFeedback(text)
  }, [crop])

  const handleRatioChange = useCallback(
    (v: string) => {
      set({ ratio: v })
      setTimeout(initCrop, 0)
    },
    [set, initCrop]
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />

      {!image && (
        <DropZone
          onFiles={onFiles}
          title="Drop an image or video frame"
          hint="PNG, JPG, WebP — or any frame you saved from a video."
          accept="image/*"
          multiple={false}
        />
      )}

      {image && (
        <>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="ratio-select">Aspect ratio</Label>
              <Select value={settings.ratio} onValueChange={handleRatioChange}>
                <SelectTrigger id="ratio-select" className="min-h-11 w-full sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(RATIOS).map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" onClick={initCrop}>Reset</Button>
              <Button variant="outline" className="min-h-11" onClick={copyCoords}>Copy coords</Button>
              <Button className="min-h-11" onClick={exportPng}>Export PNG</Button>
            </div>
          </div>

          <div className="overflow-auto rounded-lg border">
            <canvas
              ref={canvasRef}
              className="block max-w-full touch-none cursor-move"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{ maxHeight: '60vh' }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Crop size</p>
              <p className="mt-1 font-medium">{crop.w} × {crop.h} px</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Aspect ratio</p>
              <p className="mt-1 font-medium">{settings.ratio}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Original</p>
              <p className="mt-1 font-medium">{dims ? `${dims.w} × ${dims.h}` : '—'}</p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">File size</p>
              <p className="mt-1 font-medium">{image ? formatBytes(image.src.length) : '—'}</p>
            </div>
          </div>

          <div className="rounded-md border bg-muted/50 p-3">
            <p className="text-xs text-muted-foreground">Resolution after scaling (common targets)</p>
            <p className="mt-1 text-sm">
              1080p: {Math.round(crop.w * (1080 / crop.h))} × 1080 · 720p: {Math.round(crop.w * (720 / crop.h))} × 720
            </p>
          </div>

          <div className="rounded-md border p-3">
            <p className="text-xs text-muted-foreground">Crop coordinates (for video editors)</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 break-all rounded-md border bg-background p-2 text-sm">
                {crop.x}, {crop.y}, {crop.w}, {crop.h}
              </code>
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyCoords}>Copy</Button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
