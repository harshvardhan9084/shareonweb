'use client'

// Shift Swap Scheduler — build a shift grid, flag swap conflicts, and export.
// All data stays in this tab; no server calls are made.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, copyWithFeedback, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { swapEnabled: false }

interface Shift {
  id: string
  date: string
  time: string
  nurse: string
  swap: boolean
}

export function NurseShiftSwapSchedulerTool() {
  const [shifts, setShifts] = useState<Shift[]>([])
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [nurse, setNurse] = useState('')
  const [settings, set] = useToolSettings('nurse-shift-swap-scheduler', DEFAULTS)

  const addShift = useCallback(() => {
    if (!date || !time || !nurse.trim()) {
      toast.error('Fill in date, time, and nurse name.')
      return
    }
    const newShift: Shift = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date,
      time,
      nurse: nurse.trim(),
      swap: false,
    }
    setShifts((prev) => [...prev, newShift])
    setDate('')
    setTime('')
    setNurse('')
    toast.success('Shift added.')
  }, [date, time, nurse])

  const toggleSwap = useCallback((id: string) => {
    setShifts((prev) => prev.map((s) => (s.id === id ? { ...s, swap: !s.swap } : s)))
  }, [])

  const removeShift = useCallback((id: string) => {
    setShifts((prev) => prev.filter((s) => s.id !== id))
  }, [])

  const conflicts = useMemo(() => {
    const swapped = shifts.filter((s) => s.swap)
    const conflictIds = new Set<string>()
    for (let i = 0; i < swapped.length; i++) {
      for (let j = i + 1; j < swapped.length; j++) {
        const a = swapped[i]
        const b = swapped[j]
        if (a.date === b.date && a.time === b.time && a.nurse !== b.nurse) {
          conflictIds.add(a.id)
          conflictIds.add(b.id)
        }
      }
    }
    return conflictIds
  }, [shifts])

  const csvContent = useMemo(() => {
    if (shifts.length === 0) return ''
    const header = 'Date,Time,Nurse,Swap Requested\n'
    const rows = shifts
      .map((s) => `${s.date},${s.time},${s.nurse.replace(/,/g, ' ')},${s.swap ? 'Yes' : 'No'}`)
      .join('\n')
    return header + rows
  }, [shifts])

  const markdownContent = useMemo(() => {
    if (shifts.length === 0) return ''
    const header = '| Date | Time | Nurse | Swap Requested |\n| --- | --- | --- | --- |\n'
    const rows = shifts
      .map((s) => `| ${s.date} | ${s.time} | ${s.nurse} | ${s.swap ? 'Yes' : 'No'} |`)
      .join('\n')
    return header + rows
  }, [shifts])

  const exportCsv = useCallback(() => {
    if (!csvContent) {
      toast.error('Add at least one shift first.')
      return
    }
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('shift-schedule.csv', 'shift-schedule.csv'))
  }, [csvContent])

  const copyMarkdown = useCallback(() => {
    if (!markdownContent) {
      toast.error('Add at least one shift first.')
      return
    }
    copyWithFeedback(markdownContent)
  }, [markdownContent])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="grid gap-2">
        <Label htmlFor="shift-date">Date</Label>
        <Input id="shift-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
        <Label htmlFor="shift-time">Time</Label>
        <Input id="shift-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="min-h-11" />
        <Label htmlFor="shift-nurse">Nurse name</Label>
        <Input id="shift-nurse" value={nurse} onChange={(e) => setNurse(e.target.value)} placeholder="e.g. Alex" className="min-h-11" />
        <Button onClick={addShift} className="min-h-11 w-full sm:w-auto">Add Shift</Button>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="swap-toggle" checked={settings.swapEnabled} onCheckedChange={(v) => set({ swapEnabled: v })} />
        <Label htmlFor="swap-toggle" className="cursor-pointer">Show swap requests</Label>
      </div>
      {settings.swapEnabled && (
        <div className="rounded-md border border-border bg-background p-3">
          <p className="text-sm text-muted-foreground">Toggle swap on each shift to flag it. Conflicts are highlighted in red.</p>
        </div>
      )}
      {shifts.length > 0 ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="p-2">Date</th>
                <th className="p-2">Time</th>
                <th className="p-2">Nurse</th>
                <th className="p-2">Swap</th>
                <th className="p-2">Remove</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map((s) => (
                <tr key={s.id} className={`border-b last:border-0 ${conflicts.has(s.id) ? 'bg-red-50 text-red-700' : ''}`}>
                  <td className="p-2">{s.date}</td>
                  <td className="p-2">{s.time}</td>
                  <td className="p-2">{s.nurse}</td>
                  <td className="p-2">
                    <Switch
                      checked={s.swap}
                      onCheckedChange={() => toggleSwap(s.id)}
                      aria-label={`Toggle swap for ${s.nurse} on ${s.date} at ${s.time}`}
                    />
                  </td>
                  <td className="p-2">
                    <Button variant="outline" size="sm" className="min-h-11" onClick={() => removeShift(s.id)}>
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No shifts yet. Add one above.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportCsv} className="min-h-11" disabled={shifts.length === 0}>
          Export CSV
        </Button>
        <Button onClick={copyMarkdown} variant="outline" className="min-h-11" disabled={shifts.length === 0}>
          Copy Markdown
        </Button>
      </div>
      {shifts.length > 0 && (
        <div className="text-xs text-muted-foreground">
          {shifts.length} shift{shifts.length === 1 ? '' : 's'} · {conflicts.size} conflict{conflicts.size === 1 ? '' : 's'}
        </div>
      )}
    </div>
  )
}
