'use client'

// SVG Path Animator — paste an SVG path d attribute, preview the draw
// animation on a canvas, and export a standalone HTML file with an embedded
// CSS animation. Everything runs in this tab with the Canvas API and DOM.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Play, Pause, Download } from 'lucide-react'

const DEFAULTS = { duration: 2, easing: 'ease-in-out' }

const EASINGS: Record<string, string> = {
  linear: 'linear',
  'ease-in': 'ease-in',
  'ease-out': 'ease-out',
  'ease-in-out': 'ease-in-out',
}

// Pure validation of a path d string: returns whether it parses plus the
// user-facing error message for the invalid cases.
function validatePathD(value: string): { ok: boolean; error: string } {
  if (!value.trim()) {
    return { ok: false, error: 'Please paste an SVG path d attribute.' }
  }
  try {
    new Path2D(value)
    return { ok: true, error: '' }
  } catch {
    return { ok: false, error: 'Invalid path d — check for malformed commands.' }
  }
}

export function SvgPathAnimatorTool() {
  const [d, setD] = useState('')
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [settings, set] = useToolSettings('svg-path-animator', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number>(0)
  const startRef = useRef<number>(0)

  const drawPath = useCallback((progressValue: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const width = canvas.width
    const height = canvas.height
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = '#16a34a'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    let path: Path2D
    try {
      path = new Path2D(d)
    } catch {
      return
    }
    ctx.save()
    ctx.setLineDash([1000])
    ctx.lineDashOffset = 1000 * (1 - progressValue)
    ctx.stroke(path)
    ctx.restore()
  }, [d])

  useEffect(() => {
    if (!d) return
    const check = validatePathD(d)
    if (check.ok) drawPath(progress)
    // The error update runs inside a task callback (not synchronously in the
    // effect body) so it cannot cascade renders.
    const t = setTimeout(() => setError(check.error), 0)
    return () => clearTimeout(t)
  }, [d, progress, drawPath])

  useEffect(() => {
    if (!playing) return
    startRef.current = performance.now()
    const tick = (now: number) => {
      const elapsed = (now - startRef.current) / 1000
      const p = Math.min(elapsed / settings.duration, 1)
      setProgress(p)
      drawPath(p)
      if (p >= 1) {
        setPlaying(false)
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [playing, settings.duration, drawPath])

  const togglePlay = useCallback(() => {
    const check = validatePathD(d)
    if (!check.ok) {
      setPlaying(false)
      setError(check.error)
      toast.error(error)
      return
    }
    if (progress >= 1) {
      setProgress(0)
      drawPath(0)
    }
    setPlaying((prev) => !prev)
  }, [d, progress, drawPath, error])

  const exportHTML = useCallback(() => {
    const check = validatePathD(d)
    if (!check.ok) {
      setError(check.error)
      toast.error(error)
      return
    }
    const escapedD = d.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SVG Path Animation</title>
<style>
  body { display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f8fafc; }
  svg { width: 400px; height: auto; }
  path { fill: none; stroke: #16a34a; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1000; stroke-dashoffset: 1000; animation: draw ${settings.duration}s ${EASINGS[settings.easing] || 'ease-in-out'} forwards; }
  @keyframes draw { to { stroke-dashoffset: 0; } }
</style>
</head>
<body>
<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
  <path d="${escapedD}" />
</svg>
</body>
</html>`
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, 'animated-path.html')
    toast.success('HTML exported.')
  }, [d, settings.duration, settings.easing, error])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. The path never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="path-d">SVG path d</Label>
        <Textarea
          id="path-d"
          value={d}
          onChange={(e) => setD(e.target.value)}
          placeholder="M10 80 C 40 10, 65 10, 95 80 S 150 150, 180 80"
          className="min-h-28 font-mono text-sm"
        />
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
      <div className="rounded-md border border-border bg-background p-4">
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          className="mx-auto max-w-full rounded-md bg-card"
          aria-label="Path preview"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="duration">Duration: {settings.duration}s</Label>
          <Slider
            id="duration"
            min={0.5}
            max={10}
            step={0.5}
            value={[settings.duration]}
            onValueChange={(v) => set({ duration: v[0] })}
            className="py-2"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="easing">Easing</Label>
          <Select value={settings.easing} onValueChange={(v) => set({ easing: v })}>
            <SelectTrigger id="easing" className="min-h-11 w-full">
              <SelectValue placeholder="Select easing" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="linear">Linear</SelectItem>
              <SelectItem value="ease-in">Ease-in</SelectItem>
              <SelectItem value="ease-out">Ease-out</SelectItem>
              <SelectItem value="ease-in-out">Ease-in-out</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={togglePlay} className="min-h-11 w-full sm:w-auto">
          {playing ? <><Pause className="mr-2 h-4 w-4" /> Pause</> : <><Play className="mr-2 h-4 w-4" /> Play</>}
        </Button>
        <div className="flex flex-1 items-center gap-3">
          <span className="text-xs text-muted-foreground">0%</span>
          <Slider
            min={0}
            max={100}
            step={0.5}
            value={[progress * 100]}
            onValueChange={(v) => {
              setPlaying(false)
              setProgress(v[0] / 100)
            }}
            className="flex-1"
            aria-label="Timeline scrub"
          />
          <span className="text-xs text-muted-foreground">100%</span>
        </div>
        <Button variant="outline" onClick={exportHTML} className="min-h-11 w-full sm:w-auto">
          <Download className="mr-2 h-4 w-4" /> Export HTML
        </Button>
        <Button variant="ghost" onClick={() => copyWithFeedback(d)} className="min-h-11 w-full sm:w-auto">
          Copy d
        </Button>
      </div>
    </div>
  )
}
