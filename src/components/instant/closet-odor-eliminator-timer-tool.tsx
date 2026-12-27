'use client'

// Closet Odor Timer — builds a weekly schedule for odor-eliminating tasks,
// times each task with countdown timers, and offers a printable label.
// All logic runs in this tab using plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  closetSize: 'medium',
  odorSource: 'musty',
}

const TASKS = {
  small: {
    musty: [
      { name: 'Air out closet', minutes: 10 },
      { name: 'Baking soda refresh', minutes: 5 },
      { name: 'Wipe shelves with vinegar', minutes: 8 },
    ],
    smoke: [
      { name: 'Air out closet', minutes: 15 },
      { name: 'Vinegar wipe walls', minutes: 10 },
      { name: 'Activated charcoal bag check', minutes: 3 },
    ],
    pet: [
      { name: 'Air out closet', minutes: 12 },
      { name: 'Baking soda sprinkle & vacuum', minutes: 8 },
      { name: 'Wipe baseboards', minutes: 6 },
    ],
  },
  medium: {
    musty: [
      { name: 'Air out closet', minutes: 15 },
      { name: 'Baking soda refresh', minutes: 8 },
      { name: 'Wipe shelves with vinegar', minutes: 12 },
      { name: 'Check for damp spots', minutes: 4 },
    ],
    smoke: [
      { name: 'Air out closet', minutes: 20 },
      { name: 'Vinegar wipe walls', minutes: 15 },
      { name: 'Activated charcoal bag check', minutes: 5 },
      { name: 'Wipe door seals', minutes: 6 },
    ],
    pet: [
      { name: 'Air out closet', minutes: 15 },
      { name: 'Baking soda sprinkle & vacuum', minutes: 10 },
      { name: 'Wipe baseboards', minutes: 8 },
      { name: 'Vacuum floor corners', minutes: 6 },
    ],
  },
  large: {
    musty: [
      { name: 'Air out closet', minutes: 20 },
      { name: 'Baking soda refresh', minutes: 10 },
      { name: 'Wipe shelves with vinegar', minutes: 15 },
      { name: 'Check for damp spots', minutes: 5 },
      { name: 'Dehumidifier bag check', minutes: 3 },
    ],
    smoke: [
      { name: 'Air out closet', minutes: 25 },
      { name: 'Vinegar wipe walls', minutes: 20 },
      { name: 'Activated charcoal bag check', minutes: 5 },
      { name: 'Wipe door seals', minutes: 8 },
      { name: 'Wash closet floor', minutes: 12 },
    ],
    pet: [
      { name: 'Air out closet', minutes: 20 },
      { name: 'Baking soda sprinkle & vacuum', minutes: 12 },
      { name: 'Wipe baseboards', minutes: 10 },
      { name: 'Vacuum floor corners', minutes: 8 },
      { name: 'Wash pet bedding area', minutes: 10 },
    ],
  },
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function ClosetOdorEliminatorTimerTool() {
  const [settings, set] = useToolSettings('closet-odor-eliminator-timer', DEFAULTS)
  const [activeTask, setActiveTask] = useState<number | null>(null)
  const [remaining, setRemaining] = useState(0)
  const [logEntry, setLogEntry] = useState('')
  const [log, setLog] = useState<string[]>([])

  const tasks = TASKS[settings.closetSize as keyof typeof TASKS][settings.odorSource as keyof typeof TASKS['small']]

  const schedule = useMemo(() => {
    return tasks.map((task, i) => ({
      ...task,
      day: WEEKDAYS[i % 7],
      week: Math.floor(i / 7) + 1,
    }))
  }, [tasks])

  const startTimer = useCallback((index: number) => {
    const task = tasks[index]
    setActiveTask(index)
    setRemaining(task.minutes * 60)

    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          setActiveTask(null)
          toast.success(`${task.name} complete!`)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }, [tasks])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const printLabel = useCallback(() => {
    const labelHTML = `
      <html>
        <head><title>Closet Odor Schedule</title></head>
        <body style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Closet Odor Treatment Schedule</h2>
          <p><strong>Size:</strong> ${settings.closetSize} &nbsp; <strong>Odor:</strong> ${settings.odorSource}</p>
          <ul>
            ${schedule.map(t => `<li>${t.day} (Week ${t.week}): ${t.name} — ${t.minutes} min</li>`).join('')}
          </ul>
          <p style="margin-top: 20px; font-size: 12px; color: #666;">Made with Closet Odor Timer — runs entirely in your browser.</p>
        </body>
      </html>
    `
    const win = window.open('', '_blank')
    if (win) {
      win.document.write(labelHTML)
      win.document.close()
      win.print()
    }
  }, [settings, schedule])

  const addLog = useCallback(() => {
    if (!logEntry.trim()) {
      toast.error('Write a short note first.')
      return
    }
    setLog(prev => [logEntry.trim(), ...prev])
    setLogEntry('')
    toast.success('Log entry saved.')
  }, [logEntry])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your schedule, timer, and log all live in this tab. Nothing is stored on a server." />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="closet-size">Closet size</Label>
          <Select value={settings.closetSize} onValueChange={(v) => set({ closetSize: v })}>
            <SelectTrigger id="closet-size" className="min-h-11 w-full">
              <SelectValue placeholder="Select size" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="small">Small</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="large">Large</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="odor-source">Odor source</Label>
          <Select value={settings.odorSource} onValueChange={(v) => set({ odorSource: v })}>
            <SelectTrigger id="odor-source" className="min-h-11 w-full">
              <SelectValue placeholder="Select source" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="musty">Musty</SelectItem>
              <SelectItem value="smoke">Smoke</SelectItem>
              <SelectItem value="pet">Pet</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-3 pt-6">
          <h3 className="text-sm font-semibold">Weekly schedule</h3>
          {schedule.map((task, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{task.day}</Badge>
                  <span className="text-sm font-medium">{task.name}</span>
                </div>
                <p className="text-xs text-muted-foreground">Week {task.week} · {task.minutes} min</p>
              </div>
              {activeTask === i ? (
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold tabular-nums">{formatTime(remaining)}</span>
                  <Button variant="outline" className="min-h-11" onClick={() => { setActiveTask(null); setRemaining(0) }}>Stop</Button>
                </div>
              ) : (
                <Button variant="outline" className="min-h-11" onClick={() => startTimer(i)}>Start timer</Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Separator />

      <div className="space-y-4">
        <Button className="min-h-11 w-full sm:w-auto" onClick={printLabel}>Print closet label</Button>
      </div>

      <Separator />

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Effectiveness log</h3>
        <div className="space-y-2">
          <Label htmlFor="log-note">What did you notice?</Label>
          <Textarea
            id="log-note"
            value={logEntry}
            onChange={(e) => setLogEntry(e.target.value)}
            placeholder="e.g., Musty smell noticeably reduced after vinegar wipe."
            className="min-h-11"
          />
        </div>
        <Button className="min-h-11 w-full sm:w-auto" onClick={addLog}>Add log entry</Button>
        {log.length > 0 && (
          <ul className="space-y-2">
            {log.map((entry, i) => (
              <li key={i} className="rounded-md border p-3 text-sm">{entry}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
