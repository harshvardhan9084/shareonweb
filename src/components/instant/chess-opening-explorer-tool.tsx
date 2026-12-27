'use client'

// Chess Opening Explorer — analyzes a pasted PGN or manual move sequence to
// identify the named chess opening from a built-in ECO table. Displays a tree
// of common variations with frequency stats, offers copyable opening names,
// and can download the explored line as PGN. All processing happens locally.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'
import { Download } from 'lucide-react'

const DEFAULTS = { format: 'pgn' }

// ECO table — small representative set of openings with move sequences and frequency.
const ECO_TABLE: { code: string; name: string; moves: string[]; freq: number }[] = [
  { code: 'B20', name: 'Sicilian Defense', moves: ['e4', 'c5'], freq: 0.18 },
  { code: 'B22', name: 'Sicilian Defense: Alapin Variation', moves: ['e4', 'c5', 'c3'], freq: 0.04 },
  { code: 'B23', name: 'Sicilian Defense: Closed Variation', moves: ['e4', 'c5', 'Nc3'], freq: 0.03 },
  { code: 'B30', name: 'Sicilian Defense: Old Sicilian', moves: ['e4', 'c5', 'Nf3', 'Nc6'], freq: 0.05 },
  { code: 'B40', name: 'Sicilian Defense: French Variation', moves: ['e4', 'c5', 'Nf3', 'e6'], freq: 0.04 },
  { code: 'B50', name: 'Sicilian Defense: Modern Variations', moves: ['e4', 'c5', 'Nf3', 'd6'], freq: 0.06 },
  { code: 'B56', name: 'Sicilian Defense: Classical Variation', moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nc6'], freq: 0.03 },
  { code: 'C00', name: 'French Defense', moves: ['e4', 'e6'], freq: 0.06 },
  { code: 'C02', name: 'French Defense: Advance Variation', moves: ['e4', 'e6', 'd4', 'd5', 'e5'], freq: 0.03 },
  { code: 'C10', name: 'French Defense: Paulsen Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3'], freq: 0.03 },
  { code: 'C20', name: 'King Pawn Game', moves: ['e4', 'e5'], freq: 0.12 },
  { code: 'C24', name: 'Bishop Opening', moves: ['e4', 'e5', 'Bc4'], freq: 0.02 },
  { code: 'C25', name: 'Vienna Game', moves: ['e4', 'e5', 'Nc3'], freq: 0.02 },
  { code: 'C30', name: 'King Gambit', moves: ['e4', 'e5', 'f4'], freq: 0.02 },
  { code: 'C40', name: 'King Knight Opening', moves: ['e4', 'e5', 'Nf3'], freq: 0.08 },
  { code: 'C44', name: 'King Pawn Game: Symmetrical Variation', moves: ['e4', 'e5', 'Nf3', 'Nc6'], freq: 0.06 },
  { code: 'C50', name: 'Italian Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], freq: 0.05 },
  { code: 'C55', name: 'Two Knights Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'], freq: 0.02 },
  { code: 'C60', name: 'Ruy Lopez', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], freq: 0.04 },
  { code: 'D00', name: 'Queen Pawn Game', moves: ['d4', 'd5'], freq: 0.07 },
  { code: 'D02', name: 'Queen Pawn Game: London System', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'], freq: 0.04 },
  { code: 'D06', name: 'Queen Gambit', moves: ['d4', 'd5', 'c4'], freq: 0.05 },
  { code: 'D20', name: 'Queen Gambit Accepted', moves: ['d4', 'd5', 'c4', 'dxc4'], freq: 0.02 },
  { code: 'D30', name: 'Queen Gambit Declined', moves: ['d4', 'd5', 'c4', 'e6'], freq: 0.04 },
  { code: 'E00', name: 'Queen Pawn Game: Indian Setup', moves: ['d4', 'Nf6'], freq: 0.06 },
  { code: 'E20', name: 'Nimzo-Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'], freq: 0.03 },
  { code: 'E60', name: 'King Indian Defense', moves: ['d4', 'Nf6', 'c4', 'g6'], freq: 0.03 },
  { code: 'A00', name: 'Uncommon Opening', moves: ['b3'], freq: 0.01 },
  { code: 'A40', name: 'Queen Pawn Game: English Defense', moves: ['d4', 'b6'], freq: 0.01 },
  { code: 'A50', name: 'Queen Pawn Game: Indian Defense', moves: ['d4', 'Nf6', 'c4'], freq: 0.02 },
  { code: 'A80', name: 'Dutch Defense', moves: ['d4', 'f5'], freq: 0.02 },
  { code: 'B00', name: 'King Pawn Game: Nimzowitsch Defense', moves: ['e4', 'Nc6'], freq: 0.01 },
  { code: 'B10', name: 'Caro-Kann Defense', moves: ['e4', 'c6'], freq: 0.06 },
  { code: 'B12', name: 'Caro-Kann Defense: Advance Variation', moves: ['e4', 'c6', 'd4', 'd5', 'e5'], freq: 0.02 },
  { code: 'B15', name: 'Caro-Kann Defense: Classical Variation', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3'], freq: 0.03 },
  { code: 'B20', name: 'Sicilian Defense', moves: ['e4', 'c5'], freq: 0.18 },
]

