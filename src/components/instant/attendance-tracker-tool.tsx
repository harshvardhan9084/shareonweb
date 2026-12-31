'use client'

// Attendance Tracker — keep a student roster, mark daily attendance, and
// watch trends. All data lives in browser local storage; nothing is sent
// anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob, safeFilename } from '@/lib/download'

const DEFAULTS = {
  students: ['Ava', 'Liam', 'Mia'] as string[],
  records: {} as Record<string, Record<string, boolean>>,
}

export function AttendanceTrackerTool() {
  const [settings, set] = useToolSettings('attendance-tracker', DEFAULTS)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [newStudent, setNewStudent] = useState('')

  const students = settings.students
  const records = settings.records
  const dayRecord = useMemo(() => records[date] ?? {}, [records, date])

  const presentCount = useMemo(() => Object.values(dayRecord).filter(Boolean).length, [dayRecord])
  const absentCount = students.length - presentCount
  const percentage = students.length ? Math.round((presentCount / students.length) * 100) : 0

  const toggleStudent = useCallback((name: string) => {
    set({ records: { ...records, [date]: { ...dayRecord, [name]: !dayRecord[name] } } })
  }, [records, dayRecord, date, set])

  const addStudent = useCallback(() => {
    const name = newStudent.trim()
    if (!name) {
      toast.error('Enter a name first.')
      return
    }
    if (students.includes(name)) {
      toast.error('That student is already on the roster.')
      return
    }
    set({ students: [...students, name] })
    setNewStudent('')
    toast.success(`${name} added to roster.`)
  }, [newStudent, students, set])

  const removeStudent = useCallback((name: string) => {
    const nextRecords = Object.fromEntries(
      Object.entries(records).map(([d, r]) => {
        const copy = { ...r }
        delete copy[name]
        return [d, copy]
      }),
    )
    set({ students: students.filter((s) => s !== name), records: nextRecords })
    toast.success(`${name} removed.`)
  }, [students, records, set])

  const exportCsv = useCallback(() => {
    const header = ['Student', 'Status']
    const rows = students.map((s) => [s, dayRecord[s] ? 'Present' : 'Absent'])
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${c}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, safeFilename(`attendance-${date}.csv`))
  }, [students, dayRecord, date])

  const chartData = useMemo(() => {
    return Object.keys(records)
      .sort()
      .map((d) => {
        const r = records[d]
        const present = Object.values(r).filter(Boolean).length
        const total = students.length
        return { date: d, pct: total ? Math.round((present / total) * 100) : 0 }
      })
  }, [records, students.length])

  const maxPct = Math.max(100, ...chartData.map((d) => d.pct))

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="Your roster and attendance stay in this browser. Nothing is uploaded." />

      <div className="space-y-2">
        <Label htmlFor="date">Date</Label>
        <Input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="min-h-11"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-2xl font-bold">{presentCount}</div>
          <div className="text-sm text-muted-foreground">Present</div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-2xl font-bold">{absentCount}</div>
          <div className="text-sm text-muted-foreground">Absent</div>
        </div>
        <div className="rounded-lg border bg-card p-4 text-center">
          <div className="text-2xl font-bold">{percentage}%</div>
          <div className="text-sm text-muted-foreground">Rate</div>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Roster</Label>
        <div className="flex gap-2">
          <Input
            value={newStudent}
            onChange={(e) => setNewStudent(e.target.value)}
            placeholder="Student name"
            className="min-h-11 flex-1"
            onKeyDown={(e) => {
              if (e.key === 'Enter') addStudent()
            }}
          />
          <Button onClick={addStudent} className="min-h-11">Add</Button>
        </div>
        <div className="space-y-2">
          {students.length === 0 ? (
            <p className="text-sm text-muted-foreground">No students yet. Add one above.</p>
          ) : (
            students.map((name) => (
              <div key={name} className="flex items-center justify-between rounded-md border p-3">
                <label className="flex flex-1 items-center gap-3 text-sm">
                  <Checkbox
                    checked={!!dayRecord[name]}
                    onCheckedChange={() => toggleStudent(name)}
                    className="h-5 w-5"
                  />
                  <span>{name}</span>
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 text-muted-foreground hover:text-destructive"
                  onClick={() => removeStudent(name)}
                >
                  Remove
                </Button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Trend</Label>
        <div className="rounded-lg border bg-card p-4">
          {chartData.length === 0 ? (
            <p className="text-sm text-muted-foreground">No records yet. Mark a day to start the trend.</p>
          ) : (
            <div className="flex h-32 items-end gap-1">
              {chartData.map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                  <div className="w-full rounded-t bg-primary" style={{ height: `${(d.pct / maxPct) * 100}%` }} />
                  <span className="text-[10px] text-muted-foreground">{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={exportCsv} className="min-h-11">Export CSV</Button>
        <TwoStepClear
          question="Clear all attendance data?"
          onErase={() => set({ students: [], records: {} })}
        />
      </div>
    </div>
  )
}