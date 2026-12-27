'use client'

// Dice Balance Tester — rolls a chosen die type a set number of times,
// tallies the outcomes, shows a bar chart with a chi-square style deviation
// verdict, and lets you download the counts as CSV. All math is done in the
// browser with plain JS.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { die: 'd20', rolls: 100 }

const DIE_FACES = { d4: 4, d6: 6, d8: 8, d10: 10, d12: 12, d20: 20 }
const DIE_TYPES = Object.keys(DIE_FACES)

function chiSquareVerdict(observed: number[], expected: number): { label: string; description: string; suspect: boolean } {
  const chi = observed.reduce((sum, n) => sum + ((n - expected) ** 2) / expected, 0)
  const df = observed.length - 1
  // Rough threshold: chi-square < df + 2*sqrt(2*df) is typical for fair dice.
  const threshold = df + 2 * Math.sqrt(2 * df)
  const suspect = chi > threshold
  return {
    label: suspect ? 'Suspect' : 'Likely balanced',
    description: `χ² = ${chi.toFixed(2)} (df = ${df}, threshold ≈ ${threshold.toFixed(1)})`,
    suspect,
  }
}

export function DiceBalanceTestLogTool() {
  const [settings, set] = useToolSettings('dice-balance-test-log', DEFAULTS)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [rollsDone, setRollsDone] = useState(0)

  const faces = DIE_FACES[settings.die as keyof typeof DIE_FACES] ?? 20
  const target = Math.min(Math.max(Number(settings.rolls) || 100, 50), 500)

  const roll = useCallback(() => {
    const value = 1 + Math.floor(Math.random() * faces)
    setCounts((prev) => ({ ...prev, [value]: (prev[value] ?? 0) + 1 }))
    setRollsDone((n) => n + 1)
  }, [faces])

  const reset = useCallback(() => {
    setCounts({})
    setRollsDone(0)
  }, [])

  const verdict = useMemo(() => {
    if (rollsDone < 50) return null
    const observed = Array.from({ length: faces }, (_, i) => counts[i + 1] ?? 0)
    const expected = rollsDone / faces
    return chiSquareVerdict(observed, expected)
  }, [counts, faces, rollsDone])

  const maxCount = useMemo(() => Math.max(...Object.values(counts), 0), [counts])

  const downloadCsv = useCallback(() => {
    if (rollsDone === 0) {
      toast.error('Roll the die first.')
      return
    }
    const header = 'face,count'
    const rows = Array.from({ length: faces }, (_, i) => `${i + 1},${counts[i + 1] ?? 0}`)
    const csv = [header, ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `dice-${settings.die}-${rollsDone}-rolls.csv`)
  }, [counts, faces, rollsDone, settings.die])

  const copySummary = useCallback(() => {
    if (!verdict) {
      toast.error('Roll at least 50 times first.')
      return
    }
    const lines = [
      `Dice Balance Test — ${settings.die}, ${rollsDone} rolls`,
      `Verdict: ${verdict.label} (${verdict.description})`,
      ...Array.from({ length: faces }, (_, i) => `${i + 1}: ${counts[i + 1] ?? 0}`),
    ]
    copyWithFeedback(lines.join('\n'))
  }, [verdict, settings.die, rollsDone, counts, faces])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All rolls are generated and tallied in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="die-select">Die type</Label>
          <Select value={settings.die} onValueChange={(v) => set({ die: v })}>
            <SelectTrigger id="die-select" className="min-h-11 w-full">
              <SelectValue placeholder="Select die" />
            </SelectTrigger>
            <SelectContent>
              {DIE_TYPES.map((d) => (
                <SelectItem key={d} value={d}>{d.toUpperCase()}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rolls-input">Number of rolls (50–500)</Label>
          <input
            id="rolls-input"
            type="number"
            min={50}
            max={500}
            value={settings.rolls}
            onChange={(e) => set({ rolls: Number(e.target.value) })}
            className="min-h-11 w-full rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={roll} className="min-h-11">Roll die</Button>
        <Button onClick={downloadCsv} variant="outline" className="min-h-11">Download CSV</Button>
        <Button onClick={copySummary} variant="outline" className="min-h-11">Copy summary</Button>
        <TwoStepClear question="Reset dice balance test?" onErase={reset} />
      </div>

      <p className="text-sm text-muted-foreground">
        Rolls: <span className="font-medium text-foreground">{rollsDone}</span> / {target}
      </p>

      {verdict && (
        <div className={`rounded-md border p-3 text-sm ${verdict.suspect ? 'border-destructive bg-destructive/10 text-destructive' : 'border-border bg-background'}`}>
          <p className="font-medium">Verdict: {verdict.label}</p>
          <p className="text-muted-foreground">{verdict.description}</p>
        </div>
      )}

      {rollsDone > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Face frequencies</p>
          <div className="flex h-40 items-end gap-1 rounded-md border border-border bg-background p-2">
            {Array.from({ length: faces }, (_, i) => {
              const n = counts[i + 1] ?? 0
              const h = maxCount ? (n / maxCount) * 100 : 0
              return (
                <div key={i + 1} className="flex flex-1 flex-col items-center gap-1">
                  <div className="flex h-28 w-full items-end">
                    <div
                      className="w-full rounded-t bg-primary transition-all"
                      style={{ height: `${h}%` }}
                      title={`${i + 1}: ${n}`}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{i + 1}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}