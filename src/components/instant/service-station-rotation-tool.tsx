'use client'

// Service Station Rotation — builds a fair weekly roster for restaurant front-of-house
// staff. Everything runs in the browser: no network, no upload.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectContent, SelectItem } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { DownloadAllButton, PrivacyStrip, safeFilename, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { days: 5, slots: 3 }

const ROLES = ['host', 'waiter', 'bus'] as const
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

type Staff = { name: string; role: (typeof ROLES)[number] }
type Assignment = { staff: string; role: (typeof ROLES)[number]; day: number; slot: number }

interface RosterResult {
  assignments: Assignment[]
  conflicts: string[]
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function buildRoster(staff: Staff[], days: number, slots: number): RosterResult {
  const totalShifts = days * slots
  const output: Assignment[] = []
  const conflicts: string[] = []
  const staffByRole = ROLES.map((r) => staff.filter((s) => s.role === r))
  const pairCount = new Map<string, number>()
  const weekendLoad = new Map<string, number>()
  const weekdayLoad = new Map<string, number>()

  for (let d = 0; d < days; d++) {
    const isWeekend = d >= 4
    for (let s = 0; s < slots; s++) {
      const role = ROLES[s % ROLES.length]
      const pool = staffByRole[ROLES.indexOf(role)]
      if (pool.length === 0) {
        conflicts.push(`${DAY_NAMES[d]} slot ${s + 1}: no staff with role ${role}`)
        continue
      }
      const sorted = [...pool].sort((a, b) => {
        const loadA = isWeekend ? (weekendLoad.get(a.name) ?? 0) : (weekdayLoad.get(a.name) ?? 0)
        const loadB = isWeekend ? (weekendLoad.get(b.name) ?? 0) : (weekdayLoad.get(b.name) ?? 0)
        return loadA - loadB
      })
      const candidates = shuffle(sorted)
      let chosen = candidates[0]
      for (const c of candidates) {
        const prev = output.filter((o) => o.day === d && o.slot === s - 1 && o.staff === c.name)
        if (prev.length === 0) {
          chosen = c
          break
        }
      }
      if (isWeekend) weekendLoad.set(chosen.name, (weekendLoad.get(chosen.name) ?? 0) + 1)
      else weekdayLoad.set(chosen.name, (weekdayLoad.get(chosen.name) ?? 0) + 1)
      output.push({ staff: chosen.name, role, day: d, slot: s })

      const prev = output.find((o) => o.day === d && o.slot === s - 1)
      if (prev && prev.staff !== chosen.name) {
        const key = [prev.staff, chosen.name].sort().join('|')
        const count = pairCount.get(key) ?? 0
        if (count > 0) {
          conflicts.push(`${DAY_NAMES[d]} slot ${s}: ${prev.staff} & ${chosen.name} paired again`)
        }
        pairCount.set(key, count + 1)
      }
    }
  }

  return { assignments: output, conflicts }
}

function toCSV(assignments: Assignment[], days: number, slots: number): string {
  const rows: string[][] = []
  rows.push(['Day', ...Array.from({ length: slots }, (_, i) => `Slot ${i + 1}`)])
  for (let d = 0; d < days; d++) {
    const row = [DAY_NAMES[d]]
    for (let s = 0; s < slots; s++) {
      const a = assignments.find((x) => x.day === d && x.slot === s)
      row.push(a ? `${a.staff} (${a.role})` : '')
    }
    rows.push(row)
  }
  return rows.map((r) => r.join(',')).join('\n')
}

function toPrintable(assignments: Assignment[], days: number, slots: number): string {
  let html = `<div style="font-family:system-ui;padding:20px"><h2>Weekly Roster</h2><table style="border-collapse:collapse;width:100%">`
  html += `<tr><th style="border:1px solid #ccc;padding:8px;text-align:left">Day</th>`
  for (let s = 0; s < slots; s++) html += `<th style="border:1px solid #ccc;padding:8px">Slot ${s + 1}</th>`
  html += '</tr>'
  for (let d = 0; d < days; d++) {
    html += `<tr><td style="border:1px solid #ccc;padding:8px;font-weight:600">${DAY_NAMES[d]}</td>`
    for (let s = 0; s < slots; s++) {
      const a = assignments.find((x) => x.day === d && x.slot === s)
      html += `<td style="border:1px solid #ccc;padding:8px">${a ? `${a.staff} (${a.role})` : '—'}</td>`
    }
    html += '</tr>'
  }
  html += '</table></div>'
  return html
}

export function ServiceStationRotationTool() {
  const [settings, set] = useToolSettings('service-station-rotation', DEFAULTS)
  const [staffInput, setStaffInput] = useState('')
  const [staff, setStaff] = useState<Staff[]>([])

  const parseStaff = useCallback(() => {
    const lines = staffInput.split('\n').map((l) => l.trim()).filter(Boolean)
    const parsed: Staff[] = []
    for (const line of lines) {
      const parts = line.split(',').map((p) => p.trim())
      if (parts.length < 1 || !parts[0]) continue
      const role = (parts[1] || 'waiter').toLowerCase()
      if (!ROLES.includes(role as (typeof ROLES)[number])) {
        toast.error(`${parts[0]}: unknown role "${role}" (use host, waiter, or bus)`)
        continue
      }
      parsed.push({ name: parts[0], role: role as Staff['role'] })
    }
    if (parsed.length === 0) {
      toast.error('Add at least one staff member — one name per line, role after a comma.')
      return
    }
    setStaff(parsed)
    setStaffInput('')
    toast.success(`Added ${parsed.length} staff member${parsed.length > 1 ? 's' : ''}.`)
  }, [staffInput])

  const result = useMemo(() => buildRoster(staff, settings.days, settings.slots), [staff, settings.days, settings.slots])

  const handleReshuffle = useCallback(() => {
    setStaff((prev) => [...prev])
  }, [])

  const handleDownloadCSV = useCallback(() => {
    const csv = toCSV(result.assignments, settings.days, settings.slots)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename('service-station-roster.csv'))
  }, [result, settings.days, settings.slots])

