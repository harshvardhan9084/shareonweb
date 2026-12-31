'use client'

// GeoJSON Plot — renders GeoJSON Point and LineString features onto a canvas
// using a simple equirectangular projection. Everything runs on-device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface GeoFeature {
  geometry?: { type: string; coordinates: number[] | number[][] }
}

interface GeoData {
  type: string
  features?: GeoFeature[]
  geometry?: { type: string; coordinates: number[] | number[][] }
}

interface Point { x: number; y: number }

export function GeojsonViewTool() {
  const [text, setText] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('geojson-view', DEFAULTS)

  const { pick, input } = useFilePick('.geojson,application/json', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setText(String(reader.result))
      toast.success('File loaded')
    }
    reader.readAsText(file)
  })

  const renderMap = useCallback((jsonText: string) => {
    const canvas = canvasRef.current
    if (!canvas) return

    let data: GeoData
    try {
      data = JSON.parse(jsonText) as GeoData
    } catch {
      toast.error('Invalid JSON')
      return
    }

    const features: GeoFeature[] =
      data.type === 'FeatureCollection' ? data.features ?? [] : [data]

    const points: Point[] = []
    const lines: Point[][] = []

    for (const feature of features) {
      const geom = feature.geometry
      if (!geom) continue
      if (geom.type === 'Point') {
        const c = geom.coordinates as number[]
        if (c.length >= 2) points.push({ x: c[0], y: c[1] })
      } else if (geom.type === 'LineString') {
        const coords = geom.coordinates as number[][]
        const line = coords
          .filter((c) => c.length >= 2)
          .map((c) => ({ x: c[0], y: c[1] }))
        if (line.length > 0) lines.push(line)
      }
    }

    if (points.length === 0 && lines.length === 0) {
      toast.error('No Point or LineString features found')
      return
    }

    const allCoords = [...points, ...lines.flat()]
    const minX = Math.min(...allCoords.map((p) => p.x))
    const maxX = Math.max(...allCoords.map((p) => p.x))
    const minY = Math.min(...allCoords.map((p) => p.y))
    const maxY = Math.max(...allCoords.map((p) => p.y))

    const pad = 40
    const width = 900
    const height = 600
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    const spanX = maxX - minX || 1
    const spanY = maxY - minY || 1
    const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY)

    const project = (p: Point): Point => ({
      x: pad + (p.x - minX) * scale,
      y: height - pad - (p.y - minY) * scale,
    })

    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 2
    for (const line of lines) {
      ctx.beginPath()
      const first = project(line[0])
      ctx.moveTo(first.x, first.y)
      for (let i = 1; i < line.length; i++) {
        const pt = project(line[i])
        ctx.lineTo(pt.x, pt.y)
      }
      ctx.stroke()
    }

    ctx.fillStyle = '#ef4444'
    for (const pt of points) {
      const p = project(pt)
      ctx.beginPath()
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [])

  const run = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste GeoJSON or load a file first.')
      return
    }
    renderMap(text)
  }, [text, renderMap])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      toast.error('Nothing to download yet.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'geojson-map.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your GeoJSON is read in this tab and never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="geojson-input">GeoJSON</Label>
        <Textarea
          id="geojson-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='{"type":"FeatureCollection","features":[...]}'
          className="min-h-32 font-mono text-xs"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Plot</Button>
        <Button variant="outline" className="min-h-11" onClick={pick}>Load file</Button>
        <Button variant="outline" className="min-h-11" onClick={download}>Download PNG</Button>
      </div>
      {input}
      <canvas ref={canvasRef} className="w-full rounded-md border border-border bg-background" aria-label="Rendered GeoJSON map" />
    </div>
  )
}