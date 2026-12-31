'use client'

// Turn Order Marker Maker — generates a printable PDF of numbered circular
// turn-order markers. All rendering happens on-device with Canvas and pdf-lib.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const DEFAULTS = { players: 4, sizeMm: 25 }

const DEFAULT_COLORS = ['#e11d48', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899']

function drawMarker(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, number: number) {
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = r * 0.08
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.fillStyle = '#111827'
  ctx.font = `bold ${r * 0.7}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(number), cx, cy + r * 0.04)
}

async function generatePdf(colors: string[], sizeMm: number): Promise<Blob> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([595.28, 841.89]) // A4 portrait
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const sizePt = (sizeMm / 25.4) * 72
  const gap = 12
  const cols = 3
  const startX = (595.28 - cols * sizePt - (cols - 1) * gap) / 2
  const startY = 700
  colors.forEach((color, i) => {
    const row = Math.floor(i / cols)
    const col = i % cols
    const x = startX + col * (sizePt + gap) + sizePt / 2
    const y = startY - row * (sizePt + gap) - sizePt / 2
    const hex = color.replace('#', '')
    const r = parseInt(hex.slice(0, 2), 16) / 255
    const g = parseInt(hex.slice(2, 4), 16) / 255
    const b = parseInt(hex.slice(4, 6), 16) / 255
    page.drawCircle({ x, y, size: sizePt / 2, color: rgb(r, g, b) })
    page.drawCircle({ x, y, size: sizePt * 0.31, color: rgb(1, 1, 1) })
    page.drawText(String(i + 1), { x, y: y - 4, size: sizePt * 0.35, color: rgb(0.07, 0.09, 0.15), font })
  })
  const bytes = await doc.save()
  return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' })
}

export function TurnOrderMarkerGeneratorTool() {
  const [settings, set] = useToolSettings('turn-order-marker-generator', DEFAULTS)
  const [colors, setColors] = useState<string[]>(DEFAULT_COLORS.slice(0, 4))

  const updatePlayers = useCallback((value: string) => {
    const n = parseInt(value, 10)
    if (n >= 2 && n <= 8) {
      set({ players: n })
      setColors((prev) => {
        const next = [...prev]
        while (next.length < n) next.push(DEFAULT_COLORS[next.length % 8])
        return next.slice(0, n)
      })
    }
  }, [set])

  const updateColor = useCallback((index: number, value: string) => {
    setColors((prev) => prev.map((c, i) => (i === index ? value : c)))
  }, [])

  const previewRef = useCallback((canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const size = 280
    canvas.width = size
    canvas.height = size
    ctx.clearRect(0, 0, size, size)
    const r = 110
    const cx = size / 2
    const cy = size / 2
    colors.forEach((color, i) => {
      const angle = (i / colors.length) * Math.PI * 2 - Math.PI / 2
      const x = cx + Math.cos(angle) * r
      const y = cy + Math.sin(angle) * r
      drawMarker(ctx, x, y, 34, color, i + 1)
    })
    drawMarker(ctx, cx, cy, 44, '#f8fafc', 0)
  }, [colors])

  const handleDownload = useCallback(async () => {
    if (colors.length < 2) {
      toast.error('Add at least two players.')
      return
    }
    try {
      const blob = await generatePdf(colors, settings.sizeMm)
      downloadBlob(blob, 'turn-order-markers.pdf')
    } catch {
      toast.error('Could not generate the PDF.')
    }
  }, [colors, settings.sizeMm])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="players">Number of players</Label>
          <Select value={String(settings.players)} onValueChange={updatePlayers}>
            <SelectTrigger id="players" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} players</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="size">Marker size (mm)</Label>
          <Input
            id="size"
            type="number"
            min={15}
            max={50}
            value={settings.sizeMm}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10)
              if (!Number.isNaN(v) && v >= 15 && v <= 50) set({ sizeMm: v })
            }}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Player colors</Label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {colors.map((color, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-sm font-medium">{i + 1}</span>
              <Input
                type="color"
                value={color}
                onChange={(e) => updateColor(i, e.target.value)}
                className="min-h-11 h-11 w-full cursor-pointer p-1"
                aria-label={`Color for player ${i + 1}`}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-center rounded-lg border bg-background p-4">
        <canvas ref={previewRef} className="h-auto w-full max-w-sm" />
      </div>
      <Button onClick={handleDownload} className="min-h-11 w-full sm:w-auto">
        Download PDF
      </Button>
    </div>
  )
}
