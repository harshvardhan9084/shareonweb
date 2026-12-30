'use client'

// Board State Snapshot Viewer — photograph a game board, draw rectangular
// overlays over regions (player areas, supply piles), and save each region as
// a separate cropped image. Compare saved snapshots side by side to detect
// changes. All image processing happens on-device via the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { DownloadAllButton, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { fileName: 'board-region' }

interface Region { id: number; x: number; y: number; w: number; h: number; label: string }
interface Snapshot { regions: Region[]; image: HTMLImageElement; blob: Blob; name: string }

export function BoardStateSnapshotViewerTool() {
  const [settings, set] = useToolSettings('board-state-snapshot-viewer', DEFAULTS)
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [regions, setRegions] = useState<Region[]>([])
  const [drawing, setDrawing] = useState(false)
  const [start, setStart] = useState({ x: 0, y: 0 })
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const nextId = useRef(1)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        setImgDims({ w: img.width, h: img.height })
        setImageSrc(reader.result as string)
        setRegions([])
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  const getCanvasPos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    }
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!imageSrc) return
    const pos = getCanvasPos(e)
    setStart(pos)
    setDrawing(true)
  }, [imageSrc, getCanvasPos])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing || !imageSrc) return
    const pos = getCanvasPos(e)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = imgRef.current
    if (!img) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#22d3ee'
    ctx.lineWidth = 3
    ctx.strokeRect(start.x, start.y, pos.x - start.x, pos.y - start.y)
  }, [drawing, imageSrc, start, getCanvasPos])

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing || !imageSrc) return
    const pos = getCanvasPos(e)
    const x = Math.min(start.x, pos.x)
    const y = Math.min(start.y, pos.y)
    const w = Math.abs(pos.x - start.x)
    const h = Math.abs(pos.y - start.y)
    if (w > 10 && h > 10) {
      setRegions((prev) => [...prev, { id: nextId.current++, x, y, w, h, label: `Region ${prev.length + 1}` }])
    }
    setDrawing(false)
  }, [drawing, imageSrc, start, getCanvasPos])

  const saveSnapshot = useCallback(() => {
    const img = imgRef.current
    const canvas = canvasRef.current
    if (!img || !canvas || regions.length === 0) {
      toast.error('Draw at least one region first.')
      return
    }
    const out = document.createElement('canvas')
    out.width = img.width
    out.height = img.height
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    out.toBlob((blob) => {
      if (!blob) return
      const name = `snapshot-${snapshots.length + 1}`
      setSnapshots((prev) => [...prev, { regions: [...regions], image: img, blob, name }])
      toast.success('Snapshot saved.')
    }, 'image/png')
  }, [regions, snapshots.length])

  const cropRegion = useCallback((region: Region, image: HTMLImageElement) => {
    const canvas = document.createElement('canvas')
    canvas.width = region.w
    canvas.height = region.h
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(image, region.x, region.y, region.w, region.h, 0, 0, region.w, region.h)
    return new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => b && resolve(b), 'image/png')
    })
  }, [])

  const downloadAll = useCallback(async () => {
    if (snapshots.length === 0) {
      toast.error('Save a snapshot first.')
      return null
    }
    const files: { name: string; blob: Blob }[] = []
    for (const snap of snapshots) {
      for (const region of snap.regions) {
        const blob = await cropRegion(region, snap.image)
        if (blob) files.push({ name: `${snap.name}-${region.label}.png`, blob })
      }
    }
    if (files.length === 0) {
      toast.error('No regions to download.')
      return null
    }
    return files
  }, [snapshots, cropRegion])

  const [downloadFiles, setDownloadFiles] = useState<{ name: string; blob: Blob }[] | null>(null)

  const handleDownload = useCallback(async () => {
    const files = await downloadAll()
    if (files) setDownloadFiles(files)
  }, [downloadAll])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your board photos are processed in this tab with the Canvas API. Nothing is uploaded." />

      <div className="space-y-2">
        <Label>Board photo</Label>
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">Upload photo</Button>
        {input}
      </div>

      {imageSrc && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              width={imgDims?.w ?? 800}
              height={imgDims?.h ?? 600}
              className="max-h-[70vh] w-full cursor-crosshair"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            />
          </div>

          {regions.length > 0 && (
            <div className="space-y-2">
              <Label>Regions ({regions.length})</Label>
              <div className="flex flex-wrap gap-2">
                {regions.map((r) => (
                  <div key={r.id} className="flex items-center gap-2 rounded-md border border-border px-3 py-2">
                    <Input
                      value={r.label}
                      onChange={(e) =>
                        setRegions((prev) =>
                          prev.map((p) => (p.id === r.id ? { ...p, label: e.target.value } : p))
                        )
                      }
                      className="min-h-11 w-32"
                      aria-label={`Region ${r.id} label`}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => setRegions((prev) => prev.filter((p) => p.id !== r.id))}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={saveSnapshot} className="min-h-11">Save snapshot</Button>
            <Button onClick={handleDownload} variant="outline" className="min-h-11">Prepare ZIP</Button>
            {downloadFiles && <DownloadAllButton files={downloadFiles} archiveName="board-snapshots.zip" />}
          </div>
        </div>
      )}

      {snapshots.length > 0 && (
        <div className="space-y-4">
          <Label>Snapshots ({snapshots.length})</Label>
          <div className="grid gap-4 sm:grid-cols-2">
            {snapshots.map((snap, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <div className="mb-2 font-medium">{snap.name}</div>
                <div className="grid grid-cols-2 gap-2">
                  {snap.regions.map((region) => (
                    <div key={region.id} className="text-xs text-muted-foreground">
                      {region.label}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
