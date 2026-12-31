'use client'

// Roommate Rent Splitter — splits total monthly rent among roommates by
// custom weights (e.g., master bedroom 1.2x, small room 0.8x). All math
// happens in this tab with plain browser APIs — nothing is uploaded.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Trash2, Plus } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { rent: '1200' }

interface Roommate {
  name: string
  weight: string
}

export function RoommateRentSplitCalcTool() {
  const [settings, set] = useToolSettings('roommate-rent-split-calc', DEFAULTS)
  const [roommates, setRoommates] = useState<Roommate[]>([
    { name: 'Alex', weight: '1.2' },
    { name: 'Sam', weight: '1' },
    { name: 'Jordan', weight: '0.8' },
  ])
  const [result, setResult] = useState<{ name: string; amount: number; weight: number }[] | null>(null)

  const updateRoommate = useCallback((index: number, patch: Partial<Roommate>) => {
    setRoommates((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }, [])

  const addRoommate = useCallback(() => {
    setRoommates((prev) => [...prev, { name: '', weight: '1' }])
  }, [])

  const removeRoommate = useCallback((index: number) => {
    setRoommates((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const setEqualWeights = useCallback(() => {
    setRoommates((prev) => prev.map((r) => ({ ...r, weight: '1' })))
  }, [])

  const calculateShares = useCallback(() => {
    const rent = parseFloat(settings.rent)
    if (!rent || rent <= 0) {
      toast.error('Enter a valid monthly rent.')
      return
    }
    if (roommates.length === 0) {
      toast.error('Add at least one roommate.')
      return
    }
    const weights = roommates.map((r) => parseFloat(r.weight))
    if (weights.some((w) => !isFinite(w) || w < 0)) {
      toast.error('All weights must be zero or positive numbers.')
      return
    }
    const totalWeight = weights.reduce((a, b) => a + b, 0)
    if (totalWeight <= 0) {
      toast.error('Total weight must be greater than zero.')
      return
    }
    const shares = roommates.map((r, i) => ({
      name: r.name.trim() || `Roommate ${i + 1}`,
      weight: weights[i],
      amount: (rent * weights[i]) / totalWeight,
    }))
    setResult(shares)
  }, [settings.rent, roommates])

  const copyBreakdown = useCallback(() => {
    if (!result) return
    const lines = [
      `Monthly rent: $${parseFloat(settings.rent).toFixed(2)}`,
      '',
      ...result.map((r) => `${r.name}: $${r.amount.toFixed(2)} (${r.weight}x)`),
      '',
      `Total: $${result.reduce((a, r) => a + r.amount, 0).toFixed(2)}`,
    ]
    copyWithFeedback(lines.join('\n'))
  }, [result, settings.rent])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All rent math happens in this tab — no data leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="rent">Total monthly rent</Label>
        <Input
          id="rent"
          type="number"
          min="0"
          step="0.01"
          value={settings.rent}
          onChange={(e) => set({ rent: e.target.value })}
          className="min-h-11"
          placeholder="e.g., 1200"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Label>Roommates</Label>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={setEqualWeights}>
              Equal split
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={addRoommate}>
              <Plus className="mr-1 h-4 w-4" /> Add
            </Button>
          </div>
        </div>

        {roommates.map((mate, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1 space-y-1">
              <Label htmlFor={`name-${i}`} className="text-xs">Name</Label>
              <Input
                id={`name-${i}`}
                value={mate.name}
                onChange={(e) => updateRoommate(i, { name: e.target.value })}
                className="min-h-11"
                placeholder={`Roommate ${i + 1}`}
              />
            </div>
            <div className="w-24 space-y-1">
              <Label htmlFor={`weight-${i}`} className="text-xs">Weight</Label>
              <Input
                id={`weight-${i}`}
                type="number"
                min="0"
                step="0.1"
                value={mate.weight}
                onChange={(e) => updateRoommate(i, { weight: e.target.value })}
                className="min-h-11"
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="min-h-11 min-w-11"
              onClick={() => removeRoommate(i)}
              aria-label={`Remove ${mate.name || `roommate ${i + 1}`}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button onClick={calculateShares} className="min-h-11 w-full sm:w-auto">
        Calculate shares
      </Button>

      {result && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-background">
            <div className="grid grid-cols-2 gap-2 border-b border-border px-4 py-3 text-sm font-medium text-muted-foreground sm:grid-cols-3">
              <span>Roommate</span>
              <span className="text-right">Weight</span>
              <span className="text-right">Share</span>
            </div>
            {result.map((r, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 border-b border-border px-4 py-3 text-sm last:border-0 sm:grid-cols-3">
                <span className="font-medium">{r.name}</span>
                <span className="text-right text-muted-foreground">{r.weight.toFixed(1)}x</span>
                <span className="text-right font-semibold">${r.amount.toFixed(2)}</span>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 px-4 py-3 text-sm font-semibold sm:grid-cols-3">
              <span>Total</span>
              <span className="text-right">{result.reduce((a, r) => a + r.weight, 0).toFixed(1)}x</span>
              <span className="text-right">${result.reduce((a, r) => a + r.amount, 0).toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-border bg-background p-4">
            {result.map((r, i) => (
              <p key={i} className="text-sm text-muted-foreground">
                {r.name} pays <span className="font-semibold text-foreground">${r.amount.toFixed(2)}</span> per month ({r.weight.toFixed(1)}x weight).
              </p>
            ))}
          </div>

          <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={copyBreakdown}>
            Copy breakdown
          </Button>
        </div>
      )}
    </div>
  )
}