'use client'

// Power Cost Calculator — estimates monthly electricity cost for an appliance
// from wattage, daily usage, and electricity rate. Pure client-side math.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Zap } from 'lucide-react'

const DEFAULTS = {
  rate: 0.17,
  wattage: 1000,
  hours: 3,
  days: 30,
}

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

export function PowerCalcTool() {
  const [settings, set] = useToolSettings('power-calc', DEFAULTS)
  const [wattage, setWattage] = useState(String(DEFAULTS.wattage))
  const [hours, setHours] = useState(String(DEFAULTS.hours))
  const [rate, setRate] = useState(String(DEFAULTS.rate))
  const [days, setDays] = useState(String(DEFAULTS.days))

  const wattNum = parseFloat(wattage)
  const hourNum = parseFloat(hours)
  const rateNum = parseFloat(rate)
  const dayNum = parseInt(days, 10)

  const dailyKwh = (wattNum / 1000) * hourNum
  const monthlyKwh = dailyKwh * dayNum
  const dailyCost = dailyKwh * rateNum
  const monthlyCost = monthlyKwh * rateNum
  const yearlyCost = monthlyCost * 12

  const isValid = wattNum > 0 && hourNum > 0 && rateNum > 0 && dayNum > 0 && dayNum <= 31

  const handleRun = useCallback(() => {
    if (!isValid) {
      toast.error('Please enter positive numbers for all fields, and days between 1 and 31.')
      return
    }
    set({ rate: rateNum, wattage: wattNum, hours: hourNum, days: dayNum })
    toast.success('Cost updated')
  }, [isValid, rateNum, wattNum, hourNum, dayNum, set])

  const copyResult = useCallback(() => {
    if (!isValid) return
    const text = `Appliance cost\nDaily: ${formatMoney(dailyCost)}\nMonthly: ${formatMoney(monthlyCost)}\nYearly: ${formatMoney(yearlyCost)}`
    copyWithFeedback(text)
  }, [isValid, dailyCost, monthlyCost, yearlyCost])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All math happens in this tab. No data leaves your device." />

      <div className="rounded-lg border bg-card p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-yellow-500" />
          <h2 className="text-sm font-medium">Appliance details</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="wattage">Wattage (W)</Label>
            <Input
              id="wattage"
              type="number"
              min="1"
              step="10"
              value={wattage}
              onChange={(e) => setWattage(e.target.value)}
              className="min-h-11"
              placeholder="e.g. 1000"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hours">Hours per day</Label>
            <Input
              id="hours"
              type="number"
              min="0.1"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate">Electricity rate ($/kWh)</Label>
            <Input
              id="rate"
              type="number"
              min="0.001"
              step="0.01"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="days">Days per month</Label>
            <Input
              id="days"
              type="number"
              min="1"
              max="31"
              step="1"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="min-h-11"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleRun} className="min-h-11 flex-1">
          Calculate cost
        </Button>
        <Button variant="outline" onClick={copyResult} disabled={!isValid} className="min-h-11 flex-1">
          Copy results
        </Button>
      </div>

      {isValid && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-muted-foreground">Daily</div>
              <div className="text-lg font-semibold">{formatMoney(dailyCost)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Monthly</div>
              <div className="text-lg font-semibold text-primary">{formatMoney(monthlyCost)}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Yearly</div>
              <div className="text-lg font-semibold">{formatMoney(yearlyCost)}</div>
            </div>
          </div>
          <div className="text-xs text-muted-foreground text-center">
            {monthlyKwh.toFixed(1)} kWh per month
          </div>
        </div>
      )}
    </div>
  )
}
