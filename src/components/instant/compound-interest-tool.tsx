'use client'

// Compound Interest — a full client-side calculator that shows year-by-year
// growth with contributions and compounding periods. Everything is computed
// locally with plain JavaScript; no data ever leaves this device.

import { useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface YearRow {
  year: number
  contributions: number
  interest: number
  balance: number
}

export function CompoundInterestTool() {
  const settings = useToolSettings('sow-compound-interest-settings-v1', {
    principal: '10000',
    monthly: '500',
    rate: '7',
    years: '20',
    frequency: '12',
  })

  const [principal, setPrincipal] = useState(settings.principal)
  const [monthly, setMonthly] = useState(settings.monthly)
  const [rate, setRate] = useState(settings.rate)
  const [years, setYears] = useState(settings.years)
  const [frequency, setFrequency] = useState(settings.frequency)

  const rows = useMemo<YearRow[]>(() => {
    const p = parseFloat(principal)
    const m = parseFloat(monthly)
    const r = parseFloat(rate)
    const y = parseInt(years, 10)
    const f = parseInt(frequency, 10)

    if (isNaN(p) || isNaN(m) || isNaN(r) || isNaN(y) || isNaN(f)) return []
    if (p < 0 || m < 0 || r < 0 || y <= 0 || f <= 0) return []
    if (!isFinite(p) || !isFinite(m) || !isFinite(r) || !isFinite(y) || !isFinite(f)) return []

    const annualRate = r / 100
    const perPeriod = annualRate / f
    const periodsPerYear = f
    const totalPeriods = y * f
    let balance = p
    let totalContrib = p
    const out: YearRow[] = []

    for (let period = 1; period <= totalPeriods; period++) {
      balance *= 1 + perPeriod
      if (period % periodsPerYear === 0) {
        const year = period / periodsPerYear
        const yearStart = out.length > 0 ? out[out.length - 1].balance : p
        const interest = balance - yearStart - m * periodsPerYear
        totalContrib += m * periodsPerYear
        out.push({ year, contributions: totalContrib, interest, balance })
      }
    }
    return out
  }, [principal, monthly, rate, years, frequency])

  const latest = rows[rows.length - 1]
  const totalInterest = latest ? latest.balance - latest.contributions : 0

  const handleDownload = () => {
    if (!rows.length) {
      toast.error('Enter valid numbers first.')
      return
    }
    const header = 'Year,Contributions,Interest,Balance\n'
    const body = rows
      .map(
        (r) => `${r.year},${r.contributions.toFixed(2)},${r.interest.toFixed(2)},${r.balance.toFixed(2)}`
      )
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('compound-interest.csv'))
  }

  const maxBalance = Math.max(...rows.map((r) => r.balance), 1)

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All math happens in this tab. Nothing is uploaded." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ci-principal">Starting amount</Label>
          <Input
            id="ci-principal"
            type="number"
            min="0"
            step="100"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ci-monthly">Monthly contribution</Label>
          <Input
            id="ci-monthly"
            type="number"
            min="0"
            step="10"
            value={monthly}
            onChange={(e) => setMonthly(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ci-rate">Annual interest rate (%)</Label>
          <Input
            id="ci-rate"
            type="number"
            min="0"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ci-years">Number of years</Label>
          <Input
            id="ci-years"
            type="number"
            min="1"
            step="1"
            value={years}
            onChange={(e) => setYears(e.target.value)}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ci-frequency">Compounding frequency</Label>
          <Select
            id="ci-frequency"
            value={frequency}
            onValueChange={setFrequency}
            className="min-h-11"
          >
            <option value="1">Annually</option>
            <option value="2">Semi-annually</option>
            <option value="4">Quarterly</option>
            <option value="12">Monthly</option>
            <option value="365">Daily</option>
          </Select>
        </div>
      </div>

      {rows.length > 0 && latest ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Final balance</p>
              <p className="text-2xl font-semibold">${latest.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Total contributions</p>
              <p className="text-2xl font-semibold">${latest.contributions.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
            </div>
            <div className="rounded-lg border bg-background p-4">
              <p className="text-sm text-muted-foreground">Total interest earned</p>
              <p className="text-2xl font-semibold">${totalInterest.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
            </div>
          </div>

          <div className="rounded-lg border bg-background p-4">
            <p className="mb-3 text-sm font-medium">Growth chart</p>
            <div className="flex h-40 items-end gap-[2px]">
              {rows.map((r) => (
                <div
                  key={r.year}
                  className="flex-1 rounded-t bg-primary/70"
                  style={{ height: `${(r.balance / maxBalance) * 100}%` }}
                  title={`Year ${r.year}: $${r.balance.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted-foreground">
              <span>Year 1</span>
              <span>Year {latest.year}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => copyWithFeedback(rows.map((r) => `Year ${r.year}: $${r.balance.toFixed(2)}`).join('\n'))}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy breakdown
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Download CSV
            </Button>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Enter valid numbers to see the growth chart.</p>
      )}
    </div>
  )
}
