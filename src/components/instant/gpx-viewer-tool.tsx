'use client'

// GPX Viewer — parses a GPX file in the browser, draws the track on a canvas,
// and reports distance and elevation stats. No upload, no server.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, copyWithFeedback, downloadBlob, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showElevation: true }

type TrackPoint = { lat: number; lon: number; ele: number }
type Track = TrackPoint[]

export function GpxViewerTool() {
  const [settings, set] = useToolSettings('gpx-viewer', DEFAULTS)
  const [tracks, setTracks] = useState<Track[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const parseGpx = useCallback((text: string): Track[] => {
    const parser = new DOMParser()
    const doc = parser.parseFromString(text, 'application/xml')
    if (doc.querySelector('parsererror')) {
      throw new Error('Invalid GPX file')
    }
    const trackSegments = Array.from(doc.querySelectorAll('trkseg'))
    if (trackSegments.length === 0) {
      throw new Error('No track segments found')
    }
    return trackSegments.map((seg) => {
      const pts = Array.from(seg.querySelectorAll('trkpt'))
      return pts.map((pt) => ({
        lat: parseFloat(pt.getAttribute('lat') || '0'),
        lon: parseFloat(pt.getAttribute('lon') || '0'),
        ele: parseFloat(pt.querySelector('ele')?.textContent || '0'),
      }))
    })
  }, [])

  const drawTracks = useCallback((tracks: Track[]) => {
    const canvas = canvasRef.current
    if (!canvas || tracks.length === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const allPoints = tracks.flat()
    if (allPoints.length === 0) return

    const lats = allPoints.map(p => p.lat)
    const lons = allPoints.map(p => p.lon)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLon = Math.min(...lons)
    const maxLon = Math.max(...lons)

    const pad = 20
    const width = canvas.width
    const height = canvas.height
    const scaleX = (width - pad * 2) / Math.max(maxLon - minLon, 1e-6)
    const scaleY = (height - pad * 2) / Math.max(maxLat - minLat, 1e-6)
    const scale = Math.min(scaleX, scaleY)

    const project = (p: TrackPoint) => ({
      x: pad + (p.lon - minLon) * scale,
      y: height - pad - (p.lat - minLat) * scale,
    })

    ctx.clearRect(0, 0, width, height)
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'hsl(221.2 83.2% 53.3%)'

    for (const track of tracks) {
      if (track.length < 2) continue
      ctx.beginPath()
      const first = project(track[0])
      ctx.moveTo(first.x, first.y)
      for (let i = 1; i < track.length; i++) {
        const pt = project(track[i])
        ctx.lineTo(pt.x, pt.y)
      }
      ctx.stroke()
    }
  }, [])

  const computeStats = useCallback((tracks: Track[]) => {
    const allPoints = tracks.flat()
    if (allPoints.length === 0) return null

    let distance = 0
    let gain = 0
    let loss = 0
    let maxEle = -Infinity
    let minEle = Infinity

    const toRad = (deg: number) => (deg * Math.PI) / 180

    for (const track of tracks) {
      for (let i = 1; i < track.length; i++) {
        const a = track[i - 1]
        const b = track[i]
        const R = 6371000
        const dLat = toRad(b.lat - a.lat)
        const dLon = toRad(b.lon - a.lon)
        const sLat = Math.sin(dLat / 2)
        const sLon = Math.sin(dLon / 2)
        const h = sLat * sLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sLon * sLon
        distance += 2 * R * Math.asin(Math.sqrt(h))

        const diff = b.ele - a.ele
        if (diff > 0) gain += diff
        else loss += Math.abs(diff)
      }
      for (const p of track) {
        maxEle = Math.max(maxEle, p.ele)
        minEle = Math.min(minEle, p.ele)
      }
    }

    return { distanceKm: distance / 1000, gain, loss, maxEle, minEle }
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    setFileName(file.name)
    setFileSize(file.size)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result || '')
        const parsed = parseGpx(text)
        setTracks(parsed)
        drawTracks(parsed)
        const stats = computeStats(parsed)
        if (!stats) {
          toast.error('No track points found in this file.')
        }
      } catch {
        toast.error('Could not parse this file as GPX.')
        setTracks([])
      }
    }
    reader.onerror = () => toast.error('Could not read the file.')
    reader.readAsText(file)
  }, [parseGpx, drawTracks, computeStats])

  const copyStats = useCallback(() => {
    const stats = computeStats(tracks)
    if (!stats) return
    const text = `GPX Track Stats\nFile: ${fileName}\nDistance: ${stats.distanceKm.toFixed(2)} km\nElevation gain: ${stats.gain.toFixed(0)} m\nElevation loss: ${stats.loss.toFixed(0)} m\nHighest point: ${stats.maxEle.toFixed(0)} m\nLowest point: ${stats.minEle.toFixed(0)} m`
    copyWithFeedback(text)
  }, [tracks, computeStats, fileName])

  const downloadStats = useCallback(() => {
    const stats = computeStats(tracks)
    if (!stats) return
    const text = `GPX Track Stats\nFile: ${fileName}\nDistance: ${stats.distanceKm.toFixed(2)} km\nElevation gain: ${stats.gain.toFixed(0)} m\nElevation loss: ${stats.loss.toFixed(0)} m\nHighest point: ${stats.maxEle.toFixed(0)} m\nLowest point: ${stats.minEle.toFixed(0)} m`
    downloadBlob(new Blob([text], { type: 'text/plain' }), `${fileName || 'track'}.stats.txt`)
  }, [tracks, computeStats, fileName])

  const stats = computeStats(tracks)

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your GPX file is parsed in this tab with the DOM parser and Canvas API. Nothing is uploaded." />
      <DropZone
        onFiles={handleFiles}
        title="Drop a GPX file here"
        hint="or click to browse — track parsed locally"
        accept=".gpx,application/gpx+xml"
        multiple={false}
      />
      {fileName && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="min-h-11 px-3">{fileName}</Badge>
          <span className="text-sm text-muted-foreground">{formatBytes(fileSize)}</span>
        </div>
      )}
      {tracks.length > 0 && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Track</CardTitle>
            </CardHeader>
            <CardContent>
              <canvas
                ref={canvasRef}
                width={600}
                height={300}
                className="h-auto w-full rounded-md border border-border bg-background"
                aria-label="GPX track visualization"
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <Label className="text-muted-foreground">Distance</Label>
                  <div className="font-medium">{stats?.distanceKm.toFixed(2)} km</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Elevation gain</Label>
                  <div className="font-medium">{stats?.gain.toFixed(0)} m</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Elevation loss</Label>
                  <div className="font-medium">{stats?.loss.toFixed(0)} m</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Highest point</Label>
                  <div className="font-medium">{stats?.maxEle.toFixed(0)} m</div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Lowest point</Label>
                  <div className="font-medium">{stats?.minEle.toFixed(0)} m</div>
                </div>
              </div>
              <Separator />
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" className="min-h-11 flex-1" onClick={copyStats}>Copy stats</Button>
                <Button variant="outline" className="min-h-11 flex-1" onClick={downloadStats}>Download summary</Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
      {tracks.length === 0 && !fileName && (
        <p className="text-sm text-muted-foreground">No file loaded yet — stats will appear here.</p>
      )}
    </div>
  )
}
