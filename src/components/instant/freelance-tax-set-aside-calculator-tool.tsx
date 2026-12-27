'use client'

// Tax Set-Aside Calculator — estimates how much freelance income to set aside
// for taxes by combining federal, state, and self-employment rates. All math
// happens in this tab; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  income: '60000',
  status: 'single',
  state: 'CA',
  deductions: '0',
  rate: 25,
}

const STATUS_LABELS: Record<string, string> = {
  single: 'Single',
  joint: 'Married filing jointly',
  head: 'Head of household',
}

const STATE_RATES: Record<string, number> = {
  AL: 5.0, AK: 0.0, AZ: 2.5, AR: 4.4, CA: 9.3, CO: 4.4, CT: 5.5,
  DE: 5.5, FL: 0.0, GA: 5.75, HI: 7.2, ID: 5.8, IL: 4.95, IN: 3.15,
  IA: 5.7, KS: 5.7, KY: 5.0, LA: 4.25, ME: 7.15, MD: 5.75, MA: 5.0,
  MI: 4.25, MN: 7.85, MS: 5.0, MO: 5.4, MT: 6.75, NE: 6.84, NV: 0.0,
  NH: 0.0, NJ: 6.37, NM: 4.9, NY: 6.85, NC: 5.25, ND: 2.9, OH: 3.99,
  OK: 4.75, OR: 9.9, PA: 3.07, RI: 5.99, SC: 7.0, SD: 0.0, TN: 0.0,
  TX: 0.0, UT: 4.95, VT: 6.6, VA: 5.75, WA: 0.0, WV: 6.5, WI: 5.3,
  WY: 0.0, DC: 8.5,
}

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi',
  MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire',
  NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina',
  ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee',
  TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington',
  WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', DC: 'District of Columbia',
}

export function FreelanceTaxSetAsideCalculatorTool() {
  const [settings, set] = useToolSettings('freelance-tax-set-aside-calculator', DEFAULTS)
  const [copied, setCopied] = useState(false)

  const income = parseFloat(settings.income)
  const deductions = parseFloat(settings.deductions) || 0
  const taxable = Math.max(0, income - deductions)

  const federalRate = useMemo(() => {
    if (settings.status === 'single') {
      if (taxable <= 11600) return 10
      if (taxable <= 47150) return 12
      if (taxable <= 100525) return 22
      if (taxable <= 191950) return 24
      return 32
    }
    if (settings.status === 'joint') {
      if (taxable <= 23200) return 10
      if (taxable <= 94300) return 12
      if (taxable <= 201050) return 22
      if (taxable <= 383900) return 24
      return 32
    }
    if (taxable <= 16550) return 10
    if (taxable <= 63100) return 12
    if (taxable <= 100500) return 22
    if (taxable <= 191950) return 24
    return 32
  }, [settings.status, taxable])

  const stateRate = STATE_RATES[settings.state] ?? 5
  const seRate = 15.3
  const totalRate = federalRate + stateRate + seRate * 0.9235

  const annualTax = taxable * (totalRate / 100)
  const monthly = annualTax / 12
  const quarterly = annualTax / 4

  const formatMoney = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

  const run = useCallback(() => {
    if (!settings.income || parseFloat(settings.income) <= 0 || isNaN(income)) {
      toast.error('Enter your expected annual net income first.')
      return
    }
    if (isNaN(deductions) || deductions < 0) {
      toast.error('Deductions cannot be negative.')
      return
    }
    toast.success(`Set aside ${formatMoney(monthly)} per month.`)
  }, [settings.income, settings.deductions, monthly, income, deductions])

  const copySummary = useCallback(() => {
    const lines = [
      `Tax Set-Aside Summary for ${settings.status === 'single' ? 'Single' : settings.status === 'joint' ? 'Married filing jointly' : 'Head of household'}`,
      `State: ${STATE_NAMES[settings.state] ?? settings.state} (${stateRate.toFixed(1)}%)`,
      `Federal bracket: ${federalRate}%`,
      `Self-employment: 15.3% (92.35% effective)`,
      `Combined rate: ${totalRate.toFixed(1)}%`,
      '',
      `Annual set-aside: ${formatMoney(annualTax)}`,
      `Monthly set-aside: ${formatMoney(monthly)}`,
      `Quarterly set-aside: ${formatMoney(quarterly)}`,
    ]
    copyWithFeedback(lines.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [settings.status, settings.state, stateRate, federalRate, totalRate, annualTax, monthly, quarterly])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations run in this tab. Your income never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="income">Expected annual net income</Label>
          <Input
            id="income"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="60000"
            value={settings.income}
            onChange={(e) => set({ income: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="deductions">Prior-year deductions</Label>
          <Input
            id="deductions"
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0"
            value={settings.deductions}
            onChange={(e) => set({ deductions: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Filing status</Label>
          <Select value={settings.status} onValueChange={(v) => set({ status: v })}>
            <SelectTrigger id="status" className="min-h-11">
              <span>{STATUS_LABELS[settings.status]}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="state">State</Label>
          <Select value={settings.state} onValueChange={(v) => set({ state: v })}>
            <SelectTrigger id="state" className="min-h-11">
              <span>{STATE_NAMES[settings.state] ?? settings.state}</span>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATE_NAMES).map(([abbr, name]) => (
                <SelectItem key={abbr} value={abbr}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="rate">Set-aside rate</Label>
          <span className="text-sm font-medium">{settings.rate}%</span>
        </div>
        <Slider
          id="rate"
          min={10}
          max={50}
          step={1}
          value={[settings.rate]}
          onValueChange={([v]) => set({ rate: v })}
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate set-aside
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Set-aside breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Monthly</div>
              <div className="text-lg font-semibold">{formatMoney(monthly)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Quarterly</div>
              <div className="text-lg font-semibold">{formatMoney(quarterly)}</div>
            </div>
            <div className="rounded-md border p-3">
              <div className="text-xs text-muted-foreground">Annual</div>
              <div className="text-lg font-semibold">{formatMoney(annualTax)}</div>
            </div>
          </div>

          <Separator />

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Federal ({federalRate}%)</span>
              <span className="font-medium">{formatMoney(taxable * (federalRate / 100))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">State ({stateRate.toFixed(1)}%)</span>
              <span className="font-medium">{formatMoney(taxable * (stateRate / 100))}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Self-employment (15.3%)</span>
              <span className="font-medium">{formatMoney(taxable * (seRate * 0.9235 / 100))}</span>
            </div>
          </div>

          <Separator />

          <Button variant="outline" className="min-h-11 w-full" onClick={copySummary}>
            {copied ? 'Copied!' : 'Copy summary'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
