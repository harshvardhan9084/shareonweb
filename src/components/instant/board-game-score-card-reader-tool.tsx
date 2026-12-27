'use client'

// Scorecard Photo Reader — upload a photo of a handwritten scorecard, crop each
// score column with a draggable marquee, type in the numbers, and get running
// totals plus a winner annotation. All processing happens on-device with the
// Canvas API.

import { useCallback, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useFilePick, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { players: 2 }

interface Column {
  marquee: { x: number; y: number; w: number; h: number } | null
  scores: string[]
}

function drawCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  columns: Column[],
  active: number,
  mode: 'crop' | 'final'
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const scale = Math.min(800 / img.naturalWidth, 600 / img.naturalHeight, 1)
  canvas.width = img.naturalWidth * scale
  canvas.height = img.naturalHeight * scale
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  columns.forEach((c, i) => {
    if (!c.marquee) return
    const m = c.marquee
    if (mode === 'crop' && i === active) {
      ctx.strokeStyle = '#22c55e'
      ctx.lineWidth = 3
    } else {
      ctx.strokeStyle = '#facc15'
      ctx.lineWidth = 2
    }
    ctx.strokeRect(m.x * scale, m.y * scale, m.w * scale, m.h * scale)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.font = '14px sans-serif'
    ctx.fillText(`P${i + 1}`, m.x * scale + 4, m.y * scale + 16)
  })
  if (mode === 'final') {
    const totals = columns.map((c) =>
      c.scores.reduce((s, v) => s + (parseInt(v, 10) || 0), 0)
    )
    const max = Math.max(...totals)
    const winner = totals.indexOf(max)
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(0, canvas.height - 40, canvas.width, 40)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText(
      totals.map((t, i) => `P${i + 1}: ${t}`).join('  ') + `  Winner: P${winner + 1}`,
      10,
      canvas.height - 14
    )
  }
}

export function BoardGameScoreCardReaderTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [columns, setColumns] = useState<Column[]>([])
  const [active, setActive] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('board-game-score-card-reader', DEFAULTS)

  const onFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        setImg(image)
        const cols = Array.from({ length: settings.players }, () => ({
          marquee: null,
          scores: [] as string[],
        }))
        setColumns(cols)
        setActive(0)
      }
      image.onerror = () => {
        toast.error('That file is not a valid image.')
      }
      image.src = reader.result as string
    }
    reader.onerror = () => {
      toast.error('Could not read that file.')
    }
    reader.readAsDataURL(file)
  }, [settings.players])

  const { pick, input } = useFilePick('image/*', false, false, onFiles)

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !columns[active]) return
    const rect = canvas.getBoundingClientRect()
    const scale = canvas.width / rect.width
    dragStart.current = { x: (e.clientX - rect.left) * scale, y: (e.clientY - rect.top) * scale }
    setIsDragging(true)
  }, [active, columns])

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragStart.current || !img) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scale = canvas.width / rect.width
    const x = (e.clientX - rect.left) * scale
    const y = (e.clientY - rect.top) * scale
    const marquee = {
      x: Math.min(dragStart.current.x, x),
      y: Math.min(dragStart.current.y, y),
      w: Math.abs(x - dragStart.current.x),
      h: Math.abs(y - dragStart.current.y),
    }
    const next = [...columns]
    next[active] = { ...next[active], marquee }
    setColumns(next)
    drawCanvas(canvas, img, next, active, 'crop')
  }, [isDragging, active, columns, img])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    dragStart.current = null
  }, [])

  const updateScore = useCallback((colIdx: number, rowIdx: number, value: string) => {
    const next = [...columns]
    const scores = [...next[colIdx].scores]
    scores[rowIdx] = value
    next[colIdx] = { ...next[colIdx], scores }
    setColumns(next)
    if (img && canvasRef.current) drawCanvas(canvasRef.current, img, next, active, 'crop')
  }, [columns, img, active])

  const addRow = useCallback(() => {
    const next = columns.map((c) => ({ ...c, scores: [...c.scores, ''] }))
    setColumns(next)
    if (img && canvasRef.current) drawCanvas(canvasRef.current, img, next, active, 'crop')
  }, [columns, img, active])

  const download = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    drawCanvas(canvas, img, columns, active, 'final')
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'scorecard-annotated.png')
    }, 'image/png')
  }, [img, columns, active])

  const totals = columns.map((c) => c.scores.reduce((s, v) => s + (parseInt(v, 10) || 0), 0))
  const winner = totals.indexOf(Math.max(...totals))

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The photo never leaves your device — all cropping and math happen here." />
      {input}
      {!img && (
        <Button onClick={pick} className="min-h-11 w-full sm:w-auto">
          Upload Scorecard Photo
        </Button>
      )}
      {img && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="players" className="text-sm">Players</Label>
            <select
              id="players"
              value={settings.players}
              onChange={(e) => set({ players: parseInt(e.target.value, 10) })}
              className="min-h-11 rounded-md border border-border bg-background px-3 text-sm"
            >
              {[2, 3, 4].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addRow}>
              Add Row
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
              Download PNG
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => window.print()}>
              Print
            </Button>
            <TwoStepClear
              question="Clear the scorecard and start over?"
              onErase={() => {
                setImg(null)
                setColumns([])
                setActive(0)
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <canvas
                ref={canvasRef}
                className="w-full rounded-md border border-border"
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={(e) => {
                  const t = e.touches[0]
                  const rect = canvasRef.current?.getBoundingClientRect()
                  if (!rect) return
                  const scale = (canvasRef.current?.width || 0) / rect.width
                  dragStart.current = { x: (t.clientX - rect.left) * scale, y: (t.clientY - rect.top) * scale }
                  setIsDragging(true)
                }}
                onTouchMove={(e) => {
                  if (!isDragging || !dragStart.current || !img) return
                  const t = e.touches[0]
                  const rect = canvasRef.current?.getBoundingClientRect()
                  if (!rect) return
                  const scale = (canvasRef.current?.width || 0) / rect.width
                  const x = (t.clientX - rect.left) * scale
                  const y = (t.clientY - rect.top) * scale
                  const marquee = {
                    x: Math.min(dragStart.current.x, x),
                    y: Math.min(dragStart.current.y, y),
                    w: Math.abs(x - dragStart.current.x),
                    h: Math.abs(y - dragStart.current.y),
                  }
                  const next = [...columns]
                  next[active] = { ...next[active], marquee }
                  setColumns(next)
                  if (canvasRef.current) drawCanvas(canvasRef.current, img, next, active, 'crop')
                }}
                onTouchEnd={() => {
                  setIsDragging(false)
                  dragStart.current = null
                }}
              />
            </div>
            <div className="space-y-2">
              {columns.map((col, ci) => (
                <div key={ci} className="rounded-md border border-border p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <Label className="text-sm font-medium">Player {ci + 1}</Label>
                    <Button
                      variant={active === ci ? 'default' : 'outline'}
                      size="sm"
                      className="min-h-11"
                      onClick={() => setActive(ci)}
                    >
                      Select
                    </Button>
                  </div>
                  <div className="space-y-1">
                    {col.scores.map((s, ri) => (
                      <Input
                        key={ri}
                        type="number"
                        value={s}
                        placeholder={`Round ${ri + 1}`}
                        onChange={(e) => updateScore(ci, ri, e.target.value)}
                        className="min-h-11"
                      />
                    ))}
                  </div>
                  <div className="mt-2 text-sm font-medium">Total: {totals[ci]}</div>
                </div>
              ))}
              {totals.length > 0 && (
                <div className="rounded-md border border-primary bg-primary/10 p-3 text-sm font-medium">
                  Winner: Player {winner + 1} ({totals[winner]} points)
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}