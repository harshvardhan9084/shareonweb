'use client'

// Vitals Timeline Plot — renders a patient's vitals over 12 hours on a canvas.
// All parsing, interpolation, and drawing happen on-device; nothing leaves this tab.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = {
  showHR: true,
  showBP: true,
  showSpO2: true,
  showTemp: true,
  csvText: ''
}

interface Vitals {
  time: number
  hr?: number
  bp?: number
  spo2?: number
  temp?: number
}

type VitalsKey = 'hr' | 'bp' | 'spo2' | 'temp'

const VITAL_KEYS: VitalsKey[] = ['hr', 'bp', 'spo2', 'temp']
const VITAL_LABELS: Record<VitalsKey, string> = {
  hr: 'Heart Rate (bpm)',
  bp: 'Blood Pressure (MAP mmHg)',
  spo2: 'SpO2 (%)',
  temp: 'Temperature (°C)'
}
const REFERENCE_BANDS: Record<VitalsKey, [number, number]> = {
  hr: [60, 100],
  bp: [70, 105],
  spo2: [92, 100],
  temp: [36.1, 37.8]
}
const COLORS: Record<VitalsKey, string> = {
  hr: '#ef4444',
  bp: '#3b82f6',
  spo2: '#10b981',
  temp: '#f59e0b'
}

function parseCSV(text: string): Vitals[] {
  const rows = text.trim().split(/\r?\n/).filter((r) => r.trim())
  if (rows.length < 2) return []
  const header = rows[0].toLowerCase().split(',').map((s) => s.trim())
  const timeIdx = header.findIndex((h) => h.includes('time'))
  const hrIdx = header.findIndex((h) => h.includes('hr') || h.includes('heart'))
  const bpIdx = header.findIndex((h) => h.includes('bp') || h.includes('blood'))
  const spo2Idx = header.findIndex((h) => h.includes('spo2') || h.includes('oxygen'))
  const tempIdx = header.findIndex((h) => h.includes('temp') || h.includes('temperature'))
  if (timeIdx === -1) return []
  const out: Vitals[] = []
  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i].split(',').map((s) => s.trim())
    const t = parseFloat(cols[timeIdx])
    if (isNaN(t)) continue
    const v: Vitals = { time: t }
    if (hrIdx >= 0 && cols[hrIdx]) { const n = parseFloat(cols[hrIdx]); if (!isNaN(n)) v.hr = n }
    if (bpIdx >= 0 && cols[bpIdx]) { const n = parseFloat(cols[bpIdx]); if (!isNaN(n)) v.bp = n }
    if (spo2Idx >= 0 && cols[spo2Idx]) { const n = parseFloat(cols[spo2Idx]); if (!isNaN(n)) v.spo2 = n }
    if (tempIdx >= 0 && cols[tempIdx]) { const n = parseFloat(cols[tempIdx]); if (!isNaN(n)) v.temp = n }
    out.push(v)
  }
  return out.sort((a, b) => a.time - b.time)
}

function interpolateSeries(data: Vitals[], key: VitalsKey): Array<{ time: number; value: number }> {
  const pts = data.filter((d) => d[key] !== undefined).map((d) => ({ time: d.time, value: d[key] as number }))
  if (pts.length === 0) return []
  const result: Array<{ time: number; value: number }> = []
  for (let i = 0; i < data.length; i++) {
    const d = data[i]
    if (d[key] !== undefined) {
      result.push({ time: d.time, value: d[key] as number })
    } else {
      let before = [...pts].reverse().find((p) => p.time <= d.time)
      let after = pts.find((p) => p.time >= d.time)
      if (!before && after) { result.push({ time: d.time, value: after.value }); continue }
      if (before && !after) { result.push({ time: d.time, value: before.value }); continue }
      if (before && after) {
        const frac = (d.time - before.time) / (after.time - before.time)
        result.push({ time: d.time, value: before.value + (after.value - before.value) * frac })
      }
    }
  }
  return result
}

