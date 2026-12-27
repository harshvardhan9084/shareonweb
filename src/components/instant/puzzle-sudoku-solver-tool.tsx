'use client'

// Sudoku Solver — solves a 9x9 grid with backtracking on this device.
// All logic runs locally: no uploads, no servers, just DOM cells.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { autoSolve: false }

const EXAMPLE = '53..7....6..195...98....6.8...6...34..8.3..17...2...6.6....28...419..5....8..79'

function parseGrid(text: string): (number | null)[] {
  const cleaned = text.replace(/[^0-9.]/g, '')
  if (cleaned.length !== 81) return []
  return Array.from(cleaned, (ch) => (ch === '.' ? null : Number(ch)))
}

function hasDuplicates(grid: (number | null)[]): boolean {
  for (let i = 0; i < 9; i++) {
    const row = new Set<number>()
    const col = new Set<number>()
    const box = new Set<number>()
    for (let j = 0; j < 9; j++) {
      const rv = grid[i * 9 + j]
      const cv = grid[j * 9 + i]
      const bv = grid[Math.floor(i / 3) * 27 + (i % 3) * 3 + Math.floor(j / 3) * 9 + (j % 3)]
      if (rv !== null) { if (row.has(rv)) return true; row.add(rv) }
      if (cv !== null) { if (col.has(cv)) return true; col.add(cv) }
      if (bv !== null) { if (box.has(bv)) return true; box.add(bv) }
    }
  }
  return false
}

function solve(grid: (number | null)[]): (number | null)[] | null {
  const g = grid.slice()
  function backtrack(): boolean {
    for (let i = 0; i < 81; i++) {
      if (g[i] !== null) continue
      const row = Math.floor(i / 9)
      const col = i % 9
      const boxStart = Math.floor(row / 3) * 27 + Math.floor(col / 3) * 3
      for (let n = 1; n <= 9; n++) {
        let ok = true
        for (let k = 0; k < 9; k++) {
          if (g[row * 9 + k] === n || g[k * 9 + col] === n || g[boxStart + Math.floor(k / 3) * 9 + (k % 3)] === n) {
            ok = false
            break
          }
        }
        if (ok) {
          g[i] = n
          if (backtrack()) return true
          g[i] = null
        }
      }
      return false
    }
    return true
  }
  return backtrack() ? g : null
}

function csvFromGrid(grid: (number | null)[]): string {
  return grid.map((v, i) => (v === null ? '' : String(v)) + ((i + 1) % 9 === 0 ? '\n' : ',')).join('')
}

export function PuzzleSudokuSolverTool() {
  const [grid, setGrid] = useState<(number | null)[]>(Array(81).fill(null))
  const [solved, setSolved] = useState<(number | null)[] | null>(null)
  const [pasted, setPasted] = useState('')
  const [settings, set] = useToolSettings('puzzle-sudoku-solver', DEFAULTS)

  const setCell = useCallback((idx: number, value: string) => {
    setGrid((prev) => {
      const next = prev.slice()
      if (value === '' || value === '.') next[idx] = null
      else if (/^[1-9]$/.test(value)) next[idx] = Number(value)
      return next
    })
    setSolved(null)
  }, [])

  const clearAll = useCallback(() => {
    setGrid(Array(81).fill(null))
    setSolved(null)
    setPasted('')
  }, [])

  const loadExample = useCallback(() => {
    const parsed = parseGrid(EXAMPLE)
    setGrid(parsed)
    setSolved(null)
    setPasted(EXAMPLE)
  }, [])

  const runSolve = useCallback(() => {
    if (grid.every((v) => v === null)) {
      toast.error('Enter some numbers or paste a puzzle first.')
      return
    }
    if (hasDuplicates(grid)) {
      toast.error('Your grid has duplicates in a row, column, or 3x3 block.')
      return
    }
    const result = solve(grid)
    if (!result) {
      toast.error('This puzzle is unsolvable.')
      return
    }
    setSolved(result)
    toast.success('Solved!')
  }, [grid])

  const handlePaste = useCallback(() => {
    const parsed = parseGrid(pasted)
    if (parsed.length !== 81) {
      toast.error('Paste 81 characters — digits 1-9 and dots for empty cells.')
      return
    }
    setGrid(parsed)
    setSolved(null)
    toast.success('Grid loaded from paste.')
  }, [pasted])

  const downloadCsv = useCallback(() => {
    const data = solved ?? grid
    if (data.every((v) => v === null)) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([csvFromGrid(data)], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('sudoku-solution.csv'))
  }, [grid, solved])

  const solvedSet = useMemo(() => {
    if (!solved) return new Set<number>()
    const s = new Set<number>()
    solved.forEach((v, i) => { if (v !== null && grid[i] === null) s.add(i) })
    return s
  }, [solved, grid])

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PrivacyStrip detail="Your puzzle is solved in this tab. Nothing is sent anywhere." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
        <div className="space-y-2">
          <Label htmlFor="paste-input">Paste 81 characters (digits + dots)</Label>
          <div className="flex gap-2">
            <Input
              id="paste-input"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="53..7....6..195...98....6.8...6...34..8.3..17...2...6.6....28...419..5....8..79"
              className="min-h-11 font-mono text-sm"
            />
            <Button variant="outline" onClick={handlePaste} className="min-h-11 shrink-0">Load</Button>
          </div>
        </div>
        <div className="flex items-end gap-2">
          <Button variant="outline" onClick={loadExample} className="min-h-11">Example</Button>
          <TwoStepClear
            question="Clear the entire grid?"
            onErase={clearAll}
            confirmLabel="Clear"
            keepLabel="Keep"
          />
        </div>
      </div>
      <div className="grid grid-cols-9 gap-0.5 rounded-lg border border-border bg-muted p-2">
        {grid.map((v, i) => (
          <input
            key={i}
            type="text"
            inputMode="numeric"
            pattern="[1-9]"
            aria-label={`Row ${Math.floor(i / 9) + 1} column ${(i % 9) + 1}`}
            value={solved?.[i] ?? v ?? ''}
            onChange={(e) => setCell(i, e.target.value)}
            className={`min-h-11 w-full rounded text-center text-lg font-semibold outline-none transition-colors focus:ring-2 focus:ring-ring ${
              solvedSet.has(i) ? 'bg-green-500/20 text-green-700' : 'bg-background text-foreground'
            } ${(i % 9) % 3 === 2 && i % 9 !== 8 ? 'mr-1' : ''} ${Math.floor(i / 9) % 3 === 2 && Math.floor(i / 9) !== 8 ? 'mb-1' : ''}`}
            readOnly={solved !== null}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={runSolve} className="min-h-11">Solve</Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11">Download CSV</Button>
        <div className="flex items-center gap-2">
          <Label htmlFor="auto-solve">Auto-solve on edit</Label>
          <Select value={settings.autoSolve ? 'on' : 'off'} onValueChange={(val) => set({ autoSolve: val === 'on' })}>
            <SelectTrigger id="auto-solve" className="min-h-11 w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="on">On</SelectItem>
              <SelectItem value="off">Off</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {solved && (
        <p className="text-sm text-muted-foreground">
          Solved {solvedSet.size} cells. Green shows where I filled in values.
        </p>
      )}
    </div>
  )
}