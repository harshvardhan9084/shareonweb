'use client'

// STL Viewer — parses binary or ASCII STL meshes and renders them as a
// rotatable 3D wireframe with an adjustable slice plane. All rendering
// happens on a <canvas> in this tab, no server involved.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Vec3 { x: number; y: number; z: number }
interface Triangle { a: Vec3; b: Vec3; c: Vec3 }

function parseAscii(text: string): Triangle[] {
  const tris: Triangle[] = []
  const re = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g
  let m: RegExpExecArray | null
  let cur: Vec3[] = []
  while ((m = re.exec(text)) !== null) {
    cur.push({ x: parseFloat(m[1]), y: parseFloat(m[2]), z: parseFloat(m[3]) })
    if (cur.length === 3) {
      tris.push({ a: cur[0], b: cur[1], c: cur[2] })
      cur = []
    }
  }
  return tris
}

function parseBinary(buf: ArrayBuffer): Triangle[] {
  const dv = new DataView(buf)
  const triCount = dv.getUint32(80, true)
  const tris: Triangle[] = []
  for (let i = 0; i < triCount; i++) {
    const off = 84 + i * 50
    const read = (n: number): Vec3 => ({
      x: dv.getFloat32(off + n * 12, true),
      y: dv.getFloat32(off + n * 12 + 4, true),
      z: dv.getFloat32(off + n * 12 + 8, true),
    })
    tris.push({ a: read(0), b: read(1), c: read(2) })
  }
  return tris
}

function bounds(tris: Triangle[]) {
  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
  for (const t of tris) {
    for (const p of [t.a, t.b, t.c]) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x)
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y)
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z)
    }
  }
  return { minX, minY, minZ, maxX, maxY, maxZ }
}

