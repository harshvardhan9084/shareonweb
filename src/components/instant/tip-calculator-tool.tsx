'use client'

// Tip Calculator — splits a bill with tip percentage and per-person amounts.
// All math is done in the browser; no data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  tipPercent: '15',
  people: '2',
  roundUp: false,
}

export function TipCalculatorTool() {
  const [settings, set] = useToolSettings('tip-calculator', DEFAULTS)
  const [total, setTotal] = useState('')

  const tipPercentage = parseFloat(settings.tipPercent) || 0
  const numPeople = Math.max(1, parseInt(settings.people, 10) || 1)

  const billTotal = Math.max(0, parseFloat(total) || 0)

  const tipAmount = billTotal * (tipPercentage / 100)
  const totalWithTip = billTotal + tipAmount
  let perPerson = totalWithTip / numPeople

  const perPersonRounded = Math.ceil(perPerson)
  if (settings.roundUp) perPerson = perPersonRounded

  const result = useMemo(() => {
    if (billTotal <= 0) return null
    return {
      tipAmount,
      totalWithTip,
      perPerson,
      perPersonRounded,
      roundingBonus: perPersonRounded - (totalWithTip / numPeople),
    }
  }, [billTotal, tipAmount, totalWithTip, perPerson, perPersonRounded, numPeople])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Enter a bill total first.')
      return
    }
    const text = `Tip: $${result.tipAmount.toFixed(2)} | Total: $${result.totalWithTip.toFixed(2)} | Per person: $${result.perPerson.toFixed(2)}`
    copyWithFeedback(text)
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything is calculated in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label htmlFor="bill-total">Bill total ($)</Label>
        <Input
          id="bill-total"
          type="number"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={total}
          onChange={(e) => setTotal(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tip-percent">Tip percentage</Label>
        <Select
          value={settings.tipPercent}
          onValueChange={(v) => set({ tipPercent: v })}
        >
          <SelectTrigger id="tip-percent" className="min-h-11 w-full">
            <SelectValue placeholder="Select tip %" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10%</SelectItem>
            <SelectItem value="15">15%</SelectItem>
            <SelectItem value="18">18%</SelectItem>
            <SelectItem value="20">20%</SelectItem>
            <SelectItem value="25">25%</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="num-people">Number of people</Label>
        <Input
          id="num-people"
          type="number"
          min="1"
          step="1"
          placeholder="2"
          value={settings.people}
          onChange={(e) => set({ people: e.target.value })}
          className="min-h-11"
        />
      </div>

      <div className="flex items-center justify-between gap-4 rounded-md border p-3">
        <div className="space-y-1">
          <Label htmlFor="round-up" className="text-sm font-medium">Round up per person</Label>
          <p className="text-sm text-muted-foreground">Each person pays a whole dollar amount.</p>
        </div>
        <Switch
          id="round-up"
          checked={settings.roundUp}
          onCheckedChange={(v) => set({ roundUp: v })}
        />
      </div>

      <Button onClick={handleCopy} className="min-h-11 w-full sm:w-auto">
        Calculate &amp; copy
      </Button>

      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Tip amount</span>
            <span className="font-medium">${result.tipAmount.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Total with tip</span>
            <span className="font-medium">${result.totalWithTip.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between border-t pt-3">
            <span className="text-sm text-muted-foreground">Per person</span>
            <span className="text-lg font-semibold">${result.perPerson.toFixed(2)}</span>
          </div>
          {settings.roundUp && (
            <p className="text-xs text-muted-foreground">
              Rounded up from ${result.perPersonRounded.toFixed(2)} — the extra ${result.roundingBonus.toFixed(2)} is a rounding bonus.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
