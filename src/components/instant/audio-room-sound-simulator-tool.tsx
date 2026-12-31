'use client'

// Room Sound Simulator — estimates RT60 reverberation time with the Sabine
// equation and draws a 3D isometric room view plus a frequency decay curve.
// All math and rendering happen on-device with the Canvas API.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { emptiness: 0.5 }

const SURFACES = {
  drywall: { name: 'Drywall', alpha: 0.05 },
  carpet: { name: 'Carpet', alpha: 0.3 },
  glass: { name: 'Glass', alpha: 0.03 },
  concrete: { name: 'Concrete', alpha: 0.02 },
  wood: { name: 'Wood', alpha: 0.12 },
} as const

const FREQS = [63, 125, 250, 500, 1000, 2000, 4000, 8000]

function rt60(volume: number, totalAbsorption: number) {
  if (totalAbsorption <= 0) return Infinity
  return (0.161 * volume) / totalAbsorption
}

function drawRoom(canvas: HTMLCanvasElement, w: number, h: number, d: number, classes: { floor: keyof typeof SURFACES; ceiling: keyof typeof SURFACES; walls: keyof typeof SURFACES }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const scale = 6
  const isoX = (x: number, y: number) => (x - y) * scale * 0.866 + canvas.width / 2
  const isoY = (x: number, y: number, z: number) => (x + y) * scale * 0.5 - z * scale + canvas.height / 2
  const colors: Record<string, string> = {
    drywall: '#a3b18a',
    carpet: '#c9a227',
    glass: '#8ecae6',
    concrete: '#adb5bd',
    wood: '#b08968',
  }
  const drawFace = (pts: [number, number][], color: string, stroke: string) => {
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  const x0 = 0, y0 = 0, z0 = 0
  const x1 = w, y1 = h, z1 = d
  const corners = [
    [isoX(x0, y0), isoY(x0, y0, z0)],
    [isoX(x1, y0), isoY(x1, y0, z0)],
    [isoX(x1, y1), isoY(x1, y1, z0)],
    [isoX(x0, y1), isoY(x0, y1, z0)],
    [isoX(x0, y0), isoY(x0, y0, z1)],
    [isoX(x1, y0), isoY(x1, y0, z1)],
    [isoX(x1, y1), isoY(x1, y1, z1)],
    [isoX(x0, y1), isoY(x0, y1, z1)],
  ] as [number, number][]
  drawFace([corners[0], corners[1], corners[2], corners[3]], colors[classes.floor], '#33415c')
  drawFace([corners[4], corners[5], corners[6], corners[7]], colors[classes.ceiling], '#33415c')
  drawFace([corners[0], corners[1], corners[5], corners[4]], colors[classes.walls], '#33415c')
  drawFace([corners[1], corners[2], corners[6], corners[5]], colors[classes.walls], '#33415c')
  drawFace([corners[2], corners[3], corners[7], corners[6]], colors[classes.walls], '#33415c')
  drawFace([corners[3], corners[0], corners[4], corners[7]], colors[classes.walls], '#33415c')
}

function drawCurve(canvas: HTMLCanvasElement, rtValues: number[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const pad = 30
  const w = canvas.width, h = canvas.height
  ctx.clearRect(0, 0, w, h)
  const maxRt = Math.max(...rtValues, 0.1)
  ctx.strokeStyle = '#33415c'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const y = pad + (i / 4) * (h - 2 * pad)
    ctx.beginPath()
    ctx.moveTo(pad, y)
    ctx.lineTo(w - pad, y)
    ctx.stroke()
    ctx.fillStyle = '#33415c'
    ctx.font = '10px sans-serif'
    ctx.fillText((maxRt * (1 - i / 4)).toFixed(1), 4, y + 3)
  }
  ctx.strokeStyle = '#0a9396'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  rtValues.forEach((v, i) => {
    const x = pad + (i / (rtValues.length - 1)) * (w - 2 * pad)
    const y = pad + (1 - v / maxRt) * (h - 2 * pad)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
  ctx.fillStyle = '#0a9396'
  rtValues.forEach((v, i) => {
    const x = pad + (i / (rtValues.length - 1)) * (w - 2 * pad)
    const y = pad + (1 - v / maxRt) * (h - 2 * pad)
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = '#33415c'
  ctx.font = '10px sans-serif'
  FREQS.forEach((f, i) => {
    const x = pad + (i / (rtValues.length - 1)) * (w - 2 * pad)
    ctx.fillText(String(f), x - 12, h - 8)
  })
}

export function AudioRoomSoundSimulatorTool() {
  const [settings, set] = useToolSettings('audio-room-sound-simulator', DEFAULTS)
  const [length, setLength] = useState('5')
  const [width, setWidth] = useState('4')
  const [height, setHeight] = useState('3')
  const [floor, setFloor] = useState<keyof typeof SURFACES>('carpet')
  const [ceiling, setCeiling] = useState<keyof typeof SURFACES>('drywall')
  const [walls, setWalls] = useState<keyof typeof SURFACES>('drywall')
  const roomCanvasRef = useRef<HTMLCanvasElement>(null)
  const curveCanvasRef = useRef<HTMLCanvasElement>(null)

  const volume = useMemo(() => {
    const l = parseFloat(length), w = parseFloat(width), h = parseFloat(height)
    if (!isFinite(l) || !isFinite(w) || !isFinite(h) || l <= 0 || w <= 0 || h <= 0) return 0
    return l * w * h
  }, [length, width, height])

  const totalAbsorption = useMemo(() => {
    const l = parseFloat(length), w = parseFloat(width), h = parseFloat(height)
    if (!isFinite(l) || !isFinite(w) || !isFinite(h) || l <= 0 || w <= 0 || h <= 0) return 0
    const floorA = l * w * SURFACES[floor].alpha
    const ceilingA = l * w * SURFACES[ceiling].alpha
    const wallsA = 2 * (l + w) * h * SURFACES[walls].alpha
    const emptinessFactor = 1 - settings.emptiness * 0.5
    return (floorA + ceilingA + wallsA) * emptinessFactor
  }, [length, width, height, floor, ceiling, walls, settings.emptiness])

  const rtValues = useMemo(() => {
    if (volume <= 0 || totalAbsorption <= 0) return FREQS.map(() => 0)
    return FREQS.map((f) => {
      const freqFactor = 1 + (Math.log2(f / 500) * 0.08)
      return rt60(volume, totalAbsorption * freqFactor)
    })
  }, [volume, totalAbsorption])

  const mainRt = rtValues[3] ?? 0

  const renderVisuals = useCallback(() => {
    const roomCanvas = roomCanvasRef.current
    const curveCanvas = curveCanvasRef.current
    if (!roomCanvas || !curveCanvas) return
    roomCanvas.width = 320
    roomCanvas.height = 240
    curveCanvas.width = 460
    curveCanvas.height = 220
    const l = parseFloat(length), w = parseFloat(width), h = parseFloat(height)
    drawRoom(roomCanvas, isFinite(l) && l > 0 ? l : 5, isFinite(w) && w > 0 ? w : 4, isFinite(h) && h > 0 ? h : 3, { floor, ceiling, walls })
    drawCurve(curveCanvas, rtValues)
  }, [length, width, height, floor, ceiling, walls, rtValues])

  const run = useCallback(() => {
    if (volume <= 0) {
      toast.error('Enter positive room dimensions.')
      return
    }
    renderVisuals()
  }, [volume, renderVisuals])

  const copyResult = useCallback(() => {
    if (mainRt <= 0) {
      toast.error('Calculate first.')
      return
    }
    copyWithFeedback(`Estimated RT60: ${mainRt.toFixed(2)} s`)
  }, [mainRt])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All acoustics math and graphics run in this tab. Nothing is sent anywhere." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {(['length', 'width', 'height'] as const).map((dim) => (
          <div key={dim} className="space-y-2">
            <Label htmlFor={dim}>{dim.charAt(0).toUpperCase() + dim.slice(1)} (m)</Label>
            <Input
              id={dim}
              type="number"
              min="0.5"
              step="0.1"
              value={dim === 'length' ? length : dim === 'width' ? width : height}
              onChange={(e) => {
                const v = e.target.value
                if (dim === 'length') setLength(v)
                else if (dim === 'width') setWidth(v)
                else setHeight(v)
              }}
              className="min-h-11"
            />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {(['floor', 'ceiling', 'walls'] as const).map((surface) => (
          <div key={surface} className="space-y-2">
            <Label htmlFor={surface}>{surface.charAt(0).toUpperCase() + surface.slice(1)} surface</Label>
            <Select
              value={surface === 'floor' ? floor : surface === 'ceiling' ? ceiling : walls}
              onValueChange={(v) => {
                const val = v as keyof typeof SURFACES
                if (surface === 'floor') setFloor(val)
                else if (surface === 'ceiling') setCeiling(val)
                else setWalls(val)
              }}
            >
              <SelectTrigger id={surface} className="min-h-11 w-full">
                <span>{SURFACES[surface === 'floor' ? floor : surface === 'ceiling' ? ceiling : walls].name}</span>
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SURFACES).map(([key, s]) => (
                  <SelectItem key={key} value={key}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="emptiness">Emptiness: {Math.round(settings.emptiness * 100)}%</Label>
        <Slider
          id="emptiness"
          min={0}
          max={1}
          step={0.05}
          value={[settings.emptiness]}
          onValueChange={(v) => set({ emptiness: v[0] })}
          className="py-2"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <Button variant="outline" onClick={copyResult} className="min-h-11">Copy RT60</Button>
      </div>
      {mainRt > 0 && (
        <div className="rounded-lg border bg-background p-4">
          <p className="text-lg font-semibold">Estimated RT60: {mainRt.toFixed(2)} s</p>
          <p className="text-sm text-muted-foreground">at 500 Hz, Sabine model</p>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label>Room view</Label>
          <canvas ref={roomCanvasRef} className="w-full max-w-sm rounded-md border bg-muted" />
        </div>
        <div className="space-y-2">
          <Label>Decay curve (63 Hz – 8 kHz)</Label>
          <canvas ref={curveCanvasRef} className="w-full rounded-md border bg-muted" />
        </div>
      </div>
    </div>
  )
}
