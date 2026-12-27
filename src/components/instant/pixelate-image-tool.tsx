'use client'

// Pixelate Image — draw a rectangle over any part of a photo and turn it
// into chunky pixels. Everything happens in this tab via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { blockSize: 12 }

export function PixelateImageTool() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [region, setRegion] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [start, setStart] = useState<{ x: number; y: number } | null>(null)
  const [current, setCurrent] = useState<{ x: number; y: number } | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)
  const [settings, set] = useToolSettings('pixelate-image', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name.replace(/\.[^.]+$/, ''))
      setRegion(null)
      setPreview(null)
      URL.revokeObjectURL(url)
    }
    img.onerror = () => {
      toast.error('Could not read that image. Try a different file.')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [])

  const getBoxPos = useCallback((e: React.MouseEvent) => {
    const box = boxRef.current
    if (!box) return { x: 0, y: 0 }
    const rect = box.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }, [])

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (!image) return
    const pos = getBoxPos(e)
    setDragging(true)
    setStart(pos)
    setCurrent(pos)
  }, [image, getBoxPos])

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging || !start) return
    const pos = getBoxPos(e)
    setCurrent(pos)
    const x = Math.min(start.x, pos.x)
    const y = Math.min(start.y, pos.y)
    const w = Math.abs(pos.x - start.x)
    const h = Math.abs(pos.y - start.y)
    setRegion({ x, y, w, h })
  }, [dragging, start, getBoxPos])

  const onMouseUp = useCallback(() => {
    setDragging(false)
    setStart(null)
    setCurrent(null)
    if (region && region.w > 4 && region.h > 4) {
      renderPixelated()
    } else if (region) {
      toast.error('Drag a bigger area to pixelate.')
      setRegion(null)
    }
  }, [dragging, region])

  const renderPixelated = useCallback(() => {
    if (!image || !region || !canvasRef.current) {
      toast.error('Select a region first.')
      return
    }
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    ctx.drawImage(image, 0, 0)
    const scaleX = image.naturalWidth / (boxRef.current?.clientWidth || 1)
    const scaleY = image.naturalHeight / (boxRef.current?.clientHeight || 1)
    const sx = region.x * scaleX
    const sy = region.y * scaleY
    const sw = region.w * scaleX
    const sh = region.h * scaleY
    const bs = Math.max(2, settings.blockSize)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvas, sx, sy, sw, sh, sx, sy, Math.max(1, sw / bs), Math.max(1, sh / bs))
    ctx.drawImage(canvas, sx, sy, Math.max(1, sw / bs), Math.max(1, sh / bs), sx, sy, sw, sh)
    setPreview(canvas.toDataURL('image/png'))
  }, [image, region, settings.blockSize])

  const download = useCallback(() => {
    if (!preview) return
    fetch(preview).then(r => r.blob()).then(blob => {
      downloadBlob(blob, `${fileName || 'image'}-pixelated.png`)
    }).catch(() => toast.error('Could not create the download.'))
  }, [preview, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed entirely in this tab. Nothing is uploaded." />
      {!image ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop an image to pixelate"
          hint="PNG, JPG or WebP — any size"
          accept="image/*"
          multiple={false}
        />
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="block-size">Block size: {settings.blockSize}px</Label>
            <Slider
              id="block-size"
              min={4}
              max={48}
              step={2}
              value={[settings.blockSize]}
              onValueChange={(v) => set({ blockSize: v[0] })}
            />
          </div>
          <div
            ref={boxRef}
            className="relative touch-none select-none overflow-hidden rounded-lg border border-border"
            style={{ aspectRatio: `${image.naturalWidth} / ${image.naturalHeight}` }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.src} alt="Source image" className="pointer-events-none h-full w-full object-contain" />
            {region && (
              <div
                className="absolute border-2 border-primary bg-primary/20"
                style={{ left: region.x, top: region.y, width: region.w, height: region.h }}
              />
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <div className="flex flex-wrap gap-2">
            <Button onClick={renderPixelated} className="min-h-11">Apply pixelation</Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                setImage(null)
                setRegion(null)
                setPreview(null)
                setFileName('')
              }}
            >
              New image
            </Button>
            {preview && (
              <Button variant="secondary" className="min-h-11" onClick={download}>
                Download PNG
              </Button>
            )}
          </div>
          {preview && (
            <div className="space-y-2">
              <Label>Preview</Label>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Pixelated result" className="max-h-96 rounded-lg border border-border" />
            </div>
          )}
        </>
      )}
    </div>
  )
}
