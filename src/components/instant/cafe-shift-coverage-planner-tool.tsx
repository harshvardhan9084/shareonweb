'use client'

// Shift Coverage Planner — turns daily open/close hours and staff availability
// into a coverage grid with gap/overstaffing highlights, labor totals, and a
// CSV export. All computation happens in the browser via plain Date math.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = {
  open: '08:00',
  close: '18:00',
  maxHours: 8,
  slotMinutes: 60,
}

const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)

interface AvailabilityBlock {
  id: number
  name: string
  start: string
  end: string
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function minutesToLabel(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function CafeShiftCoveragePlannerTool() {
  const [settings, set] = useToolSettings('cafe-shift-coverage-planner', DEFAULTS)
  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([
    { id: 1, name: 'Maya', start: '08:00', end: '12:00' },
    { id: 2, name: 'Leo', start: '12:00', end: '16:00' },
    { id: 3, name: 'Nina', start: '14:00', end: '18:00' },
  ])
  const [nextId, setNextId] = useState(4)

  const addBlock = useCallback(() => {
    setBlocks((prev) => [...prev, { id: nextId, name: '', start: settings.open, end: settings.close }])
    setNextId((id) => id + 1)
  }, [nextId, settings.open, settings.close])

  const updateBlock = useCallback((id: number, patch: Partial<AvailabilityBlock>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }, [])

  const removeBlock = useCallback((id: number) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setBlocks([])
    setNextId(1)
  }, [])

  const analysis = useMemo(() => {
    const openMin = timeToMinutes(settings.open)
    const closeMin = timeToMinutes(settings.close)
    const slot = settings.slotMinutes
    const totalSlots = Math.max(1, Math.ceil((closeMin - openMin) / slot))
    const slots = Array.from({ length: totalSlots }, (_, i) => {
      const start = openMin + i * slot
      const end = Math.min(start + slot, closeMin)
      return { start, end }
    })

    const coverage = slots.map((s) => {
      const assigned = blocks.filter((b) => {
        const bs = timeToMinutes(b.start)
        const be = timeToMinutes(b.end)
        return bs < s.end && be > s.start
      })
      return { ...s, assigned }
    })

    const totalLabor = blocks.reduce((sum, b) => sum + Math.max(0, timeToMinutes(b.end) - timeToMinutes(b.start)), 0) / 60

    const flagged = blocks.filter((b) => {
      const hours = (timeToMinutes(b.end) - timeToMinutes(b.start)) / 60
      return hours > settings.maxHours
    })

    const gaps = coverage.filter((s) => s.assigned.length === 0)
    const overstaffed = coverage.filter((s) => s.assigned.length > 2)

    return { slots, coverage, totalLabor, flagged, gaps, overstaffed }
  }, [blocks, settings.open, settings.close, settings.maxHours, settings.slotMinutes])

  const exportCsv = useCallback(() => {
    if (!blocks.length) {
      toast.error('Add at least one availability block first.')
      return
    }
    const rows = [
      ['Staff', 'Start', 'End', 'Hours'],
      ...blocks.map((b) => [
        b.name,
        b.start,
        b.end,
        ((timeToMinutes(b.end) - timeToMinutes(b.start)) / 60).toFixed(1),
      ]),
      [],
      ['Total labor hours', '', '', analysis.totalLabor.toFixed(1)],
    ]
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'shift-coverage.csv')
    toast.success('CSV downloaded.')
  }, [blocks, analysis.totalLabor])

