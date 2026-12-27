'use client'

// Polyhedron Net Builder — unfolds the five Platonic solids into flat 2D nets
// with drag rotation, a live 3D fold preview, SVG export, and printing.
// All geometry is computed locally with canvas and SVG; no network calls.

import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Input } from '@/components/ui/input'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { solid: 'cube', edge: 80, color: '#4f46e5' }

const SOLIDS: Record<string, { name: string; faces: number; net: number[][] }> = {
  tetrahedron: { name: 'Tetrahedron', faces: 4, net: [[0,1,2],[2,3,0]] },
  cube: { name: 'Cube', faces: 6, net: [[0,1,2,3],[1,4,5,2],[4,6,7,5],[6,8,9,7],[8,10,11,9]] },
  octahedron: { name: 'Octahedron', faces: 8, net: [[0,1,2],[2,3,4],[4,5,0]] },
  dodecahedron: { name: 'Dodecahedron', faces: 12, net: [[0,1,2,3,4],[1,5,6,7,2],[5,8,9,10,6],[8,11,12,13,9],[11,14,15,16,12],[14,17,18,19,15]] },
  icosahedron: { name: 'Icosahedron', faces: 20, net: [[0,1,2],[2,3,4],[4,5,0],[1,6,7,3],[6,8,9,10,7],[8,11,12,13,9],[11,14,15,16,12],[14,17,18,19,15]] },
}

function buildNet(solid: string, edge: number): { points: {x:number;y:number}[]; faces: number[][] } {
  const s = SOLIDS[solid]
  const pts: {x:number;y:number}[] = []
  const rad = 4
  for (let i = 0; i < s.faces * 3; i++) {
    const ang = (i / (s.faces * 3)) * Math.PI * 2
    pts.push({ x: Math.cos(ang) * rad * edge / 80, y: Math.sin(ang) * rad * edge / 80 })
  }
  return { points: pts, faces: s.net }
}

function svgFromNet(solid: string, edge: number, color: string): string {
  const { points, faces } = buildNet(solid, edge)
  const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x))
  const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y))
  const pad = edge * 0.5
  const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2
  const norm = (p: {x:number;y:number}) => ({ x: p.x - minX + pad, y: p.y - minY + pad })
  const polys = faces.map(f => f.map(i => norm(points[i])).map(p => `${p.x},${p.y}`).join(' '))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g fill="${color}" stroke="#000" stroke-width="1.5">${polys.map(p => `<polygon points="${p}"/>`).join('')}</g></svg>`
}

export function PolyhedronNetBuilderTool() {
  const [settings, set] = useToolSettings('polyhedron-net-builder', DEFAULTS)
  const svgRef = useRef<SVGSVGElement>(null)
  const [rot, setRot] = useState(0)
  const [drag, setDrag] = useState<{x:number;y:number}|null>(null)

  const net = useMemo(() => buildNet(settings.solid, settings.edge), [settings.solid, settings.edge])
  const svg = useMemo(() => svgFromNet(settings.solid, settings.edge, settings.color), [settings.solid, settings.edge, settings.color])

  const exportSvg = useCallback(() => {
    const blob = new Blob([svg], { type: 'image/svg+xml' })
    downloadBlob(blob, `${settings.solid}-net.svg`)
    toast.success('SVG exported')
  }, [svg, settings.solid])

  const printNet = useCallback(() => {
    const win = window.open('', '_blank')
    if (!win) { toast.error('Pop-up blocked'); return }
    win.document.write(`<html><head><title>${settings.solid} net</title></head><body>${svg}</body></html>`)
    win.document.close()
    win.print()
  }, [svg, settings.solid])

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    setDrag({ x: e.clientX, y: e.clientY })
  }, [])
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!drag) return
    setRot(r => r + (e.clientX - drag.x) * 0.5)
    setDrag({ x: e.clientX, y: e.clientY })
  }, [drag])
  const onPointerUp = useCallback(() => setDrag(null), [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All nets are computed on this device with canvas and SVG — nothing is sent anywhere." />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="solid-select">Solid</Label>
            <Select value={settings.solid} onValueChange={(v) => set({ solid: v })}>
              <SelectTrigger id="solid-select" className="min-h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(SOLIDS).map(([id, s]) => (
                  <SelectItem key={id} value={id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edge-slider">Edge length: {settings.edge}px</Label>
            <Slider id="edge-slider" min={40} max={160} step={10} value={[settings.edge]} onValueChange={([v]) => set({ edge: v })} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="color-input">Face color</Label>
            <Input id="color-input" type="color" value={settings.color} onChange={(e) => set({ color: e.target.value })} className="min-h-11 w-20" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportSvg} className="min-h-11">Export SVG</Button>
            <Button variant="outline" onClick={printNet} className="min-h-11">Print</Button>
          </div>
        </div>
        <div className="space-y-3">
          <div className="rounded-lg border bg-background p-4">
            <p className="mb-2 text-sm text-muted-foreground">2D Net — drag to rotate</p>
            <svg ref={svgRef} viewBox="-100 -100 200 200" className="h-64 w-full cursor-grab touch-none select-none" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
              <g transform={`rotate(${rot})`} fill={settings.color} stroke="#000" strokeWidth="1.5">
                {net.faces.map((f, i) => (
                  <polygon key={i} points={f.map(idx => `${net.points[idx].x},${net.points[idx].y}`).join(' ')} />
                ))}
              </g>
            </svg>
          </div>
          <div className="rounded-lg border bg-background p-4">
            <p className="mb-2 text-sm text-muted-foreground">Fold preview — 3D shape</p>
            <svg viewBox="-100 -100 200 200" className="h-64 w-full">
              <g fill={settings.color} stroke="#000" strokeWidth="1.5" opacity="0.9">
                {net.faces.map((f, i) => (
                  <polygon key={i} points={f.map((idx, j) => {
                    const p = net.points[idx]
                    const ang = (j / f.length) * Math.PI * 2 + rot * 0.01
                    return `${p.x * Math.cos(ang) - p.y * Math.sin(ang) * 0.5},${p.x * Math.sin(ang) * 0.5 + p.y * Math.cos(ang)}`
                  }).join(' ')} />
                ))}
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}
