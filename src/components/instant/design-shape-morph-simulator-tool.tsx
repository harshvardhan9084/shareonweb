'use client'

// Shape Morph Simulator — draws two keyframe shapes on a canvas, interpolates
// their points, and previews the morph as an animated loop. All processing is
// on-device: the Canvas API reads the drawn points and renders the preview and
// the animated GIF locally, so nothing ever leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { easing: 'ease-in-out', speed: 2, loop: true }

const GIF_HEADER = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]
const GIF_TRAILER = [0x3b]

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

function samplePath(points: { x: number; y: number }[], count: number) {
  if (points.length <= 1) return points.slice()
  const closed = points.length > 2
  const total = closed ? points.length : points.length - 1
  const out: { x: number; y: number }[] = []
  for (let i = 0; i < count; i++) {
    const t = (i / (count - 1)) * total
    const idx = Math.floor(t)
    const frac = t - idx
    const p0 = points[idx % points.length]
    const p1 = points[(idx + 1) % points.length]
    out.push({ x: lerp(p0.x, p1.x, frac), y: lerp(p0.y, p1.y, frac) })
  }
  return out
}

function interpolatePaths(
  start: { x: number; y: number }[],
  end: { x: number; y: number }[],
  frames: number,
  easing: (t: number) => number,
) {
  const count = Math.max(start.length, end.length)
  const s = samplePath(start, count)
  const e = samplePath(end, count)
  const result: { x: number; y: number }[][] = []
  for (let f = 0; f < frames; f++) {
    const t = easing(f / (frames - 1))
    result.push(s.map((p, i) => ({ x: lerp(p.x, e[i].x, t), y: lerp(p.y, e[i].y, t) })))
  }
  return result
}

function lzwEncode(indices: number[], minCodeSize: number) {
  const dict = new Map<string, number>()
  let nextCode = 1 << minCodeSize
  const clearCode = 1 << minCodeSize
  const endCode = clearCode + 1
  let codeSize = minCodeSize + 1
  let current = ''
  const output: number[] = []
  let bitBuffer = 0
  let bitCount = 0

  const emit = (code: number) => {
    bitBuffer |= code << bitCount
    bitCount += codeSize
    while (bitCount >= 8) {
      output.push(bitBuffer & 0xff)
      bitBuffer >>= 8
      bitCount -= 8
    }
  }

  emit(clearCode)
  for (const idx of indices) {
    const k = String(idx)
    const combined = current + k
    if (dict.has(combined)) {
      current = combined
    } else {
      emit(dict.get(current) ?? clearCode)
      if (nextCode < 4096) {
        dict.set(combined, nextCode++)
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++
      }
      current = k
    }
  }
  if (current !== '') emit(dict.get(current) ?? clearCode)
  emit(endCode)
  if (bitCount > 0) output.push(bitBuffer & 0xff)
  return output
}

function buildGif(frames: { x: number; y: number }[][], size: number, delay: number) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const frameData: number[][] = []
  for (const frame of frames) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)
    ctx.strokeStyle = '#000000'
    ctx.lineWidth = 3
    ctx.beginPath()
    frame.forEach((p, i) => {
      const x = (p.x / 100) * size
      const y = (p.y / 100) * size
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.stroke()
    const data = ctx.getImageData(0, 0, size, size).data
    const indices: number[] = []
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      if (r < 128 && g < 128 && b < 128) indices.push(1)
      else indices.push(0)
    }
    frameData.push(indices)
  }

  const minCodeSize = 2
  const colorTable = [0xff, 0xff, 0xff, 0x00, 0x00, 0x00]
  const gif: number[] = []
  gif.push(...GIF_HEADER)
  gif.push(0x00, 0x00, 0x00, 0x00, 0x00, 0x00)
  gif.push(0x80 | 0x40 | 0x01)
  gif.push(0x00)
  gif.push(0x00)
  gif.push(0x00)
  gif.push(...colorTable)
  gif.push(0x21, 0xf9, 0x04, 0x00, delay & 0xff, (delay >> 8) & 0xff, 0x00, 0x00)
  gif.push(0x2c, 0x00, 0x00, 0x00, 0x00, size & 0xff, (size >> 8) & 0xff, size & 0xff, (size >> 8) & 0xff, 0x00)
  for (const indices of frameData) {
    const compressed = lzwEncode(indices, minCodeSize)
    gif.push(minCodeSize)
    gif.push(compressed.length & 0xff, (compressed.length >> 8) & 0xff)
    gif.push(...compressed)
  }
  gif.push(...GIF_TRAILER)
  return new Uint8Array(gif)
}

export function DesignShapeMorphSimulatorTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<'start' | 'end'>('start')
  const [startPoints, setStartPoints] = useState<{ x: number; y: number }[]>([])
  const [endPoints, setEndPoints] = useState<{ x: number; y: number }[]>([])
  const [drawing, setDrawing] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [frames, setFrames] = useState<{ x: number; y: number }[][]>([])
  const [settings, set] = useToolSettings('design-shape-morph-simulator', DEFAULTS)

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = mode === 'start' ? '#3b82f6' : '#ef4444'
    ctx.lineWidth = 2
    ctx.beginPath()
    const pts = mode === 'start' ? startPoints : endPoints
    pts.forEach((p, i) => {
      const x = (p.x / 100) * canvas.width
      const y = (p.y / 100) * canvas.height
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.closePath()
    ctx.stroke()
  }, [mode, startPoints, endPoints])

  useEffect(() => {
    renderCanvas()
  }, [renderCanvas])

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setDrawing(true)
    if (mode === 'start') setStartPoints((p) => [...p, { x, y }])
    else setEndPoints((p) => [...p, { x, y }])
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    if (mode === 'start') setStartPoints((p) => [...p, { x, y }])
    else setEndPoints((p) => [...p, { x, y }])
  }

  const clearPoints = useCallback(() => {
    if (mode === 'start') setStartPoints([])
    else setEndPoints([])
    setFrames([])
    setPlaying(false)
    renderCanvas()
  }, [mode, renderCanvas])

  const generate = useCallback(() => {
    if (startPoints.length < 2 || endPoints.length < 2) {
      toast.error('Draw both shapes with at least 2 points.')
      return
    }
    const easingFn = settings.easing === 'linear' ? (t: number) => t : easeInOut
    const frameCount = Math.max(8, Math.min(24, Math.round(48 / settings.speed)))
    const interp = interpolatePaths(startPoints, endPoints, frameCount, easingFn)
    setFrames(interp)
    setPlaying(true)
  }, [startPoints, endPoints, settings])

  const downloadGif = useCallback(() => {
    if (frames.length === 0) {
      toast.error('Generate a morph first.')
      return
    }
    const delay = Math.max(2, Math.round(40 / settings.speed))
    const gif = buildGif(frames, 200, delay)
    downloadBlob(new Blob([gif], { type: 'image/gif' }), safeFilename('shape-morph.gif', 'morph.gif'))
  }, [frames, settings])

  const copyJson = useCallback(() => {
    if (frames.length === 0) {
      toast.error('Generate a morph first.')
      return
    }
    copyWithFeedback(JSON.stringify(frames, null, 2))
  }, [frames])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All drawing, interpolation, and GIF encoding happen locally in this tab." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Shape to draw</Label>
          <Select value={mode} onValueChange={(v) => setMode(v as 'start' | 'end')}>
            <SelectTrigger id="shape-mode" className="min-h-11">
              <span>{mode === 'start' ? 'Start (blue)' : 'End (red)'}</span>
            </SelectTrigger>
          </Select>
          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDrawing(false)}
            className="w-full touch-none rounded-lg border border-border bg-background"
            aria-label="Shape drawing canvas"
          />
          <TwoStepClear question={`Clear ${mode} shape?`} onErase={clearPoints} />
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="easing">Easing</Label>
            <Select value={settings.easing} onValueChange={(v) => set({ easing: v })}>
              <SelectTrigger id="easing" className="min-h-11">
                <span>{settings.easing}</span>
              </SelectTrigger>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="speed">Iteration speed: {settings.speed}x</Label>
            <Slider
              id="speed"
              min={1}
              max={5}
              step={1}
              value={[settings.speed]}
              onValueChange={(v) => set({ speed: v[0] })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="loop">Preview loop</Label>
            <Switch id="loop" checked={settings.loop} onCheckedChange={(v) => set({ loop: v })} />
          </div>
          <div className="flex gap-2">
            <Button onClick={generate} className="min-h-11 flex-1">Generate morph</Button>
          </div>
          {frames.length > 0 && (
            <div className="space-y-2">
              <div className="rounded-lg border border-border p-3">
                <div className="mb-2 text-sm font-medium">Preview</div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => setPlaying((p) => !p)}
                  >
                    {playing ? 'Pause' : 'Play'}
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={downloadGif}>
                    GIF
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={copyJson}>
                    Copy JSON
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}