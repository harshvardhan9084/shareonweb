'use client'

// Fabric Ply Cutting Simulator — upload a layout, set fabric width/plies/grain,
// and get a cutting sequence with shared-line detection and time estimates.
// All processing happens on-device via Canvas API; nothing is uploaded.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { useFilePick, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { width: 60, plies: 10, grain: '0' }

interface Piece {
  x: number; y: number; w: number; h: number; label: string
}

interface CutStation {
  station: number; piece: string; line: string; seconds: number
}

function parseLayout(file: File): Promise<Piece[]> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = Math.round(800 * img.height / img.width)
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const pieces: Piece[] = []
      let label = 0
      const visited = new Uint8Array(canvas.width * canvas.height)
      const stack: number[] = []
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const i = (y * canvas.width + x) * 4
          const alpha = data[i + 3]
          const nonWhite = alpha > 128 || (data[i] < 240 && data[i+1] < 240 && data[i+2] < 240)
          if (!nonWhite || visited[y * canvas.width + x]) continue
          stack.push(y * canvas.width + x)
          visited[y * canvas.width + x] = 1
          let minX = x, maxX = x, minY = y, maxY = y
          while (stack.length) {
            const p = stack.pop()!
            const px = p % canvas.width, py = Math.floor(p / canvas.width)
            minX = Math.min(minX, px); maxX = Math.max(maxX, px)
            minY = Math.min(minY, py); maxY = Math.max(maxY, py)
            const neighbors = [p-1, p+1, p-canvas.width, p+canvas.width]
            for (const n of neighbors) {
              if (n < 0 || n >= visited.length) continue
              const nx = n % canvas.width, ny = Math.floor(n / canvas.width)
              if (Math.abs(nx - px) + Math.abs(ny - py) !== 1) continue
              if (visited[n]) continue
              const ni = n * 4
              const nAlpha = data[ni + 3]
              const nNonWhite = nAlpha > 128 || (data[ni] < 240 && data[ni+1] < 240 && data[ni+2] < 240)
              if (nNonWhite) {
                visited[n] = 1
                stack.push(n)
              }
            }
          }
          pieces.push({
            x: minX / canvas.width, y: minY / canvas.height,
            w: (maxX - minX + 1) / canvas.width, h: (maxY - minY + 1) / canvas.height,
            label: `P${++label}`
          })
        }
      }
      URL.revokeObjectURL(url)
      if (!pieces.length) reject(new Error('No pieces found in image.'))
      else resolve(pieces)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read file.')) }
    img.src = url
  })
}

