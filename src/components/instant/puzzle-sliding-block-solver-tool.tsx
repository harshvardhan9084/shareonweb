'use client'

// Sliding Block Solver — design a board, solve with BFS, animate the solution.
// Everything runs on-device: the search and rendering happen in this tab.

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { size: 4 }

interface Block {
  id: number
  r: number
  c: number
  h: number
  w: number
  goal?: { r: number; c: number }
}

interface State {
  blocks: { id: number; r: number; c: number }[]
}

interface Move {
  id: number
  dr: number
  dc: number
}

function keyOf(s: State): string {
  return s.blocks.map((b) => `${b.id}:${b.r},${b.c}`).sort().join('|')
}

function serialize(s: State): string {
  return s.blocks.map((b) => `${b.id}:${b.r},${b.c}`).join(';')
}

function parseState(str: string): State {
  const blocks = str.split(';').map((part) => {
    const [id, rc] = part.split(':')
    const [r, c] = rc.split(',').map(Number)
    return { id: Number(id), r, c }
  })
  return { blocks }
}

function solve(initial: State, goal: State, grid: number, blocks: Block[]): { moves: Move[]; explored: number } | null {
  const startKey = keyOf(initial)
  const goalKey = keyOf(goal)
  if (startKey === goalKey) return { moves: [], explored: 1 }

  const queue: string[] = [serialize(initial)]
  const visited = new Set<string>([startKey])
  const parent = new Map<string, { prev: string; move: Move }>()
  let head = 0

  while (head < queue.length) {
    const curStr = queue[head++]
    const cur = parseState(curStr)
    const curKey = keyOf(cur)

    for (const block of blocks) {
      const curB = cur.blocks.find((b) => b.id === block.id)!
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const nr = curB.r + dr
        const nc = curB.c + dc
        if (nr < 0 || nc < 0 || nr + block.h > grid || nc + block.w > grid) continue
        const next = {
          blocks: cur.blocks.map((b) => b.id === block.id ? { ...b, r: nr, c: nc } : b),
        }
        const nKey = keyOf(next)
        if (visited.has(nKey)) continue
        visited.add(nKey)
        parent.set(serialize(next), { prev: curStr, move: { id: block.id, dr, dc } })
        if (nKey === goalKey) {
          const moves: Move[] = []
          let s = serialize(next)
          while (parent.has(s)) {
            const p = parent.get(s)!
            moves.unshift(p.move)
            s = p.prev
          }
          return { moves, explored: visited.size }
        }
        queue.push(serialize(next))
      }
    }
  }

  return null
}

