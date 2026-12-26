'use client'

// Image Cropper — crop images freely or with a fixed ratio using a draggable
// region. Everything runs on this device with plain browser APIs.

import { useRef, useState, useCallback } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

const RATIOS: Record<string, number | null> = {
  free: null,
  '1:1': 1,
  '4:3': 4 / 3,
  '16:9': 16 / 9,
}

export function CropImageTool() {
  const [settings, setSettings] = useToolSettings('crop-image', { ratio: 'free' })
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [rect, setRect] = useState<CropRect | null>(null)
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0, rect: { x: 0, y: 0, w: 0, h: 0 } })
  const containerRef = useRef<HTMLDivElement>(null)

  const updateRect = useCallback((next: CropRect) => {
    const c = containerRef.current
    if (!c) return
    const cw = c.clientWidth
    const ch = c.clientHeight
    let r = { ...next }
    r.x = Math.max(0, Math.min(r.x, cw - r.w))
    r.y = Math.max(0, Math.min(r.y, ch - r.h))
    r.w = Math.max(20, Math.min(r.w, cw - r.x))
    r.h = Math.max(20, Math.min(r.h, ch - r.y))
    if (settings.ratio !== 'free') {
      const ratio = RATIOS[settings.ratio]!
      if (r.w / r.h > ratio) {
        r.w = r.h * ratio
      } else {
        r.h = r.w / ratio
      }
      r.x = Math.max(0, Math.min(r.x, cw - r.w))
      r.y = Math.max(0, Math.min(r.y, ch - r.h))
    }
    setRect(r)
  }, [settings.ratio])

  const handleImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const url = URL.createObjectURL(file)
    const i = new Image()
    i.onload = () => {
      setImg(i)
      const c = containerRef.current
      if (c) {
        const cw = c.clientWidth
        const ch = c.clientHeight
        const scale = Math.min(cw / i.width, ch / i.height, 1)
        const w = i.width * scale
        const h = i.height * scale
        const r: CropRect = { x: (cw - w) / 2, y: (ch - h) / 2, w, h }
        updateRect(r)
      }
      URL.revokeObjectURL(url)
    }
    i.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image.')
    }
    i.src = url
  }, [updateRect])

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    const c = containerRef.current
    if (!c || !rect) return
    const el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    dragStart.current = { x: e.clientX, y: e.clientY, rect: { ...rect } }
    setDragging(true)
  }, [rect])

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging || !rect) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y
    const r = dragStart.current.rect
    updateRect({ x: r.x + dx, y: r.y + dy, w: r.w, h: r.h })
  }, [dragging, rect, updateRect])

  const onPointerUp = useCallback(() => setDragging(false), [])

  const cropAndDownload = useCallback(() => {
    if (!img || !rect) {
      toast.error('Drop an image first.')
      return
    }
    const c = containerRef.current
    if (!c) return
    const scale = c.clientWidth / img.width
    const sx = rect.x / scale
    const sy = rect.y / scale
    const sw = rect.w / scale
    const sh = rect.h / scale
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(sw))
    canvas.height = Math.max(1, Math.round(sh))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('cropped-image.png'))
      else toast.error('Could not generate the cropped image.')
    }, 'image/png')
  }, [img, rect])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your image never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="ratio-select">Crop ratio</Label>
        <Select
          value={settings.ratio}
          onValueChange={(v) => {
            settings.ratio = v
            if (img && rect) {
              const c = containerRef.current
              if (c) {
                const r = { ...rect }
                const ratio = RATIOS[v]
                if (ratio) {
                  if (r.w / r.h > ratio) r.w = r.h * ratio
                  else r.h = r.w / ratio
                  r.x = Math.max(0, Math.min(r.x, c.clientWidth - r.w))
                  r.y = Math.max(0, Math.min(r.y, c.clientHeight - r.h))
                }
                setRect(r)
              }
            }
          }}
        >
          <SelectTrigger id="ratio-select" className="min-h-11">
            <SelectValue placeholder="Free" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="1:1">1:1</SelectItem>
            <SelectItem value="4:3">4:3</SelectItem>
            <SelectItem value="16:9">16:9</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {!img ? (
        <DropZone onFile={handleImage} accept="image/*" />
      ) : (
        <div
          ref={containerRef}
          className="relative w-full overflow-hidden rounded-lg border bg-muted"
          style={{ aspectRatio: '1 / 1' }}
        >
          <img
            src={img.src}
            alt="Source image"
            className="absolute inset-0 h-full w-full object-contain"
          />
          {rect && (
            <div
              className="absolute cursor-move touch-none border-2 border-primary bg-primary/10"
              style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              role="application"
              aria-label="Crop region"
            />
          )}
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="min-h-11 flex-1" onClick={() => { setImg(null); setRect(null) }}>
          Change image
        </Button>
        <Button className="min-h-11 flex-1" onClick={cropAndDownload} disabled={!img || !rect}>
          <Download className="mr-2 h-4 w-4" />
          Download crop
        </Button>
      </div>
    </div>
  )
}
