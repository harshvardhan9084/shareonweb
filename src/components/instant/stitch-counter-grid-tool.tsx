'use client'

// Cross Stitch Grid Helper — calculates a stitch grid from fabric count and
// project dimensions, shows it with zoom/pan, and exports a printable PDF.
// All math and rendering happen in the browser; no data leaves this device.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PDFDocument, rgb } from 'pdf-lib'

const DEFAULTS = {
  count: '14',
  unit: 'in' as 'in' | 'cm',
  width: '8',
  height: '10',
  showLines: true,
}

const UNIT_CM = 2.54

export function StitchCounterGridTool() {
  const [settings, set] = useToolSettings('stitch-counter-grid', DEFAULTS)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const count = parseInt(settings.count, 10)
  const unitScale = settings.unit === 'in' ? 1 : UNIT_CM
  const widthIn = parseFloat(settings.width)
  const heightIn = parseFloat(settings.height)

  const stitchesW = useMemo(() => Math.round(widthIn * unitScale * count), [widthIn, unitScale, count])
  const stitchesH = useMemo(() => Math.round(heightIn * unitScale * count), [heightIn, unitScale, count])
  const isValid = count > 0 && widthIn > 0 && heightIn > 0 && stitchesW > 0 && stitchesH > 0 && stitchesW <= 2000 && stitchesH <= 2000

  const drawGrid = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !isValid) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const maxW = 800
    const maxH = 600
    const scale = Math.min(maxW / stitchesW, maxH / stitchesH, 8 / zoom)
    const w = stitchesW * scale
    const h = stitchesH * scale
    canvas.width = Math.ceil(w)
    canvas.height = Math.ceil(h)

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#d4d4d8'
    ctx.lineWidth = 1

    for (let i = 0; i <= stitchesW; i++) {
      ctx.beginPath()
      ctx.moveTo(i * scale, 0)
      ctx.lineTo(i * scale, h)
      ctx.stroke()
    }
    for (let j = 0; j <= stitchesH; j++) {
      ctx.beginPath()
      ctx.moveTo(0, j * scale)
      ctx.lineTo(w, j * scale)
      ctx.stroke()
    }

    ctx.strokeStyle = '#71717a'
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, w, h)
  }, [stitchesW, stitchesH, zoom, isValid])

  const generatePdf = useCallback(async () => {
    if (!isValid) {
      toast.error('Enter valid fabric count and dimensions.')
      return
    }
    const doc = await PDFDocument.create()
    const page = doc.addPage([595, 842]) // A4 portrait
    const margin = 40
    const availW = page.getWidth() - margin * 2
    const availH = page.getHeight() - margin * 2
    const scale = Math.min(availW / stitchesW, availH / stitchesH)
    const w = stitchesW * scale
    const h = stitchesH * scale
    const startX = margin + (availW - w) / 2
    const startY = margin + (availH - h) / 2

    if (settings.showLines) {
      for (let i = 0; i <= stitchesW; i++) {
        const x = startX + i * scale
        page.drawLine({ start: { x, y: startY }, end: { x, y: startY + h }, thickness: 0.3, color: rgb(0.8, 0.8, 0.85) })
      }
      for (let j = 0; j <= stitchesH; j++) {
        const y = startY + j * scale
        page.drawLine({ start: { x: startX, y }, end: { x: startX + w, y }, thickness: 0.3, color: rgb(0.8, 0.8, 0.85) })
      }
    }

    page.drawRectangle({ x: startX, y: startY, width: w, height: h, borderColor: rgb(0.2, 0.2, 0.25), borderWidth: 1.5 })
    page.drawText(`Fabric count: ${count} ct/in`, { x: margin, y: page.getHeight() - 60, size: 12, color: rgb(0.2, 0.2, 0.25) })
    page.drawText(`Size: ${widthIn} ${settings.unit} × ${heightIn} ${settings.unit}`, { x: margin, y: page.getHeight() - 80, size: 12, color: rgb(0.2, 0.2, 0.25) })
    page.drawText(`Stitches: ${stitchesW} wide × ${stitchesH} tall`, { x: margin, y: page.getHeight() - 100, size: 12, color: rgb(0.2, 0.2, 0.25) })

    const bytes = await doc.save()
    downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'stitch-grid.pdf')
    toast.success('PDF downloaded.')
  }, [isValid, stitchesW, stitchesH, count, widthIn, heightIn, settings.unit, settings.showLines])

  useEffect(() => {
    drawGrid()
  }, [drawGrid])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All grid math and PDF generation happen in this tab. Nothing leaves your device." />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="count">Fabric count (ct/in)</Label>
          <Select value={settings.count} onValueChange={(v) => set({ count: v })}>
            <SelectTrigger id="count" className="min-h-11">
              <span>{settings.count}</span>
            </SelectTrigger>
            <SelectContent>
              {['11', '14', '16', '18', '22', '25', '28', '32'].map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="unit">Unit</Label>
          <Select value={settings.unit} onValueChange={(v) => set({ unit: v as 'in' | 'cm' })}>
            <SelectTrigger id="unit" className="min-h-11">
              <span>{settings.unit === 'in' ? 'Inches' : 'Centimeters'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="in">Inches</SelectItem>
              <SelectItem value="cm">Centimeters</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="width">Width</Label>
          <Input id="width" type="number" min="0.1" step="0.1" value={settings.width} onChange={(e) => set({ width: e.target.value })} className="min-h-11" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="height">Height</Label>
          <Input id="height" type="number" min="0.1" step="0.1" value={settings.height} onChange={(e) => set({ height: e.target.value })} className="min-h-11" />
        </div>
      </div>

      {isValid && (
        <div className="rounded-md border bg-muted p-3 text-sm">
          <span className="font-medium">Stitches:</span> {stitchesW} wide × {stitchesH} tall
        </div>
      )}
      {!isValid && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          Enter a positive fabric count and dimensions. Max 2000 stitches per side.
        </div>
      )}

      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}>−</Button>
        <span className="text-sm text-muted-foreground">{Math.round(zoom * 100)}%</span>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setZoom((z) => Math.min(4, z + 0.25))}>+</Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }) }}>Reset view</Button>
      </div>

      <div className="overflow-auto rounded-md border" style={{ maxHeight: '480px' }}>
        <canvas ref={canvasRef} className="mx-auto" style={{ transform: `translate(${pan.x}px, ${pan.y}px)` }} />
      </div>

      <div className="flex items-center gap-2">
        <Switch id="show-lines" checked={settings.showLines} onCheckedChange={(v) => set({ showLines: v })} />
        <Label htmlFor="show-lines">Include grid lines in PDF</Label>
      </div>

      <Button onClick={generatePdf} className="min-h-11 w-full sm:w-auto">Print Grid PDF</Button>
    </div>
  )
}