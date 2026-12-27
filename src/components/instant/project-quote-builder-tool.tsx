'use client'

// Project Quote Builder — build itemized quotes with tasks, hours, materials,
// fees, tax, and a timeline. All math happens on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Plus, Trash2 } from 'lucide-react'

interface Task {
  id: number
  name: string
  hours: string
  rate: string
  material: string
}

const DEFAULTS = {
  rate: '75',
  rush: '0',
  discount: '0',
  tax: false,
  taxRate: '8',
  startDate: '',
  daysPerWeek: '5',
  tasks: [] as Task[],
}

export function ProjectQuoteBuilderTool() {
  const [settings, set] = useToolSettings('project-quote-builder', DEFAULTS)
  const [taskName, setTaskName] = useState('')
  const [taskHours, setTaskHours] = useState('')
  const [taskRate, setTaskRate] = useState('')
  const [taskMaterial, setTaskMaterial] = useState('')

  const addTask = useCallback(() => {
    if (!taskName.trim() || !taskHours || Number(taskHours) < 0) {
      toast.error('Enter a task name and non-negative hours.')
      return
    }
    const rate = taskRate.trim() ? taskRate : settings.rate
    const task: Task = {
      id: Date.now(),
      name: taskName.trim(),
      hours: taskHours,
      rate,
      material: taskMaterial.trim() || '0',
    }
    set({ tasks: [...settings.tasks, task] })
    setTaskName('')
    setTaskHours('')
    setTaskRate('')
    setTaskMaterial('')
    if (taskRate.trim() && taskRate !== settings.rate) {
      set({ rate: taskRate })
    }
  }, [taskName, taskHours, taskRate, taskMaterial, settings.tasks, settings.rate, set])

  const removeTask = useCallback((id: number) => {
    set({ tasks: settings.tasks.filter((t) => t.id !== id) })
  }, [settings.tasks, set])

  const totals = useMemo(() => {
    let labor = 0
    let materials = 0
    let flagged = 0
    settings.tasks.forEach((t) => {
      const h = Number(t.hours) || 0
      const r = Number(t.rate) || 0
      const m = Number(t.material) || 0
      labor += h * r
      materials += m
      if (h === 0) flagged++
    })
    const subtotal = labor + materials
    const rushPct = Number(settings.rush)
    const discPct = Number(settings.discount)
    const fee = subtotal * (rushPct / 100)
    const discount = subtotal * (discPct / 100)
    const afterAdj = subtotal + fee - discount
    const taxAmt = settings.tax ? afterAdj * (Number(settings.taxRate) / 100) : 0
    const total = afterAdj + taxAmt
    return { labor, materials, subtotal, fee, discount, taxAmt, total, flagged }
  }, [settings.tasks, settings.rush, settings.discount, settings.tax, settings.taxRate])

  const timeline = useMemo(() => {
    if (!settings.startDate || settings.tasks.length === 0) return null
    const totalHours = settings.tasks.reduce((s, t) => s + (Number(t.hours) || 0), 0)
    const daysPerWeek = Math.max(1, Number(settings.daysPerWeek) || 5)
    const hoursPerDay = 8
    const workDays = Math.ceil(totalHours / hoursPerDay)
    const weeks = Math.ceil(workDays / daysPerWeek)
    const start = new Date(settings.startDate)
    const end = new Date(start)
    end.setDate(end.getDate() + weeks * 7 - 1)
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    return { totalHours, workDays, weeks, end: fmt(end) }
  }, [settings.startDate, settings.daysPerWeek, settings.tasks])

  const quoteBlock = useMemo(() => {
    if (settings.tasks.length === 0) return ''
    const lines = settings.tasks.map((t, i) => {
      const h = Number(t.hours) || 0
      const r = Number(t.rate) || 0
      const m = Number(t.material) || 0
      const lineTotal = h * r + m
      return `${i + 1}. ${t.name} — ${h} hrs × $${r}/hr + $${m.toFixed(2)} materials = $${lineTotal.toFixed(2)}`
    })
    const parts = [
      'PROJECT QUOTE',
      '─────────────',
      ...lines,
      '─────────────',
      `Subtotal: $${totals.subtotal.toFixed(2)}`,
    ]
    if (totals.fee > 0) parts.push(`Rush fee (${settings.rush}%): $${totals.fee.toFixed(2)}`)
    if (totals.discount > 0) parts.push(`Discount (${settings.discount}%): -$${totals.discount.toFixed(2)}`)
    if (settings.tax) parts.push(`Tax (${settings.taxRate}%): $${totals.taxAmt.toFixed(2)}`)
    parts.push(`GRAND TOTAL: $${totals.total.toFixed(2)}`)
    if (timeline) parts.push(`Timeline: ~${timeline.weeks} week(s), est. completion ${timeline.end}`)
    return parts.join('\n')
  }, [settings.tasks, settings.rush, settings.discount, settings.tax, settings.taxRate, totals, timeline])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your rates and projects never leave your device." />

      <Card>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="task-name">Task name</Label>
            <Input id="task-name" value={taskName} onChange={(e) => setTaskName(e.target.value)} placeholder="e.g. Design homepage" className="min-h-11" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="task-hours">Hours</Label>
              <Input id="task-hours" type="number" min="0" step="0.5" value={taskHours} onChange={(e) => setTaskHours(e.target.value)} placeholder="0" className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="task-rate">Rate ($/hr)</Label>
              <Input id="task-rate" type="number" min="0" step="1" value={taskRate} onChange={(e) => setTaskRate(e.target.value)} placeholder={settings.rate} className="min-h-11" />
            </div>
            <div className="space-y-2 col-span-2 sm:col-span-1">
              <Label htmlFor="task-material">Materials ($)</Label>
              <Input id="task-material" type="number" min="0" step="1" value={taskMaterial} onChange={(e) => setTaskMaterial(e.target.value)} placeholder="0" className="min-h-11" />
            </div>
          </div>
          <Button onClick={addTask} className="min-h-11 w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" /> Add task
          </Button>
        </CardContent>
      </Card>

      {settings.tasks.length > 0 && (
        <Card>
          <CardContent className="space-y-2 pt-4">
            {settings.tasks.map((t) => {
              const h = Number(t.hours) || 0
              const lineTotal = h * (Number(t.rate) || 0) + (Number(t.material) || 0)
              return (
                <div key={t.id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium">{t.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {h} hrs × ${t.rate}/hr + ${Number(t.material).toFixed(2)} mat = ${lineTotal.toFixed(2)}
                    </p>
                  </div>
                  {h === 0 && <Badge variant="outline" className="shrink-0">0 hrs</Badge>}
                  <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => removeTask(t.id)} aria-label={`Remove ${t.name}`}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="global-rate">Default rate ($/hr)</Label>
              <Input id="global-rate" type="number" min="0" step="1" value={settings.rate} onChange={(e) => set({ rate: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rush-fee">Rush fee</Label>
              <Select value={settings.rush} onValueChange={(v) => set({ rush: v })}>
                <SelectTrigger id="rush-fee" className="min-h-11"><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">None</SelectItem>
                  <SelectItem value="10">10%</SelectItem>
                  <SelectItem value="20">20%</SelectItem>
                  <SelectItem value="30">30%</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="discount">Discount</Label>
              <Select value={settings.discount} onValueChange={(v) => set({ discount: v })}>
                <SelectTrigger id="discount" className="min-h-11"><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">None</SelectItem>
                  <SelectItem value="5">5%</SelectItem>
                  <SelectItem value="10">10%</SelectItem>
                  <SelectItem value="15">15%</SelectItem>
                  <SelectItem value="20">20%</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Switch id="tax-toggle" checked={settings.tax} onCheckedChange={(v) => set({ tax: v })} />
              <Label htmlFor="tax-toggle">Add tax</Label>
            </div>
            {settings.tax && (
              <div className="w-28">
                <Input type="number" min="0" max="100" step="0.5" value={settings.taxRate} onChange={(e) => set({ taxRate: e.target.value })} aria-label="Tax rate percent" className="min-h-11" />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="start-date">Start date</Label>
              <Input id="start-date" type="date" value={settings.startDate} onChange={(e) => set({ startDate: e.target.value })} className="min-h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="days-week">Days/week</Label>
              <Select value={settings.daysPerWeek} onValueChange={(v) => set({ daysPerWeek: v })}>
                <SelectTrigger id="days-week" className="min-h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3</SelectItem>
                  <SelectItem value="4">4</SelectItem>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="6">6</SelectItem>
                  <SelectItem value="7">7</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
            <div><span className="text-muted-foreground">Labor:</span> ${totals.labor.toFixed(2)}</div>
            <div><span className="text-muted-foreground">Materials:</span> ${totals.materials.toFixed(2)}</div>
            <div><span className="text-muted-foreground">Subtotal:</span> ${totals.subtotal.toFixed(2)}</div>
            {totals.fee > 0 && <div><span className="text-muted-foreground">Rush fee:</span> ${totals.fee.toFixed(2)}</div>}
            {totals.discount > 0 && <div><span className="text-muted-foreground">Discount:</span> -${totals.discount.toFixed(2)}</div>}
            {settings.tax && <div><span className="text-muted-foreground">Tax:</span> ${totals.taxAmt.toFixed(2)}</div>}
            <div className="col-span-2 sm:col-span-3 border-t pt-2 font-semibold">Grand total: ${totals.total.toFixed(2)}</div>
          </div>
          {totals.flagged > 0 && <p className="text-xs text-amber-600">{totals.flagged} task(s) have zero hours.</p>}
          {timeline && <p className="text-xs text-muted-foreground">Est. {timeline.weeks} week(s) (~{timeline.workDays} work days), complete by {timeline.end}.</p>}
          {quoteBlock && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => copyWithFeedback(quoteBlock)} className="min-h-11 flex-1">Copy quote</Button>
              <TwoStepClear
                question="Clear all tasks and settings?"
                onErase={() => set({ tasks: [], startDate: '', rush: '0', discount: '0', tax: false })}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}