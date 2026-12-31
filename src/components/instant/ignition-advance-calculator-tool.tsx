'use client'

// Ignition Advance Calculator — sums base, mechanical, and vacuum advance for
// classic engines. Runs fully client-side with plain math and canvas drawing.

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  base: 10,
  mech: 14,
  vacuum: 12,
  rpm: 3000,
}

const MAX_SAFE_TOTAL = 45

function renderAdvanceChart(curve: Array<{ rpm: number; advance: number }>): HTMLCanvasElement {
  const width = 300
  const height = 120
  const maxAdvance = Math.max(50, ...curve.map(p => p.advance))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.fillStyle = '#09090b'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#52525b'
  ctx.lineWidth = 1
  for (let i = 0; i <= 4; i++) {
    const y = height - (i / 4) * (height - 20) - 10
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }
  ctx.strokeStyle = '#f59e0b'
  ctx.lineWidth = 2
  ctx.beginPath()
  curve.forEach((p, i) => {
    const x = (p.rpm / 8000) * width
    const y = height - (p.advance / maxAdvance) * (height - 20) - 10
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.stroke()
  return canvas
}

export function IgnitionAdvanceCalculatorTool() {
  const [settings, set] = useToolSettings('ignition-advance-calculator', DEFAULTS)

  const total = useMemo(() => {
    const vacuumAdvance = settings.vacuum > 0 ? settings.vacuum : 0
    return settings.base + settings.mech + vacuumAdvance
  }, [settings])

  const overAdvance = total > MAX_SAFE_TOTAL

  const curve = useMemo(() => {
    const pts: { rpm: number; advance: number }[] = []
    for (let rpm = 0; rpm <= 8000; rpm += 500) {
      const mechAt = rpm <= 1000 ? 0 : Math.min(settings.mech, (rpm - 1000) / 6000 * settings.mech)
      const vacuumAt = settings.vacuum > 0 ? settings.vacuum : 0
      pts.push({ rpm, advance: settings.base + mechAt + vacuumAt })
    }
    return pts
  }, [settings])

  const [chart, setChart] = useState<HTMLCanvasElement | null>(null)

  useEffect(() => {
    setChart(renderAdvanceChart(curve))
  }, [curve])

  const copySheet = () => {
    const text = `Ignition Tuning Sheet\nBase timing: ${settings.base}° BTDC\nMechanical advance: ${settings.mech}°\nVacuum advance: ${settings.vacuum > 0 ? settings.vacuum + '°' : 'disabled (0 inHg)'}\nRPM: ${settings.rpm}\nTotal advance: ${total}°\nStatus: ${overAdvance ? 'OVER-ADVANCE DANGER' : 'Within safe range'}`
    copyWithFeedback(text)
  }

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All advance math happens in this tab — nothing leaves your device." />
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="base">Base timing: {settings.base}° BTDC</Label>
          <Slider id="base" min={0} max={20} step={1} value={[settings.base]} onValueChange={(v) => set({ base: v[0] })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mech">Mechanical advance: {settings.mech}°</Label>
          <Slider id="mech" min={0} max={30} step={1} value={[settings.mech]} onValueChange={(v) => set({ mech: v[0] })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="vacuum">Intake vacuum: {settings.vacuum} inHg</Label>
          <Slider id="vacuum" min={0} max={20} step={1} value={[settings.vacuum]} onValueChange={(v) => set({ vacuum: v[0] })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rpm">Engine RPM: {settings.rpm}</Label>
          <Slider id="rpm" min={500} max={8000} step={100} value={[settings.rpm]} onValueChange={(v) => set({ rpm: v[0] })} className="min-h-11" />
        </div>
      </div>

      <div className="rounded-lg border border-border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Total advance</span>
          <span className={`text-2xl font-bold ${overAdvance ? 'text-red-500' : 'text-foreground'}`}>{total}°</span>
        </div>
        {overAdvance && (
          <p className="text-sm text-red-500 font-medium">⚠ Over-advance danger — keep total under 45°.</p>
        )}
        <div className="flex justify-center">
          {chart && (
            <img src={chart.toDataURL()} alt="Advance curve chart" className="max-w-full h-auto rounded-md" />
          )}
        </div>
        <p className="text-xs text-muted-foreground">Curve: base + mechanical ramping in by 7000 RPM + vacuum (if above 0 inHg).</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Button onClick={copySheet} className="min-h-11 flex-1">Copy tuning sheet</Button>
        <Button variant="outline" className="min-h-11 flex-1" onClick={() => set({ base: 10, mech: 14, vacuum: 12, rpm: 3000 })}>Reset</Button>
      </div>
    </div>
  )
}
