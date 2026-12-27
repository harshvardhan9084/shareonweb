'use client'

// Churn Calculator — computes monthly churn, retention, and customer lifetime
// value from subscriber counts. All math happens in this tab; nothing leaves
// this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { period: 'monthly' }

export function ChurnCalcTool() {
  const [start, setStart] = useState('')
  const [current, setCurrent] = useState('')
  const [revenue, setRevenue] = useState('')
  const [result, setResult] = useState<{ churn: string; retention: string; ltv: string } | null>(null)
  const [settings, set] = useToolSettings('churn-calc', DEFAULTS)

  const run = useCallback(() => {
    const startNum = parseFloat(start)
    const currentNum = parseFloat(current)
    const revenueNum = parseFloat(revenue)
    if (isNaN(startNum) || startNum <= 0) {
      toast.error('Enter a valid starting subscriber count.')
      return
    }
    if (isNaN(currentNum) || currentNum < 0) {
      toast.error('Enter a valid current subscriber count.')
      return
    }
    if (isNaN(revenueNum) || revenueNum < 0) {
      toast.error('Enter a valid monthly revenue per subscriber.')
      return
    }
    const churnRate = ((startNum - currentNum) / startNum) * 100
    const retentionRate = 100 - churnRate
    const ltv = churnRate > 0 ? revenueNum / (churnRate / 100) : Infinity
    setResult({
      churn: churnRate.toFixed(2) + '%',
      retention: retentionRate.toFixed(2) + '%',
      ltv: ltv === Infinity ? '∞' : '$' + ltv.toFixed(2),
    })
  }, [start, current, revenue])

  const download = useCallback(() => {
    if (!result) return
    const lines = [
      'Churn Calculator Summary',
      '-----------------------',
      `Period: ${settings.period}`,
      `Starting subscribers: ${start}`,
      `Current subscribers: ${current}`,
      `Monthly revenue per subscriber: $${revenue}`,
      '',
      `Churn rate: ${result.churn}`,
      `Retention rate: ${result.retention}`,
      `Customer lifetime value: ${result.ltv}`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, 'churn-summary.txt')
  }, [result, start, current, revenue, settings.period])

  const clear = useCallback(() => {
    setStart('')
    setCurrent('')
    setRevenue('')
    setResult(null)
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All calculations happen in this tab. No data leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="start">Starting subscribers</Label>
        <Input
          id="start"
          type="number"
          min="0"
          placeholder="1000"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="current">Current subscribers</Label>
        <Input
          id="current"
          type="number"
          min="0"
          placeholder="920"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="revenue">Monthly revenue per subscriber ($)</Label>
        <Input
          id="revenue"
          type="number"
          min="0"
          placeholder="25"
          value={revenue}
          onChange={(e) => setRevenue(e.target.value)}
          className="min-h-11"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="period">Period</Label>
        <Select value={settings.period} onValueChange={(v) => set({ period: v })}>
          <SelectTrigger id="period" className="min-h-11 w-full">
            <span>{settings.period === 'monthly' ? 'Monthly' : 'Quarterly'}</span>
          </SelectTrigger>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Calculate
        </Button>
        <TwoStepClear question="Clear all input and results?" onErase={clear} className="min-h-11 w-full sm:w-auto" />
      </div>
      {result && (
        <div className="space-y-3">
          <div className="rounded-md border bg-background p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Churn rate</span>
              <span className="font-mono text-sm">{result.churn}</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.churn)}>
                Copy
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Retention rate</span>
              <span className="font-mono text-sm">{result.retention}</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.retention)}>
                Copy
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Customer lifetime value</span>
              <span className="font-mono text-sm">{result.ltv}</span>
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result.ltv)}>
                Copy
              </Button>
            </div>
          </div>
          <Button variant="outline" onClick={download} className="min-h-11 w-full sm:w-auto">
            Download summary
          </Button>
        </div>
      )}
    </div>
  )
}
