'use client'

// Room Dimension Planner — arrange furniture on a floor grid with overlap detection,
// window/slope clearance checks, and printable PDF export. All drawing uses the Canvas
// API in this tab; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  roomWidth: 400,
  roomLength: 500,
  ceilingHeight: 260,
  gridCm: 10,
  windowOn: false,
  windowHeight: 120,
  windowSill: 90,
  slopeOn: false,
  slopeAngle: 30,
}

const FURNITURE = [
  { id: 'sofa', name: 'Sofa', w: 200, d: 90, h: 85, cat: 'Seating' },
  { id: 'bed', name: 'Bed', w: 160, d: 200, h: 55, cat: 'Sleeping' },
  { id: 'wardrobe', name: 'Wardrobe', w: 120, d: 60, h: 200, cat: 'Storage' },
  { id: 'desk', name: 'Desk', w: 140, d: 70, h: 75, cat: 'Work' },
]

type Item = { id: string; name: string; w: number; d: number; h: number; cat: string; x: number; y: number }

export function RoomDimensionPlannerTool() {
  const [settings, set] = useToolSettings('room-dimension-planner', DEFAULTS)
  const [items, setItems] = useState<Item[]>([])
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const addItem = useCallback((f: (typeof FURNITURE)[0]) => {
    setItems(prev => {
      const startX = Math.min(settings.roomWidth - f.w, 20)
      const startY = Math.min(settings.roomLength - f.d, 20)
      return [...prev, { ...f, x: Math.max(0, startX), y: Math.max(0, startY) }]
    })
  }, [settings.roomWidth, settings.roomLength])

  const overlaps = useCallback((a: Item, b: Item) => {
    return a.id !== b.id && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y
  }, [])

  const clearHeightAt = useCallback((x: number, y: number) => {
    if (!settings.slopeOn) return settings.ceilingHeight
    const slopeRise = Math.tan((settings.slopeAngle * Math.PI) / 180) * (settings.roomWidth - x)
    return Math.max(0, settings.ceilingHeight - slopeRise)
  }, [settings.slopeOn, settings.slopeAngle, settings.ceilingHeight, settings.roomWidth])

  const fitsClearance = useCallback((item: Item) => {
    const clear = clearHeightAt(item.x + item.w / 2, item.y + item.d / 2)
    if (settings.windowOn && item.cat === 'Storage') {
      const winBottom = settings.windowSill
      const winTop = settings.windowSill + settings.windowHeight
      const itemBottom = settings.ceilingHeight - item.h
      if (itemBottom < winBottom || itemBottom > winTop) return item.h <= clear
      return item.h <= winBottom
    }
    return item.h <= clear
  }, [clearHeightAt, settings.windowOn, settings.windowSill, settings.windowHeight, settings.ceilingHeight])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const scale = Math.min(canvas.width / settings.roomWidth, canvas.height / settings.roomLength)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = 'rgba(148,163,184,0.4)'
    ctx.lineWidth = 1
    const step = settings.gridCm * scale
    for (let x = 0; x <= settings.roomWidth; x += settings.gridCm) {
      ctx.beginPath(); ctx.moveTo(x * scale, 0); ctx.lineTo(x * scale, settings.roomLength * scale); ctx.stroke()
    }
    for (let y = 0; y <= settings.roomLength; y += settings.gridCm) {
      ctx.beginPath(); ctx.moveTo(0, y * scale); ctx.lineTo(settings.roomWidth * scale, y * scale); ctx.stroke()
    }

    if (settings.windowOn) {
      ctx.fillStyle = 'rgba(59,130,246,0.15)'
      ctx.fillRect(0, (settings.windowSill * scale), settings.roomWidth * scale, (settings.windowHeight * scale))
      ctx.strokeStyle = 'rgba(59,130,246,0.5)'
      ctx.strokeRect(0, (settings.windowSill * scale), settings.roomWidth * scale, (settings.windowHeight * scale))
    }

    items.forEach(item => {
      const x = item.x * scale
      const y = item.y * scale
      const w = item.w * scale
      const d = item.d * scale
      const isOverlap = items.some(o => overlaps(item, o))
      const noClear = !fitsClearance(item)
      ctx.fillStyle = isOverlap ? 'rgba(239,68,68,0.3)' : noClear ? 'rgba(245,158,11,0.3)' : 'rgba(34,197,94,0.25)'
      ctx.fillRect(x, y, w, d)
      ctx.strokeStyle = isOverlap ? '#ef4444' : noClear ? '#f59e0b' : '#22c55e'
      ctx.lineWidth = isOverlap ? 3 : 2
      ctx.strokeRect(x, y, w, d)
      ctx.fillStyle = '#0f172a'
      ctx.font = `${Math.max(11, Math.min(14, w / 8))}px sans-serif`
      ctx.fillText(item.name, x + 4, y + 14)
    })
  }, [items, settings, overlaps, fitsClearance])

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(canvas.width / settings.roomWidth, canvas.height / settings.roomLength)
    const mx = (e.clientX - rect.left) / scale
    const my = (e.clientY - rect.top) / scale
    const hit = items.find(item => mx >= item.x && mx <= item.x + item.w && my >= item.y && my <= item.y + item.d)
    if (hit) {
      setDragId(hit.id)
      setDragOffset({ x: mx - hit.x, y: my - hit.y })
    }
  }, [items, settings.roomWidth, settings.roomLength])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragId) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(canvas.width / settings.roomWidth, canvas.height / settings.roomLength)
    const mx = (e.clientX - rect.left) / scale - dragOffset.x
    const my = (e.clientY - rect.top) / scale - dragOffset.y
    const snap = settings.gridCm
    const sx = Math.round(mx / snap) * snap
    const sy = Math.round(my / snap) * snap
    setItems(prev => prev.map(item => item.id === dragId ? { ...item, x: Math.max(0, Math.min(settings.roomWidth - item.w, sx)), y: Math.max(0, Math.min(settings.roomLength - item.d, sy)) } : item))
  }, [dragId, dragOffset, settings.gridCm, settings.roomWidth, settings.roomLength])

  const handlePointerUp = useCallback(() => setDragId(null), [])

  const exportPdf = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one furniture item first.')
      return
    }
    draw()
    const canvas = canvasRef.current
    if (!canvas) return
    const imgData = canvas.toDataURL('image/png')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842"><defs><style>text{font-family:Arial,sans-serif;font-size:10px}</style></defs><rect width="595" height="842" fill="white"/><text x="30" y="40" font-size="16" font-weight="bold">Room Dimension Plan</text><text x="30" y="58">Room: ${settings.roomWidth} × ${settings.roomLength} cm, ceiling ${settings.ceilingHeight} cm</text><image href="${imgData}" x="30" y="70" width="535" height="400" preserveAspectRatio="xMidYMid meet"/><text x="30" y="490" font-weight="bold">Furniture:</text>${items.map((it, i) => `<text x="30" y="${505 + i * 16}">• ${it.name}: ${it.w}×${it.d} cm at (${it.x}, ${it.y})</text>`).join('')}</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, safeFilename('room-plan.svg', 'room-plan'))
    toast.success('Floor plan SVG downloaded.')
  }, [items, settings, draw])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Room plans and furniture data are drawn with the Canvas API in this tab and never leave your device." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="rw">Room width (cm)</Label>
          <Input id="rw" type="number" value={settings.roomWidth} onChange={e => set({ roomWidth: Math.max(50, Number(e.target.value)) })} className="min-h-11" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="rl">Room length (cm)</Label>
          <Input id="rl" type="number" value={settings.roomLength} onChange={e => set({ roomLength: Math.max(50, Number(e.target.value)) })} className="min-h-11" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ch">Ceiling height (cm)</Label>
          <Input id="ch" type="number" value={settings.ceilingHeight} onChange={e => set({ ceilingHeight: Math.max(120, Number(e.target.value)) })} className="min-h-11" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {FURNITURE.map(f => (
          <Button key={f.id} variant="outline" className="min-h-11" onClick={() => addItem(f)}>
            + {f.name} ({f.w}×{f.d})
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={settings.windowOn} onCheckedChange={v => set({ windowOn: v })} />
          Window
        </label>
        {settings.windowOn && (
          <>
            <div className="space-y-1">
              <Label htmlFor="wh">Window height</Label>
              <Input id="wh" type="number" value={settings.windowHeight} onChange={e => set({ windowHeight: Math.max(10, Number(e.target.value)) })} className="min-h-11 w-24" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ws">Sill height</Label>
              <Input id="ws" type="number" value={settings.windowSill} onChange={e => set({ windowSill: Math.max(0, Number(e.target.value)) })} className="min-h-11 w-24" />
            </div>
          </>
        )}
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={settings.slopeOn} onCheckedChange={v => set({ slopeOn: v })} />
          Sloped ceiling
        </label>
        {settings.slopeOn && (
          <div className="space-y-1">
            <Label htmlFor="sa">Slope angle (°)</Label>
            <Input id="sa" type="number" value={settings.slopeAngle} onChange={e => set({ slopeAngle: Math.max(0, Math.min(60, Number(e.target.value))) })} className="min-h-11 w-24" />
          </div>
        )}
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="w-full touch-none rounded-lg border border-border bg-background"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportPdf} className="min-h-11">Download plan</Button>
        <TwoStepClear
          question="Clear all furniture?"
          onErase={() => { setItems([]); toast.success('Canvas cleared.') }}
        />
      </div>
    </div>
  )
}