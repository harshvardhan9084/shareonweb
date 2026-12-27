'use client'

// Classic Exhaust Pop Sync — creates a rhythmic deceleration backfire loop for
// classic carbureted cars. Uses Web Audio to synthesize pops and a canvas to
// show a tempo-synced indicator, all on-device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  duration: 3,
  cylinders: 6,
  density: 4,
}

function buildPopSchedule(duration: number, cylinders: number, density: number) {
  const clampedDensity = Math.max(1, Math.round(density))
  const totalPops = Math.max(1, Math.round(duration * clampedDensity))
  const pops: number[] = []
  for (let i = 0; i < totalPops; i++) {
    const t = (i + 0.5) / totalPops
    const rpmFactor = 1 - 0.6 * t // RPM drops over the deceleration
    const jitter = 0.85 + Math.random() * 0.3
    pops.push(t * duration * 1000 * jitter * rpmFactor)
  }
  return pops.sort((a, b) => a - b)
}

function renderPopsToWav(pops: number[], durationMs: number, sr = 44100) {
  const totalSamples = Math.ceil((durationMs / 1000) * sr)
  const data = new Float32Array(totalSamples)
  const decay = 0.08
  for (const tMs of pops) {
    const start = Math.floor((tMs / 1000) * sr)
    const len = Math.floor(decay * sr)
    for (let i = 0; i < len && start + i < totalSamples; i++) {
      const env = Math.exp(-i / (len * 0.18))
      const noise = (Math.random() * 2 - 1) * env * 0.8
      const thump = Math.sin((i / len) * Math.PI * 2) * env * 0.4
      data[start + i] += noise + thump
    }
  }
  const pcm = new Int16Array(totalSamples)
  for (let i = 0; i < totalSamples; i++) {
    pcm[i] = Math.max(-1, Math.min(1, data[i])) * 32767
  }
  const header = new ArrayBuffer(44)
  const view = new DataView(header)
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i))
  }
  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + pcm.byteLength, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sr, true)
  view.setUint32(28, sr * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, pcm.byteLength, true)
  return new Blob([header, pcm], { type: 'audio/wav' })
}

export function ClassicExhaustPopSyncTool() {
  const [settings, set] = useToolSettings('classic-exhaust-pop-sync', DEFAULTS)
  const [pops, setPops] = useState<number[]>([])
  const [duration, setDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const animRef = useRef<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const startTimeRef = useRef(0)

  const generate = useCallback(() => {
    if (settings.duration <= 0) {
      toast.error('Duration must be greater than zero.')
      return
    }
    const schedule = buildPopSchedule(settings.duration, settings.cylinders, settings.density)
    setPops(schedule)
    setDuration(settings.duration * 1000)
    toast.success(`Generated ${schedule.length} pops over ${settings.duration}s.`)
  }, [settings])

  const play = useCallback(() => {
    if (pops.length === 0) {
      toast.error('Generate a pop sequence first.')
      return
    }
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext()
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') ctx.resume()
    const now = ctx.currentTime
    startTimeRef.current = now
    for (const tMs of pops) {
      const t = now + tMs / 1000
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = 90 + Math.random() * 60
      gain.gain.setValueAtTime(0.8, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.1)
    }
    setIsPlaying(true)
    const endTime = now + duration / 1000 + 0.2
    const tick = () => {
      const elapsed = ctx.currentTime - startTimeRef.current
      if (ctx.currentTime >= endTime) {
        setIsPlaying(false)
        return
      }
      const canvas = canvasRef.current
      if (canvas) {
        const g = canvas.getContext('2d')
        if (g) {
          g.clearRect(0, 0, canvas.width, canvas.height)
          g.fillStyle = 'hsl(var(--muted-foreground))'
          g.beginPath()
          for (const tMs of pops) {
            const x = (tMs / duration) * canvas.width
            const y = canvas.height / 2 + Math.sin(elapsed * 8 + x) * 8
            g.moveTo(x, y - 6)
            g.lineTo(x, y + 6)
          }
          g.stroke()
          const prog = (elapsed * 1000) / duration
          g.fillStyle = 'hsl(var(--primary))'
          g.fillRect(prog * canvas.width - 2, 0, 4, canvas.height)
        }
      }
      animRef.current = requestAnimationFrame(tick)
    }
    animRef.current = requestAnimationFrame(tick)
  }, [pops, duration])

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current)
      if (audioCtxRef.current) audioCtxRef.current.close()
    }
  }, [])

  const download = useCallback(() => {
    if (pops.length === 0) {
      toast.error('Generate a pop sequence first.')
      return
    }
    const blob = renderPopsToWav(pops, duration)
    downloadBlob(blob, safeFilename('exhaust-pop-loop.wav'))
  }, [pops, duration])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab using the Web Audio API. No audio leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="duration">Deceleration duration (seconds)</Label>
          <Slider
            id="duration"
            min={1}
            max={10}
            step={1}
            value={[settings.duration]}
            onValueChange={([v]) => set({ duration: v })}
            className="py-3"
          />
          <p className="text-sm text-muted-foreground">{settings.duration}s</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cylinders">Cylinders</Label>
          <Select value={String(settings.cylinders)} onValueChange={(v) => set({ cylinders: Number(v) })}>
            <SelectTrigger id="cylinders" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="4">4 cylinders</SelectItem>
              <SelectItem value="6">6 cylinders</SelectItem>
              <SelectItem value="8">8 cylinders</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="density">Pop density (pops per second)</Label>
        <Slider
          id="density"
          min={1}
          max={10}
          step={1}
          value={[settings.density]}
          onValueChange={([v]) => set({ density: v })}
          className="py-3"
        />
        <p className="text-sm text-muted-foreground">{Math.max(1, Math.round(settings.density))} pops/s</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={generate} className="min-h-11 flex-1">Generate</Button>
        <Button variant="outline" onClick={play} disabled={pops.length === 0} className="min-h-11 flex-1">
          {isPlaying ? 'Playing…' : 'Play'}
        </Button>
        <Button variant="outline" onClick={download} disabled={pops.length === 0} className="min-h-11 flex-1">
          Download WAV
        </Button>
      </div>
      <canvas ref={canvasRef} width={600} height={80} className="h-20 w-full rounded-md border border-border" />
      <p className="text-xs text-muted-foreground">
        {pops.length > 0 ? `${pops.length} pops across ${settings.duration}s` : 'Generate a sequence to see the timeline.'}
      </p>
    </div>
  )
}
