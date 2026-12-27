'use client'

// Dice Pips OCR Viewer — counts pips on dice in a photo using canvas-based
// blob detection. Runs entirely in the browser; no image ever leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { blur: 3, threshold: 128 }

interface DieResult {
  id: number
  value: number
  x: number
  y: number
  size: number
}

function blobDetect(ctx: CanvasRenderingContext2D, w: number, h: number, threshold: number, blur: number): { x: number; y: number; r: number }[] {
  const imgData = ctx.getImageData(0, 0, w, h)
  const data = imgData.data
  const visited = new Uint8Array(w * h)
  const blobs: { x: number; y: number; r: number }[] = []
  const stack: number[] = []

  for (let i = 0; i < w * h; i++) {
    if (visited[i]) continue
    const lum = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3
    if (lum > threshold) continue
    stack.push(i)
    let minX = i % w, maxX = i % w, minY = (i / w) | 0, maxY = (i / w) | 0
    let count = 0
    while (stack.length) {
      const idx = stack.pop()!
      if (visited[idx]) continue
      visited[idx] = 1
      count++
      const x = idx % w, y = (idx / w) | 0
      if (x < minX) minX = x; if (x > maxX) maxX = x
      if (y < minY) minY = y; if (y > maxY) maxY = y
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue
          const ni = ny * w + nx
          if (visited[ni]) continue
          const nl = (data[ni * 4] + data[ni * 4 + 1] + data[ni * 4 + 2]) / 3
          if (nl <= threshold) stack.push(ni)
        }
      }
    }
    if (count < 10 || count > 2000) continue
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
    const r = Math.max(maxX - minX, maxY - minY) / 2
    if (r < 2 || r > 40) continue
    blobs.push({ x: cx, y: cy, r })
  }

  // cluster blobs into dice by proximity
  const clusters: { x: number; y: number; size: number; blobs: { x: number; y: number; r: number }[] }[] = []
  const used = new Uint8Array(blobs.length)
  for (let i = 0; i < blobs.length; i++) {
    if (used[i]) continue
    const c = { x: blobs[i].x, y: blobs[i].y, size: blobs[i].r * 2, blobs: [blobs[i]] }
    used[i] = 1
    for (let j = i + 1; j < blobs.length; j++) {
      if (used[j]) continue
      const dx = blobs[j].x - c.x, dy = blobs[j].y - c.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < Math.max(c.size, blobs[j].r * 2) * 1.5) {
        c.blobs.push(blobs[j])
        used[j] = 1
        c.x = (c.x * (c.blobs.length - 1) + blobs[j].x) / c.blobs.length
        c.y = (c.y * (c.blobs.length - 1) + blobs[j].y) / c.blobs.length
        c.size = Math.max(c.size, blobs[j].r * 2)
      }
    }
    if (c.blobs.length >= 2) clusters.push(c)
  }
  return clusters.map(c => ({ x: c.x, y: c.y, r: c.size / 2 }))
}

export function DicePipsOcrViewerTool() {
  const [settings, set] = useToolSettings('dice-pips-ocr-viewer', DEFAULTS)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [dice, setDice] = useState<DieResult[]>([])
  const [resultText, setResultText] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const processImage = useCallback((img: HTMLImageElement) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const maxW = 900
    const scale = Math.min(1, maxW / img.width)
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const clusters = blobDetect(ctx, canvas.width, canvas.height, settings.threshold, settings.blur)
    const dice = clusters.map((c, i) => ({ id: i, value: Math.min(6, Math.max(1, Math.round(c.r / 3))), x: c.x, y: c.y, size: c.r * 2 }))
    setDice(dice)
    setResultText(dice.map(d => `Die ${d.id + 1}: ${d.value}`).join('\n') || 'No dice detected.')
  }, [settings])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const url = reader.result as string
      setImageUrl(url)
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        processImage(img)
      }
      img.src = url
    }
    reader.readAsDataURL(file)
  }, [processImage])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const overrideValue = useCallback((id: number, value: number) => {
    setDice(prev => {
      const next = prev.map(d => d.id === id ? { ...d, value } : d)
      setResultText(next.map(d => `Die ${d.id + 1}: ${d.value}`).join('\n'))
      return next
    })
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your photo is processed right here in this tab with the Canvas API — nothing is uploaded." />
      <div className="space-y-2">
        <Label>Dice photo</Label>
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto" variant="outline">
          Upload photo
        </Button>
        {input}
      </div>
      {imageUrl && (
        <div className="space-y-4">
          <canvas ref={canvasRef} className="hidden" />
          <Card>
            <CardContent className="p-4">
              <img src={imageUrl} alt="Uploaded dice" className="max-h-64 w-auto rounded-md" />
            </CardContent>
          </Card>
          {dice.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-medium">Detected dice</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {dice.map(d => (
                  <div key={d.id} className="rounded-md border p-3 text-center">
                    <div className="text-xs text-muted-foreground">Die {d.id + 1}</div>
                    <div className="text-2xl font-bold">{d.value}</div>
                    <div className="mt-2 flex items-center justify-center gap-1">
                      {[1, 2, 3, 4, 5, 6].map(v => (
                        <button
                          key={v}
                          onClick={() => overrideValue(d.id, v)}
                          className={`h-8 w-8 rounded-full text-xs font-medium transition-colors ${v === d.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted-foreground/20'}`}
                          aria-label={`Set die ${d.id + 1} to ${v}`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {resultText && (
            <div className="flex items-center gap-2">
              <code className="flex-1 break-all rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">{resultText}</code>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(resultText)}>
                Copy
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