export function PuzzleSlidingBlockSolverTool() {
  const [settings, set] = useToolSettings('puzzle-sliding-block-solver', DEFAULTS)
  const [blocks, setBlocks] = useState<Block[]>(() => [
    { id: 0, r: 1, c: 1, h: 2, w: 2, goal: { r: 2, c: 2 } },
    { id: 1, r: 0, c: 0, h: 1, w: 1, goal: { r: 0, c: 0 } },
  ])
  const [goalMode, setGoalMode] = useState(false)
  const [moves, setMoves] = useState<Move[] | null>(null)
  const [explored, setExplored] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [step, setStep] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const playRef = useRef<number | null>(null)

  const grid = settings.size

  const draw = useCallback((state: State) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const size = 320
    const cell = size / grid
    canvas.width = size
    canvas.height = size
    ctx.clearRect(0, 0, size, size)

    ctx.fillStyle = '#e5e7eb'
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        ctx.fillRect(c * cell, r * cell, cell, cell)
      }
    }

    for (const block of blocks) {
      const b = state.blocks.find((x) => x.id === block.id)
      if (!b) continue
      if (block.goal) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.2)'
        ctx.fillRect(block.goal.c * cell, block.goal.r * cell, block.w * cell, block.h * cell)
      }
      ctx.fillStyle = '#6366f1'
      ctx.fillRect(b.c * cell + 2, b.r * cell + 2, block.w * cell - 4, block.h * cell - 4)
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.strokeRect(b.c * cell + 2, b.r * cell + 2, block.w * cell - 4, block.h * cell - 4)
      ctx.fillStyle = '#ffffff'
      ctx.font = '14px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(block.id), b.c * cell + block.w * cell / 2, b.r * cell + block.h * cell / 2)
    }

    if (goalMode) {
      ctx.strokeStyle = '#22c55e'
      ctx.lineWidth = 3
      ctx.setLineDash([6, 4])
      ctx.strokeRect(0, 0, size, size)
      ctx.setLineDash([])
    }
  }, [blocks, grid, goalMode])

  useEffect(() => {
    const state: State = { blocks: blocks.map((b) => ({ id: b.id, r: b.r, c: b.c })) }
    draw(state)
  }, [blocks, draw])

  useEffect(() => {
    if (!playing || !moves) return
    if (step >= moves.length) return
    const isLast = step + 1 >= moves.length
    const timer = window.setTimeout(() => {
      setBlocks((prev) => {
        const move = moves[step]
        return prev.map((b) => b.id === move.id ? { ...b, r: b.r + move.dr, c: b.c + move.dc } : b)
      })
      setStep((s) => s + 1)
      if (isLast) setPlaying(false)
    }, 400)
    playRef.current = timer
    return () => window.clearTimeout(timer)
  }, [playing, moves, step])

  useEffect(() => () => { if (playRef.current) window.clearTimeout(playRef.current) }, [])

  const addBlock = useCallback(() => {
    const id = blocks.length
    setBlocks((prev) => [...prev, { id, r: 0, c: 0, h: 1, w: 1 }])
  }, [blocks.length])

  const removeBlock = useCallback((id: number) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id))
    setMoves(null)
  }, [])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const cell = canvas.width / grid
    const c = Math.floor(x / cell)
    const r = Math.floor(y / cell)
    if (goalMode) {
      setBlocks((prev) => {
        const clicked = prev.find((b) => r >= b.r && r < b.r + b.h && c >= b.c && c < b.c + b.w)
        if (!clicked) return prev
        return prev.map((b) => b.id === clicked.id ? { ...b, goal: { r, c } } : b)
      })
    } else {
      setBlocks((prev) => {
        const clicked = prev.find((b) => r >= b.r && r < b.r + b.h && c >= b.c && c < b.c + b.w)
        if (!clicked) return prev
        const nr = Math.max(0, Math.min(grid - clicked.h, r))
        const nc = Math.max(0, Math.min(grid - clicked.w, c))
        return prev.map((b) => b.id === clicked.id ? { ...b, r: nr, c: nc } : b)
      })
      setMoves(null)
    }
  }, [grid, goalMode])

  const runSolve = useCallback(() => {
    const initial: State = { blocks: blocks.map((b) => ({ id: b.id, r: b.r, c: b.c })) }
    const goal: State = { blocks: blocks.map((b) => ({ id: b.id, r: b.goal?.r ?? b.r, c: b.goal?.c ?? b.c })) }
    const result = solve(initial, goal, grid, blocks)
    if (!result) {
      toast.error('No solution found for this board.')
      return
    }
    setMoves(result.moves)
    setExplored(result.explored)
    setStep(0)
    setPlaying(false)
    toast.success(`Solved in ${result.moves.length} moves (${result.explored} states).`)
  }, [blocks, grid])

  const resetBoard = useCallback(() => {
    setBlocks((prev) => prev.map((b) => ({ ...b, r: b.goal?.r ?? b.r, c: b.goal?.c ?? b.c })))
    setMoves(null)
    setStep(0)
    setPlaying(false)
  }, [])

  const copyMoves = useCallback(() => {
    if (!moves) return
    const text = moves.map((m) => `B${m.id} ${m.dr > 0 ? 'D' : m.dr < 0 ? 'U' : ''}${m.dc > 0 ? 'R' : m.dc < 0 ? 'L' : ''}`).join(' ')
    copyWithFeedback(text)
  }, [moves])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The puzzle and its solution are computed entirely in this tab — nothing leaves your device." />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label htmlFor="grid-size">Grid size</Label>
          <Select value={String(grid)} onValueChange={(v) => { set({ size: Number(v) }); setMoves(null); setStep(0); setPlaying(false) }}>
            <SelectTrigger id="grid-size" className="min-h-11 w-24">
              <SelectValue placeholder="Grid size" />
            </SelectTrigger>
            <SelectContent>
              {[3, 4, 5].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}×{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant={goalMode ? 'default' : 'outline'} className="min-h-11" onClick={() => setGoalMode((g) => !g)}>
          {goalMode ? 'Setting goal…' : 'Set goal'}
        </Button>
        <Button variant="outline" className="min-h-11" onClick={addBlock}>Add block</Button>
        <Button variant="outline" className="min-h-11" onClick={resetBoard}>Reset to goal</Button>
      </div>

      {blocks.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {blocks.map((b) => (
            <div key={b.id} className="flex items-center gap-2 rounded-md border px-2 py-1">
              <span className="text-sm font-medium">Block {b.id} ({b.w}×{b.h})</span>
              <Button variant="ghost" size="sm" className="min-h-11 px-2" onClick={() => removeBlock(b.id)}>✕</Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className="cursor-pointer rounded-lg border border-border"
          style={{ width: 320, height: 320 }}
          aria-label="Sliding puzzle board"
        />
        <div className="flex-1 space-y-4">
          <div className="space-y-2">
            <Label>Solution</Label>
            <div className="rounded-md border bg-background p-3 font-mono text-sm">
              {moves ? `${moves.length} moves · ${explored} states explored` : 'Press Solve to find the shortest path.'}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={runSolve} className="min-h-11">Solve</Button>
            <Button variant="outline" className="min-h-11" disabled={!moves} onClick={() => { setPlaying(true); setStep(0) }}>
              Play
            </Button>
            <Button variant="outline" className="min-h-11" disabled={!moves} onClick={() => setPlaying(false)}>
              Stop
            </Button>
            <Button variant="outline" className="min-h-11" disabled={!moves} onClick={copyMoves}>
              Copy moves
            </Button>
          </div>
          {moves && moves.length > 0 && (
            <div className="rounded-md border p-3">
              <Label className="mb-1 block">Move sequence</Label>
              <p className="break-all font-mono text-xs text-muted-foreground">
                {moves.map((m) => `B${m.id}${m.dr > 0 ? 'D' : m.dr < 0 ? 'U' : ''}${m.dc > 0 ? 'R' : m.dc < 0 ? 'L' : ''}`).join(' ')}
              </p>
            </div>
          )}
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Click a block to move it. In goal mode, click a block then click its destination.
      </p>
    </div>
  )
}
