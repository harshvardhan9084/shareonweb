'use client'

// Freelance Rate Calculator — turns target annual income into hourly and
// project rates based on billable capacity. All math happens in this tab.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  income: '80000',
  days: '220',
  hours: '6',
  taxPercent: '30',
  currency: 'USD',
}

const CURRENCIES: Record<string, { symbol: string; label: string }> = {
  USD: { symbol: '$', label: 'USD ($)' },
  EUR: { symbol: '€', label: 'EUR (€)' },
  GBP: { symbol: '£', label: 'GBP (£)' },
  CAD: { symbol: 'C$', label: 'CAD (C$)' },
  AUD: { symbol: 'A$', label: 'AUD (A$)' },
  INR: { symbol: '₹', label: 'INR (₹)' },
}

export function FreelanceRateTool() {
  const [settings, set] = useToolSettings('freelance-rate', DEFAULTS)

  const parseNum = (s: string) => {
    const n = parseFloat(s)
    return isNaN(n) || n <= 0 ? 0 : n
  }

  const results = useMemo(() => {
    const income = parseNum(settings.income)
    const days = parseNum(settings.days)
    const hours = parseNum(settings.hours)
    const tax = parseNum(settings.taxPercent)
    if (!income || !days || !hours) return null
    const billableHours = days * hours
    const taxMultiplier = 1 + tax / 100
    const adjustedIncome = income * taxMultiplier
    const hourly = adjustedIncome / billableHours
    return {
      hourly,
      day: hourly * hours,
      small: hourly * 3,
      medium: hourly * 10,
      large: hourly * 40,
    }
  }, [settings])

  const fmt = useCallback((n: number) => {
    const sym = CURRENCIES[settings.currency]?.symbol ?? '$'
    return `${sym}${n.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
  }, [settings.currency])

  const copyAll = useCallback(async () => {
    if (!results) {
      toast.error('Fill in income, days, and hours first.')
      return
    }
    const text = [
      `Hourly rate: ${fmt(results.hourly)}`,
      `Day rate: ${fmt(results.day)}`,
      `Small project (3h): ${fmt(results.small)}`,
      `Medium project (10h): ${fmt(results.medium)}`,
      `Large project (40h): ${fmt(results.large)}`,
    ].join('\n')
    await copyWithFeedback(text)
  }, [results, fmt])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="income">Target annual income</Label>
          <Input
            id="income"
            type="number"
            inputMode="decimal"
            value={settings.income}
            onChange={(e) => set({ income: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Currency</Label>
          <Select value={settings.currency} onValueChange={(v) => set({ currency: v })}>
            <SelectTrigger id="currency" className="min-h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(CURRENCIES).map(([code, info]) => (
                <SelectItem key={code} value={code}>{info.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="days">Billable days per year</Label>
          <Input
            id="days"
            type="number"
            inputMode="decimal"
            value={settings.days}
            onChange={(e) => set({ days: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Billable hours per day</Label>
          <Input
            id="hours"
            type="number"
            inputMode="decimal"
            value={settings.hours}
            onChange={(e) => set({ hours: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tax">Tax + overhead %</Label>
          <Input
            id="tax"
            type="number"
            inputMode="decimal"
            value={settings.taxPercent}
            onChange={(e) => set({ taxPercent: e.target.value })}
            className="min-h-11"
          />
        </div>
      </div>

      {results && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Hourly rate</span>
              <span className="text-2xl font-semibold">{fmt(results.hourly)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Day rate</span>
              <span className="text-lg font-medium">{fmt(results.day)}</span>
            </div>
            <div className="border-t pt-3">
              <p className="mb-2 text-sm font-medium">Project rates</p>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span>Small (3h)</span><span>{fmt(results.small)}</span></div>
                <div className="flex justify-between"><span>Medium (10h)</span><span>{fmt(results.medium)}</span></div>
                <div className="flex justify-between"><span>Large (40h)</span><span>{fmt(results.large)}</span></div>
              </div>
            </div>
            <Button variant="outline" className="min-h-11 w-full" onClick={copyAll}>
              Copy all rates
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