function drawChart(canvas: HTMLCanvasElement, series: Partial<Record<VitalsKey, Array<{ time: number; value: number }>>>, data: Vitals[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const W = 720
  const H = 400
  canvas.width = W * dpr
  canvas.height = H * dpr
  canvas.style.width = '100%'
  canvas.style.height = 'auto'
  ctx.scale(dpr, dpr)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  if (data.length === 0) return
  const times = data.map((d) => d.time)
  const tMin = Math.min(...times)
  const tMax = Math.max(...times)
  const span = tMax - tMin || 1
  const padL = 50
  const padR = 16
  const padT = 24
  const padB = 36
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const x = (t: number) => padL + ((t - tMin) / span) * plotW
  const activeKeys = VITAL_KEYS.filter((k) => series[k] && series[k]!.length > 0)
  if (activeKeys.length === 0) return
  let vMin = Infinity
  let vMax = -Infinity
  activeKeys.forEach((k) => {
    const vals = series[k]!.map((p) => p.value)
    vMin = Math.min(vMin, ...vals)
    vMax = Math.max(vMax, ...vals)
  })
  const range = vMax - vMin || 1
  const yPad = range * 0.1
  const yMin = vMin - yPad
  const yMax = vMax + yPad
  const y = (v: number) => padT + plotH - ((v - yMin) / (yMax - yMin)) * plotH
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1
  for (let i = 0; i <= 5; i++) {
    const v = yMin + ((yMax - yMin) * i) / 5
    const yy = y(v)
    ctx.beginPath()
    ctx.moveTo(padL, yy)
    ctx.lineTo(W - padR, yy)
    ctx.stroke()
    ctx.fillStyle = '#6b7280'
    ctx.font = '11px sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(v.toFixed(1), padL - 6, yy + 4)
  }
  ctx.textAlign = 'center'
  for (let i = 0; i <= 4; i++) {
    const t = tMin + (span * i) / 4
    const xx = x(t)
    ctx.fillText(t.toFixed(1) + 'h', xx, H - 8)
  }
  activeKeys.forEach((k) => {
    const [lo, hi] = REFERENCE_BANDS[k]
    const yLo = y(lo)
    const yHi = y(hi)
    ctx.fillStyle = COLORS[k] + '18'
    ctx.fillRect(padL, yHi, plotW, yLo - yHi)
    ctx.strokeStyle = COLORS[k] + '66'
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(padL, yHi)
    ctx.lineTo(W - padR, yHi)
    ctx.moveTo(padL, yLo)
    ctx.lineTo(W - padR, yLo)
    ctx.stroke()
    ctx.setLineDash([])
  })
  activeKeys.forEach((k) => {
    const pts = series[k]!
    ctx.strokeStyle = COLORS[k]
    ctx.lineWidth = 2
    ctx.beginPath()
    pts.forEach((p, i) => {
      const xx = x(p.time)
      const yy = y(p.value)
      if (i === 0) ctx.moveTo(xx, yy)
      else ctx.lineTo(xx, yy)
    })
    ctx.stroke()
    ctx.fillStyle = COLORS[k]
    pts.forEach((p) => {
      ctx.beginPath()
      ctx.arc(x(p.time), y(p.value), 3, 0, Math.PI * 2)
      ctx.fill()
    })
  })
  let lx = padL + 8
  const ly = 14
  activeKeys.forEach((k) => {
    ctx.fillStyle = COLORS[k]
    ctx.fillRect(lx, ly - 6, 12, 12)
    ctx.fillStyle = '#111827'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(VITAL_LABELS[k].split('(')[0].trim(), lx + 16, ly + 2)
    lx += ctx.measureText(VITAL_LABELS[k].split('(')[0].trim()).width + 40
  })
}

export function NurseVitalsTimelinePlotTool() {
  const [settings, set] = useToolSettings('nurse-vitals-timeline-plot', DEFAULTS)
  const [csvText, setCsvText] = useState(settings.csvText)
  const [hasData, setHasData] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const parsed = useMemo(() => parseCSV(csvText), [csvText])

  const series = useMemo(() => {
    if (parsed.length === 0) return {}
    const out: Partial<Record<VitalsKey, Array<{ time: number; value: number }>>> = {}
    if (settings.showHR) out.hr = interpolateSeries(parsed, 'hr')
    if (settings.showBP) out.bp = interpolateSeries(parsed, 'bp')
    if (settings.showSpO2) out.spo2 = interpolateSeries(parsed, 'spo2')
    if (settings.showTemp) out.temp = interpolateSeries(parsed, 'temp')
    return out
  }, [parsed, settings.showHR, settings.showBP, settings.showSpO2, settings.showTemp])

  const renderChart = useCallback(() => {
    if (!canvasRef.current) return
    if (parsed.length === 0) {
      toast.error('Add vitals first — paste CSV or type at least two rows.')
      return
    }
    drawChart(canvasRef.current, series, parsed)
  }, [parsed, series])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current || parsed.length === 0) {
      toast.error('Nothing to download yet.')
      return
    }
    renderChart()
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'vitals-timeline.png')
    }, 'image/png')
  }, [parsed, renderChart])

  const handleCopyCSV = useCallback(() => {
    const activeKeys = VITAL_KEYS.filter((k) => series[k])
    if (activeKeys.length === 0) {
      toast.error('No vitals selected to copy.')
      return
    }
    const lines = ['time,' + activeKeys.map((k) => VITAL_LABELS[k].split(' ')[0]).join(',')]
    parsed.forEach((d) => {
      const vals = activeKeys.map((k) => {
        const s = series[k]!
        const p = s.find((p) => p.time === d.time)
        return p ? p.value.toFixed(1) : ''
      })
      lines.push(d.time + ',' + vals.join(','))
    })
    copyWithFeedback(lines.join('\n'))
  }, [parsed, series])

  const handlePaste = useCallback((text: string) => {
    setCsvText(text)
    set({ csvText: text })
    const p = parseCSV(text)
    if (p.length > 0) {
      setHasData(true)
      toast.success('Parsed ' + p.length + ' readings.')
    } else {
      setHasData(false)
      toast.error('Could not parse CSV. Check the header row.')
    }
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All vitals are parsed and charted in this browser tab. Nothing is uploaded." />
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="vitals-csv">Vitals CSV</Label>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => handlePaste('time,HR,BP,SpO2,Temp\n0,72,85,98,36.8\n2,78,90,97,37.1\n4,85,95,96,37.0\n6,80,88,98,36.9\n8,76,86,99,36.7\n10,74,84,98,36.6\n12,70,82,99,36.5\n')}>
            Load sample
          </Button>
        </div>
        <Textarea
          id="vitals-csv"
          className="min-h-32 font-mono text-sm"
          placeholder="time,HR,BP,SpO2,Temp\n0,72,85,98,36.8\n2,78,90,97,37.1"
          value={csvText}
          onChange={(e) => {
            setCsvText(e.target.value)
            set({ csvText: e.target.value })
            const p = parseCSV(e.target.value)
            setHasData(p.length > 0)
          }}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {VITAL_KEYS.map((k) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-primary"
              checked={settings[`show${k.toUpperCase()}` as keyof typeof settings] as boolean}
              onChange={(e) => set({ [`show${k.toUpperCase()}`]: e.target.checked })}
            />
            {VITAL_LABELS[k]}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={renderChart} className="min-h-11">Plot</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11">Download PNG</Button>
        <Button variant="outline" onClick={handleCopyCSV} className="min-h-11">Copy CSV</Button>
      </div>
      {hasData && (
        <div className="rounded-lg border bg-white p-2">
          <canvas ref={canvasRef} className="w-full" />
        </div>
      )}
    </div>
  )
}
