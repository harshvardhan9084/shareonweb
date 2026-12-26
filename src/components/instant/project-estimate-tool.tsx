'use client'

// Project Estimator — turns a list of tasks with optimistic/pessimistic day
// ranges into a weighted PERT estimate plus a configurable buffer. Everything
// is computed locally in this tab; no data ever leaves the device.

import { useCallback, useState } from 'react'
import { Download, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Task {
  id: number
  name: string
  optimistic: string
  pessimistic: string
}

const pert = (o: number, p: number) => (o + 4 * ((o + p) / 2) + p) / 6

export function ProjectEstimateTool() {
  const [tasks, setTasks] = useState<Task[]>([{ id: 1, name: '', optimistic: '', pessimistic: '' }])
  const [buffer, setBuffer] = useState(15)
  const [settings, setSettings] = useToolSettings('project-estimate', { lastBuffer: 15 })

  const updateTask = useCallback((id: number, key: keyof Task, value: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, [key]: value } : t))
  }, [])

  const addTask = useCallback(() => {
    setTasks(prev => [...prev, { id: Date.now(), name: '', optimistic: '', pessimistic: '' }])
  }, [])

  const removeTask = useCallback((id: number) => {
    setTasks(prev => prev.length > 1 ? prev.filter(t => t.id !== id) : prev)
  }, [])

  const total = tasks.reduce((sum, t) => {
    const o = parseFloat(t.optimistic)
    const p = parseFloat(t.pessimistic)
    if (!o || !p || o <= 0 || p < o) return sum
    return sum + pert(o, p)
  }, 0)

  const withBuffer = total * (1 + buffer / 100)
  const validCount = tasks.filter(t => {
    const o = parseFloat(t.optimistic)
    const p = parseFloat(t.pessimistic)
    return o > 0 && p >= o
  }).length

  const buildSummary = useCallback(() => {
    const lines = tasks.filter(t => {
      const o = parseFloat(t.optimistic)
      const p = parseFloat(t.pessimistic)
      return t.name.trim() && o > 0 && p >= o
    }).map(t => {
      const o = parseFloat(t.optimistic)
      const p = parseFloat(t.pessimistic)
      return `${t.name.trim()}: ${pert(o, p).toFixed(1)} days (range ${o}–${p})`
    })
    return [
      'Project Estimate',
      '---------------',
      ...lines,
      '',
      `Weighted total: ${total.toFixed(1)} days`,
      `Buffer (${buffer}%): +${(withBuffer - total).toFixed(1)} days`,
      `Final estimate: ${withBuffer.toFixed(1)} days`,
    ].join('\n')
  }, [tasks, total, buffer, withBuffer])

  const handleCopy = useCallback(() => {
    if (validCount === 0) {
      toast.error('Add at least one task with valid optimistic and pessimistic days.')
      return
    }
    copyWithFeedback(buildSummary())
  }, [validCount, buildSummary])

  const handleDownload = useCallback(() => {
    if (validCount === 0) {
      toast.error('Add at least one task with valid optimistic and pessimistic days.')
      return
    }
    const blob = new Blob([buildSummary()], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('project-estimate.txt'))
  }, [validCount, buildSummary])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-3">
        {tasks.map((task, i) => (
          <div key={task.id} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Task {i + 1}</span>
              <Button variant="ghost" size="icon" className="h-11 w-11" onClick={() => removeTask(task.id)} aria-label={`Remove task ${i + 1}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-1">
                <Label htmlFor={`name-${task.id}`}>Name</Label>
                <Input id={`name-${task.id}`} value={task.name} onChange={e => updateTask(task.id, 'name', e.target.value)} placeholder="Task name" className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`opt-${task.id}`}>Optimistic days</Label>
                <Input id={`opt-${task.id}`} type="number" min="0" step="0.5" value={task.optimistic} onChange={e => updateTask(task.id, 'optimistic', e.target.value)} placeholder="2" className="min-h-11" />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`pes-${task.id}`}>Pessimistic days</Label>
                <Input id={`pes-${task.id}`} type="number" min="0" step="0.5" value={task.pessimistic} onChange={e => updateTask(task.id, 'pessimistic', e.target.value)} placeholder="5" className="min-h-11" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <Button variant="outline" onClick={addTask} className="min-h-11 w-full sm:w-auto">
        <Plus className="mr-2 h-4 w-4" /> Add task
      </Button>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="buffer">Buffer</Label>
          <span className="text-sm text-muted-foreground">{buffer}%</span>
        </div>
        <Slider id="buffer" min={0} max={50} step={5} value={[buffer]} onValueChange={v => { setBuffer(v[0]); settings.lastBuffer = v[0] }} className="min-h-11" />
      </div>
      <div className="rounded-lg border bg-background p-4 space-y-1">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Weighted total</span>
          <span className="font-medium">{total.toFixed(1)} days</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Buffer added</span>
          <span className="font-medium">+{(withBuffer - total).toFixed(1)} days</span>
        </div>
        <div className="flex justify-between border-t pt-2">
          <span className="font-medium">Final estimate</span>
          <span className="font-semibold">{withBuffer.toFixed(1)} days</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={handleCopy} className="min-h-11 flex-1">Copy estimate</Button>
        <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1">
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
    </div>
  )
}