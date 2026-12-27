'use client'

// Screen Time Planner — set daily screen allowances per child and track usage.
// Everything stays on this device; no data leaves the browser.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Trash2, Plus } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = {
  children: [] as { name: string; allowance: number; used: number; date: string }[],
}

export function KidsScreenTimeTool() {
  const [settings, set] = useToolSettings('kids-screen-time', DEFAULTS)
  const [name, setName] = useState('')
  const [allowance, setAllowance] = useState(60)
  const [minutes, setMinutes] = useState('')
  const [activeChild, setActiveChild] = useState<string>('')

  const today = new Date().toISOString().slice(0, 10)

  const addChild = useCallback(() => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Enter a name for the child.')
      return
    }
    if (allowance <= 0 || !Number.isFinite(allowance)) {
      toast.error('Allowance must be greater than zero.')
      return
    }
    if (settings.children.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('That child already exists.')
      return
    }
    set({ children: [...settings.children, { name: trimmed, allowance, used: 0, date: today }] })
    setName('')
    setAllowance(60)
    setActiveChild(trimmed)
    toast.success('Child added.')
  }, [name, allowance, settings.children, set, today])

  const removeChild = useCallback((childName: string) => {
    set({ children: settings.children.filter(c => c.name !== childName) })
    if (activeChild === childName) setActiveChild('')
    toast.success('Child removed.')
  }, [settings.children, activeChild, set])

  const logTime = useCallback(() => {
    const mins = parseInt(minutes, 10)
    if (isNaN(mins) || mins <= 0) {
      toast.error('Enter a valid number of minutes.')
      return
    }
    if (!activeChild) {
      toast.error('Select a child first.')
      return
    }
    const updated = settings.children.map(c => {
      if (c.name !== activeChild) return c
      const isToday = c.date === today
      const used = isToday ? c.used + mins : mins
      return { ...c, used, date: today }
    })
    set({ children: updated })
    setMinutes('')
    toast.success('Screen time logged.')
  }, [minutes, activeChild, settings.children, set, today])

  const resetDay = useCallback(() => {
    const updated = settings.children.map(c => ({ ...c, used: 0, date: today }))
    set({ children: updated })
    toast.success('Daily usage reset.')
  }, [settings.children, set, today])

  const exportSummary = useCallback(() => {
    if (settings.children.length === 0) {
      toast.error('Add a child first.')
      return
    }
    const lines = settings.children.map(c => {
      const remaining = Math.max(0, c.allowance - c.used)
      return `${c.name}: ${c.used}/${c.allowance} min used, ${remaining} min remaining`
    })
    const text = `Screen Time Summary — ${today}\n${lines.join('\n')}`
    void copyWithFeedback(text)
  }, [settings.children, today])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />

      <div className="rounded-lg border p-4 space-y-4">
        <h2 className="text-sm font-medium">Add a child</h2>
        <div className="space-y-2">
          <Label htmlFor="child-name">Name</Label>
          <Input
            id="child-name"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Mia"
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="allowance">Daily allowance (minutes)</Label>
          <Input
            id="allowance"
            type="number"
            min={1}
            value={allowance}
            onChange={e => setAllowance(parseInt(e.target.value, 10) || 0)}
            className="min-h-11"
          />
        </div>
        <Button onClick={addChild} className="min-h-11 w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Add child
        </Button>
      </div>

      {settings.children.length > 0 && (
        <div className="rounded-lg border p-4 space-y-4">
          <h2 className="text-sm font-medium">Log screen time</h2>
          <div className="space-y-2">
            <Label htmlFor="child-select">Child</Label>
            <Select value={activeChild} onValueChange={setActiveChild}>
              <SelectTrigger id="child-select" className="min-h-11 w-full">
                <span>{activeChild || 'Select a child'}</span>
              </SelectTrigger>
              <SelectContent>
                {settings.children.map(c => (
                  <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="minutes">Minutes used</Label>
            <Input
              id="minutes"
              type="number"
              min={1}
              value={minutes}
              onChange={e => setMinutes(e.target.value)}
              placeholder="e.g. 30"
              className="min-h-11"
            />
          </div>
          <Button onClick={logTime} className="min-h-11 w-full sm:w-auto">Log time</Button>
        </div>
      )}

      {settings.children.length > 0 && (
        <div className="rounded-lg border p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Today</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={exportSummary} className="min-h-11">Copy summary</Button>
              <TwoStepClear
                onErase={resetDay}
                question="Reset today's screen time for all children?"
                confirmLabel="Confirm reset"
              />
            </div>
          </div>
          <ul className="space-y-3">
            {settings.children.map(c => {
              const isToday = c.date === today
              const used = isToday ? c.used : 0
              const remaining = Math.max(0, c.allowance - used)
              const over = used > c.allowance
              return (
                <li key={c.name} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-md border p-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{c.name}</span>
                      {over && <span className="text-xs text-destructive">Over</span>}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {used} / {c.allowance} min used · {remaining} min remaining
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${over ? 'bg-destructive' : 'bg-primary'}`}
                        style={{ width: `${Math.min(100, (used / c.allowance) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeChild(c.name)}
                    className="min-h-11 shrink-0"
                    aria-label={`Remove ${c.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {settings.children.length === 0 && (
        <p className="text-sm text-muted-foreground">Add a child to get started.</p>
      )}
    </div>
  )
}