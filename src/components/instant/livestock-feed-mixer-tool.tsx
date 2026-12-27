'use client'

// Livestock Feed Mixer — blends two feed ingredients to hit a target protein
// percentage. Everything runs in this tab with plain browser math.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { downloadBlob } from '@/lib/download'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  currentWeight: '1000',
  targetProtein: '16',
  ingredient1: '9',
  ingredient2: '48',
  unit: 'lbs'
}

export function LivestockFeedMixerTool() {
  const [settings, set] = useToolSettings('livestock-feed-mixer', DEFAULTS)
  const [result, setResult] = useState<{ a: number; b: number; total: number; final: number } | null>(null)

  const run = useCallback(() => {
    const current = parseFloat(settings.currentWeight)
    const target = parseFloat(settings.targetProtein)
    const p1 = parseFloat(settings.ingredient1)
    const p2 = parseFloat(settings.ingredient2)

    if (!current || current <= 0) {
      toast.error('Enter a positive current feed weight.')
      return
    }
    if (!target || target <= 0) {
      toast.error('Enter a positive target protein percentage.')
      return
    }
    if (Number.isNaN(p1) || Number.isNaN(p2) || p1 < 0 || p2 < 0) {
      toast.error('Ingredient protein percentages must be valid non-negative numbers.')
      return
    }

    const low = Math.min(p1, p2)
    const high = Math.max(p1, p2)
    if (target < low || target > high) {
      toast.warning('Target protein is outside the range of your ingredients.')
      return
    }

    const denom = p2 - p1
    if (denom === 0) {
      toast.error('The two ingredients must have different protein percentages.')
      return
    }

    const a = (current * (target - p1)) / denom
    const b = current - a
    const total = current + a + b
    const final = (p1 * a + p2 * b + target * current) / total

    setResult({
      a: Math.round(a * 100) / 100,
      b: Math.round(b * 100) / 100,
      total: Math.round(total * 100) / 100,
      final: Math.round(final * 100) / 100
    })
  }, [settings])

  const downloadCsv = useCallback(() => {
    if (!result) return
    const csv = [
      'Ingredient,Amount (' + settings.unit + ')',
      'Ingredient 1,' + result.a,
      'Ingredient 2,' + result.b,
      'Total Mix Weight,' + result.total,
      'Final Protein %,' + result.final
    ].join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'feed-recipe.csv')
  }, [result, settings.unit])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="current-weight">Current feed weight</Label>
          <div className="flex gap-2">
            <Input
              id="current-weight"
              type="number"
              inputMode="decimal"
              min="0"
              value={settings.currentWeight}
              onChange={(e) => set({ currentWeight: e.target.value })}
              className="min-h-11 flex-1"
            />
            <Select value={settings.unit} onValueChange={(v) => set({ unit: v })}>
              <SelectTrigger id="unit" className="min-h-11 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lbs">lbs</SelectItem>
                <SelectItem value="kg">kg</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="target-protein">Target protein %</Label>
          <Input
            id="target-protein"
            type="number"
            inputMode="decimal"
            min="0"
            value={settings.targetProtein}
            onChange={(e) => set({ targetProtein: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ingredient-1">Ingredient 1 protein %</Label>
          <Input
            id="ingredient-1"
            type="number"
            inputMode="decimal"
            min="0"
            value={settings.ingredient1}
            onChange={(e) => set({ ingredient1: e.target.value })}
            className="min-h-11"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ingredient-2">Ingredient 2 protein %</Label>
          <Input
            id="ingredient-2"
            type="number"
            inputMode="decimal"
            min="0"
            value={settings.ingredient2}
            onChange={(e) => set({ ingredient2: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate mix
      </Button>

      {result && (
        <div className="rounded-md border p-4 space-y-2">
          <p className="text-sm"><span className="text-muted-foreground">Add ingredient 1:</span> <strong>{result.a} {settings.unit}</strong></p>
          <p className="text-sm"><span className="text-muted-foreground">Add ingredient 2:</span> <strong>{result.b} {settings.unit}</strong></p>
          <p className="text-sm"><span className="text-muted-foreground">Total mix weight:</span> <strong>{result.total} {settings.unit}</strong></p>
          <p className="text-sm"><span className="text-muted-foreground">Final protein:</span> <strong>{result.final}%</strong></p>
          <Button variant="outline" size="sm" className="min-h-11" onClick={downloadCsv}>
            Download CSV
          </Button>
        </div>
      )}
    </div>
  )
}
