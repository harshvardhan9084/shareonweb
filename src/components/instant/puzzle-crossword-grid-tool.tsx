'use client'

// Crossword Grid Maker — build a crossword grid by toggling cells, auto-number
// white cells, write clues, and export as PNG or PDF. All on-device.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { size: 11 }

const BLACK = 'black'
const WHITE = 'white'

export function PuzzleCrosswordGridTool() {
  const [settings, set] = useToolSettings('puzzle-crossword-grid', DEFAULTS)
  const [grid, setGrid] = useState<string[][]>(() =>
    Array.from({ length: settings.size }, () => Array(settings.size).fill(WHITE)),
  )
  const [clues, setClues] = useState<Record<string, string>>({})
  const [clueKey, setClueKey] = useState('')

  const size = settings.size

  const toggleCell = useCallback(
    (r: number, c: number) => {
      setGrid((prev) => {
        const next = prev.map((row) => [...row])
        next[r][c] = next[r][c] === BLACK ? WHITE : BLACK
        return next
      })
    },
    [],
  )

  const resetGrid = useCallback(() => {
    setGrid(Array.from({ length: size }, () => Array(size).fill(WHITE)))
    setClues({})
    setClueKey('')
  }, [size])

  const resize = useCallback(
    (newSize: number) => {
      set({ size: newSize })
      setGrid(Array.from({ length: newSize }, () => Array(newSize).fill(WHITE)))
      setClues({})
      setClueKey('')
    },
    [set],
  )

  const numbers = useMemo(() => {
    const nums: number[][] = Array.from({ length: size }, () => Array(size).fill(0))
    let n = 1
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === WHITE) {
          const leftBlack = c === 0 || grid[r][c - 1] === BLACK
          const upBlack = r === 0 || grid[r - 1][c] === BLACK
          const hasRight = c + 1 < size && grid[r][c + 1] === WHITE
          const hasDown = r + 1 < size && grid[r + 1][c] === WHITE
          if ((leftBlack && hasRight) || (upBlack && hasDown)) {
            nums[r][c] = n++
          }
        }
      }
    }
    return nums
  }, [grid, size])

  const entries = useMemo(() => {
    const list: { num: number; dir: 'A' | 'D'; cells: [number, number][]; label: string }[] = []
    const seen = new Set<string>()
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === WHITE && numbers[r][c] > 0) {
          const num = numbers[r][c]
          const leftBlack = c === 0 || grid[r][c - 1] === BLACK
          const upBlack = r === 0 || grid[r - 1][c] === BLACK
          if (leftBlack) {
            let cc = c
            const cells: [number, number][] = []
            while (cc < size && grid[r][cc] === WHITE) {
              cells.push([r, cc])
              cc++
            }
            const key = `${r}-${c}-A`
            if (!seen.has(key)) {
              seen.add(key)
              list.push({ num, dir: 'A', cells, label: `${num}A` })
            }
          }
          if (upBlack) {
            let rr = r
            const cells: [number, number][] = []
            while (rr < size && grid[rr][c] === WHITE) {
              cells.push([rr, c])
              rr++
            }
            const key = `${r}-${c}-D`
            if (!seen.has(key)) {
              seen.add(key)
              list.push({ num, dir: 'D', cells, label: `${num}D` })
            }
          }
        }
      }
    }
    return list.sort((a, b) => a.num - b.num || (a.dir === 'A' ? -1 : 1) - (b.dir === 'A' ? -1 : 1))
  }, [grid, numbers, size])

  const renderCanvas = useCallback(
    (cellPx = 40, includeClues = true) => {
      const margin = 40
      const clueWidth = includeClues ? 320 : 0
      const clueHeight = includeClues ? Math.max(size * cellPx, entries.length * 18 + 60) : 0
      const canvas = document.createElement('canvas')
      canvas.width = margin * 2 + size * cellPx + clueWidth
      canvas.height = margin * 2 + Math.max(size * cellPx, clueHeight)
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.strokeStyle = '#000000'
      ctx.lineWidth = 1.5
      for (let r = 0; r <= size; r++) {
        ctx.beginPath()
        ctx.moveTo(margin + r * cellPx, margin)
        ctx.lineTo(margin + r * cellPx, margin + size * cellPx)
        ctx.stroke()
      }
      for (let c = 0; c <= size; c++) {
        ctx.beginPath()
        ctx.moveTo(margin, margin + c * cellPx)
        ctx.lineTo(margin + size * cellPx, margin + c * cellPx)
        ctx.stroke()
      }
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c] === BLACK) {
            ctx.fillStyle = '#000000'
            ctx.fillRect(margin + c * cellPx, margin + r * cellPx, cellPx, cellPx)
          } else if (numbers[r][c] > 0) {
            ctx.fillStyle = '#000000'
            ctx.font = `${Math.max(10, cellPx * 0.28)}px sans-serif`
            ctx.textBaseline = 'top'
            ctx.fillText(String(numbers[r][c]), margin + c * cellPx + 3, margin + r * cellPx + 2)
          }
        }
      }
      if (includeClues) {
        const x = margin + size * cellPx + 30
        ctx.fillStyle = '#000000'
        ctx.font = 'bold 18px sans-serif'
        ctx.fillText('Across', x, margin)
        let y = margin + 28
        ctx.font = '14px sans-serif'
        entries.filter((e) => e.dir === 'A').forEach((e) => {
          ctx.fillText(`${e.num}. ${clues[e.label] || ''}`, x, y)
          y += 20
        })
        y += 14
        ctx.font = 'bold 18px sans-serif'
        ctx.fillText('Down', x, y)
        y += 24
        ctx.font = '14px sans-serif'
        entries.filter((e) => e.dir === 'D').forEach((e) => {
          ctx.fillText(`${e.num}. ${clues[e.label] || ''}`, x, y)
          y += 20
        })
      }
      return canvas
    },
    [grid, numbers, entries, clues, size],
  )

  const downloadPng = useCallback(() => {
    const canvas = renderCanvas(40, true)
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'crossword-grid.png')
    }, 'image/png')
  }, [renderCanvas])

  const downloadPdf = useCallback(() => {
    import('pdf-lib').then(({ PDFDocument }) => {
      const canvas = renderCanvas(40, true)
      const png = canvas.toDataURL('image/png')
      const run = async () => {
        const doc = await PDFDocument.create()
        const page = doc.addPage([canvas.width, canvas.height])
        const img = await doc.embedPng(png)
        page.drawImage(img, { x: 0, y: 0, width: canvas.width, height: canvas.height })
        const bytes = await doc.save()
        downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), 'crossword-grid.pdf')
      }
      run()
    })
  }, [renderCanvas])

  const [files, setFiles] = useState<Array<{ name: string; blob: Blob }>>([])

  useEffect(() => {
    setFiles([
      {
        name: 'crossword-grid.png',
        blob: new Blob([renderCanvas(40, true).toDataURL('image/png')], { type: 'image/png' }),
      },
    ])
  }, [renderCanvas])

  const selectedEntry = entries.find((e) => e.label === clueKey)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No grid or clues leave your device." />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="grid-size">Grid size</Label>
          <Select value={String(size)} onValueChange={(v) => resize(Number(v))}>
            <SelectTrigger id="grid-size" className="min-h-11 w-40">
              <span>{size} × {size}</span>
            </SelectTrigger>
          </Select>
        </div>
        <TwoStepClear
          question="Clear the entire grid and all clues?"
          onErase={resetGrid}
          confirmLabel="Clear all"
          keepLabel="Keep"
          trigger={<Button variant="outline">Clear grid</Button>}
        />
        <div className="flex gap-2">
          <Button onClick={downloadPng} className="min-h-11">Download PNG</Button>
          <Button onClick={downloadPdf} variant="outline" className="min-h-11">Download PDF</Button>
        </div>
      </div>
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex-1">
          <div
            className="inline-grid touch-none select-none border border-border"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            role="grid"
            aria-label="Crossword grid"
          >
            {grid.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => toggleCell(r, c)}
                  className={`flex h-9 w-9 items-center justify-center text-[10px] font-medium sm:h-11 sm:w-11 sm:text-xs ${
                    cell === BLACK ? 'bg-foreground text-background' : 'bg-background text-foreground'
                  }`}
                  aria-label={`Row ${r + 1}, column ${c + 1}, ${cell === BLACK ? 'black' : 'white'} cell`}
                >
                  {cell === WHITE && numbers[r][c] > 0 ? numbers[r][c] : ''}
                </button>
              )),
            )}
          </div>
        </div>
        <div className="w-full space-y-3 lg:w-80">
          <Label htmlFor="clue-select">Select an entry to write a clue</Label>
          <Select value={clueKey} onValueChange={setClueKey}>
            <SelectTrigger id="clue-select" className="min-h-11 w-full">
              <span>{clueKey || 'Choose entry…'}</span>
            </SelectTrigger>
          </Select>
          {selectedEntry && (
            <div className="space-y-2">
              <Label htmlFor="clue-text">Clue for {selectedEntry.label}</Label>
              <Textarea
                id="clue-text"
                className="min-h-11"
                placeholder="Type your clue…"
                value={clues[selectedEntry.label] || ''}
                onChange={(e) => setClues((prev) => ({ ...prev, [selectedEntry.label]: e.target.value }))}
              />
            </div>
          )}
          {entries.length === 0 && <p className="text-sm text-muted-foreground">Click cells to create white words.</p>}
        </div>
      </div>
      <DownloadAllButton files={files} archiveName="crossword-grid.zip" />
    </div>
  )
}