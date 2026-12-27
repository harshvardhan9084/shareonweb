'use client'

// Timing Advance Curve — plot a distributor timing advance curve from RPM and
// advance values. Everything runs on this device with the Canvas API.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { curveStyle: 'smooth' }

export function ClassicCarMsdTimingAdvanceTool() {
  const [points, setPoints] = useState<{ rpm: string; adv: string }[]>([
    { rpm: '800', adv: '10' },
    { rpm: '2000', adv: '18' },
    { rpm: '3500', adv: '24' },
    { rpm: '5000', adv: '30' },
  ])
  const [pasted, setPasted] = useState('')
  const [settings, set] = useToolSettings('classic-car-msd-timing-advance', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const parsed = useMemo(() => {
    const rows = points
      .map((p) => ({ rpm: Number(p.rpm), adv: Number(p.adv) }))
      .filter((p) => !Number.isNaN(p.rpm) && !Number.isNaN(p.adv))
    const sorted = [...rows].sort((a, b) => a.rpm - b.rpm)
    const increasing = rows.every((p, i) => i === 0 || p.rpm > rows[i - 1].rpm)
    return { rows, sorted, increasing }
  }, [points])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = 640
    const h = 400
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(dpr, dpr)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    if (parsed.rows.length < 2) {
      ctx.fillStyle = '#666'
      ctx.font = '14px sans-serif'
      ctx.fillText('Add at least two points to draw a curve.', 20, 20)
      return
    }

    const maxRpm = Math.max(...parsed.rows.map((p) => p.rpm)) * 1.1 || 6000
    const maxAdv = Math.max(...parsed.rows.map((p) => p.adv), 20) * 1.2 || 40
    const pad = { l: 50, r: 20, t: 20, b: 40 }
    const plotW = w - pad.l - pad.r
    const plotH = h - pad.t - pad.b
    const x = (rpm: number) => pad.l + (rpm / maxRpm) * plotW
    const y = (adv: number) => pad.t + plotH - (Math.max(0, adv) / maxAdv) * plotH

    ctx.strokeStyle = '#ddd'
    ctx.fillStyle = '#555'
    ctx.font = '11px sans-serif'
    for (let i = 0; i <= 5; i++) {
      const gx = pad.l + (i / 5) * plotW
      ctx.beginPath()
      ctx.moveTo(gx, pad.t)
      ctx.lineTo(gx, pad.t + plotH)
      ctx.stroke()
      ctx.fillText(Math.round((i / 5) * maxRpm).toString(), gx - 12, h - 15)
    }
    for (let i = 0; i <= 4; i++) {
      const gy = pad.t + (i / 4) * plotH
      ctx.beginPath()
      ctx.moveTo(pad.l, gy)
      ctx.lineTo(pad.l + plotW, gy)
      ctx.stroke()
      ctx.fillText(Math.round((1 - i / 4) * maxAdv).toString(), 8, gy + 4)
    }

    ctx.strokeStyle = '#2563eb'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    const data = settings.curveStyle === 'step' ? parsed.sorted : parsed.rows
    data.forEach((p, i) => {
      const px = x(p.rpm)
      const py = y(p.adv)
      if (i === 0) ctx.moveTo(px, py)
      else if (settings.curveStyle === 'step') {
        ctx.lineTo(px, data[i - 1] ? y(data[i - 1].adv) : py)
        ctx.lineTo(px, py)
      } else ctx.lineTo(px, py)
    })
    ctx.stroke()
  }, [parsed, settings.curveStyle])

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'timing-advance-curve.png')
    }, 'image/png')
  }, [])

  const handlePaste = useCallback(() => {
    const lines = pasted.trim().split(/\n+/)
    const newPoints = lines
      .map((line) => {
        const parts = line.trim().split(/[\s,;]+/)
        if (parts.length < 2) return null
        return { rpm: parts[0], adv: parts[1] }
      })
      .filter((p): p is { rpm: string; adv: string } => p !== null)
    if (newPoints.length === 0) {
      toast.error('No valid rows found. Use format: rpm advance')
      return
    }
    setPoints(newPoints)
    setPasted('')
    toast.success(`Imported ${newPoints.length} points.`)
  }, [pasted])

  const updatePoint = useCallback((i: number, field: 'rpm' | 'adv', value: string) => {
    setPoints((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)))
  }, [])

  const addPoint = useCallback(() => {
    setPoints((prev) => [...prev, { rpm: '', adv: '' }])
  }, [])

  const removePoint = useCallback((i: number) => {
    setPoints((prev) => prev.filter((_, idx) => idx !== i))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All data stays in this tab. The graph is drawn locally with the Canvas API." />
      <div className="space-y-2">
        <Label htmlFor="paste-area">Paste table (RPM advance per line)</Label>
        <textarea
          id="paste-area"
          className="min-h-11 w-full rounded-md border border-border bg-background p-3 text-sm"
          placeholder="800 10\n2000 18\n3500 24"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
        />
        <Button variant="outline" className="min-h-11" onClick={handlePaste}>
          Import table
        </Button>
      </div>

      <div className="space-y-2">
        <Label>Points</Label>
        {points.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              className="min-h-11 w-28"
              placeholder="RPM"
              value={p.rpm}
              onChange={(e) => updatePoint(i, 'rpm', e.target.value)}
              aria-label={`Point ${i + 1} RPM`}
            />
            <Input
              className="min-h-11 w-28"
              placeholder="Advance"
              value={p.adv}
              onChange={(e) => updatePoint(i, 'adv', e.target.value)}
              aria-label={`Point ${i + 1} advance`}
            />
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removePoint(i)}>
              Remove
            </Button>
          </div>
        ))}
        <Button variant="outline" className="min-h-11" onClick={addPoint}>
          Add point
        </Button>
      </div>

      {parsed.rows.length > 1 && !parsed.increasing && (
        <p className="text-sm text-destructive">Warning: RPM values are not strictly increasing. The chart will sort them.</p>
      )}

      <div className="space-y-2">
        <Label htmlFor="curve-style">Curve style</Label>
        <Select value={settings.curveStyle} onValueChange={(v) => set({ curveStyle: v })}>
          <SelectTrigger id="curve-style" className="min-h-11 w-full sm:w-48">
            <span>{settings.curveStyle === 'step' ? 'Step' : 'Smooth'}</span>
          </SelectTrigger>
        </Select>
      </div>

      <canvas ref={canvasRef} className="w-full rounded-md border border-border" aria-label="Timing advance curve graph" />

      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" onClick={draw}>
          Draw curve
        </Button>
        <Button variant="outline" className="min-h-11" onClick={downloadPng}>
          Download PNG
        </Button>
      </div>
    </div>
  )
}
