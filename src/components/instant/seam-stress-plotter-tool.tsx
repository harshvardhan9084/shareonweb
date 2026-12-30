'use client'

// Seam Stress Plotter — analyze seam stress on a flat garment pattern.
// All computation happens in the browser via Canvas and plain math.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { useFilePick } from '@/components/instant/instant-kit'

const DEFAULTS = { stretch: 15, fabric: 'knit' }

const stitchRecommendation = (stress: number, fabric: string) => {
  if (fabric === 'knit') {
    if (stress < 30) return 'Flatlock'
    if (stress < 60) return 'Zigzag'
    return 'Chainstitch'
  }
  if (stress < 30) return 'Straight stitch'
  if (stress < 60) return 'Zigzag'
  return 'Chainstitch'
}

export function SeamStressPlotterTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [points, setPoints] = useState<{ x: number; y: number }[]>([])
  const [svgInput, setSvgInput] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [segments, setSegments] = useState<{ id: number; length: number; stress: number; stitch: string }[]>([])
  const [settings, set] = useToolSettings('seam-stress-plotter', DEFAULTS)

  const drawImageToCanvas = (url: string) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = new Image()
    img.onload = () => {
      canvas.width = Math.min(img.width, 600)
      canvas.height = Math.min(img.height, 400)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    }
    img.src = url
  }

  const { pick, input } = useFilePick('image/*', false, false, (files) => {
    const file = files[0]
    if (file) {
      const url = URL.createObjectURL(file)
      setImageUrl(url)
      drawImageToCanvas(url)
    }
  })

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setPoints((prev) => [...prev, { x, y }])
  }

  const drawPattern = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (imageUrl) {
      const img = new Image()
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      img.src = imageUrl
    } else if (svgInput) {
      const svgBlob = new Blob([svgInput], { type: 'image/svg+xml' })
      const url = URL.createObjectURL(svgBlob)
      const img = new Image()
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        URL.revokeObjectURL(url)
      }
      img.src = url
    } else {
      ctx.strokeStyle = '#888'
      ctx.setLineDash([5, 5])
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20)
      ctx.setLineDash([])
    }
    if (points.length > 0) {
      ctx.strokeStyle = '#f97316'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(points[0].x, points[0].y)
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y)
      }
      ctx.stroke()
      points.forEach((p, i) => {
        ctx.fillStyle = i === 0 ? '#22c55e' : '#3b82f6'
        ctx.beginPath()
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2)
        ctx.fill()
      })
    }
  }, [imageUrl, svgInput, points])

  const computeStress = useCallback(() => {
    if (points.length < 2) {
      toast.error('Mark at least two points on the canvas to create a seam.')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const segs: { id: number; length: number; stress: number; stitch: string }[] = []
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i]
      const p2 = points[i + 1]
      const dx = p2.x - p1.x
      const dy = p2.y - p1.y
      const length = Math.sqrt(dx * dx + dy * dy)
      const pixelData = ctx.getImageData(
        Math.floor(Math.min(p1.x, p2.x)),
        Math.floor(Math.min(p1.y, p2.y)),
        Math.max(1, Math.floor(Math.abs(dx))),
        Math.max(1, Math.floor(Math.abs(dy)))
      ).data
      let darkness = 0
      for (let j = 0; j < pixelData.length; j += 4) {
        const lum = 0.299 * pixelData[j] + 0.587 * pixelData[j + 1] + 0.114 * pixelData[j + 2]
        darkness += 255 - lum
      }
      const avgDarkness = darkness / (pixelData.length / 4)
      const baseStress = 20 + avgDarkness * 0.2
      const stretchFactor = settings.stretch > 0 ? 1 + settings.stretch / 20 : 1
      const stress = Math.min(100, Math.round(baseStress * stretchFactor))
      segs.push({
        id: i + 1,
        length: Math.round(length * 10) / 10,
        stress,
        stitch: stitchRecommendation(stress, settings.fabric),
      })
    }
    setSegments(segs)
    // Draw heatmap overlay
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 6
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i]
      ctx.globalAlpha = s.stress / 100
      ctx.beginPath()
      ctx.moveTo(points[i].x, points[i].y)
      ctx.lineTo(points[i + 1].x, points[i + 1].y)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }, [points, settings])

  const downloadReport = () => {
    if (segments.length === 0) {
      toast.error('Run the analysis first.')
      return
    }
    const header = 'Segment,Length (px),Stress (%),Stitch Type\n'
    const rows = segments
      .map((s) => `${s.id},${s.length},${s.stress},${s.stitch}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    downloadBlob(blob, 'seam-stress-report.csv')
  }

  const clearAll = () => {
    setPoints([])
    setSegments([])
    setSvgInput('')
    setImageUrl(null)
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    }
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This pattern never leaves your device — all stress math happens in your browser." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Label htmlFor="svg-input">Paste SVG</Label>
          <textarea
            id="svg-input"
            className="min-h-24 w-full rounded-md border bg-background p-2 text-sm"
            placeholder="<svg ...>...</svg>"
            value={svgInput}
            onChange={(e) => setSvgInput(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={pick}>
              Trace image
            </Button>
            <Button variant="outline" className="min-h-11" onClick={drawPattern}>
              Redraw
            </Button>
            <Button variant="outline" className="min-h-11" onClick={() => computeStress()}>
              Analyze seams
            </Button>
          </div>
          {input}
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-full cursor-crosshair rounded-md border bg-muted"
            width={600}
            height={400}
          />
          <p className="text-xs text-muted-foreground">
            Click on the canvas to mark seam points. Points are connected in order.
          </p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fabric-select">Fabric type</Label>
            <Select
              value={settings.fabric}
              onValueChange={(v) => set({ fabric: v })}
            >
              <SelectTrigger id="fabric-select" className="min-h-11">
                <SelectValue placeholder="Select fabric" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="knit">Knit</SelectItem>
                <SelectItem value="woven">Woven</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="stretch">Fabric stretch: {settings.stretch}%</Label>
            <Slider
              id="stretch"
              min={0}
              max={30}
              step={1}
              value={[settings.stretch]}
              onValueChange={([val]) => set({ stretch: val })}
              className="py-2"
            />
          </div>
          {settings.stretch === 0 && (
            <Badge variant="secondary">Stress values are theoretical at 0% stretch.</Badge>
          )}
          <TwoStepClear
            question="Clear all points and analysis?"
            onErase={clearAll}
          />
          <Button className="w-full min-h-11" onClick={downloadReport}>
            Download CSV report
          </Button>
          {segments.length > 0 && (
            <Card>
              <CardContent className="p-3">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Segment</TableHead>
                      <TableHead>Length (px)</TableHead>
                      <TableHead>Stress %</TableHead>
                      <TableHead>Stitch</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {segments.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>{s.id}</TableCell>
                        <TableCell>{s.length}</TableCell>
                        <TableCell>
                          <Badge variant={s.stress > 60 ? 'destructive' : s.stress > 30 ? 'secondary' : 'outline'}>
                            {s.stress}%
                          </Badge>
                        </TableCell>
                        <TableCell>{s.stitch}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="min-h-11"
                            onClick={() => copyWithFeedback(`Segment ${s.id}: ${s.stress}% stress, ${s.stitch}`)}
                          >
                            Copy
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
