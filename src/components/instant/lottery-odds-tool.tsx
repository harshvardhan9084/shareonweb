'use client'

// Lottery Odds — exact jackpot and prize-tier odds for pick-style lottery games.
// All combinatorics run locally in this tab; no data leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  pool: 49,
  picks: 6,
  drawn: 6,
  tier1: 6,
  tier2: 5,
  tier3: 4,
  tier4: 3,
  tier5: 2,
  tiers: 5
}

function nCk(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  if (k === 0 || k === n) return 1
  let result = 1
  for (let i = 0; i < k; i++) {
    result = result * (n - i) / (i + 1)
  }
  return result
}

function oddsForTier(pool: number, picks: number, drawn: number, match: number): number {
  const total = nCk(pool, drawn)
  const good = nCk(drawn, match) * nCk(pool - drawn, picks - match)
  return good > 0 ? total / good : Infinity
}

export function LotteryOddsTool() {
  const [settings, set] = useToolSettings('lottery-odds', DEFAULTS)
  const [result, setResult] = useState<string>('')

  const run = useCallback(() => {
    const { pool, picks, drawn, tier1, tier2, tier3, tier4, tier5, tiers } = settings

    if (!Number.isInteger(pool) || pool < 2 || pool > 1000) {
      toast.error('Pool size must be a whole number between 2 and 1000.')
      return
    }
    if (!Number.isInteger(picks) || picks < 1 || picks > pool) {
      toast.error('Picks must be a whole number between 1 and the pool size.')
      return
    }
    if (!Number.isInteger(drawn) || drawn < 1 || drawn > pool) {
      toast.error('Drawn must be a whole number between 1 and the pool size.')
      return
    }
    if (picks < drawn) {
      toast.error('You cannot pick fewer numbers than are drawn.')
      return
    }

    const tierMatches = [tier1, tier2, tier3, tier4, tier5].slice(0, tiers)
    for (const m of tierMatches) {
      if (!Number.isInteger(m) || m < 1 || m > picks) {
        toast.error('Each tier match count must be a whole number between 1 and your picks.')
        return
      }
    }
    for (let i = 0; i < tierMatches.length - 1; i++) {
      if (tierMatches[i] <= tierMatches[i + 1]) {
        toast.error('Tier match counts must be strictly descending (jackpot first).')
        return
      }
    }

    const jackpotOdds = oddsForTier(pool, picks, drawn, tierMatches[0])
    const lines = [`Jackpot (match ${tierMatches[0]}): 1 in ${jackpotOdds === Infinity ? '—' : Math.round(jackpotOdds).toLocaleString()}`]

    for (let i = 1; i < tierMatches.length; i++) {
      const odds = oddsForTier(pool, picks, drawn, tierMatches[i])
      lines.push(`Tier ${i} (match ${tierMatches[i]}): 1 in ${odds === Infinity ? '—' : Math.round(odds).toLocaleString()}`)
    }

    setResult(lines.join('\n'))
  }, [settings])

  const setNum = (field: string, value: string) => {
    const num = parseInt(value, 10)
    set({ [field]: Number.isNaN(num) ? 0 : num })
  }

  const numInputs = [
    { id: 'pool', label: 'Total numbers in pool', value: settings.pool },
    { id: 'picks', label: 'Numbers you pick', value: settings.picks },
    { id: 'drawn', label: 'Numbers drawn', value: settings.drawn },
    { id: 'tier1', label: 'Jackpot match count', value: settings.tier1 },
    { id: 'tier2', label: 'Tier 2 match count', value: settings.tier2 },
    { id: 'tier3', label: 'Tier 3 match count', value: settings.tier3 },
    { id: 'tier4', label: 'Tier 4 match count', value: settings.tier4 },
    { id: 'tier5', label: 'Tier 5 match count', value: settings.tier5 }
  ]

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All probability math runs in this tab — nothing leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        {numInputs.map((field) => (
          <div key={field.id} className="space-y-2">
            <Label htmlFor={field.id}>{field.label}</Label>
            <Input
              id={field.id}
              type="number"
              min={1}
              value={field.value === 0 ? '' : field.value}
              onChange={(e) => setNum(field.id, e.target.value)}
              className="min-h-11"
            />
          </div>
        ))}
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate Odds
      </Button>
      {result && (
        <div className="flex items-start gap-2">
          <pre className="flex-1 whitespace-pre-wrap break-all rounded-md border bg-background p-3 text-sm">{result}</pre>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
            Copy
          </Button>
        </div>
      )}
    </div>
  )
}
