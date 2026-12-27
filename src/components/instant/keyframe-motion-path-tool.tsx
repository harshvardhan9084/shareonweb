'use client'

// Keyframe Motion Path — draw a motion path over a still image (your video frame)
// and generate keyframes at fixed time intervals. Preview the motion as a dot,
// then export JSON or CSV. Everything runs on-device via the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  fps: 30,
  duration: 2,
  easing: 'linear',
}

export function KeyframeMotionPathTool() {
  const [settings, set] = useToolSettings('keyframe-motion-path', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const [points, setPoints] = useState<{ x: number; y: number }[]>([])
  const [drawing, setDrawing] = useState(false)
  const [imgSrc, setImgSrc] = useState<string | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 })
  const [currentFrame, setCurrentFrame] = useState(0)
  const animRef = useRef<number | null>(null)
  const startTimeRef = useRef(0)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = reader.result as string
      const img = new Image()
      img.onload = () => {
        imageRef.current = img
        setImgSrc(src)
        setPoints([])
        setPreviewing(false)
        const canvas = canvasRef.current
        if (canvas) {
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          ctx?.drawImage(img, 0, 0)
        }
      }
      img.src = src
    }
    reader.readAsDataURL(file)
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  const getPos = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    }
  }, [])

  const handleDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!imgSrc) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrawing(true)
    const p = getPos(e)
    setPoints([p])
  }, [imgSrc, getPos])

  const handleMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return
    const p = getPos(e)
    setPoints((prev) => {
      const last = prev[prev.length - 1]
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < 3) return prev
      return [...prev, p]
    })
  }, [drawing, getPos])

  const handleUp = useCallback(() => {
    setDrawing(false)
  }, [])

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (imageRef.current) {
      ctx.drawImage(imageRef.current, 0, 0)
    }
    if (points.length > 1) {
      ctx.strokeStyle = '#3b82f6'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(points[0].x, points[0].y)
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y)
      }
      ctx.stroke()
    }
    points.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? '#22c55e' : '#3b82f6'
      ctx.beginPath()
      ctx.arc(p.x, p.y, i === 0 ? 6 : 4, 0, Math.PI * 2)
      ctx.fill()
    })
    if (previewing) {
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(previewPos.x, previewPos.y, 8, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [points, previewing, previewPos])

  useEffect(() => {
    redraw()
  }, [redraw])

  const easingFn = useCallback((t: number) => {
    if (settings.easing === 'ease-in') return t * t
    if (settings.easing === 'ease-out') return 1 - (1 - t) * (1 - t)
    return t
  }, [settings.easing])

  const generateKeyframes = useCallback(() => {
    if (points.length < 2) {
      toast.error('Draw a path with at least two points first.')
      return []
    }
    const totalFrames = Math.max(1, Math.round(settings.fps * settings.duration))
    const pathLen = points.reduce((acc, p, i) => {
      if (i === 0) return 0
      return acc + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y)
    }, 0)
    if (pathLen === 0) {
      toast.error('Path has zero length — move your pointer while drawing.')
      return []
    }
    const keyframes: { frame: number; time: number; x: number; y: number }[] = []
    for (let f = 0; f < totalFrames; f++) {
      const t = f / (totalFrames - 1)
      const eased = easingFn(t)
      const target = eased * pathLen
      let acc = 0
      let seg = 0
      for (let i = 1; i < points.length; i++) {
        const d = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
        if (acc + d >= target) {
          seg = i - 1
          break
        }
        acc += d
      }
      const segLen = Math.hypot(points[seg + 1].x - points[seg].x, points[seg + 1].y - points[seg].y)
      const segT = segLen === 0 ? 0 : (target - acc) / segLen
      const x = points[seg].x + (points[seg + 1].x - points[seg].x) * segT
      const y = points[seg].y + (points[seg + 1].y - points[seg].y) * segT
      keyframes.push({ frame: f, time: f / settings.fps, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 })
    }
    return keyframes
  }, [points, settings.fps, settings.duration, easingFn])

  const startPreview = useCallback(() => {
    const kf = generateKeyframes()
    if (kf.length === 0) return
    setPreviewing(true)
    setCurrentFrame(0)
    setPreviewPos({ x: kf[0].x, y: kf[0].y })
    startTimeRef.current = performance.now()
    const animate = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000
      const total = settings.duration
      const t = Math.min(1, elapsed / total)
      const idx = Math.min(kf.length - 1, Math.floor(t * (kf.length - 1)))
      setCurrentFrame(idx)
      setPreviewPos({ x: kf[idx].x, y: kf[idx].y })
      if (t < 1) {
        animRef.current = requestAnimationFrame(animate)
      } else {
        setPreviewing(false)
      }
    }
    animRef.current = requestAnimationFrame(animate)
  }, [generateKeyframes, settings.duration])

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [])

  const exportJSON = useCallback(() => {
    const kf = generateKeyframes()
    if (kf.length === 0) return
    const data = { fps: settings.fps, duration: settings.duration, easing: settings.easing, keyframes: kf }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'keyframes.json')
  }, [generateKeyframes, settings.fps, settings.duration, settings.easing])

  const exportCSV = useCallback(() => {
    const kf = generateKeyframes()
    if (kf.length === 0) return
    const header = 'frame,time,x,y\n'
    const rows = kf.map((k) => `${k.frame},${k.time.toFixed(3)},${k.x},${k.y}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, 'keyframes.csv')
  }, [generateKeyframes])

  const clear = useCallback(() => {
    setPoints([])
    setPreviewing(false)
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (imageRef.current) ctx.drawImage(imageRef.current, 0, 0)
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The image and path stay in this tab — nothing is uploaded." />
      {input}
      <div className="space-y-2">
        <Label>Frame image</Label>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" onClick={pick}>Load image</Button>
          {imgSrc && (
            <Button variant="outline" className="min-h-11" onClick={clear}>Clear path</Button>
          )}
        </div>
      </div>
      {imgSrc && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="fps">FPS</Label>
              <Input id="fps" type="number" min={1} max={60} value={settings.fps} onChange={(e) => set({ fps: Math.max(1, Math.min(60, Number(e.target.value) || 1)) })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (s)</Label>
              <Input id="duration" type="number" min={0.5} max={30} step={0.5} value={settings.duration} onChange={(e) => set({ duration: Math.max(0.5, Math.min(30, Number(e.target.value) || 1)) })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="easing">Easing</Label>
              <Select value={settings.easing} onValueChange={(v) => set({ easing: v })}>
                <SelectTrigger id="easing" className="min-h-11">
                  <span>{settings.easing}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="linear">Linear</SelectItem>
                  <SelectItem value="ease-in">Ease-in</SelectItem>
                  <SelectItem value="ease-out">Ease-out</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              className="block h-auto w-full cursor-crosshair touch-none"
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={handleUp}
              onPointerLeave={handleUp}
            />
            {!drawing && points.length < 2 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/40">
                <p className="px-4 text-center text-sm text-muted-foreground">Draw a path on the image</p>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button className="min-h-11" onClick={startPreview} disabled={!imgSrc || points.length < 2}>Preview motion</Button>
            {previewing && (
              <span className="self-center text-sm text-muted-foreground">Frame {currentFrame}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={exportJSON} disabled={points.length < 2}>Export JSON</Button>
            <Button variant="outline" className="min-h-11" onClick={exportCSV} disabled={points.length < 2}>Export CSV</Button>
          </div>
        </div>
      )}
    </div>
  )
}
