'use client'

// Dice Probability — computes exact odds for dice sums and repeated rolls.
// All math is done locally with plain browser APIs; no data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Dices } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function countWays(dice: number, target: number): number {
  if (dice === 1) return target >= 1 && target <= 6 ? 1 : 0
  let ways = 0
  const min = Math.max(1, target - 6 * (dice - 1))
  const max = Math.min(6, target - (dice - 1))
  for (let f = min; f <= max; f++) {
    ways += countWays(dice - 1, target - f)
  }
  return ways
}

export function DiceProbabilityTool() {
  const settings = useToolSettings('sow-dice-probability-settings-v1', {
    dice: 2,
    target: 7,
    repeatTarget: 6,
    rolls: 3,
  })

  const [dice, setDice] = useState(settings.dice)
  const [target, setTarget] = useState(settings.target)
  const [repeatTarget, setRepeatTarget] = useState(settings.repeatTarget)
  const [rolls, setRolls] = useState(settings.rolls)

  const sumResult = useMemo(() => {
    const total = Math.pow(6, dice)
    const ways = countWays(dice, target)
    const pct = (ways / total) * 100
    return { ways, total, pct }
  }, [dice, target])

  const repeatResult = useMemo(() => {
    const miss = 1 - 1 / 6
    const pct = (1 - Math.pow(miss, rolls)) * 100
    return { pct }
  }, [repeatTarget, rolls])

  const handleDiceChange = useCallback((value: string) => {
    const n = Number(value)
    if (Number.isNaN(n) || n < 1 || n > 6) {
      toast.error('Choose a number of dice between 1 and 6.')
      return
    }
    setDice(n)
    settings.dice = n
    const maxSum = n * 6
    if (target > maxSum) {
      setTarget(maxSum)
      settings.target = maxSum
    }
  }, [target, settings])

  const handleTargetChange = useCallback((value: string) => {
    const n = Number(value)
    if (Number.isNaN(n) || n < 2) {
      toast.error('Target sum must be at least 2.')
      return
    }
    const maxSum = dice * 6
    if (n > maxSum) {
      toast.error('Target sum cannot exceed ' + maxSum + ' for ' + dice + ' dice.')
      return
    }
    setTarget(n)
    settings.target = n
  }, [dice, settings])

  const handleRollsChange = useCallback((value: string) => {
    const n = Number(value)
    if (Number.isNaN(n) || n < 1) {
      toast.error('Number of rolls must be at least 1.')
      return
    }
    if (n > 100) {
      toast.error('Keep rolls at 100 or fewer.')
      return
    }
    setRolls(n)
    settings.rolls = n
  }, [settings])

  const copySum = useCallback(() => {
    copyWithFeedback(
      `Dice: ${dice} | Target sum: ${target} | Probability: ${sumResult.pct.toFixed(2)}% (${sumResult.ways}/${sumResult.total} ways)`
    )
  }, [dice, target, sumResult])

  const copyRepeat = useCallback(() => {
    copyWithFeedback(
      `Target face: ${repeatTarget} | Rolls: ${rolls} | At least one: ${repeatResult.pct.toFixed(2)}%`
    )
  }, [repeatTarget, rolls, repeatResult])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All probability math runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Dices className="h-4 w-4" />
            <h2 className="text-sm font-semibold">Sum probability</h2>
          </div>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="dice-count">Number of dice</Label>
              <Select
                id="dice-count"
                value={String(dice)}
                onValueChange={handleDiceChange}
                className="min-h-11"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={String(n)}>
                    {n} die{n > 1 ? 's' : ''}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target-sum">Target sum</Label>
              <Input
                id="target-sum"
                type="number"
                min={dice}
                max={dice * 6}
                value={target}
                onChange={(e) => handleTargetChange(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="rounded-md border bg-background p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Probability</span>
                <Badge variant="secondary" className="text-sm">
                  {sumResult.pct.toFixed(2)}%
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {sumResult.ways} / {sumResult.total} possible outcomes
              </p>
            </div>
            <Button variant="outline" onClick={copySum} className="min-h-11 w-full">
              <Copy className="mr-2 h-4 w-4" /> Copy result
            </Button>
          </div>
        </Card>

        <Card className="space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Dices className="h-4 w-4" />
            <h2 className="text-sm font-semibold">At least one roll</h2>
          </div>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="face-target">Target face</Label>
              <Select
                id="face-target"
                value={String(repeatTarget)}
                onValueChange={(v) => {
                  setRepeatTarget(Number(v))
                  settings.repeatTarget = Number(v)
                }}
                className="min-h-11"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={String(n)}>
                    {n}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="roll-count">Number of rolls</Label>
              <Input
                id="roll-count"
                type="number"
                min={1}
                max={100}
                value={rolls}
                onChange={(e) => handleRollsChange(e.target.value)}
                className="min-h-11"
              />
            </div>
            <div className="rounded-md border bg-background p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Chance of at least one</span>
                <Badge variant="secondary" className="text-sm">
                  {repeatResult.pct.toFixed(2)}%
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Out of {rolls} roll{rolls > 1 ? 's' : ''}
              </p>
            </div>
            <Button variant="outline" onClick={copyRepeat} className="min-h-11 w-full">
              <Copy className="mr-2 h-4 w-4" /> Copy result
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}