  const copyEmbed = useCallback(() => {
    if (!blocks.length) {
      toast.error('Add at least one availability block first.')
      return
    }
    const gridRows = analysis.coverage
      .map(
        (s) =>
          `<tr><td>${minutesToLabel(s.start)}–${minutesToLabel(s.end)}</td><td>${
            s.assigned.length ? s.assigned.map((b) => b.name).join(', ') : '—'
          }</td></tr>`
      )
      .join('')
    const html = `<table><thead><tr><th>Time</th><th>Staff</th></tr></thead><tbody>${gridRows}</tbody></table>`
    copyWithFeedback(html)
  }, [analysis.coverage, blocks.length])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your schedule and availability are computed in this tab — nothing is sent anywhere." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="open">Opening time</Label>
          <Select value={settings.open} onValueChange={(v) => set({ open: v })}>
            <SelectTrigger id="open" className="min-h-11">
              <span>{settings.open}</span>
            </SelectTrigger>
            <SelectContent>
              {HOURS.map((h) => (
                <SelectItem key={h} value={h}>{h}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="close">Closing time</Label>
          <Select value={settings.close} onValueChange={(v) => set({ close: v })}>
            <SelectTrigger id="close" className="min-h-11">
              <span>{settings.close}</span>
            </SelectTrigger>
            <SelectContent>
              {HOURS.map((h) => (
                <SelectItem key={h} value={h}>{h}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="max">Max hours per day</Label>
          <Input
            id="max"
            type="number"
            min={1}
            max={24}
            value={settings.maxHours}
            onChange={(e) => set({ maxHours: Math.max(1, Math.min(24, Number(e.target.value) || 1)) })}
            className="min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slot">Slot length</Label>
          <Select value={String(settings.slotMinutes)} onValueChange={(v) => set({ slotMinutes: Number(v) })}>
            <SelectTrigger id="slot" className="min-h-11">
              <span>{settings.slotMinutes} min</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 min</SelectItem>
              <SelectItem value="60">60 min</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Staff availability</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={addBlock}>Add person</Button>
            <TwoStepClear
              question="Clear all availability blocks?"
              onErase={clearAll}
              trigger={<Button variant="outline" size="sm" className="min-h-11">Clear all</Button>}
            />
          </div>
        </div>
        {blocks.length === 0 && (
          <p className="text-sm text-muted-foreground">No blocks yet. Add a person to get started.</p>
        )}
        {blocks.map((b) => (
          <div key={b.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_auto_auto_auto]">
            <Input
              aria-label={`Name for block ${b.id}`}
              placeholder="Name"
              value={b.name}
              onChange={(e) => updateBlock(b.id, { name: e.target.value })}
              className="min-h-11"
            />
            <Select value={b.start} onValueChange={(v) => updateBlock(b.id, { start: v })}>
              <SelectTrigger aria-label={`Start time for ${b.name || 'block'}`} className="min-h-11 w-28">
                <span>{b.start}</span>
              </SelectTrigger>
              <SelectContent>
                {HOURS.map((h) => (
                  <SelectItem key={h} value={h}>{h}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={b.end} onValueChange={(v) => updateBlock(b.id, { end: v })}>
              <SelectTrigger aria-label={`End time for ${b.name || 'block'}`} className="min-h-11 w-28">
                <span>{b.end}</span>
              </SelectTrigger>
              <SelectContent>
                {HOURS.map((h) => (
                  <SelectItem key={h} value={h}>{h}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-11"
              onClick={() => removeBlock(b.id)}
              aria-label={`Remove ${b.name || 'block'}`}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold">Coverage grid</h2>
          <span className="text-xs text-muted-foreground">Total labor: {analysis.totalLabor.toFixed(1)}h</span>
          {analysis.flagged.length > 0 && (
            <span className="text-xs font-medium text-destructive">
              Flagged: {analysis.flagged.map((b) => b.name || 'Unnamed').join(', ')}
            </span>
          )}
        </div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Time</th>
                <th className="px-3 py-2 text-left font-medium">Staff assigned</th>
                <th className="px-3 py-2 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {analysis.coverage.map((s, i) => (
                <tr key={i} className="border-t">
                  <td className="px-3 py-2 whitespace-nowrap">{minutesToLabel(s.start)}–{minutesToLabel(s.end)}</td>
                  <td className="px-3 py-2">
                    {s.assigned.length ? s.assigned.map((b) => b.name || 'Unnamed').join(', ') : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {s.assigned.length === 0 ? (
                      <span className="text-xs font-medium text-destructive">Gap</span>
                    ) : s.assigned.length > 2 ? (
                      <span className="text-xs font-medium text-amber-600">Overstaffed</span>
                    ) : (
                      <span className="text-xs font-medium text-emerald-600">Covered</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={exportCsv} className="min-h-11">Download CSV</Button>
        <Button variant="outline" onClick={copyEmbed} className="min-h-11">Copy embed HTML</Button>
      </div>
    </div>
  )
}