  const handleDownloadPrintable = useCallback(() => {
    const html = toPrintable(result.assignments, settings.days, settings.slots)
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, safeFilename('service-station-roster.html'))
  }, [result, settings.days, settings.slots])

  const handleCopyCSV = useCallback(() => {
    copyWithFeedback(toCSV(result.assignments, settings.days, settings.slots))
  }, [result, settings.days, settings.slots])

  const files = useMemo(() => {
    const csv = new Blob([toCSV(result.assignments, settings.days, settings.slots)], { type: 'text/csv' })
    const html = new Blob([toPrintable(result.assignments, settings.days, settings.slots)], { type: 'text/html' })
    return [
      { name: 'roster.csv', blob: csv },
      { name: 'roster.html', blob: html },
    ]
  }, [result, settings.days, settings.slots])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Everything runs in this tab. Staff names and schedules never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="staff-list">Staff — one per line, role after comma (host, waiter, bus)</Label>
        <textarea
          id="staff-list"
          className="min-h-24 w-full rounded-md border border-border bg-background p-3 text-sm"
          placeholder="Alex, waiter\nSam, host\nJordan, bus"
          value={staffInput}
          onChange={(e) => setStaffInput(e.target.value)}
        />
        <Button onClick={parseStaff} className="min-h-11">Add Staff</Button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="days-select">Days</Label>
          <Select value={String(settings.days)} onValueChange={(v) => set({ days: parseInt(v) })}>
            <SelectTrigger id="days-select" className="min-h-11">
              <span>{settings.days} days</span>
            </SelectTrigger>
            <SelectContent>
              {[5, 6, 7].map((d) => (
                <SelectItem key={d} value={String(d)}>{d} days</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="slots-select">Shift Slots</Label>
          <Select value={String(settings.slots)} onValueChange={(v) => set({ slots: parseInt(v) })}>
            <SelectTrigger id="slots-select" className="min-h-11">
              <span>{settings.slots} slots</span>
            </SelectTrigger>
            <SelectContent>
              {[2, 3, 4].map((s) => (
                <SelectItem key={s} value={String(s)}>{s} slots</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {staff.length > 0 && (
        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Roster</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleReshuffle}>Reshuffle</Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopyCSV}>Copy CSV</Button>
              </div>
            </div>

            {result.conflicts.length > 0 && (
              <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs font-semibold text-amber-700">Conflicts flagged:</p>
                {result.conflicts.map((c, i) => (
                  <p key={i} className="text-xs text-amber-700">• {c}</p>
                ))}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-medium">Day</th>
                    {Array.from({ length: settings.slots }, (_, i) => (
                      <th key={i} className="py-2 pr-4 text-left font-medium">Slot {i + 1}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: settings.days }, (_, d) => (
                    <tr key={d} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{DAY_NAMES[d]}</td>
                      {Array.from({ length: settings.slots }, (_, s) => {
                        const a = result.assignments.find((x) => x.day === d && x.slot === s)
                        return (
                          <td key={s} className="py-2 pr-4">
                            {a ? (
                              <span className="flex items-center gap-2">
                                {a.staff}
                                <Badge variant="secondary" className="text-xs">{a.role}</Badge>
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Separator />

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" onClick={handleDownloadCSV}>Download CSV</Button>
              <Button variant="outline" className="min-h-11" onClick={handleDownloadPrintable}>Printable View</Button>
              <DownloadAllButton files={files} archiveName="service-station-roster.zip" />
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
