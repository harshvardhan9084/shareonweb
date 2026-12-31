'use client'

// Board Game Pawn Path Drawer — draw a smooth pawn movement route on a game
// board image by clicking points. The path is rendered on a canvas overlay and
// can be exported as a transparent PNG or baked onto the board. All pixel work
// happens in this tab with the Canvas API — nothing leaves the device.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, useFilePick } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { color: '#f43f5e', width: 6 }

const COLORS = [
  { value: '#f43f5e', label: 'Rose' },
  { value: '#3b82f6', label: 'Blue' },
  { value: '#22c55e', label: 'Green' },
  { value: '#f59e0b', label: 'Amber' },
  { value: '#8b5cf6', label: 'Violet' },
  { value: '#0f172a', label: 'Slate' },
]

export function BoardGamePawnPathDrawerTool() {
  const [settings, set] = useToolSettings('board-game-pawn-path-drawer', DEFAULTS)
  const [board, setBoard] = useState<HTMLImageElement | null>(null)
  const [points, setPoints] = useState<{ x: number; y: number }[]>([])
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const drawOverlay = useCallback((img: HTMLImageElement, pts: { x: number; y: number }[], color: string, width: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (pts.length < 2) return
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i++) {
      const midX = (pts[i - 1].x + pts[i].x) / 2
      const midY = (pts[i - 1].y + pts[i].y) / 2
      ctx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, midX, midY)
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
    ctx.stroke()
  }, [])

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setBoard(img)
      setPoints([])
      URL.revokeObjectURL(url)
      toast.success('Board loaded. Click to add path points.')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      toast.error('Could not read that image file.')
    }
    img.src = url
  }, [])

  const { pick, input } = useFilePick('image/*', false, false, handleFiles)

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const x = (e.clientX - rect.left) * scaleX
    const y = (e.clientY - rect.top) * scaleY
    setPoints((prev) => {
      const next = [...prev, { x, y }]
      if (board) drawOverlay(board, next, settings.color, settings.width)
      return next
    })
  }, [board, drawOverlay, settings.color, settings.width])

  const pathLength = useCallback(() => {
    let len = 0
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x
      const dy = points[i].y - points[i - 1].y
      len += Math.sqrt(dx * dx + dy * dy)
    }
    return Math.round(len)
  }, [points])

  const downloadOverlay = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || points.length < 2) {
      toast.error('Add at least two points first.')
      return
    }
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'pawn-path-overlay.png')
    }, 'image/png')
  }, [points])

  const downloadCombined = useCallback(() => {
    if (!board) {
      toast.error('Upload a board image first.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = board.naturalWidth
    canvas.height = board.naturalHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(board, 0, 0)
    const overlay = canvasRef.current
    if (overlay) ctx.drawImage(overlay, 0, 0)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'board-with-path.png')
    }, 'image/png')
  }, [board])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your board image and path are processed entirely on this device." />
      {input}
      {!board ? (
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
          Upload board image
        </Button>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-lg border border-border">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className="block h-auto w-full cursor-crosshair"
              style={{ aspectRatio: `${board.naturalWidth} / ${board.naturalHeight}` }}
              aria-label="Game board with clickable path area"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setPoints((prev) => prev.slice(0, -1))}>
              Undo last point
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => { setPoints([]); const c = canvasRef.current; if (c) { const ctx = c.getContext('2d'); if (ctx) ctx.clearRect(0, 0, c.width, c.height) } }}>
              Clear all
            </Button>
            <span className="text-sm text-muted-foreground">
              Path length: {pathLength()} px
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="path-color">Color</Label>
              <Select value={settings.color} onValueChange={(v) => set({ color: v })}>
                <SelectTrigger id="path-color" className="min-h-11 w-full">
                  <span className="mr-2 inline-block h-3 w-3 rounded-full" style={{ backgroundColor: settings.color }} />
                  {COLORS.find((c) => c.value === settings.color)?.label ?? 'Custom'}
                </SelectTrigger>
                <SelectContent>
                  {COLORS.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="path-width">Width: {settings.width}px</Label>
              <Slider
                id="path-width"
                min={1}
                max={20}
                step={1}
                value={[settings.width]}
                onValueChange={([v]) => set({ width: v })}
                className="min-h-11"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={downloadOverlay} className="min-h-11">Download overlay PNG</Button>
            <Button variant="outline" onClick={downloadCombined} className="min-h-11">Download board with path</Button>
          </div>
        </>
      )}
    </div>
  )
}
