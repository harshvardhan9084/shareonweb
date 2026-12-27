'use client'

// Draft Pick Order — randomly generates pick orders for board game drafts
// (snake, linear, or auction). Everything runs on-device with Math.random.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Card, CardContent } from '@/components/ui/card'
import { Shuffle, Copy, Plus, X } from 'lucide-react'

const DEFAULTS = { style: 'snake' as 'snake' | 'linear' | 'auction' }

type DraftStyle = 'snake' | 'linear' | 'auction'

interface PickRow {
  round: number
  picks: string[]
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function generateOrder(players: string[], style: DraftStyle, rounds: number): PickRow[] {
  const rows: PickRow[] = []
  for (let r = 0; r < rounds; r++) {
    const shuffled = shuffleArray(players)
    if (style === 'snake' && r % 2 === 1) {
      shuffled.reverse()
    }
    rows.push({ round: r + 1, picks: shuffled })
  }
  return rows
}

export function BoardGamePickOrderDraftTool() {
  const [names, setNames] = useState<string[]>(['', ''])
  const [rounds, setRounds] = useState(4)
  const [rows, setRows] = useState<PickRow[] | null>(null)
  const [settings, set] = useToolSettings('board-game-pick-order-draft', DEFAULTS)

  const validNames = useMemo(() => names.map(n => n.trim()).filter(Boolean), [names])

  const run = useCallback(() => {
    if (validNames.length < 2) {
      toast.error('Drafting requires at least two players.')
      return
    }
    const r = Math.max(1, Math.min(10, rounds))
    setRows(generateOrder(validNames, settings.style, r))
  }, [validNames, settings.style, rounds])

  const reshuffle = useCallback(() => {
    if (validNames.length < 2) {
      toast.error('Add at least two player names first.')
      return
    }
    setRows(generateOrder(validNames, settings.style, rounds))
  }, [validNames, settings.style, rounds])

  const copyAll = useCallback(() => {
    if (!rows) return
    const lines = rows.map(r => `Round ${r.round}: ${r.picks.join(' → ')}`).join('\n')
    copyWithFeedback(lines)
  }, [rows])

  const updateName = useCallback((idx: number, value: string) => {
    setNames(prev => prev.map((n, i) => i === idx ? value : n))
  }, [])

  const addPlayer = useCallback(() => {
    if (names.length >= 12) {
      toast.error('Maximum 12 players.')
      return
    }
    setNames(prev => [...prev, ''])
  }, [names.length])

  const removePlayer = useCallback((idx: number) => {
    if (names.length <= 2) {
      toast.error('Need at least two player slots.')
      return
    }
    setNames(prev => prev.filter((_, i) => i !== idx))
  }, [names.length])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This runs entirely in your browser. No player data is sent anywhere." />

      <div className="space-y-2">
        <Label>Players</Label>
        <div className="space-y-2">
          {names.map((n, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={n}
                onChange={e => updateName(i, e.target.value)}
                placeholder={`Player ${i + 1}`}
                className="min-h-11 flex-1"
                aria-label={`Player ${i + 1} name`}
              />
              <Button
                variant="outline"
                size="icon"
                className="min-h-11 min-w-11 shrink-0"
                onClick={() => removePlayer(i)}
                aria-label={`Remove player ${i + 1}`}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="min-h-11" onClick={addPlayer}>
          <Plus className="mr-2 h-4 w-4" /> Add player
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="style-select">Draft style</Label>
          <Select value={settings.style} onValueChange={(v: DraftStyle) => set({ style: v })}>
            <SelectTrigger id="style-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select style" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="snake">Snake</SelectItem>
              <SelectItem value="linear">Linear</SelectItem>
              <SelectItem value="auction">Auction</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rounds">Rounds (1–10)</Label>
          <Input
            id="rounds"
            type="number"
            min={1}
            max={10}
            value={rounds}
            onChange={e => setRounds(parseInt(e.target.value) || 1)}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">
          <Shuffle className="mr-2 h-4 w-4" /> Generate
        </Button>
        <Button variant="outline" onClick={reshuffle} className="min-h-11">
          Reshuffle
        </Button>
        {rows && (
          <Button variant="outline" onClick={copyAll} className="min-h-11">
            <Copy className="mr-2 h-4 w-4" /> Copy
          </Button>
        )}
      </div>

      {rows && (
        <div className="space-y-3">
          {rows.map(row => (
            <Card key={row.round}>
              <CardContent className="p-4">
                <p className="mb-2 text-sm font-medium text-muted-foreground">Round {row.round}</p>
                <div className="flex flex-wrap gap-2">
                  {row.picks.map((p, i) => (
                    <span
                      key={i}
                      className="rounded-md border bg-background px-3 py-1.5 text-sm"
                    >
                      {i + 1}. {p}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
