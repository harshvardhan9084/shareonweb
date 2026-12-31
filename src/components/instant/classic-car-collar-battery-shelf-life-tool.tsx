'use client'

// Battery Shelf Life Planner — predicts when a classic car battery drops below 80% SOC
// based on type, capacity, last charge date, and parasitic drain. All math runs in
// this tab using plain browser APIs; no data leaves the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  batteryType: 'flooded',
  capacity: '60',
  drain: '5',
  lastCharge: '2025-01-01',
}

const SELF_DISCHARGE: Record<string, number> = { flooded: 0.004, agm: 0.002, gel: 0.0015 }

interface Result {
  overdue?: boolean
  message?: string
  soc?: number
  lowDate?: Date
  countdown?: number
  alertLow?: boolean
  days?: number
  points?: number[]
}

function drawCanvas(canvas: HTMLCanvasElement, points: number[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width, h = canvas.height
  ctx.clearRect(0, 0, w, h)
  ctx.strokeStyle = 'hsl(var(--border))'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(20, 10)
  ctx.lineTo(20, h - 20)
  ctx.lineTo(w - 10, h - 20)
  ctx.stroke()
  ctx.fillStyle = 'hsl(var(--muted-foreground))'
  ctx.font = '10px sans-serif'
  ctx.fillText('100%', 2, 14)
  ctx.fillText('80%', 8, h - 20 - (h - 30) * 0.2)
  ctx.fillText('0%', 6, h - 10)
  ctx.strokeStyle = 'hsl(var(--foreground))'
  ctx.lineWidth = 2
  ctx.beginPath()
  points.forEach((p, i) => {
    const x = 20 + (i / (points.length - 1)) * (w - 40)
    const y = h - 20 - (p / 100) * (h - 30)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
}

export function ClassicCarCollarBatteryShelfLifeTool() {
  const [settings, set] = useToolSettings('classic-car-collar-battery-shelf-life', DEFAULTS)
  const [result, setResult] = useState<Result | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const run = useCallback(() => {
    const capacity = parseFloat(settings.capacity)
    const drain = parseFloat(settings.drain) || 5
    const last = new Date(settings.lastCharge + 'T00:00:00')
    if (!capacity || capacity <= 0 || isNaN(last.getTime())) {
      toast.error('Enter a valid capacity and last charge date.')
      return
    }
    const now = new Date()
    const days = Math.floor((now.getTime() - last.getTime()) / 86400000)
    if (days < 0) {
      setResult({ overdue: true, message: 'That charge date is in the future — check the calendar.' })
      return
    }
    const rate = SELF_DISCHARGE[settings.batteryType] ?? 0.004
    const soc = 100 - days * rate - (drain / 1000 / capacity) * days * 100
    const clamped = Math.max(0, Math.min(100, soc))
    const daysTo80 = (20 / (rate + (drain / 1000 / capacity) * 100)) * 1
    const lowDate = new Date(last.getTime() + daysTo80 * 86400000)
    const countdown = Math.max(0, Math.ceil((lowDate.getTime() - now.getTime()) / 86400000))
    const alertLow = clamped < 80
    const points = Array.from({ length: 60 }, (_, i) => {
      const d = (i / 59) * Math.max(days + 30, 60)
      return Math.max(0, Math.min(100, 100 - d * rate - (drain / 1000 / capacity) * d * 100))
    })
    setResult({ soc: clamped, lowDate, countdown, alertLow, days, points })
    if (alertLow) toast.warning('Battery is below 80% — charge it soon.')
  }, [settings])

  useEffect(() => {
    if (result && result.points && canvasRef.current) drawCanvas(canvasRef.current, result.points)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen on this device — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="battery-type">Battery type</Label>
        <Select value={settings.batteryType} onValueChange={(v) => set({ batteryType: v })}>
          <SelectTrigger id="battery-type" className="min-h-11 w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="flooded">Flooded</SelectItem>
            <SelectItem value="agm">AGM</SelectItem>
            <SelectItem value="gel">Gel</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="capacity">Capacity (Ah)</Label>
        <Input id="capacity" type="number" min="1" step="1" value={settings.capacity} onChange={(e) => set({ capacity: e.target.value })} className="min-h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="drain">Parasitic drain (mA)</Label>
        <Input id="drain" type="number" min="0" step="0.1" value={settings.drain} onChange={(e) => set({ drain: e.target.value })} className="min-h-11" />
        <p className="text-xs text-muted-foreground">If left at 0, I assume 5 mA.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="last-charge">Date of last full charge</Label>
        <Input id="last-charge" type="date" value={settings.lastCharge} onChange={(e) => set({ lastCharge: e.target.value })} className="min-h-11" />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate</Button>
      {result && result.overdue && (
        <div className="rounded-md border border-border bg-background p-4 text-sm">{result.message}</div>
      )}
      {result && !result.overdue && (
        <div className="space-y-4">
          <canvas ref={canvasRef} width={300} height={160} className="w-full rounded-md border border-border" />
          <div className="rounded-md border border-border bg-background p-4 space-y-2">
            <p className="text-sm"><span className="font-medium">Current SOC:</span> {result.soc?.toFixed(1)}%</p>
            <p className="text-sm"><span className="font-medium">Lowest 80% date:</span> {result.lowDate?.toLocaleDateString()}</p>
            <p className="text-sm"><span className="font-medium">Countdown:</span> {result.countdown} days</p>
            {result.alertLow && <p className="text-sm text-red-600">Alert: below 80% — charge soon.</p>}
          </div>
          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(`SOC: ${result.soc?.toFixed(1)}% | 80% date: ${result.lowDate?.toLocaleDateString()} | Countdown: ${result.countdown} days`)}>Copy summary</Button>
        </div>
      )}
    </div>
  )
}
