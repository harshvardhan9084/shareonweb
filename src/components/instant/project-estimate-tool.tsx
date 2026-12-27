'use client'

// Project Estimator — estimate project hours from a task list with an adjustable
// buffer percentage. All math happens in this tab; nothing leaves the device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, PrivacyStrip, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { buffer: 15 }

interface Task {
  id: number
  name: string
  hours: number
}

export function ProjectEstimateTool() {
  const [settings, set] = useToolSettings('project-estimate', DEFAULTS)
  const [tasks, setTasks] = useState<Task[]>([{ id: 1, name: '', hours: 4 }])
  const [name, setName] = useState('')
  const [hours, setHours] = useState('4')
  const [nextId, setNextId] = useState(2)

  const addTask = useCallback(() => {
    const h = parseFloat(hours)
    if (!name.trim() || isNaN(h) || h < 0) {
      toast.error('Enter a task name and a valid number of hours.')
      return
    }
    setTasks((prev) => [...prev, { id: nextId, name: name.trim(), hours: h }])
    setName('')
    setHours('4')
    setNextId((n) => n + 1)
  }, [name, hours, nextId])

  const removeTask = useCallback((id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const updateTaskName = useCallback((id: number, value: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, name: value } : t)))
  }, [])

  const updateTaskHours = useCallback((id: number, value: string) => {
    const h = parseFloat(value)
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, hours: isNaN(h) ? 0 : h } : t)))
  }, [])

  const subtotal = useMemo(() => tasks.reduce((sum, t) => sum + (isNaN(t.hours) ? 0 : t.hours), 0), [tasks])
  const bufferHours = useMemo(() => (subtotal * settings.buffer) / 100, [subtotal, settings.buffer])
  const total = subtotal + bufferHours

  const summary = useCallback(() => {
    const lines = tasks
      .filter((t) => t.name.trim())
      .map((t) => `${t.name}: ${t.hours.toFixed(1)} hrs`)
    return [
      'Project Estimate',
      '---',
      ...lines,
      '---',
      `Subtotal: ${subtotal.toFixed(1)} hrs`,
      `Buffer (${settings.buffer}%): ${bufferHours.toFixed(1)} hrs`,
      `Grand Total: ${total.toFixed(1)} hrs`,
    ].join('\n')
  }, [tasks, subtotal, bufferHours, total, settings.buffer])

  const copySummary = useCallback(async () => {
    if (tasks.every((t) => !t.name.trim())) {
      toast.error('Add at least one task first.')
      return
    }
    const ok = await copyWithFeedback(summary())
    if (!ok) toast.error('Could not copy to clipboard.')
  }, [summary, tasks])

  const download = useCallback(() => {
    if (tasks.every((t) => !t.name.trim())) {
      toast.error('Add at least one task first.')
      return
    }
    const blob = new Blob([summary()], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('project-estimate.txt', 'project-estimate.txt'))
  }, [summary, tasks])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Your tasks never leave your device." />

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Tasks</h2>
        <div className="space-y-3">
          {tasks.map((task) => (
            <div key={task.id} className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center">
              <div className="flex-1 space-y-1">
                <Label htmlFor={`task-name-${task.id}`} className="text-xs text-muted-foreground">Task name</Label>
                <Input
                  id={`task-name-${task.id}`}
                  value={task.name}
                  onChange={(e) => updateTaskName(task.id, e.target.value)}
                  placeholder="e.g. Design review"
                  className="min-h-11"
                />
              </div>
              <div className="w-full space-y-1 sm:w-32">
                <Label htmlFor={`task-hours-${task.id}`} className="text-xs text-muted-foreground">Hours</Label>
                <Input
                  id={`task-hours-${task.id}`}
                  type="number"
                  min="0"
                  step="0.5"
                  value={task.hours}
                  onChange={(e) => updateTaskHours(task.id, e.target.value)}
                  className="min-h-11"
                />
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11 self-end sm:self-auto"
                onClick={() => removeTask(task.id)}
                aria-label={`Remove ${task.name || 'task'}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <Label htmlFor="new-task-name" className="text-xs text-muted-foreground">New task</Label>
            <Input
              id="new-task-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Task name"
              className="min-h-11"
            />
          </div>
          <div className="w-full space-y-1 sm:w-32">
            <Label htmlFor="new-task-hours" className="text-xs text-muted-foreground">Hours</Label>
            <Input
              id="new-task-hours"
              type="number"
              min="0"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="min-h-11"
            />
          </div>
          <Button onClick={addTask} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Add Task
          </Button>
        </div>
      </div>

      <div className="space-y-4 rounded-md border border-border p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="buffer-slider" className="text-sm font-medium">Buffer</Label>
            <span className="text-sm text-muted-foreground">{settings.buffer}%</span>
          </div>
          <Slider
            id="buffer-slider"
            min={0}
            max={100}
            step={5}
            value={[settings.buffer]}
            onValueChange={(v) => set({ buffer: v[0] })}
            className="py-2"
          />
        </div>

        <div className="space-y-1 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium">{subtotal.toFixed(1)} hrs</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Buffer ({settings.buffer}%)</span>
            <span className="font-medium">{bufferHours.toFixed(1)} hrs</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base">
            <span className="font-semibold">Grand Total</span>
            <span className="font-semibold">{total.toFixed(1)} hrs</span>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" onClick={copySummary} className="min-h-11 flex-1">Copy</Button>
          <Button variant="outline" onClick={download} className="min-h-11 flex-1">Download</Button>
        </div>
      </div>
    </div>
  )
}
