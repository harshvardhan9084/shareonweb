'use client'

// Sinking Fund Scheduler — plan savings toward a future expense with a
// running schedule. Everything stays in this tab; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { downloadBlob, safeFilename } from '@/lib/download'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  targetAmount: '5000',
  targetDate: '2026-12-31',
  currentBalance: '0',
  startDate: '2025-06-01',
  frequency: 'monthly',
}

const FREQ_DAYS = { weekly: 7, biweekly: 14, monthly: 30 }
const FREQ_LABEL = { weekly: 'Weekly', biweekly: 'Biweekly', monthly: 'Monthly' }

interface ScheduleRow {
  date: string
  contribution: number
  balance: number
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(dateStr)
  const day = d.getDate()
  d.setMonth(d.getMonth() + months)
  if (d.getDate() < day) d.setDate(0)
  return d.toISOString().slice(0, 10)
}

function nextDate(dateStr: string, freq: string): string {
  return freq === 'monthly' ? addMonths(dateStr, 1) : addDays(dateStr, FREQ_DAYS[freq as keyof typeof FREQ_DAYS])
}

export function SinkingFundSchedulerTool() {
  const [settings, set] = useToolSettings('sinking-fund-scheduler', DEFAULTS)
  const [rows, setRows] = useState<ScheduleRow[]>([])
  const [generated, setGenerated] = useState(false)

  const targetAmount = parseFloat(settings.targetAmount) || 0
  const currentBalance = parseFloat(settings.currentBalance) || 0
  const remaining = Math.max(0, targetAmount - currentBalance)

  const isPastDate = useCallback((dateStr: string) => {
    return new Date(dateStr + 'T00:00:00') < new Date()
  }, [])

  const suggestedDate = useMemo(() => {
    const today = new Date()
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
    return d.toISOString().slice(0, 10)
  }, [])

  const requiredPerPeriod = useMemo(() => {
    if (remaining <= 0) return 0
    if (isPastDate(settings.targetDate)) return 0
    let cursor = settings.startDate
    const target = new Date(settings.targetDate + 'T00:00:00')
    if (new Date(cursor + 'T00:00:00') >= target) return 0
    let periods = 0
    let current = cursor
    while (new Date(current + 'T00:00:00') < target) {
      periods++
      current = nextDate(current, settings.frequency)
    }
    return periods > 0 ? remaining / periods : 0
  }, [remaining, settings.startDate, settings.targetDate, settings.frequency, isPastDate])

  const generateSchedule = useCallback(() => {
    if (!settings.targetAmount || parseFloat(settings.targetAmount) <= 0) {
      toast.error('Enter a target amount greater than zero.')
      return
    }
    if (!settings.targetDate) {
      toast.error('Pick a target date.')
      return
    }
    if (isPastDate(settings.targetDate)) {
      toast.error(`Target date is in the past — try ${suggestedDate}.`)
      return
    }
    if (new Date(settings.startDate + 'T00:00:00') >= new Date(settings.targetDate + 'T00:00:00')) {
      toast.error('Start date must be before the target date.')
      return
    }

    const schedule: ScheduleRow[] = []
    let balance = currentBalance
    let cursor = settings.startDate
    const target = new Date(settings.targetDate + 'T00:00:00')
    const daysBetween = Math.max(1, Math.ceil((target.getTime() - new Date(cursor + 'T00:00:00').getTime()) / 86400000))
    const periodsApprox = Math.ceil(daysBetween / (FREQ_DAYS[settings.frequency as keyof typeof FREQ_DAYS]))
    const perPeriod = remaining / Math.max(1, periodsApprox)
    let guard = 0
    while (new Date(cursor + 'T00:00:00') < target && guard < 2000) {
      balance = Math.min(balance + perPeriod, targetAmount)
      schedule.push({ date: cursor, contribution: perPeriod, balance })
      cursor = nextDate(cursor, settings.frequency)
      guard++
    }
    setRows(schedule)
    setGenerated(true)
  }, [settings, currentBalance, remaining, targetAmount, isPastDate, suggestedDate])

  const totalContributions = rows.reduce((sum, r) => sum + r.contribution, 0)

  const handleDownload = useCallback(() => {
    if (rows.length === 0) return
    const header = 'Date,Contribution,Running Balance\n'
    const csv = header + rows.map(r => `${r.date},${r.contribution.toFixed(2)},${r.balance.toFixed(2)}`).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const filename = safeFilename(`sinking-fund-schedule-${settings.targetDate}.csv`, 'sinking-fund-schedule.csv')
    downloadBlob(blob, filename)
    toast.success('Schedule downloaded as CSV.')
  }, [rows, settings.targetDate])

  const handleCopy = useCallback(async () => {
    if (rows.length === 0) return
    const text = 'Date,Contribution,Running Balance\n' + rows.map(r => `${r.date},${r.contribution.toFixed(2)},${r.balance.toFixed(2)}`).join('\n')
    const ok = await copyWithFeedback(text)
    if (ok) toast.success('Schedule copied.')
  }, [rows])

  const handleClear = useCallback(() => {
    setRows([])
    setGenerated(false)
    set({ targetAmount: '5000', targetDate: '2026-12-31', currentBalance: '0', startDate: '2025-06-01', frequency: 'monthly' })
  }, [set])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your numbers never leave your device." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="target-amount">Target amount</Label>
          <Input
            id="target-amount"
            type="number"
            min="0"
            step="0.01"
            value={settings.targetAmount}
            onChange={(e) => set({ targetAmount: e.target.value })}
            className="min-h-11"
            placeholder="0.00"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="current-balance">Current balance</Label>
          <Input
            id="current-balance"
            type="number"
            min="0"
            step="0.01"
            value={settings.currentBalance}
            onChange={(e) => set({ currentBalance: e.target.value })}
            className="min-h-11"
            placeholder="0.00"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-date">Target date</Label>
          <Input
            id="target-date"
            type="date"
            value={settings.targetDate}
            onChange={(e) => set({ targetDate: e.target.value })}
            className="min-h-11"
          />
          {isPastDate(settings.targetDate) && (
            <p className="text-xs text-muted-foreground">
              Past date — try{' '}
              <button
                type="button"
                className="text-primary underline underline-offset-2"
                onClick={() => set({ targetDate: suggestedDate })}
              >
                {suggestedDate}
              </button>
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="start-date">Start date</Label>
          <Input
            id="start-date"
            type="date"
            value={settings.startDate}
            onChange={(e) => set({ startDate: e.target.value })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="frequency">Contribution frequency</Label>
          <Select value={settings.frequency} onValueChange={(v) => set({ frequency: v })}>
            <SelectTrigger id="frequency" className="min-h-11 w-full">
              <SelectValue placeholder="Select frequency" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="biweekly">Biweekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={generateSchedule} className="min-h-11 flex-1 sm:flex-none">
          Generate schedule
        </Button>
        <TwoStepClear
          question="Clear this schedule?"
          onErase={handleClear}
          confirmLabel="Clear"
          keepLabel="Keep"
        />
      </div>

      {remaining > 0 && !isPastDate(settings.targetDate) && (
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">
            Remaining to save: <span className="font-medium text-foreground">${remaining.toFixed(2)}</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Required {FREQ_LABEL[settings.frequency as keyof typeof FREQ_LABEL]?.toLowerCase()} contribution:{' '}
            <span className="font-semibold text-foreground">${requiredPerPeriod.toFixed(2)}</span>
          </p>
        </div>
      )}

      {generated && rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Badge variant="secondary" className="w-fit">
              {rows.length} payments · ${totalContributions.toFixed(2)} total
            </Badge>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                Download CSV
              </Button>
            </div>
          </div>
          <div className="max-h-80 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Contribution</TableHead>
                  <TableHead className="text-right">Running balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-xs">{row.date}</TableCell>
                    <TableCell className="text-right font-mono text-xs">${row.contribution.toFixed(2)}</TableCell>
                    <TableCell className="text-right font-mono text-xs">${row.balance.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}