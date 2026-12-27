'use client'

// Freelance Timesheet — builds a weekly timesheet for up to 7 days with
// per-day client, task, billable hours, and rate. Computes totals live,
// flags over-8-hour days, and exports CSV or copies a plain-text summary.
// All processing happens in this tab via plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const DEFAULTS = {}

type DayRow = {
  client: string
  task: string
  hours: string
  rate: string
}

const emptyRow = (): DayRow => ({ client: '', task: '', hours: '', rate: '' })

const toNumber = (s: string): number => {
  const n = parseFloat(s)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

const formatMoney = (n: number): string =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

export function FreelanceWeeklyTimesheetBuilderTool() {
  const [rows, setRows] = useState<DayRow[]>(() => DAYS.map(() => emptyRow()))
  const [settings] = useToolSettings('freelance-weekly-timesheet-builder', DEFAULTS)

  const setRow = useCallback((i: number, patch: Partial<DayRow>) => {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  }, [])

  const totals = rows.map((r) => ({
    hours: toNumber(r.hours),
    amount: toNumber(r.hours) * toNumber(r.rate),
  }))
  const weeklyHours = totals.reduce((sum, t) => sum + t.hours, 0)
  const weeklyAmount = totals.reduce((sum, t) => sum + t.amount, 0)

  const hasAnyData = rows.some((r) => r.client.trim() || r.task.trim() || r.hours.trim() || r.rate.trim())

  const buildCsv = useCallback(() => {
    const header = ['Day', 'Client', 'Task', 'Hours', 'Rate', 'Amount']
    const lines = rows.map((r, i) => {
      const t = totals[i]
      return [DAYS[i], r.client, r.task, r.hours || '0', r.rate || '0', t.amount.toFixed(2)]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(',')
    })
    return [header.join(','), ...lines, `,,,${weeklyHours.toFixed(2)},,${weeklyAmount.toFixed(2)}`].join('\n')
  }, [rows, totals, weeklyHours, weeklyAmount])

  const buildSummary = useCallback(() => {
    const lines = ['Weekly Timesheet', '']
    rows.forEach((r, i) => {
      if (!r.client && !r.task && !r.hours && !r.rate) return
      const t = totals[i]
      lines.push(
        `${DAYS[i]}: ${r.client || 'Client'} — ${r.task || 'Task'} (${t.hours.toFixed(2)} h @ ${formatMoney(toNumber(r.rate))}) = ${formatMoney(t.amount)}`
      )
    })
    lines.push('', `Total: ${weeklyHours.toFixed(2)} h — ${formatMoney(weeklyAmount)}`)
    return lines.join('\n')
  }, [rows, totals, weeklyHours, weeklyAmount])

  const handleExportCsv = useCallback(() => {
    if (!hasAnyData) {
      toast.error('Add at least one day before exporting.')
      return
    }
    const csv = buildCsv()
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, 'timesheet.csv')
  }, [buildCsv, hasAnyData])

  const handleCopySummary = useCallback(async () => {
    if (!hasAnyData) {
      toast.error('Add at least one day before copying.')
      return
    }
    const ok = await copyWithFeedback(buildSummary())
    if (!ok) toast.error('Could not copy summary.')
  }, [buildSummary, hasAnyData])

  const handleClear = useCallback(() => {
    setRows(DAYS.map(() => emptyRow()))
    toast.success('Timesheet cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No timesheet data ever leaves your device." />
      <div className="space-y-3">
        {rows.map((row, i) => {
          const over = totals[i].hours > 8
          return (
            <div key={DAYS[i]} className={`rounded-lg border p-3 ${over ? 'border-destructive' : 'border-border'}`}>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium">{DAYS[i]}</span>
                {over && <span className="text-xs font-medium text-destructive">Over 8h</span>}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1">
                  <Label htmlFor={`client-${i}`} className="text-xs">Client</Label>
                  <Input id={`client-${i}`} value={row.client} onChange={(e) => setRow(i, { client: e.target.value })} placeholder="Acme Inc" className="min-h-11" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`task-${i}`} className="text-xs">Task</Label>
                  <Input id={`task-${i}`} value={row.task} onChange={(e) => setRow(i, { task: e.target.value })} placeholder="Design review" className="min-h-11" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`hours-${i}`} className="text-xs">Hours</Label>
                  <Input id={`hours-${i}`} type="number" min="0" step="0.25" value={row.hours} onChange={(e) => setRow(i, { hours: e.target.value })} placeholder="0" className="min-h-11" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`rate-${i}`} className="text-xs">Rate ($/h)</Label>
                  <Input id={`rate-${i}`} type="number" min="0" step="1" value={row.rate} onChange={(e) => setRow(i, { rate: e.target.value })} placeholder="0" className="min-h-11" />
                </div>
                <div className="flex items-end justify-end pb-1 sm:col-span-2 lg:col-span-1">
                  <span className="text-sm font-medium tabular-nums">{formatMoney(totals[i].amount)}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex flex-col gap-3 rounded-lg border bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium">Weekly Total</p>
          <p className="text-lg font-semibold tabular-nums">
            {weeklyHours.toFixed(2)} h — {formatMoney(weeklyAmount)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportCsv} className="min-h-11">Export CSV</Button>
          <Button onClick={handleCopySummary} variant="outline" className="min-h-11">Copy Summary</Button>
          <Button onClick={handleClear} variant="ghost" className="min-h-11">Clear</Button>
        </div>
      </div>
    </div>
  )
}
