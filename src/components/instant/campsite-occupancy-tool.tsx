'use client'

// Campsite Occupancy — a simple queuing model that estimates nightly occupancy,
// average wait time, and likely-full dates for a campground. All math runs
// on this device using plain browser APIs; no servers are involved.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { sites: 50, stay: 3, peakDays: 60, groupInfluence: 0.5, month: 6 }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function heatColor(p: number): string {
  if (p >= 0.9) return '#dc2626'
  if (p >= 0.7) return '#f59e0b'
  if (p >= 0.4) return '#fde047'
  return '#bbf7d0'
}

export function CampsiteOccupancyTool() {
  const [settings, set] = useToolSettings('campsite-occupancy', DEFAULTS)
  const [sitesInput, setSitesInput] = useState(String(DEFAULTS.sites))
  const [stayInput, setStayInput] = useState(String(DEFAULTS.stay))
  const [peakInput, setPeakInput] = useState(String(DEFAULTS.peakDays))

  const sites = parseInt(sitesInput, 10)
  const stay = parseInt(stayInput, 10)
  const peak = parseInt(peakInput, 10)

  const result = useMemo(() => {
    if (Number.isNaN(sites) || Number.isNaN(stay) || Number.isNaN(peak)) return null
    if (sites <= 0) return { error: 'Site count must be greater than zero.' }
    if (stay <= 0) return { error: 'Average stay length must be at least 1 day.' }
    if (peak < 0) return { error: 'Peak season days cannot be negative.' }

    const year = 2026
    const daysInMonth = new Date(year, settings.month, 0).getDate()
    const occupancy: number[] = []
    const fullProb: number[] = []
    const arrivalBase = peak > 0 ? peak / 365 : 0.1
    let totalDemand = 0
    let waitSum = 0

    for (let d = 1; d <= daysInMonth; d++) {
      const seasonal = 0.5 + 0.5 * Math.sin((d / daysInMonth) * Math.PI)
      const groupFactor = 1 + (settings.groupInfluence - 0.5) * 0.6
      const arrivals = arrivalBase * seasonal * groupFactor * 2
      totalDemand += arrivals
      const occ = Math.min(arrivals * stay / Math.max(sites, 1), 1)
      occupancy.push(occ)
      const overflow = Math.max(arrivals * stay - sites, 0)
      fullProb.push(Math.min(overflow / Math.max(sites, 1), 1))
      waitSum += overflow / Math.max(arrivals, 0.01)
    }

    const avgOccupancy = occupancy.reduce((a, b) => a + b, 0) / occupancy.length
    const avgWait = waitSum / daysInMonth
    const fullDays = occupancy.filter((o) => o >= 0.9).length

    return { occupancy, fullProb, avgOccupancy, avgWait, fullDays, daysInMonth }
  }, [sites, stay, peak, settings.month, settings.groupInfluence])

  const exportPNG = useCallback(() => {
    if (!result || 'error' in result) return
    const canvas = document.createElement('canvas')
    const scale = 2
    canvas.width = 420 * scale
    canvas.height = 360 * scale
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 420, 360)
    ctx.fillStyle = '#111827'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText('Campsite Occupancy — ' + MONTHS[settings.month], 20, 40)
    ctx.font = '14px sans-serif'
    ctx.fillText('Avg occupancy: ' + Math.round(result.avgOccupancy * 100) + '%', 20, 70)
    ctx.fillText('Avg wait: ' + result.avgWait.toFixed(1) + ' days', 20, 95)
    ctx.fillText('Likely full days: ' + result.fullDays, 20, 120)
    const cell = 34
    for (let i = 0; i < result.daysInMonth; i++) {
      const x = 20 + (i % 7) * cell
      const y = 150 + Math.floor(i / 7) * cell
      ctx.fillStyle = heatColor(result.occupancy[i])
      ctx.fillRect(x, y, cell - 4, cell - 4)
      ctx.fillStyle = '#111827'
      ctx.font = '11px sans-serif'
      ctx.fillText(String(i + 1), x + 8, y + 20)
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'campsite-occupancy.png')
    }, 'image/png')
  }, [result, settings.month])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="This simulation runs entirely in your browser. No campground data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="sites">Number of sites</Label>
          <Input id="sites" type="number" min="1" value={sitesInput} onChange={(e) => setSitesInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stay">Average stay (days)</Label>
          <Input id="stay" type="number" min="1" value={stayInput} onChange={(e) => setStayInput(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="peak">Peak season days</Label>
          <Input id="peak" type="number" min="0" value={peakInput} onChange={(e) => setPeakInput(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="month">Month</Label>
        <Select value={String(settings.month)} onValueChange={(v) => set({ month: parseInt(v, 10) })}>
          <SelectTrigger id="month" className="min-h-11 w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m, i) => (
              <SelectItem key={m} value={String(i)}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Group size influence</Label>
        <Slider min={0} max={1} step={0.1} value={[settings.groupInfluence]} onValueChange={(v) => set({ groupInfluence: v[0] })} className="max-w-md" />
        <p className="text-sm text-muted-foreground">{Math.round(settings.groupInfluence * 100)}% — higher means larger parties drive more demand.</p>
      </div>
      {result && 'error' in result && (
        <p className="text-sm text-destructive" role="alert">{result.error}</p>
      )}
      {result && !('error' in result) && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Avg occupancy</p>
              <p className="text-2xl font-bold">{Math.round(result.avgOccupancy * 100)}%</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Avg wait</p>
              <p className="text-2xl font-bold">{result.avgWait.toFixed(1)} days</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Likely full</p>
              <p className="text-2xl font-bold">{result.fullDays} days</p>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 rounded-lg border bg-background p-4">
            {result.occupancy.map((occ, i) => (
              <div key={i} className="flex aspect-square items-center justify-center rounded text-xs font-medium text-foreground" style={{ backgroundColor: heatColor(occ) }} title={occ.toFixed(0) + '%'}>
                {i + 1}
              </div>
            ))}
          </div>
          <Button onClick={exportPNG} variant="outline" className="min-h-11">Export calendar as PNG</Button>
        </div>
      )}
    </div>
  )
}
