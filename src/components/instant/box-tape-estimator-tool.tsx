'use client'

// Box Tape Estimator — estimates tape and padding for a move based on box sizes
// and counts. All calculations happen locally in the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  small: 0,
  medium: 0,
  large: 0,
  reused: 0,
  pricePerRoll: 12,
}

const BOX_CONFIG = {
  small: { tapeFt: 3, cubicFt: 1.5 },
  medium: { tapeFt: 5, cubicFt: 3 },
  large: { tapeFt: 8, cubicFt: 5 },
}

const TAPE_PER_ROLL_FT = 150 // 50 yards

// Bubble wrap: ~1 sq ft per cubic foot of box volume
const BUBBLE_PER_CUBIC_FT = 1

export function BoxTapeEstimatorTool() {
  const [settings, set] = useToolSettings('box-tape-estimator', DEFAULTS)
  const [result, setResult] = useState<{ tapeFt: number; rolls: number; cost: number; bubbleSqFt: number } | null>(null)

  const setNumber = useCallback(
    (field: 'small' | 'medium' | 'large' | 'reused' | 'pricePerRoll', value: string) => {
      const num = parseFloat(value)
      const safe = isNaN(num) ? 0 : Math.max(0, num)
      set({ [field]: safe })
    },
    [set]
  )

  const calculate = useCallback(() => {
    const { small, medium, large, reused, pricePerRoll } = settings
    const totalBoxes = small + medium + large

    if (totalBoxes === 0) {
      setResult({ tapeFt: 0, rolls: 0, cost: 0, bubbleSqFt: 0 })
      return
    }

    const newBoxes = Math.max(0, totalBoxes - reused)
    const reusedBoxes = Math.min(reused, totalBoxes)

    const newTape =
      newBoxes * (small / totalBoxes) * BOX_CONFIG.small.tapeFt +
      newBoxes * (medium / totalBoxes) * BOX_CONFIG.medium.tapeFt +
      newBoxes * (large / totalBoxes) * BOX_CONFIG.large.tapeFt

    // Reused boxes: only 50% of flap seams need new tape
    const reusedTape =
      reusedBoxes * (small / totalBoxes) * BOX_CONFIG.small.tapeFt * 0.5 +
      reusedBoxes * (medium / totalBoxes) * BOX_CONFIG.medium.tapeFt * 0.5 +
      reusedBoxes * (large / totalBoxes) * BOX_CONFIG.large.tapeFt * 0.5

    const tapeFt = Math.ceil(newTape + reusedTape)
    const rolls = Math.ceil(tapeFt / TAPE_PER_ROLL_FT)
    const cost = rolls * pricePerRoll

    const totalCubicFt =
      small * BOX_CONFIG.small.cubicFt +
      medium * BOX_CONFIG.medium.cubicFt +
      large * BOX_CONFIG.large.cubicFt
    const bubbleSqFt = Math.ceil(totalCubicFt * BUBBLE_PER_CUBIC_FT)

    setResult({ tapeFt, rolls, cost, bubbleSqFt })
    toast.success('Estimate calculated')
  }, [settings])

  const copyResults = useCallback(() => {
    if (!result) return
    const text = `Box Tape Estimate\nTape: ${result.tapeFt} ft (${result.rolls} rolls)\nCost: $${result.cost.toFixed(2)}\nBubble wrap: ${result.bubbleSqFt} sq ft`
    copyWithFeedback(text)
  }, [result])

  const clearAll = useCallback(() => {
    set({ small: 0, medium: 0, large: 0, reused: 0, pricePerRoll: 12 })
    setResult(null)
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="small-boxes">Small boxes (1.5 cu ft)</Label>
          <Input
            id="small-boxes"
            type="number"
            min={0}
            value={settings.small || ''}
            onChange={(e) => setNumber('small', e.target.value)}
            className="min-h-11"
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="medium-boxes">Medium boxes (3 cu ft)</Label>
          <Input
            id="medium-boxes"
            type="number"
            min={0}
            value={settings.medium || ''}
            onChange={(e) => setNumber('medium', e.target.value)}
            className="min-h-11"
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="large-boxes">Large boxes (5 cu ft)</Label>
          <Input
            id="large-boxes"
            type="number"
            min={0}
            value={settings.large || ''}
            onChange={(e) => setNumber('large', e.target.value)}
            className="min-h-11"
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="reused-boxes">Reused boxes</Label>
          <Input
            id="reused-boxes"
            type="number"
            min={0}
            value={settings.reused || ''}
            onChange={(e) => setNumber('reused', e.target.value)}
            className="min-h-11"
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price-per-roll">Price per roll ($)</Label>
          <Input
            id="price-per-roll"
            type="number"
            min={0}
            step="0.5"
            value={settings.pricePerRoll || ''}
            onChange={(e) => setNumber('pricePerRoll', e.target.value)}
            className="min-h-11"
            placeholder="12"
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={calculate} className="min-h-11 flex-1 sm:flex-none">
          Calculate
        </Button>
        <Button onClick={clearAll} variant="outline" className="min-h-11 flex-1 sm:flex-none">
          Clear
        </Button>
      </div>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Total tape</p>
              <p className="text-2xl font-semibold">{result.tapeFt} ft</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Rolls needed</p>
              <p className="text-2xl font-semibold">{result.rolls}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Estimated cost</p>
              <p className="text-2xl font-semibold">${result.cost.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Bubble wrap</p>
              <p className="text-2xl font-semibold">{result.bubbleSqFt} sq ft</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyResults}>
            Copy results
          </Button>
        </div>
      )}
    </div>
  )
}
