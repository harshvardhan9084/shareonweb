'use client'

// Garden Sun Map — computes shadow coverage across a garden bed grid from
// user-defined obstacles (fence, tree, building) using simple trigonometry.
// Everything runs on-device; the result is drawn on a canvas and can be
// downloaded as a PNG.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  length: 10,
  width: 6,
  startHour: 8,
  endHour: 18,
  obstacles: [] as { type: 'fence' | 'tree' | 'building'; x: number; y: number; height: number; size: number }[],
}

const GRID = 20
const SUN_ANGLE = 45 // degrees, solar elevation

export function GardenSunlightShadowMapperTool() {
  const [settings, set] = useToolSettings('garden-sunlight-shadow-mapper', DEFAULTS)
  const [length, setLength] = useState(String(settings.length))
  const [width, setWidth] = useState(String(settings.width))
  const [startHour, setStartHour] = useState(String(settings.startHour))
  const [endHour, setEndHour] = useState(String(settings.endHour))
  const [obstacleType, setObstacleType] = useState<'fence' | 'tree' | 'building'>('fence')
  const [obstacleX, setObstacleX] = useState('5')
  const [obstacleY, setObstacleY] = useState('3')
  const [obstacleHeight, setObstacleHeight] = useState('6')
  const [obstacleSize, setObstacleSize] = useState('2')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const bedLength = Math.max(1, Number(length) || 0)
  const bedWidth = Math.max(1, Number(width) || 0)
  const start = Math.max(0, Math.min(23, Number(startHour) || 8))
  const end = Math.max(start + 1, Math.min(24, Number(endHour) || 18))

  const obstacles = useMemo(() => settings.obstacles, [settings.obstacles])

  const addObstacle = useCallback(() => {
    const x = Number(obstacleX)
    const y = Number(obstacleY)
    const h = Number(obstacleHeight)
    const s = Number(obstacleSize)
    if (!x || !y || !h || !s) {
      toast.error('Fill in all obstacle fields.')
      return
    }
    if (x < 0 || x > bedLength || y < 0 || y > bedWidth) {
      toast.error('Obstacle position is outside the bed.')
      return
    }
    set({ obstacles: [...obstacles, { type: obstacleType, x, y, height: h, size: s }] })
    toast.success('Obstacle added.')
  }, [obstacleX, obstacleY, obstacleHeight, obstacleSize, obstacleType, obstacles, bedLength, bedWidth, set])

  const removeObstacle = useCallback((index: number) => {
    set({ obstacles: obstacles.filter((_, i) => i !== index) })
  }, [obstacles, set])

  const clearAll = useCallback(() => {
    set({ obstacles: [] })
    setLength('10')
    setWidth('6')
    setStartHour('8')
    setEndHour('18')
    toast.success('Reset to defaults.')
  }, [set])

  const computeSunHours = useCallback(() => {
    const hours = end - start
    if (hours <= 0) {
      toast.error('End hour must be after start hour.')
      return null
    }
    const grid = Array.from({ length: GRID }, () => Array(GRID).fill(hours))
    for (const ob of obstacles) {
      const shadowLen = ob.height / Math.tan((SUN_ANGLE * Math.PI) / 180)
      const ox = (ob.x / bedLength) * GRID
      const oy = (ob.y / bedWidth) * GRID
      const os = (ob.size / Math.max(bedLength, bedWidth)) * GRID
      const dir = { x: 1, y: 0.5 } // sun from upper-left
      for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID; j++) {
          const dx = i - ox
          const dy = j - oy
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < os) {
            grid[i][j] = 0
            continue
          }
          const proj = dx * dir.x + dy * dir.y
          const perp = Math.abs(dx * dir.y - dy * dir.x)
          if (proj > 0 && proj < shadowLen * (GRID / Math.max(bedLength, bedWidth)) && perp < os) {
            const shade = Math.max(0, 1 - perp / os) * Math.min(1, (shadowLen - proj) / shadowLen)
            grid[i][j] = Math.max(0, grid[i][j] - Math.round(shade * hours))
          }
        }
      }
    }
    return grid
  }, [obstacles, bedLength, bedWidth, start, end])

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const grid = computeSunHours()
    if (!grid) return
    const cellW = canvas.width / GRID
    const cellH = canvas.height / GRID
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const hours = grid[i][j]
        const max = end - start
        const ratio = max > 0 ? hours / max : 0
        const r = Math.round(255 - 200 * ratio)
        const g = Math.round(255 - 100 * ratio)
        const b = Math.round(255 - 250 * ratio)
        ctx.fillStyle = `rgb(${r},${g},${b})`
        ctx.fillRect(j * cellW, i * cellH, cellW, cellH)
      }
    }
    // Draw obstacles
    for (const ob of obstacles) {
      const ox = (ob.x / bedLength) * canvas.width
      const oy = (ob.y / bedWidth) * canvas.height
      const os = (ob.size / Math.max(bedLength, bedWidth)) * Math.min(canvas.width, canvas.height)
      ctx.fillStyle = '#333'
      ctx.beginPath()
      ctx.arc(ox, oy, Math.max(4, os / 2), 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = '10px sans-serif'
      ctx.fillText(ob.type.charAt(0).toUpperCase(), ox - 3, oy + 3)
    }
  }, [computeSunHours, obstacles, bedLength, bedWidth, start, end])

  const downloadMap = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Draw the map first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'garden-sun-map.png')
    }, 'image/png')
  }, [])

  const summary = useMemo(() => {
    const grid = computeSunHours()
    if (!grid) return []
    const rows: { x: number; y: number; hours: number }[] = []
    for (let i = 0; i < GRID; i += 5) {
      for (let j = 0; j < GRID; j += 5) {
        const avg = Math.round(grid[i][j])
        rows.push({ x: j + 1, y: i + 1, hours: avg })
      }
    }
    return rows
  }, [computeSunHours])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your garden data never leaves your device." />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="bed-length">Bed length (ft)</Label>
          <Input id="bed-length" type="number" min="1" value={length} onChange={(e) => setLength(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bed-width">Bed width (ft)</Label>
          <Input id="bed-width" type="number" min="1" value={width} onChange={(e) => setWidth(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="start-hour">Start hour</Label>
          <Input id="start-hour" type="number" min="0" max="23" value={startHour} onChange={(e) => setStartHour(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-hour">End hour</Label>
          <Input id="end-hour" type="number" min="1" max="24" value={endHour} onChange={(e) => setEndHour(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="rounded-lg border p-4 space-y-3">
        <h3 className="text-sm font-medium">Add obstacle</h3>
        <Select value={obstacleType} onValueChange={(v) => setObstacleType(v as 'fence' | 'tree' | 'building')}>
          <SelectTrigger id="obstacle-type" className="min-h-11">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="fence">Fence</SelectItem>
            <SelectItem value="tree">Tree</SelectItem>
            <SelectItem value="building">Building</SelectItem>
          </SelectContent>
        </Select>
        <div className="grid grid-cols-3 gap-2">
          <Input type="number" placeholder="X (ft)" value={obstacleX} onChange={(e) => setObstacleX(e.target.value)} aria-label="Obstacle X position" className="min-h-11" />
          <Input type="number" placeholder="Y (ft)" value={obstacleY} onChange={(e) => setObstacleY(e.target.value)} aria-label="Obstacle Y position" className="min-h-11" />
          <Input type="number" placeholder="Height (ft)" value={obstacleHeight} onChange={(e) => setObstacleHeight(e.target.value)} aria-label="Obstacle height" className="min-h-11" />
        </div>
        <div className="flex items-center gap-2">
          <Input type="number" placeholder="Size (ft)" value={obstacleSize} onChange={(e) => setObstacleSize(e.target.value)} aria-label="Obstacle size" className="min-h-11 w-24" />
          <Button onClick={addObstacle} className="min-h-11 flex-1">Add obstacle</Button>
        </div>
      </div>
      {obstacles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {obstacles.map((ob, i) => (
            <Badge key={i} variant="secondary" className="cursor-pointer min-h-11 px-3 py-2" onClick={() => removeObstacle(i)}>
              {ob.type} @ {ob.x},{ob.y} · {ob.height}ft
            </Badge>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={drawCanvas} className="min-h-11">Draw sun map</Button>
        <Button variant="outline" onClick={downloadMap} className="min-h-11">Download PNG</Button>
        <TwoStepClear
          question="Clear all obstacles and reset?"
          onErase={clearAll}
          className="min-h-11"
        />
      </div>
      <canvas ref={canvasRef} width={600} height={400} className="w-full rounded-lg border bg-background" aria-label="Garden sun map visualization" />
      {summary.length > 0 && (
        <div className="rounded-lg border p-4">
          <h3 className="text-sm font-medium mb-2">Sunlight hours per cell (sample)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {summary.map((row, i) => (
              <div key={i} className="rounded-md border p-2 text-sm">
                Cell ({row.x},{row.y}): <span className="font-medium">{row.hours}h</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}