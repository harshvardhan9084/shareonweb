'use client'

// Nonogram Generator — creates a picross puzzle from an image or seeded
// pattern, computes row/column clues, and lets you download it as PNG.
// All pixel reading and rendering happens locally with the Canvas API.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { size: 10, seed: 1 }

function seededRandom(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function buildPuzzle(size: number, seed: number, imageData?: ImageData) {
  const grid: boolean[][] = []
  const rnd = seededRandom(seed)
  for (let r = 0; r < size; r++) {
    const row: boolean[] = []
    for (let c = 0; c < size; c++) {
      if (imageData) {
        const i = (r * size + c) * 4
        const lum = (imageData.data[i] + imageData.data[i + 1] + imageData.data[i + 2]) / 3
        row.push(lum < 128)
      } else {
        row.push(rnd() > 0.5)
      }
    }
    grid.push(row)
  }
  const clues = (line: boolean[]) => {
    const out: number[] = []
    let count = 0
    for (const v of line) {
      if (v) count++
      else if (count) { out.push(count); count = 0 }
    }
    if (count) out.push(count)
    return out.length ? out : [0]
  }
  const rows = grid.map(clues)
  const cols = Array.from({ length: size }, (_, c) => clues(grid.map(r => r[c])))
  return { grid, rows, cols }
}

function drawPuzzle(canvas: HTMLCanvasElement, puzzle: ReturnType<typeof buildPuzzle>, size: number) {
  const cell = 24
  const clueW = size * 0.8 + 20
  const clueH = size * 0.8 + 20
  canvas.width = clueW + size * cell + 10
  canvas.height = clueH + size * cell + 10
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const ox = clueW + 5
  const oy = clueH + 5
  ctx.fillStyle = '#000'
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (puzzle.grid[r][c]) ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell)
    }
  }
  ctx.strokeStyle = '#888'
  ctx.lineWidth = 1
  for (let i = 0; i <= size; i++) {
    ctx.beginPath()
    ctx.moveTo(ox + i * cell, oy)
    ctx.lineTo(ox + i * cell, oy + size * cell)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(ox, oy + i * cell)
    ctx.lineTo(ox + size * cell, oy + i * cell)
    ctx.stroke()
  }
  ctx.font = '12px monospace'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  puzzle.rows.forEach((clue, r) => {
    ctx.fillText(clue.join(' '), clueW - 5, oy + r * cell + cell / 2)
  })
  ctx.textAlign = 'center'
  puzzle.cols.forEach((clue, c) => {
    ctx.fillText(clue.join(' '), ox + c * cell + cell / 2, clueH - 5)
  })
}

export function PuzzleNonogramGeneratorTool() {
  const [settings, set] = useToolSettings('puzzle-nonogram-generator', DEFAULTS)
  const [imageData, setImageData] = useState<ImageData | undefined>()
  const [showSolution, setShowSolution] = useState(false)
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null)

  const puzzle = useMemo(() => buildPuzzle(settings.size, settings.seed, imageData), [settings.size, settings.seed, imageData])

  const handleImage = useCallback((file: File) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const size = 100
      const c = document.createElement('canvas')
      c.width = size
      c.height = size
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0, size, size)
      setImageData(ctx.getImageData(0, 0, size, size))
      URL.revokeObjectURL(url)
      toast.success('Image loaded into puzzle.')
    }
    img.onerror = () => toast.error('Could not read that image.')
    img.src = url
  }, [])

  const handleFilePick = useCallback((files: File[]) => {
    if (files[0]) handleImage(files[0])
  }, [handleImage])

  const downloadPng = useCallback(() => {
    if (!canvasRef) return
    drawPuzzle(canvasRef, puzzle, settings.size)
    canvasRef.toBlob(blob => {
      if (blob) downloadBlob(blob, `nonogram-${settings.size}x${settings.size}-seed${settings.seed}.png`)
    })
  }, [canvasRef, puzzle, settings.size, settings.seed])

  const regenerate = useCallback(() => {
    set({ seed: settings.seed + 1 })
    setImageData(undefined)
    setShowSolution(false)
  }, [settings.seed, set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your image is processed only in this tab with the Canvas API — nothing is uploaded." />
      <div className="flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label htmlFor="size-select">Grid size</Label>
          <Select value={String(settings.size)} onValueChange={(v) => set({ size: parseInt(v) })}>
            <SelectTrigger id="size-select" className="min-h-11 w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[5, 8, 10, 12, 15, 20].map(s => (
                <SelectItem key={s} value={String(s)}>{s} × {s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex-1 space-y-2 min-w-40">
          <Label>Seed</Label>
          <Slider
            value={[settings.seed]}
            onValueChange={([v]) => set({ seed: v })}
            min={1}
            max={100}
            className="pt-2"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={regenerate}>New seed</Button>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          id="nonogram-image-input"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImage(f) }}
        />
        <label htmlFor="nonogram-image-input">
          <Button variant="outline" className="min-h-11" asChild>Use image</Button>
        </label>
        <Button variant="outline" className="min-h-11" onClick={() => setShowSolution(s => !s)}>
          {showSolution ? 'Hide solution' : 'Reveal solution'}
        </Button>
        <Button className="min-h-11" onClick={downloadPng}>Download PNG</Button>
      </div>
      <canvas ref={setCanvasRef} className="hidden" />
      <div className="overflow-auto rounded-md border p-4">
        <div className="inline-block">
          {puzzle.grid.map((row, r) => (
            <div key={r} className="flex">
              {row.map((cell, c) => (
                <div
                  key={c}
                  className={cn(
                    'h-5 w-5 border border-border',
                    cell && 'bg-foreground',
                    showSolution && cell && 'bg-primary',
                    showSolution && !cell && 'bg-background'
                  )}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="font-medium mb-1">Row clues</p>
          <div className="space-y-0.5">
            {puzzle.rows.map((clue, i) => (
              <p key={i} className="font-mono text-xs">{clue.join(' ')}</p>
            ))}
          </div>
        </div>
        <div>
          <p className="font-medium mb-1">Column clues</p>
          <div className="space-y-0.5">
            {puzzle.cols.map((clue, i) => (
              <p key={i} className="font-mono text-xs">{clue.join(' ')}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
