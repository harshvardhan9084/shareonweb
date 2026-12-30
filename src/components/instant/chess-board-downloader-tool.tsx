'use client'

// Chess Board Downloader — renders a chess position (FEN or move list) as a
// high-quality board image. All drawing uses the Canvas API in this tab;
// nothing is uploaded.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { downloadBlob } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  squareSize: 64,
  pieceStyle: 'standard',
  lightColor: '#f0d9b5',
  darkColor: '#b58863',
}

const PIECE_GLYPHS: Record<string, string> = {
  '': '♔', 'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
  'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟',
}

const MERIDA_GLYPHS: Record<string, string> = {
  '': '♔', 'K': '♔', 'Q': '♕', 'R': '♖', 'B': '♗', 'N': '♘', 'P': '♙',
  'k': '♚', 'q': '♛', 'r': '♜', 'b': '♝', 'n': '♞', 'p': '♟',
}

function parseFen(fen: string): (string | null)[] {
  const board: (string | null)[] = new Array(64).fill(null)
  const parts = fen.trim().split(/\s+/)
  if (parts.length < 1) return board
  const rows = parts[0].split('/')
  if (rows.length !== 8) return board
  rows.forEach((row, r) => {
    let f = 0
    for (const ch of row) {
      if (/[1-8]/.test(ch)) {
        f += parseInt(ch, 10)
      } else if (/[prnbqkPRNBQK]/.test(ch)) {
        if (f < 8) board[r * 8 + f] = ch
        f += 1
      }
    }
  })
  return board
}

function movesToFen(moves: string): string {
  const tokens = moves.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  let board = parseFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
  let side: 'w' | 'b' = 'w'
  const files = 'abcdefgh'
  for (const token of tokens) {
    if (/^[KQRBN]?[a-h][1-8]x?[a-h][1-8][QRBN]?$/.test(token)) {
      const fromFile = files.indexOf(token[0])
      const fromRank = 8 - parseInt(token[1], 10)
      const toFile = files.indexOf(token[2])
      const toRank = 8 - parseInt(token[3], 10)
      const piece = board[fromRank * 8 + fromFile]
      board[toRank * 8 + toFile] = piece
      board[fromRank * 8 + fromFile] = null
      if (token.includes('x') && !piece) {
        // capture with pawn
        board[toRank * 8 + toFile] = side === 'w' ? 'P' : 'p'
      }
      if (token.length > 4) {
        board[toRank * 8 + toFile] = side === 'w' ? token[4] : token[4].toLowerCase()
      }
      side = side === 'w' ? 'b' : 'w'
    } else if (/^O-O(-O)?$/.test(token)) {
      const rank = side === 'w' ? 7 : 0
      if (token === 'O-O') {
        board[rank * 8 + 5] = board[rank * 8 + 4]
        board[rank * 8 + 7] = board[rank * 8 + 6]
        board[rank * 8 + 4] = null
        board[rank * 8 + 6] = null
      } else {
        board[rank * 8 + 3] = board[rank * 8 + 4]
        board[rank * 8 + 0] = board[rank * 8 + 2]
        board[rank * 8 + 4] = null
        board[rank * 8 + 2] = null
      }
      side = side === 'w' ? 'b' : 'w'
    }
  }
  const fenRows: string[] = []
  for (let r = 0; r < 8; r++) {
    let row = ''
    let empty = 0
    for (let f = 0; f < 8; f++) {
      const p = board[r * 8 + f]
      if (p) {
        if (empty > 0) { row += empty; empty = 0 }
        row += p
      } else {
        empty += 1
      }
    }
    if (empty > 0) row += empty
    fenRows.push(row)
  }
  return fenRows.join('/') + ` ${side} KQkq - 0 1`
}

