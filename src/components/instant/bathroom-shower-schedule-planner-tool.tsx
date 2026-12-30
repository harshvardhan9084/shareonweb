'use client'

// Shower Schedule Planner — builds a rotating weekly shower schedule that
// avoids peak bathroom hours. All scheduling math runs in this tab via plain
// browser APIs; no data is sent anywhere.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Copy, RefreshCw } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { roommates: 3, duration: 10, timeFormat: '24' }

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOTS = [
  '06:00', '06:30', '07:00', '07:30', '08:00', '08:30',
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
  '21:00', '21:30', '22:00', '22:30', '23:00', '23:30',
]

function isPeak(time: string) {
  const h = Number(time.slice(0, 2))
  return (h >= 7 && h < 9) || (h >= 18 && h < 21)
}

function to12h(time: string) {
  const [hStr, m] = time.split(':')
  let h = Number(hStr)
  const suffix = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${h}:${m} ${suffix}`
}

function formatTime(time: string, fmt: string) {
  return fmt === '12' ? to12h(time) : time
}

function buildSchedule(roommates: number, duration: number) {
  const nonPeak = SLOTS.filter((t) => !isPeak(t))
  const perDay = Math.max(1, Math.ceil(roommates * duration / 30))
  const schedule: Record<string, Record<string, string>> = {}
  let slotIdx = 0
  for (let d = 0; d < 7; d++) {
    const day = DAYS[d]
    schedule[day] = {}
    for (let s = 0; s < perDay; s++) {
      const time = nonPeak[slotIdx % nonPeak.length]
      const roommate = (slotIdx % roommates) + 1
      schedule[day][time] = `Roommate ${roommate}`
      slotIdx++
    }
  }
  return schedule
}

function findConflicts(schedule: Record<string, Record<string, string>>) {
  const conflicts: { day: string; time: string; roommates: string[] }[] = []
  for (const day of DAYS) {
    const seen: Record<string, string> = {}
    for (const [time, roommate] of Object.entries(schedule[day])) {
      if (seen[time] && seen[time] !== roommate) {
        conflicts.push({ day, time, roommates: [seen[time], roommate] })
      } else {
        seen[time] = roommate
      }
    }
  }
  return conflicts
}

function scheduleToText(schedule: Record<string, Record<string, string>>, fmt: string) {
  const lines: string[] = ['Weekly Shower Schedule']
  for (const day of DAYS) {
    lines.push(`\n${day}:`)
    for (const [time, roommate] of Object.entries(schedule[day]).sort()) {
      lines.push(`  ${formatTime(time, fmt)} — ${roommate}`)
    }
  }
  return lines.join('\n')
}

export function BathroomShowerSchedulePlannerTool() {
  const [settings, set] = useToolSettings('bathroom-shower-schedule-planner', DEFAULTS)
  const [schedule, setSchedule] = useState<Record<string, Record<string, string>>>(() =>
    buildSchedule(DEFAULTS.roommates, DEFAULTS.duration)
  )
  const [dragging, setDragging] = useState<{ day: string; time: string } | null>(null)

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSchedule(buildSchedule(settings.roommates, settings.duration))
    }, 0)
    return () => window.clearTimeout(t)
  }, [settings.roommates, settings.duration])

  const conflicts = useMemo(() => findConflicts(schedule), [schedule])

  const handleDrop = useCallback(
    (day: string, time: string) => {
      if (!dragging) return
      const next = structuredClone(schedule)
      const prevRoommate = next[dragging.day][dragging.time]
      const targetRoommate = next[day][time]
      next[dragging.day][dragging.time] = targetRoommate
      next[day][time] = prevRoommate
      setSchedule(next)
      setDragging(null)
      toast.success('Slot moved.')
    },
    [dragging, schedule]
  )

  const regenerate = useCallback(() => {
    const s = buildSchedule(settings.roommates, settings.duration)
    setSchedule(s)
    toast.success('New schedule generated.')
  }, [settings.roommates, settings.duration])

  const copySchedule = useCallback(() => {
    const text = scheduleToText(schedule, settings.timeFormat)
    copyWithFeedback(text)
  }, [schedule, settings.timeFormat])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your schedule never leaves your device." />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="roommates">Roommates</Label>
          <Input
            id="roommates"
            type="number"
            min={1}
            max={10}
            value={settings.roommates}
            onChange={(e) => set({ roommates: Math.max(1, Math.min(10, Number(e.target.value) || 1)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration">Shower duration (min)</Label>
          <Input
            id="duration"
            type="number"
            min={5}
            max={30}
            step={5}
            value={settings.duration}
            onChange={(e) => set({ duration: Math.max(5, Math.min(30, Number(e.target.value) || 10)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time-format">Time format</Label>
          <Select value={settings.timeFormat} onValueChange={(v) => set({ timeFormat: v })}>
            <SelectTrigger id="time-format" className="min-h-11">
              {settings.timeFormat === '24' ? '24-hour' : '12-hour'}
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24">24-hour</SelectItem>
              <SelectItem value="12">12-hour</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={regenerate} className="min-h-11">
          <RefreshCw className="mr-2 h-4 w-4" />
          Regenerate
        </Button>
        <Button variant="outline" onClick={copySchedule} className="min-h-11">
          <Copy className="mr-2 h-4 w-4" />
          Copy schedule
        </Button>
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
          <strong>Conflict:</strong> {conflicts[0].day} at {formatTime(conflicts[0].time, settings.timeFormat)} —{' '}
          {conflicts[0].roommates.join(' and ')} share a slot. Drag one to a free time.
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="p-2 text-left font-medium">Time</th>
              {DAYS.map((day) => (
                <th key={day} className="p-2 text-left font-medium">{day}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SLOTS.filter((t) => !isPeak(t) || Object.values(schedule).some((d) => d[t])).map((time) => (
              <tr key={time} className="border-b border-border last:border-0">
                <td className="p-2 text-muted-foreground">{formatTime(time, settings.timeFormat)}</td>
                {DAYS.map((day) => {
                  const roommate = schedule[day][time]
                  if (!roommate) return <td key={day} className="p-2" />
                  return (
                    <td key={day} className="p-2">
                      <div
                        draggable
                        onDragStart={() => setDragging({ day, time })}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDrop(day, time)}
                        className="cursor-grab select-none rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium shadow-sm hover:border-primary active:cursor-grabbing"
                      >
                        {roommate}
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
