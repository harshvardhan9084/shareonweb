'use client'

// Nurse Schedule Pattern Generator — builds a repeating shift calendar with
// day/night/rotating options, custom off days, fatigue flags for consecutive
// nights, a printable grid, and an ICS export. All computation happens in the
// browser via plain JS and Blob APIs.

import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  cycleLength: '4',
  shiftType: 'day',
  offPattern: '2',
  unitName: 'Unit A'
}

const SHIFT_LABELS = { day: 'D', night: 'N' }

function buildSchedule(cycleWeeks: number, shiftType: string, offEvery: number) {
  const days = cycleWeeks * 7
  const shifts: string[] = []
  for (let i = 0; i < days; i++) {
    if ((i + 1) % offEvery === 0) {
      shifts.push('OFF')
    } else if (shiftType === 'rotating') {
      const week = Math.floor(i / 7)
      shifts.push(week % 2 === 0 ? 'D' : 'N')
    } else {
      shifts.push(SHIFT_LABELS[shiftType as keyof typeof SHIFT_LABELS])
    }
  }
  return shifts
}

function fatigueFlags(shifts: string[]) {
  const flags = new Set<number>()
  let streak = 0
  for (let i = 0; i < shifts.length; i++) {
    if (shifts[i] === 'N') {
      streak++
      if (streak >= 3) flags.add(i)
    } else {
      streak = 0
    }
  }
  return flags
}

function toICS(shifts: string[], unitName: string, startDate: Date) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ShareOnWeb//NurseSchedule//EN'
  ]
  shifts.forEach((shift, i) => {
    const d = new Date(startDate)
    d.setDate(d.getDate() + i)
    const ymd = d.toISOString().slice(0, 10).replace(/-/g, '')
    if (shift !== 'OFF') {
      lines.push('BEGIN:VEVENT')
      lines.push(`SUMMARY:${unitName} ${shift} shift`)
      lines.push(`DTSTART;VALUE=DATE:${ymd}`)
      lines.push('END:VEVENT')
    }
  })
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

export function NurseSchedulePatternGeneratorTool() {
  const [settings, set] = useToolSettings('nurse-schedule-pattern-generator', DEFAULTS)

  const cycleWeeks = useMemo(() => parseInt(settings.cycleLength, 10) || 4, [settings.cycleLength])
  const offEvery = useMemo(() => parseInt(settings.offPattern, 10) || 2, [settings.offPattern])

  const shifts = useMemo(() => buildSchedule(cycleWeeks, settings.shiftType, offEvery), [cycleWeeks, settings.shiftType, offEvery])
  const flagged = useMemo(() => fatigueFlags(shifts), [shifts])
  const startDate = useMemo(() => new Date(), [])

  const handleICS = useCallback(() => {
    const ics = toICS(shifts, settings.unitName.trim() || 'Unit', startDate)
    const blob = new Blob([ics], { type: 'text/calendar' })
    downloadBlob(blob, 'nurse-schedule.ics')
    toast.success('ICS file downloaded')
  }, [shifts, settings.unitName, startDate])

  const handleCopyICS = useCallback(() => {
    const ics = toICS(shifts, settings.unitName.trim() || 'Unit', startDate)
    copyWithFeedback(ics)
  }, [shifts, settings.unitName, startDate])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cycle">Cycle length</Label>
          <Select value={settings.cycleLength} onValueChange={(v) => set({ cycleLength: v })}>
            <SelectTrigger id="cycle" className="min-h-11">
              <span>{settings.cycleLength} weeks</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="4">4 weeks</SelectItem>
              <SelectItem value="6">6 weeks</SelectItem>
              <SelectItem value="8">8 weeks</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="shift">Shift type</Label>
          <Select value={settings.shiftType} onValueChange={(v) => set({ shiftType: v })}>
            <SelectTrigger id="shift" className="min-h-11">
              <span>{settings.shiftType === 'rotating' ? 'Rotating' : settings.shiftType === 'night' ? 'Night' : 'Day'}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Day</SelectItem>
              <SelectItem value="night">Night</SelectItem>
              <SelectItem value="rotating">Rotating</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="off">Days off every</Label>
          <Select value={settings.offPattern} onValueChange={(v) => set({ offPattern: v })}>
            <SelectTrigger id="off" className="min-h-11">
              <span>{settings.offPattern} days worked</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2 days</SelectItem>
              <SelectItem value="3">3 days</SelectItem>
              <SelectItem value="4">4 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="unit">Unit / team name</Label>
          <Input id="unit" value={settings.unitName} onChange={(e) => set({ unitName: e.target.value })} className="min-h-11" placeholder="e.g., Cardiology" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={handlePrint} className="min-h-11">Print</Button>
        <Button variant="outline" onClick={handleICS} className="min-h-11">Download ICS</Button>
        <Button variant="outline" onClick={handleCopyICS} className="min-h-11">Copy ICS</Button>
      </div>

      <div className="rounded-md border border-border p-2">
        <p className="mb-2 text-sm font-medium">{settings.unitName.trim() || 'Unit'} — {cycleWeeks}-week cycle</p>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <div key={i} className="font-semibold text-muted-foreground">{d}</div>
          ))}
          {shifts.map((shift, i) => (
            <div
              key={i}
              className={`rounded p-1 ${shift === 'OFF' ? 'bg-muted text-muted-foreground' : flagged.has(i) ? 'bg-red-100 text-red-700' : shift === 'N' ? 'bg-slate-800 text-white' : 'bg-blue-100 text-blue-700'}`}
            >
              {shift}
            </div>
          ))}
        </div>
        {flagged.size > 0 && (
          <p className="mt-2 text-xs text-red-600">⚠ {flagged.size} night(s) flagged as fatigue risk (3+ consecutive nights)</p>
        )}
      </div>
    </div>
  )
}
