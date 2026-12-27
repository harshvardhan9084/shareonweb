'use client'

// Serger Thread Tension Viewer — analyzes a serger seam photo to estimate
// relative thread tension by measuring loop geometry, fully on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useFilePick, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sensitivity: 50 }

type LoopStatus = 'loose' | 'balanced' | 'tight'

interface Loop {
  x: number
  y: number
  height: number
  angle: number
  status: LoopStatus
  label: string
  suggestion: string
}

function analyzeSeam(image: HTMLImageElement, sensitivity: number): Loop[] {
  const canvas = document.createElement('canvas')
  const w = 320
  const h = Math.round((image.height / image.width) * w)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return []
  ctx.drawImage(image, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data

  // Find dark thread pixels (threshold on luminance)
  const points: { x: number; y: number }[] = []
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4
      const lum = (data[i] + data[i + 1] + data[i + 2]) / 3
      if (lum < 120) points.push({ x, y })
    }
  }
  if (points.length < 50) return []

  // Cluster into 4 groups via simple k-means on y positions
  const clusters: { x: number; y: number }[][] = [[], [], [], []]
  const sorted = [...points].sort((a, b) => a.y - b.y)
  const chunk = Math.ceil(sorted.length / 4)
  for (let i = 0; i < 4; i++) {
    clusters[i] = sorted.slice(i * chunk, (i + 1) * chunk)
  }

  return clusters.map((cluster, idx) => {
    const cx = cluster.reduce((s, p) => s + p.x, 0) / cluster.length
    const cy = cluster.reduce((s, p) => s + p.y, 0) / cluster.length
    const heights = cluster.map((p) => Math.abs(p.y - cy))
    const avgHeight = heights.reduce((s, v) => s + v, 0) / heights.length
    const spread = Math.sqrt(heights.reduce((s, v) => s + (v - avgHeight) ** 2, 0) / heights.length)
    const angle = Math.atan2(spread, avgHeight + 1) * (180 / Math.PI)

    const threshold = 8 + (sensitivity / 100) * 10
    let status: LoopStatus = 'balanced'
    if (spread > avgHeight * 0.9 + threshold) status = 'loose'
    else if (spread < avgHeight * 0.4 - threshold) status = 'tight'

    const labels = ['Left needle', 'Right needle', 'Upper looper', 'Lower looper']
    const dir = status === 'loose' ? '+1' : status === 'tight' ? '-1' : '0'

    return {
      x: cx,
      y: cy,
      height: avgHeight,
      angle,
      status,
      label: labels[idx],
      suggestion: `${labels[idx]} ${dir}`,
    }
  })
}

export function SergerThreadTensionViewerTool() {
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [loops, setLoops] = useState<Loop[]>([])
  const [warning, setWarning] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [settings, set] = useToolSettings('serger-thread-tension-viewer', DEFAULTS)

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files[0]
      if (!file) return
      if (!file.type.startsWith('image/')) {
        toast.error('Please choose an image file.')
        return
      }
      const url = URL.createObjectURL(file)
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        setImageUrl(url)
        const result = analyzeSeam(img, settings.sensitivity)
        if (result.length < 4) {
          setWarning('Fewer than four thread loops detected — crop to one seam section and retry.')
          setLoops([])
        } else {
          setWarning(null)
          setLoops(result)
        }
      }
      img.src = url
    },
    [settings.sensitivity]
  )

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const retry = useCallback(() => {
    setLoops([])
    setWarning(null)
    setImageUrl(null)
  }, [])

  const summary = loops
    .filter((l) => l.status !== 'balanced')
    .map((l) => l.suggestion)
    .join('; ')

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The photo is analyzed in this tab with the Canvas API. Nothing is uploaded." />
      {input}
      {!imageUrl && (
        <div className="space-y-4">
          <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
            Upload seam photo
          </Button>
          <p className="text-sm text-muted-foreground">
            Show one serger seam section with all four threads visible.
          </p>
        </div>
      )}
      {imageUrl && (
        <div className="space-y-4">
          <div className="relative inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageUrl} alt="Serger seam" className="max-w-full rounded-md border" />
            {loops.map((loop, i) => (
              <div
                key={i}
                className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                style={{
                  left: `${(loop.x / 320) * 100}%`,
                  top: `${(loop.y / 320) * 100}%`,
                  background:
                    loop.status === 'loose'
                      ? 'rgb(239 68 68 / 0.7)'
                      : loop.status === 'tight'
                        ? 'rgb(234 179 8 / 0.7)'
                        : 'rgb(34 197 94 / 0.7)',
                }}
              />
            ))}
          </div>
          {warning && <p className="text-sm text-destructive">{warning}</p>}
          {loops.length > 0 && (
            <Card className="space-y-3 p-4">
              <h3 className="font-semibold">Tension summary</h3>
              <div className="space-y-2">
                {loops.map((loop, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="text-sm">{loop.label}</span>
                    <Badge
                      variant={
                        loop.status === 'loose' ? 'destructive' : loop.status === 'tight' ? 'secondary' : 'default'
                      }
                    >
                      {loop.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{loop.suggestion}</span>
                  </div>
                ))}
              </div>
              {summary && (
                <div className="flex items-center gap-2">
                  <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm">{summary}</code>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(summary)}>
                    Copy
                  </Button>
                </div>
              )}
            </Card>
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="min-h-11" onClick={retry}>
              New photo
            </Button>
            <Button variant="outline" className="min-h-11" onClick={pick}>
              Replace
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
