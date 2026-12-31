'use client'

// Teacher Timesheet — log teaching hours, prep, and meetings with start/end
// times. Computes daily/weekly totals, a running average, and a bar chart.
// All entries stay in this browser's local storage (kontivo-teacher-timesheet-v1)
// on this device; CSV export is generated locally.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Trash2, Download, Plus } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Entry {
  id: string
  date: string // YYYY-MM-DD
  subject: string
  activity: string
  start: string // HH:MM
  end: string // HH:MM
  hours: number
}

const DEFAULTS = {
  subject: 'Math',
  activity: 'Teaching',
}

const ACTIVITIES = ['Teaching', 'Prep', 'Meeting', 'Other']
const SUBJECTS = ['Math', 'English', 'Science', 'History', 'Art', 'PE', 'Music', 'Other']

const STORAGE_KEY = 'kontivo-teacher-timesheet-v1'
const ID_PATTERN = /^[\w-]+$/

function isHHMM(t: string): boolean {
  const m = /^(\d{2}):(\d{2})$/.exec(t)
  if (!m) return false
  return Number(m[1]) <= 23 && Number(m[2]) <= 59
}

function isRealDate(d: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(new Date(d).getTime())
}

// Read the timesheet back: every entry must carry a well-formed id, a real
// date, a subject and activity the tool knows, HH:MM start and end times,
// and a finite hour count between 0 and 24, or it is dropped; a book that is
// not an object with an entries array counts as absent.
function loadStored(): Entry[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.entries)) return null
    const seenIds = new Set<string>()
    const entries: Entry[] = []
    for (const v of e.entries) {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) continue
      const r = v as Record<string, unknown>
      if (typeof r.date !== 'string' || !isRealDate(r.date)) continue
      if (typeof r.subject !== 'string' || !SUBJECTS.includes(r.subject)) continue
      if (typeof r.activity !== 'string' || !ACTIVITIES.includes(r.activity)) continue
      if (typeof r.start !== 'string' || !isHHMM(r.start)) continue
      if (typeof r.end !== 'string' || !isHHMM(r.end)) continue
      if (typeof r.hours !== 'number' || !Number.isFinite(r.hours) || r.hours < 0 || r.hours > 24) continue
      const rawId = typeof r.id === 'string' && ID_PATTERN.test(r.id) ? r.id.slice(0, 64) : ''
      const id = rawId !== '' && !seenIds.has(rawId) ? rawId : crypto.randomUUID()
      seenIds.add(id)
      entries.push({ id, date: r.date, subject: r.subject, activity: r.activity, start: r.start, end: r.end, hours: r.hours })
    }
    return entries
  } catch {
    return null
  }
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

function durationHours(start: string, end: string): number {
  let diff = toMinutes(end) - toMinutes(start)
  if (diff < 0) diff += 24 * 60 // crossing midnight
  return diff / 60
}

