'use client'
// Priority Task Triager — sorts nursing shift tasks by urgency and patient acuity
// into a four-quadrant matrix. All logic runs in this tab; no data ever leaves.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger } from '@/components/ui/select'
import { Check, Download, Trash2 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = { showCompleted: false }

interface Task {
  id: string
  text: string
  urgent: boolean
  important: boolean
  done: boolean
}

function quadrantLabel(urgent: boolean, important: boolean) {
  if (urgent && important) return 'Urgent / Important'
  if (urgent) return 'Urgent / Optional'
  if (important) return 'Non-urgent / Important'
  return 'Non-urgent / Optional'
}

export function NursePriorityTaskTriagerTool() {
  const [settings, set] = useToolSettings('nurse-priority-task-triager', DEFAULTS)
  const [tasks, setTasks] = useState<Task[]>([])
  const [text, setText] = useState('')
  const [urgent, setUrgent] = useState(true)
  const [important, setImportant] = useState(true)

  const addTask = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) {
      toast.error('Enter a task description first.')
      return
    }
    if (trimmed.length > 500) {
      toast.error('Keep task descriptions under 500 characters.')
      return
    }
    setTasks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: trimmed, urgent, important, done: false },
    ])
    setText('')
  }, [text, urgent, important])

  const toggleDone = useCallback((id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  }, [])

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const visibleTasks = useMemo(() => {
    const base = settings.showCompleted ? tasks : tasks.filter((t) => !t.done)
    return [...base].sort((a, b) => {
      const score = (t: Task) => (t.urgent ? 2 : 0) + (t.important ? 1 : 0)
      return score(b) - score(a)
    })
  }, [tasks, settings.showCompleted])

  const quadrants = useMemo(() => {
    const list = [
      { urgent: true, important: true },
      { urgent: true, important: false },
      { urgent: false, important: true },
      { urgent: false, important: false },
    ]
    return list.map((q) => ({
      ...q,
      label: quadrantLabel(q.urgent, q.important),
      items: visibleTasks.filter((t) => t.urgent === q.urgent && t.important === q.important),
    }))
  }, [visibleTasks])

  const exportList = useCallback(() => {
    const remaining = tasks.filter((t) => !t.done)
    if (remaining.length === 0) {
      toast.error('Nothing left to export — add tasks or uncheck completed ones.')
      return
    }
    const lines = [
      'Priority Task Triager — Shift To-Do List',
      `Generated: ${new Date().toLocaleString()}`,
      '',
    ]
    remaining.forEach((t, i) => {
      lines.push(`${i + 1}. [${quadrantLabel(t.urgent, t.important)}] ${t.text}`)
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const filename = safeFilename('shift-todo-list', 'shift-todo-list.txt')
    downloadBlob(blob, filename)
  }, [tasks])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All tasks and settings stay in this tab on your device — nothing is sent anywhere." />

      <div className="space-y-3 rounded-lg border border-border p-4">
        <div className="space-y-2">
          <Label htmlFor="task-text">Task description</Label>
          <Input
            id="task-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addTask()
            }}
            placeholder="e.g. Check vitals on Room 4"
            className="min-h-11"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="urgency-select">Urgency</Label>
            <Select value={urgent ? 'urgent' : 'not-urgent'} onValueChange={(v) => setUrgent(v === 'urgent')}>
              <SelectTrigger id="urgency-select" className="min-h-11 w-full">
                <span>{urgent ? 'Urgent' : 'Not urgent'}</span>
              </SelectTrigger>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="acuity-select">Patient acuity</Label>
            <Select value={important ? 'important' : 'optional'} onValueChange={(v) => setImportant(v === 'important')}>
              <SelectTrigger id="acuity-select" className="min-h-11 w-full">
                <span>{important ? 'Important' : 'Optional'}</span>
              </SelectTrigger>
            </Select>
          </div>
        </div>
        <Button onClick={addTask} className="min-h-11 w-full sm:w-auto">
          Add task
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" className="min-h-11" onClick={exportList}>
          <Download className="mr-2 h-4 w-4" />
          Export shift list
        </Button>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => set({ showCompleted: !settings.showCompleted })}>
          {settings.showCompleted ? 'Hide completed' : 'Show completed'}
        </Button>
        {tasks.length > 0 && (
          <Button variant="ghost" size="sm" className="min-h-11 text-muted-foreground" onClick={() => setTasks([])}>
            <Trash2 className="mr-2 h-4 w-4" />
            Clear all
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {quadrants.map((q) => (
          <div key={q.label} className="rounded-lg border border-border p-4">
            <h3 className="text-sm font-semibold text-foreground">{q.label}</h3>
            <p className="text-xs text-muted-foreground">{q.items.length} task{q.items.length === 1 ? '' : 's'}</p>
            <ul className="mt-3 space-y-2">
              {q.items.map((t) => (
                <li key={t.id} className="flex items-start gap-2">
                  <button
                    onClick={() => toggleDone(t.id)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      t.done ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-primary'
                    }`}
                    aria-label={t.done ? 'Mark as not done' : 'Mark as done'}
                  >
                    {t.done && <Check className="h-3 w-3" />}
                  </button>
                  <span className={`flex-1 text-sm ${t.done ? 'text-muted-foreground line-through' : ''}`}>{t.text}</span>
                  <button
                    onClick={() => removeTask(t.id)}
                    className="min-h-11 min-w-11 rounded p-2 text-muted-foreground hover:text-foreground"
                    aria-label="Remove task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
              {q.items.length === 0 && (
                <li className="text-sm text-muted-foreground">No tasks here yet.</li>
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
