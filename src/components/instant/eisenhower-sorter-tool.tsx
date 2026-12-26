'use client'

// Eisenhower Sorter — organizes tasks into urgent/important quadrants and
// exports a plain-text plan. All logic stays on this device.

import { useCallback, useState } from 'react'
import { Copy, Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Task {
  id: number
  text: string
  urgent: boolean
  important: boolean
}

type Quadrant = 'do' | 'schedule' | 'delegate' | 'eliminate'

export function EisenhowerSorterTool() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTask, setNewTask] = useState('')
  const [newUrgent, setNewUrgent] = useState(false)
  const [newImportant, setNewImportant] = useState(false)
  const [settings, setSettings] = useToolSettings('eisenhower-sorter', { lastExport: '' })
  const [idCounter, setIdCounter] = useState(1)

  const quadrantOf = useCallback((t: Task): Quadrant => {
    if (t.urgent && t.important) return 'do'
    if (!t.urgent && t.important) return 'schedule'
    if (t.urgent && !t.important) return 'delegate'
    return 'eliminate'
  }, [])

  const addTask = useCallback(() => {
    const text = newTask.trim()
    if (!text) {
      toast.error('Enter a task description first.')
      return
    }
    if (text.length > 500) {
      toast.error('Task description is too long (max 500 characters).')
      return
    }
    setTasks((prev) => [...prev, { id: idCounter, text, urgent: newUrgent, important: newImportant }])
    setIdCounter((c) => c + 1)
    setNewTask('')
    setNewUrgent(false)
    setNewImportant(false)
  }, [newTask, newUrgent, newImportant, idCounter])

  const toggleUrgent = useCallback((id: number) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, urgent: !t.urgent } : t)))
  }, [])

  const toggleImportant = useCallback((id: number) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, important: !t.important } : t)))
  }, [])

  const removeTask = useCallback((id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const buildPlan = useCallback((): string => {
    if (tasks.length === 0) return ''
    const groups: Record<Quadrant, Task[]> = { do: [], schedule: [], delegate: [], eliminate: [] }
    for (const t of tasks) groups[quadrantOf(t)].push(t)
    const lines: string[] = ['Eisenhower Matrix Plan', '=====================', '']
    const section = (title: string, items: Task[]) => {
      lines.push(title)
      lines.push('-'.repeat(title.length))
      if (items.length === 0) {
        lines.push('(none)')
      } else {
        items.forEach((t, i) => lines.push(`${i + 1}. ${t.text}`))
      }
      lines.push('')
    }
    section('Do First (urgent + important)', groups.do)
    section('Schedule (important, not urgent)', groups.schedule)
    section('Delegate (urgent, not important)', groups.delegate)
    section('Eliminate (neither)', groups.eliminate)
    return lines.join('\n')
  }, [tasks, quadrantOf])

  const plan = buildPlan()

  const handleCopy = useCallback(() => {
    if (!plan) {
      toast.error('Add at least one task to create a plan.')
      return
    }
    copyWithFeedback(plan)
    settings.lastExport = 'copy'
  }, [plan, settings])

  const handleDownload = useCallback(() => {
    if (!plan) {
      toast.error('Add at least one task to create a plan.')
      return
    }
    downloadBlob(plan, safeFilename('eisenhower-plan') + '.txt', 'text/plain')
    settings.lastExport = 'download'
  }, [plan, settings])

  const quadrantMeta: Record<Quadrant, { title: string; desc: string; badge: string; color: string }> = {
    do: { title: 'Do First', desc: 'urgent + important', badge: 'bg-red-100 text-red-800', color: 'border-red-300' },
    schedule: { title: 'Schedule', desc: 'important, not urgent', badge: 'bg-blue-100 text-blue-800', color: 'border-blue-300' },
    delegate: { title: 'Delegate', desc: 'urgent, not important', badge: 'bg-amber-100 text-amber-800', color: 'border-amber-300' },
    eliminate: { title: 'Eliminate', desc: 'neither', badge: 'bg-gray-100 text-gray-700', color: 'border-gray-300' },
  }

  const renderQuadrant = (q: Quadrant) => {
    const meta = quadrantMeta[q]
    const items = tasks.filter((t) => quadrantOf(t) === q)
    return (
      <Card key={q} className={`border-2 ${meta.color}`}>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            {meta.title}
            <Badge className={meta.badge}>{meta.desc}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks yet.</p>
          ) : (
            items.map((t) => (
              <div key={t.id} className="flex items-center gap-2 rounded-md border bg-background p-2">
                <span className="flex-1 text-sm break-words">{t.text}</span>
                <div className="flex items-center gap-1">
                  <Switch checked={t.urgent} onCheckedChange={() => toggleUrgent(t.id)} aria-label={`Toggle urgent for ${t.text}`} />
                  <Switch checked={t.important} onCheckedChange={() => toggleImportant(t.id)} aria-label={`Toggle important for ${t.text}`} />
                </div>
                <Button variant="ghost" size="sm" className="min-h-11 min-w-11" onClick={() => removeTask(t.id)} aria-label={`Remove ${t.text}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Add a task</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="task-input">Task description</Label>
            <Input
              id="task-input"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addTask() }}
              placeholder="e.g. Prepare quarterly report"
              className="min-h-11"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-2">
              <Switch id="urgent-switch" checked={newUrgent} onCheckedChange={setNewUrgent} />
              <Label htmlFor="urgent-switch">Urgent</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="important-switch" checked={newImportant} onCheckedChange={setNewImportant} />
              <Label htmlFor="important-switch">Important</Label>
            </div>
            <Button onClick={addTask} className="min-h-11 w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add task
            </Button>
          </div>
        </CardContent>
      </Card>

      {tasks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {renderQuadrant('do')}
          {renderQuadrant('schedule')}
          {renderQuadrant('delegate')}
          {renderQuadrant('eliminate')}
        </div>
      )}

      {plan && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Your plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs whitespace-pre-wrap">{plan}</pre>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={handleCopy} className="min-h-11 flex-1">
                <Copy className="h-4 w-4 mr-2" />
                Copy plan
              </Button>
              <Button onClick={handleDownload} variant="outline" className="min-h-11 flex-1">
                <Download className="h-4 w-4 mr-2" />
                Download .txt
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
