'use client'

// Connection Buffer Planner — estimate walking time between gates using a drawn
// route on an uploaded terminal map. All processing uses the Canvas API in this
// tab; nothing is uploaded or sent anywhere.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  connectionMinutes: 60,
  minBufferMinutes: 30,
  walkSpeedMps: 1.4,
}

export function FlightConnectionBufferTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const routeRef = useRef<{ x: number; y: number }[]>([])
  const drawingRef = useRef(false)
  const [mapImage, setMapImage] = useState<string | null>(null)
  const [arrivalGate, setArrivalGate] = useState('')
  const [departureGate, setDepartureGate] = useState('')
  const [routeLengthPx, setRouteLengthPx] = useState(0)
  const [scalePxPerM, setScalePxPerM] = useState(0)
  const [result, setResult] = useState<{ walkMin: number; bufferMin: number; risky: boolean } | null>(null)
  const [settings, set] = useToolSettings('flight-connection-buffer', DEFAULTS)

  const drawRoute = useCallback((ctx: CanvasRenderingContext2D) => {
    const pts = routeRef.current
    if (pts.length < 2) return
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y)
    ctx.stroke()
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    ctx.arc(pts[0].x, pts[0].y, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(pts[pts.length - 1].x, pts[pts.length - 1].y, 6, 0, Math.PI * 2)
    ctx.fill()
  }, [])

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (imgRef.current) ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height)
    drawRoute(ctx)
  }, [drawRoute])

  const handleFile = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        imgRef.current = img
        const canvas = canvasRef.current
        if (!canvas) return
        const maxW = 800
        const maxH = 600
        const scale = Math.min(maxW / img.width, maxH / img.height, 1)
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        setMapImage(reader.result as string)
        routeRef.current = []
        setRouteLengthPx(0)
        redraw()
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [redraw])

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drawingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    routeRef.current = [getPos(e)]
    setRouteLengthPx(0)
    redraw()
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    routeRef.current.push(getPos(e))
    const pts = routeRef.current
    let len = 0
    for (let i = 1; i < pts.length; i++) {
      len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    }
    setRouteLengthPx(len)
    redraw()
  }

  const onPointerUp = () => {
    drawingRef.current = false
  }

  const clearRoute = useCallback(() => {
    routeRef.current = []
    setRouteLengthPx(0)
    redraw()
  }, [redraw])

  const run = useCallback(() => {
    if (!arrivalGate.trim() || !departureGate.trim()) {
      toast.error('Enter both arrival and departure gates.')
      return
    }
    if (!mapImage) {
      toast.error('Upload a terminal map first.')
      return
    }
    if (routeLengthPx < 10 || scalePxPerM <= 0) {
      toast.error('Draw a route and set the map scale.')
      return
    }
    const meters = routeLengthPx / scalePxPerM
    const walkMin = meters / (settings.walkSpeedMps * 60)
    const bufferMin = settings.connectionMinutes - walkMin
    const risky = bufferMin < settings.minBufferMinutes
    setResult({ walkMin, bufferMin, risky })
  }, [arrivalGate, departureGate, mapImage, routeLengthPx, scalePxPerM, settings])

  const downloadSummary = useCallback(() => {
    if (!result) return
    const text = `Connection Buffer Summary\nArrival Gate: ${arrivalGate}\nDeparture Gate: ${departureGate}\nEstimated Walk Time: ${result.walkMin.toFixed(1)} min\nRemaining Buffer: ${result.bufferMin.toFixed(1)} min\nStatus: ${result.risky ? 'RISKY' : 'OK'}\nConnection Time: ${settings.connectionMinutes} min\nMinimum Buffer: ${settings.minBufferMinutes} min\n`
    downloadBlob(new Blob([text], { type: 'text/plain' }), 'connection-buffer-summary.txt')
  }, [result, arrivalGate, departureGate, settings])

  const downloadCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'connection-route.png')
    }, 'image/png')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your map image and route are processed with the Canvas API in this tab and never leave your device." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="arrival">Arrival Gate</Label>
          <Input id="arrival" placeholder="e.g. B12" value={arrivalGate} onChange={(e) => setArrivalGate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="departure">Departure Gate</Label>
          <Input id="departure" placeholder="e.g. C7" value={departureGate} onChange={(e) => setDepartureGate(e.target.value)} className="min-h-11" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="connection">Connection Time (min)</Label>
          <Input id="connection" type="number" min={1} value={settings.connectionMinutes} onChange={(e) => set({ connectionMinutes: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="minbuffer">Minimum Buffer (min)</Label>
          <Input id="minbuffer" type="number" min={0} value={settings.minBufferMinutes} onChange={(e) => set({ minBufferMinutes: Number(e.target.value) })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="walk">Walk Speed</Label>
          <Select value={String(settings.walkSpeedMps)} onValueChange={(v) => set({ walkSpeedMps: Number(v) })}>
            <SelectTrigger id="walk" className="min-h-11">
              <span>{settings.walkSpeedMps} m/s</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1.2">Slow (1.2 m/s)</SelectItem>
              <SelectItem value="1.4">Average (1.4 m/s)</SelectItem>
              <SelectItem value="1.8">Fast (1.8 m/s)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Terminal Map — draw your route</Label>
        <div className="rounded-md border bg-background p-2">
          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              id="map-upload"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleFile([f])
              }}
            />
            <Button variant="outline" className="min-h-11" onClick={() => document.getElementById('map-upload')?.click()}>
              Upload Map Image
            </Button>
            <Button variant="outline" className="min-h-11" onClick={clearRoute} disabled={!mapImage}>
              Clear Route
            </Button>
          </div>
          {mapImage ? (
            <div className="mt-2 space-y-2">
              <canvas
                ref={canvasRef}
                className="w-full cursor-crosshair touch-none rounded-md border"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="scale" className="text-sm">Map scale (px per meter)</Label>
                <Input id="scale" type="number" min={0.1} step={0.1} value={scalePxPerM || ''} placeholder="e.g. 5" onChange={(e) => setScalePxPerM(Number(e.target.value))} className="min-h-11 w-32" />
                <span className="text-sm text-muted-foreground">Route: {routeLengthPx.toFixed(0)} px</span>
              </div>
            </div>
          ) : (
            <div className="mt-2 rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
              Upload a terminal map to start drawing.
            </div>
          )}
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Calculate Buffer</Button>
      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium">Walk time: {result.walkMin.toFixed(1)} min</p>
              <p className="text-sm font-medium">Remaining buffer: {result.bufferMin.toFixed(1)} min</p>
            </div>
            <span className={`rounded-md px-2 py-1 text-xs font-semibold ${result.risky ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {result.risky ? 'RISKY' : 'OK'}
            </span>
          </div>
          <div className="rounded-md bg-muted p-3">
            <p className="text-xs font-medium text-muted-foreground">Timeline (minutes)</p>
            <div className="mt-2 flex h-4 w-full overflow-hidden rounded-full bg-border">
              <div className="bg-blue-500" style={{ width: `${Math.min((result.walkMin / settings.connectionMinutes) * 100, 100)}%` }} />
              <div className={result.risky ? 'bg-red-500' : 'bg-green-500'} style={{ width: `${Math.max((result.bufferMin / settings.connectionMinutes) * 100, 0)}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>0</span>
              <span>{settings.connectionMinutes} min</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(`Walk: ${result.walkMin.toFixed(1)} min, Buffer: ${result.bufferMin.toFixed(1)} min, ${result.risky ? 'RISKY' : 'OK'}`)}>
              Copy Summary
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSummary}>
              Download Summary
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCanvas} disabled={!mapImage}>
              Download Route Image
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
