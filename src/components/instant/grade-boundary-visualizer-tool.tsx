'use client'

// Grade Boundary Visualizer — turns a score and grade boundaries into a live
// gauge plus a stacked zone bar. Everything stays on this device via plain
// Canvas and browser APIs.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  pass: 40,
  merit: 60,
  distinction: 80,
  passColor: '#10b981',
  meritColor: '#f59e0b',
  distinctionColor: '#8b5cf6',
  scale: 100,
}

function zoneColor(score: number, s: typeof DEFAULTS): string {
  if (score >= s.distinction) return s.distinctionColor
  if (score >= s.merit) return s.meritColor
  if (score >= s.pass) return s.passColor
  return '#ef4444'
}

function zoneLabel(score: number, s: typeof DEFAULTS): string {
  if (score >= s.distinction) return 'Distinction'
  if (score >= s.merit) return 'Merit'
  if (score >= s.pass) return 'Pass'
  return 'Below pass'
}

export function GradeBoundaryVisualizerTool() {
  const [score, setScore] = useState('')
  const [settings, set] = useToolSettings('grade-boundary-visualizer', DEFAULTS)
  const gaugeRef = useRef<HTMLCanvasElement>(null)
  const barRef = useRef<HTMLCanvasElement>(null)

  const numericScore = useMemo(() => {
    const n = Number(score)
    return Number.isFinite(n) && n >= 0 ? n : null
  }, [score])

  const grade = useMemo(() => {
    if (numericScore === null) return null
    return zoneLabel(numericScore, settings)
  }, [numericScore, settings])

  const drawGauge = useCallback(() => {
    const canvas = gaugeRef.current
    if (!canvas || numericScore === null) return
    const dpr = window.devicePixelRatio || 1
    const size = 220
    canvas.width = size * dpr
    canvas.height = size * dpr
    canvas.style.width = `${size}px`
    canvas.style.height = `${size}px`
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    const cx = size / 2
    const cy = size / 2
    const r = 86
    const start = Math.PI * 0.75
    const end = Math.PI * 2.25
    const span = end - start
    const frac = Math.max(0, Math.min(1, numericScore / settings.scale))

    ctx.clearRect(0, 0, size, size)
    ctx.lineWidth = 18
    ctx.lineCap = 'round'

    const zones = [
      { color: '#ef4444', from: 0, to: Math.min(settings.pass, settings.scale) },
      { color: settings.passColor, from: settings.pass, to: Math.min(settings.merit, settings.scale) },
      { color: settings.meritColor, from: settings.merit, to: Math.min(settings.distinction, settings.scale) },
      { color: settings.distinctionColor, from: settings.distinction, to: settings.scale },
    ]

    for (const zone of zones) {
      if (zone.to <= zone.from) continue
      const a0 = start + (zone.from / settings.scale) * span
      const a1 = start + (zone.to / settings.scale) * span
      ctx.beginPath()
      ctx.strokeStyle = zone.color
      ctx.arc(cx, cy, r, a0, a1)
      ctx.stroke()
    }

    ctx.beginPath()
    ctx.strokeStyle = '#09090b'
    ctx.lineWidth = 4
    ctx.arc(cx, cy, r, start, start + frac * span)
    ctx.stroke()

    ctx.fillStyle = '#09090b'
    ctx.font = '700 36px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(numericScore), cx, cy + 12)
    ctx.font = '500 13px system-ui, sans-serif'
    ctx.fillStyle = '#71717a'
    ctx.fillText(grade ?? '', cx, cy + 34)
  }, [numericScore, settings, grade])

  const drawBar = useCallback(() => {
    const canvas = barRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = 300
    const h = 24
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    const zones = [
      { color: '#ef4444', from: 0, to: Math.min(settings.pass, settings.scale) },
      { color: settings.passColor, from: settings.pass, to: Math.min(settings.merit, settings.scale) },
      { color: settings.meritColor, from: settings.merit, to: Math.min(settings.distinction, settings.scale) },
      { color: settings.distinctionColor, from: settings.distinction, to: settings.scale },
    ]

    ctx.fillStyle = '#e4e4e7'
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 8)
    ctx.fill()

    let x = 0
    for (const zone of zones) {
      if (zone.to <= zone.from) continue
      const zWidth = ((zone.to - zone.from) / settings.scale) * w
      ctx.fillStyle = zone.color
      ctx.beginPath()
      ctx.roundRect(x, 0, zWidth, h, 8)
      ctx.fill()
      x += zWidth
    }

    if (numericScore !== null) {
      const markerX = (numericScore / settings.scale) * w
      ctx.fillStyle = '#09090b'
      ctx.beginPath()
      ctx.roundRect(markerX - 2, -4, 4, h + 8, 2)
      ctx.fill()
    }
  }, [numericScore, settings])

  useEffect(() => {
    drawGauge()
    drawBar()
  }, [drawGauge, drawBar])

  const handleShare = useCallback(async () => {
    if (numericScore === null || !grade) {
      toast.error('Enter a valid score first.')
      return
    }
    const text = `My score: ${numericScore} (${grade})`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Grade Boundary Visualizer', text })
      } catch {
        // user cancelled — no toast needed
      }
    } else {
      await copyWithFeedback(text)
      toast.success('Copied score + grade to clipboard.')
    }
  }, [numericScore, grade])

  const handleCopy = useCallback(async () => {
    if (numericScore === null || !grade) {
      toast.error('Enter a valid score first.')
      return
    }
    await copyWithFeedback(`My score: ${numericScore} (${grade})`)
  }, [numericScore, grade])

  return (
    <div className="space-y-6 max-w-xl">
      <PrivacyStrip detail="Your score and boundaries are processed right here in this tab — nothing leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="score-input">Score</Label>
          <Input
            id="score-input"
            type="number"
            min={0}
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder={`0–${settings.scale}`}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="scale-select">Max score</Label>
          <Select
            value={String(settings.scale)}
            onValueChange={(v) => set({ scale: Number(v) })}
          >
            <SelectTrigger id="scale-select" className="min-h-11">
              <SelectValue placeholder="Scale" />
            </SelectTrigger>
            <SelectContent>
              {[50, 100, 200, 500, 1000].map((s) => (
                <SelectItem key={s} value={String(s)}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(['pass', 'merit', 'distinction'] as const).map((zone) => (
          <div key={zone} className="space-y-2">
            <Label htmlFor={`${zone}-input`} className="capitalize">{zone}</Label>
            <div className="flex items-center gap-2">
              <Input
                id={`${zone}-input`}
                type="number"
                min={0}
                max={settings.scale}
                value={settings[zone]}
                onChange={(e) => set({ [zone]: Math.max(0, Math.min(settings.scale, Number(e.target.value))) })}
                className="min-h-11"
              />
              <input
                type="color"
                value={settings[`${zone}Color` as keyof typeof DEFAULTS] as string}
                onChange={(e) => set({ [`${zone}Color`]: e.target.value })}
                aria-label={`${zone} color`}
                className="h-11 w-11 shrink-0 cursor-pointer rounded-md border border-border bg-background p-1"
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center gap-2">
        <canvas ref={gaugeRef} className="mx-auto" aria-label="Grade gauge" />
        <canvas ref={barRef} className="mx-auto" aria-label="Grade zones bar" />
      </div>

      {numericScore !== null && grade && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">
            Copy score + grade
          </Button>
          <Button onClick={handleShare} variant="outline" className="min-h-11 flex-1 sm:flex-none">
            Share
          </Button>
        </div>
      )}
    </div>
  )
}
