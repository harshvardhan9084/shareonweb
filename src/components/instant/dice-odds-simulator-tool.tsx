'use client'

// Dice Odds Simulator — simulates 10,000 rolls of any dice combination
// and shows the frequency distribution, average, min, max, and percentages.
// Everything runs client-side with the browser's Math.random; no network calls.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  dieType: 'd6',
  dieCount: 2,
  modifier: 0,
  rerollBelow: 0,
  advantage: 'none',
}

const DIE_SIDES: Record<string, number> = {
  d4: 4,
  d6: 6,
  d8: 8,
  d10: 10,
  d12: 12,
  d20: 20,
  d100: 100,
}

const DIE_OPTIONS = Object.keys(DIE_SIDES)

interface RollResult {
  total: number
  frequency: number
  percentage: number
}

export function DiceOddsSimulatorTool() {
  const [settings, set] = useToolSettings('dice-odds-simulator', DEFAULTS)
  const [results, setResults] = useState<RollResult[]>([])
  const [stats, setStats] = useState<{ average: number; min: number; max: number } | null>(null)
  const [totalRolls, setTotalRolls] = useState(0)

  const rollOneDie = useCallback((sides: number, advantage: string) => {
    const roll = () => Math.floor(Math.random() * sides) + 1
    if (advantage === 'advantage') return Math.max(roll(), roll())
    if (advantage === 'disadvantage') return Math.min(roll(), roll())
    return roll()
  }, [])

  const runSimulation = useCallback(() => {
    const sides = DIE_SIDES[settings.dieType]
    const count = settings.dieCount
    const mod = settings.modifier
    const rerollBelow = settings.rerollBelow
    const advantage = settings.advantage

    if (!sides || count < 1 || count > 100) {
      toast.error('Enter a die count between 1 and 100.')
      return
    }

    const frequencyMap = new Map<number, number>()
    let sum = 0
    let min = Infinity
    let max = -Infinity

    for (let i = 0; i < 10000; i++) {
      let rollTotal = 0
      for (let d = 0; d < count; d++) {
        let roll = rollOneDie(sides, advantage)
        if (rerollBelow > 1 && roll < rerollBelow) {
          roll = rollOneDie(sides, advantage)
        }
        rollTotal += roll
      }
      rollTotal += mod
      sum += rollTotal
      min = Math.min(min, rollTotal)
      max = Math.max(max, rollTotal)
      frequencyMap.set(rollTotal, (frequencyMap.get(rollTotal) || 0) + 1)
    }

    const sorted = [...frequencyMap.entries()].sort((a, b) => a[0] - b[0])
    const resultList: RollResult[] = sorted.map(([total, frequency]) => ({
      total,
      frequency,
      percentage: (frequency / 10000) * 100,
    }))

    setResults(resultList)
    setStats({ average: sum / 10000, min, max })
    setTotalRolls(10000)
  }, [settings, rollOneDie])

  const maxFrequency = useMemo(() => {
    if (results.length === 0) return 1
    return Math.max(...results.map((r) => r.frequency))
  }, [results])

  const handleDownload = useCallback(() => {
    if (results.length === 0) {
      toast.error('Run a simulation first.')
      return
    }
    const header = 'Total,Frequency,Percentage\n'
    const rows = results.map((r) => `${r.total},${r.frequency},${r.percentage.toFixed(2)}`).join('\n')
    const csv = header + rows
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, 'dice-odds-results.csv')
  }, [results])

  const handleClear = useCallback(() => {
    setResults([])
    setStats(null)
    setTotalRolls(0)
    set({ dieType: 'd6', dieCount: 2, modifier: 0, rerollBelow: 0, advantage: 'none' })
  }, [set])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="This simulation runs entirely in your browser. No dice data is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="die-type">Die Type</Label>
          <Select value={settings.dieType} onValueChange={(v) => set({ dieType: v })}>
            <SelectTrigger id="die-type" className="min-h-11 w-full">
              <span>{settings.dieType}</span>
            </SelectTrigger>
            <SelectContent>
              {DIE_OPTIONS.map((die) => (
                <SelectItem key={die} value={die}>{die}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="die-count">Number of Dice (1–100)</Label>
          <Input
            id="die-count"
            type="number"
            min={1}
            max={100}
            value={settings.dieCount}
            onChange={(e) => set({ dieCount: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="modifier">Modifier (adds to each roll)</Label>
          <Input
            id="modifier"
            type="number"
            value={settings.modifier}
            onChange={(e) => set({ modifier: Number(e.target.value) || 0 })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reroll-below">Reroll Below (1 = off)</Label>
          <Input
            id="reroll-below"
            type="number"
            min={1}
            value={settings.rerollBelow}
            onChange={(e) => set({ rerollBelow: Math.max(1, Number(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="advantage">Advantage / Disadvantage</Label>
          <Select value={settings.advantage} onValueChange={(v) => set({ advantage: v })}>
            <SelectTrigger id="advantage" className="min-h-11 w-full">
              <span>{settings.advantage === 'none' ? 'None' : settings.advantage === 'advantage' ? 'Advantage' : 'Disadvantage'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              <SelectItem value="advantage">Advantage (roll twice, keep higher)</SelectItem>
              <SelectItem value="disadvantage">Disadvantage (roll twice, keep lower)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={runSimulation} className="min-h-11 flex-1 sm:flex-none">
          Simulate 10,000 Rolls
        </Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">
          Download CSV
        </Button>
        <TwoStepClear
          question="Clear all simulation results and settings?"
          onErase={handleClear}
          className="min-h-11"
        />
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">Average</p>
              <p className="text-lg font-bold">{stats.average.toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">Min</p>
              <p className="text-lg font-bold">{stats.min}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground">Max</p>
              <p className="text-lg font-bold">{stats.max}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Frequency Chart ({totalRolls.toLocaleString()} rolls)</h2>
          <div className="space-y-1.5">
            {results.map((r) => (
              <div key={r.total} className="flex items-center gap-2">
                <Badge variant="outline" className="w-12 shrink-0 justify-center">{r.total}</Badge>
                <Progress value={(r.frequency / maxFrequency) * 100} className="h-4 flex-1" />
                <span className="w-14 text-right text-xs text-muted-foreground">{r.percentage.toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => copyWithFeedback(results.map((r) => `${r.total}: ${r.frequency} (${r.percentage.toFixed(2)}%)`).join('\n'))}>
              Copy Results
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}