export function FabricPlyCuttingSimulatorTool() {
  const [settings, set] = useToolSettings('fabric-ply-cutting-simulator', DEFAULTS)
  const [pieces, setPieces] = useState<Piece[]>([])
  const [width, setWidth] = useState(settings.width)
  const [plies, setPlies] = useState(settings.plies)
  const [grain, setGrain] = useState(settings.grain)
  const [invalid, setInvalid] = useState<string | null>(null)
  const [stations, setStations] = useState<CutStation[]>([])
  const [fabric, setFabric] = useState(0)
  const [file, setFile] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const { pick, input } = useFilePick('application/pdf,image/*', false, false, async (files) => {
    const f = files[0]
    if (!f) return
    try {
      const pcs = await parseLayout(f)
      setPieces(pcs)
      setFile(f.name)
      setInvalid(null)
      toast.success(`Found ${pcs.length} pieces`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not read file.')
    }
  })

  const run = useCallback(() => {
    if (!pieces.length) { toast.error('Upload a layout file first.'); return }
    if (plies < 1 || plies > 50) { toast.error('Ply count must be between 1 and 50.'); return }
    const w = width > 0 ? width : 60
    const g = parseFloat(grain)
    const rot = g === 90
    const placed = pieces.map(p => {
      const x = p.x * w
      const y = p.y * 100
      const pw = rot ? p.h * w : p.w * w
      const ph = rot ? p.w * w : p.h * w
      return { ...p, x, y, w: pw, h: ph }
    })
    const over = placed.filter(p => p.x + p.w > w || p.x < 0)
    if (over.length) {
      setInvalid(`Piece(s) ${over.map(p=>p.label).join(', ')} exceed fabric width. Rotate 90° or scale down.`)
      setStations([])
      setFabric(0)
      return
    }
    setInvalid(null)
    const sorted = [...placed].sort((a,b) => a.y - b.y || a.x - b.x)
    const st: CutStation[] = []
    const edges = new Map<string, number>()
    sorted.forEach((p, i) => {
      const key = `${Math.round(p.x)},${Math.round(p.y)},${Math.round(p.w)},${Math.round(p.h)}`
      const shared = edges.get(key) || 0
      const seconds = 8 + (shared > 0 ? 2 : 6) + Math.round(p.w * 0.1)
      st.push({ station: i + 1, piece: p.label, line: shared > 0 ? 'shared' : 'new', seconds })
      edges.set(key, shared + 1)
    })
    const totalSec = st.reduce((a,s) => a + s.seconds, 0)
    const maxX = Math.max(...sorted.map(p => p.x + p.w), 0)
    setStations(st)
    setFabric(totalSec / 60 * (maxX / w) * plies)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    canvas.width = 800
    canvas.height = 600
    ctx.fillStyle = '#f8f8f8'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#999'
    ctx.setLineDash([4,4])
    ctx.strokeRect(0, 0, canvas.width, canvas.height)
    ctx.setLineDash([])
    const scale = canvas.width / w
    const sharedKeys = new Set<string>()
    edges.forEach((v,k) => { if (v > 1) sharedKeys.add(k) })
    sorted.forEach(p => {
      const key = `${Math.round(p.x)},${Math.round(p.y)},${Math.round(p.w)},${Math.round(p.h)}`
      ctx.fillStyle = sharedKeys.has(key) ? '#2563eb' : '#e2e8f0'
      ctx.fillRect(p.x * scale, p.y * scale * 0.6, p.w * scale, p.h * scale * 0.6)
      ctx.strokeStyle = '#1e293b'
      ctx.strokeRect(p.x * scale, p.y * scale * 0.6, p.w * scale, p.h * scale * 0.6)
      ctx.fillStyle = '#1e293b'
      ctx.font = '12px sans-serif'
      ctx.fillText(p.label, p.x * scale + 4, p.y * scale * 0.6 + 16)
    })
  }, [pieces, width, plies, grain])

  const exportSequence = useCallback(() => {
    const lines = stations.map(s => `Station ${s.station}: ${s.piece} (${s.line}) — ${s.seconds}s`)
    const txt = ['Cutting Sequence', '---', ...lines, '', `Total time: ${stations.reduce((a,s)=>a+s.seconds,0)}s`, `Fabric per ply: ${fabric.toFixed(2)} units`].join('\n')
    downloadBlob(new Blob([txt], { type: 'text/plain' }), safeFilename('cutting-sequence.txt'))
  }, [stations, fabric])

  const clearAll = useCallback(() => {
    setPieces([]); setFile(null); setInvalid(null); setStations([]); setFabric(0)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your layout never leaves your device." />
      {input}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fabric-width">Fabric width (inches)</Label>
          <Input id="fabric-width" type="number" min={1} value={width} onChange={e => setWidth(Number(e.target.value))} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ply-count">Ply count (1–50)</Label>
          <Input id="ply-count" type="number" min={1} max={50} value={plies} onChange={e => setPlies(Math.min(50, Math.max(1, Number(e.target.value))))} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="grain-direction">Grain direction</Label>
          <Select value={grain} onValueChange={setGrain}>
            <SelectTrigger id="grain-direction" className="min-h-11"><span>{grain === '0' ? 'Horizontal (0°)' : 'Vertical (90°)'}</span></SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Horizontal (0°)</SelectItem>
              <SelectItem value="90">Vertical (90°)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <Button onClick={pick} className="min-h-11 flex-1">{file ? 'Change layout' : 'Upload layout'}</Button>
          <TwoStepClear onErase={clearAll} question="Clear layout and results?" />
        </div>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Simulate cutting</Button>
      {invalid && <p className="text-sm text-destructive">{invalid}</p>}
      {stations.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <canvas ref={canvasRef} className="w-full rounded-md border" aria-label="Cutting layout preview" />
            <p className="text-sm text-muted-foreground">Blue pieces share cut lines — blade passes reduced.</p>
          </div>
          <div className="space-y-2">
            <h3 className="font-medium">Cutting sequence</h3>
            <div className="max-h-64 overflow-auto rounded-md border">
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="p-2 text-left">Station</th><th className="p-2 text-left">Piece</th><th className="p-2 text-left">Line</th><th className="p-2 text-right">Time</th></tr></thead>
                <tbody>
                  {stations.map(s => (
                    <tr key={s.station} className="border-b">
                      <td className="p-2">{s.station}</td>
                      <td className="p-2">{s.piece}</td>
                      <td className="p-2">{s.line}</td>
                      <td className="p-2 text-right">{s.seconds}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm">Total time: <strong>{stations.reduce((a,s)=>a+s.seconds,0)}s</strong> · Fabric per ply: <strong>{fabric.toFixed(2)} units</strong></p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={exportSequence}>Download sequence</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(stations.map(s => `Station ${s.station}: ${s.piece} (${s.line}) — ${s.seconds}s`).join('\n'))}>Copy sequence</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}