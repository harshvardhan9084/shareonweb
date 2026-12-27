'use client'

// Cleaning Schedule — build a rotating weekly cleaning plan from rooms and tasks.
// Everything happens in this tab: the schedule is generated locally and you can
// copy or download it. No data leaves your device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Plus, Trash2, Copy, Download } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  room: '',
  task: '',
  frequency: 'weekly',
  rooms: [] as { name: string; task: string; frequency: string }[],
}

export function CleaningScheduleTool() {
  const [settings, set] = useToolSettings('cleaning-schedule', DEFAULTS)
  const [room, setRoom] = useState('')
  const [task, setTask] = useState('')
  const [frequency, setFrequency] = useState('weekly')

  const addRoom = useCallback(() => {
    if (!room.trim() || !task.trim()) {
      toast.error('Enter both a room and a task.')
      return
    }
    const newRooms = [...settings.rooms, { name: room.trim(), task: task.trim(), frequency }]
    set({ rooms: newRooms })
    setRoom('')
    setTask('')
    setFrequency('weekly')
    toast.success('Room added to schedule.')
  }, [room, task, frequency, settings.rooms, set])

  const removeRoom = useCallback((index: number) => {
    const newRooms = settings.rooms.filter((_, i) => i !== index)
    set({ rooms: newRooms })
  }, [settings.rooms, set])

  const schedule = useMemo(() => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    const plan: { day: string; tasks: string[] }[] = days.map((day) => ({ day, tasks: [] }))
    let dayIndex = 0
    settings.rooms.forEach((r) => {
      const interval = r.frequency === 'daily' ? 1 : r.frequency === 'biweekly' ? 14 : 7
      for (let i = 0; i < 7; i += interval) {
        const idx = (dayIndex + i) % 7
        plan[idx].tasks.push(`${r.name}: ${r.task}`)
      }
      dayIndex += interval
    })
    return plan
  }, [settings.rooms])

  const scheduleText = useMemo(() => {
    if (settings.rooms.length === 0) return ''
    return schedule.map((d) => `${d.day}: ${d.tasks.join('; ') || 'Free day'}`).join('\n')
  }, [schedule, settings.rooms.length])

  const copySchedule = useCallback(() => {
    if (!scheduleText) {
      toast.error('Add at least one room first.')
      return
    }
    copyWithFeedback(scheduleText)
  }, [scheduleText])

  const downloadSchedule = useCallback(() => {
    if (!scheduleText) {
      toast.error('Add at least one room first.')
      return
    }
    const blob = new Blob([scheduleText], { type: 'text/plain' })
    downloadBlob(blob, 'cleaning-schedule.txt')
  }, [scheduleText])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your rooms and schedule never leave your device." />

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Add a room</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="room">Room</Label>
            <Input
              id="room"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Kitchen"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task">Task</Label>
            <Input
              id="task"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="e.g. Wipe counters"
              className="min-h-11"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="frequency">Frequency</Label>
          <Select value={frequency} onValueChange={setFrequency}>
            <SelectTrigger id="frequency" className="min-h-11 w-full">
              <span>{frequency === 'daily' ? 'Daily' : frequency === 'biweekly' ? 'Every 2 weeks' : 'Weekly'}</span>
            </SelectTrigger>
          </Select>
        </div>
        <Button onClick={addRoom} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add room
        </Button>
      </div>

      {settings.rooms.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Your rooms</h2>
          <ul className="space-y-2">
            {settings.rooms.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-md border border-border bg-background p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{r.task} · {r.frequency === 'daily' ? 'Daily' : r.frequency === 'biweekly' ? 'Every 2 weeks' : 'Weekly'}</p>
                </div>
                <Button variant="ghost" size="sm" className="min-h-11 shrink-0" onClick={() => removeRoom(i)}>
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove {r.name}</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {scheduleText && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Weekly schedule</h2>
          <pre className="max-h-80 overflow-auto rounded-md border border-border bg-background p-4 text-sm whitespace-pre-wrap">
            {scheduleText}
          </pre>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="min-h-11" onClick={copySchedule}>
              <Copy className="mr-2 h-4 w-4" /> Copy
            </Button>
            <Button variant="outline" className="min-h-11" onClick={downloadSchedule}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
