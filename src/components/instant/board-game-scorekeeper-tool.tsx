'use client'

// Board Game Scorekeeper — track scores for 2-8 players across rounds,
// with undo, reset, and CSV/text export. All data stays on this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { playerCount: 2 }

interface Player {
  name: string
  score: number
}

export function BoardGameScorekeeperTool() {
  const [settings, set] = useToolSettings('board-game-scorekeeper', DEFAULTS)
  const [players, setPlayers] = useState<Player[]>(() =>
    Array.from({ length: settings.playerCount }, (_, i) => ({
      name: `Player ${i + 1}`,
      score: 0,
    }))
  )
  const [history, setHistory] = useState<Player[][]>([])

  const updatePlayers = useCallback((next: Player[]) => {
    setHistory((h) => [...h, players])
    setPlayers(next)
  }, [players])

  const addPlayer = useCallback(() => {
    if (players.length >= 8) {
      toast.error('Maximum 8 players.')
      return
    }
    setPlayers((p) => [...p, { name: `Player ${p.length + 1}`, score: 0 }])
  }, [players.length])

  const removePlayer = useCallback((index: number) => {
    if (players.length <= 2) {
      toast.error('Need at least 2 players.')
      return
    }
    updatePlayers(players.filter((_, i) => i !== index))
  }, [players, updatePlayers])

  const changeName = useCallback((index: number, name: string) => {
    setPlayers((p) => p.map((pl, i) => (i === index ? { ...pl, name } : pl)))
  }, [])

  const adjustScore = useCallback((index: number, delta: number) => {
    updatePlayers(players.map((pl, i) => (i === index ? { ...pl, score: pl.score + delta } : pl)))
  }, [players, updatePlayers])

  const undo = useCallback(() => {
    if (history.length === 0) {
      toast.error('Nothing to undo.')
      return
    }
    const prev = history[history.length - 1]
    setHistory((h) => h.slice(0, -1))
    setPlayers(prev)
  }, [history])

  const resetGame = useCallback(() => {
    setPlayers((p) => p.map((pl) => ({ ...pl, score: 0 })))
    setHistory([])
    toast.success('Game reset.')
  }, [])

  const exportCSV = useCallback(() => {
    if (players.length === 0) return
    const rows = ['Player,Score', ...players.map((p) => `${p.name},${p.score}`)]
    const csv = rows.join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'scores.csv')
  }, [players])

  const shareText = useCallback(async () => {
    const lines = players.map((p, i) => `${i + 1}. ${p.name}: ${p.score}`)
    const text = `Final Scores:\n${lines.join('\n')}`
    await copyWithFeedback(text)
  }, [players])

  const leaderIndex = players.reduce(
    (best, p, i, arr) => (p.score > arr[best].score ? i : best),
    0
  )

  const handlePlayerCountChange = useCallback((value: string) => {
    const count = parseInt(value, 10)
    set({ playerCount: count })
    setPlayers(() =>
      Array.from({ length: count }, (_, i) => ({
        name: `Player ${i + 1}`,
        score: 0,
      }))
    )
    setHistory([])
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All scores and game state stay in this tab — nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="player-count">Players</Label>
        <Select value={String(settings.playerCount)} onValueChange={handlePlayerCountChange}>
          <SelectTrigger id="player-count" className="min-h-11 w-full sm:w-40">
            <SelectValue placeholder="Select players" />
          </SelectTrigger>
          <SelectContent>
            {[2, 3, 4, 5, 6, 7, 8].map((n) => (
              <SelectItem key={n} value={String(n)}>{n}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {players.map((player, index) => (
          <div key={index} className="rounded-lg border border-border p-3">
            <div className="flex items-center gap-2">
              <Input
                value={player.name}
                onChange={(e) => changeName(index, e.target.value)}
                aria-label={`Player ${index + 1} name`}
                className="min-h-11 flex-1"
              />
              {index === leaderIndex && players.length > 1 && (
                <span className="text-sm font-medium text-emerald-600">Leader</span>
              )}
              <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removePlayer(index)}>
                Remove
              </Button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Button variant="outline" size="sm" className="min-h-11 w-10" onClick={() => adjustScore(index, -1)}>
                −
              </Button>
              <span className="min-w-12 text-center text-lg font-semibold" aria-live="polite">
                {player.score}
              </span>
              <Button variant="outline" size="sm" className="min-h-11 w-10" onClick={() => adjustScore(index, 1)}>
                +
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={addPlayer}>
          Add Player
        </Button>
        <Button variant="outline" className="min-h-11" onClick={undo}>
          Undo
        </Button>
        <TwoStepClear
          onErase={resetGame}
          question="Reset all scores to 0?"
        />
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button variant="outline" className="min-h-11" onClick={exportCSV}>
          Export CSV
        </Button>
        <Button variant="outline" className="min-h-11" onClick={shareText}>
          Copy Summary
        </Button>
      </div>
    </div>
  )
}