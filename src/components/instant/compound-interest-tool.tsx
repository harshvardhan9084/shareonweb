'use client'

// Compound Interest — projects savings growth with compounding periods,
// contributions, and a year-by-year chart. All math runs in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  principal: '1000',
  monthly: '100',
  rate: '5',
  frequency: '12',
  years: '10',
}

export function CompoundInterestTool() {
  const [settings, set] = useToolSettings('compound-interest', DEFAULTS)
  const [chartData, setChartData] = useState<{ year: number; balance: number }[]>([])

  const parseNum = (s: string) => {
    const n = parseFloat(s)
    return isNaN(n) ? null : n
  }

  const run = useCallback(() => {
    const principal = parseNum(settings.principal)
    const monthly = parseNum(settings.monthly)
    const rate = parseNum(settings.rate)
    const years = parseNum(settings.years)
    const freq = parseNum(settings.frequency)

    if (principal === null || principal < 0) {
      toast.error('Enter a valid starting balance.')
      return
    }
    if (monthly === null || monthly < 0) {
      toast.error('Enter a valid monthly contribution.')
      return
    }
    if (rate === null || rate < 0) {
      toast.error('Enter a valid annual interest rate.')
      return
    }
    if (years === null || years <= 0 || years > 100) {
      toast.error('Years must be between 1 and 100.')
      return
    }
    if (freq === null || freq <= 0) {
      toast.error('Invalid compounding frequency.')
      return
    }

    const r = rate / 100
    const n = freq
    const t = years
    const yearsArr: { year: number; balance: number }[] = []

    for (let y = 1; y <= t; y++) {
      const fv = principal * Math.pow(1 + r / n, n * y) + monthly * 12 * ((Math.pow(1 + r / n, n * y) - 1) / (r / n))
      yearsArr.push({ year: y, balance: Math.round(fv * 100) / 100 })
    }

    setChartData(yearsArr)
    const final = yearsArr[yearsArr.length - 1]?.balance ?? 0
    toast.success(`Final balance: $${final.toLocaleString()}`)
  }, [settings])

  const summary = useMemo(() => {
    if (!chartData.length) return null
    const final = chartData[chartData.length - 1].balance
    const principal = parseNum(settings.principal) ?? 0
    const monthly = parseNum(settings.monthly) ?? 0
    const years = parseNum(settings.years) ?? 0
    const contributed = principal + monthly * 12 * years
    const interest = final - contributed
    return { final, contributed, interest }
  }, [chartData, settings])

  const maxBalance = useMemo(() => Math.max(...chartData.map(d => d.balance), 1), [chartData])

  const handleCopy = useCallback(() => {
    if (!summary) return
    const lines = [
      'Compound Interest Projection',
      `Final balance: $${summary.final.toLocaleString()}`,
      `Total contributed: $${summary.contributed.toLocaleString()}`,
      `Total interest: $${summary.interest.toLocaleString()}`,
      '',
      'Year, Balance',
      ...chartData.map(d => `${d.year}, $${d.balance.toLocaleString()}`),
    ]
    copyWithFeedback(lines.join('\n'))
  }, [summary, chartData])

  const handleDownloadFiles = useCallback(() => {
    if (!summary) return []
    const lines = [
      'Compound Interest Projection',
      `Final balance: $${summary.final.toLocaleString()}`,
      `Total contributed: $${summary.contributed.toLocaleString()}`,
      `Total interest: $${summary.interest.toLocaleString()}`,
      '',
      'Year, Balance',
      ...chartData.map(d => `${d.year}, $${d.balance.toLocaleString()}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    return [{ name: 'compound-interest-results.txt', blob }]
  }, [summary, chartData])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations run in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="principal">Starting balance ($)</Label>
          <Input
            id="principal"
            type="number"
            min="0"
            step="any"
            value={settings.principal}
            onChange={(e) => set({ principal: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthly">Monthly contribution ($)</Label>
          <Input
            id="monthly"
            type="number"
            min="0"
            step="any"
            value={settings.monthly}
            onChange={(e) => set({ monthly: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Annual interest rate (%)</Label>
          <Input
            id="rate"
            type="number"
            min="0"
            step="any"
            value={settings.rate}
            onChange={(e) => set({ rate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Duration (years)</Label>
          <Input
            id="years"
            type="number"
            min="1"
            max="100"
            step="1"
            value={settings.years}
            onChange={(e) => set({ years: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="frequency">Compounding frequency</Label>
          <Select value={settings.frequency} onValueChange={(v) => set({ frequency: v })}>
            <SelectTrigger id="frequency" className="min-h-11 w-full">
              <span>{settings.frequency === '1' ? 'Yearly' : settings.frequency === '4' ? 'Quarterly' : settings.frequency === '12' ? 'Monthly' : 'Daily'}</span>
            </SelectTrigger>
          </Select>
        </div>
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {summary && chartData.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">Final: ${summary.final.toLocaleString()}</Badge>
            <Badge variant="outline">Contributed: ${summary.contributed.toLocaleString()}</Badge>
            <Badge variant="outline">Interest: ${summary.interest.toLocaleString()}</Badge>
          </div>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-end gap-[2px] h-40">
                {chartData.map((d) => (
                  <div
                    key={d.year}
                    className="flex-1 bg-primary/80 rounded-t"
                    style={{ height: `${(d.balance / maxBalance) * 100}%` }}
                    title={`Year ${d.year}: $${d.balance.toLocaleString()}`}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                <span>Year 1</span>
                <span>Year {chartData.length}</span>
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11" onClick={handleCopy}>
              Copy results
            </Button>
            <DownloadAllButton files={handleDownloadFiles()} archiveName="compound-interest-results.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
