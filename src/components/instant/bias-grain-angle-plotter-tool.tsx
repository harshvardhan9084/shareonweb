'use client'

// Bias Grain Angle Plotter — visualizes fabric grain direction and bias (45°) lines
// on a drawn or uploaded garment panel, computing fit metrics. All canvas work is local.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip, copyWithFeedback, DropZone, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename, downloadBlob } from '@/lib/download'

const DEFAULTS = {
  fabricWidth: 45,
  biasAngle: 45,
  showGrain: true,
  showBias: true,
}

export function BiasGrainAnglePlotterTool() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [panelPoints, setPanelPoints] = useState<Array<[number, number]>>([])
  const [panelImage, setPanelImage] = useState<HTMLImageElement | null>(null)
  const [maxFit, setMaxFit] = useState<number | null>(null)
  const [usablePct, setUsablePct] = useState<number | null>(null)
  const [settings, set] = useToolSettings('bias-grain-angle-plotter', DEFAULTS)

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = '#f8f8f8'
    ctx.fillRect(0, 0, w, h)

    if (settings.showGrain) {
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 1
      const spacing = 20
      for (let x = 0; x <= w; x += spacing) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      for (let y = 0; y <= h; y += spacing) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
    }

    if (settings.showBias) {
      const rad = (settings.biasAngle * Math.PI) / 180
      const tan = Math.tan(rad)
      ctx.strokeStyle = '#f59e0b'
      ctx.lineWidth = 1.5
      ctx.setLineDash([6, 4])
      for (let b = -h; b < w + h; b += 30) {
        ctx.beginPath()
        ctx.moveTo(b, 0)
        ctx.lineTo(b + h * tan, h)
        ctx.stroke()
      }
      ctx.setLineDash([])
    }

    if (panelImage) {
      ctx.drawImage(panelImage, 0, 0, w, h)
    }

    if (panelPoints.length > 1) {
      ctx.beginPath()
      ctx.moveTo(panelPoints[0][0], panelPoints[0][1])
      for (let i = 1; i < panelPoints.length; i++) {
        ctx.lineTo(panelPoints[i][0], panelPoints[i][1])
      }
      ctx.closePath()
      ctx.fillStyle = 'rgba(59, 130, 246, 0.2)'
      ctx.fill()
      ctx.strokeStyle = '#2563eb'
      ctx.lineWidth = 2
      ctx.stroke()
    }

    if (panelPoints.length > 2) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
      for (const [px, py] of panelPoints) {
        minX = Math.min(minX, px)
        maxX = Math.max(maxX, px)
        minY = Math.min(minY, py)
        maxY = Math.max(maxY, py)
      }
      const panelW = maxX - minX
      const panelH = maxY - minY
      const diag = Math.sqrt(panelW * panelW + panelH * panelH)
      const rad = (settings.biasAngle * Math.PI) / 180
      const fit = diag * Math.cos(Math.abs((rad % Math.PI) - Math.PI / 4))
      setMaxFit(fit)

      let area = 0
      for (let i = 0; i < panelPoints.length; i++) {
        const [x1, y1] = panelPoints[i]
        const [x2, y2] = panelPoints[(i + 1) % panelPoints.length]
        area += x1 * y2 - x2 * y1
      }
      area = Math.abs(area) / 2
      const bboxArea = panelW * panelH
      setUsablePct(bboxArea > 0 ? Math.round((area / bboxArea) * 100) : 0)
    }
  }, [panelPoints, panelImage, settings.showGrain, settings.showBias, settings.biasAngle])

  useEffect(() => {
    drawScene()
  }, [drawScene])

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setPanelPoints((prev) => [...prev, [x, y]])
    setDrawing(true)
  }, [])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setPanelPoints((prev) => [...prev, [x, y]])
  }, [drawing])

  const handlePointerUp = useCallback(() => {
    setDrawing(false)
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        setPanelImage(img)
        toast.success('Panel image loaded')
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }, [])

  const clearAll = useCallback(() => {
    setPanelPoints([])
    setPanelImage(null)
    setMaxFit(null)
    setUsablePct(null)
  }, [])

  const exportDiagram = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, safeFilename('bias-grain-diagram', 'png'))
      }
    }, 'image/png')
  }, [])

  const copyStats = useCallback(() => {
    const text = `Bias Grain Angle Plotter\nMax fit: ${maxFit ? Math.round(maxFit) : '—'}px\nUsable area: ${usablePct ?? '—'}%\nBias angle: ${settings.biasAngle}°`
    copyWithFeedback(text)
  }, [maxFit, usablePct, settings.biasAngle])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All drawing and calculations happen in this tab. Nothing leaves your device." />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fabric-width">Fabric width (inches)</Label>
          <Input
            id="fabric-width"
            type="number"
            min="1"
            max="120"
            value={settings.fabricWidth}
            onChange={(e) => set({ fabricWidth: Number(e.target.value) || 45 })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bias-angle">Bias angle (degrees)</Label>
          <Select value={String(settings.biasAngle)} onValueChange={(v) => set({ biasAngle: Number(v) })}>
            <SelectTrigger id="bias-angle" className="min-h-11">
              <SelectValue placeholder="Select angle" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30°</SelectItem>
              <SelectItem value="45">45°</SelectItem>
              <SelectItem value="60">60°</SelectItem>
              <SelectItem value="90">90°</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Grain & bias overlay</Label>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.showGrain}
              onChange={(e) => set({ showGrain: e.target.checked })}
              className="size-4"
            />
            Grain grid
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={settings.showBias}
              onChange={(e) => set({ showBias: e.target.checked })}
              className="size-4"
            />
            Bias lines
          </label>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Panel drawing area</Label>
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full touch-none rounded-lg border border-border bg-background"
          aria-label="Draw your garment panel shape"
        />
        <p className="text-xs text-muted-foreground">
          Click and drag to draw your panel. The outline is used for fit calculations.
        </p>
      </div>

      <DropZone onFiles={handleFiles} title="Upload a panel image" hint="PNG or JPG of your panel shape" accept="image/*" multiple={false} />

      <div className="flex flex-wrap gap-2">
        <Button onClick={clearAll} variant="outline" className="min-h-11">Clear</Button>
        <Button onClick={exportDiagram} variant="outline" className="min-h-11">Export PNG</Button>
        <Button onClick={copyStats} variant="outline" className="min-h-11">Copy stats</Button>
      </div>

      {(maxFit !== null || usablePct !== null) && (
        <div className="rounded-lg border border-border bg-background p-4">
          <h3 className="font-medium">Fit results</h3>
          <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <div>
              <dt className="text-muted-foreground">Max bias fit</dt>
              <dd className="font-semibold">{maxFit ? Math.round(maxFit) : '—'} px</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Usable area</dt>
              <dd className="font-semibold">{usablePct ?? '—'}%</dd>
            </div>
          </dl>
          {maxFit !== null && maxFit > settings.fabricWidth * 10 && (
            <p className="mt-2 text-sm text-amber-600">
              Panel is wider than the bias diagonal. Consider splitting the piece or adjusting the grain.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
