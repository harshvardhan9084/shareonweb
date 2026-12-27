'use client'

// STL Viewer — load an STL mesh and inspect it with orbit controls and a
// cross-section slice plane. All parsing and rendering happens on-device
// using the Canvas API; no file ever leaves the browser.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { wireframe: false, slice: 0.5 }

type Vec3 = [number, number, number]

interface Tri { a: Vec3; b: Vec3; c: Vec3; n: Vec3 }

interface StlData { tris: Tri[]; min: Vec3; max: Vec3 }

function parseStl(buf: ArrayBuffer): StlData {
  const dv = new DataView(buf)
  const isAscii = new TextDecoder().decode(buf.slice(0, 5)).trim().toLowerCase() === 'solid'
  const tris: Tri[] = []
  if (isAscii) {
    const text = new TextDecoder().decode(buf)
    const re = /normal\s+([-\d.eE]+)\s+([-\d.eE]+)\s+([-\d.eE]+)[\s\S]*?vertex\s+([-\d.eE]+)\s+([-\d.eE]+)\s+([-\d.eE]+)[\s\S]*?vertex\s+([-\d.eE]+)\s+([-\d.eE]+)\s+([-\d.eE]+)[\s\S]*?vertex\s+([-\d.eE]+)\s+([-\d.eE]+)\s+([-\d.eE]+)/g
    let m
    while ((m = re.exec(text))) {
      const n: Vec3 = [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])]
      const a: Vec3 = [parseFloat(m[4]), parseFloat(m[5]), parseFloat(m[6])]
      const b: Vec3 = [parseFloat(m[7]), parseFloat(m[8]), parseFloat(m[9])]
      const c: Vec3 = [parseFloat(m[10]), parseFloat(m[11]), parseFloat(m[12])]
      tris.push({ a, b, c, n })
    }
  } else {
    const count = dv.getUint32(80, true)
    let off = 84
    for (let i = 0; i < count; i++) {
      const n: Vec3 = [dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)]
      off += 12
      const a: Vec3 = [dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)]
      off += 12
      const b: Vec3 = [dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)]
      off += 12
      const c: Vec3 = [dv.getFloat32(off, true), dv.getFloat32(off + 4, true), dv.getFloat32(off + 8, true)]
      off += 12
      off += 2
      tris.push({ a, b, c, n })
    }
  }
  if (!tris.length) throw new Error('No triangles found in STL file.')
  const min: Vec3 = [Infinity, Infinity, Infinity]
  const max: Vec3 = [-Infinity, -Infinity, -Infinity]
  for (const t of tris) {
    for (const v of [t.a, t.b, t.c]) {
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], v[i])
        max[i] = Math.max(max[i], v[i])
      }
    }
  }
  return { tris, min, max }
}

