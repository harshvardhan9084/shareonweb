'use client'

// Garden Layout Planner — draw a garden bed grid, place plants from a
// catalog, and see spacing warnings instantly. All canvas work happens
// in this tab, so nothing leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rows: 6, cols: 8 }

const PLANTS = [
  { id: 'tomato', name: 'Tomato', spacing: 45 },
  { id: 'pepper', name: 'Pepper', spacing: 40 },
  { id: 'carrot', name: 'Carrot', spacing: 10 },
  { id: 'lettuce', name: 'Lettuce', spacing: 20 },
  { id: 'basil', name: 'Basil', spacing: 25 },
  { id: 'zucchini', name: 'Zucchini', spacing: 60 },
  { id: 'onion', name: 'Onion', spacing: 12 },
  { id: 'cucumber', name: 'Cucumber', spacing: 50 },
]

export function GardenLayoutPlannerTool() {
  const [settings, set] = useToolSettings('garden-layout-planner', DEFAULTS)
  const [cells, setCells] = useState<Record<number, string>>({})
  const [selectedPlant, setSelectedPlant] = useState('tomato')

  const rows = Math.max(1, Math.min(20, settings.rows || 6))
  const cols = Math.max(1, Math.min(20, settings.cols || 8))
  const total = rows * cols

  const plantById = useMemo(() => {
    const map: Record<string, (typeof PLANTS)[number]> = {}
    for (const p of PLANTS) map[p.id] = p
    return map
  }, [])

  const toggleCell = useCallback((index: number) => {
    setCells(prev => {
      const next = { ...prev }
      if (next[index] === selectedPlant) delete next[index]
      else next[index] = selectedPlant
      return next
    })
  }, [selectedPlant])

  const spacingWarnings = useMemo(() => {
    const warnings = new Set<number>()
    const overrides = new Set<number>()
    const placed = Object.entries(cells).map(([idx, id]) => ({
      idx: Number(idx),
      plant: plantById[id],
    })).filter(x => x.plant)
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        const a = placed[i]
        const b = placed[j]
        const ax = a.idx % cols
        const ay = Math.floor(a.idx / cols)
        const bx = b.idx % cols
        const by = Math.floor(b.idx / cols)
        const dist = Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2)
        const needed = Math.max(a.plant.spacing, b.plant.spacing) / 10
        if (dist < needed) {
          warnings.add(a.idx)
          warnings.add(b.idx)
          if (needed > 1) {
            overrides.add(a.idx)
            overrides.add(b.idx)
          }
        }
      }
    }
    return { warnings, overrides }
  }, [cells, cols, plantById])

  const exportPNG = useCallback(() => {
    const cellSize = 40
    const pad = 40
    const canvas = document.createElement('canvas')
    canvas.width = cols * cellSize + pad * 2
    canvas.height = rows * cellSize + pad * 2 + 30
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#cccccc'
    ctx.lineWidth = 1
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath()
      ctx.moveTo(pad, pad + r * cellSize)
      ctx.lineTo(pad + cols * cellSize, pad + r * cellSize)
      ctx.stroke()
    }
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath()
      ctx.moveTo(pad + c * cellSize, pad)
      ctx.lineTo(pad + c * cellSize, pad + rows * cellSize)
      ctx.stroke()
    }
    for (const [idxStr, plantId] of Object.entries(cells)) {
      const idx = Number(idxStr)
      const plant = plantById[plantId]
      if (!plant) continue
      const x = pad + (idx % cols) * cellSize
      const y = pad + Math.floor(idx / cols) * cellSize
      ctx.fillStyle = '#4ade80'
      ctx.beginPath()
      ctx.arc(x + cellSize / 2, y + cellSize / 2, 12, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#166534'
      ctx.font = '10px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(plant.name.slice(0, 8), x + cellSize / 2, y + cellSize / 2 + 3)
    }
    ctx.fillStyle = '#000'
    ctx.font = '12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Garden Layout', canvas.width / 2, canvas.height - 10)
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'garden-layout.png')
    })
  }, [cells, cols, rows, plantById])

  const exportKey = useCallback(() => {
    const lines = ['Plant Key']
    const used = new Set<string>()
    for (const id of Object.values(cells)) {
      if (!used.has(id)) {
        used.add(id)
        const plant = plantById[id]
        if (plant) lines.push(`${plant.name} — spacing ${plant.spacing} cm`)
      }
    }
    if (used.size === 0) {
      toast.error('Place at least one plant first.')
      return
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'plant-key.txt')
  }, [cells, plantById])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="rows">Rows</Label>
          <Input
            id="rows"
            type="number"
            min={1}
            max={20}
            value={settings.rows}
            onChange={e => set({ rows: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cols">Columns</Label>
          <Input
            id="cols"
            type="number"
            min={1}
            max={20}
            value={settings.cols}
            onChange={e => set({ cols: Number(e.target.value) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label>Plant</Label>
          <Select value={selectedPlant} onValueChange={setSelectedPlant}>
            <SelectTrigger id="plant" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLANTS.map(p => (
                <SelectItem key={p.id} value={p.id}>{p.name} ({p.spacing}cm)</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div
        className="grid gap-1 rounded-lg border border-border bg-background p-2"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        role="grid"
        aria-label="Garden bed grid"
      >
        {Array.from({ length: total }, (_, i) => {
          const plantId = cells[i]
          const plant = plantId ? plantById[plantId] : null
          const warn = spacingWarnings.warnings.has(i)
          const override = spacingWarnings.overrides.has(i)
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggleCell(i)}
              className={`min-h-11 rounded-md border text-xs font-medium transition-colors ${
                plant
                  ? override
                    ? 'border-red-500 bg-red-100 text-red-800'
                    : warn
                      ? 'border-amber-500 bg-amber-100 text-amber-800'
                      : 'border-green-500 bg-green-100 text-green-800'
                  : 'border-border bg-background text-muted-foreground hover:bg-accent'
              }`}
              aria-label={plant ? `${plant.name} at row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}` : `Empty cell at row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}`}
            >
              {plant ? plant.name : ''}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportPNG} className="min-h-11">Export PNG</Button>
        <Button onClick={exportKey} variant="outline" className="min-h-11">Export Plant Key</Button>
        <Button onClick={() => setCells({})} variant="ghost" className="min-h-11">Clear All</Button>
      </div>
      {spacingWarnings.warnings.size > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Spacing warnings</p>
          <p>Yellow cells are too close to a neighbor. Red cells need more room than the grid resolution allows — increase grid size or use a different plant.</p>
        </div>
      )}
    </div>
  )
}
