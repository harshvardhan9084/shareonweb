'use client'

// FEN Builder — place chess pieces on an 8x8 board and generate a FEN string.
// Everything is local: the board state lives in React state and the FEN is
// built with plain string logic in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = { flipped: false }

const PIECES = ['P', 'N', 'B', 'R', 'Q', 'K'] as const
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

const EMPTY_BOARD: (string | null)[] = Array(64).fill(null)

const STARTING_POSITION: (string | null)[] = [...EMPTY_BOARD]
const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']
for (let i = 0; i < 8; i++) {
  STARTING_POSITION[i] = backRank[i]
  STARTING_POSITION[i + 8] = 'P'
  STARTING_POSITION[i + 48] = backRank[i].toLowerCase()
  STARTING_POSITION[i + 56] = 'p'
}

function boardToFen(board: (string | null)[]): string {
  const rows: string[] = []
  for (let r = 0; r < 8; r++) {
    let row = ''
    let empty = 0
    for (let c = 0; c < 8; c++) {
      const piece = board[r * 8 + c]
      if (piece) {
        if (empty > 0) { row += String(empty); empty = 0 }
        row += piece
      } else {
        empty++
      }
    }
    if (empty > 0) row += String(empty)
    rows.push(row)
  }
  return rows.join('/') + ' w - - 0 1'
}

function validateBoard(board: (string | null)[]): string | null {
  let whiteKings = 0
  let blackKings = 0
  for (let i = 0; i < 64; i++) {
    const p = board[i]
    if (!p) continue
    if (p === 'K') whiteKings++
    if (p === 'k') blackKings++
    const rank = Math.floor(i / 8)
    if ((p === 'P' && rank === 7) || (p === 'p' && rank === 0)) {
      return 'Pawns cannot be on the first or last rank.'
    }
  }
  if (whiteKings !== 1) return 'White must have exactly one king.'
  if (blackKings !== 1) return 'Black must have exactly one king.'
  return null
}

export function ChessFenBuilderTool() {
  const [board, setBoard] = useState<(string | null)[]>(STARTING_POSITION)
  const [selectedPiece, setSelectedPiece] = useState<string>('P')
  const [selectedColor, setSelectedColor] = useState<string>('w')
  const [settings, set] = useToolSettings('chess-fen-builder', DEFAULTS)

  const fen = boardToFen(board)

  const handleSquareClick = useCallback((index: number) => {
    setBoard((prev) => {
      const next = [...prev]
      if (next[index]) {
        next[index] = null
      } else {
        const piece = selectedColor === 'w' ? selectedPiece : selectedPiece.toLowerCase()
        next[index] = piece
      }
      return next
    })
  }, [selectedPiece, selectedColor])

  const handleSquareContextMenu = useCallback((e: React.MouseEvent, index: number) => {
    e.preventDefault()
    setBoard((prev) => {
      const next = [...prev]
      next[index] = null
      return next
    })
  }, [])

  const loadPosition = useCallback((position: (string | null)[]) => {
    setBoard([...position])
  }, [])

  const copyFen = useCallback(() => {
    const error = validateBoard(board)
    if (error) {
      toast.error(error)
      return
    }
    copyWithFeedback(fen)
  }, [board, fen])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No piece positions are sent anywhere." />

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label>Piece</Label>
          <Select value={selectedPiece} onValueChange={setSelectedPiece}>
            <SelectTrigger id="piece-select" className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PIECES.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Color</Label>
          <Select value={selectedColor} onValueChange={setSelectedColor}>
            <SelectTrigger id="color-select" className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="w">White</SelectItem>
              <SelectItem value="b">Black</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 pb-1">
          <Switch
            id="flip"
            checked={settings.flipped}
            onCheckedChange={(v) => set({ flipped: v })}
          />
          <Label htmlFor="flip">Flip board</Label>
        </div>

        <Button variant="outline" className="min-h-11" onClick={() => loadPosition(STARTING_POSITION)}>
          Start position
        </Button>
        <Button variant="outline" className="min-h-11" onClick={() => loadPosition(EMPTY_BOARD)}>
          Clear board
        </Button>
      </div>

      <div
        className="grid grid-cols-8 gap-0 rounded-md border border-border overflow-hidden"
        style={{ width: '100%', maxWidth: 480 }}
        aria-label="Chess board"
      >
        {Array.from({ length: 64 }, (_, i) => {
          const row = Math.floor(i / 8)
          const col = i % 8
          const displayRow = settings.flipped ? 7 - row : row
          const displayCol = settings.flipped ? 7 - col : col
          const displayIndex = displayRow * 8 + displayCol
          const piece = board[displayIndex]
          const isLight = (row + col) % 2 === 0
          return (
            <button
              key={i}
              type="button"
              onClick={() => handleSquareClick(displayIndex)}
              onContextMenu={(e) => handleSquareContextMenu(e, displayIndex)}
              className={cn(
                'flex aspect-square items-center justify-center text-2xl font-bold select-none min-h-11',
                isLight ? 'bg-muted' : 'bg-muted-foreground/20'
              )}
              aria-label={`${FILES[col]}${8 - row}${piece ? ' ' + piece : ''}`}
            >
              {piece || ''}
            </button>
          )
        })}
      </div>

      <div className="space-y-2">
        <Label htmlFor="fen-output">FEN</Label>
        <div className="flex items-center gap-2">
          <code
            id="fen-output"
            className="flex-1 break-all rounded-md border border-border bg-background p-3 text-sm"
          >
            {fen}
          </code>
          <Button variant="outline" className="min-h-11 shrink-0" onClick={copyFen}>
            Copy
          </Button>
        </div>
      </div>
    </div>
  )
}
