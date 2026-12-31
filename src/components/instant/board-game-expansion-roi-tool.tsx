'use client'

// Expansion ROI Analyzer — compares a board game expansion's cost against
// the extra playtime it unlocks. All math runs in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  price: '29.99',
  playLength: '1.5',
  extraPlays: '2',
  lifespan: '12',
  budget: '2'
}

interface Result {
  costPerHour: number
  paybackMonths: number
  totalHours: number
  worthIt: boolean
}

export function BoardGameExpansionRoiTool() {
  const [settings, set] = useToolSettings('board-game-expansion-roi', DEFAULTS)
  const [result, setResult] = useState<Result | null>(null)

  const run = useCallback(() => {
    const price = parseFloat(settings.price)
    const playLength = parseFloat(settings.playLength)
    const extraPlays = parseFloat(settings.extraPlays)
    const lifespan = parseFloat(settings.lifespan) || 1
    const budget = parseFloat(settings.budget)

    if (isNaN(price) || price <= 0) {
      toast.error('Enter a valid expansion price.')
      return
    }
    if (isNaN(playLength) || playLength <= 0) {
      toast.error('Enter a valid play length.')
      return
    }
    if (isNaN(extraPlays) || extraPlays <= 0) {
      toast.error('Enter a valid number of extra plays.')
      return
    }
    if (isNaN(lifespan) || lifespan <= 0) {
      toast.error('Lifespan must be positive.')
      return
    }
    if (isNaN(budget) || budget <= 0) {
      toast.error('Enter a valid hourly budget.')
      return
    }

    const totalHours = playLength * extraPlays * lifespan
    const costPerHour = price / totalHours
    const paybackMonths = price / (playLength * extraPlays * budget)
    const worthIt = costPerHour <= budget

    setResult({ costPerHour, paybackMonths, totalHours, worthIt })
  }, [settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const text = `Expansion ROI Analysis\nPrice: $${settings.price}\nAvg play length: ${settings.playLength} hours\nExtra plays/month: ${settings.extraPlays}\nLifespan: ${settings.lifespan} months\nHourly budget: $${settings.budget}\n\nCost per extra hour: $${result.costPerHour.toFixed(2)}\nPayback time: ${result.paybackMonths.toFixed(1)} months\nTotal extra hours: ${result.totalHours.toFixed(1)}\nVerdict: ${result.worthIt ? 'Worth it' : 'Not worth it'}`
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, 'expansion-roi.txt')
  }, [result, settings])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. No data leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="price">Expansion price ($)</Label>
          <Input
            id="price"
            type="number"
            min="0"
            step="0.01"
            value={settings.price}
            onChange={(e) => set({ price: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="playLength">Base game avg play length (hours)</Label>
          <Input
            id="playLength"
            type="number"
            min="0"
            step="0.25"
            value={settings.playLength}
            onChange={(e) => set({ playLength: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="extraPlays">Extra plays per month</Label>
          <Input
            id="extraPlays"
            type="number"
            min="0"
            step="1"
            value={settings.extraPlays}
            onChange={(e) => set({ extraPlays: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lifespan">Expected lifespan (months)</Label>
          <Input
            id="lifespan"
            type="number"
            min="0"
            step="1"
            value={settings.lifespan}
            onChange={(e) => set({ lifespan: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="budget">Hourly entertainment budget ($)</Label>
          <Input
            id="budget"
            type="number"
            min="0"
            step="0.25"
            value={settings.budget}
            onChange={(e) => set({ budget: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Analyze ROI
      </Button>

      {result && (
        <div className="space-y-3 rounded-lg border bg-background p-4">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cost per extra hour</span>
              <span className="font-medium">${result.costPerHour.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payback time</span>
              <span className="font-medium">{result.paybackMonths.toFixed(1)} months</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total extra hours</span>
              <span className="font-medium">{result.totalHours.toFixed(1)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Verdict</span>
              <span className={`font-medium ${result.worthIt ? 'text-green-600' : 'text-red-600'}`}>
                {result.worthIt ? 'Worth it' : 'Not worth it'}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(`Cost per hour: $${result.costPerHour.toFixed(2)} | Payback: ${result.paybackMonths.toFixed(1)} months | ${result.worthIt ? 'Worth it' : 'Not worth it'}`)}
            >
              Copy summary
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-11 flex-1"
              onClick={handleDownload}
            >
              Download report
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
