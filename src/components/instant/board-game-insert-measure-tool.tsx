'use client'

// Insert Box Measurer — plans a 2D top-down stacking layout for board game
// components and calculates the minimum insert depth. Runs fully on-device.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash2, Download } from 'lucide-react'
import { downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  length: '280',
  width: '280',
  height: '70',
  layerThickness: '6',
}

type Component = { id: number; kind: 'cards' | 'tokens' | 'boards'; count: number; w: number; h: number; thickness: number }

type PlanItem = { name: string; w: number; h: number }

type PlanLayer = { items: PlanItem[]; areaUsed: number; areaTotal: number }

type Plan = { layers: PlanLayer[]; totalThickness: number; crowded: boolean }

export function BoardGameInsertMeasureTool() {
  const [settings, set] = useToolSettings('board-game-insert-measure', DEFAULTS)
  const [components, setComponents] = useState<Component[]>([
    { id: 1, kind: 'cards', count: 40, w: 63, h: 88, thickness: 2 },
    { id: 2, kind: 'tokens', count: 20, w: 25, h: 25, thickness: 3 },
  ])
  const [selectedKind, setSelectedKind] = useState<Component['kind']>('cards')
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const addComponent = useCallback(() => {
    const id = Date.now()
    setComponents((prev) => [
      ...prev,
      { id, kind: selectedKind, count: 10, w: 50, h: 50, thickness: 2 },
    ])
  }, [selectedKind])

  const updateComponent = useCallback((id: number, patch: Partial<Component>) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
  }, [])

  const removeComponent = useCallback((id: number) => {
    setComponents((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const boxLength = parseFloat(settings.length) || 0
  const boxWidth = parseFloat(settings.width) || 0
  const boxHeight = parseFloat(settings.height) || 0
  const layerThickness = parseFloat(settings.layerThickness) || 0

  const plan = useMemo<Plan | null>(() => {
    if (boxLength <= 0 || boxWidth <= 0 || layerThickness <= 0) return null
    const layers: PlanLayer[] = []
    let currentLayer: PlanItem[] = []
    let usedArea = 0
    const totalArea = boxLength * boxWidth

    const addToLayer = (name: string, w: number, h: number, count: number) => {
      if (w <= 0 || h <= 0 || count <= 0) return
      const itemArea = w * h
      for (let i = 0; i < count; i++) {
        if (usedArea + itemArea > totalArea && currentLayer.length > 0) {
          layers.push({ items: currentLayer, areaUsed: usedArea, areaTotal: totalArea })
          currentLayer = []
          usedArea = 0
        }
        currentLayer.push({ name, w, h })
        usedArea += itemArea
      }
    }

    components.forEach((c) => {
      const name = c.kind === 'cards' ? 'Cards' : c.kind === 'tokens' ? 'Tokens' : 'Boards'
      addToLayer(name, c.w, c.h, c.count)
    })

    if (currentLayer.length > 0) {
      layers.push({ items: currentLayer, areaUsed: usedArea, areaTotal: totalArea })
    }

    const maxThickness = Math.max(...components.map((c) => c.thickness), 0)
    const totalThickness = layers.length * layerThickness + maxThickness
    const crowded = layers.some((l) => l.areaUsed / l.areaTotal > 0.9)
    return { layers, totalThickness, crowded }
  }, [components, boxLength, boxWidth, layerThickness])

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !plan) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const scale = Math.min(260 / boxLength, 260 / boxWidth)
    canvas.width = 280
    canvas.height = 280
    ctx.clearRect(0, 0, 280, 280)
    ctx.strokeStyle = '#666'
    ctx.lineWidth = 1
    ctx.strokeRect(10, 10, boxLength * scale, boxWidth * scale)
    const colors = ['#fbbf24', '#60a5fa', '#34d399', '#f472b6', '#a78bfa']
    plan.layers.forEach((layer, layerIdx) => {
      let x = 10
      let y = 10
      const color = colors[layerIdx % colors.length]
      layer.items.forEach((item) => {
        const w = item.w * scale
        const h = item.h * scale
        if (x + w > 10 + boxLength * scale) {
          x = 10
          y += h
        }
        ctx.fillStyle = color
        ctx.fillRect(x, y, w, h)
        ctx.strokeRect(x, y, w, h)
        x += w
      })
    })
  }, [plan, boxLength, boxWidth])

  const downloadTxt = useCallback(() => {
    if (!plan) {
      toast.error('Enter valid box dimensions first.')
      return
    }
    const lines = [
      'Insert Box Measurer - Layout Guide',
      `Box: ${boxLength} x ${boxWidth} x ${boxHeight} mm`,
      `Layer thickness: ${layerThickness} mm`,
      `Total insert depth needed: ${plan.totalThickness} mm`,
      plan.crowded ? 'Warning: some layers are overcrowded - add more layers.' : '',
      '',
      `Layers: ${plan.layers.length}`,
      ...plan.layers.flatMap((l, i) => [
        `Layer ${i + 1} (${Math.round((l.areaUsed / l.areaTotal) * 100)}% full):`,
        ...l.items.map((item) => `  - ${item.name}: ${item.w} x ${item.h} mm`),
      ]),
    ].filter(Boolean).join('\n')
    const blob = new Blob([lines], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('insert-layout-guide', 'txt'))
  }, [plan, boxLength, boxWidth, boxHeight, layerThickness])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(['length', 'width', 'height'] as const).map((dim) => (
          <div key={dim} className="space-y-2">
            <Label htmlFor={dim}>Internal {dim} (mm)</Label>
            <Input
              id={dim}
              type="number"
              min="1"
              value={settings[dim]}
              onChange={(e) => set({ [dim]: e.target.value })}
              className="min-h-11"
            />
          </div>
        ))}
        <div className="space-y-2">
          <Label htmlFor="layer">Layer thickness (mm)</Label>
          <Input
            id="layer"
            type="number"
            min="1"
            value={settings.layerThickness}
            onChange={(e) => set({ layerThickness: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-2 flex-1 min-w-[150px]">
            <Label htmlFor="kind-select">Component type</Label>
            <Select value={selectedKind} onValueChange={(v) => setSelectedKind(v as Component['kind'])}>
              <SelectTrigger id="kind-select" className="min-h-11 w-full">
                <span>{selectedKind}</span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cards">Cards</SelectItem>
                <SelectItem value="tokens">Tokens</SelectItem>
                <SelectItem value="boards">Boards</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={addComponent} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add
          </Button>
        </div>

        {components.map((c) => (
          <div key={c.id} className="rounded-lg border border-border p-3 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{c.kind}</Badge>
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeComponent(c.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <div className="space-y-1">
                <Label htmlFor={`count-${c.id}`}>Count</Label>
                <Input
                  id={`count-${c.id}`}
                  type="number"
                  min="1"
                  value={c.count}
                  onChange={(e) => updateComponent(c.id, { count: parseInt(e.target.value) || 0 })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`w-${c.id}`}>Width (mm)</Label>
                <Input
                  id={`w-${c.id}`}
                  type="number"
                  min="1"
                  value={c.w}
                  onChange={(e) => updateComponent(c.id, { w: parseInt(e.target.value) || 0 })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`h-${c.id}`}>Length (mm)</Label>
                <Input
                  id={`h-${c.id}`}
                  type="number"
                  min="1"
                  value={c.h}
                  onChange={(e) => updateComponent(c.id, { h: parseInt(e.target.value) || 0 })}
                  className="min-h-11"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`t-${c.id}`}>Thickness (mm)</Label>
                <Input
                  id={`t-${c.id}`}
                  type="number"
                  min="1"
                  value={c.thickness}
                  onChange={(e) => updateComponent(c.id, { thickness: parseInt(e.target.value) || 0 })}
                  className="min-h-11"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {plan && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <canvas ref={canvasRef} className="rounded-lg border border-border" aria-label="2D stacking plan" />
            <div className="space-y-2">
              <p className="text-sm">
                <span className="font-medium">Layers:</span> {plan.layers.length}
              </p>
              <p className="text-sm">
                <span className="font-medium">Insert depth needed:</span> {plan.totalThickness} mm
              </p>
              {plan.crowded && (
                <p className="text-sm text-destructive">Some layers are overcrowded - consider adding more layers.</p>
              )}
              <Button onClick={downloadTxt} className="min-h-11">
                <Download className="mr-2 h-4 w-4" /> Download layout guide
              </Button>
            </div>
          </div>
          <Button variant="outline" className="min-h-11" onClick={drawCanvas}>Redraw plan</Button>
        </div>
      )}
    </div>
  )
}
