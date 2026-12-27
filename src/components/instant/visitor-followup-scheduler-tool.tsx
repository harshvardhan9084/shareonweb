'use client'

// Visitor Followup Scheduler — generates a follow-up schedule from visitor names
// and visit dates, with customizable intervals. Runs entirely on-device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, safeFilename } from '@/lib/download'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  window1: 2,
  window2: 7,
  window3: 30,
}

interface Visitor {
  id: number
  name: string
  date: string
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function toCSV(rows: { name: string; visit: string; followUp: string; days: number }[]): string {
  const header = 'Visitor Name,Visit Date,Follow-up Date,Days After Visit\n'
  const body = rows
    .map((r) => `${r.name},${r.visit},${r.followUp},${r.days}`)
    .join('\n')
  return header + body
}

export function VisitorFollowupSchedulerTool() {
  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [settings, set] = useToolSettings('visitor-followup-scheduler', DEFAULTS)

  const addVisitor = useCallback(() => {
    if (!name.trim()) {
      toast.error('Enter a visitor name first.')
      return
    }
    if (!date) {
      toast.error('Pick a visit date.')
      return
    }
    const next: Visitor = { id: Date.now(), name: name.trim(), date }
    setVisitors((prev) => [...prev, next])
    setName('')
    setDate('')
  }, [name, date])

  const removeVisitor = useCallback((id: number) => {
    setVisitors((prev) => prev.filter((v) => v.id !== id))
  }, [])

  const rows = visitors.flatMap((v) => {
    const visitDate = new Date(v.date + 'T00:00:00')
    if (isNaN(visitDate.getTime())) return []
    const windows = [
      { label: '2 days', days: settings.window1 },
      { label: '1 week', days: settings.window2 },
      { label: '1 month', days: settings.window3 },
    ]
    return windows.map((w) => ({
      name: v.name,
      visit: formatDate(visitDate),
      followUp: formatDate(addDays(visitDate, w.days)),
      days: w.days,
    }))
  })

  const copySchedule = useCallback(async () => {
    if (rows.length === 0) {
      toast.error('Add at least one visitor first.')
      return
    }
    const text = rows
      .map((r) => `${r.name}, ${r.visit}, ${r.followUp}, ${r.days} days`)
      .join('\n')
    await copyWithFeedback(text)
  }, [rows])

  const downloadCSV = useCallback(() => {
    if (rows.length === 0) {
      toast.error('Add at least one visitor first.')
      return
    }
    const csv = toCSV(rows)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('visitor-followup-schedule.csv', 'followup-schedule.csv'))
  }, [rows])

  const clearAll = useCallback(() => {
    setVisitors([])
  }, [])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. No visitor data leaves your device." />

      <div className="space-y-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
          <div className="space-y-2">
            <Label htmlFor="visitor-name">Visitor name</Label>
            <Input
              id="visitor-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Chen"
              className="min-h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="visit-date">Visit date</Label>
            <Input
              id="visit-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-11"
            />
          </div>
          <div className="flex items-end">
            <Button onClick={addVisitor} className="min-h-11 w-full sm:w-auto">
              Add visitor
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Follow-up windows (days after visit)</Label>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="window1" className="text-xs text-muted-foreground">Short</Label>
            <Input
              id="window1"
              type="number"
              min={1}
              value={settings.window1}
              onChange={(e) => set({ window1: Math.max(1, Number(e.target.value) || 1) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="window2" className="text-xs text-muted-foreground">Medium</Label>
            <Input
              id="window2"
              type="number"
              min={1}
              value={settings.window2}
              onChange={(e) => set({ window2: Math.max(1, Number(e.target.value) || 1) })}
              className="min-h-11"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="window3" className="text-xs text-muted-foreground">Long</Label>
            <Input
              id="window3"
              type="number"
              min={1}
              value={settings.window3}
              onChange={(e) => set({ window3: Math.max(1, Number(e.target.value) || 1) })}
              className="min-h-11"
            />
          </div>
        </div>
      </div>

      {visitors.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Visitors</h2>
            <TwoStepClear
              onErase={clearAll}
              question="Clear all visitors?"
              confirmLabel="Clear"
              keepLabel="Cancel"
            />
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Visit date</TableHead>
                  <TableHead className="text-right">Remove</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visitors.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.name}</TableCell>
                    <TableCell>{formatDate(new Date(v.date + 'T00:00:00'))}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="min-h-11"
                        onClick={() => removeVisitor(v.id)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium">Follow-up schedule</h2>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Visitor</TableHead>
                  <TableHead>Visit date</TableHead>
                  <TableHead>Follow-up date</TableHead>
                  <TableHead className="text-right">Days after</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.visit}</TableCell>
                    <TableCell>{r.followUp}</TableCell>
                    <TableCell className="text-right">{r.days}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={copySchedule} variant="outline" className="min-h-11">
              Copy schedule
            </Button>
            <Button onClick={downloadCSV} variant="outline" className="min-h-11">
              Download CSV
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}