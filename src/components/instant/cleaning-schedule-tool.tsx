'use client'

// Cleaning Schedule — rotates daily cleaning tasks across rooms and days.
// Everything runs in this tab; no data leaves your device.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const TASKS = ['Vacuum', 'Dust', 'Mop', 'Wipe surfaces', 'Take out trash', 'Organize', 'Clean windows', 'Tidy up']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const DEFAULT_ROOMS = ['Living room', 'Kitchen', 'Bathroom', 'Bedroom']

export function CleaningScheduleTool() {
  const settings = useToolSettings('sow-cleaning-schedule-settings-v1', {
    rooms: DEFAULT_ROOMS,
    days: [0, 1, 2, 3, 4],
  })

  const [rooms, setRooms] = useState<string[]>(settings.rooms)
  const [days, setDays] = useState<number[]>(settings.days)
  const [newRoom, setNewRoom] = useState('')

  const toggleDay = useCallback((i: number) => {
    setDays(prev => prev.includes(i) ? prev.filter(d => d !== i) : [...prev, i].sort())
  }, [])

  const addRoom = useCallback(() => {
    const trimmed = newRoom.trim()
    if (!trimmed) return toast.error('Type a room name first.')
    if (trimmed.length > 40) return toast.error('Keep the room name under 40 characters.')
    if (rooms.includes(trimmed)) return toast.error('That room is already on the list.')
    setRooms(prev => [...prev, trimmed])
    setNewRoom('')
  }, [newRoom, rooms])

  const removeRoom = useCallback((i: number) => {
    setRooms(prev => prev.filter((_, idx) => idx !== i))
  }, [])

  const schedule = useCallback(() => {
    if (rooms.length === 0) return []
    const activeDays = days.length > 0 ? days : [0, 1, 2, 3, 4]
    const out: { day: string; room: string; task: string }[] = []
    let taskIdx = 0
    for (let di = 0; di < activeDays.length; di++) {
      const room = rooms[di % rooms.length]
      const task = TASKS[taskIdx % TASKS.length]
      taskIdx++
      out.push({ day: DAYS[activeDays[di]], room, task })
    }
    return out
  }, [rooms, days])

  const result = schedule()
  const resultText = result.map(r => `${r.day}: ${r.room} — ${r.task}`).join('\n')

  const copyAll = useCallback(() => {
    if (!resultText) return toast.error('Add a room to build a schedule.')
    copyWithFeedback(resultText)
  }, [resultText])

  const download = useCallback(() => {
    if (!resultText) return toast.error('Add a room to build a schedule.')
    downloadBlob(new Blob([resultText], { type: 'text/plain' }), safeFilename('cleaning-schedule.txt'))
  }, [resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="space-y-2">
        <Label>Rooms</Label>
        <div className="flex gap-2">
          <Input
            value={newRoom}
            onChange={e => setNewRoom(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addRoom() }}
            placeholder="Add a room"
            className="min-h-11 flex-1"
            aria-label="New room name"
          />
          <Button onClick={addRoom} className="min-h-11" size="icon" aria-label="Add room">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {rooms.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {rooms.map((room, i) => (
              <div key={room} className="flex items-center gap-1 rounded-full border bg-background px-3 py-1 text-sm">
                {room}
                <button
                  className="ml-1 text-muted-foreground hover:text-foreground"
                  onClick={() => removeRoom(i)}
                  aria-label={`Remove ${room}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label>Cleaning days</Label>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((day, i) => (
            <label key={day} className="flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm">
              <Checkbox
                checked={days.includes(i)}
                onCheckedChange={() => toggleDay(i)}
                className="h-4 w-4"
              />
              {day}
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Your schedule</Label>
        {result.length > 0 ? (
          <div className="space-y-1 rounded-md border bg-background p-3 text-sm">
            {result.map((row, i) => (
              <div key={i} className="flex justify-between gap-2">
                <span className="font-medium">{row.day}</span>
                <span className="text-muted-foreground">{row.room} — {row.task}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Add a room to see your rotation.</p>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={copyAll} variant="outline" className="min-h-11 flex-1">
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button onClick={download} variant="outline" className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}