export function TeacherTimesheetTool() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [settings, set] = useToolSettings('teacher-timesheet', DEFAULTS)
  const [loaded, setLoaded] = useState(false)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [start, setStart] = useState('08:00')
  const [end, setEnd] = useState('09:00')
  // Armed by the clear button: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty sheet.
  const skipSaveRef = useRef(false)

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and entries are only restored
  // when the key actually holds them.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setEntries(stored)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries }))
    } catch {
      /* storage full or blocked, the tab still works, it just won't persist */
    }
  }, [entries, loaded])

  const addEntry = useCallback(() => {
    if (!date || !start || !end) {
      toast.error('Fill in date, start, and end times.')
      return
    }
    const hours = durationHours(start, end)
    if (hours === 0) {
      toast.error('Start and end times must differ.')
      return
    }
    const entry: Entry = {
      id: crypto.randomUUID(),
      date,
      subject: settings.subject,
      activity: settings.activity,
      start,
      end,
      hours: Math.round(hours * 100) / 100,
    }
    setEntries([...entries, entry])
    toast.success('Entry added.')
  }, [date, start, end, settings, entries])

  const clearAll = useCallback(() => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked, the state still clears */
    }
    setEntries([])
  }, [])

  const deleteEntry = useCallback((id: string) => {
    setEntries(entries.filter((e) => e.id !== id))
  }, [entries])

  const totals = useMemo(() => {
    const perDay: Record<string, number> = {}
    let week = 0
    let total = 0
    const today = new Date()
    const weekStart = new Date(today)
    weekStart.setDate(today.getDate() - today.getDay())
    const weekStartISO = weekStart.toISOString().slice(0, 10)
    for (const e of entries) {
      total += e.hours
      perDay[e.date] = (perDay[e.date] || 0) + e.hours
      if (e.date >= weekStartISO) week += e.hours
    }
    const avg = entries.length ? total / entries.length : 0
    return { perDay, week: Math.round(week * 100) / 100, total: Math.round(total * 100) / 100, avg: Math.round(avg * 100) / 100 }
  }, [entries])

  const maxDay = useMemo(() => Math.max(1, ...Object.values(totals.perDay)), [totals.perDay])

  const exportCSV = useCallback(() => {
    if (!entries.length) {
      toast.error('No entries to export.')
      return
    }
    const header = 'Date,Subject,Activity,Start,End,Hours\n'
    const rows = entries
      .map((e) => `${e.date},${e.subject},${e.activity},${e.start},${e.end},${e.hours}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'teacher-timesheet.csv'
    a.click()
    URL.revokeObjectURL(url)
  }, [entries])

  const sortedDays = useMemo(() => Object.keys(totals.perDay).sort(), [totals.perDay])

  return (
    <div className="space-y-6">
      <PrivacyStrip detail="All entries are stored only in this browser's localStorage. Nothing is sent to any server." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="entry-date">Date</Label>
          <Input id="entry-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="entry-subject">Subject</Label>
          <Select value={settings.subject} onValueChange={(v) => set({ subject: v })}>
            <SelectTrigger id="entry-subject" className="min-h-11">
              <span>{settings.subject}</span>
            </SelectTrigger>
            <SelectContent>
              {SUBJECTS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="entry-activity">Activity</Label>
          <Select value={settings.activity} onValueChange={(v) => set({ activity: v })}>
            <SelectTrigger id="entry-activity" className="min-h-11">
              <span>{settings.activity}</span>
            </SelectTrigger>
            <SelectContent>
              {ACTIVITIES.map((a) => (
                <SelectItem key={a} value={a}>{a}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="entry-start">Start time</Label>
          <Input id="entry-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="entry-end">End time</Label>
          <Input id="entry-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="min-h-11" />
        </div>
        <div className="flex items-end">
          <Button onClick={addEntry} className="min-h-11 w-full">
            <Plus className="mr-2 h-4 w-4" /> Add entry
          </Button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">This week</p>
          <p className="text-2xl font-bold">{totals.week} h</p>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">All time</p>
          <p className="text-2xl font-bold">{totals.total} h</p>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <p className="text-sm text-muted-foreground">Average per entry</p>
          <p className="text-2xl font-bold">{totals.avg} h</p>
        </div>
      </div>
      <div className="rounded-lg border bg-background p-4">
        <h3 className="mb-3 font-semibold">Hours per day</h3>
        {sortedDays.length === 0 ? (
          <p className="text-sm text-muted-foreground">No entries yet. Add your first block above.</p>
        ) : (
          <div className="flex h-40 items-end gap-2 overflow-x-auto">
            {sortedDays.map((d) => (
              <div key={d} className="flex min-w-8 flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t bg-primary"
                  style={{ height: `${(totals.perDay[d] / maxDay) * 100}%`, minHeight: '4px' }}
                />
                <span className="text-xs text-muted-foreground">{d.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold">Entries ({entries.length})</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={exportCSV}>
              <Download className="mr-2 h-4 w-4" /> CSV
            </Button>
            <TwoStepClear question="Clear all timesheet entries?" onErase={clearAll} />
          </div>
        </div>
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries logged yet.</p>
          ) : (
            entries.slice().reverse().map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-md border bg-background p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{e.date} — {e.subject} ({e.activity})</p>
                  <p className="text-sm text-muted-foreground">{e.start}–{e.end} · {e.hours} h</p>
                </div>
                <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => deleteEntry(e.id)} aria-label={`Delete entry for ${e.date}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}