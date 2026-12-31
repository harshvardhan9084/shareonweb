'use client'

// Timesheet Calculator — weekly hours from clock in/out with breaks and overtime.
// Everything is parsed and computed locally with browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { standardHours: 40 }

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function parseTime(value: string): number | null {
  const m = value.match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60)
  const m = Math.round(totalMinutes % 60)
  return `${h}h ${m}m`
}

export function TimesheetCalcTool() {
  const [settings, set] = useToolSettings('timesheet-calc', DEFAULTS)
  const [clockIn, setClockIn] = useState<string[]>(Array(7).fill(''))
  const [clockOut, setClockOut] = useState<string[]>(Array(7).fill(''))
  const [breaks, setBreaks] = useState<string[]>(Array(7).fill('0'))

  const update = useCallback((index: number, field: 'in' | 'out' | 'break', value: string) => {
    if (field === 'in') setClockIn(prev => prev.map((v, i) => i === index ? value : v))
    else if (field === 'out') setClockOut(prev => prev.map((v, i) => i === index ? value : v))
    else setBreaks(prev => prev.map((v, i) => i === index ? value : v))
  }, [])

  const dailyMinutes = useMemo(() => {
    return DAYS.map((_, i) => {
      const inMin = parseTime(clockIn[i])
      const outMin = parseTime(clockOut[i])
      if (inMin === null || outMin === null) return 0
      let diff = outMin - inMin
      if (diff < 0) diff += 24 * 60
      const breakMin = Math.max(0, Number(breaks[i]) || 0)
      return Math.max(0, diff - breakMin)
    })
  }, [clockIn, clockOut, breaks])

  const totalMinutes = useMemo(() => dailyMinutes.reduce((a, b) => a + b, 0), [dailyMinutes])
  const standardMinutes = settings.standardHours * 60
  const overtimeMinutes = Math.max(0, totalMinutes - standardMinutes)

  const hasAnyInput = clockIn.some(v => v) || clockOut.some(v => v)

  const run = useCallback(() => {
    if (!hasAnyInput) {
      toast.error('Enter at least one clock-in and clock-out time.')
      return
    }
    let invalid = false
    clockIn.forEach((v, i) => {
      if ((v && !parseTime(v)) || (clockOut[i] && !parseTime(clockOut[i]))) {
        invalid = true
      }
    })
    if (invalid) {
      toast.error('Times must be in HH:MM format (e.g. 09:00).')
      return
    }
    toast.success(`Week total: ${formatDuration(totalMinutes)}`)
  }, [clockIn, clockOut, hasAnyInput, totalMinutes])

  const downloadCsv = useCallback(() => {
    if (!hasAnyInput) {
      toast.error('Add times before downloading.')
      return
    }
    const lines = ['Day,Clock In,Clock Out,Break Minutes,Hours']
    DAYS.forEach((day, i) => {
      lines.push(`${day},${clockIn[i] || '-'},${clockOut[i] || '-'},${breaks[i] || '0'},${(dailyMinutes[i] / 60).toFixed(2)}`)
    })
    lines.push(`Total,,,${formatDuration(totalMinutes)}`)
    lines.push(`Overtime,,,${formatDuration(overtimeMinutes)}`)
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' })
    downloadBlob(blob, 'timesheet-week.csv')
  }, [clockIn, clockOut, breaks, dailyMinutes, totalMinutes, overtimeMinutes, hasAnyInput])

  const copySummary = useCallback(() => {
    if (!hasAnyInput) {
      toast.error('Add times before copying.')
      return
    }
    const summary = `Weekly total: ${formatDuration(totalMinutes)}\nOvertime: ${formatDuration(overtimeMinutes)}`
    void copyWithFeedback(summary)
  }, [hasAnyInput, totalMinutes, overtimeMinutes])

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All times are calculated in this tab — nothing leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="standard-hours">Standard weekly hours</Label>
        <Select value={String(settings.standardHours)} onValueChange={(v) => set({ standardHours: Number(v) })}>
          <SelectTrigger id="standard-hours" className="min-h-11 w-40">
            <span>{settings.standardHours} hours</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="35">35 hours</SelectItem>
            <SelectItem value="37.5">37.5 hours</SelectItem>
            <SelectItem value="40">40 hours</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {DAYS.map((day, i) => (
          <div key={day} className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:items-end">
            <div className="col-span-2 sm:col-span-1">
              <Label htmlFor={`in-${i}`} className="text-sm">{day}</Label>
            </div>
            <div className="space-y-1">
              <Label htmlFor={`in-${i}`} className="sr-only">Clock in for {day}</Label>
              <Input id={`in-${i}`} placeholder="09:00" value={clockIn[i]} onChange={(e) => update(i, 'in', e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`out-${i}`} className="sr-only">Clock out for {day}</Label>
              <Input id={`out-${i}`} placeholder="17:00" value={clockOut[i]} onChange={(e) => update(i, 'out', e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`break-${i}`} className="sr-only">Break minutes for {day}</Label>
              <Input id={`break-${i}`} type="number" min="0" placeholder="0" value={breaks[i]} onChange={(e) => update(i, 'break', e.target.value)} className="min-h-11" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Calculate</Button>
        <Button variant="outline" onClick={downloadCsv} className="min-h-11">Download CSV</Button>
        <Button variant="outline" onClick={copySummary} className="min-h-11">Copy Summary</Button>
        <TwoStepClear
          question="Clear all times?"
          onErase={() => { setClockIn(Array(7).fill('')); setClockOut(Array(7).fill('')); setBreaks(Array(7).fill('0')) }}
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">Total</p>
          <p className="text-lg font-medium">{formatDuration(totalMinutes)}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">Standard</p>
          <p className="text-lg font-medium">{formatDuration(standardMinutes)}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-sm text-muted-foreground">Overtime</p>
          <p className="text-lg font-medium">{formatDuration(overtimeMinutes)}</p>
        </div>
      </div>
    </div>
  )
}