'use client'

// Contract Rate Scaler — converts hourly rates across periods, plans income
// targets, applies agency fees, and exports a summary. Runs fully on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  rate: '85',
  hours: '40',
  period: 'week',
  target: '0',
  fee: '0',
}

export function ContractRateScalerTool() {
  const [settings, set] = useToolSettings('contract-rate-scaler', DEFAULTS)
  const [summary, setSummary] = useState('')

  const values = useMemo(() => ({
    rate: Math.max(0, parseFloat(settings.rate) || 0),
    hours: Math.max(0, parseFloat(settings.hours) || 0),
    target: Math.max(0, parseFloat(settings.target) || 0),
    fee: Math.max(0, parseFloat(settings.fee) || 0),
  }), [settings])

  const periodLabel = settings.period === 'week' ? 'weekly' : 'monthly'

  const results = useMemo(() => {
    const { rate, hours, target, fee } = values
    const weekly = hours * rate
    const monthly = settings.period === 'week' ? weekly * 4.33 : weekly
    const annual = monthly * 12
    const feeRate = fee / 100
    const takeHomeWeekly = weekly * (1 - feeRate)
    const takeHomeMonthly = monthly * (1 - feeRate)
    const takeHomeAnnual = annual * (1 - feeRate)
    let targetRate: number | null = null
    if (target > 0 && hours > 0) {
      const targetMonthly = settings.period === 'week' ? target : target
      const targetWeekly = settings.period === 'week' ? targetMonthly : target / 4.33
      targetRate = targetWeekly / hours
    }
    return { weekly, monthly, annual, takeHomeWeekly, takeHomeMonthly, takeHomeAnnual, targetRate }
  }, [values, settings.period])

  const buildSummary = useCallback(() => {
    const { rate, hours, target, fee } = values
    if (rate === 0 || hours === 0) {
      toast.error('Enter a rate and hours greater than zero.')
      return ''
    }
    const lines = [
      'Contract Rate Scaler',
      '---',
      `Hourly rate: $${rate.toFixed(2)}`,
      `Billable hours per ${settings.period}: ${hours}`,
      `Agency fee: ${fee}%`,
      '---',
      `Weekly: $${results.weekly.toFixed(2)}`,
      `Monthly: $${results.monthly.toFixed(2)}`,
      `Annual: $${results.annual.toFixed(2)}`,
      '---',
      `Take-home weekly: $${results.takeHomeWeekly.toFixed(2)}`,
      `Take-home monthly: $${results.takeHomeMonthly.toFixed(2)}`,
      `Take-home annual: $${results.takeHomeAnnual.toFixed(2)}`,
    ]
    if (results.targetRate !== null) {
      lines.push('---', `To earn $${target.toFixed(2)}/month, charge $${results.targetRate.toFixed(2)}/hr`)
    }
    return lines.join('\n')
  }, [values, settings.period, results])

  const run = useCallback(() => {
    const text = buildSummary()
    if (text) {
      setSummary(text)
      toast.success('Summary ready.')
    }
  }, [buildSummary])

  const copy = useCallback(() => {
    if (!summary) return
    copyWithFeedback(summary)
  }, [summary])

  const download = useCallback(() => {
    if (!summary) return
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('contract-rate-scaler.txt', 'contract-rate-scaler.txt'))
  }, [summary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All math happens in this tab. No numbers are sent anywhere." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="rate">Hourly rate ($)</Label>
          <Input id="rate" type="number" min="0" step="0.01" value={settings.rate} onChange={(e) => set({ rate: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hours">Billable hours per {periodLabel}</Label>
          <Input id="hours" type="number" min="0" step="1" value={settings.hours} onChange={(e) => set({ hours: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="period">Hours period</Label>
          <Select value={settings.period} onValueChange={(v) => set({ period: v })}>
            <SelectTrigger id="period" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Per week</SelectItem>
              <SelectItem value="month">Per month</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fee">Agency fee (%)</Label>
          <Select value={settings.fee} onValueChange={(v) => set({ fee: v })}>
            <SelectTrigger id="fee" className="min-h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="0">None</SelectItem>
              <SelectItem value="10">10%</SelectItem>
              <SelectItem value="15">15%</SelectItem>
              <SelectItem value="20">20%</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="target">Target monthly income ($, optional)</Label>
          <Input id="target" type="number" min="0" step="0.01" value={settings.target} onChange={(e) => set({ target: e.target.value })} placeholder="e.g. 8000" className="min-h-11" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <TwoStepClear
          question="Clear all inputs and summary?"
          onErase={() => { set(DEFAULTS); setSummary('') }}
        />
      </div>
      {values.rate > 0 && values.hours > 0 && (
        <div className="rounded-lg border bg-background p-4 text-sm space-y-1">
          <p className="font-medium">Equivalent rates</p>
          <p>Weekly: <span className="font-mono">${results.weekly.toFixed(2)}</span></p>
          <p>Monthly: <span className="font-mono">${results.monthly.toFixed(2)}</span></p>
          <p>Annual: <span className="font-mono">${results.annual.toFixed(2)}</span></p>
          <p className="pt-1 font-medium">After {settings.fee}% fee</p>
          <p>Take-home weekly: <span className="font-mono">${results.takeHomeWeekly.toFixed(2)}</span></p>
          <p>Take-home monthly: <span className="font-mono">${results.takeHomeMonthly.toFixed(2)}</span></p>
          <p>Take-home annual: <span className="font-mono">${results.takeHomeAnnual.toFixed(2)}</span></p>
          {results.targetRate !== null && (
            <p className="pt-1">To earn ${values.target.toFixed(2)}/month, charge <span className="font-mono">${results.targetRate.toFixed(2)}</span>/hr</p>
          )}
        </div>
      )}
      {summary && (
        <div className="space-y-2">
          <Label>Summary</Label>
          <pre className="rounded-md border bg-background p-3 text-xs whitespace-pre-wrap break-words">{summary}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copy}>Copy</Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download</Button>
          </div>
        </div>
      )}
    </div>
  )
}