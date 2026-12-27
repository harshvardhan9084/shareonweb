'use client'

// Homework Planner — plan assignments with due dates and done marks.
// Stores everything in local storage; no data leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { assignments: [] as { id: string; title: string; due: string; done: boolean }[] }

interface Assignment {
  id: string
  title: string
  due: string
  done: boolean
}

export function HomeworkTrackerTool() {
  const [settings, set] = useToolSettings('homework-tracker', DEFAULTS)
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')

  const addAssignment = useCallback(() => {
    const trimmed = title.trim()
    if (!trimmed) {
      toast.error('Enter an assignment title first.')
      return
    }
    if (!due) {
      toast.error('Pick a due date.')
      return
    }
    const next: Assignment = { id: crypto.randomUUID(), title: trimmed, due, done: false }
    set({ assignments: [...settings.assignments, next] })
    setTitle('')
    setDue('')
    toast.success('Assignment added.')
  }, [title, due, settings.assignments, set])

  const toggleDone = useCallback((id: string) => {
    set({ assignments: settings.assignments.map(a => a.id === id ? { ...a, done: !a.done } : a) })
  }, [settings.assignments, set])

  const clearDone = useCallback(() => {
    const remaining = settings.assignments.filter(a => !a.done)
    set({ assignments: remaining })
    toast.success('Completed assignments cleared.')
  }, [settings.assignments, set])

  const upcoming = settings.assignments.filter(a => !a.done).sort((a, b) => a.due.localeCompare(b.due))
  const doneCount = settings.assignments.filter(a => a.done).length

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your assignments are saved only in this browser's local storage." />
      <div className="space-y-2">
        <Label htmlFor="hw-title">Assignment</Label>
        <Input
          id="hw-title"
          placeholder="e.g. Math worksheet"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="min-h-11"
          onKeyDown={(e) => { if (e.key === 'Enter') addAssignment() }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="hw-due">Due date</Label>
        <Input
          id="hw-due"
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
          className="min-h-11"
        />
      </div>
      <Button onClick={addAssignment} className="min-h-11 w-full sm:w-auto">Add assignment</Button>
      {settings.assignments.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{upcoming.length} upcoming</Badge>
            <Badge variant="outline">{doneCount} done</Badge>
          </div>
          {upcoming.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Upcoming</p>
              {upcoming.map(a => (
                <div key={a.id} className="flex items-center gap-3 rounded-md border bg-background p-3">
                  <Checkbox
                    checked={a.done}
                    onCheckedChange={() => toggleDone(a.id)}
                    aria-label={`Mark ${a.title} as done`}
                    className="h-5 w-5"
                  />
                  <span className="flex-1 text-sm">{a.title}</span>
                  <span className="text-sm text-muted-foreground">{a.due}</span>
                </div>
              ))}
            </div>
          )}
          {settings.assignments.some(a => a.done) && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Completed</p>
              {settings.assignments.filter(a => a.done).map(a => (
                <div key={a.id} className="flex items-center gap-3 rounded-md border bg-background p-3 opacity-60">
                  <Checkbox
                    checked={a.done}
                    onCheckedChange={() => toggleDone(a.id)}
                    aria-label={`Mark ${a.title} as not done`}
                    className="h-5 w-5"
                  />
                  <span className="flex-1 text-sm line-through">{a.title}</span>
                  <span className="text-sm text-muted-foreground">{a.due}</span>
                </div>
              ))}
              <TwoStepClear
                question="Clear completed assignments?"
                onErase={clearDone}
                confirmLabel="Clear"
                keepLabel="Cancel"
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
