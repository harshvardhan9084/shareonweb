'use client'

// FPS Compare — side-by-side motion comparison at 24, 30, and 60 fps.
// Uses requestAnimationFrame with per-clip frame caps so everything stays
// on-device and frame-accurate without any video files.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const CLIPS = [
  { fps: 24, label: '24 fps' },
  { fps: 30, label: '30 fps' },
  { fps: 60, label: '60 fps' },
]

const DURATION = 4000 // ms for one full loop
const CANVAS_SIZE = 160

function drawClip(
  canvas: HTMLCanvasElement,
  fps: number,
  frame: number,
  speed: number,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)
  // background
  ctx.fillStyle = 'hsl(var(--background))'
  ctx.fillRect(0, 0, w, h)
  // grid lines
  ctx.strokeStyle = 'hsl(var(--border))'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const x = (w / 4) * i
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  // horizontal line
  ctx.beginPath()
  ctx.moveTo(0, h / 2)
  ctx.lineTo(w, h / 2)
  ctx.stroke()
  // dot position based on frame and speed
  const t = (frame / fps) % (DURATION / 1000)
  const progress = (t * speed) % 1
  const x = 20 + progress * (w - 40)
  const y = h / 2 + Math.sin(progress * Math.PI * 2) * 40
  ctx.fillStyle = 'hsl(var(--primary))'
  ctx.beginPath()
  ctx.arc(x, y, 8, 0, Math.PI * 2)
  ctx.fill()
}

export function FpsCompareTool() {
  const [speed, setSpeed] = useState(1)
  const [playing, setPlaying] = useState(true)
  const [frames, setFrames] = useState<number[]>([0, 0, 0])
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])
  const rafId = useRef<number | null>(null)
  const lastTime = useRef<number>(0)
  const clipFrames = useRef<number[]>([0, 0, 0])
  const [settings, setSettings] = useToolSettings('fps-compare', { speed: 1 })

  useEffect(() => {
    setSpeed(settings.speed)
  }, [settings.speed])

  useEffect(() => {
    if (!playing) return
    const loop = (time: number) => {
      if (!lastTime.current) lastTime.current = time
      const delta = time - lastTime.current
      lastTime.current = time
      if (delta > 100) return
      clipFrames.current = clipFrames.current.map((f, i) => {
        const fps = CLIPS[i].fps
        const frameDelta = (delta / 1000) * fps
        return (f + frameDelta) % (DURATION * fps / 1000)
      })
      setFrames([...clipFrames.current])
      rafId.current = requestAnimationFrame(loop)
    }
    rafId.current = requestAnimationFrame(loop)
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current)
      lastTime.current = 0
    }
  }, [playing])

  useEffect(() => {
    CLIPS.forEach((clip, i) => {
      const canvas = canvasRefs.current[i]
      if (canvas) drawClip(canvas, clip.fps, frames[i], speed)
    })
  }, [frames, speed])

  const togglePlay = useCallback(() => {
    setPlaying((p) => !p)
    lastTime.current = 0
  }, [])

  const reset = useCallback(() => {
    clipFrames.current = [0, 0, 0]
    setFrames([0, 0, 0])
    lastTime.current = 0
  }, [])

  const handleSpeed = useCallback(
    (value: number[]) => {
      const v = value[0]
      setSpeed(v)
      settings.speed = v
    },
    [settings],
  )

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab using requestAnimationFrame. No video files are uploaded or processed." />
      <div className="space-y-2">
        <Label htmlFor="speed">Speed</Label>
        <Slider
          id="speed"
          min={0.5}
          max={4}
          step={0.5}
          value={[speed]}
          onValueChange={handleSpeed}
          className="min-h-11"
        />
        <p className="text-sm text-muted-foreground">
          {speed}x — higher speeds exaggerate the motion difference.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {CLIPS.map((clip, i) => (
          <div key={clip.fps} className="space-y-2">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{clip.label}</Badge>
              <span className="text-xs text-muted-foreground">
                {Math.floor(frames[i])}f
              </span>
            </div>
            <canvas
              ref={(el) => {
                canvasRefs.current[i] = el
              }}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="h-40 w-full rounded-md border border-border bg-background"
              aria-label={`${clip.label} motion comparison`}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={togglePlay} className="min-h-11">
          {playing ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button variant="outline" onClick={reset} className="min-h-11">
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>
      <div className="rounded-md border border-border p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">What to look for</p>
        <p className="mt-1">
          The dot moves the same distance in the same time. At higher speeds, 24 fps
          visibly stutters while 60 fps stays smooth. The frame counter shows how many
          frames each clip has drawn.
        </p>
      </div>
    </div>
  )
}
