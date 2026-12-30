'use client'

// Home Maintenance Schedule — track seasonal home tasks with last-done dates.
// Everything stays in this browser via localStorage; no data is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Check, Plus, Trash2 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename, downloadBlob } from '@/lib/download'

interface Task {
  id: string
  name: string
  intervalDays: number
  lastDone: string // ISO date
}

const DEFAULTS = {
  tasks: [
    { id: 'gutter', name: 'Clean gutters', intervalDays: 180, lastDone: '' },
    { id: 'filter', name: 'Replace furnace filter', intervalDays: 90, lastDone: '' },
    { id: 'smoke', name: 'Test smoke detectors', intervalDays: 30, lastDone: '' },
    { id: 'hvac', name: 'Service HVAC', intervalDays: 365, lastDone: '' },
    { id: 'dryer', name: 'Clean dryer vent', intervalDays: 365, lastDone: '' },
    { id: 'sump', name: 'Test sump pump', intervalDays: 90, lastDone: '' },
  ] as Task[],
}

export function HomeMaintenanceTool() {
  const [settings, set] = useToolSettings('home-maintenance', DEFAULTS)
  const [newName, setNewName] = useState('')
  const [newInterval, setNewInterval] = useState('180')

  const today = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  const doneToday = useCallback((task: Task) => {
    const last = new Date(task.lastDone)
    last.setHours(0, 0, 0, 0)
    return last.getTime() === today.getTime()
  }, [today])

  const isOverdue = useCallback((task: Task) => {
    if (!task.lastDone) return true
    const last = new Date(task.lastDone)
    const due = new Date(last)
    due.setDate(due.getDate() + task.intervalDays)
    due.setHours(0, 0, 0, 0)
    return due.getTime() < today.getTime()
  }, [today])

  const isDueToday = useCallback((task: Task) => {
    if (!task.lastDone) return false
    const last = new Date(task.lastDone)
    const due = new Date(last)
    due.setDate(due.getDate() + task.intervalDays)
    due.setHours(0, 0, 0, 0)
    return due.getTime() === today.getTime()
  }, [today])

  const markDone = useCallback((id: string) => {
    set({ tasks: settings.tasks.map(t => t.id === id ? { ...t, lastDone: new Date().toISOString() } : t) })
    toast.success('Task marked as done today.')
  }, [settings.tasks, set])

  const addTask = useCallback(() => {
    const name = newName.trim()
    const interval = parseInt(newInterval, 10)
    if (!name) {
      toast.error('Enter a task name.')
      return
    }
    if (!interval || interval <= 0) {
      toast.error('Interval must be a positive number of days.')
      return
    }
    const task: Task = { id: crypto.randomUUID(), name, intervalDays: interval, lastDone: '' }
    set({ tasks: [...settings.tasks, task] })
    setNewName('')
    toast.success('Task added.')
  }, [newName, newInterval, settings.tasks, set])

  const removeTask = useCallback((id: string) => {
    set({ tasks: settings.tasks.filter(t => t.id !== id) })
    toast.success('Task removed.')
  }, [settings.tasks, set])

  const exportCSV = useCallback(() => {
    const rows = [
      ['Task', 'Interval (days)', 'Last Done', 'Status'],
      ...settings.tasks.map(t => {
        const status = isOverdue(t) ? 'Overdue' : (isDueToday(t) ? 'Due today' : (doneToday(t) ? 'Done today' : 'Up to date'))
        return [t.name, String(t.intervalDays), t.lastDone ? new Date(t.lastDone).toLocaleDateString() : 'Never', status]
      })
    ]
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('home-maintenance-schedule.csv'))
  }, [settings.tasks, isOverdue, isDueToday, doneToday])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your task list stays in this browser. Nothing is uploaded or synced." />

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Task list</h2>
        {settings.tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tasks yet. Add one below.</p>
        ) : (
          <ul className="space-y-2">
            {settings.tasks.map(task => {
              const overdue = isOverdue(task)
              const dueToday = isDueToday(task)
              const done = doneToday(task)
              return (
                <li key={task.id} className="flex items-center gap-3 rounded-md border p-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{task.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Every {task.intervalDays} days · Last: {task.lastDone ? new Date(task.lastDone).toLocaleDateString() : 'Never'}
                    </p>
                    {overdue && <p className="text-xs text-destructive font-medium">Overdue</p>}
                    {!overdue && dueToday && <p className="text-xs text-amber-600 font-medium">Due today</p>}
                    {!overdue && !dueToday && done && <p className="text-xs text-green-600 font-medium">Done today</p>}
                  </div>
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => markDone(task.id)} disabled={done}>
                    <Check className="h-4 w-4" /> Done
                  </Button>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeTask(task.id)} aria-label={`Remove ${task.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="space-y-4 rounded-md border p-4">
        <h3 className="font-semibold">Add a task</h3>
        <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto]">
          <div className="space-y-2">
            <Label htmlFor="task-name">Task name</Label>
            <Input id="task-name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Clean refrigerator coils" className="min-h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-interval">Interval (days)</Label>
            <Input id="task-interval" type="number" min="1" value={newInterval} onChange={e => setNewInterval(e.target.value)} className="min-h-11" />
          </div>
          <div className="flex items-end">
            <Button onClick={addTask} className="min-h-11 w-full sm:w-auto">
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11" onClick={exportCSV}>Download CSV</Button>
      </div>
    </div>
  )
}
