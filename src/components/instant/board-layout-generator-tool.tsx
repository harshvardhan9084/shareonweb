'use client'

// Board Layout Generator — design square, hex, or circular game boards.
// All rendering happens on this device via the Canvas API; no uploads.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  shape: 'square' as 'square' | 'hex' | 'circular',
  rows: 8,
  cols: 8,
  cellSize: 48,
  active: '#2b6cb0',
}

const SHAPES = ['square', 'hex', 'circular'] as const
type Shape = typeof SHAPES[number]
const PALETTE = ['#e2e8f0', '#4a5568', '#2b6cb0', '#2f855a', '#c05621', '#9b2c2c', '#d69e2e', '#553c8a']

function hexCenter(row: number, col: number, size: number) {
  const w = Math.sqrt(3) * size
  const h = 2 * size
  const x = w * (col + (row % 2 ? 0.5 : 0)) + w / 2
  const y = h * 0.75 * row + h / 2
  return { x, y }
}

export function BoardLayoutGeneratorTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('board-layout-generator', DEFAULTS)
  const [cells, setCells] = useState<Record<string, string>>({})
  const [dragging, setDragging] = useState(false)

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const { shape, rows, cols, cellSize } = settings
    const isHex = shape === 'hex'
    const w = isHex ? Math.sqrt(3) * cellSize * (cols + 0.5) : cols * cellSize
    const h = isHex ? cellSize * 1.5 * rows + cellSize / 2 : rows * cellSize
    canvas.width = Math.max(1, Math.round(w))
    canvas.height = Math.max(1, Math.round(h))
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const drawCell = (r: number, c: number, x: number, y: number, color: string) => {
      ctx.fillStyle = color
      if (shape === 'square') {
        ctx.fillRect(x, y, cellSize, cellSize)
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = 1
        ctx.strokeRect(x, y, cellSize, cellSize)
      } else if (shape === 'hex') {
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6
          const px = x + cellSize * Math.cos(a)
          const py = y + cellSize * Math.sin(a)
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = 1
        ctx.stroke()
      } else {
        const cx = (c + 0.5) * cellSize
        const cy = (r + 0.5) * cellSize
        ctx.beginPath()
        ctx.arc(cx, cy, cellSize * 0.45, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#cbd5e1'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${r}-${c}`
        const color = cells[key] || '#e2e8f0'
        if (shape === 'hex') {
          const { x, y } = hexCenter(r, c, cellSize)
          drawCell(r, c, x, y, color)
        } else if (shape === 'circular') {
          const cx = (c + 0.5) * cellSize
          const cy = (r + 0.5) * cellSize
          const centerX = (cols * cellSize) / 2
          const centerY = (rows * cellSize) / 2
          const dist = Math.hypot(cx - centerX, cy - centerY)
          const maxDist = Math.hypot(centerX, centerY)
          if (dist <= maxDist * 0.95) drawCell(r, c, cx, cy, color)
        } else {
          drawCell(r, c, c * cellSize, r * cellSize, color)
        }
      }
    }
  }, [settings, cells])

  useEffect(() => {
    render()
  }, [render])

  const getCellAt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const { shape, rows, cols, cellSize } = settings

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (shape === 'hex') {
          const { x: cx, y: cy } = hexCenter(r, c, cellSize)
          const dx = x - cx
          const dy = y - cy
          const dist = Math.hypot(dx, dy)
          if (dist <= cellSize * 0.9) return { r, c }
        } else if (shape === 'circular') {
          const cx = (c + 0.5) * cellSize
          const cy = (r + 0.5) * cellSize
          const dist = Math.hypot(x - cx, y - cy)
          const centerX = (cols * cellSize) / 2
          const centerY = (rows * cellSize) / 2
          const maxDist = Math.hypot(centerX, centerY)
          if (dist <= cellSize * 0.45 && Math.hypot(cx - centerX, cy - centerY) <= maxDist * 0.95) {
            return { r, c }
          }
        } else {
          const col = Math.floor(x / cellSize)
          const row = Math.floor(y / cellSize)
          if (row >= 0 && row < rows && col >= 0 && col < cols) return { r: row, c: col }
        }
      }
    }
    return null
  }

  const paintCell = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellAt(e)
    if (!cell) return
    const key = `${cell.r}-${cell.c}`
    setCells((prev) => ({ ...prev, [key]: settings.active }))
  }

  const exportPNG = () => {
    const canvas = canvasRef.current
    if (!canvas) { toast.error('Canvas not ready.'); return }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, safeFilename('board-layout', 'png'))
      else toast.error('Failed to create PNG.')
    }, 'image/png')
  }

  const exportSVG = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const { shape, rows, cols, cellSize } = settings
    const isHex = shape === 'hex'
    const w = isHex ? Math.sqrt(3) * cellSize * (cols + 0.5) : cols * cellSize
    const h = isHex ? cellSize * 1.5 * rows + cellSize / 2 : rows * cellSize
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">`
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${r}-${c}`
        const color = cells[key] || '#e2e8f0'
        if (shape === 'square') {
          svg += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="${color}" stroke="#cbd5e1" stroke-width="1"/>`
        } else if (shape === 'hex') {
          const { x, y } = hexCenter(r, c, cellSize)
          let pts = ''
          for (let i = 0; i < 6; i++) {
            const a = (Math.PI / 3) * i - Math.PI / 6
            pts += `${x + cellSize * Math.cos(a)},${y + cellSize * Math.sin(a)} `
          }
          svg += `<polygon points="${pts.trim()}" fill="${color}" stroke="#cbd5e1" stroke-width="1"/>`
        } else {
          const cx = (c + 0.5) * cellSize
          const cy = (r + 0.5) * cellSize
          svg += `<circle cx="${cx}" cy="${cy}" r="${cellSize * 0.45}" fill="${color}" stroke="#cbd5e1" stroke-width="1"/>`
        }
      }
    }
    svg += '</svg>'
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename('board-layout', 'svg'))
  }

  const exportPDF = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const pdfBlob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png')
    })
    if (!pdfBlob) { toast.error('Failed to render board for PDF.'); return }
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.readAsDataURL(pdfBlob)
    })
    const pdfText = `%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${canvas.width} ${canvas.height}]/Resources<</XObject<</Im1 4 0 R>>>>/Contents 5 0 R>>endobj\n4 0 obj<</Subtype/Image/Width ${canvas.width}/Height ${canvas.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Length ${pdfBlob.size}>>stream\n`
    const pdfBytes = new Uint8Array(pdfBlob.size)
    await pdfBlob.arrayBuffer().then((buf) => pdfBytes.set(new Uint8Array(buf)))
    const content = `q ${canvas.width} 0 0 ${canvas.height} 0 0 cm /Im1 Do Q`
    const contentObj = `${content.length} 0 obj<</Length ${content.length}>>stream\n${content}\nendstream\nendobj\n`
    const fullPdf = pdfText + await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.readAsBinaryString(new Blob([pdfBytes], { type: 'application/octet-stream' }))
    }) + `\nendstream\nendobj\n5 0 obj<</Length ${content.length}>>stream\n${content}\nendstream\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF`
    downloadBlob(new Blob([fullPdf], { type: 'application/pdf' }), safeFilename('board-layout', 'pdf'))
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your board is drawn on this device with the Canvas API. Nothing is uploaded." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="shape-select">Board shape</Label>
            <Select value={settings.shape} onValueChange={(v) => set({ shape: v as Shape })}>
              <SelectTrigger id="shape-select" className="min-h-11 w-full">
                <SelectValue placeholder="Square" />
              </SelectTrigger>
              <SelectContent>
                {SHAPES.map((s) => (
                  <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Rows: {settings.rows}</Label>
            <Slider min={3} max={20} step={1} value={[settings.rows]} onValueChange={(v) => set({ rows: v[0] })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label>Columns: {settings.cols}</Label>
            <Slider min={3} max={20} step={1} value={[settings.cols]} onValueChange={(v) => set({ cols: v[0] })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label>Cell size: {settings.cellSize}px</Label>
            <Slider min={24} max={96} step={4} value={[settings.cellSize]} onValueChange={(v) => set({ cellSize: v[0] })} className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label>Tile palette</Label>
            <div className="flex flex-wrap gap-2">
              {PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => set({ active: color })}
                  className={`h-11 w-11 rounded-md border-2 ${settings.active === color ? 'border-foreground' : 'border-border'} transition`}
                  style={{ backgroundColor: color }}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </div>
          <TwoStepClear
            question="Are you sure you want to clear the board?"
            onErase={() => { setCells({}); toast.success('Board cleared.') }}
            confirmLabel="Clear board"
            keepLabel="Cancel"
          />
        </div>
        <div className="space-y-4">
          <div className="overflow-auto rounded-md border p-2">
            <canvas
              ref={canvasRef}
              onMouseDown={(e) => { setDragging(true); paintCell(e) }}
              onMouseMove={(e) => { if (dragging) paintCell(e) }}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
              className="max-w-full"
              aria-label="Game board canvas — click cells to paint them"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={exportPNG} className="min-h-11 flex-1">Download PNG</Button>
            <Button onClick={exportSVG} variant="outline" className="min-h-11 flex-1">Download SVG</Button>
            <Button onClick={exportPDF} variant="outline" className="min-h-11 flex-1">Download PDF</Button>
          </div>
          <Button variant="ghost" className="min-h-11 w-full" onClick={() => copyWithFeedback(`Board: ${settings.rows}x${settings.cols} ${settings.shape}`)}>
            Copy board summary
          </Button>
        </div>
      </div>
    </div>
  )
}