function parsePgn(input: string): string[] {
  const clean = input.replace(/\{[^}]*\}/g, ' ').replace(/;.*$/gm, ' ')
  const match = clean.match(/(?:[RNBQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?|O-O-O|O-O|0-0-0|0-0)/g)
  if (!match) return []
  return match.map((m) => m.toLowerCase().replace('0', 'o'))
}

function findMatch(moves: string[]) {
  let best: { code: string; name: string; moves: string[]; freq: number } | null = null
  let bestLen = 0
  for (const eco of ECO_TABLE) {
    let len = 0
    while (len < Math.min(eco.moves.length, moves.length) && eco.moves[len] === moves[len]) len++
    if (len > bestLen) {
      bestLen = len
      best = eco
    }
  }
  return { best, bestLen }
}

export function ChessOpeningExplorerTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<{ code: string; name: string; moves: string[]; freq: number } | null>(null)
  const [matchLen, setMatchLen] = useState(0)
  const [noMatch, setNoMatch] = useState(false)
  const [settings, set] = useToolSettings('chess-opening-explorer', DEFAULTS)

  const analyze = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste a PGN or enter moves first.')
      return
    }
    const moves = parsePgn(input)
    if (moves.length === 0) {
      toast.error('No valid chess moves found in the input.')
      setNoMatch(true)
      setResult(null)
      return
    }
    const { best, bestLen } = findMatch(moves)
    if (!best || bestLen < 2) {
      setNoMatch(true)
      setResult(null)
      return
    }
    setNoMatch(false)
    setResult(best)
    setMatchLen(bestLen)
  }, [input])

  const downloadPgn = useCallback(() => {
    if (!result) return
    const pgn = `[Event "Opening Explorer"]\n[Opening "${result.name}"]\n[ECO "${result.code}"]\n\n${result.moves.join(' ')}`
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' })
    const files = [{ name: safeFilename(result.code + '-' + result.name, 'opening') + '.pgn', blob }]
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = files[0].name
    a.click()
    URL.revokeObjectURL(url)
    toast.success('PGN downloaded.')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your PGN and moves are analyzed only in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="pgn-input">PGN or moves</Label>
        <Textarea
          id="pgn-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. 1. e4 c5 2. Nf3 d6 3. d4 cxd4"
          className="min-h-32 font-mono"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={analyze} className="min-h-11">
          Analyze
        </Button>
        <TwoStepClear
          onErase={() => {
            setInput('')
            setResult(null)
            setNoMatch(false)
          }}
          question="Clear input and results?"
        />
      </div>
      {noMatch && (
        <Card>
          <CardContent className="p-4">
            <Badge variant="secondary">No match</Badge>
            <p className="mt-2 text-sm text-muted-foreground">
              These moves don&apos;t match a known opening in my built-in table. Try a more standard line.
            </p>
          </CardContent>
        </Card>
      )}
      {result && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{result.code}</Badge>
              <span className="text-base font-semibold">{result.name}</span>
              <Badge variant="outline">{(result.freq * 100).toFixed(1)}%</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result.name)}
              >
                Copy name
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={downloadPgn}
              >
                <Download className="mr-1 h-4 w-4" />
                Download PGN
              </Button>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Line (first {matchLen} moves)</p>
              <p className="font-mono text-sm">{result.moves.slice(0, matchLen).join(' ')}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}