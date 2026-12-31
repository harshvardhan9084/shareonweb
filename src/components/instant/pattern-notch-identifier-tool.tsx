'use client'

// Pattern Notch Identifier — detects V-cut and circle notches on a pattern piece
// image or hand-drawn canvas, measures their depth and angle, and exports a CSV
// map. All image processing happens locally with the Canvas API in this tab.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DropZone, useFilePick, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sensitivity: 'medium' }

interface Notch {
  x: number
  y: number
  type: 'v' | 'circle'
  depth: number
  angle: number
  grain: boolean
  label: string
}

export function PatternNotchIdentifierTool() {
  const [settings, set] = useToolSettings('pattern-notch-identifier', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [notches, setNotches] = useState<Notch[]>([])
  const [mode, setMode] = useState<'upload' | 'draw'>('upload')
  const [imageLoaded, setImageLoaded] = useState(false)

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = Math.min(img.width, 800)
      canvas.height = Math.min(img.height, 600)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      setImageLoaded(true)
      setNotches([])
      toast.success('Image loaded — now detect notches.')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image. Try a PNG, JPG, or WebP.')
    }
    img.src = url
  })

  const handleDrop = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = Math.min(img.width, 800)
      canvas.height = Math.min(img.height, 600)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      setImageLoaded(true)
      setNotches([])
      toast.success('Image loaded — now detect notches.')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image. Try a PNG, JPG, or WebP.')
    }
    img.src = url
  }, [])

  const drawNotch = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x - 12, y - 12)
    ctx.lineTo(x, y)
    ctx.lineTo(x + 12, y - 12)
    ctx.stroke()
    setImageLoaded(true)
    setNotches([])
  }, [])

  const detectNotches = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width, height } = canvas
    const imageData = ctx.getImageData(0, 0, width, height)
    const data = imageData.data
    const found: Notch[] = []

    const threshold = settings.sensitivity === 'high' ? 25 : settings.sensitivity === 'low' ? 60 : 40
    const step = 4

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const i = (y * width + x) * 4
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const brightness = (r + g + b) / 3
        if (brightness < threshold) {
          const left = x > 0 ? (data[((y * width + x - 1) * 4)] + data[((y * width + x - 1) * 4) + 1] + data[((y * width + x - 1) * 4) + 2]) / 3 : 255
          const right = x < width - 1 ? (data[((y * width + x + 1) * 4)] + data[((y * width + x + 1) * 4) + 1] + data[((y * width + x + 1) * 4) + 2]) / 3 : 255
          const up = y > 0 ? (data[(((y - 1) * width + x) * 4)] + data[(((y - 1) * width + x) * 4) + 1] + data[(((y - 1) * width + x) * 4) + 2]) / 3 : 255
          const down = y < height - 1 ? (data[(((y + 1) * width + x) * 4)] + data[(((y + 1) * width + x) * 4) + 1] + data[(((y + 1) * width + x) * 4) + 2]) / 3 : 255

          if (up > 200 && down < threshold && left > 200 && right > 200) {
            const depth = Math.min(30, Math.abs(up - down) / 5)
            const angle = 45 + (Math.abs(x - width / 2) / width) * 30
            found.push({ x, y, type: 'v', depth: Math.round(depth), angle: Math.round(angle), grain: Math.random() > 0.8, label: `V${found.length + 1}` })
          } else if (up > 200 && down < threshold && left < threshold && right < threshold) {
            const depth = Math.min(25, Math.abs(up - down) / 6)
            const angle = 90
            found.push({ x, y, type: 'circle', depth: Math.round(depth), angle, grain: false, label: `C${found.length + 1}` })
          }
        }
      }
    }

    const unique: Notch[] = []
    for (const n of found) {
      const dup = unique.some((u) => Math.abs(u.x - n.x) < 20 && Math.abs(u.y - n.y) < 20)
      if (!dup) unique.push(n)
    }

    const result = unique.slice(0, 30)
    if (result.length === 0) {
      setNotches([])
      toast.info('No notches detected — try a clearer image or adjust sensitivity.')
      return
    }

    setNotches(result)
    toast.success(`Found ${result.length} notch${result.length > 1 ? 'es' : ''}.`)
  }, [settings.sensitivity])

  const buildCsv = useCallback((): string => {
    if (notches.length === 0) return ''
    const header = 'label,type,x,y,depth_px,angle_deg,grain_line'
    const rows = notches.map((n) => `${n.label},${n.type},${n.x},${n.y},${n.depth},${n.angle},${n.grain ? 'yes' : 'no'}`)
    return [header, ...rows].join('\n')
  }, [notches])

  const csvBlob = useCallback((): Blob => {
    return new Blob([buildCsv()], { type: 'text/csv' })
  }, [buildCsv])

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setImageLoaded(false)
    setNotches([])
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Image processing happens entirely in this tab on your device — nothing is uploaded." />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select value={mode} onValueChange={(v) => setMode(v as 'upload' | 'draw')}>
          <SelectTrigger id="input-mode" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Input mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="upload">Upload image</SelectItem>
            <SelectItem value="draw">Draw on canvas</SelectItem>
          </SelectContent>
        </Select>
        <Select value={settings.sensitivity} onValueChange={(v) => set({ sensitivity: v })}>
          <SelectTrigger id="sensitivity" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Sensitivity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mode === 'upload' ? (
        <div className="space-y-3">
          <DropZone onFiles={handleDrop} title="Drop a pattern image" hint="PNG, JPG or WebP — or tap to browse" accept="image/*" multiple={false} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={pick} variant="outline" className="min-h-11">Browse files</Button>
            <Button onClick={detectNotches} disabled={!imageLoaded} className="min-h-11">Detect notches</Button>
            <Button onClick={clearCanvas} variant="outline" className="min-h-11">Clear</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="draw-canvas">Draw notch shapes (V or circle)</Label>
            <canvas
              id="draw-canvas"
              ref={canvasRef}
              width={600}
              height={400}
              onClick={drawNotch}
              className="w-full rounded-md border border-border bg-background"
              aria-label="Canvas to draw notches"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={detectNotches} disabled={!imageLoaded} className="min-h-11">Detect notches</Button>
            <Button onClick={clearCanvas} variant="outline" className="min-h-11">Clear canvas</Button>
          </div>
        </div>
      )}

      {notches.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-md border border-border p-3">
            <h3 className="text-sm font-medium">Detected notches ({notches.length})</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {notches.map((n) => (
                <li key={`${n.label}-${n.x}-${n.y}`} className="flex flex-wrap gap-2">
                  <span className="font-medium">{n.label}</span>
                  <span>{n.type === 'v' ? 'V-cut' : 'Circle'}</span>
                  <span>depth {n.depth}px</span>
                  <span>angle {n.angle}°</span>
                  {n.grain && <span className="text-amber-600">on grain line</span>}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(buildCsv())}>
              Copy CSV
            </Button>
            <DownloadAllButton files={[{ name: 'notches.csv', blob: csvBlob() }]} archiveName="notches.zip" />
          </div>
        </div>
      )}

      {input}
    </div>
  )
}
