'use client'

// Spaced Repetition Planner — schedules review dates for study material
// using classic intervals (1, 3, 7, 14, 30 days). All logic runs in the
// browser; the schedule is stored locally and can be exported as JSON.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { downloadBlob, safeFilename, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { items: [] as Item[] }

type Item = {
  id: string
  title: string
  startDate: string // YYYY-MM-DD
  interval: number // days
  step: number // how many reviews completed
}

const INTERVALS = [1, 3, 7, 14, 30]

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function formatDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function addDays(d: Date, days: number): string {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + days)
  return formatDate(copy)
}

function daysUntil(dateStr: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = parseDate(dateStr)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function SpacedRepetitionSchedulerTool() {
  const [settings, set] = useToolSettings('spaced-repetition-scheduler', DEFAULTS)
  const [title, setTitle] = useState('')
  const [startDate, setStartDate] = useState(formatDate(new Date()))
  const [interval, setInterval] = useState(1)

  const addItem = useCallback(() => {
    const trimmed = title.trim()
    if (!trimmed) {
      toast.error('Please enter a title for the item.')
      return
    }
    if (!startDate) {
      toast.error('Pick a start date.')
      return
    }
    const item: Item = {
      id: crypto.randomUUID(),
      title: trimmed,
      startDate,
      interval,
      step: 0,
    }
    set({ items: [...settings.items, item] })
    setTitle('')
    toast.success('Item added to your schedule.')
  }, [title, startDate, interval, settings.items, set])

  const moveNext = useCallback((id: string) => {
    const updated = settings.items.map((it) => {
      if (it.id !== id) return it
      const nextStep = it.step + 1
      const nextInterval = INTERVALS[Math.min(nextStep, INTERVALS.length - 1)]
      const nextDate = addDays(parseDate(it.startDate), it.interval)
      return { ...it, startDate: nextDate, interval: nextInterval, step: nextStep }
    })
    set({ items: updated })
    toast.success('Moved to the next review step.')
  }, [settings.items, set])

  const removeItem = useCallback((id: string) => {
    set({ items: settings.items.filter((it) => it.id !== id) })
  }, [settings.items, set])

  const reset = useCallback(() => {
    set({ items: [] })
    toast.success('Schedule cleared.')
  }, [set])

  const download = useCallback(() => {
    if (settings.items.length === 0) {
      toast.error('Nothing to download yet — add an item first.')
      return
    }
    const payload = {
      generatedAt: new Date().toISOString(),
      items: settings.items.map((it) => ({
        title: it.title,
        startDate: it.startDate,
        interval: it.interval,
        step: it.step,
        nextDue: addDays(parseDate(it.startDate), it.interval),
      })),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename('spaced-repetition-schedule', 'json'))
  }, [settings.items])

  const copySchedule = useCallback(() => {
    if (settings.items.length === 0) {
      toast.error('Nothing to copy — add an item first.')
      return
    }
    const lines = settings.items.map((it) => {
      const due = addDays(parseDate(it.startDate), it.interval)
      return `${it.title} — next review ${due}`
    })
    copyWithFeedback(lines.join('\n'))
  }, [settings.items])

  const grouped = useMemo(() => {
    const groups = {
      today: [] as Item[],
      three: [] as Item[],
      seven: [] as Item[],
      later: [] as Item[],
    }
    for (const it of settings.items) {
      const due = addDays(parseDate(it.startDate), it.interval)
      const d = daysUntil(due)
      if (d <= 0) groups.today.push(it)
      else if (d <= 3) groups.three.push(it)
      else if (d <= 7) groups.seven.push(it)
      else groups.later.push(it)
    }
    return groups
  }, [settings.items])

  const renderGroup = (label: string, items: Item[]) => (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None</p>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => {
            const due = addDays(parseDate(it.startDate), it.interval)
            return (
              <li key={it.id} className="flex items-center justify-between gap-2 rounded-md border border-border bg-background p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{it.title}</p>
                  <p className="text-xs text-muted-foreground">Due {due} · Step {it.step + 1}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="outline" size="sm" className="min-h-11" onClick={() => moveNext(it.id)}>
                    Move to next step
                  </Button>
                  <Button variant="ghost" size="sm" className="min-h-11" onClick={() => removeItem(it.id)}>
                    Remove
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your schedule stays in this tab. Nothing is uploaded." />

      <div className="space-y-2 rounded-md border border-border p-4">
        <div className="space-y-2">
          <Label htmlFor="item-title">Item title</Label>
          <Input
            id="item-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Spanish vocab chapter 3"
            className="min-h-11"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="start-date">Start date</Label>
            <Input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="interval-select">Interval</Label>
            <Select value={String(interval)} onValueChange={(v) => setInterval(Number(v))}>
              <SelectTrigger id="interval-select" className="min-h-11">
                {interval} day{interval === 1 ? '' : 's'}
              </SelectTrigger>
              <SelectContent>
                {INTERVALS.map((iv) => (
                  <SelectItem key={iv} value={String(iv)}>
                    {iv} day{iv === 1 ? '' : 's'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button onClick={addItem} className="min-h-11 w-full">Add item</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {renderGroup('Due today', grouped.today)}
        {renderGroup('Due in 3 days', grouped.three)}
        {renderGroup('Due in 7 days', grouped.seven)}
        {renderGroup('Due later', grouped.later)}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" className="min-h-11" onClick={download}>
          Download JSON
        </Button>
        <Button variant="outline" className="min-h-11" onClick={copySchedule}>
          Copy schedule
        </Button>
        <TwoStepClear
          question="Clear your entire schedule?"
          onErase={reset}
          trigger={<Button variant="outline" className="min-h-11">Reset</Button>}
        />
      </div>
    </div>
  )
}