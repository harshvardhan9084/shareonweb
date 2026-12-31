'use client'

// Seed Viability Tracker — plots a seed viability degradation curve using a
// simple exponential decay model. All math and drawing happen in this tab
// with the Canvas API; no data leaves the device.

import { useCallback, useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  lotName: 'Tomato — Early Girl',
  purchaseDate: new Date().toISOString().slice(0, 10),
  shelfLife: 5,
  initialViability: 92,
  threshold: 70,
  currentYear: new Date().getFullYear(),
}

function viabilityAt(year: number, purchaseYear: number, shelfLife: number, initial: number) {
  const age = Math.max(0, year - purchaseYear)
  const decay = Math.exp(-age / shelfLife)
  return Math.round(initial * decay * 10) / 10
}

export function SeedViabilityTrackerTool() {
  const [settings, set] = useToolSettings('seed-viability-tracker', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const purchaseYear = useMemo(() => {
    const d = new Date(settings.purchaseDate)
    return isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear()
  }, [settings.purchaseDate])

  const years = useMemo(() => {
    const count = Math.max(2, Math.min(30, settings.shelfLife + 2))
    return Array.from({ length: count }, (_, i) => purchaseYear + i)
  }, [purchaseYear, settings.shelfLife])

  const projections = useMemo(() => {
    return years.map((year) => ({
      year,
      viability: viabilityAt(year, purchaseYear, settings.shelfLife, settings.initialViability),
    }))
  }, [years, purchaseYear, settings.shelfLife, settings.initialViability])

  const currentViability = useMemo(() => {
    return viabilityAt(settings.currentYear, purchaseYear, settings.shelfLife, settings.initialViability)
  }, [settings.currentYear, purchaseYear, settings.shelfLife, settings.initialViability])

  const isBelow = currentViability < settings.threshold

  const drawChart = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    ctx.clearRect(0, 0, width, height)

    const pad = { left: 40, right: 16, top: 16, bottom: 32 }
    const chartW = width - pad.left - pad.right
    const chartH = height - pad.top - pad.bottom

    const maxY = 100
    const minYear = years[0]
    const maxYear = years[years.length - 1]

    const xFor = (year: number) => pad.left + ((year - minYear) / (maxYear - minYear)) * chartW
    const yFor = (v: number) => pad.top + (1 - v / maxY) * chartH

    // Grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)'
    ctx.fillStyle = '#94a3b8'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'right'
    for (let v = 0; v <= 100; v += 25) {
      const y = yFor(v)
      ctx.beginPath()
      ctx.moveTo(pad.left, y)
      ctx.lineTo(width - pad.right, y)
      ctx.stroke()
      ctx.fillText(`${v}%`, pad.left - 6, y + 4)
    }

    // Threshold line
    ctx.strokeStyle = '#f59e0b'
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(pad.left, yFor(settings.threshold))
    ctx.lineTo(width - pad.right, yFor(settings.threshold))
    ctx.stroke()
    ctx.setLineDash([])

    // Projection line
    ctx.strokeStyle = '#22c55e'
    ctx.lineWidth = 2
    ctx.beginPath()
    projections.forEach((p, i) => {
      const x = xFor(p.year)
      const y = yFor(p.viability)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    // Points
    projections.forEach((p) => {
      const x = xFor(p.year)
      const y = yFor(p.viability)
      ctx.beginPath()
      ctx.arc(x, y, 3, 0, Math.PI * 2)
      ctx.fillStyle = p.year === settings.currentYear ? '#ef4444' : '#22c55e'
      ctx.fill()
    })

    // X-axis labels
    ctx.textAlign = 'center'
    ctx.fillStyle = '#94a3b8'
    const step = Math.max(1, Math.ceil(years.length / 8))
    years.forEach((year, i) => {
      if (i % step === 0 || i === years.length - 1) {
        ctx.fillText(String(year), xFor(year), height - 8)
      }
    })
  }, [years, projections, settings.threshold, settings.currentYear])

  const handleDownload = useCallback(() => {
    const header = 'Year,Viability (%)'
    const rows = projections.map((p) => `${p.year},${p.viability}`)
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, `${settings.lotName.replace(/\s+/g, '-').toLowerCase()}-viability.csv`)
  }, [projections, settings.lotName])

  const handleRun = useCallback(() => {
    if (!settings.lotName.trim()) {
      toast.error('Enter a seed lot name.')
      return
    }
    if (!settings.purchaseDate) {
      toast.error('Pick a purchase date.')
      return
    }
    if (settings.initialViability <= 0 || settings.initialViability > 100) {
      toast.error('Initial viability must be between 1 and 100%.')
      return
    }
    if (settings.shelfLife <= 0) {
      toast.error('Shelf life must be at least 1 year.')
      return
    }
    drawChart()
    toast.success('Viability updated.')
  }, [settings, drawChart])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="lot-name">Seed lot name</Label>
          <Input
            id="lot-name"
            value={settings.lotName}
            onChange={(e) => set({ lotName: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchase-date">Purchase date</Label>
          <Input
            id="purchase-date"
            type="date"
            value={settings.purchaseDate}
            onChange={(e) => set({ purchaseDate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="shelf-life">Recommended shelf life (years)</Label>
          <Select value={String(settings.shelfLife)} onValueChange={(v) => set({ shelfLife: Number(v) })}>
            <SelectTrigger id="shelf-life" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} years</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="initial-viability">Initial viability (%)</Label>
          <Input
            id="initial-viability"
            type="number"
            min={1}
            max={100}
            value={settings.initialViability}
            onChange={(e) => set({ initialViability: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="threshold">Warning threshold: {settings.threshold}%</Label>
        </div>
        <Slider
          id="threshold"
          min={10}
          max={95}
          step={5}
          value={[settings.threshold]}
          onValueChange={(v) => set({ threshold: v[0] })}
          className="py-2"
        />
      </div>

      <Button onClick={handleRun} className="min-h-11 w-full sm:w-auto">
        Update Viability
      </Button>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border p-4">
          <canvas
            ref={canvasRef}
            width={560}
            height={280}
            className="h-auto w-full"
            aria-label="Seed viability degradation curve chart"
          />
        </div>
        <div className="space-y-4">
          <div className={`rounded-lg border p-4 ${isBelow ? 'border-red-500 bg-red-50' : 'border-green-500 bg-green-50'}`}>
            <p className="text-sm text-muted-foreground">Current estimated viability ({settings.currentYear})</p>
            <p className="text-3xl font-bold">{currentViability}%</p>
            <p className="text-sm mt-1">
              {isBelow ? '⚠ Below your warning threshold — consider replanting.' : '✓ Above your warning threshold.'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(projections.map((p) => `${p.year}: ${p.viability}%`).join('\n'))}
            >
              Copy Table
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              Download CSV
            </Button>
          </div>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Year</TableHead>
            <TableHead>Estimated Viability</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projections.map((p) => (
            <TableRow key={p.year}>
              <TableCell>{p.year}</TableCell>
              <TableCell>{p.viability}%</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
