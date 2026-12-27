'use client'

// Vital Trend Chart — builds a quick trend chart of vital signs (HR, BP, temp,
// SpO2) from tabular input. Runs entirely on-device via Canvas.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card } from '@/components/ui/card'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

type VitalRow = {
  time: string
  systolic?: number
  diastolic?: number
  hr?: number
  temp?: number
  spo2?: number
  notes: string
}

const DEFAULTS = {
  showHR: true,
  showBP: true,
  showTemp: true,
  showSpO2: true,
  yMin: '',
  yMax: '',
}

function parseBP(s: string): { systolic?: number; diastolic?: number } | null {
  const parts = s.split('/').map((p) => p.trim())
  if (parts.length !== 2) return null
  const sys = Number(parts[0])
  const dia = Number(parts[1])
  if (Number.isNaN(sys) || Number.isNaN(dia)) return null
  return { systolic: sys, diastolic: dia }
}

function parseCSV(text: string): VitalRow[] {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const rows: VitalRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim())
    if (cols.length < 1 || !cols[0]) continue
    const row: VitalRow = { time: cols[0], notes: cols[6] || '' }
    if (cols[1] && cols[2]) {
      const bp = parseBP(`${cols[1]}/${cols[2]}`)
      if (bp) {
        row.systolic = bp.systolic
        row.diastolic = bp.diastolic
      }
    } else if (cols[1]) {
      const bp = parseBP(cols[1])
      if (bp) {
        row.systolic = bp.systolic
        row.diastolic = bp.diastolic
      }
    }
    const hr = Number(cols[3])
    if (!Number.isNaN(hr) && hr > 0) row.hr = hr
    const temp = Number(cols[4])
    if (!Number.isNaN(temp) && temp > 0) row.temp = temp
    const spo2 = Number(cols[5])
    if (!Number.isNaN(spo2) && spo2 > 0) row.spo2 = spo2
    rows.push(row)
  }
  return rows
}

function drawChart(canvas: HTMLCanvasElement, rows: VitalRow[], settings: typeof DEFAULTS) {
  const ctx = canvas.getContext('2d')
  if (!ctx || rows.length === 0) return
  const dpr = window.devicePixelRatio || 1
  const W = 800
  const H = 400
  canvas.width = W * dpr
  canvas.height = H * dpr
  canvas.style.width = `${W}px`
  canvas.style.height = `${H}px`
  ctx.scale(dpr, dpr)
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, W, H)
  const pad = { l: 60, r: 20, t: 20, b: 40 }
  const plotW = W - pad.l - pad.r
  const plotH = H - pad.t - pad.b
  const series: { key: string; color: string; values: (number | undefined)[] }[] = []
  if (settings.showBP) {
    series.push({ key: 'Systolic', color: '#dc2626', values: rows.map((r) => r.systolic) })
    series.push({ key: 'Diastolic', color: '#f97316', values: rows.map((r) => r.diastolic) })
  }
  if (settings.showHR) series.push({ key: 'Heart Rate', color: '#2563eb', values: rows.map((r) => r.hr) })
  if (settings.showTemp) series.push({ key: 'Temp', color: '#059669', values: rows.map((r) => r.temp) })
  if (settings.showSpO2) series.push({ key: 'SpO2', color: '#7c3aed', values: rows.map((r) => r.spo2) })
  const allVals = series.flatMap((s) => s.values.filter((v): v is number => v !== undefined))
  if (allVals.length === 0) return
  let min = Math.min(...allVals)
  let max = Math.max(...allVals)
  const yMin = settings.yMin ? Number(settings.yMin) : NaN
  const yMax = settings.yMax ? Number(settings.yMax) : NaN
  if (!Number.isNaN(yMin)) min = yMin
  if (!Number.isNaN(yMax)) max = yMax
  if (min === max) { min -= 1; max += 1 }
  const range = max - min
  const xStep = rows.length > 1 ? plotW / (rows.length - 1) : 0
  const y = (v: number) => pad.t + plotH - ((v - min) / range) * plotH
  ctx.strokeStyle = '#e5e7eb'
  ctx.lineWidth = 1
  const ticks = 5
  for (let i = 0; i <= ticks; i++) {
    const val = min + (range * i) / ticks
    const yy = y(val)
    ctx.beginPath()
    ctx.moveTo(pad.l, yy)
    ctx.lineTo(W - pad.r, yy)
    ctx.stroke()
    ctx.fillStyle = '#6b7280'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'right'
    ctx.fillText(val.toFixed(1), pad.l - 8, yy + 4)
  }
  ctx.fillStyle = '#6b7280'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'center'
  rows.forEach((r, i) => {
    const xx = pad.l + (i === 0 ? 0 : i * xStep)
    const label = r.time.split(' ')[0]
    ctx.fillText(label, xx, H - 12)
  })
  series.forEach((s) => {
    ctx.strokeStyle = s.color
    ctx.lineWidth = 2.5
    ctx.lineJoin = 'round'
    ctx.beginPath()
    let started = false
    s.values.forEach((v, i) => {
      if (v === undefined) { started = false; return }
      const xx = pad.l + (i === 0 ? 0 : i * xStep)
      const yy = y(v)
      if (!started) { ctx.moveTo(xx, yy); started = true }
      else ctx.lineTo(xx, yy)
    })
    ctx.stroke()
    s.values.forEach((v, i) => {
      if (v === undefined) return
      const xx = pad.l + (i === 0 ? 0 : i * xStep)
      ctx.beginPath()
      ctx.arc(xx, y(v), 4, 0, Math.PI * 2)
      ctx.fillStyle = s.color
      ctx.fill()
    })
  })
  ctx.fillStyle = '#111827'
  ctx.font = 'bold 14px sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('Vital Signs Trend', pad.l, 16)
  series.forEach((s, i) => {
    ctx.fillStyle = s.color
    ctx.fillRect(pad.l + 120 + i * 120, 6, 12, 12)
    ctx.fillStyle = '#111827'
    ctx.font = '12px sans-serif'
    ctx.fillText(s.key, pad.l + 136 + i * 120, 16)
  })
}

