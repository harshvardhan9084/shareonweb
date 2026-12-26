'use client'

// Homework Planner — organize assignments with due dates, mark them done,
// and keep everything private on this device using localStorage.

import { useCallback, useMemo, useState } from 'react'
import { CalendarCheck, Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip, todayYMD, localYMD } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

interface Assignment {
  id: string
  title: string
  due: string
  done: boolean
}

export function HomeworkTrackerTool() {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all')
  const settings = useToolSettings('homework-tracker-settings-v1', {
    assignments: [] as Assignment[],
  })

  const assignments = settings.assignments
  const today = todayYMD()

  const addAssignment = useCallback(() => {
    const trimmed = title.trim()
    if (!trimmed) {
      toast.error('Enter a title for the assignment.')
      return
    }
    if (!due) {
      toast.error('Pick a due date.')
      return
    }
    const next: Assignment = {
      id: crypto.randomUUID(),
      title: trimmed,
      due,
      done: false,
    }
    settings.set({ assignments: [...assignments, next] })
    setTitle('')
    setDue('')
    toast.success('Assignment added.')
  }, [title, due, assignments, settings])

  const toggleDone = useCallback(
    (id: string) => {
      settings.set({
        assignments: assignments.map((a) =>
          a.id === id ? { ...a, done: !a.done } : a,
        ),
      })
    },
    [assignments, settings],
  )

  const removeAssignment = useCallback(
    (id: string) => {
      settings.set({
        assignments: assignments.filter((a) => a.id !== id),
      })
    },
    [assignments, settings],
  )

  const clearDone = useCallback(() => {
    settings.set({
      assignments: assignments.filter((a) => !a.done),
    })
    toast.success('Completed assignments cleared.')
  }, [assignments, settings])

  const visible = useMemo(() => {
    if (filter === 'active') return assignments.filter((a) => !a.done)
    if (filter === 'done') return assignments.filter((a) => a.done)
    return assignments
  }, [assignments, filter])

  const dueCount = useMemo(
    () => assignments.filter((a) => !a.done && a.due <= today).length,
    [assignments, today],
  )

  const exportText = useCallback(() => {
    if (assignments.length === 0) {
      toast.error('No assignments to export yet.')
      return ''
    }
    const lines = assignments.map((a) =>
      `${a.done ? '[x]' : '[ ]'} ${a.title} — due ${localYMD(a.due)}`,
    )
    return lines.join('\n')
  }, [assignments])

  const handleCopy = useCallback(() => {
    const text = exportText()
    if (text) copyWithFeedback(text)
  }, [exportText])

  const handleDownload = useCallback(() => {
    const text = exportText()
    if (!text) return
    const blob = new Blob([text], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('homework-planner.txt'))
  }, [exportText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your assignments never leave this device." />

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="space-y-2">
          <Label htmlFor="hw-title">Assignment</Label>
          <Input
            id="hw-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addAssignment()
            }}
            placeholder="e.g. Math worksheet"
            className="min-h-11"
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
        <div className="flex items-end">
          <Button onClick={addAssignment} className="min-h-11 w-full sm:w-auto">
            <CalendarCheck className="mr-2 h-4 w-4" />
            Add
          </Button>
        </div>
      </div>

      {dueCount > 0 && (
        <Badge variant="destructive" className="w-fit">
          {dueCount} {dueCount === 1 ? 'assignment' : 'assignments'} due today or overdue
        </Badge>
      )}

      <Separator />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border">
          {(['all', 'active', 'done'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                'min-h-11 px-4 text-sm capitalize transition-colors',
                filter === f
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted',
              )}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
          <Button variant="outline" size="sm" className="min-h-11" onClick={clearDone}>
            <Trash2 className="mr-2 h-4 w-4" />
            Clear done
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
          No {filter === 'all' ? '' : filter} assignments yet. Add one above.
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((a) => {
            const overdue = !a.done && a.due < today
            const dueToday = !a.done && a.due === today
            return (
              <li
                key={a.id}
                className="flex items-center gap-3 rounded-md border p-3"
              >
                <button
                  type="button"
                  onClick={() => toggleDone(a.id)}
                  aria-label={a.done ? 'Mark as not done' : 'Mark as done'}
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-md border transition-colors',
                    a.done
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'hover:bg-muted',
                  )}
                >
                  <Check className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-sm font-medium',
                      a.done && 'line-through text-muted-foreground',
                    )}
                  >
                    {a.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Due {localYMD(a.due)}
                    {overdue && ' — overdue'}
                    {dueToday && ' — today'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeAssignment(a.id)}
                  aria-label="Remove assignment"
                  className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
