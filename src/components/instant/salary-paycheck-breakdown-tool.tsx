'use client'

// Salary Paycheck Breakdown — computes gross/net per paycheck, annual net,
// and effective tax rate from salary, frequency, tax, and deductions.
// All math runs in this tab; nothing leaves your device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  salary: '85000',
  frequency: 'biweekly',
  taxRate: '25',
  dedType: 'percent',
  dedValue: '5'
}

const FREQ = {
  weekly: { label: 'Weekly', periods: 52 },
  biweekly: { label: 'Biweekly', periods: 26 },
  monthly: { label: 'Monthly', periods: 12 }
}

export function SalaryPaycheckBreakdownTool() {
  const [settings, set] = useToolSettings('salary-paycheck-breakdown', DEFAULTS)

  const parseNum = (v: string) => {
    const n = parseFloat(v)
    return isNaN(n) || n < 0 ? 0 : n
  }

  const result = useMemo(() => {
    const salary = parseNum(settings.salary)
    const taxRate = Math.min(parseNum(settings.taxRate), 100)
    const dedValue = parseNum(settings.dedValue)
    const dedPercent = settings.dedType === 'percent' ? Math.min(dedValue, 100) : 0
    const dedFlat = settings.dedType === 'flat' ? dedValue : 0
    const periods = FREQ[settings.frequency as keyof typeof FREQ]?.periods ?? 26

    if (salary <= 0) return null

    const grossPerPaycheck = salary / periods
    const taxPerPaycheck = grossPerPaycheck * (taxRate / 100)
    const dedPerPaycheck = grossPerPaycheck * (dedPercent / 100) + dedFlat
    const netPerPaycheck = grossPerPaycheck - taxPerPaycheck - dedPerPaycheck
    const annualNet = netPerPaycheck * periods
    const effectiveTaxRate = salary > 0 ? ((salary - annualNet) / salary) * 100 : 0
    const totalDedPct = salary > 0 ? ((taxPerPaycheck + dedPerPaycheck) / grossPerPaycheck) * 100 : 0

    return {
      grossPerPaycheck,
      taxPerPaycheck,
      dedPerPaycheck,
      netPerPaycheck,
      annualNet,
      effectiveTaxRate,
      totalDedPct,
      periods
    }
  }, [settings])

  const run = useCallback(() => {
    const salary = parseNum(settings.salary)
    const taxRate = parseNum(settings.taxRate)
    const dedValue = parseNum(settings.dedValue)

    if (salary <= 0) {
      toast.error('Enter a gross annual salary greater than zero.')
      return
    }
    if (taxRate > 100) toast('Tax rate clamped to 100% for the math.')
    if (settings.dedType === 'percent' && dedValue > 100) toast('Deduction percentage clamped to 100% for the math.')
    if (dedValue < 0) toast('Deductions can’t be negative — using 0.')
  }, [settings])

  const fmt = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })

  const donut = useMemo(() => {
    if (!result) return null
    const total = result.grossPerPaycheck
    const taxPct = total > 0 ? (result.taxPerPaycheck / total) * 100 : 0
    const dedPct = total > 0 ? (result.dedPerPaycheck / total) * 100 : 0
    const netPct = Math.max(0, 100 - taxPct - dedPct)
    const r = 40
    const c = 2 * Math.PI * r
    const taxLen = (taxPct / 100) * c
    const dedLen = (dedPct / 100) * c
    const netLen = (netPct / 100) * c
    return { taxPct, dedPct, netPct, r, c, taxLen, dedLen, netLen }
  }, [result])

  const summaryText = useMemo(() => {
    if (!result) return ''
    return `Gross/paycheck: ${fmt(result.grossPerPaycheck)}
Net/paycheck: ${fmt(result.netPerPaycheck)}
Annual net: ${fmt(result.annualNet)}
Effective tax rate: ${result.effectiveTaxRate.toFixed(1)}%`
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations run in this tab — nothing is sent or stored anywhere." />

      <div className="space-y-2">
        <Label htmlFor="salary">Gross annual salary</Label>
        <Input
          id="salary"
          type="number"
          min="0"
          inputMode="decimal"
          value={settings.salary}
          onChange={(e) => set({ salary: e.target.value })}
          className="min-h-11"
          placeholder="e.g. 85000"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="frequency">Pay frequency</Label>
        <Select
          value={settings.frequency}
          onValueChange={(v) => set({ frequency: v })}
        >
          <SelectTrigger id="frequency" className="min-h-11 w-full">
            <span>{FREQ[settings.frequency as keyof typeof FREQ]?.label}</span>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(FREQ).map(([key, f]) => (
              <SelectItem key={key} value={key}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="taxRate">Tax rate (%)</Label>
        <Input
          id="taxRate"
          type="number"
          min="0"
          max="100"
          inputMode="decimal"
          value={settings.taxRate}
          onChange={(e) => set({ taxRate: e.target.value })}
          className="min-h-11"
          placeholder="e.g. 25"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="dedType">Other deductions</Label>
        <Select value={settings.dedType} onValueChange={(v) => set({ dedType: v })}>
          <SelectTrigger id="dedType" className="min-h-11 w-full">
            <span>{settings.dedType === 'percent' ? 'Percentage' : 'Flat amount'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="percent">Percentage</SelectItem>
            <SelectItem value="flat">Flat amount</SelectItem>
          </SelectContent>
        </Select>
        <Input
          type="number"
          min="0"
          inputMode="decimal"
          value={settings.dedValue}
          onChange={(e) => set({ dedValue: e.target.value })}
          className="min-h-11"
          placeholder={settings.dedType === 'percent' ? 'e.g. 5' : 'e.g. 200'}
        />
      </div>

      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Calculate
      </Button>

      {result && donut && (
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-background p-4 sm:flex-row sm:items-start">
            <svg viewBox="0 0 100 100" className="h-40 w-40 shrink-0" role="img" aria-label="Deduction donut chart">
              <circle cx="50" cy="50" r={donut.r} fill="none" stroke="var(--color-border)" strokeWidth="12" />
              <circle
                cx="50" cy="50" r={donut.r} fill="none"
                stroke="var(--color-destructive)" strokeWidth="12"
                strokeDasharray={`${donut.taxLen} ${donut.c - donut.taxLen}`}
                strokeDashoffset={donut.c / 4}
              />
              <circle
                cx="50" cy="50" r={donut.r} fill="none"
                stroke="var(--color-warning)" strokeWidth="12"
                strokeDasharray={`${donut.dedLen} ${donut.c - donut.dedLen}`}
                strokeDashoffset={donut.c / 4 - donut.taxLen}
              />
              <circle
                cx="50" cy="50" r={donut.r} fill="none"
                stroke="var(--color-primary)" strokeWidth="12"
                strokeDasharray={`${donut.netLen} ${donut.c - donut.netLen}`}
                strokeDashoffset={donut.c / 4 - donut.taxLen - donut.dedLen}
              />
            </svg>
            <div className="space-y-1 text-sm">
              <p className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-full bg-destructive" /> Taxes: {donut.taxPct.toFixed(1)}%</p>
              <p className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-full bg-warning" /> Deductions: {donut.dedPct.toFixed(1)}%</p>
              <p className="flex items-center gap-2"><span className="inline-block h-3 w-3 rounded-full bg-primary" /> Net: {donut.netPct.toFixed(1)}%</p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-background p-4">
            <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Gross per paycheck</dt><dd className="font-medium">{fmt(result.grossPerPaycheck)}</dd></div>
              <div><dt className="text-muted-foreground">Net per paycheck</dt><dd className="font-medium">{fmt(result.netPerPaycheck)}</dd></div>
              <div><dt className="text-muted-foreground">Annual net</dt><dd className="font-medium">{fmt(result.annualNet)}</dd></div>
              <div><dt className="text-muted-foreground">Effective tax rate</dt><dd className="font-medium">{result.effectiveTaxRate.toFixed(1)}%</dd></div>
            </dl>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 min-h-11 w-full sm:w-auto"
              onClick={() => copyWithFeedback(summaryText)}
            >
              Copy summary
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