export function StlViewerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [tris, setTris] = useState<Triangle[]>([])
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [slice, setSlice] = useState(0.5)
  const [bounds, setBounds] = useState<{ minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number } | null>(null)
  const settings = useToolSettings('sow-stl-viewer-settings-v1', { wireframe: true })
  const rotRef = useRef({ x: -0.6, y: 0.8 })
  const zoomRef = useRef(1)
  const panRef = useRef({ x: 0, y: 0 })
  const dragRef = useRef<{ x: number; y: number; mode: 'rot' | 'pan' } | null>(null)

  const loadFile = useCallback(async (file: File) => {
    try {
      const buf = await file.arrayBuffer()
      const txt = new TextDecoder().decode(buf.slice(0, 200))
      const isAscii = txt.includes('solid') && txt.includes('facet') && txt.includes('vertex')
      const parsed = isAscii ? parseAscii(new TextDecoder().decode(buf)) : parseBinary(buf)
      if (!parsed.length) throw new Error('No triangles found')
      setTris(parsed)
      setBounds(bounds(parsed))
      setFileName(file.name)
      setFileSize(file.size)
      setSlice(0.5)
      rotRef.current = { x: -0.6, y: 0.8 }
      zoomRef.current = 1
      panRef.current = { x: 0, y: 0 }
      toast.success(`Loaded ${parsed.length.toLocaleString()} triangles`)
    } catch {
      toast.error('Could not parse this STL file.')
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !tris.length || !bounds) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const W = canvas.clientWidth, H = canvas.clientHeight
    canvas.width = W * window.devicePixelRatio
    canvas.height = H * window.devicePixelRatio
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0)
    ctx.clearRect(0, 0, W, H)

    const cx = (bounds.minX + bounds.maxX) / 2
    const cy = (bounds.minY + bounds.maxY) / 2
    const cz = (bounds.minZ + bounds.maxZ) / 2
    const diag = Math.max(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY, bounds.maxZ - bounds.minZ) || 1
    const scale = (Math.min(W, H) * 0.42 * zoomRef.current) / diag
    const { x: rx, y: ry } = rotRef.current
    const cosX = Math.cos(rx), sinX = Math.sin(rx)
    const cosY = Math.cos(ry), sinY = Math.sin(ry)
    const sliceZ = bounds.minZ + slice * (bounds.maxZ - bounds.minZ)

    const project = (p: Vec3): [number, number] => {
      let x = p.x - cx, y = p.y - cy, z = p.z - cz
      const y2 = y * cosX - z * sinX
      const z2 = y * sinX + z * cosX
      const x3 = x * cosY + z2 * sinY
      const z3 = -x * sinY + z2 * cosY
      return [W / 2 + panRef.current.x + x3 * scale, H / 2 + panRef.current.y + y2 * scale - z3 * scale * 0.3]
    }

    ctx.strokeStyle = '#4f8cff'
    ctx.lineWidth = 0.8
    ctx.beginPath()
    for (const t of tris) {
      if (t.a.z <= sliceZ || t.b.z <= sliceZ || t.c.z <= sliceZ) {
        const [ax, ay] = project(t.a)
        const [bx, by] = project(t.b)
        const [cx2, cy2] = project(t.c)
        ctx.moveTo(ax, ay)
        ctx.lineTo(bx, by)
        ctx.lineTo(cx2, cy2)
        ctx.closePath()
      }
    }
    ctx.stroke()
  }, [tris, bounds, slice, rotRef, zoomRef, panRef])

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { x: e.clientX, y: e.clientY, mode: e.button === 2 ? 'pan' : 'rot' }
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    if (drag.mode === 'rot') {
      rotRef.current.y += dx * 0.01
      rotRef.current.x += dy * 0.01
    } else {
      panRef.current.x += dx
      panRef.current.y += dy
    }
    dragRef.current = { x: e.clientX, y: e.clientY, mode: drag.mode }
    setSlice((s) => s) // force re-render
  }, [])

  const handleWheel = useCallback((e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    zoomRef.current = Math.max(0.2, Math.min(5, zoomRef.current * (e.deltaY > 0 ? 0.92 : 1.08)))
    setSlice((s) => s)
  }, [])

  const resetView = useCallback(() => {
    rotRef.current = { x: -0.6, y: 0.8 }
    zoomRef.current = 1
    panRef.current = { x: 0, y: 0 }
    setSlice(0.5)
  }, [])

  const downloadSlice = useCallback(() => {
    if (!tris.length || !bounds) return
    const sliceZ = bounds.minZ + slice * (bounds.maxZ - bounds.minZ)
    const sliced = tris.filter((t) => t.a.z <= sliceZ && t.b.z <= sliceZ && t.c.z <= sliceZ)
    const header = `solid sliced_stl\n`
    let body = ''
    for (const t of sliced) {
      body += `  facet normal 0 0 0\n    outer loop\n`
      for (const p of [t.a, t.b, t.c]) {
        body += `      vertex ${p.x} ${p.y} ${p.z}\n`
      }
      body += `    endloop\n  endfacet\n`
    }
    body += `endsolid sliced_stl\n`
    downloadBlob(new Blob([header + body], { type: 'application/octet-stream' }), safeFilename(fileName.replace(/\.stl$/i, '') + '_sliced.stl'))
    toast.success('Sliced STL downloaded')
  }, [tris, bounds, slice, fileName])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This STL viewer parses and renders everything in your browser. No file leaves this device." />
      <DropZone onFile={loadFile} accept=".stl" label="Drop an STL file here or tap to browse" />
      {tris.length > 0 && bounds && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{fileName}</span>
            <span>{formatBytes(fileSize)}</span>
            <span>{tris.length.toLocaleString()} triangles</span>
          </div>
          <div className="relative overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              className="h-[320px] w-full cursor-grab touch-none select-none sm:h-[420px]"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => (dragRef.current = null)}
              onWheel={handleWheel}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="3D STL model view — drag to rotate, right-drag to pan, scroll to zoom"
            />
            <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-background/80 px-2 py-1 text-xs text-muted-foreground">
              Drag to orbit · Right-drag to pan · Scroll to zoom
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="slice" className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" /> Slice
              </Label>
              <span className="text-xs text-muted-foreground">{Math.round(slice * 100)}%</span>
            </div>
            <Slider id="slice" min={0} max={1} step={0.01} value={[slice]} onValueChange={(v) => setSlice(v[0])} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={resetView}>
              <RotateCcw className="mr-2 h-4 w-4" /> Reset view
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadSlice}>
              <Download className="mr-2 h-4 w-4" /> Download sliced STL
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
