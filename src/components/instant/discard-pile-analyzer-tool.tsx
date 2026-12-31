'use client'

// Discard Pile Analyzer — counts card regions in an uploaded image
// using simple color segmentation, all on-device with the Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { minRegion: 30 }

export function DiscardPileAnalyzerTool() {
  const [settings, set] = useToolSettings('discard-pile-analyzer', DEFAULTS)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [regions, setRegions] = useState<{ color: string; x: number; y: number; w: number; h: number }[]>([])
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const analyze = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        const canvas = canvasRef.current
        if (!canvas) return
        const maxW = 800
        const scale = Math.min(1, maxW / img.width)
        canvas.width = Math.floor(img.width * scale)
        canvas.height = Math.floor(img.height * scale)
        setCanvasSize({ width: canvas.width, height: canvas.height })
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const colorCounts: Record<string, number> = {}
        const regionList: { color: string; x: number; y: number; w: number; h: number }[] = []
        const visited = new Uint8Array(canvas.width * canvas.height)
        const min = settings.minRegion

        const classify = (r: number, g: number, b: number) => {
          const max = Math.max(r, g, b)
          const minC = Math.min(r, g, b)
          if (max - minC < 30) return 'gray'
          if (r === max) return 'red'
          if (g === max) return 'green'
          return 'blue'
        }

        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            const idx = (y * canvas.width + x) * 4
            if (visited[y * canvas.width + x]) continue
            const color = classify(data[idx], data[idx + 1], data[idx + 2])
            const stack = [[x, y]]
            let area = 0
            let minX = x, maxX = x, minY = y, maxY = y
            while (stack.length) {
              const [cx, cy] = stack.pop()!
              const ci = cy * canvas.width + cx
              if (visited[ci]) continue
              visited[ci] = 1
              area++
              if (cx < minX) minX = cx
              if (cx > maxX) maxX = cx
              if (cy < minY) minY = cy
              if (cy > maxY) maxY = cy
              const ni = ci * 4
              const nc = classify(data[ni], data[ni + 1], data[ni + 2])
              if (nc !== color) continue
              if (cx > 0 && !visited[ci - 1]) stack.push([cx - 1, cy])
              if (cx < canvas.width - 1 && !visited[ci + 1]) stack.push([cx + 1, cy])
              if (cy > 0 && !visited[ci - canvas.width]) stack.push([cx, cy - 1])
              if (cy < canvas.height - 1 && !visited[ci + canvas.width]) stack.push([cx, cy + 1])
            }
            if (area >= min) {
              colorCounts[color] = (colorCounts[color] || 0) + 1
              regionList.push({ color, x: minX, y: minY, w: maxX - minX, h: maxY - minY })
            }
          }
        }
        setCounts(colorCounts)
        setRegions(regionList)
        setImageSrc(img.src)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [settings.minRegion])

  const correctRegion = useCallback((index: number, newColor: string) => {
    setRegions((prev) => {
      const next = [...prev]
      const oldColor = next[index].color
      next[index] = { ...next[index], color: newColor }
      setCounts((prevCounts) => {
        const updated = { ...prevCounts }
        updated[oldColor] = Math.max(0, (updated[oldColor] || 1) - 1)
        if (updated[oldColor] === 0) delete updated[oldColor]
        updated[newColor] = (updated[newColor] || 0) + 1
        return updated
      })
      return next
    })
  }, [])

  const exportCSV = useCallback(() => {
    const rows = [['Color', 'Count'], ...Object.entries(counts).map(([c, n]) => [c, String(n)])]
    const csv = rows.map((r) => r.join(',')).join('\n')
    copyWithFeedback(csv)
  }, [counts])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All image analysis happens in this tab. Your photo never leaves your device." />
      <DropZone
        onFiles={(files) => {
          const file = files[0]
          if (!file) return
          if (!file.type.startsWith('image/')) {
            toast.error('Please upload an image file.')
            return
          }
          analyze(file)
        }}
        title="Upload a discard pile photo"
        hint="PNG or JPG — analyzed locally"
        accept="image/*"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="min-region">Minimum region size (px)</Label>
        <input
          id="min-region"
          type="number"
          min={10}
          max={200}
          value={settings.minRegion}
          onChange={(e) => set({ minRegion: Number(e.target.value) })}
          className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      {imageSrc && (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-md border border-border">
            <canvas ref={canvasRef} className="w-full h-auto" />
            {regions.map((r, i) => (
              <button
                key={i}
                onClick={() => {
                  const colors = ['red', 'green', 'blue', 'gray']
                  const next = colors[(colors.indexOf(r.color) + 1) % colors.length]
                  correctRegion(i, next)
                }}
                className="absolute rounded-sm border-2 border-white/70 bg-black/10 min-h-11 min-w-11"
                style={{ left: `${(r.x / canvasSize.width) * 100}%`, top: `${(r.y / canvasSize.height) * 100}%`, width: `${(r.w / canvasSize.width) * 100}%`, height: `${(r.h / canvasSize.height) * 100}%` }}
                aria-label={`Region ${i + 1} — ${r.color}. Tap to change.`}
              />
            ))}
          </div>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">Detected counts</h2>
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportCSV}>
                Copy CSV
              </Button>
            </div>
            <div className="space-y-2">
              {Object.entries(counts).length === 0 ? (
                <p className="text-sm text-muted-foreground">No regions detected yet.</p>
              ) : (
                Object.entries(counts).map(([color, count]) => (
                  <div key={color} className="flex items-center justify-between">
                    <Badge variant="secondary" className="capitalize">{color}</Badge>
                    <span className="text-sm font-medium">{count}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
          <p className="text-xs text-muted-foreground">Tap any highlighted region to cycle its color classification.</p>
        </div>
      )}
    </div>
  )
}