function renderBoard(
  canvas: HTMLCanvasElement,
  board: (string | null)[],
  squareSize: number,
  pieceStyle: string,
  lightColor: string,
  darkColor: string,
) {
  const size = squareSize * 8
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      ctx.fillStyle = (r + f) % 2 === 0 ? lightColor : darkColor
      ctx.fillRect(f * squareSize, r * squareSize, squareSize, squareSize)
      const piece = board[r * 8 + f]
      if (piece) {
        const glyphs = pieceStyle === 'merida' ? MERIDA_GLYPHS : PIECE_GLYPHS
        const glyph = glyphs[piece] || ''
        if (glyph) {
          ctx.font = `${Math.floor(squareSize * 0.8)}px serif`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillStyle = piece === piece.toLowerCase() ? '#1a1a1a' : '#ffffff'
          ctx.fillText(glyph, f * squareSize + squareSize / 2, r * squareSize + squareSize / 2 + squareSize * 0.05)
        }
      }
    }
  }
}

export function ChessBoardDownloaderTool() {
  const [input, setInput] = useState('')
  const [board, setBoard] = useState<(string | null)[]>(() => parseFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [settings, set] = useToolSettings('chess-board-downloader', DEFAULTS)

  const updateBoard = useCallback(() => {
    const text = input.trim()
    if (!text) {
      setBoard(parseFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'))
      return
    }
    if (text.includes('/')) {
      const fen = parseFen(text)
      if (fen.some((p) => p !== null)) {
        setBoard(fen)
      } else {
        toast.error('That FEN does not look valid.')
      }
    } else {
      setBoard(parseFen(movesToFen(text)))
    }
  }, [input])

  useEffect(() => {
    const t = window.setTimeout(updateBoard, 0)
    return () => window.clearTimeout(t)
  }, [updateBoard])

  useEffect(() => {
    if (canvasRef.current) {
      renderBoard(canvasRef.current, board, settings.squareSize, settings.pieceStyle, settings.lightColor, settings.darkColor)
    }
  }, [board, settings])

  const downloadPng = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'chess-board.png')
    }, 'image/png')
  }, [])

  const copyImage = useCallback(async () => {
    if (!canvasRef.current) return
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvasRef.current!.toBlob(resolve, 'image/png'))
      if (!blob) {
        toast.error('Could not copy image. Try downloading instead.')
        return
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast.success('Board image copied to clipboard.')
    } catch {
      toast.error('Could not copy image. Try downloading instead.')
    }
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your position never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="fen-input">FEN or moves</Label>
        <Input
          id="fen-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
          className="min-h-11"
        />
        <p className="text-sm text-muted-foreground">Leave blank for the starting position. Moves like &quot;e4 e5 Nf3&quot; also work.</p>
      </div>
      <div className="flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label htmlFor="square-size">Square size: {settings.squareSize}px</Label>
          <Slider
            id="square-size"
            min={32}
            max={128}
            step={4}
            value={[settings.squareSize]}
            onValueChange={(v) => set({ squareSize: v[0] })}
            className="w-48"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="piece-style">Piece style</Label>
          <Select value={settings.pieceStyle} onValueChange={(v) => set({ pieceStyle: v })}>
            <SelectTrigger id="piece-style" className="min-h-11 w-40">
              <SelectValue placeholder="Style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard</SelectItem>
              <SelectItem value="merida">Merida</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="light-color">Light square</Label>
          <Input
            id="light-color"
            type="color"
            value={settings.lightColor}
            onChange={(e) => set({ lightColor: e.target.value })}
            className="h-11 w-16 p-1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dark-color">Dark square</Label>
          <Input
            id="dark-color"
            type="color"
            value={settings.darkColor}
            onChange={(e) => set({ darkColor: e.target.value })}
            className="h-11 w-16 p-1"
          />
        </div>
      </div>
      <div className="flex flex-col items-center gap-4">
        <canvas ref={canvasRef} className="rounded-md border border-border shadow-sm" />
        <div className="flex flex-wrap gap-2">
          <Button onClick={downloadPng} className="min-h-11">Download PNG</Button>
          <Button variant="outline" onClick={copyImage} className="min-h-11">Copy Image</Button>
        </div>
      </div>
    </div>
  )
}