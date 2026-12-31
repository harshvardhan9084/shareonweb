'use client'

// Card Sleeve Estimator — calculates how many sleeves and packs you need
// for a card game based on card dimensions and deck size. All math happens
// locally in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  width: '63',
  height: '88',
  deckSize: '60',
  extraCards: '0',
  packSize: '50',
  unitPrice: ''
}

const PACK_SIZES = [10, 25, 50, 100, 200]

export function CardSleeveCountEstimatorTool() {
  const [settings, set] = useToolSettings('card-sleeve-count-estimator', DEFAULTS)

  const width = parseFloat(settings.width)
  const height = parseFloat(settings.height)
  const deck = parseInt(settings.deckSize, 10)
  const extra = parseInt(settings.extraCards, 10) || 0
  const pack = parseInt(settings.packSize, 10)
  const price = parseFloat(settings.unitPrice)

  const totalCards = deck + extra
  const totalSleeves = Math.ceil(totalCards / 10) * 10
  const totalPacks = Math.ceil(totalSleeves / pack)
  const totalCost = !isNaN(price) && price > 0 ? totalPacks * price : null

  const isValid = width > 0 && height > 0 && deck > 0 && pack > 0

  const resultText = useMemo(() => {
    if (!isValid) return null
    const lines = [
      `Card size: ${settings.width}mm × ${settings.height}mm`,
      `Deck: ${deck} cards + ${extra} extra = ${totalCards} cards`,
      `Packs of ${pack}: ${totalPacks}`,
      `Total sleeves: ${totalSleeves}`
    ]
    if (totalCost !== null) lines.push(`Estimated cost: $${totalCost.toFixed(2)}`)
    return lines.join('\n')
  }, [isValid, settings.width, settings.height, deck, extra, totalCards, pack, totalPacks, totalSleeves, totalCost])

  const buildShoppingList = useCallback(() => {
    if (!isValid) {
      toast.error('Please enter valid card dimensions and deck size.')
      return
    }
    const lines = [
      'CARD SLEEVE SHOPPING LIST',
      '-------------------------',
      `Card dimensions: ${settings.width}mm × ${settings.height}mm`,
      `Deck size: ${deck} cards`,
      `Extra cards: ${extra}`,
      `Total cards: ${totalCards}`,
      `Sleeves needed: ${totalSleeves}`,
      `Pack size: ${pack}`,
      `Packs to buy: ${totalPacks}`
    ]
    if (totalCost !== null) {
      lines.push(`Unit price: $${price.toFixed(2)}`)
      lines.push(`Total cost: $${totalCost.toFixed(2)}`)
    }
    lines.push('', 'Generated on your device — no data sent anywhere.')
    const text = lines.join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('card-sleeve-shopping-list', 'txt'))
  }, [isValid, settings.width, settings.height, deck, extra, totalCards, totalSleeves, pack, totalPacks, totalCost, price])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing leaves your device." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="card-width">Card width (mm)</Label>
          <Input
            id="card-width"
            type="number"
            min="1"
            step="0.5"
            value={settings.width}
            onChange={(e) => set({ width: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="card-height">Card height (mm)</Label>
          <Input
            id="card-height"
            type="number"
            min="1"
            step="0.5"
            value={settings.height}
            onChange={(e) => set({ height: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deck-size">Deck size</Label>
          <Input
            id="deck-size"
            type="number"
            min="1"
            step="1"
            value={settings.deckSize}
            onChange={(e) => set({ deckSize: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="extra-cards">Extra cards (expansions)</Label>
          <Input
            id="extra-cards"
            type="number"
            min="0"
            step="1"
            value={settings.extraCards}
            onChange={(e) => set({ extraCards: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pack-size">Pack size</Label>
          <Select value={settings.packSize} onValueChange={(v) => set({ packSize: v })}>
            <SelectTrigger id="pack-size" className="min-h-11 w-full">
              <span>{settings.packSize} sleeves</span>
            </SelectTrigger>
            <SelectContent>
              {PACK_SIZES.map((size) => (
                <SelectItem key={size} value={String(size)}>{size} sleeves</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="unit-price">Unit price per pack (optional)</Label>
          <Input
            id="unit-price"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={settings.unitPrice}
            onChange={(e) => set({ unitPrice: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      {resultText && (
        <div className="rounded-md border bg-background p-4 space-y-2">
          <pre className="whitespace-pre-wrap font-mono text-sm">{resultText}</pre>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11"
              onClick={() => copyWithFeedback(resultText)}
            >
              Copy
            </Button>
            <Button
              size="sm"
              className="min-h-11"
              onClick={buildShoppingList}
            >
              Download shopping list
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
