'use client'

// Home Maintenance Schedule — track seasonal home tasks with last-done dates.
// Everything stays in this browser via localStorage; no data is sent anywhere.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Check, Plus, Trash2 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { safeFilename, downloadBlob } from '@/lib/download'

interface Task {
  id: string
  name: string
  intervalDays: number
  lastDone: string // ISO date
}

const DEFAULT_TASKS: Task[] = [
  { id: 'gutter', name: 'Clean gutters', intervalDays: 180, lastDone: '' },
  { id: 'filter', name: 'Replace furnace filter', intervalDays: 90, lastDone: '' },
  { id: 'smoke', name: 'Test smoke detectors', intervalDays: 30, lastDone: '' },
  { id: 'hvac', name: 'Service HVAC', intervalDays: 365, lastDone: '' },
  { id: 'dryer', name: 'Clean dryer vent', intervalDays: 365, lastDone: '' },
  { id: 'sump', name: 'Test sump pump', intervalDays: 90, lastDone: '' },
]

const STORAGE_KEY = 'kontivo-home-maintenance-v1'
// Older builds kept the task list inside the settings draft; read it once as
// a fallback so nobody's schedule is lost in the move to the versioned key.
const LEGACY_KEY = 'sow-home-maintenance-settings-v1'
const MAX_TASKS = 100

function parseTask(value: unknown): Task | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const t = value as Record<string, unknown>
  if (typeof t.id !== 'string' || !/^[\w-]+$/.test(t.id) || t.id.length > 64) return null
  if (typeof t.name !== 'string' || t.name.length === 0) return null
  if (typeof t.intervalDays !== 'number' || !Number.isInteger(t.intervalDays) || t.intervalDays < 1 || t.intervalDays > 3650) return null
  let lastDone = ''
  if (typeof t.lastDone === 'string' && t.lastDone !== '') {
    if (t.lastDone.length > 40 || Number.isNaN(new Date(t.lastDone).getTime())) return null
    lastDone = t.lastDone
  }
  return { id: t.id, name: t.name.slice(0, 120), intervalDays: t.intervalDays, lastDone }
}

function taskListFrom(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) return parsed
  if (typeof parsed === 'object' && parsed !== null) {
    const tasks = (parsed as Record<string, unknown>).tasks
    if (Array.isArray(tasks)) return tasks
  }
  return null
}

/** Read the schedule back, the house way: validate every field, clamp the
 *  names, drop tasks whose id, interval or date is not real. The seed list
 *  only fills in when storage holds nothing valid. */
function loadStored(): Task[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    let list = raw ? taskListFrom(JSON.parse(raw) as unknown) : null
    if (list === null) {
      const legacy = window.localStorage.getItem(LEGACY_KEY)
      if (legacy) list = taskListFrom(JSON.parse(legacy) as unknown)
    }
    if (!Array.isArray(list)) return null
    const seen = new Set<string>()
    const tasks: Task[] = []
    for (const item of list.slice(0, MAX_TASKS)) {
      const task = parseTask(item)
      if (!task || seen.has(task.id)) continue
      seen.add(task.id)
      tasks.push(task)
    }
    return tasks
  } catch {
    return null
  }
}

export function HomeMaintenanceTool() {
  const [tasks, setTasks] = useState<Task[]>(DEFAULT_TASKS)
  const [newName, setNewName] = useState('')
  const [newInterval, setNewInterval] = useState('180')
  const [loaded, setLoaded] = useState(false)

  // Load once after mount, via the house deferred probe: the first render
  // shows the seed list on both server and client, and the stored schedule
  // replaces it a tick later, so hydration matches exactly.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setTasks(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Persist the whole schedule once the deferred load has landed; before
  // that, a save would echo the seed list back down into storage.
  useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks }))
    } catch {
      /* storage full or blocked; the tab still works, it just won't persist */
    }
  }, [tasks, loaded])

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
    setTasks(prev => prev.map(t => t.id === id ? { ...t, lastDone: new Date().toISOString() } : t))
    toast.success('Task marked as done today.')
  }, [])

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
    setTasks(prev => [...prev, task])
    setNewName('')
    toast.success('Task added.')
  }, [newName, newInterval])

  const removeTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id))
    toast.success('Task removed.')
  }, [])

  const exportCSV = useCallback(() => {
    const rows = [
      ['Task', 'Interval (days)', 'Last Done', 'Status'],
      ...tasks.map(t => {
        const status = isOverdue(t) ? 'Overdue' : (isDueToday(t) ? 'Due today' : (doneToday(t) ? 'Done today' : 'Up to date'))
        return [t.name, String(t.intervalDays), t.lastDone ? new Date(t.lastDone).toLocaleDateString() : 'Never', status]
      })
    ]
    const csv = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    downloadBlob(blob, safeFilename('home-maintenance-schedule.csv'))
  }, [tasks, isOverdue, isDueToday, doneToday])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your task list stays in this browser. Nothing is uploaded or synced." />

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Task list</h2>
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tasks yet. Add one below.</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map(task => {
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
