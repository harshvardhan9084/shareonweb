'use client'

// Meeples Count Photo — counts meeples/tokens in a photo via canvas thresholding.
// All processing happens in the browser with the Canvas API; no server involved.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { useFilePick, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { sensitivity: 30 }

export function MeeplesCountPhotoTool() {
  const [settings, set] = useToolSettings('meeples-count-photo', DEFAULTS)
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [count, setCount] = useState(0)
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const processImage = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = img.naturalWidth
    const h = img.naturalHeight
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, w, h)
    const data = imageData.data
    const visited = new Uint8Array(w * h)
    const threshold = settings.sensitivity
    const blobs: { x: number; y: number; w: number; h: number }[] = []

    const isForeground = (x: number, y: number) => {
      const i = (y * w + x) * 4
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const a = data[i + 3]
      if (a < 50) return false
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const sat = max === 0 ? 0 : (max - min) / max
      const val = max / 255
      return sat * val * 100 > threshold
    }

    const flood = (sx: number, sy: number) => {
      const stack: [number, number][] = [[sx, sy]]
      let minX = sx, maxX = sx, minY = sy, maxY = sy
      let size = 0
      while (stack.length) {
        const [cx, cy] = stack.pop()!
        const idx = cy * w + cx
        if (visited[idx]) continue
        visited[idx] = 1
        size++
        if (cx < minX) minX = cx
        if (cx > maxX) maxX = cx
        if (cy < minY) minY = cy
        if (cy > maxY) maxY = cy
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue
            const nx = cx + dx
            const ny = cy + dy
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue
            const nIdx = ny * w + nx
            if (!visited[nIdx] && isForeground(nx, ny)) {
              stack.push([nx, ny])
            }
          }
        }
      }
      if (size >= 5) {
        blobs.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 })
      }
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x
        if (!visited[idx] && isForeground(x, y)) {
          flood(x, y)
        }
      }
    }

    // Draw bounding boxes
    ctx.strokeStyle = '#22c55e'
    ctx.lineWidth = Math.max(2, Math.round(w / 300))
    for (const blob of blobs) {
      ctx.strokeRect(blob.x, blob.y, blob.w, blob.h)
    }
    setCount(blobs.length)
    canvas.toBlob((blob) => {
      if (blob) setProcessedBlob(blob)
    }, 'image/png')
  }, [settings.sensitivity])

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
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imageRef.current = img
        setImageSrc(reader.result as string)
        processImage(img)
      }
      img.onerror = () => toast.error('Could not read that image.')
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [processImage])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const downloadProcessed = useCallback(() => {
    if (processedBlob) {
      downloadBlob(processedBlob, 'meeples-count.png')
    }
  }, [processedBlob])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The photo is processed in this tab with the Canvas API and never leaves your device." />
      {input}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={pick} className="min-h-11 flex-1">
          Upload Photo
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor="sensitivity">Sensitivity: {settings.sensitivity}</Label>
        <Slider
          id="sensitivity"
          min={5}
          max={80}
          step={1}
          value={[settings.sensitivity]}
          onValueChange={(value) => set({ sensitivity: value[0] })}
          className="min-h-11"
        />
      </div>
      {imageSrc && (
        <div className="space-y-3">
          <div className="rounded-lg border bg-background p-2">
            <canvas ref={canvasRef} className="h-auto w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <p className="text-sm font-medium">
              Detected: <span className="text-lg font-bold">{count}</span> {count === 1 ? 'meeple' : 'meeples'}
            </p>
            {processedBlob && (
              <DownloadAllButton
                files={[{ name: 'meeples-count.png', blob: processedBlob }]}
                archiveName="meeples-count.zip"
              />
            )}
            {processedBlob && (
              <Button variant="outline" className="min-h-11" onClick={downloadProcessed}>
                Download PNG
              </Button>
            )}
          </div>
        </div>
      )}
      {!imageSrc && (
        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Upload a photo of meeples or tokens to count them.
        </div>
      )}
    </div>
  )
}
