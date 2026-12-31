'use client'

// OBJ Wireframe Viewer — parses OBJ geometry and renders it as a rotating
// wireframe on a canvas. Everything runs in this tab; the file never leaves
// the device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { color: '#10b981' }

interface ObjData {
  vertices: number[]
  lines: number[]
  vCount: number
  fCount: number
}

function parseObj(text: string): ObjData {
  const vertices: number[] = []
  const faces: number[][] = []
  const lines: number[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('v ')) {
      const parts = line.split(/\s+/).slice(1).map(Number)
      if (parts.length >= 3 && parts.every(n => !Number.isNaN(n))) {
        vertices.push(parts[0], parts[1], parts[2])
      }
    } else if (line.startsWith('f ')) {
      const parts = line.split(/\s+/).slice(1)
      const idx = parts.map(p => {
        const i = parseInt(p.split('/')[0], 10)
        return i > 0 ? i - 1 : (i < 0 ? vertices.length / 3 + i : 0)
      })
      if (idx.length >= 3) {
        faces.push(idx)
        for (let i = 0; i < idx.length; i++) {
          lines.push(idx[i], idx[(i + 1) % idx.length])
        }
      }
    }
  }
  return { vertices, lines, vCount: vertices.length / 3, fCount: faces.length }
}

export function ObjViewerTool() {
  const [obj, setObj] = useState<ObjData | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragRef = useRef({ x: 0, y: 0, dragging: false })
  const [settings, set] = useToolSettings('obj-viewer', DEFAULTS)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = parseObj(String(reader.result))
        if (parsed.vCount === 0) {
          toast.error('No vertices found in that OBJ file.')
          setObj(null)
          return
        }
        setObj(parsed)
        toast.success(`Loaded ${parsed.vCount} vertices, ${parsed.fCount} faces.`)
      } catch {
        toast.error('Could not parse that file.')
        setObj(null)
      }
    }
    reader.readAsText(file)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !obj) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let rot = 0
    let zoom = 1
    const drag = dragRef.current

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const centerX = obj.vertices[0] ?? 0
    const centerY = obj.vertices[1] ?? 0
    const centerZ = obj.vertices[2] ?? 0
    let maxDist = 1
    for (let i = 0; i < obj.vertices.length; i += 3) {
      const dx = obj.vertices[i] - centerX
      const dy = obj.vertices[i + 1] - centerY
      const dz = obj.vertices[i + 2] - centerZ
      maxDist = Math.max(maxDist, Math.sqrt(dx * dx + dy * dy + dz * dz))
    }

    const draw = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      ctx.clearRect(0, 0, w, h)
      ctx.strokeStyle = settings.color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      const scale = Math.min(w, h) / (2.2 * maxDist) * zoom
      const cos = Math.cos(rot)
      const sin = Math.sin(rot)
      for (let i = 0; i < obj.lines.length; i += 2) {
        const a = obj.lines[i] * 3
        const b = obj.lines[i + 1] * 3
        const x1 = obj.vertices[a] - centerX
        const y1 = obj.vertices[a + 1] - centerY
        const z1 = obj.vertices[a + 2] - centerZ
        const x2 = obj.vertices[b] - centerX
        const y2 = obj.vertices[b + 1] - centerY
        const z2 = obj.vertices[b + 2] - centerZ
        const rx1 = x1 * cos - z1 * sin
        const rz1 = x1 * sin + z1 * cos
        const rx2 = x2 * cos - z2 * sin
        const rz2 = x2 * sin + z2 * cos
        ctx.moveTo(w / 2 + rx1 * scale, h / 2 - y1 * scale)
        ctx.lineTo(w / 2 + rx2 * scale, h / 2 - y2 * scale)
      }
      ctx.stroke()
      rot += 0.005
      raf = requestAnimationFrame(draw)
    }
    draw()

    const onPointerDown = (e: PointerEvent) => {
      drag.dragging = true
      drag.x = e.clientX
      drag.y = e.clientY
      canvas.setPointerCapture(e.pointerId)
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!drag.dragging) return
      rot += (e.clientX - drag.x) * 0.005
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const onPointerUp = () => { drag.dragging = false }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom = Math.min(5, Math.max(0.2, zoom * (e.deltaY > 0 ? 0.9 : 1.1)))
    }
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [obj, settings.color])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The OBJ file is parsed and drawn on a canvas in this tab — nothing is ever uploaded." />
      {!obj ? (
        <DropZone
          onFiles={handleFiles}
          title="Drop your OBJ file here"
          hint="or click to browse — vertices and faces are read locally"
          accept=".obj,text/plain"
          multiple={false}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-2">
              <Label htmlFor="line-color">Line color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="line-color"
                  type="color"
                  value={settings.color}
                  onChange={(e) => set({ color: e.target.value })}
                  className="h-11 w-14 cursor-pointer rounded-md border bg-background p-1"
                />
                <code className="text-sm text-muted-foreground">{settings.color}</code>
              </div>
            </div>
            <Button variant="outline" className="min-h-11" onClick={() => setObj(null)}>
              Load another
            </Button>
          </div>
          <div className="rounded-md border bg-background p-2">
            <canvas
              ref={canvasRef}
              className="h-[320px] w-full cursor-grab touch-none active:cursor-grabbing sm:h-[420px]"
              aria-label="Rotating OBJ wireframe preview"
            />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span>{obj.vCount} vertices</span>
            <span>{obj.fCount} faces</span>
            <span className="hidden sm:inline">Drag to rotate · scroll to zoom</span>
          </div>
        </div>
      )}
    </div>
  )
}