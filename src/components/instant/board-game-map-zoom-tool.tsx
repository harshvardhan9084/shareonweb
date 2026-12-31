'use client'

// BoardGameMapZoom — Zoom into any region of a board game photo and download
// a high-resolution PNG. Everything is processed locally with the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { zoom: 2 }

const MAX_ZOOM = 8
const MIN_ZOOM = 1
const PREVIEW_WIDTH = 640
const PREVIEW_HEIGHT = 640
const EXPORT_WIDTH = 1024
const EXPORT_HEIGHT = 1024

export function BoardGameMapZoomTool() {
  const [settings, set] = useToolSettings('board-game-map-zoom', DEFAULTS)
  const [source, setSource] = useState<HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [pan, setPan] = useState({ x: 0.5, y: 0.5 })
  const [isDragging, setIsDragging] = useState(false)
  const [zoomedBlob, setZoomedBlob] = useState<Blob | null>(null)
  const [showWarning, setShowWarning] = useState(false)
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 })

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const img = new Image()
    img.onload = () => {
      setSource(img)
      setSourceName(file.name)
      setPan({ x: 0.5, y: 0.5 })
      setZoomedBlob(null)
      setShowWarning(img.width < 800 || img.height < 800)
      if (img.width < 200 || img.height < 200) {
        toast.error('Image is very small — zooming will blur quickly. Try an original file.')
      }
    }
    img.onerror = () => toast.error('Could not read that image file.')
    img.src = URL.createObjectURL(file)
  })

  const getZoomedCanvas = useCallback((width: number, height: number) => {
    if (!source) return null
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const regionWidth = width / settings.zoom
    const regionHeight = height / settings.zoom
    const sx = Math.min(Math.max(pan.x - regionWidth / 2, 0), source.width - regionWidth)
    const sy = Math.min(Math.max(pan.y - regionHeight / 2, 0), source.height - regionHeight)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, sx, sy, regionWidth, regionHeight, 0, 0, width, height)
    return canvas
  }, [source, settings.zoom, pan])

  useEffect(() => {
    const canvas = previewCanvasRef.current
    if (!canvas || !source) return
    const zoomed = getZoomedCanvas(PREVIEW_WIDTH, PREVIEW_HEIGHT)
    if (!zoomed) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT)
    ctx.drawImage(zoomed, 0, 0)
  }, [source, getZoomedCanvas])

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!source) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * source.width
    const y = ((e.clientY - rect.top) / rect.height) * source.height
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y }
    setIsDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [source, pan])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !source) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    const rect = e.currentTarget.getBoundingClientRect()
    const scale = source.width / rect.width
    const newX = dragStartRef.current.panX - dx * scale
    const newY = dragStartRef.current.panY - dy * scale
    const regionWidth = PREVIEW_WIDTH / settings.zoom
    const regionHeight = PREVIEW_HEIGHT / settings.zoom
    setPan({
      x: Math.min(Math.max(newX, regionWidth / 2), source.width - regionWidth / 2),
      y: Math.min(Math.max(newY, regionHeight / 2), source.height - regionHeight / 2),
    })
  }, [isDragging, source, settings.zoom])

  const handlePointerUp = useCallback(() => setIsDragging(false), [])

  const handleExport = useCallback(() => {
    const zoomed = getZoomedCanvas(EXPORT_WIDTH, EXPORT_HEIGHT)
    if (!zoomed) {
      toast.error('Nothing to export yet.')
      return
    }
    zoomed.toBlob((blob) => {
      if (!blob) {
        toast.error('Failed to generate the PNG.')
        return
      }
      setZoomedBlob(blob)
      downloadBlob(blob, 'zoomed-board-region.png')
      toast.success('Zoomed region downloaded as PNG.')
    }, 'image/png')
  }, [getZoomedCanvas])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your board photo is processed entirely in this tab — nothing is uploaded." />
      {input}
      {!source && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">Upload a photo of your board game board to start zooming.</p>
          <Button onClick={pick} className="min-h-11">Choose image</Button>
        </div>
      )}
      {source && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Source: {sourceName}</p>
            <Button variant="outline" size="sm" onClick={pick} className="min-h-11">Change image</Button>
          </div>
          {showWarning && (
            <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-xs text-amber-700">
              This image is small — heavy zooming will look blurry. For best results, use the original high-resolution file.
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="zoom-slider">Zoom: {settings.zoom}x</Label>
            <Slider
              id="zoom-slider"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.5}
              value={[settings.zoom]}
              onValueChange={(v) => set({ zoom: v[0] })}
              className="min-h-11"
            />
          </div>
          <canvas
            ref={previewCanvasRef}
            width={PREVIEW_WIDTH}
            height={PREVIEW_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full cursor-grab touch-none rounded-lg border border-border active:cursor-grabbing"
            aria-label="Zoomed board game preview — drag to pan"
          />
          <p className="text-xs text-muted-foreground">Click and drag to pan. The preview is a live, interpolated redraw.</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleExport} className="min-h-11">Download zoomed PNG</Button>
            {zoomedBlob && (
              <DownloadAllButton files={[{ name: 'zoomed-board-region.png', blob: zoomedBlob }]} archiveName="zoomed-board-region.png" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
