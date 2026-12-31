'use client'

// Scene Transition Generator — renders a wipe, circle, or checkerboard transition
// as a WebM video using Canvas + MediaRecorder. All processing is on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  type: 'wipe',
  duration: 1,
  direction: 'left',
  startColor: '#000000',
  endColor: '#ffffff',
  width: 1280,
  height: 720,
}

const RESOLUTIONS = [
  { label: '1280×720', width: 1280, height: 720 },
  { label: '1920×1080', width: 1920, height: 1080 },
]

export function StreamSceneTransitionGeneratorTool() {
  const [settings, set] = useToolSettings('stream-scene-transition-generator', DEFAULTS)
  const [rendering, setRendering] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const drawFrame = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const { width, height, type, direction, startColor, endColor } = settings
    ctx.fillStyle = startColor
    ctx.fillRect(0, 0, width, height)

    const progress = direction === 'right' ? t : 1 - t
    if (type === 'wipe') {
      ctx.fillStyle = endColor
      ctx.fillRect(0, 0, width * progress, height)
    } else if (type === 'circle') {
      const radius = Math.sqrt(width * width + height * height) * t
      ctx.fillStyle = endColor
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2)
      ctx.fill()
    } else if (type === 'checkerboard') {
      const cols = 12
      const rows = Math.ceil((cols * height) / width)
      const cellW = width / cols
      const cellH = height / rows
      ctx.fillStyle = endColor
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const cellProgress = direction === 'left' ? 1 - progress : progress
          if (i / cols + j / rows < cellProgress * 2) {
            ctx.fillRect(i * cellW, j * cellH, cellW + 0.5, cellH + 0.5)
          }
        }
      }
    }
  }, [settings])

  const render = useCallback(async () => {
    if (!window.MediaRecorder) {
      toast.error('This browser does not support WebM recording.')
      return
    }

    const { width, height, duration } = settings
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const stream = canvas.captureStream(60)
    const mimeType = 'video/webm;codecs=vp9'
    const recorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : 'video/webm',
      videoBitsPerSecond: 8_000_000,
    })

    const chunks: BlobPart[] = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    const done = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }))
    })

    setRendering(true)
    recorder.start()

    const fps = 60
    const totalFrames = Math.max(1, Math.round(duration * fps))
    for (let frame = 0; frame < totalFrames; frame++) {
      const t = frame / (totalFrames - 1)
      drawFrame(ctx, t)
      await new Promise((r) => setTimeout(r, 1000 / fps))
    }

    recorder.stop()
    const blob = await done
    setRendering(false)

    const url = URL.createObjectURL(blob)
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return url
    })
    downloadBlob(blob, `scene-transition-${settings.type}.webm`)
    toast.success('Transition rendered and downloaded.')
  }, [settings, drawFrame])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All rendering happens in this tab with Canvas and MediaRecorder — nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Transition type</Label>
          <Select value={settings.type} onValueChange={(v) => set({ type: v })}>
            <SelectTrigger id="type" className="min-h-11">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="wipe">Wipe</SelectItem>
              <SelectItem value="circle">Circle</SelectItem>
              <SelectItem value="checkerboard">Checkerboard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Direction</Label>
          <Select value={settings.direction} onValueChange={(v) => set({ direction: v })}>
            <SelectTrigger id="direction" className="min-h-11">
              <SelectValue placeholder="Direction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left</SelectItem>
              <SelectItem value="right">Right</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Duration: {settings.duration.toFixed(1)}s</Label>
        <Slider
          min={0.2}
          max={3}
          step={0.1}
          value={[settings.duration]}
          onValueChange={(v) => set({ duration: v[0] })}
          className="min-h-11"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startColor">Start color</Label>
          <Input
            id="startColor"
            type="color"
            value={settings.startColor}
            onChange={(e) => set({ startColor: e.target.value })}
            className="min-h-11 h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endColor">End color</Label>
          <Input
            id="endColor"
            type="color"
            value={settings.endColor}
            onChange={(e) => set({ endColor: e.target.value })}
            className="min-h-11 h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Resolution</Label>
        <Select
          value={`${settings.width}x${settings.height}`}
          onValueChange={(v) => {
            const r = RESOLUTIONS.find((x) => `${x.width}x${x.height}` === v)
            if (r) set({ width: r.width, height: r.height })
          }}
        >
          <SelectTrigger id="resolution" className="min-h-11">
            <SelectValue placeholder="Resolution" />
          </SelectTrigger>
          <SelectContent>
            {RESOLUTIONS.map((r) => (
              <SelectItem key={r.label} value={`${r.width}x${r.height}`}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <Button onClick={render} disabled={rendering} className="min-h-11 w-full sm:w-auto">
        {rendering ? 'Rendering…' : 'Generate & download'}
      </Button>

      {previewUrl && (
        <div className="space-y-2">
          <video src={previewUrl} controls className="w-full rounded-md border" />
        </div>
      )}
    </div>
  )
}