export function StlViewerTool() {
  const [stl, setStl] = useState<StlData | null>(null)
  const [fileName, setFileName] = useState('')
  const [settings, set] = useToolSettings('stl-viewer', DEFAULTS)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rotRef = useRef({ x: -0.6, y: 0.8, z: 0 })
  const dragRef = useRef<{ x: number; y: number } | null>(null)
  const zoomRef = useRef(1)
  const rafRef = useRef(0)

  const handleFiles = useCallback((files: File[]) => {
    const f = files[0]
    if (!f) return
    f.arrayBuffer().then((buf) => {
      try {
        const data = parseStl(buf)
        setStl(data)
        setFileName(f.name)
        zoomRef.current = 1
        rotRef.current = { x: -0.6, y: 0.8, z: 0 }
        toast.success('STL mesh loaded.')
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Invalid STL file.'
        toast.error(msg)
      }
    }).catch(() => toast.error('Could not read the file.'))
  }, [])

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !stl) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, w, h)

    const { min, max, tris } = stl
    const cx = (min[0] + max[0]) / 2
    const cy = (min[1] + max[1]) / 2
    const cz = (min[2] + max[2]) / 2
    const size = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1
    const scale = Math.min(w, h) * 0.4 / size * zoomRef.current
    const { x: rx, y: ry } = rotRef.current
    const cosX = Math.cos(rx), sinX = Math.sin(rx)
    const cosY = Math.cos(ry), sinY = Math.sin(ry)
    const sliceZ = min[2] + (max[2] - min[2]) * settings.slice

    const project = (v: Vec3): [number, number] => {
      let x = v[0] - cx
      let y = v[1] - cy
      let z = v[2] - cz
      let y2 = y * cosX - z * sinX
      let z2 = y * sinX + z * cosX
      let x2 = x * cosY + z2 * sinY
      let z3 = -x * sinY + z2 * cosY
      return [w / 2 + x2 * scale, h / 2 + y2 * scale - z3 * scale * 0.5]
    }

    ctx.lineWidth = 1
    ctx.strokeStyle = settings.wireframe ? 'rgba(100, 200, 255, 0.5)' : 'rgba(100, 200, 255, 0.15)'
    ctx.beginPath()
    for (const t of tris) {
      const p1 = project(t.a)
      const p2 = project(t.b)
      const p3 = project(t.c)
      const avgZ = (t.a[2] + t.b[2] + t.c[2]) / 3
      if (settings.slice > 0 && settings.slice < 1 && avgZ > sliceZ) continue
      ctx.moveTo(p1[0], p1[1])
      ctx.lineTo(p2[0], p2[1])
      ctx.lineTo(p3[0], p3[1])
      ctx.closePath()
    }
    ctx.stroke()

    if (settings.slice > 0 && settings.slice < 1) {
      ctx.strokeStyle = 'rgba(255, 100, 100, 0.8)'
      ctx.lineWidth = 2
      ctx.beginPath()
      const y0 = h / 2 - (max[2] - cz) * scale * 0.5
      ctx.moveTo(20, y0)
      ctx.lineTo(w - 20, y0)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255, 100, 100, 0.9)'
      ctx.font = '12px sans-serif'
      ctx.fillText(`Slice ${Math.round(settings.slice * 100)}%`, 20, y0 - 8)
    }
  }, [stl, settings])

  useEffect(() => {
    const loop = () => {
      render()
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [render])

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.x
    const dy = e.clientY - dragRef.current.y
    dragRef.current = { x: e.clientX, y: e.clientY }
    rotRef.current.y += dx * 0.01
    rotRef.current.x += dy * 0.01
    rotRef.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotRef.current.x))
  }, [])

  const onWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    zoomRef.current = Math.max(0.2, Math.min(5, zoomRef.current * (e.deltaY > 0 ? 0.95 : 1.05)))
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The STL file is parsed and rendered in this tab. Nothing is uploaded." />
      {!stl ? (
        <DropZone onFiles={handleFiles} title="Drop an STL file" hint="Binary or ASCII STL meshes" accept=".stl" multiple={false} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{fileName}</p>
              <p className="text-xs text-muted-foreground">{stl.tris.length.toLocaleString()} triangles</p>
            </div>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setStl(null); setFileName('') }}>
              Load another
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="wireframe" checked={settings.wireframe} onCheckedChange={(v) => set({ wireframe: v })} />
            <Label htmlFor="wireframe" className="text-sm">Wireframe</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="slice" className="text-sm">Slice plane</Label>
            <Slider id="slice" min={0} max={1} step={0.01} value={[settings.slice]} onValueChange={([v]) => set({ slice: v })} />
          </div>
          <canvas
            ref={canvasRef}
            className="h-[420px] w-full cursor-grab touch-none rounded-lg border border-border bg-background active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => { dragRef.current = null }}
            onWheel={onWheel}
            aria-label="3D STL mesh viewport — drag to orbit, scroll to zoom"
            role="img"
          />
          <p className="text-xs text-muted-foreground">Drag to orbit · Scroll to zoom · Slice hides triangles above the plane</p>
        </div>
      )}
    </div>
  )
}
