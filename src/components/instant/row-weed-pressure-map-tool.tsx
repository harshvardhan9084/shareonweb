'use client'

// Weed Pressure Map — turns per-section weed observations into a color-coded
// heatmap on canvas with CSV export and printable PDF. All rendering and
// export logic runs on this device; nothing is sent anywhere.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { length: 500, width: 500, crop: 'Corn', grid: 5 }

const LEVELS = ['low', 'medium', 'high'] as const
type Level = (typeof LEVELS)[number]

const LEVEL_COLORS: Record<Level, string> = {
  low: '#22c55e',
  medium: '#eab308',
  high: '#ef4444',
}

const LEVEL_LABELS: Record<Level, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export function RowWeedPressureMapTool() {
  const [settings, set] = useToolSettings('row-weed-pressure-map', DEFAULTS)
  const [grid, setGrid] = useState<Level[]>(Array(settings.grid * settings.grid).fill('low'))
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const gridSize = settings.grid
  const totalCells = gridSize * gridSize

  const cycleLevel = useCallback((index: number) => {
    setGrid((prev) => {
      const next = [...prev]
      const currentIdx = LEVELS.indexOf(next[index])
      next[index] = LEVELS[(currentIdx + 1) % LEVELS.length]
      return next
    })
  }, [])

  const counts = useMemo(() => {
    const c = { low: 0, medium: 0, high: 0 }
    grid.forEach((level) => c[level]++)
    return c
  }, [grid])

  const percentages = useMemo(() => {
    const p = { low: 0, medium: 0, high: 0 }
    ;(Object.keys(counts) as Level[]).forEach((level) => {
      p[level] = (counts[level] / totalCells) * 100
    })
    return p
  }, [counts, totalCells])

  const drawMap = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cellSize = 40
    canvas.width = gridSize * cellSize + 2
    canvas.height = gridSize * cellSize + 2
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    grid.forEach((level, i) => {
      const row = Math.floor(i / gridSize)
      const col = i % gridSize
      ctx.fillStyle = LEVEL_COLORS[level]
      ctx.fillRect(col * cellSize + 1, row * cellSize + 1, cellSize - 2, cellSize - 2)
      ctx.strokeStyle = '#ddd'
      ctx.strokeRect(col * cellSize + 1, row * cellSize + 1, cellSize - 2, cellSize - 2)
    })
  }, [grid, gridSize])

  const exportCSV = useCallback(() => {
    if (!totalCells) return
    const rows = [['section', 'row', 'col', 'level', 'crop']]
    grid.forEach((level, i) => {
      const row = Math.floor(i / gridSize) + 1
      const col = (i % gridSize) + 1
      rows.push([`${row}-${col}`, String(row), String(col), level, settings.crop])
    })
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename(`${settings.crop}-weed-pressure-${gridSize}x${gridSize}.csv`))
    toast.success('CSV exported')
  }, [grid, gridSize, settings.crop, totalCells])

  const printPDF = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL('image/png')
    const win = window.open('', '_blank')
    if (!win) {
      toast.error('Pop-up blocked. Allow pop-ups to print.')
      return
    }
    const areaPerCell = (settings.length * settings.width) / totalCells
    const summaryHtml = (Object.keys(counts) as Level[])
      .map((level) => {
        const cells = counts[level]
        const area = cells * areaPerCell
        return `<tr><td>${LEVEL_LABELS[level]}</td><td>${cells}</td><td>${percentages[level].toFixed(1)}%</td><td>${area.toFixed(1)} sq ft</td></tr>`
      })
      .join('')
    win.document.write(`
      <html>
        <head><title>Weed Pressure Map — ${settings.crop}</title></head>
        <body style="font-family:Arial,sans-serif;padding:24px;">
          <h1 style="font-size:20px;">Weed Pressure Map — ${settings.crop}</h1>
          <p style="color:#555;font-size:12px;">Field: ${settings.length} ft × ${settings.width} ft | Grid: ${gridSize}×${gridSize}</p>
          <img src="${dataUrl}" style="max-width:100%;border:1px solid #ccc;" />
          <table style="border-collapse:collapse;margin-top:16px;font-size:13px;">
            <thead><tr><th style="border:1px solid #ccc;padding:6px;">Level</th><th style="border:1px solid #ccc;padding:6px;">Sections</th><th style="border:1px solid #ccc;padding:6px;">Area %</th><th style="border:1px solid #ccc;padding:6px;">Est. Area</th></tr></thead>
            <tbody>${summaryHtml}</tbody>
          </table>
          <script>window.print()</script>
        </body>
      </html>
    `)
    win.document.close()
  }, [canvasRef, counts, gridSize, percentages, settings.crop, settings.length, settings.width, totalCells])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="Your field data and observations never leave this device — the map is drawn locally with the Canvas API." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="field-length">Field length (ft)</Label>
          <Input
            id="field-length"
            type="number"
            min="1"
            value={settings.length}
            onChange={(e) => set({ length: Math.max(1, Number(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="field-width">Field width (ft)</Label>
          <Input
            id="field-width"
            type="number"
            min="1"
            value={settings.width}
            onChange={(e) => set({ width: Math.max(1, Number(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="crop-type">Crop type</Label>
          <Select value={settings.crop} onValueChange={(v) => set({ crop: v })}>
            <SelectTrigger id="crop-type" className="min-h-11">
              <span>{settings.crop}</span>
            </SelectTrigger>
            <SelectContent>
              {['Corn', 'Soybeans', 'Wheat', 'Cotton', 'Rice', 'Other'].map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="grid-size">Grid resolution</Label>
          <Select
            value={String(gridSize)}
            onValueChange={(v) => {
              const n = Number(v)
              set({ grid: n })
              setGrid(Array(n * n).fill('low'))
            }}
          >
            <SelectTrigger id="grid-size" className="min-h-11">
              <span>{gridSize} × {gridSize}</span>
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 5, 6, 7, 8].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} × {n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Scouting Grid</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-sm bg-green-500" /> Low</span>
            <span className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-sm bg-yellow-500" /> Medium</span>
            <span className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded-sm bg-red-500" /> High</span>
            <span className="ml-auto">Click a cell to cycle its level</span>
          </div>
          <div className="flex justify-center">
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${gridSize}, 44px)` }}>
              {grid.map((level, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Section ${Math.floor(i / gridSize) + 1}-${(i % gridSize) + 1}: ${LEVEL_LABELS[level]} weed pressure`}
                  onClick={() => cycleLevel(i)}
                  className="h-11 w-11 rounded border border-border text-xs font-medium text-white transition hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  style={{ backgroundColor: LEVEL_COLORS[level] }}
                >
                  {LEVEL_LABELS[level][0]}
                </button>
              ))}
            </div>
          </div>
          <canvas ref={canvasRef} className="mx-auto hidden max-w-full border border-border" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            {(Object.keys(counts) as Level[]).map((level) => (
              <Badge key={level} variant="secondary" className="gap-2 px-3 py-2 text-sm">
                <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: LEVEL_COLORS[level] }} />
                {LEVEL_LABELS[level]}: {counts[level]} sections ({percentages[level].toFixed(1)}%)
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button onClick={exportCSV} className="min-h-11">Export CSV</Button>
        <Button variant="outline" onClick={printPDF} className="min-h-11">Print / PDF</Button>
        <Button variant="ghost" onClick={() => { setGrid(Array(totalCells).fill('low')) }} className="min-h-11">Reset Grid</Button>
      </div>
    </div>
  )
}
