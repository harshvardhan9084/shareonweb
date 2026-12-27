'use client'

// Nurse Overtime Hours Tracker — computes regular vs overtime hours per week,
// flags double shifts and rest-period violations, splits entries at week
// boundaries, and exports a CSV. All on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  weeklyThreshold: 40,
  restMinimum: 8,
}

type ClockEntry = { day: string; clockIn: string; clockOut: string; scheduledStart?: string; scheduledEnd?: string }

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function parseTime(day: string, time: string): number {
  const [h, m] = time.split(':').map(Number)
  return new Date(`${day}T00:00:00`).getTime() + h * 3600000 + m * 60000
}

function toTime(ms: number): string {
  const d = new Date(ms)
  return d.toTimeString().slice(0, 5)
}

function weekKey(ms: number): string {
  const d = new Date(ms)
  const start = new Date(d)
  const day = (d.getDay() + 6) % 7 // Monday start
  start.setDate(d.getDate() - day)
  start.setHours(0, 0, 0, 0)
  return start.toISOString().slice(0, 10)
}

export function NurseOvertimeHoursTrackerTool() {
  const [settings, set] = useToolSettings('nurse-overtime-hours-tracker', DEFAULTS)
  const [entries, setEntries] = useState<ClockEntry[]>([])
  const [day, setDay] = useState('')
  const [clockIn, setClockIn] = useState('')
  const [clockOut, setClockOut] = useState('')
  const [schedStart, setSchedStart] = useState('')
  const [schedEnd, setSchedEnd] = useState('')

  const addEntry = useCallback(() => {
    if (!day || !clockIn || !clockOut) {
      toast.error('Enter the date and both clock times.')
      return
    }
    if (parseTime(day, clockIn) >= parseTime(day, clockOut)) {
      toast.error('Clock-out must be after clock-in.')
      return
    }
    setEntries((prev) => [...prev, { day, clockIn, clockOut, scheduledStart: schedStart || undefined, scheduledEnd: schedEnd || undefined }])
    setClockIn(''); setClockOut(''); setSchedStart(''); setSchedEnd('')
  }, [day, clockIn, clockOut, schedStart, schedEnd])

  const splitEntries = useMemo(() => {
    const result: { wk: string; day: string; in: number; out: number; sIn?: number; sOut?: number }[] = []
    for (const e of entries) {
      const start = parseTime(e.day, e.clockIn)
      const end = parseTime(e.day, e.clockOut)
      let segStart = start
      while (segStart < end) {
        const wk = weekKey(segStart)
        const wkEnd = new Date(new Date(wk + 'T00:00:00').getTime() + WEEK_MS).getTime()
        const segEnd = Math.min(end, wkEnd)
        result.push({ wk, day: e.day, in: segStart, out: segEnd, sIn: e.scheduledStart ? parseTime(e.day, e.scheduledStart) : undefined, sOut: e.scheduledEnd ? parseTime(e.day, e.scheduledEnd) : undefined })
        segStart = segEnd
      }
    }
    return result.sort((a, b) => a.in - b.in)
  }, [entries])

  const weekly = useMemo(() => {
    const map = new Map<string, { total: number; regular: number; overtime: number; double: number; rest: number }>()
    for (const s of splitEntries) {
      const hours = (s.out - s.in) / 3600000
      const cur = map.get(s.wk) || { total: 0, regular: 0, overtime: 0, double: 0, rest: 0 }
      cur.total += hours
      // double shift: scheduled shift >= 12 hours
      if (s.sIn && s.sOut) {
        const schedH = (s.sOut - s.sIn) / 3600000
        if (schedH >= 12) cur.double += 1
      }
      map.set(s.wk, cur)
    }
    for (const [wk, cur] of map) {
      const days = splitEntries.filter((s) => s.wk === wk)
      const sorted = days.sort((a, b) => a.in - b.in)
      for (let i = 1; i < sorted.length; i++) {
        const gap = (sorted[i].in - sorted[i - 1].out) / 3600000
        if (gap < settings.restMinimum) cur.rest += 1
      }
      cur.regular = Math.min(cur.total, settings.weeklyThreshold)
      cur.overtime = Math.max(0, cur.total - settings.weeklyThreshold)
    }
    return map
  }, [splitEntries, settings])

  const exportCsv = useCallback(() => {
    if (!entries.length) { toast.error('Add at least one clock entry first.'); return }
    const header = 'Day,Clock In,Clock Out,Scheduled Start,Scheduled End,Week\n'
    const rows = splitEntries.map((s) => `${s.day},${toTime(s.in)},${toTime(s.out)},${s.sIn ? toTime(s.sIn) : ''},${s.sOut ? toTime(s.sOut) : ''},${s.wk}`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('nurse-overtime-log.csv'))
  }, [entries, splitEntries])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All calculations and exports happen in this tab — nothing leaves your device." />
      <Card>
        <CardHeader><CardTitle>Add clock entry</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="clock-day">Date</Label>
              <Input id="clock-day" type="date" value={day} onChange={(e) => setDay(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clock-in">Clock in</Label>
              <Input id="clock-in" type="time" value={clockIn} onChange={(e) => setClockIn(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clock-out">Clock out</Label>
              <Input id="clock-out" type="time" value={clockOut} onChange={(e) => setClockOut(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sched-start">Scheduled start (optional)</Label>
              <Input id="sched-start" type="time" value={schedStart} onChange={(e) => setSchedStart(e.target.value)} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sched-end">Scheduled end (optional)</Label>
              <Input id="sched-end" type="time" value={schedEnd} onChange={(e) => setSchedEnd(e.target.value)} className="min-h-11" />
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <Label htmlFor="threshold">Weekly overtime threshold (hrs)</Label>
              <Input id="threshold" type="number" min="1" max="80" value={settings.weeklyThreshold} onChange={(e) => set({ weeklyThreshold: Number(e.target.value) })} className="min-h-11 w-32" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rest">Minimum rest between shifts (hrs)</Label>
              <Input id="rest" type="number" min="0" max="24" value={settings.restMinimum} onChange={(e) => set({ restMinimum: Number(e.target.value) })} className="min-h-11 w-32" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={addEntry} className="min-h-11">Add entry</Button>
            <TwoStepClear
              question="Clear all entries?"
              onErase={() => { setEntries([]); setDay(''); setClockIn(''); setClockOut(''); setSchedStart(''); setSchedEnd('') }}
            />
          </div>
        </CardContent>
      </Card>

      {entries.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Weekly summary</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2">Week starts</th><th className="text-right py-2">Total hrs</th><th className="text-right py-2">Regular</th><th className="text-right py-2">Overtime</th><th className="text-right py-2">Flags</th></tr></thead>
                <tbody>
                  {Array.from(weekly.entries()).map(([wk, cur]) => (
                    <tr key={wk} className="border-b">
                      <td className="py-2">{wk}</td>
                      <td className="text-right py-2">{cur.total.toFixed(1)}</td>
                      <td className="text-right py-2">{cur.regular.toFixed(1)}</td>
                      <td className="text-right py-2">{cur.overtime.toFixed(1)}</td>
                      <td className="text-right py-2">
                        {cur.double > 0 && <Badge className="mr-1">Double shift</Badge>}
                        {cur.rest > 0 && <Badge variant="destructive">Rest violation</Badge>}
                        {cur.double === 0 && cur.rest === 0 && <span>—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={exportCsv} className="min-h-11">Export CSV</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}