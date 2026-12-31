'use client'

// 18650 Pack Builder — designs a battery pack from per-cell specs.
// All math and the schematic drawing happen on-device via the Canvas API.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  series: '13',
  parallel: '4',
  capacity: '3000',
  voltage: '3.7',
  resistance: '30',
  maxAmp: '10',
  topology: 'series-first',
}

interface PackSummary {
  voltage: number
  capacity: number
  energy: number
  resistance: number
  maxCurrent: number
  cells: number
}

function calculatePack(s: typeof DEFAULTS): PackSummary | null {
  const series = parseInt(s.series, 10)
  const parallel = parseInt(s.parallel, 10)
  const capacity = parseFloat(s.capacity)
  const voltage = parseFloat(s.voltage)
  const resistance = parseFloat(s.resistance)
  const maxAmp = parseFloat(s.maxAmp)

  if (!Number.isFinite(series) || !Number.isFinite(parallel) || !Number.isFinite(capacity) || !Number.isFinite(voltage) || !Number.isFinite(resistance) || !Number.isFinite(maxAmp)) return null
  if (series < 1 || parallel < 1 || capacity <= 0 || voltage <= 0 || resistance <= 0 || maxAmp <= 0) return null
  if (series > 100 || parallel > 100) return null

  return {
    voltage: voltage * series,
    capacity: capacity * parallel,
    energy: (voltage * series * capacity * parallel) / 1000,
    resistance: (resistance * series) / parallel,
    maxCurrent: maxAmp * parallel,
    cells: series * parallel,
  }
}

function drawSchematic(canvas: HTMLCanvasElement, series: number, parallel: number, topology: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const cssW = Math.min(760, Math.max(320, canvas.clientWidth))
  const cellW = 44
  const cellH = 24
  const gap = 10
  const padX = 30
  const padY = 30
  const cols = topology === 'series-first' ? series : parallel
  const rows = topology === 'series-first' ? parallel : series
  const totalW = cols * cellW + (cols - 1) * gap + padX * 2
  const totalH = rows * cellH + (rows - 1) * gap + padY * 2
  canvas.width = totalW * dpr
  canvas.height = totalH * dpr
  canvas.style.width = `${totalW}px`
  canvas.style.height = `${totalH}px`
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, totalW, totalH)

  ctx.fillStyle = 'hsl(var(--background))'
  ctx.fillRect(0, 0, totalW, totalH)

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = padX + c * (cellW + gap)
      const y = padY + r * (cellH + gap)
      ctx.strokeStyle = 'hsl(var(--border))'
      ctx.lineWidth = 1.5
      ctx.strokeRect(x, y, cellW, cellH)
      ctx.fillStyle = 'hsl(var(--foreground))'
      ctx.font = '10px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('+', x + 8, y + 8)
      ctx.fillText('−', x + cellW - 8, y + cellH - 8)
      ctx.fillText(`${r + 1},${c + 1}`, x + cellW / 2, y + cellH / 2)
      if (c < cols - 1) {
        ctx.beginPath()
        ctx.moveTo(x + cellW, y + cellH / 2)
        ctx.lineTo(x + cellW + gap, y + cellH / 2)
        ctx.stroke()
      }
    }
  }

  ctx.fillStyle = 'hsl(var(--foreground))'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('+', 4, padY / 2)
  ctx.fillText('−', 4, totalH - padY / 2)
}

