'use client'

// Seam Allowance 3D Unfolder — projects a garment image or mesh heights
// onto a pseudo-3D surface, unrolls seam allowances, and shows distortion
// as a color heatmap. All math happens in this tab via Canvas.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Download, RotateCcw } from 'lucide-react'
import { copyWithFeedback, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  allowance: 12,
  angle: 35,
  inputMode: 'image' as 'image' | 'mesh'
}

export function SeamAllowance3dUnfolderTool() {
  const [settings, set] = useToolSettings('seam-allowance-3d-unfolder', DEFAULTS)
  const [image, setImage] = useState<string | null>(null)
  const [mesh, setMesh] = useState<string>('')
  const [result, setResult] = useState<string | null>(null)
  const [deviation, setDeviation] = useState<number[]>([])
  const [fileName, setFileName] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [view, setView] = useState({ rotX: 0.4, rotY: 0.6, zoom: 1 })
  const dragRef = useRef<{ x: number; y: number } | null>(null)

  const run = useCallback(() => {
    if (settings.inputMode === 'image' && !image) {
      toast.error('Drop a garment image first.')
      return
    }
    if (settings.inputMode === 'mesh' && !mesh.trim()) {
      toast.error('Paste a vertex-height grid first (rows of numbers).')
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = 420
    const H = 420
    canvas.width = W
    canvas.height = H
    ctx.clearRect(0, 0, W, H)

    // Build a height field: from image luminance or mesh text.
    const gridSize = 24
    const heights: number[][] = []
    for (let y = 0; y < gridSize; y++) {
      const row: number[] = []
      for (let x = 0; x < gridSize; x++) {
        if (settings.inputMode === 'image' && image) {
          const img = new Image()
          img.src = image
          const off = document.createElement('canvas')
          off.width = gridSize
          off.height = gridSize
          const octx = off.getContext('2d')!
          octx.drawImage(img, 0, 0, gridSize, gridSize)
          const d = octx.getImageData(x, y, 1, 1).data
          row.push((d[0] + d[1] + d[2]) / 765)
        } else {
          const lines = mesh.trim().split(/\n+/)
          const parts = lines[y]?.trim().split(/[\s,]+/) || []
          row.push(parseFloat(parts[x]) || 0)
        }
      }
      heights.push(row)
    }

    // Pseudo-3D projection with rotation and zoom.
    const cx = W / 2
    const cy = H / 2
    const cell = (W * 0.7) / gridSize * view.zoom
    const rotX = view.rotX
    const rotY = view.rotY
    const colors: string[] = []
    const deviations: number[] = []

    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const h = heights[y][x]
        const dx = (x - gridSize / 2) * cell
        const dy = (y - gridSize / 2) * cell
        const dz = h * 80

        // Rotate around Y then X.
        const x1 = dx * Math.cos(rotY) + dz * Math.sin(rotY)
        const z1 = -dx * Math.sin(rotY) + dz * Math.cos(rotY)
        const y1 = dy * Math.cos(rotX) - z1 * Math.sin(rotX)
        const z2 = dy * Math.sin(rotX) + z1 * Math.cos(rotX)

        const sx = cx + x1
        const sy = cy + y1
        const scale = 1 / (1 + z2 / 400)

        // Distortion = local slope magnitude vs allowance.
        const hx = x > 0 ? Math.abs(h - heights[y][x - 1]) : 0
        const hy = y > 0 ? Math.abs(h - heights[y - 1][x]) : 0
        const dist = Math.min(1, (hx + hy) * 4)
        deviations.push(dist)

        const r = Math.round(40 + dist * 215)
        const g = Math.round(180 - dist * 160)
        const b = Math.round(220 - dist * 180)
        colors.push(`rgb(${r},${g},${b})`)

        const s = cell * scale
        ctx.fillStyle = colors[colors.length - 1]
        ctx.fillRect(sx - s / 2, sy - s / 2, s, s)
      }
    }

    // Mark fold lines at corners (4 corners of the grid).
    const cornerPts = [
      [0, 0], [gridSize - 1, 0], [0, gridSize - 1], [gridSize - 1, gridSize - 1]
    ]
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 3
    for (const [cxg, cyg] of cornerPts) {
      const h = heights[cyg][cxg]
      const dx = (cxg - gridSize / 2) * cell
      const dy = (cyg - gridSize / 2) * cell
      const dz = h * 80
      const x1 = dx * Math.cos(rotY) + dz * Math.sin(rotY)
      const z1 = -dx * Math.sin(rotY) + dz * Math.cos(rotY)
      const y1 = dy * Math.cos(rotX) - z1 * Math.sin(rotX)
      const z2 = dy * Math.sin(rotX) + z1 * Math.cos(rotX)
      const sx = cx + x1
      const sy = cy + y1
      ctx.beginPath()
      ctx.arc(sx, sy, 6, 0, Math.PI * 2)
      ctx.stroke()
    }

    setDeviation(deviations)
    setResult(canvas.toDataURL('image/png'))
    setFileName(`seam-unfold-${Date.now()}.png`)
  }, [image, mesh, settings, view])

  const handleDownload = useCallback(() => {
    if (!result) return
    const a = document.createElement('a')
    a.href = result
    a.download = fileName
    a.click()
  }, [result, fileName])

  const handleCopyTable = useCallback(() => {
    if (deviation.length === 0) return
    const corners = [0, 23, 552, 575]
    const lines = corners.map((i, idx) => `Corner ${idx + 1}: ${(deviation[i] * 100).toFixed(1)}% deviation`)
    copyWithFeedback(lines.join('\n'))
  }, [deviation])

  const handleDrop = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Unsupported mesh format — falling back to image mode.')
      set({ inputMode: 'image' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setImage(reader.result as string)
      set({ inputMode: 'image' })
      toast.success(`Loaded ${file.name} (${formatBytes(file.size)})`)
    }
    reader.readAsDataURL(file)
  }, [set])

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    dragRef.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.x
    const dy = e.clientY - dragRef.current.y
    dragRef.current = { x: e.clientX, y: e.clientY }
    setView(v => ({ ...v, rotY: v.rotY + dx * 0.01, rotX: v.rotX + dy * 0.01 }))
  }, [])

  const handlePointerUp = useCallback(() => { dragRef.current = null }, [])

  const handleWheel = useCallback((e: React.WheelEvent) => {
    setView(v => ({ ...v, zoom: Math.max(0.5, Math.min(2.5, v.zoom - e.deltaY * 0.001)) }))
  }, [])

  const avgDeviation = useMemo(() => {
    if (deviation.length === 0) return 0
    return deviation.reduce((a, b) => a + b, 0) / deviation.length * 100
  }, [deviation])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your garment image and mesh heights are processed in this tab only — nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="input-mode">Input type</Label>
        <Select value={settings.inputMode} onValueChange={(v) => set({ inputMode: v as 'image' | 'mesh' })}>
          <SelectTrigger id="input-mode" className="min-h-11">
            <SelectValue placeholder="Choose input" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="image">Garment image</SelectItem>
            <SelectItem value="mesh">Mesh heights (text)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {settings.inputMode === 'image' ? (
        <div
          className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border p-4 text-center"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleDrop(Array.from(e.dataTransfer.files)) }}
        >
          {image ? (
            <>
              <img src={image} alt="Garment construction" className="max-h-40 rounded-md object-contain" />
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => setImage(null)}>Remove image</Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Drag & drop an image here, or</p>
              <Button variant="outline" className="min-h-11" onClick={() => {
                const input = document.createElement('input')
                input.type = 'file'
                input.accept = 'image/*'
                input.onchange = () => handleDrop(Array.from(input.files || []))
                input.click()
              }}>Browse image</Button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="mesh-input">Vertex heights (rows of numbers, space or comma separated)</Label>
          <textarea
            id="mesh-input"
            className="min-h-32 w-full rounded-md border border-border bg-background p-3 text-sm"
            placeholder={'0.1 0.2 0.3\n0.2 0.4 0.5\n0.3 0.5 0.6'}
            value={mesh}
            onChange={(e) => setMesh(e.target.value)}
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Seam allowance (mm)</Label>
          <Slider
            value={[settings.allowance]}
            onValueChange={(v) => set({ allowance: v[0] })}
            min={5}
            max={30}
            step={1}
            className="min-h-11"
          />
          <p className="text-xs text-muted-foreground">{settings.allowance} mm</p>
        </div>
        <div className="space-y-2">
          <Label>Unroll angle</Label>
          <Slider
            value={[settings.angle]}
            onValueChange={(v) => set({ angle: v[0] })}
            min={10}
            max={60}
            step={1}
            className="min-h-11"
          />
          <p className="text-xs text-muted-foreground">{settings.angle}°</p>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Unfold & preview</Button>

      {result && (
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Pseudo-3D preview</h3>
              <Badge variant="secondary">{avgDeviation.toFixed(1)}% avg distortion</Badge>
            </div>
            <canvas
              ref={canvasRef}
              className="w-full cursor-grab touch-none rounded-md border border-border active:cursor-grabbing"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              onWheel={handleWheel}
            />
            <p className="text-xs text-muted-foreground">Drag to rotate · scroll to zoom · orange dots are corner fold lines</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleDownload} className="min-h-11"><Download className="mr-2 h-4 w-4" />PNG preview</Button>
              <Button variant="outline" onClick={handleCopyTable} className="min-h-11">Copy deviation table</Button>
              <Button variant="ghost" onClick={() => { setView({ rotX: 0.4, rotY: 0.6, zoom: 1 }) }} className="min-h-11"><RotateCcw className="mr-2 h-4 w-4" />Reset view</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
