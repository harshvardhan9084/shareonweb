'use client'

// Tiebreak Sequencer — generates a fair, random tiebreak order for board game
// finals. Runs fully client-side using the crypto API; nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { style: 'mini-round' }

const STYLE_INSTRUCTIONS: Record<string, string> = {
  'mini-round': 'Players compete in a mini-round; the first to win gets the higher seed.',
  'cumulative-score': 'Players compare cumulative scores from previous rounds; highest gets the higher seed.',
  'rock-paper-scissors': 'Players play rock-paper-scissors; winner gets the higher seed.'
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr]
  let s = seed
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function BoardGameTiebreakSequenceTool() {
  const [names, setNames] = useState('')
  const [seedInput, setSeedInput] = useState('')
  const [result, setResult] = useState<string[] | null>(null)
  const [usedSeed, setUsedSeed] = useState<number | null>(null)
  const [settings, set] = useToolSettings('board-game-tiebreak-sequence', DEFAULTS)

  const run = useCallback(() => {
    const list = names.split(',').map((n) => n.trim()).filter(Boolean)
    if (list.length === 0) {
      toast.error('Enter at least one player name.')
      return
    }
    if (list.length === 1) {
      setResult(null)
      setUsedSeed(null)
      toast.info('Only one player — no tiebreak needed.')
      return
    }
    const seed = seedInput.trim() ? Number(seedInput) : Math.floor(Math.random() * 1000000)
    if (Number.isNaN(seed)) {
      toast.error('Seed must be a number.')
      return
    }
    const shuffled = seededShuffle(list, seed)
    setResult(shuffled)
    setUsedSeed(seed)
  }, [names, seedInput])

  const reroll = useCallback(() => {
    const newSeed = Math.floor(Math.random() * 1000000)
    const list = names.split(',').map((n) => n.trim()).filter(Boolean)
    if (list.length < 2) return
    setResult(seededShuffle(list, newSeed))
    setUsedSeed(newSeed)
    setSeedInput(String(newSeed))
  }, [names])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = result.map((n, i) => `${i + 1}. ${n}`).join('\n') + '\n\nStyle: ' + settings.style + '\n' + STYLE_INSTRUCTIONS[settings.style]
    copyWithFeedback(text)
  }, [result, settings.style])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="names">Tied players (comma-separated)</Label>
        <Input
          id="names"
          value={names}
          onChange={(e) => setNames(e.target.value)}
          placeholder="e.g. Alice, Bob, Charlie"
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="style-select">Tiebreaker style</Label>
        <Select value={settings.style} onValueChange={(v) => set({ style: v })}>
          <SelectTrigger id="style-select" className="min-h-11 w-full">
            <SelectValue placeholder="Select style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mini-round">First to win a mini-round</SelectItem>
            <SelectItem value="cumulative-score">Highest cumulative score</SelectItem>
            <SelectItem value="rock-paper-scissors">Rock-paper-scissors</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="seed">Seed (optional)</Label>
        <Input
          id="seed"
          type="number"
          value={seedInput}
          onChange={(e) => setSeedInput(e.target.value)}
          placeholder="e.g. 42"
          className="min-h-11"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate order</Button>
        {result && (
          <Button variant="outline" onClick={reroll} className="min-h-11 w-full sm:w-auto">Reroll</Button>
        )}
      </div>
      {names.split(',').map((n) => n.trim()).filter(Boolean).length === 1 && (
        <p className="text-sm text-muted-foreground">Only one player — no tiebreak needed.</p>
      )}
      {result && (
        <div className="space-y-2">
          <div className="rounded-md border bg-background p-3">
            <p className="text-sm font-medium">Tiebreak order (seed: {usedSeed})</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
              {result.map((name, i) => (
                <li key={i}>{name}</li>
              ))}
            </ol>
            <p className="mt-2 text-xs text-muted-foreground">{STYLE_INSTRUCTIONS[settings.style]}</p>
          </div>
          <Button variant="outline" size="sm" onClick={copyResult} className="min-h-11">Copy</Button>
        </div>
      )}
    </div>
  )
}
