'use client'

// Puzzle Ranker — ranks chess puzzles by difficulty from FEN + solution lines.
// All parsing and scoring happens in the browser; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { DownloadAllButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {}

type Puzzle = {
  fen: string
  solution: string
  material: number
  depth: number
  mateDistance: number
  score: number
}

const PIECE_VALUES: Record<string, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9, k: 0,
  P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0,
}

function parseFEN(fen: string) {
  const board = fen.split(' ')[0] ?? ''
  let material = 0
  for (const ch of board) {
    if (PIECE_VALUES[ch] !== undefined) material += PIECE_VALUES[ch]
  }
  return material
}

function parseSolution(solution: string) {
  const clean = solution.trim().replace(/\d+\./g, ' ').replace(/\s+/g, ' ').trim()
  return clean ? clean.split(' ') : []
}

function mateDistance(solution: string[]) {
  const last = solution[solution.length - 1] ?? ''
  if (/[+#]$/.test(last)) return 0
  return Math.max(0, solution.length - 2)
}

function scorePuzzle(fen: string, solution: string): Puzzle {
  const material = parseFEN(fen)
  const moves = parseSolution(solution)
  const depth = moves.length
  const md = mateDistance(moves)
  const score = Math.round(Math.min(10, Math.max(1, 1 + material * 0.4 + depth * 0.8 + (10 - md) * 0.3)))
  return { fen, solution: solution.trim(), material, depth, mateDistance: md, score }
}

function parseInput(text: string): Puzzle[] {
  const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean)
  const puzzles: Puzzle[] = []
  for (let i = 0; i < lines.length; i += 2) {
    const fen = lines[i] ?? ''
    const solution = lines[i + 1] ?? ''
    if (!fen || !solution) continue
    puzzles.push(scorePuzzle(fen, solution))
  }
  return puzzles
}

function toCSV(puzzles: Puzzle[]) {
  const header = 'Rank,FEN,Solution,Material,Depth,CheckmateDistance,Score'
  const rows = puzzles.map((p, i) => `${i + 1},"${p.fen.replace(/"/g, '""')}","${p.solution.replace(/"/g, '""')}",${p.material},${p.depth},${p.mateDistance},${p.score}`)
  return [header, ...rows].join('\n')
}

export function PuzzleChessPuzzleRankerTool() {
  const [input, setInput] = useState('')
  const [puzzles, setPuzzles] = useState<Puzzle[]>([])
  const [, set] = useToolSettings('puzzle-chess-puzzle-ranker', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some FEN + solution lines first.')
      return
    }
    const parsed = parseInput(input)
    if (!parsed.length) {
      toast.error('No valid puzzle pairs found. Expected FEN on one line, solution on the next.')
      return
    }
    parsed.sort((a, b) => b.score - a.score)
    setPuzzles(parsed)
    toast.success(`Ranked ${parsed.length} puzzle${parsed.length === 1 ? '' : 's'}.`)
  }, [input])

  const csv = useMemo(() => (puzzles.length ? toCSV(puzzles) : ''), [puzzles])

  const exportCSV = useCallback(() => {
    if (!csv) {
      toast.error('Run the ranker first.')
      return
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'chess-puzzle-rankings.csv')
  }, [csv])

  const handleClear = useCallback(() => {
    setInput('')
    setPuzzles([])
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your FEN and solution lines are parsed entirely in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="puzzle-input">Puzzles (FEN line followed by solution line)</Label>
        <Textarea
          id="puzzle-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3\nNxe5 d6 Nf3 Nxe4\n...'}
          className="min-h-44 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Rank Puzzles</Button>
        <Button variant="outline" onClick={exportCSV} className="min-h-11" disabled={!puzzles.length}>Export CSV</Button>
        <TwoStepClear
          question="Clear all puzzles and results?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Cancel"
        />
      </div>

      {puzzles.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Ranked Results</h2>
            <div className="flex gap-2">
              <DownloadAllButton
                files={[{ name: 'chess-puzzle-rankings.csv', blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }) }]}
                archiveName="chess-puzzle-rankings.zip"
              />
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(csv)}>Copy CSV</Button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Rank</TableHead>
                  <TableHead>FEN</TableHead>
                  <TableHead>Solution</TableHead>
                  <TableHead className="text-right">Material</TableHead>
                  <TableHead className="text-right">Depth</TableHead>
                  <TableHead className="text-right">Mate Dist</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {puzzles.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{i + 1}</TableCell>
                    <TableCell className="max-w-48 truncate font-mono text-xs">{p.fen}</TableCell>
                    <TableCell className="max-w-40 truncate font-mono text-xs">{p.solution}</TableCell>
                    <TableCell className="text-right">{p.material}</TableCell>
                    <TableCell className="text-right">{p.depth}</TableCell>
                    <TableCell className="text-right">{p.mateDistance}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant={p.score >= 8 ? 'destructive' : p.score >= 5 ? 'default' : 'secondary'}>{p.score}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}