export function BatteryPack18650CalculatorTool() {
  const [settings, set] = useToolSettings('battery-pack-18650-calculator', DEFAULTS)
  const [summary, setSummary] = useState<PackSummary | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const series = parseInt(settings.series, 10) || 0
  const parallel = parseInt(settings.parallel, 10) || 0
  const capacity = parseFloat(settings.capacity) || 0
  const mismatch = capacity > 0 && parallel > 1 && (capacity % 100 !== 0)

  const run = useCallback(() => {
    const result = calculatePack(settings)
    if (!result) {
      toast.error('Enter valid positive numbers for all fields (1-100 cells).')
      setSummary(null)
      return
    }
    setSummary(result)
    if (mismatch) toast.warning('Parallel cells have mismatched capacity — check your cells.')
  }, [settings, mismatch])

  useEffect(() => {
    if (canvasRef.current && series > 0 && parallel > 0) {
      drawSchematic(canvasRef.current, series, parallel, settings.topology)
    }
  }, [series, parallel, settings.topology])

  const exportCsv = useCallback(() => {
    if (!summary) {
      toast.error('Run the calculation first.')
      return
    }
    const rows = [
      ['Pack Spec', 'Value'],
      ['Series cells', settings.series],
      ['Parallel cells', settings.parallel],
      ['Total cells', String(summary.cells)],
      ['Pack voltage (V)', summary.voltage.toFixed(2)],
      ['Pack capacity (mAh)', summary.capacity.toFixed(0)],
      ['Pack energy (Wh)', summary.energy.toFixed(2)],
      ['Total internal resistance (mΩ)', summary.resistance.toFixed(2)],
      ['Max continuous current (A)', summary.maxCurrent.toFixed(2)],
      ['Cell capacity (mAh)', settings.capacity],
      ['Cell nominal voltage (V)', settings.voltage],
      ['Cell internal resistance (mΩ)', settings.resistance],
      ['Cell max continuous current (A)', settings.maxAmp],
    ]
    const csv = rows.map((r) => r.join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), '18650-pack-spec.csv')
  }, [summary, settings])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations and the schematic drawing happen in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="series">Cells in series</Label>
          <Input id="series" type="number" min="1" max="100" value={settings.series} onChange={(e) => set({ series: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="parallel">Cells in parallel</Label>
          <Input id="parallel" type="number" min="1" max="100" value={settings.parallel} onChange={(e) => set({ parallel: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="capacity">Cell capacity (mAh)</Label>
          <Input id="capacity" type="number" min="1" step="10" value={settings.capacity} onChange={(e) => set({ capacity: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="voltage">Nominal voltage (V)</Label>
          <Input id="voltage" type="number" min="0.1" step="0.1" value={settings.voltage} onChange={(e) => set({ voltage: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="resistance">Internal resistance (mΩ)</Label>
          <Input id="resistance" type="number" min="1" step="1" value={settings.resistance} onChange={(e) => set({ resistance: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxAmp">Max continuous current (A)</Label>
          <Input id="maxAmp" type="number" min="0.1" step="0.5" value={settings.maxAmp} onChange={(e) => set({ maxAmp: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="topology">Schematic layout</Label>
          <Select value={settings.topology} onValueChange={(v) => set({ topology: v })}>
            <SelectTrigger id="topology" className="min-h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="series-first">Series first</SelectItem>
              <SelectItem value="parallel-first">Parallel first</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={run} className="min-h-11">Calculate pack</Button>
        <Button variant="outline" onClick={exportCsv} className="min-h-11">Export CSV</Button>
      </div>
      {summary && (
        <div className="rounded-lg border bg-background p-4">
          <h3 className="mb-3 font-semibold">Pack summary</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-muted-foreground">Voltage</dt><dd className="font-medium">{summary.voltage.toFixed(2)} V</dd></div>
            <div><dt className="text-muted-foreground">Capacity</dt><dd className="font-medium">{summary.capacity.toFixed(0)} mAh</dd></div>
            <div><dt className="text-muted-foreground">Energy</dt><dd className="font-medium">{summary.energy.toFixed(2)} Wh</dd></div>
            <div><dt className="text-muted-foreground">Internal resistance</dt><dd className="font-medium">{summary.resistance.toFixed(2)} mΩ</dd></div>
            <div><dt className="text-muted-foreground">Max continuous current</dt><dd className="font-medium">{summary.maxCurrent.toFixed(2)} A</dd></div>
            <div><dt className="text-muted-foreground">Total cells</dt><dd className="font-medium">{summary.cells}</dd></div>
          </dl>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-sm text-muted-foreground">Schematic</span>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`18650 pack: ${summary.voltage.toFixed(2)}V, ${summary.capacity.toFixed(0)}mAh, ${summary.energy.toFixed(2)}Wh`)}>Copy summary</Button>
          </div>
          <canvas ref={canvasRef} className="mt-2 max-w-full rounded-md border" />
        </div>
      )}
    </div>
  )
}
