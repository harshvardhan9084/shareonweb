'use client'

// Sleeve Size Projector — calculates how many card sleeves you need for a game
// collection. Everything stays on this device; no data is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  standardCards: 100,
  oversizedCards: 0,
  sleeveSize: '63.5x88',
  sleevesPerPack: 100,
}

const SLEEVE_SIZES = [
  { value: '59x92', label: '59 × 92 mm' },
  { value: '63.5x88', label: '63.5 × 88 mm' },
  { value: '64x89', label: '64 × 89 mm' },
  { value: '66x91', label: '66 × 91 mm' },
  { value: '70x120', label: '70 × 120 mm' },
  { value: '75x120', label: '75 × 120 mm' },
  { value: '80x120', label: '80 × 120 mm' },
  { value: '89x146', label: '89 × 146 mm' },
]

export function BoardGameSleeveProjectionTool() {
  const [settings, set] = useToolSettings('board-game-sleeve-projection', DEFAULTS)
  const [totalSleeves, setTotalSleeves] = useState<number | null>(null)
  const [packs, setPacks] = useState<number | null>(null)
  const [leftover, setLeftover] = useState<number | null>(null)

  const calculate = useCallback(() => {
    const standard = settings.standardCards
    const oversized = settings.oversizedCards

    if (standard === 0 && oversized === 0) {
      setTotalSleeves(null)
      setPacks(null)
      setLeftover(null)
      toast.error('Enter at least one card count.')
      return
    }

    if (standard < 0 || oversized < 0) {
      toast.error('Card counts cannot be negative.')
      return
    }

    if (settings.sleevesPerPack <= 0) {
      toast.error('Sleeves per pack must be at least 1.')
      return
    }

    const total = standard + oversized
    const packsNeeded = Math.ceil(total / settings.sleevesPerPack)
    const leftoverCount = packsNeeded * settings.sleevesPerPack - total

    setTotalSleeves(total)
    setPacks(packsNeeded)
    setLeftover(leftoverCount)
  }, [settings])

  const copyResult = useCallback(() => {
    if (totalSleeves === null || packs === null || leftover === null) return
    const text = `Sleeve Size Projector — Total sleeves: ${totalSleeves}, Packs to buy: ${packs}, Leftover per pack: ${leftover}`
    copyWithFeedback(text)
  }, [totalSleeves, packs, leftover])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="standard-cards">Standard cards</Label>
          <Input
            id="standard-cards"
            type="number"
            min={0}
            value={settings.standardCards}
            onChange={(e) => set({ standardCards: Math.max(0, parseInt(e.target.value) || 0) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="oversized-cards">Oversized cards</Label>
          <Input
            id="oversized-cards"
            type="number"
            min={0}
            value={settings.oversizedCards}
            onChange={(e) => set({ oversizedCards: Math.max(0, parseInt(e.target.value) || 0) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Sleeve size</Label>
          <Select value={settings.sleeveSize} onValueChange={(v) => set({ sleeveSize: v })}>
            <SelectTrigger id="sleeve-size" className="min-h-11 w-full">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              {SLEEVE_SIZES.map((size) => (
                <SelectItem key={size.value} value={size.value}>{size.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="sleeves-per-pack">Sleeves per pack</Label>
          <Input
            id="sleeves-per-pack"
            type="number"
            min={1}
            value={settings.sleevesPerPack}
            onChange={(e) => set({ sleevesPerPack: Math.max(1, parseInt(e.target.value) || 1) })}
            className="min-h-11"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={calculate} className="min-h-11 flex-1">Calculate</Button>
        <Button variant="outline" onClick={copyResult} disabled={totalSleeves === null} className="min-h-11 flex-1">Copy results</Button>
      </div>

      {totalSleeves !== null && packs !== null && leftover !== null && (
        <div className="rounded-md border bg-background p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total sleeves needed</span>
            <span className="font-medium">{totalSleeves}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Packs to buy</span>
            <span className="font-medium">{packs}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Leftover sleeves per pack</span>
            <span className="font-medium">{leftover}</span>
          </div>
        </div>
      )}
    </div>
  )
}