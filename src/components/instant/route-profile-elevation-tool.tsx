'use client'

// Route Profile Elevation — plots elevation points into a gradient profile chart.
// All parsing, smoothing, and rendering happen in the browser via Canvas.
// The user pastes text or uploads a CSV; output is an SVG/PNG download.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { unit: 'm', smoothing: 0 }

interface Point { d: number; e: number }

function parseInput(text: string): Point[] {
  const lines = text.trim().split(/[\r\n]+/).filter(l => l.trim())
  if (lines.length < 2) return []
  const header = lines[0].toLowerCase()
  const hasHeader = /distance|elevation|elev|dist|alt|altitude/.test(header)
  const start = hasHeader ? 1 : 0
  const pts: Point[] = []
  for (let i = start; i < lines.length; i++) {
    const parts = lines[i].split(/[,\t;]+/).map(s => parseFloat(s.trim()))
    if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      pts.push({ d: parts[0], e: parts[1] })
    }
  }
  return pts
}

function smoothPoints(pts: Point[], window: number): Point[] {
  if (window <= 0) return pts
  const out: Point[] = []
  for (let i = 0; i < pts.length; i++) {
    const start = Math.max(0, i - window)
    const end = Math.min(pts.length - 1, i + window)
    let sumD = 0, sumE = 0
    for (let j = start; j <= end; j++) { sumD += pts[j].d; sumE += pts[j].e }
    const n = end - start + 1
    out.push({ d: sumD / n, e: sumE / n })
  }
  return out
}

function computeStats(pts: Point[]) {
  let ascent = 0, descent = 0, steepest = 0, steepestIdx = 0
  for (let i = 1; i < pts.length; i++) {
    const dE = pts[i].e - pts[i - 1].e
    const dD = Math.max(pts[i].d - pts[i - 1].d, 0.001)
    const grade = dE / dD
    if (dE > 0) ascent += dE
    else descent += -dE
    if (Math.abs(grade) > Math.abs(steepest)) { steepest = grade; steepestIdx = i }
  }
  return { ascent, descent, steepest, steepestIdx }
}