export function NurseVitalTrendChartTool() {
  const [rows, setRows] = useState<VitalRow[]>([])
  const [csvText, setCsvText] = useState('')
  const [timeVal, setTimeVal] = useState('')
  const [bpVal, setBpVal] = useState('')
  const [hrVal, setHrVal] = useState('')
  const [tempVal, setTempVal] = useState('')
  const [spo2Val, setSpo2Val] = useState('')
  const [notesVal, setNotesVal] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('nurse-vital-trend-chart', DEFAULTS)

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => a.time.localeCompare(b.time))
  }, [rows])

  const addRow = useCallback(() => {
    if (!timeVal) {
      toast.error('Enter a time or date first.')
      return
    }
    const row: VitalRow = { time: timeVal, notes: notesVal }
    if (bpVal) {
      const bp = parseBP(bpVal)
      if (bp) {
        row.systolic = bp.systolic
        row.diastolic = bp.diastolic
      } else {
        toast.error('BP should look like 120/80.')
        return
      }
    }
    if (hrVal) {
      const n = Number(hrVal)
      if (Number.isNaN(n) || n <= 0) { toast.error('HR must be a positive number.'); return }
      row.hr = n
    }
    if (tempVal) {
      const n = Number(tempVal)
      if (Number.isNaN(n) || n <= 0) { toast.error('Temp must be a positive number.'); return }
      row.temp = n
    }
    if (spo2Val) {
      const n = Number(spo2Val)
      if (Number.isNaN(n) || n < 0 || n > 100) { toast.error('SpO2 must be 0-100.'); return }
      row.spo2 = n
    }
    const newRows = [...rows, row]
    setRows(newRows)
    setTimeVal(''); setBpVal(''); setHrVal(''); setTempVal(''); setSpo2Val(''); setNotesVal('')
    toast.success('Row added.')
  }, [rows, timeVal, bpVal, hrVal, tempVal, spo2Val, notesVal])

  const parseCSVAndAdd = useCallback(() => {
    const parsed = parseCSV(csvText)
    if (parsed.length === 0) {
      toast.error('No valid rows found in CSV.')
      return
    }
    setRows((prev) => [...prev, ...parsed])
    setCsvText('')
    toast.success(`${parsed.length} row(s) added.`)
  }, [csvText])

  const clearAll = useCallback(() => {
    setRows([])
    setCsvText('')
    setTimeVal(''); setBpVal(''); setHrVal(''); setTempVal(''); setSpo2Val(''); setNotesVal('')
    toast.success('All data cleared.')
  }, [])

  const downloadPNG = useCallback(() => {
    if (!canvasRef.current || sortedRows.length === 0) {
      toast.error('Add some data first.')
      return
    }
    drawChart(canvasRef.current, sortedRows, settings)
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'vital-trend-chart.png')
    }, 'image/png')
  }, [sortedRows, settings])

  const updateChart = useCallback(() => {
    if (canvasRef.current) drawChart(canvasRef.current, sortedRows, settings)
  }, [sortedRows, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This chart is drawn by the Canvas API in this tab — no data leaves your device." />
      <Card className="p-4">
        <div className="space-y-2">
          <Label htmlFor="csv-input">Paste CSV</Label>
          <textarea
            id="csv-input"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="time,systolic,diastolic,hr,temp,spo2,notes"
            className="min-h-24 w-full rounded-md border bg-background p-3 text-sm"
          />
          <div className="flex gap-2">
            <Button onClick={parseCSVAndAdd} className="min-h-11">Import CSV</Button>
            <Button variant="outline" onClick={clearAll} className="min-h-11">Clear All</Button>
          </div>
        </div>
      </Card>
      <Card className="p-4">
        <div className="space-y-3">
          <Label>Add Row Manually</Label>
          <Input value={timeVal} onChange={(e) => setTimeVal(e.target.value)} placeholder="Time / Date (e.g. 2025-01-15 08:00)" className="min-h-11" />
          <div className="grid grid-cols-2 gap-2">
            <Input value={bpVal} onChange={(e) => setBpVal(e.target.value)} placeholder="BP (e.g. 120/80)" className="min-h-11" />
            <Input value={hrVal} onChange={(e) => setHrVal(e.target.value)} placeholder="HR" className="min-h-11" />
            <Input value={tempVal} onChange={(e) => setTempVal(e.target.value)} placeholder="Temp" className="min-h-11" />
            <Input value={spo2Val} onChange={(e) => setSpo2Val(e.target.value)} placeholder="SpO2" className="min-h-11" />
          </div>
          <Input value={notesVal} onChange={(e) => setNotesVal(e.target.value)} placeholder="Notes (optional)" className="min-h-11" />
          <Button onClick={addRow} className="min-h-11">Add Row</Button>
        </div>
      </Card>
      {sortedRows.length > 0 && (
        <Card className="p-4">
          <div className="mb-2 flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.showHR} onCheckedChange={(v) => set({ showHR: v })} />
              HR
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.showBP} onCheckedChange={(v) => set({ showBP: v })} />
              BP
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.showTemp} onCheckedChange={(v) => set({ showTemp: v })} />
              Temp
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.showSpO2} onCheckedChange={(v) => set({ showSpO2: v })} />
              SpO2
            </label>
          </div>
          <div className="mb-2 grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="ymin">Y-axis min</Label>
              <Input id="ymin" value={settings.yMin} onChange={(e) => set({ yMin: e.target.value })} placeholder="auto" className="min-h-11" />
            </div>
            <div>
              <Label htmlFor="ymax">Y-axis max</Label>
              <Input id="ymax" value={settings.yMax} onChange={(e) => set({ yMax: e.target.value })} placeholder="auto" className="min-h-11" />
            </div>
          </div>
          <canvas ref={canvasRef} className="w-full rounded-md border" />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={updateChart} className="min-h-11">Render Chart</Button>
            <Button variant="outline" onClick={downloadPNG} className="min-h-11">Download PNG</Button>
          </div>
        </Card>
      )}
    </div>
  )
}
