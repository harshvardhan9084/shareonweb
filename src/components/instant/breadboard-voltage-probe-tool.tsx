'use client'

// Breadboard Voltage Probe — build a simple circuit on a virtual breadboard,
// see node voltages, and export a labeled diagram. All computation and drawing
// happens in this tab via Canvas and plain JavaScript.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'

const DEFAULTS = { component: 'resistor', animate: true }

const COMPONENTS = [
  { id: 'resistor', label: 'Resistor', color: '#f59e0b' },
  { id: 'led', label: 'LED', color: '#ef4444' },
  { id: 'capacitor', label: 'Capacitor', color: '#3b82f6' },
  { id: 'switch', label: 'Switch', color: '#10b981' },
]

const GRID = 8
const CELL = 44
const SUPPLY = 5
const SAFE_MAX = 3.3

function voltageFor(node: number, switchOn: boolean): number {
  if (node === 0) return SUPPLY
  if (node === GRID - 1) return 0
  const drop = (SUPPLY / (GRID - 1)) * node
  return switchOn ? drop : 0
}

export function BreadboardVoltageProbeTool() {
  const [settings, set] = useToolSettings('breadboard-voltage-probe', DEFAULTS)
  const [grid, setGrid] = useState<Array<{ comp: string; node: number } | null>>(Array(GRID * GRID).fill(null))
  const [switchOn, setSwitchOn] = useState(false)
  const [wires, setWires] = useState<Array<[number, number]>>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const place = useCallback((index: number) => {
    setGrid(prev => {
      const next = [...prev]
      next[index] = { comp: settings.component, node: index % GRID }
      return next
    })
  }, [settings.component])

  const clear = useCallback(() => {
    setGrid(Array(GRID * GRID).fill(null))
    setWires([])
    setSwitchOn(false)
  }, [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = c * CELL
        const y = r * CELL
        const item = grid[r * GRID + c]
        ctx.strokeStyle = '#e2e8f0'
        ctx.strokeRect(x, y, CELL, CELL)
        if (item) {
          const comp = COMPONENTS.find(p => p.id === item.comp)
          ctx.fillStyle = comp?.color ?? '#94a3b8'
          ctx.fillRect(x + 4, y + 4, CELL - 8, CELL - 8)
          ctx.fillStyle = '#fff'
          ctx.font = '10px sans-serif'
          ctx.fillText(comp?.label ?? '', x + 8, y + 24)
          const v = voltageFor(item.node, switchOn)
          const unsafe = v > SAFE_MAX
          ctx.fillStyle = unsafe ? '#dc2626' : '#16a34a'
          ctx.fillText(v.toFixed(2) + 'V', x + 8, y + 40)
        }
      }
    }

    for (const [a, b] of wires) {
      const ax = (a % GRID) * CELL + CELL / 2
      const ay = Math.floor(a / GRID) * CELL + CELL / 2
      const bx = (b % GRID) * CELL + CELL / 2
      const by = Math.floor(b / GRID) * CELL + CELL / 2
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(bx, by)
      ctx.strokeStyle = '#64748b'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  }, [grid, wires, switchOn])

  const exportPng = useCallback(() => {
    draw()
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(blob => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = safeFilename('breadboard-voltage-probe.png', 'breadboard.png')
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Diagram downloaded.')
    })
  }, [draw])

  const addWire = useCallback(() => {
    const occupied = grid.map((g, i) => (g ? i : -1)).filter(i => i >= 0)
    if (occupied.length < 2) {
      toast.error('Place at least two components first.')
      return
    }
    const a = occupied[occupied.length - 2]
    const b = occupied[occupied.length - 1]
    setWires(prev => [...prev, [a, b] as [number, number]])
  }, [grid])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Circuit simulation and drawing happen entirely in this tab. Nothing is sent anywhere." />
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="component-select">Component</Label>
          <Select value={settings.component} onValueChange={(v) => set({ component: v })}>
            <SelectTrigger id="component-select" className="min-h-11 w-44">
              <SelectValue placeholder="Choose component" />
            </SelectTrigger>
            <SelectContent>
              {COMPONENTS.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 pb-1">
          <Switch id="animate-switch" checked={settings.animate} onCheckedChange={(v) => set({ animate: v })} />
          <Label htmlFor="animate-switch">Animate LED</Label>
        </div>
        <Button onClick={clear} variant="outline" className="min-h-11">Clear</Button>
        <Button onClick={addWire} variant="outline" className="min-h-11">Wire last two</Button>
        <Button onClick={exportPng} className="min-h-11">Export PNG</Button>
      </div>

      <div className="flex flex-wrap gap-4">
        <div className="flex flex-wrap gap-2">
          {COMPONENTS.map(c => (
            <Badge key={c.id} variant="outline" className="min-h-11 px-4 py-3">{c.label}</Badge>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Switch id="switch-on" checked={switchOn} onCheckedChange={setSwitchOn} />
          <Label htmlFor="switch-on">Switch ON</Label>
        </div>
      </div>

      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          width={GRID * CELL}
          height={GRID * CELL}
          className="border border-border rounded-md bg-background"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const x = Math.floor((e.clientX - rect.left) / CELL)
            const y = Math.floor((e.clientY - rect.top) / CELL)
            if (x >= 0 && x < GRID && y >= 0 && y < GRID) place(y * GRID + x)
          }}
        />
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            const canvas = canvasRef.current
            if (!canvas) return
            canvas.toBlob(blob => {
              if (!blob) {
                toast.error('Could not create image.')
                return
              }
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = safeFilename('breadboard-voltage-probe.png', 'breadboard.png')
              a.click()
              URL.revokeObjectURL(url)
              toast.success('Diagram downloaded.')
            })
          }}
        >
          Download PNG
        </Button>
      </div>
    </div>
  )
}
