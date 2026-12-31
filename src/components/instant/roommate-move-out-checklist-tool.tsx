'use client'

// Roommate Move-Out Checklist — a visual, shared checklist for move-out tasks
// with live progress and PNG export. Everything stays in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Checkbox } from '@/components/ui/checkbox'
import { Plus, Download } from 'lucide-react'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { items: [] as { id: number; text: string; done: boolean }[] }

const DEFAULT_TASKS = [
  'Clean the kitchen counters',
  'Wipe down the bathroom sink',
  'Vacuum the living room',
  'Mop the entryway floor',
  'Return the shared blender',
  'Give back the extra set of keys',
  'Cancel the internet service',
  'Cancel the electricity plan',
  'Take a photo of the empty room',
  'Take a photo of the fridge interior',
  'Do a final walkthrough with the landlord',
]

export function RoommateMoveOutChecklistTool() {
  const [settings, set] = useToolSettings('roommate-move-out-checklist', DEFAULTS)
  const [newTask, setNewTask] = useState('')

  const items = settings.items

  const addItem = useCallback(() => {
    const text = newTask.trim()
    if (!text) {
      toast.error('Type a task first.')
      return
    }
    if (text.length > 120) {
      toast.error('Keep tasks under 120 characters.')
      return
    }
    set({ items: [...items, { id: Date.now(), text, done: false }] })
    setNewTask('')
  }, [newTask, items, set])

  const toggleItem = useCallback((id: number) => {
    set({ items: items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) })
  }, [items, set])

  const progress = useMemo(() => {
    if (items.length === 0) return 0
    return Math.round((items.filter((i) => i.done).length / items.length) * 100)
  }, [items])

  const exportPng = useCallback(() => {
    if (items.length === 0) {
      toast.error('Add at least one task first.')
      return
    }
    const canvas = document.createElement('canvas')
    const w = 900
    const rowH = 64
    const headerH = 140
    const pad = 40
    const h = headerH + items.length * rowH + pad
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1f2937'
    ctx.font = 'bold 32px system-ui, sans-serif'
    ctx.fillText('Move-Out Checklist', pad, 60)
    ctx.font = '18px system-ui, sans-serif'
    ctx.fillStyle = '#6b7280'
    ctx.fillText(progress + '% complete', pad, 96)
    ctx.strokeStyle = '#e5e7eb'
    ctx.lineWidth = 1
    items.forEach((item, i) => {
      const y = headerH + i * rowH
      ctx.beginPath()
      ctx.moveTo(pad, y)
      ctx.lineTo(w - pad, y)
      ctx.stroke()
      if (item.done) {
        ctx.fillStyle = '#16a34a'
        ctx.font = '20px system-ui, sans-serif'
        ctx.fillText('✓', pad + 4, y + 36)
        ctx.fillStyle = '#9ca3af'
        ctx.font = '20px system-ui, sans-serif'
        ctx.fillText(item.text, pad + 44, y + 36)
      } else {
        ctx.fillStyle = '#1f2937'
        ctx.font = '20px system-ui, sans-serif'
        ctx.fillText('○', pad + 4, y + 36)
        ctx.fillText(item.text, pad + 44, y + 36)
      }
    })
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, 'roommate-move-out-checklist.png')
        toast.success('Checklist exported as PNG.')
      }
    }, 'image/png')
  }, [items, progress])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your checklist and progress live only in this browser tab. Nothing is uploaded." />
      <div className="flex items-center gap-3">
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
            <circle cx="18" cy="18" r="16" fill="none" className="stroke-muted" strokeWidth="3" />
            <circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              className="stroke-primary"
              strokeWidth="3"
              strokeDasharray={(progress / 100) * 100.5 + ' 100.5'}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
            {progress}%
          </span>
        </div>
        <div className="flex-1 space-y-1">
          <p className="text-sm font-medium">Move-out progress</p>
          <Progress value={progress} className="h-2" />
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex gap-2">
          <Input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Add a task…"
            className="min-h-11 flex-1"
            onKeyDown={(e) => {
              if (e.key === 'Enter') addItem()
            }}
          />
          <Button onClick={addItem} className="min-h-11">
            <Plus className="mr-2 h-4 w-4" /> Add
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tasks yet. Add your own or load the defaults below.</p>
        ) : (
          items.map((item) => (
            <label
              key={item.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border p-3 text-sm"
            >
              <Checkbox
                checked={item.done}
                onCheckedChange={() => toggleItem(item.id)}
                className="h-5 w-5"
              />
              <span className={item.done ? 'text-muted-foreground line-through' : ''}>{item.text}</span>
            </label>
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => set({ items: DEFAULT_TASKS.map((t, idx) => ({ id: Date.now() + idx, text: t, done: false })) })}
        >
          Load defaults
        </Button>
        <TwoStepClear
          question="Clear all tasks?"
          onErase={() => set({ items: [] })}
        />
        <Button onClick={exportPng} className="min-h-11">
          <Download className="mr-2 h-4 w-4" /> Export PNG
        </Button>
      </div>
    </div>
  )
}