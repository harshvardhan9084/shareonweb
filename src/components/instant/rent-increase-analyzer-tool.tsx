'use client'

// Rent Increase Analyzer — calculates the percentage increase between old and new
// rent, compares it against an optional legal cap or inflation rate, and flags
// over-cap increases with clear warning styling. All math happens in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { cap: '' }

export function RentIncreaseAnalyzerTool() {
  const [oldRent, setOldRent] = useState('')
  const [newRent, setNewRent] = useState('')
  const [result, setResult] = useState<{ pct: number; exceeds: boolean; suggestedMax: string } | null>(null)
  const [settings, set] = useToolSettings('rent-increase-analyzer', DEFAULTS)

  const run = useCallback(() => {
    const oldVal = Number(oldRent)
    const newVal = Number(newRent)
    const capVal = settings.cap.trim() === '' ? null : Number(settings.cap)

    if (!oldRent.trim() || !newRent.trim() || !isFinite(oldVal) || !isFinite(newVal)) {
      toast.error('Enter valid numbers for both old and new rent.')
      return
    }
    if (oldVal <= 0) {
      toast.error('Old rent must be greater than zero.')
      return
    }
    if (newVal < 0) {
      toast.error('New rent cannot be negative.')
      return
    }
    if (capVal !== null && (!isFinite(capVal) || capVal < 0)) {
      toast.error('Cap must be a non-negative number.')
      return
    }

    const pct = ((newVal - oldVal) / oldVal) * 100
    const exceeds = capVal !== null && pct > capVal
    const suggestedMax = capVal !== null ? (oldVal * (1 + capVal / 100)).toFixed(2) : ''
    setResult({ pct, exceeds, suggestedMax })
  }, [oldRent, newRent, settings.cap])

  const copyResult = useCallback(() => {
    if (!result) return
    const capNote = result.exceeds ? ' — EXCEEDS cap' : ' — within cap'
    const text = `Rent increase: ${result.pct.toFixed(2)}%${capNote}` + (result.suggestedMax ? ` | Suggested legal max rent: $${result.suggestedMax}` : '')
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your rent figures never leave your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="old-rent">Old rent ($)</Label>
          <Input
            id="old-rent"
            type="number"
            min="0"
            step="0.01"
            placeholder="1200"
            value={oldRent}
            onChange={(e) => setOldRent(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-rent">New rent ($)</Label>
          <Input
            id="new-rent"
            type="number"
            min="0"
            step="0.01"
            placeholder="1320"
            value={newRent}
            onChange={(e) => setNewRent(e.target.value)}
            className="min-h-11"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="cap">Legal cap or inflation (%) — optional</Label>
        <Input
          id="cap"
          type="number"
          min="0"
          step="0.01"
          placeholder="5"
          value={settings.cap}
          onChange={(e) => set({ cap: e.target.value })}
          className="min-h-11"
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate increase
      </Button>
      {result && (
        <div className={`space-y-3 rounded-lg border p-4 ${result.exceeds ? 'border-red-500 bg-red-50' : 'border-border bg-background'}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm text-muted-foreground">Increase</p>
              <p className={`text-2xl font-bold ${result.exceeds ? 'text-red-600' : 'text-foreground'}`}>
                {result.pct.toFixed(2)}%
              </p>
            </div>
            {result.exceeds && (
              <span className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white">
                Exceeds cap
              </span>
            )}
          </div>
          {settings.cap.trim() !== '' && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Suggested legal max rent</p>
              <p className="text-lg font-semibold">${result.suggestedMax}</p>
            </div>
          )}
          <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>
            Copy result
          </Button>
        </div>
      )}
    </div>
  )
}
