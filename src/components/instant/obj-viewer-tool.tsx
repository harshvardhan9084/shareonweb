'use client'

// OBJ Wireframe Viewer — loads an OBJ model and renders it as a rotating
// wireframe on a canvas. All parsing and drawing happen locally in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Pause, Play } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { DropZone, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Face { a: number; b: number; c: number }
interface MeshData { vertices: number[]; faces: Face[]; lines: [number, number][] }

function parseOBJ(text: string): MeshData {
  const vertices: number[] = []
  const faces: Face[] = []
  const lines: [number, number][] = []
  const linesArr = text.split(/\r?\n/)
  for (const line of linesArr) {
    const parts = line.trim().split(/\s+/)
    if (parts.length === 0 || parts[0] === '#') continue
    if (parts[0] === 'v' && parts.length >= 4) {
      const x = parseFloat(parts[1])
      const y = parseFloat(parts[2])
      const z = parseFloat(parts[3])
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        vertices.push(x, y, z)
      }
    } else if (parts[0] === 'f' && parts.length >= 4) {
      const idx = parts.slice(1, 4).map(p => {
        const n = parseInt(p.split('/')[0], 10)
        return n > 0 ? n - 1 : vertices.length / 3 + n
      })
      if (idx.every(i => !Number.isNaN(i) && i >= 0 && i < vertices.length / 3)) {
        faces.push({ a: idx[0], b: idx[1], c: idx[2] })
      }
    } else if (parts[0] === 'l' && parts.length >= 3) {
      const a = parseInt(parts[1], 10) - 1
      const b = parseInt(parts[2], 10) - 1
      if (!Number.isNaN(a) && !Number.isNaN(b) && a >= 0 && b >= 0 && a < vertices.length / 3 && b < vertices.length / 3) {
        lines.push([a, b])
      }
    }
  }
  return { vertices, faces, lines }
}

export function ObjViewerTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const meshRef = useRef<MeshData | null>(null)
  const angleRef = useRef(0)
  const [text, setText] = useState('')
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const settings = useToolSettings('sow-obj-viewer-settings-v1', { speed: 1 })

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const mesh = meshRef.current
    if (!mesh || mesh.vertices.length === 0) return
    const W = canvas.width
    const H = canvas.height
    ctx.clearRect(0, 0, W, H)
    ctx.strokeStyle = '#22d3ee'
    ctx.lineWidth = 1.5
    const cx = W / 2
    const cy = H / 2
    const scale = Math.min(W, H) * 0.35
    const cos = Math.cos(angleRef.current)
    const sin = Math.sin(angleRef.current)
    const pts: [number, number][] = []
    for (let i = 0; i < mesh.vertices.length; i += 3) {
      const x = mesh.vertices[i]
      const y = mesh.vertices[i + 1]
      const z = mesh.vertices[i + 2]
      const xr = x * cos - z * sin
      const zr = x * sin + z * cos
      const persp = 1 / (1 + zr * 0.1)
      pts.push([cx + xr * scale * persp, cy - y * scale * persp])
    }
    ctx.beginPath()
    for (const f of mesh.faces) {
      const p0 = pts[f.a]
      const p1 = pts[f.b]
      const p2 = pts[f.c]
      if (!p0 || !p1 || !p2) continue
      ctx.moveTo(p0[0], p0[1])
      ctx.lineTo(p1[0], p1[1])
      ctx.lineTo(p2[0], p2[1])
      ctx.closePath()
    }
    for (const [a, b] of mesh.lines) {
      const p0 = pts[a]
      const p1 = pts[b]
      if (!p0 || !p1) continue
      ctx.moveTo(p0[0], p0[1])
      ctx.lineTo(p1[0], p1[1])
    }
    ctx.stroke()
  }, [])

  useEffect(() => {
    const id = requestAnimationFrame(function loop() {
      if (!paused) {
        angleRef.current += 0.01 * speed
        draw()
      }
      requestAnimationFrame(loop)
    })
    return () => cancelAnimationFrame(id)
  }, [draw, paused, speed])

  const loadMesh = useCallback((content: string) => {
    const trimmed = content.trim()
    if (!trimmed) {
      toast.error('Paste OBJ data or drop a file first.')
      meshRef.current = null
      draw()
      return
    }
    const mesh = parseOBJ(trimmed)
    if (mesh.vertices.length === 0) {
      toast.error('No vertices found in the OBJ data.')
      meshRef.current = null
      draw()
      return
    }
    meshRef.current = mesh
    angleRef.current = 0
    draw()
    toast.success(`Loaded ${mesh.vertices.length / 3} vertices`)
  }, [draw])

  const handleFile = useCallback((file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const content = String(reader.result || '')
      setText(content)
      loadMesh(content)
    }
    reader.readAsText(file)
  }, [loadMesh])

  const downloadPNG = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, safeFilename('obj-wireframe.png'))
    })
  }, [])

  useEffect(() => {
    setSpeed(settings.speed)
  }, [settings.speed])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your OBJ file never leaves your device." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="obj-text">OBJ content</Label>
          <Textarea
            id="obj-text"
            value={text}
            onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) loadMesh(e.target.value) }}
            placeholder="Paste OBJ data here…"
            className="min-h-40 font-mono text-xs"
          />
          <DropZone onFile={handleFile} accept=".obj" />
        </div>
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-2">
            <canvas ref={canvasRef} width={480} height={360} className="h-64 w-full rounded" />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={() => setPaused(p => !p)} aria-label={paused ? 'Resume rotation' : 'Pause rotation'}>
              {paused ? <Play /> : <Pause />}
            </Button>
            <div className="flex-1 space-y-1">
              <Label htmlFor="speed-slider">Speed: {speed.toFixed(1)}×</Label>
              <Slider id="speed-slider" min={0.1} max={5} step={0.1} value={[speed]} onValueChange={([v]) => setSpeed(v)} />
            </div>
            <Button variant="outline" size="icon" className="min-h-11 min-w-11" onClick={downloadPNG} aria-label="Download PNG">
              <Download />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}