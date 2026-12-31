'use client'

// Home Workout Space Planner — plan a room layout for workout equipment,
// drag items around with collision warnings, and export an SVG floor plan.
// All layout math happens in the browser; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { width: 120, depth: 96, unit: 'in', items: ['mat', 'bench', 'rack', 'bike'] }

const EQUIP = {
  mat: { label: 'Yoga Mat', w: 24, h: 68, color: '#a3e635' },
  bench: { label: 'Bench', w: 48, h: 18, color: '#fbbf24' },
  rack: { label: 'Rack', w: 48, h: 48, color: '#94a3b8' },
  bike: { label: 'Bike', w: 24, h: 48, color: '#22d3ee' },
}

type ItemKey = keyof typeof EQUIP

interface Pos { x: number; y: number }

function toPx(val: number, unit: string) {
  return unit === 'ft' ? val * 12 : val
}

function toLabel(val: number, unit: string) {
  return unit === 'ft' ? `${val} ft` : `${val} in`
}

export function HomeWorkoutSpacePlannerTool() {
  const [settings, set] = useToolSettings('home-workout-space-planner', DEFAULTS)
  const [positions, setPositions] = useState<Record<ItemKey, Pos>>({
    mat: { x: 12, y: 12 },
    bench: { x: 64, y: 12 },
    rack: { x: 64, y: 68 },
    bike: { x: 12, y: 68 },
  })
  const [dragKey, setDragKey] = useState<ItemKey | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const roomW = toPx(settings.width, settings.unit)
  const roomH = toPx(settings.depth, settings.unit)

  const hasCollision = useCallback(
    (key: ItemKey, pos: Pos, ignore?: ItemKey): boolean => {
      const a = EQUIP[key]
      if (pos.x < 0 || pos.y < 0 || pos.x + a.w > roomW || pos.y + a.h > roomH) return true
      return settings.items.some((k) => {
        if (k === key || k === ignore) return false
        const b = EQUIP[k as ItemKey]
        const p = positions[k as ItemKey]
        return pos.x < p.x + b.w && pos.x + a.w > p.x && pos.y < p.y + b.h && pos.y + a.h > p.y
      })
    },
    [positions, settings.items, roomW, roomH]
  )

  const handleDragStart = (key: ItemKey) => setDragKey(key)

  const handleDrag = (key: ItemKey, e: React.PointerEvent) => {
    if (dragKey !== key) return
    const rect = e.currentTarget.getBoundingClientRect()
    const scale = rect.width / EQUIP[key].w
    const x = Math.round((e.clientX - rect.left) / scale / 4) * 4
    const y = Math.round((e.clientY - rect.top) / scale / 4) * 4
    setPositions((prev) => ({ ...prev, [key]: { x, y } }))
  }

  const toggleItem = (key: ItemKey) => {
    set({ items: settings.items.includes(key) ? settings.items.filter((k) => k !== key) : [...settings.items, key] })
  }

  const exportSvg = useCallback(() => {
    if (!svgRef.current) return
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    const svg = new XMLSerializer().serializeToString(clone)
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'workout-space-plan.svg')
    toast.success('SVG floor plan downloaded')
  }, [])

  const activeItems = settings.items.filter((k) => EQUIP[k as ItemKey]) as ItemKey[]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All layout math runs in this browser tab — your room and equipment choices never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="room-width">Room Width</Label>
          <div className="flex gap-2">
            <Input
              id="room-width"
              type="number"
              min={1}
              value={settings.width}
              onChange={(e) => set({ width: Math.max(1, Number(e.target.value) || 1) })}
              className="min-h-11"
            />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger id="unit-select" className="min-h-11 w-24">
                <span>{settings.unit}</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="room-depth">Room Depth</Label>
          <Input
            id="room-depth"
            type="number"
            min={1}
            value={settings.depth}
            onChange={(e) => set({ depth: Math.max(1, Number(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {(Object.keys(EQUIP) as ItemKey[]).map((key) => (
          <label key={key} className="flex items-center gap-2 text-sm">
            <Switch checked={settings.items.includes(key)} onCheckedChange={() => toggleItem(key)} />
            {EQUIP[key].label}
          </label>
        ))}
      </div>

      <div className="overflow-auto rounded-lg border bg-background">
        <svg ref={svgRef} viewBox={`0 0 ${roomW} ${roomH}`} className="min-w-[280px]" style={{ width: '100%', height: 'auto' }}>
          <rect x={0} y={0} width={roomW} height={roomH} fill="#f8fafc" stroke="#94a3b8" strokeWidth={2} />
          {activeItems.map((key) => {
            const item = EQUIP[key]
            const pos = positions[key]
            const collide = hasCollision(key, pos)
            return (
              <g
                key={key}
                transform={`translate(${pos.x},${pos.y})`}
                onPointerDown={() => handleDragStart(key)}
                onPointerMove={(e) => handleDrag(key, e)}
                onPointerUp={() => setDragKey(null)}
                style={{ cursor: 'move', touchAction: 'none' }}
              >
                <rect width={item.w} height={item.h} fill={item.color} stroke={collide ? '#ef4444' : '#0f172a'} strokeWidth={collide ? 3 : 1.5} rx={3} />
                <text x={item.w / 2} y={item.h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={Math.min(10, item.h / 4)} fill="#0f172a">
                  {item.label}
                </text>
                {collide && (
                  <text x={item.w / 2} y={item.h + 12} textAnchor="middle" fontSize={9} fill="#ef4444">
                    Collision
                  </text>
                )}
              </g>
            )
          })}
          <text x={roomW - 4} y={roomH - 4} textAnchor="end" fontSize={10} fill="#64748b">
            {toLabel(settings.width, settings.unit)} × {toLabel(settings.depth, settings.unit)}
          </text>
        </svg>
      </div>

      <Button onClick={exportSvg} className="min-h-11 w-full sm:w-auto">
        Download SVG Floor Plan
      </Button>
    </div>
  )
}
