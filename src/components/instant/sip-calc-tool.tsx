'use client'

// SIP Calculator — monthly investment growth projection with optional step-up.
// All math runs in this tab; no data leaves the device.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  monthly: '5000',
  rate: '12',
  years: '10',
  stepUp: '10',
  stepEnabled: 'false',
}

const formatCurrency = (value: number) => {
  return value.toLocaleString('en-IN')
}

interface Row {
  year: number
  invested: number
  value: number
}

export function SipCalcTool() {
  const [settings, set] = useToolSettings('sip-calc', DEFAULTS)

  const monthly = parseFloat(settings.monthly) || 0
  const rate = parseFloat(settings.rate) || 0
  const years = parseInt(settings.years, 10) || 0
  const stepUp = parseFloat(settings.stepUp) || 0
  const stepEnabled = settings.stepEnabled === 'true'

  const result = useMemo(() => {
    if (!monthly || !rate || !years) return null
    const monthlyRate = rate / 100 / 12
    let invested = 0
    let corpus = 0
    const rows: Row[] = []
    for (let y = 0; y < years; y++) {
      const amount = stepEnabled ? monthly * Math.pow(1 + stepUp / 100, y) : monthly
      for (let m = 0; m < 12; m++) {
        invested += amount
        corpus = (corpus + amount) * (1 + monthlyRate)
      }
      rows.push({ year: y + 1, invested: Math.round(invested), value: Math.round(corpus) })
    }
    return { invested, corpus, rows }
  }, [monthly, rate, years, stepUp, stepEnabled])

  const copySummary = useCallback(() => {
    if (!result) {
      toast.error('Enter a monthly amount, rate, and years first.')
      return
    }
    const text = `SIP Projection\nMonthly: ${monthly}\nAnnual return: ${rate}%\nYears: ${years}\nStep-up: ${stepEnabled ? stepUp + '% yearly' : 'None'}\nTotal invested: ${formatCurrency(result.invested)}\nEstimated corpus: ${formatCurrency(result.corpus)}\nEstimated returns: ${formatCurrency(result.corpus - result.invested)}`
    copyWithFeedback(text)
  }, [result, monthly, rate, years, stepEnabled, stepUp])

  const downloadCsv = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const header = 'Year,Total Invested,Corpus Value\n'
    const body = result.rows.map(r => `${r.year},${r.invested},${r.value}`).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    downloadBlob(blob, 'sip-projection.csv')
  }, [result])

  const clearAll = useCallback(() => {
    set({ monthly: '', rate: '', years: '', stepUp: '', stepEnabled: 'false' })
    toast.success('All fields cleared.')
  }, [set])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Every calculation runs in this tab. Your numbers never leave your device." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="monthly">Monthly SIP amount</Label>
          <Input
            id="monthly"
            type="number"
            min="0"
            placeholder="5000"
            value={settings.monthly}
            onChange={(e) => set({ monthly: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="rate">Expected annual return (%)</Label>
          <Input
            id="rate"
            type="number"
            min="0"
            step="0.1"
            placeholder="12"
            value={settings.rate}
            onChange={(e) => set({ rate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="years">Investment duration (years)</Label>
          <Input
            id="years"
            type="number"
            min="1"
            max="50"
            placeholder="10"
            value={settings.years}
            onChange={(e) => set({ years: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stepEnabled">Annual step-up</Label>
          <Select
            value={settings.stepEnabled}
            onValueChange={(v) => set({ stepEnabled: v })}
          >
            <SelectTrigger id="stepEnabled" className="min-h-11">
              <span>{stepEnabled ? 'Enabled' : 'Disabled'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="false">Disabled</SelectItem>
              <SelectItem value="true">Enabled</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {stepEnabled && (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="stepUp">Yearly increase (%)</Label>
            <Input
              id="stepUp"
              type="number"
              min="0"
              step="0.5"
              placeholder="10"
              value={settings.stepUp}
              onChange={(e) => set({ stepUp: e.target.value })}
              className="min-h-11"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={copySummary} className="min-h-11">Copy Summary</Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11">Download CSV</Button>
        <TwoStepClear onErase={clearAll} question="Clear all SIP fields?" />
      </div>

      {result && (
        <div className="rounded-lg border bg-background p-4 space-y-3">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-sm text-muted-foreground">Total Invested</p>
              <p className="text-lg font-semibold">₹{result.invested.toLocaleString('en-IN')}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Estimated Returns</p>
              <p className="text-lg font-semibold">₹{(result.corpus - result.invested).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Projected Corpus</p>
              <p className="text-lg font-semibold text-primary">₹{result.corpus.toLocaleString('en-IN')}</p>
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Year</th>
                  <th className="text-right py-2">Invested</th>
                  <th className="text-right py-2">Value</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map(r => (
                  <tr key={r.year} className="border-b last:border-0">
                    <td className="py-1.5">{r.year}</td>
                    <td className="text-right py-1.5">₹{r.invested.toLocaleString('en-IN')}</td>
                    <td className="text-right py-1.5">₹{r.value.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}