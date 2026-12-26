'use client'

// Lottery Odds — calculates exact jackpot and prize-tier odds for pick-style
// lottery games (e.g. Powerball, Mega Millions) using the hypergeometric
// distribution. Everything runs locally in the browser.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0
  if (k === 0 || k === n) return 1
  k = Math.min(k, n - k)
  let result = 1
  for (let i = 1; i <= k; i++) {
    result = (result * (n - k + i)) / i
  }
  return Math.round(result)
}

export function LotteryOddsTool() {
  const settings = useToolSettings('sow-lottery-odds-settings-v1', {
    totalWhite: 69,
    pickWhite: 5,
    totalBonus: 26,
    pickBonus: 1,
  })

  const [totalWhite, setTotalWhite] = useState(settings.totalWhite)
  const [pickWhite, setPickWhite] = useState(settings.pickWhite)
  const [totalBonus, setTotalBonus] = useState(settings.totalBonus)
  const [pickBonus, setPickBonus] = useState(settings.pickBonus)

  const odds = useMemo(() => {
    const tw = Number(totalWhite)
    const pw = Number(pickWhite)
    const tb = Number(totalBonus)
    const pb = Number(pickBonus)

    if (!Number.isInteger(tw) || !Number.isInteger(pw) || !Number.isInteger(tb) || !Number.isInteger(pb)) {
      return null
    }
    if (tw < pw || pw <= 0 || tb < pb || pb < 0) {
      return null
    }
    if (tw > 500 || tb > 500 || pw > 100 || pb > 100) {
      return null
    }

    const totalCombos = comb(tw, pw) * comb(tb, pb)
    if (totalCombos <= 0) return null

    const tiers: { label: string; matches: number; bonusMatches: number; ways: number; odds: number }[] = []

    for (let m = pw; m >= 0; m--) {
      for (let b = pb; b >= 0; b--) {
        if (m === pw && b === pb) continue
        const ways = comb(pw, m) * comb(tw - pw, pw - m) * comb(pb, b) * comb(tb - pb, pb - b)
        if (ways > 0) {
          tiers.push({
            label: m === pw ? `Jackpot (${pb} bonus)` : `Match ${m} + ${b} bonus`,
            matches: m,
            bonusMatches: b,
            ways,
            odds: totalCombos / ways,
          })
        }
      }
    }

    tiers.sort((a, b) => a.ways - b.ways)

    return {
      totalCombos,
      jackpotOdds: totalCombos,
      tiers,
    }
  }, [totalWhite, pickWhite, totalBonus, pickBonus])

  const formatOdds = useCallback((o: number) => {
    if (o >= 1e9) return `1 in ${(o / 1e9).toFixed(2)} billion`
    if (o >= 1e6) return `1 in ${(o / 1e6).toFixed(2)} million`
    return `1 in ${Math.round(o).toLocaleString()}`
  }, [])

  const download = useCallback(() => {
    if (!odds) {
      toast.error('Enter valid numbers first.')
      return
    }
    const rows = [
      ['Tier', 'Matches', 'Bonus', 'Ways', 'Odds'],
      ['Jackpot', String(pickWhite), String(pickBonus), String(1), `1 in ${odds.jackpotOdds.toLocaleString()}`],
      ...odds.tiers.map((t) => [t.label, String(t.matches), String(t.bonusMatches), String(t.ways), `1 in ${t.odds.toLocaleString()}`]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('lottery-odds.csv'))
    toast.success('Odds downloaded as CSV.')
  }, [odds, pickWhite, pickBonus])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All probability math runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="total-white">Total white balls</Label>
          <Input
            id="total-white"
            type="number"
            min={pickWhite}
            value={totalWhite}
            onChange={(e) => setTotalWhite(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pick-white">White balls picked</Label>
          <Input
            id="pick-white"
            type="number"
            min={1}
            max={totalWhite}
            value={pickWhite}
            onChange={(e) => setPickWhite(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="total-bonus">Total bonus balls</Label>
          <Input
            id="total-bonus"
            type="number"
            min={0}
            value={totalBonus}
            onChange={(e) => setTotalBonus(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pick-bonus">Bonus balls picked</Label>
          <Input
            id="pick-bonus"
            type="number"
            min={0}
            max={totalBonus}
            value={pickBonus}
            onChange={(e) => setPickBonus(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>

      {!odds && (
        <p className="text-sm text-muted-foreground">Enter valid integers — picks can't exceed totals.</p>
      )}

      {odds && (
        <div className="space-y-4">
          <div className="rounded-lg border bg-background p-4">
            <p className="text-sm text-muted-foreground">Jackpot odds</p>
            <p className="text-2xl font-bold">{formatOdds(odds.jackpotOdds)}</p>
          </div>

          <div className="rounded-lg border bg-background">
            <div className="border-b px-4 py-3">
              <h3 className="font-semibold">Prize tiers</h3>
            </div>
            <div className="divide-y">
              {odds.tiers.slice(0, 8).map((tier, i) => (
                <div key={i} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{tier.label}</p>
                    <p className="text-xs text-muted-foreground">{tier.ways.toLocaleString()} ways</p>
                  </div>
                  <p className="text-sm font-semibold">{formatOdds(tier.odds)}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => {
                const summary = `Jackpot: ${formatOdds(odds.jackpotOdds)}\n` +
                  odds.tiers.slice(0, 8).map((t) => `${t.label}: ${formatOdds(t.odds)}`).join('\n')
                copyWithFeedback(summary)
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy odds
            </Button>
            <Button variant="outline" className="min-h-11" onClick={download}>
              <Download className="mr-2 h-4 w-4" />
              Download CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
