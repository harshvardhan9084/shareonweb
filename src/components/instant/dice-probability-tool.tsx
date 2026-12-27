'use client'

// Dice Probability — exact odds for dice sums and repeated rolls.
// All math happens in this tab with plain JavaScript.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { dice: 2, sides: 6, target: 7, rolls: 10, face: 1 }
const SIDES = [4, 6, 8, 10, 12, 20]
const MAX_ROLLS = 100

function sumWays(dice: number, sides: number, target: number): number {
  if (dice === 0) return target === 0 ? 1 : 0
  if (target < dice || target > dice * sides) return 0
  let ways = 0
  for (let f = 1; f <= sides; f++) {
    ways += sumWays(dice - 1, sides, target - f)
  }
  return ways
}

function factorial(n: number): number {
  let r = 1
  for (let i = 2; i <= n; i++) r *= i
  return r
}

function faceProb(rolls: number, sides: number, face: number): number {
  const p = 1 / sides
  const q = 1 - p
  let prob = 0
  for (let k = 1; k <= rolls; k++) {
    const comb = factorial(rolls) / (factorial(k) * factorial(rolls - k))
    prob += comb * Math.pow(p, k) * Math.pow(q, rolls - k)
  }
  return prob
}

export function DiceProbabilityTool() {
  const [settings, set] = useToolSettings('dice-probability', DEFAULTS)
  const [dice, setDice] = useState(2)
  const [sides, setSides] = useState(6)
  const [target, setTarget] = useState(7)
  const [rolls, setRolls] = useState(10)
  const [face, setFace] = useState(1)

  const sumProb = useMemo(() => {
    const ways = sumWays(dice, sides, target)
    const total = Math.pow(sides, dice)
    return ways / total
  }, [dice, sides, target])

  const repeatedProb = useMemo(() => faceProb(rolls, sides, face), [rolls, sides, face])

  const run = useCallback(() => {
    if (!Number.isInteger(dice) || dice < 1 || dice > 10) {
      toast.error('Number of dice must be a whole number between 1 and 10.')
      return
    }
    if (!Number.isInteger(sides) || !SIDES.includes(sides)) {
      toast.error('Choose a valid number of sides.')
      return
    }
    if (!Number.isInteger(target) || target < dice || target > dice * sides) {
      toast.error('Target sum must be a whole number between ' + dice + ' and ' + dice * sides + '.')
      return
    }
    if (!Number.isInteger(rolls) || rolls < 1 || rolls > MAX_ROLLS) {
      toast.error('Number of rolls must be a whole number between 1 and ' + MAX_ROLLS + '.')
      return
    }
    if (!Number.isInteger(face) || face < 1 || face > sides) {
      toast.error('Target face must be a whole number between 1 and ' + sides + '.')
      return
    }
    const sumPct = (sumProb * 100).toFixed(2) + '%'
    const repPct = (repeatedProb * 100).toFixed(2) + '%'
    const msg = 'Sum ' + target + ' with ' + dice + 'd' + sides + ': ' + sumPct + ' | Face ' + face + ' in ' + rolls + ' rolls: ' + repPct
    copyWithFeedback(msg)
  }, [dice, sides, target, rolls, face, sumProb, repeatedProb])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All probability math runs in this tab. Nothing leaves your device." />
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="dice-count">Number of dice</Label>
          <Input id="dice-count" type="number" min={1} max={10} value={dice} onChange={(e) => setDice(Number(e.target.value))} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dice-sides">Sides per die</Label>
          <Select value={String(sides)} onValueChange={(v) => setSides(Number(v))}>
            <SelectTrigger id="dice-sides" className="min-h-11">
              {sides} sides
            </SelectTrigger>
            <SelectContent>
              {SIDES.map((s) => (
                <SelectItem key={s} value={String(s)}>{s} sides</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="target-sum">Target sum</Label>
        <Input id="target-sum" type="number" min={dice} max={dice * sides} value={target} onChange={(e) => setTarget(Number(e.target.value))} className="min-h-11" />
      </div>
      <div className="rounded-md border bg-background p-4">
        <p className="text-sm text-muted-foreground">Sum probability</p>
        <p className="text-2xl font-bold">{(sumProb * 100).toFixed(2)}%</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="roll-count">Number of rolls</Label>
          <Input id="roll-count" type="number" min={1} max={MAX_ROLLS} value={rolls} onChange={(e) => setRolls(Number(e.target.value))} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-face">Target face</Label>
          <Input id="target-face" type="number" min={1} max={sides} value={face} onChange={(e) => setFace(Number(e.target.value))} className="min-h-11" />
        </div>
      </div>
      <div className="rounded-md border bg-background p-4">
        <p className="text-sm text-muted-foreground">Face appears at least once in {rolls} rolls</p>
        <p className="text-2xl font-bold">{(repeatedProb * 100).toFixed(2)}%</p>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Copy results</Button>
    </div>
  )
}