function renderChart(pts: Point[], unit: string): { svg: string; png: Blob } {
  const W = 800, H = 400, pad = 50
  const minD = pts[0].d, maxD = pts[pts.length - 1].d
  const minE = Math.min(...pts.map(p => p.e)), maxE = Math.max(...pts.map(p => p.e))
  const rangeD = Math.max(maxD - minD, 1), rangeE = Math.max(maxE - minE, 1)
  const x = (d: number) => pad + ((d - minD) / rangeD) * (W - 2 * pad)
  const y = (e: number) => H - pad - ((e - minE) / rangeE) * (H - 2 * pad)

  let path = ''
  for (let i = 0; i < pts.length; i++) {
    path += `${i === 0 ? 'M' : 'L'}${x(pts[i].d).toFixed(1)},${y(pts[i].e).toFixed(1)} `
  }

  const segs: string[] = []
  for (let i = 1; i < pts.length; i++) {
    const dE = pts[i].e - pts[i - 1].e
    const dD = Math.max(pts[i].d - pts[i - 1].d, 0.001)
    const grade = dE / dD
    const hue = grade >= 0 ? 120 - Math.min(Math.abs(grade) * 40, 120) : 0
    const color = grade >= 0 ? `hsl(${hue}, 70%, 45%)` : `hsl(${Math.min(20 + Math.abs(grade) * 30, 60)}, 80%, 45%)`
    segs.push(`<line x1="${x(pts[i-1].d).toFixed(1)}" y1="${y(pts[i-1].e).toFixed(1)}" x2="${x(pts[i].d).toFixed(1)}" y2="${y(pts[i].e).toFixed(1)}" stroke="${color}" stroke-width="3" />`)
  }

  const unitLabel = unit === 'm' ? 'm' : 'ft'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="#ffffff" />
    ${segs.join('')}
    <path d="${path}" fill="none" stroke="#000" stroke-width="1.5" stroke-dasharray="4 4" />
    <text x="${pad}" y="${H - 15}" font-family="sans-serif" font-size="12">${minD.toFixed(0)} ${unitLabel}</text>
    <text x="${W - pad}" y="${H - 15}" font-family="sans-serif" font-size="12" text-anchor="end">${maxD.toFixed(0)} ${unitLabel}</text>
    <text x="${pad}" y="${pad - 10}" font-family="sans-serif" font-size="12">${maxE.toFixed(0)} ${unitLabel}</text>
    <text x="${pad}" y="${H - pad + 25}" font-family="sans-serif" font-size="12">${minE.toFixed(0)} ${unitLabel}</text>
    <text x="${W / 2}" y="${H - 5}" font-family="sans-serif" font-size="14" text-anchor="middle">Distance (${unitLabel})</text>
    <text x="20" y="${H / 2}" font-family="sans-serif" font-size="14" transform="rotate(-90 20 ${H / 2})" text-anchor="middle">Elevation (${unitLabel})</text>
  </svg>`

  const pngBlob = new Blob([svg], { type: 'image/svg+xml' })
  return { svg, png: pngBlob }
}

export function RouteProfileElevationTool() {
  const [text, setText] = useState('')
  const [points, setPoints] = useState<Point[]>([])
  const [error, setError] = useState('')
  const [settings, set] = useToolSettings('route-profile-elevation', DEFAULTS)
  const svgRef = useRef<string>('')

  const pts = useMemo(() => smoothPoints(points, settings.smoothing), [points, settings.smoothing])
  const stats = useMemo(() => pts.length >= 3 ? computeStats(pts) : null, [pts])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseInput(String(reader.result))
      if (parsed.length < 3) {
        setError('Need at least 3 valid points (distance, elevation).')
        toast.error('Need at least 3 valid points.')
        return
      }
      setPoints(parsed)
      setError('')
      setText(String(reader.result))
      toast.success(`Loaded ${parsed.length} points.`)
    }
    reader.readAsText(file)
  }, [])

  const run = useCallback(() => {
    const parsed = parseInput(text)
    if (parsed.length < 3) {
      setError('Need at least 3 valid points (distance, elevation).')
      toast.error('Need at least 3 valid points.')
      return
    }
    setPoints(parsed)
    setError('')
    toast.success(`Plotted ${parsed.length} points.`)
  }, [text])

  const renderOutput = useCallback(() => {
    if (pts.length < 3 || !stats) return
    const { svg, png } = renderChart(pts, settings.unit)
    svgRef.current = svg
    const url = URL.createObjectURL(png)
    const a = document.createElement('a')
    a.href = url
    a.download = `route-profile-${Date.now()}.svg`
    a.click()
    URL.revokeObjectURL(url)
  }, [pts, stats, settings.unit])

  const downloadPng = useCallback(() => {
    if (pts.length < 3 || !stats) return
    const { svg } = renderChart(pts, settings.unit)
    const img = new Image()
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = 400
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, 800, 400)
      ctx.drawImage(img, 0, 0)
      canvas.toBlob(b => {
        if (b) downloadBlob(b, `route-profile-${Date.now()}.png`)
      }, 'image/png')
      URL.revokeObjectURL(url)
    }
    img.src = url
  }, [pts, stats, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing and rendering happen in this tab. Nothing is uploaded." />
      <div className="space-y-2">
        <Label htmlFor="route-input">Elevation points (distance, elevation per line)</Label>
        <Textarea
          id="route-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="0, 120\n100, 150\n200, 180\n300, 170"
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <DropZone onFiles={handleFiles} title="Upload CSV" hint="distance, elevation columns" accept=".csv,text/csv" multiple={false} />
      <div className="flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label>Unit</Label>
          <Select value={settings.unit} onValueChange={(v: string) => set({ unit: v })}>
            <SelectTrigger className="w-28 min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="m">Meters</SelectItem>
              <SelectItem value="ft">Feet</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 min-w-40 space-y-2">
          <Label>Smoothing: {settings.smoothing}</Label>
          <Slider
            value={[settings.smoothing]}
            onValueChange={([v]) => set({ smoothing: v })}
            min={0}
            max={10}
            step={1}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Plot Chart</Button>
        <Button onClick={renderOutput} variant="outline" className="min-h-11" disabled={pts.length < 3}>Download SVG</Button>
        <Button onClick={downloadPng} variant="outline" className="min-h-11" disabled={pts.length < 3}>Download PNG</Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {pts.length >= 3 && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
          <div className="rounded-md border p-3">
            <p className="text-muted-foreground">Total Ascent</p>
            <p className="font-semibold text-lg">{stats.ascent.toFixed(0)} {settings.unit}</p>
          </div>
          <div className="rounded-md border p-3">
            <p className="text-muted-foreground">Total Descent</p>
            <p className="font-semibold text-lg">{stats.descent.toFixed(0)} {settings.unit}</p>
          </div>
          <div className="rounded-md border p-3">
            <p className="text-muted-foreground">Steepest Segment</p>
            <p className="font-semibold text-lg">{(stats.steepest * 100).toFixed(1)}%</p>
          </div>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(text)}>Copy Input</Button>
      </div>
    </div>
  )
}