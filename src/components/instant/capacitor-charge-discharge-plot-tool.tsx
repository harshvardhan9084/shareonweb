'use client'

// Capacitor Plotter — simulate RC charge/discharge curves with time-constant
// markers and CSV export. All math and drawing happen locally in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { mode: 'charge' as 'charge' | 'discharge', resistance: 1000, capacitance: 100, initialVoltage: 0, targetVoltage: 5 }

const TAU_MULTIPLIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

function computeSeries(mode: 'charge' | 'discharge', R: number, C: number, v0: number, vTarget: number) {
  const tau = R * C * 1e-6
  const vStart = mode === 'charge' ? v0 : vTarget
  const vEnd = mode === 'charge' ? vTarget : v0
  const totalTime = tau * 10
  const points: { t: number; v: number }[] = []
  for (let i = 0; i <= 200; i++) {
    const t = (totalTime * i) / 200
    const v = mode === 'charge'
      ? vEnd + (vStart - vEnd) * Math.exp(-t / tau)
      : vStart + (vEnd - vStart) * (1 - Math.exp(-t / tau))
    points.push({ t, v })
  }
  return { tau, points, totalTime }
}

export function CapacitorChargeDischargePlotTool() {
  const [settings, set] = useToolSettings('capacitor-charge-discharge-plot', DEFAULTS)
  const [resistance, setResistance] = useState(1000)
  const [capacitance, setCapacitance] = useState(100)
  const [initialVoltage, setInitialVoltage] = useState(0)
  const [targetVoltage, setTargetVoltage] = useState(5)

  const invalid = resistance <= 0 || capacitance <= 0
  const error = invalid ? 'Resistance and capacitance must be positive numbers.' : null

  const { tau, points, totalTime } = useMemo(() => {
    if (invalid) {
      return { tau: 0, points: [] as { t: number; v: number }[], totalTime: 0 }
    }
    return computeSeries(settings.mode, resistance, capacitance, initialVoltage, targetVoltage)
  }, [invalid, settings.mode, resistance, capacitance, initialVoltage, targetVoltage])

  const timeTo63 = tau
  const timeTo90 = tau * Math.log(10)

  const drawChart = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)

    const pad = { left: 48, right: 16, top: 16, bottom: 32 }
    const plotW = w - pad.left - pad.right
    const plotH = h - pad.top - pad.bottom
    const vMin = Math.min(initialVoltage, targetVoltage, 0)
    const vMax = Math.max(initialVoltage, targetVoltage, 1)
    const vRange = vMax - vMin || 1

    const x = (t: number) => pad.left + (t / totalTime) * plotW
    const y = (v: number) => pad.top + plotH - ((v - vMin) / vRange) * plotH

    ctx.strokeStyle = 'rgba(100,100,100,0.2)'
    ctx.fillStyle = '#888'
    ctx.font = '10px sans-serif'
    for (let i = 0; i <= 4; i++) {
      const v = vMin + (vRange * i) / 4
      const yy = y(v)
      ctx.beginPath()
      ctx.moveTo(pad.left, yy)
      ctx.lineTo(w - pad.right, yy)
      ctx.stroke()
      ctx.fillText(v.toFixed(1), 4, yy + 3)
    }
    for (let i = 0; i <= 5; i++) {
      const t = (totalTime * i) / 5
      const xx = x(t)
      ctx.beginPath()
      ctx.moveTo(xx, pad.top)
      ctx.lineTo(xx, h - pad.bottom)
      ctx.stroke()
      ctx.fillText(`${(t / 1000).toFixed(1)}s`, xx - 12, h - 12)
    }

    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 2
    ctx.beginPath()
    points.forEach((p, i) => {
      const px = x(p.t)
      const py = y(p.v)
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    })
    ctx.stroke()

    ctx.fillStyle = '#ef4444'
    TAU_MULTIPLIERS.forEach((m) => {
      const t = tau * m
      if (t > totalTime) return
      const xx = x(t)
      const v = settings.mode === 'charge'
        ? targetVoltage + (initialVoltage - targetVoltage) * Math.exp(-m)
        : initialVoltage + (targetVoltage - initialVoltage) * (1 - Math.exp(-m))
      const yy = y(v)
      ctx.beginPath()
      ctx.arc(xx, yy, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillText(`${m}τ`, xx + 5, yy - 5)
    })
  }, [points, totalTime, tau, settings.mode, initialVoltage, targetVoltage])

  const handleDownloadCsv = useCallback(() => {
    if (!points.length) {
      toast.error('No data to download. Fix input values first.')
      return
    }
    const header = 'time_s,voltage_v\n'
    const rows = points.map((p) => `${(p.t / 1000).toFixed(6)},${p.v.toFixed(6)}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, 'capacitor-curve.csv')
  }, [points])

  const handleSliderChange = useCallback((value: number[], which: 'R' | 'C') => {
    if (which === 'R') setResistance(value[0])
    else setCapacitance(value[0])
  }, [])

  const handleInputChange = useCallback((setter: (v: number) => void, fallback: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value)
    if (Number.isNaN(val) || val <= 0) {
      setter(fallback)
      toast.error('Please enter a positive number.')
    } else {
      setter(val)
    }
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations and chart rendering happen in this tab. Nothing is sent anywhere." />

      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="mode">Mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v as 'charge' | 'discharge' })}>
            <SelectTrigger id="mode" className="min-h-11 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="charge">Charge</SelectItem>
              <SelectItem value="discharge">Discharge</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="resistance">Resistance (Ω)</Label>
          <Input
            id="resistance"
            type="number"
            min={1}
            value={resistance}
            onChange={(e) => handleInputChange(setResistance, 1000)(e)}
            className="min-h-11"
          />
          <Slider
            min={100}
            max={100000}
            step={100}
            value={[resistance]}
            onValueChange={(v) => handleSliderChange(v, 'R')}
            className="mt-2"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="capacitance">Capacitance (μF)</Label>
          <Input
            id="capacitance"
            type="number"
            min={1}
            value={capacitance}
            onChange={(e) => handleInputChange(setCapacitance, 100)(e)}
            className="min-h-11"
          />
          <Slider
            min={10}
            max={1000}
            step={10}
            value={[capacitance]}
            onValueChange={(v) => handleSliderChange(v, 'C')}
            className="mt-2"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="initialVoltage">Initial Voltage (V)</Label>
          <Input
            id="initialVoltage"
            type="number"
            step={0.1}
            value={initialVoltage}
            onChange={(e) => setInitialVoltage(Number(e.target.value) || 0)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="targetVoltage">Target Voltage (V)</Label>
          <Input
            id="targetVoltage"
            type="number"
            step={0.1}
            value={targetVoltage}
            onChange={(e) => setTargetVoltage(Number(e.target.value) || 0)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="rounded-lg border bg-background p-4">
        <canvas ref={drawChart} className="h-64 w-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-md border p-4">
          <p className="text-sm font-medium">Time constant (τ)</p>
          <p className="text-2xl font-semibold">{(tau / 1000).toFixed(3)} s</p>
        </div>
        <div className="rounded-md border p-4">
          <p className="text-sm font-medium">Time to 63.2%</p>
          <p className="text-2xl font-semibold">{(timeTo63 / 1000).toFixed(3)} s</p>
          <p className="text-sm text-muted-foreground">Time to 90%: {(timeTo90 / 1000).toFixed(3)} s</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={handleDownloadCsv} className="min-h-11">Download CSV</Button>
        <TwoStepClear
          question="Reset all values?"
          onErase={() => { setResistance(1000); setCapacitance(100); setInitialVoltage(0); setTargetVoltage(5); set({ mode: 'charge' }) }}
        />
      </div>
    </div>
  )
}