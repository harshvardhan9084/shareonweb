'use client'

// GeoJSON Plot — renders GeoJSON Point and LineString features on a canvas
// using a simple equirectangular projection. All parsing and drawing happens
// in the browser; nothing is sent to a server.

import { useCallback, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { DropZone, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface GeoJSONFeature {
  geometry?: {
    type: string
    coordinates: unknown
  }
}

interface GeoJSONCollection {
  type?: string
  features?: GeoJSONFeature[]
}

export function GeojsonViewTool() {
  const [value, setValue] = useState('')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [settings, setSettings] = useToolSettings('geojson-view', { pointRadius: 5, lineWidth: 2 })

  const drawMap = useCallback((geojson: GeoJSONCollection) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const features = geojson.features || []
    let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity
    const coords: number[][] = []

    const collect = (c: unknown) => {
      if (Array.isArray(c)) {
        if (typeof c[0] === 'number' && typeof c[1] === 'number') {
          coords.push([c[0] as number, c[1] as number])
        } else {
          c.forEach(collect)
        }
      }
    }
    features.forEach((f: GeoJSONFeature) => {
      if (f.geometry && f.geometry.coordinates) collect(f.geometry.coordinates)
    })
    coords.forEach(([lon, lat]) => {
      if (lon < minLon) minLon = lon
      if (lon > maxLon) maxLon = lon
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    })

    if (!isFinite(minLon) || (minLon === maxLon && minLat === maxLat)) {
      minLon -= 1; maxLon += 1; minLat -= 1; maxLat += 1
    }

    const pad = 30
    const w = 800, h = 500
    canvas.width = w
    canvas.height = h
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)

    const proj = (lon: number, lat: number): readonly [number, number] => {
      const x = pad + (lon - minLon) / (maxLon - minLon) * (w - 2 * pad)
      const y = h - pad - (lat - minLat) / (maxLat - minLat) * (h - 2 * pad)
      return [x, y] as const
    }

    const drawPoint = (lon: number, lat: number) => {
      const [x, y] = proj(lon, lat)
      ctx.beginPath()
      ctx.arc(x, y, settings.pointRadius, 0, Math.PI * 2)
      ctx.fillStyle = '#3b82f6'
      ctx.fill()
      ctx.strokeStyle = '#1d4ed8'
      ctx.lineWidth = 1
      ctx.stroke()
    }

    const drawCoords = (c: unknown, type: string) => {
      if (Array.isArray(c)) {
        if (typeof c[0] === 'number' && typeof c[1] === 'number') {
          if (type === 'Point' || type === 'MultiPoint') {
            drawPoint(c[0] as number, c[1] as number)
          }
        } else {
          c.forEach((sub) => drawCoords(sub, type))
        }
      }
    }

    const drawLine = (c: unknown) => {
      if (Array.isArray(c)) {
        if (typeof c[0] === 'number' && typeof c[1] === 'number') {
          const [x, y] = proj(c[0] as number, c[1] as number)
          ctx.lineTo(x, y)
        } else {
          c.forEach((sub) => drawLine(sub))
        }
      }
    }

    features.forEach((f: GeoJSONFeature) => {
      const g = f.geometry
      if (!g) return
      if (g.type === 'Point' || g.type === 'MultiPoint') {
        drawCoords(g.coordinates, g.type)
      } else if (g.type === 'LineString' || g.type === 'MultiLineString') {
        ctx.beginPath()
        drawLine(g.coordinates)
        ctx.strokeStyle = '#ef4444'
        ctx.lineWidth = settings.lineWidth
        ctx.stroke()
      }
    })

    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, w - 1, h - 1)
  }, [settings.pointRadius, settings.lineWidth])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some GeoJSON first.')
      return
    }
    let parsed: GeoJSONCollection
    try {
      parsed = JSON.parse(value)
    } catch {
      toast.error('Invalid JSON — check the syntax.')
      return
    }
    if (!parsed.type || !Array.isArray(parsed.features)) {
      toast.error('This does not look like a GeoJSON FeatureCollection.')
      return
    }
    drawMap(parsed)
  }, [value, drawMap])

  const handleFile = useCallback((file: File) => {
    file.text().then((text) => {
      setValue(text)
      setTimeout(() => {
        const parsed = JSON.parse(text)
        if (parsed.type && Array.isArray(parsed.features)) drawMap(parsed)
        else toast.error('This file is not a GeoJSON FeatureCollection.')
      }, 50)
    }).catch(() => toast.error('Could not read that file.'))
  }, [drawMap])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('geojson-map.png'))
    })
  }, [])

  const clear = useCallback(() => {
    setValue('')
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx) {
      canvas.width = 800
      canvas.height = 500
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, 800, 500)
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="geojson-input">GeoJSON</Label>
        <Textarea
          id="geojson-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={"{\n  \"type\": \"FeatureCollection\",\n  \"features\": []\n}"}
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <DropZone onFile={handleFile} label="Drop a .geojson file here" />
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Plot</Button>
        <Button variant="outline" onClick={download} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> PNG
        </Button>
        <Button variant="ghost" onClick={clear} className="min-h-11">
          <Trash2 className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
      <div className="rounded-md border bg-background p-2">
        <canvas ref={canvasRef} className="h-auto w-full rounded" />
      </div>
    </div>
  )
}
