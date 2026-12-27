'use client'

// Eisenhower Sorter — sort tasks into urgent/important quadrants and export the plan.
// Everything runs locally in this tab; no data is ever sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { urgent: false, important: false }
const QUADRANTS = [
  { id: 'do', title: 'Do', desc: 'Urgent & Important', color: 'bg-red-100 border-red-300', badge: 'bg-red-500' },
  { id: 'schedule', title: 'Schedule', desc: 'Important, Not Urgent', color: 'bg-blue-100 border-blue-300', badge: 'bg-blue-500' },
  { id: 'delegate', title: 'Delegate', desc: 'Urgent, Not Important', color: 'bg-yellow-100 border-yellow-300', badge: 'bg-yellow-500' },
  { id: 'eliminate', title: 'Eliminate', desc: 'Not Urgent, Not Important', color: 'bg-gray-100 border-gray-300', badge: 'bg-gray-500' },
]

interface Task { id: string; text: string; urgent: boolean; important: boolean }

export function EisenhowerSorterTool() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('eisenhower-sorter', DEFAULTS)

  const addTask = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed) { toast.error('Enter a task first.'); return }
    setTasks((prev) => [...prev, { id: crypto.randomUUID(), text: trimmed, urgent: settings.urgent, important: settings.important }])
    setText('')
    toast.success('Task added.')
  }, [text, settings])

  const toggleTask = useCallback((id: string, field: 'urgent' | 'important') => {
    setTasks((prev) => prev.map((t) => t.id === id ? { ...t, [field]: !t[field] } : t))
  }, [])

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const quadrantOf = useCallback((t: Task) => {
    if (t.urgent && t.important) return 'do'
    if (!t.urgent && t.important) return 'schedule'
    if (t.urgent && !t.important) return 'delegate'
    return 'eliminate'
  }, [])

  const buildPlan = useCallback(() => {
    const lines = ['Eisenhower Plan', 'Generated on ' + new Date().toLocaleDateString(), '']
    for (const q of QUADRANTS) {
      lines.push(`${q.title} — ${q.desc}`)
      const items = tasks.filter((t) => quadrantOf(t) === q.id)
      if (items.length === 0) { lines.push('  (none)') }
      else items.forEach((t) => lines.push(`  - ${t.text}`))
      lines.push('')
    }
    return lines.join('\n')
  }, [tasks, quadrantOf])

  const downloadPlan = useCallback(() => {
    if (tasks.length === 0) { toast.error('Add at least one task first.'); return }
    downloadBlob(new Blob([buildPlan()], { type: 'text/plain' }), 'eisenhower-plan.txt')
  }, [tasks, buildPlan])

  const copyPlan = useCallback(async () => {
    if (tasks.length === 0) { toast.error('Add at least one task first.'); return }
    await copyWithFeedback(buildPlan())
  }, [tasks, buildPlan])

  const clearTasks = useCallback(() => {
    setTasks([])
    toast.success('All tasks cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All tasks stay in this tab — nothing is sent anywhere." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a task</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="task-input">Task</Label>
            <Input id="task-input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addTask() }} placeholder="Write a task…" className="min-h-11" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="urgent" checked={settings.urgent} onCheckedChange={(v) => set({ urgent: v })} />
              <Label htmlFor="urgent" className="text-sm">Urgent</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="important" checked={settings.important} onCheckedChange={(v) => set({ important: v })} />
              <Label htmlFor="important" className="text-sm">Important</Label>
            </div>
            <Button onClick={addTask} className="min-h-11">Add task</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {QUADRANTS.map((q) => {
          const items = tasks.filter((t) => quadrantOf(t) === q.id)
          return (
            <Card key={q.id} className={`border-2 ${q.color}`}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{q.title}</CardTitle>
                  <Badge className={q.badge}>{items.length}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{q.desc}</p>
              </CardHeader>
              <CardContent className="space-y-2">
                {items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No tasks yet.</p>
                ) : (
                  items.map((t) => (
                    <div key={t.id} className="flex items-center gap-2 rounded-md border bg-background p-2">
                      <Checkbox checked={t.urgent} onCheckedChange={() => toggleTask(t.id, 'urgent')} aria-label="Urgent" />
                      <Checkbox checked={t.important} onCheckedChange={() => toggleTask(t.id, 'important')} aria-label="Important" />
                      <span className="flex-1 text-sm break-words">{t.text}</span>
                      <Button variant="ghost" size="sm" onClick={() => removeTask(t.id)} className="min-h-11" aria-label="Remove task">✕</Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={downloadPlan} className="min-h-11">Download plan</Button>
        <Button variant="outline" onClick={copyPlan} className="min-h-11">Copy plan</Button>
        {tasks.length > 0 && <TwoStepClear question="Clear all tasks?" onErase={clearTasks} />}
      </div>
    </div>
  )
}