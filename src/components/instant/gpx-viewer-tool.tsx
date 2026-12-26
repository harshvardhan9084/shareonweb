'use client'

// GPX Viewer — parses a GPX file locally and draws the track on a canvas
// with distance and elevation stats. Everything stays in this tab.

import { useCallback, useRef, useState } from 'react'
import { Check, Download, MapPinned } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback, formatBytes, safeFilename, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type TrackPoint = { lat: number; lon: number; ele: number }

export function GpxViewerTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [points, setPoints] = useState<TrackPoint[]>([])
  const [stats, setStats] = useState<{ distance: number; gain: number; loss: number; min: number; max: number } | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [settings, setSettings] = useToolSettings('gpx-viewer', { unit: 'km' })

  const haversine = useCallback((a: TrackPoint, b: TrackPoint) => {
    const R = 6371
    const dLat = ((b.lat - a.lat) * Math.PI) / 180
    const dLon = ((b.lon - a.lon) * Math.PI) / 180
    const la1 = (a.lat * Math.PI) / 180
    const la2 = (b.lat * Math.PI) / 180
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2
    return 2 * R * Math.asin(Math.sqrt(h))
  }, [])

  const drawTrack = useCallback((pts: TrackPoint[]) => {
    const canvas = canvasRef.current
    if (!canvas || pts.length < 2) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = 'hsl(var(--background))'
    ctx.fillRect(0, 0, w, h)
    const lats = pts.map((p) => p.lat)
    const lons = pts.map((p) => p.lon)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLon = Math.min(...lons)
    const maxLon = Math.max(...lons)
    const pad = 20
    const scaleX = (w - pad * 2) / Math.max(maxLon - minLon, 1e-6)
    const scaleY = (h - pad * 2) / Math.max(maxLat - minLat, 1e-6)
    const scale = Math.min(scaleX, scaleY)
    const offX = (w - (maxLon - minLon) * scale) / 2
    const offY = (h - (maxLat - minLat) * scale) / 2
    const project = (p: TrackPoint) => ({
      x: offX + (p.lon - minLon) * scale,
      y: h - offY - (p.lat - minLat) * scale,
    })
    ctx.beginPath()
    const first = project(pts[0])
    ctx.moveTo(first.x, first.y)
    for (let i = 1; i < pts.length; i++) {
      const pt = project(pts[i])
      ctx.lineTo(pt.x, pt.y)
    }
    ctx.strokeStyle = 'hsl(var(--primary))'
    ctx.lineWidth = 2.5
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.stroke()
    const last = project(pts[pts.length - 1])
    ctx.fillStyle = 'hsl(var(--primary))'
    ctx.beginPath()
    ctx.arc(first.x, first.y, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'hsl(var(--destructive))'
    ctx.beginPath()
    ctx.arc(last.x, last.y, 5, 0, Math.PI * 2)
    ctx.fill()
  }, [])

  const parseGpx = useCallback((text: string) => {
    let doc: Document
    try {
      doc = new DOMParser().parseFromString(text, 'application/xml')
    } catch {
      throw new Error('Not a valid GPX file')
    }
    const parseError = doc.querySelector('parsererror')
    if (parseError) throw new Error('Not a valid GPX file')
    const trkpts = Array.from(doc.querySelectorAll('trkpt'))
    if (trkpts.length === 0) throw new Error('No track points found')
    const pts: TrackPoint[] = []
    for (const el of trkpts) {
      const lat = parseFloat(el.getAttribute('lat') || '')
      const lon = parseFloat(el.getAttribute('lon') || '')
      const eleEl = el.querySelector('ele')
      const ele = eleEl ? parseFloat(eleEl.textContent || '0') : 0
      if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        throw new Error('Invalid coordinate in GPX')
      }
      pts.push({ lat, lon, ele: Number.isNaN(ele) ? 0 : ele })
    }
    let distance = 0
    let gain = 0
    let loss = 0
    for (let i = 1; i < pts.length; i++) {
      distance += haversine(pts[i - 1], pts[i])
      const dElev = pts[i].ele - pts[i - 1].ele
      if (dElev > 0) gain += dElev
      else loss -= dElev
    }
    const elevations = pts.map((p) => p.ele)
    const min = Math.min(...elevations)
    const max = Math.max(...elevations)
    setStats({ distance, gain, loss, min, max })
    setPoints(pts)
    requestAnimationFrame(() => drawTrack(pts))
  }, [haversine, drawTrack])

  const handleFile = useCallback((file: File) => {
    if (!file.name.toLowerCase().endsWith('.gpx')) {
      toast.error('Please choose a .gpx file')
      return
    }
    setFileName(file.name)
    setFileSize(file.size)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        parseGpx(String(reader.result))
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Could not parse GPX file')
      }
    }
    reader.onerror = () => toast.error('Could not read the file')
    reader.readAsText(file)
  }, [parseGpx])

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }, [handleFile])

  const statsText = useCallback(() => {
    if (!stats) return ''
    const unit = settings.unit === 'mi' ? 'mi' : 'km'
    const distanceKm = settings.unit === 'mi' ? stats.distance * 0.621371 : stats.distance
    const distLabel = settings.unit === 'mi' ? 'miles' : 'km'
    const elevLabel = settings.unit === 'mi' ? 'ft' : 'm'
    const gainVal = settings.unit === 'mi' ? stats.gain * 3.28084 : stats.gain
    const lossVal = settings.unit === 'mi' ? stats.loss * 3.28084 : stats.loss
    const minVal = settings.unit === 'mi' ? stats.min * 3.28084 : stats.min
    const maxVal = settings.unit === 'mi' ? stats.max * 3.28084 : stats.max
    return `Distance: ${distanceKm.toFixed(2)} ${distLabel}\nElevation gain: ${gainVal.toFixed(1)} ${elevLabel}\nElevation loss: ${lossVal.toFixed(1)} ${elevLabel}\nMin elevation: ${minVal.toFixed(1)} ${elevLabel}\nMax elevation: ${maxVal.toFixed(1)} ${elevLabel}`
  }, [stats, settings.unit])

  const downloadStats = useCallback(() => {
    const text = statsText()
    if (!text) return
    const name = safeFilename(fileName.replace(/\.gpx$/i, '') || 'track') + '-stats.txt'
    downloadBlob(new Blob([text], { type: 'text/plain' }), name)
  }, [statsText, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This tool parses your GPX file locally and draws the track on a canvas. Nothing leaves this tab." />
      <div
        className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border p-6 text-center min-h-48"
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            const input = document.getElementById('gpx-file-input') as HTMLInputElement | null
            input?.click()
          }
        }}
      >
        <MapPinned className="h-10 w-10 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Drop a GPX file here or</p>
        <Label htmlFor="gpx-file-input" className="sr-only">Choose GPX file</Label>
        <input
          id="gpx-file-input"
          type="file"
          accept=".gpx,application/gpx+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
          }}
        />
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => document.getElementById('gpx-file-input')?.click()}
        >
          Browse
        </Button>
      </div>
      {fileName && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="break-all">{fileName}</Badge>
          <span className="text-xs text-muted-foreground">{formatBytes(fileSize)}</span>
        </div>
      )}
      {points.length > 1 && (
        <Card>
          <CardContent className="p-3">
            <canvas ref={canvasRef} className="h-64 w-full rounded-md" aria-label="GPX track drawing" />
          </CardContent>
        </Card>
      )}
      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Distance</p>
            <p className="text-lg font-semibold">{settings.unit === 'mi' ? (stats.distance * 0.621371).toFixed(2) : stats.distance.toFixed(2)} {settings.unit === 'mi' ? 'mi' : 'km'}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Gain</p>
            <p className="text-lg font-semibold">{settings.unit === 'mi' ? (stats.gain * 3.28084).toFixed(0) : stats.gain.toFixed(0)} {settings.unit === 'mi' ? 'ft' : 'm'}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Loss</p>
            <p className="text-lg font-semibold">{settings.unit === 'mi' ? (stats.loss * 3.28084).toFixed(0) : stats.loss.toFixed(0)} {settings.unit === 'mi' ? 'ft' : 'm'}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Min</p>
            <p className="text-lg font-semibold">{settings.unit === 'mi' ? (stats.min * 3.28084).toFixed(0) : stats.min.toFixed(0)} {settings.unit === 'mi' ? 'ft' : 'm'}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Max</p>
            <p className="text-lg font-semibold">{settings.unit === 'mi' ? (stats.max * 3.28084).toFixed(0) : stats.max.toFixed(0)} {settings.unit === 'mi' ? 'ft' : 'm'}</p>
          </div>
        </div>
      )}
      {stats && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(statsText())}>
            <Check className="mr-2 h-4 w-4" /> Copy stats
          </Button>
          <Button variant="outline" className="min-h-11" onClick={downloadStats}>
            <Download className="mr-2 h-4 w-4" /> Download stats
          </Button>
          <div className="flex items-center gap-2">
            <Label htmlFor="unit-toggle" className="text-sm">Unit</Label>
            <select
              id="unit-toggle"
              className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
              value={settings.unit}
              onChange={(e) => setSettings('unit', e.target.value)}
            >
              <option value="km">km / m</option>
              <option value="mi">mi / ft</option>
            </select>
          </div>
        </div>
      )}
    </div>
  )
}
