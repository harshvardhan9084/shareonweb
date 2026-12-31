'use client'

// FPS Compare — plays the same animated clip at 24, 30, and 60 fps side by
// side so users can feel how frame rate affects smoothness. All rendering
// happens in this tab with the Canvas API; nothing is uploaded.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  pattern: 'ball' as 'ball' | 'bar',
  speed: 60,
  playing: true,
}

const FPS_VALUES = [24, 30, 60]

export function FpsCompareTool() {
  const [settings, set] = useToolSettings('fps-compare', DEFAULTS)
  const [elapsed, setElapsed] = useState(0)
  const [frameCounts, setFrameCounts] = useState<number[]>([0, 0, 0])
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([])
  const rafId = useRef<number>(0)
  const lastTimeRef = useRef<number>(0)
  const frameAccumRef = useRef<number[]>([0, 0, 0])

  const drawFrame = useCallback((canvas: HTMLCanvasElement, progress: number) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width, height } = canvas
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = 'hsl(var(--primary))'
    if (settings.pattern === 'ball') {
      const x = 20 + progress * (width - 40)
      const y = height / 2
      ctx.beginPath()
      ctx.arc(x, y, 14, 0, Math.PI * 2)
      ctx.fill()
    } else {
      const x = 16 + progress * (width - 32)
      ctx.fillRect(x - 4, 8, 8, height - 16)
    }
  }, [settings.pattern])

  useEffect(() => {
    if (!settings.playing) {
      cancelAnimationFrame(rafId.current)
      return
    }

    let last = 0
    let acc = 0

    const tick = (time: number) => {
      if (!last) last = time
      const delta = Math.min(time - last, 100)
      last = time
      acc += delta
      if (acc >= 1000 / 60) {
        acc %= 1000 / 60
        setElapsed((prev) => prev + delta / 1000 * (settings.speed / 60))
      }

      const cycle = (elapsed % 1) + 1
      canvasRefs.current.forEach((canvas, i) => {
        if (!canvas) return
        const fps = FPS_VALUES[i]
        frameAccumRef.current[i] += delta
        const framesToDraw = Math.floor(frameAccumRef.current[i] / (1000 / fps))
        if (framesToDraw > 0) {
          frameAccumRef.current[i] -= framesToDraw * (1000 / fps)
          drawFrame(canvas, cycle)
          setFrameCounts((prev) => {
            const next = [...prev]
            next[i] += framesToDraw
            return next
          })
        }
      })
      rafId.current = requestAnimationFrame(tick)
    }

    rafId.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId.current)
  }, [settings.playing, settings.speed, drawFrame, elapsed])

  useEffect(() => {
    return () => cancelAnimationFrame(rafId.current)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All animation is rendered in this tab. No video is recorded or uploaded." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pattern">Motion pattern</Label>
          <Select value={settings.pattern} onValueChange={(v: 'ball' | 'bar') => set({ pattern: v })}>
            <SelectTrigger id="pattern" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ball">Bouncing ball</SelectItem>
              <SelectItem value="bar">Moving bar</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="speed">Speed: {settings.speed}%</Label>
          <Slider
            id="speed"
            min={20}
            max={200}
            step={10}
            value={[settings.speed]}
            onValueChange={([v]) => set({ speed: v })}
            className="py-2"
          />
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          className="min-h-11"
          onClick={() => {
            if (settings.playing) {
              set({ playing: false })
              cancelAnimationFrame(rafId.current)
            } else {
              lastTimeRef.current = 0
              set({ playing: true })
            }
          }}
        >
          {settings.playing ? 'Pause' : 'Play'}
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            setElapsed(0)
            setFrameCounts([0, 0, 0])
            frameAccumRef.current = [0, 0, 0]
            lastTimeRef.current = 0
            toast('Timers reset.')
          }}
        >
          Reset
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {FPS_VALUES.map((fps, i) => (
          <div key={fps} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{fps} fps</span>
              <span className="text-xs text-muted-foreground">{frameCounts[i]} frames</span>
            </div>
            <div className="rounded-md border border-border bg-background p-2">
              <canvas
                ref={(el) => {
                  canvasRefs.current[i] = el
                }}
                width={300}
                height={120}
                className="h-30 w-full rounded-sm"
                aria-label={`${fps} frames per second preview`}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Watch how the moving {settings.pattern} behaves at each rate. At 24 fps you will see more
        judder and motion blur; at 60 fps it looks noticeably smoother.
      </p>
    </div>
  )
}
