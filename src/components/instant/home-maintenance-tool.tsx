'use client'

// Home Maintenance Schedule — track seasonal home chores with last-done dates.
// All data stays in local storage on this device; no server involved.

import { useCallback, useMemo, useState } from 'react'
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Task {
  id: string
  name: string
  intervalDays: number
  lastDone: string | null
}

const PRESETS: Array<Omit<Task, 'id' | 'lastDone'>> = [
  { name: 'Clean gutters', intervalDays: 90 },
  { name: 'Flush water heater', intervalDays: 365 },
  { name: 'Replace HVAC filter', intervalDays: 90 },
  { name: 'Rotate mattress', intervalDays: 180 },
  { name: 'Test smoke alarms', intervalDays: 30 },
  { name: 'Clean dryer vent', intervalDays: 365 },
  { name: 'Check fire extinguisher', intervalDays: 365 },
  { name: 'Drain water heater', intervalDays: 365 },
  { name: 'Clean fridge coils', intervalDays: 180 },
  { name: 'Inspect roof shingles', intervalDays: 365 },
]

function daysUntilDue(task: Task): number | null {
  if (!task.lastDone) return null
  const due = new Date(task.lastDone)
  due.setDate(due.getDate() + task.intervalDays)
  return Math.ceil((due.getTime() - Date.now()) / 86400000)
}

function statusBadge(days: number | null): { label: string; variant: 'default' | 'secondary' | 'destructive' } {
  if (days === null) return { label: 'Never done', variant: 'secondary' }
  if (days <= 0) return { label: 'Due now', variant: 'destructive' }
  if (days <= 30) return { label: 'Due soon', variant: 'secondary' }
  return { label: 'On track', variant: 'default' }
}

export function HomeMaintenanceTool() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem('sow-home-maintenance-tasks-v1')
      if (saved) {
        const parsed = JSON.parse(saved) as Task[]
        if (Array.isArray(parsed) && parsed.every(t => t && typeof t.id === 'string' && typeof t.name === 'string' && typeof t.intervalDays === 'number' && (t.lastDone === null || typeof t.lastDone === 'string'))) {
          return parsed
        }
      }
    } catch {
      // ignore corrupt storage
    }
    return PRESETS.map((p, i) => ({ ...p, id: `preset-${i}`, lastDone: null }))
  })
  const [newName, setNewName] = useState('')
  const [newInterval, setNewInterval] = useState('90')
  const [showCustom, setShowCustom] = useState(false)
  const settings = useToolSettings('sow-home-maintenance-settings-v1', { sortByDue: true })

  const persist = useCallback((next: Task[]) => {
    setTasks(next)
    try {
      localStorage.setItem('sow-home-maintenance-tasks-v1', JSON.stringify(next))
    } catch {
      toast.error('Could not save to local storage.')
    }
  }, [])

  const markDone = useCallback((id: string) => {
    const today = new Date().toISOString().slice(0, 10)
    persist(tasks.map(t => t.id === id ? { ...t, lastDone: today } : t))
    toast.success('Marked done for today.')
  }, [tasks, persist])

  const removeTask = useCallback((id: string) => {
    persist(tasks.filter(t => t.id !== id))
    toast.success('Task removed.')
  }, [tasks, persist])

  const addCustom = useCallback(() => {
    const name = newName.trim().slice(0, 80)
    const days = parseInt(newInterval, 10)
    if (!name) {
      toast.error('Enter a task name.')
      return
    }
    if (!Number.isFinite(days) || days < 1 || days > 3650) {
      toast.error('Interval must be between 1 and 3650 days.')
      return
    }
    const task: Task = { id: `custom-${Date.now()}`, name, intervalDays: days, lastDone: null }
    persist([...tasks, task])
    setNewName('')
    setNewInterval('90')
    setShowCustom(false)
    toast.success('Task added.')
  }, [newName, newInterval, tasks, persist])

  const sorted = useMemo(() => {
    if (!settings.sortByDue) return tasks
    return [...tasks].sort((a, b) => {
      const da = daysUntilDue(a)
      const db = daysUntilDue(b)
      if (da === null && db === null) return 0
      if (da === null) return 1
      if (db === null) return -1
      return da - db
    })
  }, [tasks, settings.sortByDue])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All tasks and dates stay in this browser's local storage. Nothing leaves your device." />
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">My maintenance tasks</h2>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => setShowCustom(v => !v)}>
          {showCustom ? <ChevronDown className="h-4 w-4 rotate-180" /> : <Plus className="h-4 w-4" />}
          <span className="ml-1">Add task</span>
        </Button>
      </div>
      {showCustom && (
        <Card className="space-y-3 p-4">
          <div className="space-y-2">
            <Label htmlFor="task-name">Task name</Label>
            <Input id="task-name" value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Clean garage" className="min-h-11" maxLength={80} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-interval">Repeat every (days)</Label>
            <Input id="task-interval" type="number" min={1} max={3650} value={newInterval} onChange={e => setNewInterval(e.target.value)} className="min-h-11" />
          </div>
          <Button onClick={addCustom} className="min-h-11 w-full sm:w-auto">Add task</Button>
        </Card>
      )}
      <div className="space-y-2">
        {sorted.map(task => {
          const days = daysUntilDue(task)
          const badge = statusBadge(days)
          const lastLabel = task.lastDone ? `Last done ${task.lastDone}` : 'Never recorded'
          return (
            <Card key={task.id} className="p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{task.name}</span>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{lastLabel} · every {task.intervalDays} days</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button size="sm" className="min-h-11" onClick={() => markDone(task.id)}>
                    <Check className="h-4 w-4" />
                    <span className="ml-1">Mark done</span>
                  </Button>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeTask(task.id)} aria-label={`Remove ${task.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      <Separator />
      <p className="text-sm text-muted-foreground">Overdue tasks appear first when sorting is on. Dates are stored locally in your browser.</p>
    </div>
  )
}
