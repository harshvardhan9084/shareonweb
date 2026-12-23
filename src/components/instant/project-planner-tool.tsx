'use client'

// Project Planner — a zero-upload Gantt. Tasks carry a name, dates, progress
// and one of five bar colors; the timeline computes the global span and
// switches its header cells to fit it (day cells ≤ 45 days, ISO week cells
// ≤ 200, month cells beyond — and it prints which mode it picked). Bars are
// positioned purely by left/width percentages derived from the dates, and
// there is no drag editing on purpose: a drag handle that silently drops
// data is worse than a click, so clicking a bar scrolls to and focuses that
// task's editor row. The plan persists in this browser's localStorage under
// kontivo-project-v1 — no account, no sync, no server.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Plus, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { PrivacyStrip, downloadBlob, localYMD, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

interface Task {
  id: string
  name: string
  start: string // yyyy-mm-dd, the input[type=date] shape
  end: string
  progress: number // 0-100
  color: ColorKey
}

type ColorKey = 'amber' | 'rose' | 'teal' | 'violet' | 'green'

const STORAGE_KEY = 'kontivo-project-v1'
const MAX_TASKS = 40

const COLORS: ColorKey[] = ['amber', 'rose', 'teal', 'violet', 'green']
const COLOR_LABEL: Record<ColorKey, string> = {
  amber: 'Amber',
  rose: 'Rose',
  teal: 'Teal',
  violet: 'Violet',
  green: 'Green',
}
// Static class strings, never interpolated — Tailwind's compiler only keeps
// class names it can see whole.
const BAR_FILL: Record<ColorKey, string> = {
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  teal: 'bg-teal-500',
  violet: 'bg-violet-500',
  green: 'bg-green-500',
}
const BAR_TEXT: Record<ColorKey, string> = {
  amber: 'text-amber-950',
  rose: 'text-rose-950',
  teal: 'text-teal-950',
  violet: 'text-violet-950',
  green: 'text-green-950',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

type CellMode = 'day' | 'week' | 'month'

interface HeaderCell {
  left: number // % across the span
  width: number // %
  label: string
  sub?: string
}

interface Span {
  start: Date
  end: Date
  days: number // inclusive: the last day is a real column the bars cover
}

/** yyyy-mm-dd → a Date at LOCAL midnight, built from the parts. Never
 *  new Date(string) — that ISO-parses into UTC and drifts a day in UTC±
 *  zones (the same trap localYMD exists to prevent). Returns null for
 *  anything that isn't a real calendar date; 2024-02-31 fails the
 *  round-trip check. */
function ymdToDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2]) - 1
  const d = Number(m[3])
  const dt = new Date(y, mo, d)
  return dt.getFullYear() === y && dt.getMonth() === mo && dt.getDate() === d ? dt : null
}

function midnightNow(): Date {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  x.setDate(x.getDate() + n)
  return x
}

/** Whole days from a to b (b − a); both at local midnight. */
function dayDiff(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000)
}

function fmtYMD(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** ISO 8601 week number: weeks start Monday, week 1 holds the year's first
 *  Thursday. Walk to this week's Thursday and count from week 1's. */
function isoWeek(d: Date): number {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 3)
  const week1 = new Date(t.getFullYear(), 0, 4)
  week1.setDate(week1.getDate() - ((week1.getDay() + 6) % 7) + 3)
  return 1 + Math.round((t.getTime() - week1.getTime()) / (7 * 86400000))
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Bar geometry as percentages of the span. A same-day task gets one day's
 *  width — the grid counts both endpoints. */
function barGeom(t: Task, span: Span): { left: number; width: number } | null {
  const s = ymdToDate(t.start)
  const e = ymdToDate(t.end)
  if (!s || !e) return null
  return {
    left: (dayDiff(span.start, s) / span.days) * 100,
    width: ((dayDiff(s, e) + 1) / span.days) * 100,
  }
}

function taskDays(t: Task): string {
  const s = ymdToDate(t.start)
  const e = ymdToDate(t.end)
  if (!s || !e) return ''
  const d = dayDiff(s, e) + 1
  return `${d} day${d === 1 ? '' : 's'}`
}

/** The one shape check for both the localStorage payload and imported JSON.
 *  Returns normalized tasks, or the refusal reason — the reason is always
 *  named, never a bare failure. */
function validateTasks(parsed: unknown): Task[] | string {
  if (typeof parsed !== 'object' || parsed === null) return 'the file has no tasks array'
  const tasks = (parsed as { tasks?: unknown }).tasks
  if (!Array.isArray(tasks)) return 'the file has no tasks array'
  if (tasks.length > MAX_TASKS) return `the file holds ${tasks.length} tasks — the planner caps at ${MAX_TASKS}`
  const out: Task[] = []
  for (let i = 0; i < tasks.length; i++) {
    const e = tasks[i] as Record<string, unknown>
    const label = `task ${i + 1}`
    if (typeof e !== 'object' || e === null) return `${label} in the file is not a task object`
    const name = typeof e.name === 'string' ? e.name.trim() : ''
    if (!name) return `${label} has no name`
    if (typeof e.start !== 'string' || ymdToDate(e.start) === null) return `${label} (${name}) has an unreadable start date`
    if (typeof e.end !== 'string' || ymdToDate(e.end) === null) return `${label} (${name}) has an unreadable end date`
    if (e.end < e.start) return `${label} (${name}) ends before it starts`
    if (typeof e.progress !== 'number' || !Number.isFinite(e.progress)) return `${label} (${name}) has a progress that is not a number`
    if (!COLORS.includes(e.color as ColorKey)) {
      return `${label} (${name}) has a color the planner doesn't know — use one of ${COLORS.join(', ')}`
    }
    out.push({
      id: uid(),
      name: name.slice(0, 120),
      start: e.start,
      end: e.end,
      progress: Math.min(100, Math.max(0, Math.round(e.progress))),
      color: e.color as ColorKey,
    })
  }
  return out
}

/** CSV cell: quote when the value holds a comma, a quote or a newline, and
 *  double the quotes — the RFC 4180 escape, nothing cleverer. */
function csvCell(v: string | number): string {
  const s = String(v)
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s
}

/** The sample: a six-task website launch spanning ~5 weeks around today.
 *  Dates are computed from the device clock at click time so the today
 *  marker always lands inside the plan — a build-day-baked sample would
 *  drift out of range the moment the page went stale. */
function sampleTasks(): Task[] {
  const t0 = midnightNow()
  const rel = (n: number) => localYMD(addDays(t0, n))
  const mk = (name: string, s: number, e: number, progress: number, color: ColorKey): Task => ({
    id: uid(),
    name,
    start: rel(s),
    end: rel(e),
    progress,
    color,
  })
  return [
    mk('Kickoff, brief and success metrics', -10, -6, 100, 'teal'),
    mk('Sitemap, copy and content pass', -6, 1, 65, 'amber'),
    mk('Visual design and page layouts', -4, 8, 40, 'violet'),
    mk('Front-end build and CMS wiring', 1, 15, 15, 'green'),
    mk('QA, accessibility and speed pass', 12, 20, 0, 'rose'),
    mk('Launch, redirects and announcement', 21, 24, 0, 'amber'),
  ]
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right text-sm tabular-nums">{value}</dd>
    </div>
  )
}

export function ProjectPlannerTool() {
  // SSR honesty: the first render (server and client) is an empty planner.
  // The saved plan and the device clock both arrive after mount, in one
  // deferred effect, so nothing clock-shaped is baked into the static HTML.
  const [tasks, setTasks] = useState<Task[]>([])
  const [loaded, setLoaded] = useState(false)
  const [today, setToday] = useState<Date | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [importNote, setImportNote] = useState<string | null>(null)
  const [highlight, setHighlight] = useState<string | null>(null)

  // add-task form; the dates stay empty until mount fills them from the clock
  const [addName, setAddName] = useState('')
  const [addStart, setAddStart] = useState('')
  const [addEnd, setAddEnd] = useState('')

  const rowRefs = useRef(new Map<string, HTMLDivElement>())
  const nameRef = useRef<HTMLInputElement>(null)

  // Load once after mount, via the house deferred probe: a render-time
  // localStorage read would be fine client-side but the empty first render
  // is what keeps SSR and hydration identical.
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const v = validateTasks(JSON.parse(raw) as unknown)
          if (Array.isArray(v)) setTasks(v)
        }
      } catch {
        /* corrupt JSON or blocked storage — start empty rather than guess */
      }
      const t0 = midnightNow()
      setToday(t0)
      setAddStart(localYMD(t0))
      setAddEnd(localYMD(addDays(t0, 2)))
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Save on every change once the load has landed. The loaded guard is what
  // keeps the pre-mount empty state from wiping the stored plan.
  useEffect(() => {
    if (!loaded) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [tasks, loaded])

  // The global span: min start → max end across all tasks. Plain Date
  // arithmetic at local midnight throughout.
  const span = useMemo<Span | null>(() => {
    let min: Date | null = null
    let max: Date | null = null
    for (const t of tasks) {
      const s = ymdToDate(t.start)
      const e = ymdToDate(t.end)
      if (!s || !e) continue
      if (!min || s.getTime() < min.getTime()) min = s
      if (!max || e.getTime() > max.getTime()) max = e
    }
    if (!min || !max) return null
    return { start: min, end: max, days: dayDiff(min, max) + 1 }
  }, [tasks])

  // Header cells switch by span size and the mode is printed above the grid:
  // day cells ≤ 45 days, ISO week cells ≤ 200, month cells beyond.
  const header = useMemo<{ mode: CellMode; cells: HeaderCell[] } | null>(() => {
    if (!span) return null
    const { start, end, days } = span
    const mode: CellMode = days <= 45 ? 'day' : days <= 200 ? 'week' : 'month'
    const cells: HeaderCell[] = []
    if (mode === 'day') {
      for (let i = 0; i < days; i++) {
        const d = addDays(start, i)
        cells.push({ left: (i / days) * 100, width: 100 / days, label: String(d.getDate()), sub: 'SMTWTFS'[d.getDay()] })
      }
    } else if (mode === 'week') {
      // ISO weeks start Monday; the first cell opens on the Monday on or
      // before the span, and the last is clipped at the span's end.
      const first = addDays(start, -((start.getDay() + 6) % 7))
      for (let d = new Date(first); d.getTime() <= end.getTime(); d = addDays(d, 7)) {
        const from = d.getTime() < start.getTime() ? start : d
        const to = new Date(Math.min(addDays(d, 6).getTime(), end.getTime()))
        const covered = dayDiff(from, to) + 1
        cells.push({
          left: (dayDiff(start, from) / days) * 100,
          width: (covered / days) * 100,
          label: `W${isoWeek(d)} · ${d.getDate()} ${MONTHS[d.getMonth()]}`,
        })
      }
    } else {
      const count = (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1
      for (let i = 0; i < count; i++) {
        const y = start.getFullYear() + Math.floor((start.getMonth() + i) / 12)
        const m = (start.getMonth() + i) % 12
        const cellStart = i === 0 ? start : new Date(y, m, 1)
        const cellEnd = i === count - 1 ? end : addDays(new Date(y, m + 1, 1), -1)
        const covered = dayDiff(cellStart, cellEnd) + 1
        cells.push({
          left: (dayDiff(start, cellStart) / days) * 100,
          width: (covered / days) * 100,
          label: `${MONTHS[m]} ${y}`,
        })
      }
    }
    return { mode, cells }
  }, [span])

  // Today as a percentage across the span — null when today sits outside it.
  const todayPct = useMemo<number | null>(() => {
    if (!span || !today) return null
    if (today.getTime() < span.start.getTime() || today.getTime() > span.end.getTime()) return null
    return (dayDiff(span.start, today) / span.days) * 100
  }, [span, today])

  const stats = useMemo(() => {
    if (tasks.length === 0) return null
    const done = tasks.filter((t) => t.progress === 100).length
    const avg = Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
    const overdue = today ? tasks.filter((t) => t.progress < 100 && t.end < localYMD(today)).length : 0
    const longest = tasks.reduce((a, t) => (t.name.length > a.length ? t.name : a), '')
    return { done, avg, overdue, longest, longestLen: longest.length }
  }, [tasks, today])

  function addTask() {
    const name = addName.trim()
    if (!name) return
    if (tasks.length >= MAX_TASKS) {
      setNotice(`the planner caps at ${MAX_TASKS} tasks — delete one to make room`)
      return
    }
    if (!addStart || ymdToDate(addStart) === null) {
      setNotice('a task needs a start date — pick one and add again')
      return
    }
    if (addEnd && addEnd < addStart) {
      setNotice(`"${name}" was not added: the end date is before the start date`)
      return
    }
    setTasks((cur) => [
      ...cur,
      { id: uid(), name: name.slice(0, 120), start: addStart, end: addEnd || addStart, progress: 0, color: 'teal' },
    ])
    setAddName('')
    setNotice(null)
    nameRef.current?.focus()
  }

  function updateTask(id: string, patch: Partial<Task>) {
    setTasks((cur) => cur.map((t) => (t.id === id ? { ...t, ...patch } : t)))
    setNotice(null)
  }

  function setTaskStart(task: Task, value: string) {
    if (!value || ymdToDate(value) === null) return // a cleared input just reverts — a plan needs both dates
    if (value > task.end) {
      // Start moved past the end: clamp the end forward rather than refuse —
      // the person is clearly rescheduling, and an inverted range would
      // render as a negative-width bar.
      updateTask(task.id, { start: value, end: value })
      setNotice(`"${task.name}": the start moved past the end — the end was clamped to the new start`)
      return
    }
    updateTask(task.id, { start: value })
  }

  function setTaskEnd(task: Task, value: string) {
    if (!value || ymdToDate(value) === null) return
    if (value < task.start) {
      setNotice(`"${task.name}": the end date is before the start date — the change was refused`)
      return
    }
    updateTask(task.id, { end: value })
  }

  function removeTask(id: string) {
    setTasks((cur) => cur.filter((t) => t.id !== id))
    rowRefs.current.delete(id)
  }

  // The honest no-drag alternative: a bar click walks to the editor row,
  // scrolls it into view and focuses its name input.
  function focusTask(id: string) {
    const row = rowRefs.current.get(id)
    if (!row) return
    row.scrollIntoView({ behavior: 'smooth', block: 'center' })
    row.querySelector<HTMLInputElement>('input[data-task-name]')?.focus({ preventScroll: true })
    setHighlight(id)
    window.setTimeout(() => setHighlight((cur) => (cur === id ? null : cur)), 1800)
  }

  function loadSample() {
    setTasks(sampleTasks())
    setNotice('Sample loaded — it replaced whatever was here before; edit it, or delete everything to start clean.')
    setImportNote(null)
  }

  // One wipe, two names: it clears the plan AND removes the saved copy.
  function wipe() {
    setTasks([])
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* a blocked store still leaves the tab working */
    }
    setNotice('Everything cleared — state and the saved copy in this browser are both gone.')
    setImportNote(null)
  }

  function exportCSV() {
    const rows = [
      'name,start,end,progress,color',
      ...tasks.map((t) => [t.name, t.start, t.end, t.progress, t.color].map(csvCell).join(',')),
    ]
    downloadBlob(new Blob([rows.join('\n')], { type: 'text/csv' }), 'project-plan.csv')
  }

  function exportJSON() {
    downloadBlob(new Blob([JSON.stringify({ tasks }, null, 2)], { type: 'application/json' }), 'project-plan.json')
  }

  function refuseImport(reason: string) {
    setImportNote(`Import refused — ${reason}.`)
    toast.error(`Import refused — ${reason}`)
  }

  async function handleImportFile(files: File[]) {
    const file = files[0]
    if (!file) return
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      refuseImport("the file isn't valid JSON — it didn't parse")
      return
    }
    const result = validateTasks(parsed)
    if (typeof result === 'string') {
      refuseImport(result)
      return
    }
    const ok = window.confirm(
      tasks.length === 0
        ? `Import ${result.length} task${result.length === 1 ? '' : 's'} into the empty planner?`
        : `Import replaces the current plan — swap these ${tasks.length} task${tasks.length === 1 ? '' : 's'} for the ${result.length} in the file?`,
    )
    if (!ok) {
      setImportNote('Import cancelled — nothing changed.')
      return
    }
    setTasks(result)
    setImportNote(`Imported ${result.length} task${result.length === 1 ? '' : 's'} — the previous plan was replaced.`)
    setNotice(null)
  }

  const { pick, input: importInput } = useFilePick('application/json,.json', false, false, (files) => {
    void handleImportFile(files)
  })

  const modeLine =
    header &&
    (header.mode === 'day'
      ? `day cells — ${header.cells.length} columns, one per day`
      : header.mode === 'week'
        ? `week cells — ${header.cells.length} ISO weeks (Mondays)`
        : `month cells — ${header.cells.length} months`)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
            Fill a sample
          </Button>
          {tasks.length > 0 && (
            <TwoStepClear
              question="Clear everything — delete every task and the saved copy in this browser?"
              confirmLabel="Delete"
              onErase={wipe}
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Delete everything
                </>
              }
            />
          )}
        </div>
        <p className="text-xs tabular-nums text-muted-foreground">
          {tasks.length} / {MAX_TASKS} tasks
        </p>
      </div>

      {notice && (
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-amber-600" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      <div data-testid="planner-task-form" className="space-y-2.5">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Add a task</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Input
              ref={nameRef}
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTask()
              }}
              placeholder="Task name — e.g. Draft the launch post"
              aria-label="New task name"
              className="min-w-[200px] flex-1"
            />
            <Input
              type="date"
              value={addStart}
              onChange={(e) => setAddStart(e.target.value)}
              aria-label="New task start date"
              className="w-[150px]"
            />
            <Input
              type="date"
              value={addEnd}
              min={addStart || undefined}
              onChange={(e) => setAddEnd(e.target.value)}
              aria-label="New task end date"
              className="w-[150px]"
            />
            <Button type="button" onClick={addTask} disabled={!addName.trim()}>
              <Plus className="size-4" aria-hidden="true" /> Add
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Dates are plain yyyy-mm-dd; a task may start and end the same day. End-before-start is refused by name, and
            moving a start past its end pulls the end forward to match.
          </p>
        </div>

        {tasks.map((t) => (
          <div
            key={t.id}
            ref={(el) => {
              if (el) rowRefs.current.set(t.id, el)
              else rowRefs.current.delete(t.id)
            }}
            className={cn('rounded-xl border bg-card p-3.5', highlight === t.id && 'border-primary/60 bg-primary/5')}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Input
                data-task-name
                value={t.name}
                onChange={(e) => updateTask(t.id, { name: e.target.value })}
                aria-label={`Task name: ${t.name}`}
                className="min-w-[180px] flex-1"
              />
              <Input
                type="date"
                value={t.start}
                onChange={(e) => setTaskStart(t, e.target.value)}
                aria-label={`${t.name} — start date`}
                className="w-[150px]"
              />
              <Input
                type="date"
                value={t.end}
                min={t.start}
                onChange={(e) => setTaskEnd(t, e.target.value)}
                aria-label={`${t.name} — end date`}
                className="w-[150px]"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => removeTask(t.id)}
                aria-label={`Delete task ${t.name}`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-2">
                <Slider
                  value={[t.progress]}
                  onValueChange={(v) => {
                    const next = v[0]
                    if (next !== undefined) updateTask(t.id, { progress: Math.min(100, Math.max(0, Math.round(next))) })
                  }}
                  aria-label={`${t.name} — progress`}
                  className="w-36"
                />
                <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{t.progress}%</span>
              </div>
              <div className="flex items-center gap-1.5" role="group" aria-label={`${t.name} — bar color`}>
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={t.color === c}
                    aria-label={`Bar color: ${COLOR_LABEL[c]}`}
                    title={COLOR_LABEL[c]}
                    onClick={() => updateTask(t.id, { color: c })}
                    className={cn(
                      'size-5 rounded-full border transition-transform',
                      BAR_FILL[c],
                      t.color === c ? 'scale-110 border-foreground/70' : 'border-transparent hover:scale-105',
                    )}
                  />
                ))}
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">
                {t.start} → {t.end} · {taskDays(t)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="planner-gantt">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Timeline</p>
          {span && modeLine && (
            <p className="text-xs text-muted-foreground">
              {modeLine} · {fmtYMD(span.start)} → {fmtYMD(span.end)}
            </p>
          )}
        </div>
        {!span || !header ? (
          <p className="mt-3 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No tasks yet — add one above or fill the sample, and the timeline draws itself here.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto pb-1">
            <div className="relative min-w-[560px]">
              <div className="relative h-9">
                {header.cells.map((c, i) => (
                  <div
                    key={i}
                    className="absolute inset-y-0 overflow-hidden border-l border-border/60 pl-1 text-[10px] leading-9 whitespace-nowrap text-muted-foreground"
                    style={{ left: `${c.left}%`, width: `${c.width}%` }}
                  >
                    {c.sub ? (
                      <span className="flex h-full flex-col justify-center leading-tight">
                        <span className="text-[9px] text-muted-foreground/70">{c.sub}</span>
                        <span>{c.label}</span>
                      </span>
                    ) : (
                      c.label
                    )}
                  </div>
                ))}
              </div>
              <div className="relative">
                {tasks.map((t) => {
                  const geom = barGeom(t, span)
                  if (!geom) return null
                  // The name rides inside the bar when the bar is wide
                  // enough (or sits against the right edge), beside it when
                  // the bar is too thin to hold text.
                  const inside = geom.width >= 16 || geom.left + geom.width > 78
                  return (
                    <div key={t.id} className="relative h-10 border-t border-border/50 last:border-b">
                      <button
                        type="button"
                        onClick={() => focusTask(t.id)}
                        aria-label={`Open the editor row for ${t.name}`}
                        title={`${t.name}: ${t.start} → ${t.end}, ${t.progress}% done — click to edit`}
                        className="absolute top-1.5 h-7 rounded-md border border-border/70 bg-muted/70 text-left hover:bg-muted"
                        style={{ left: `${geom.left}%`, width: `${geom.width}%` }}
                      >
                        <span
                          aria-hidden="true"
                          className={cn('absolute inset-y-0 left-0 rounded-[5px]', BAR_FILL[t.color])}
                          style={{ width: `${t.progress}%` }}
                        />
                        {inside && (
                          <span className="absolute inset-0 flex items-center overflow-hidden px-2">
                            <span className={cn('truncate text-[11px] font-medium', BAR_TEXT[t.color])}>{t.name}</span>
                          </span>
                        )}
                      </button>
                      {!inside && (
                        <span
                          className="absolute top-0 flex h-full items-center pl-1.5 text-[11px] whitespace-nowrap text-muted-foreground"
                          style={{ left: `${geom.left + geom.width}%` }}
                        >
                          {t.name}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
              {todayPct !== null && (
                <div
                  className="pointer-events-none absolute bottom-0 top-9 z-10 w-0 border-l-2 border-dashed border-amber-600"
                  style={{ left: `${todayPct}%` }}
                >
                  <span
                    className={cn(
                      'absolute -top-9 rounded bg-amber-600 px-1 py-0.5 text-[9px] font-semibold leading-none text-white',
                      todayPct < 8 ? 'left-0' : todayPct > 92 ? '-translate-x-full' : '-translate-x-1/2',
                    )}
                  >
                    today
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Bars sit where the dates put them — left and width are percentages of the span, filled to progress in the
          task&apos;s color. There is no drag editing on purpose: a drag handle that silently drops data is worse than a
          click, so clicking a bar scrolls to and focuses that task&apos;s editor row.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="planner-stats">
        <p className="text-xs font-medium text-muted-foreground">The honest numbers</p>
        <dl className="mt-2 divide-y">
          <StatRow label="Tasks" value={tasks.length > 0 ? String(tasks.length) : '—'} />
          <StatRow label="Done (progress 100)" value={stats ? String(stats.done) : '—'} />
          <StatRow label="Average progress" value={stats ? `${stats.avg}%` : '—'} />
          <StatRow
            label="Project span (max end − min start)"
            value={span ? `${dayDiff(span.start, span.end)} days` : '—'}
          />
          <StatRow label="Overdue (end before today, under 100%)" value={stats ? String(stats.overdue) : '—'} />
          <StatRow label="Longest task name" value={stats ? `${stats.longest} (${stats.longestLen} chars)` : '—'} />
        </dl>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Average progress counts every task equally — a one-day errand and a three-week build weigh the same. Overdue
          means the end date has passed while the task sits under 100%.
        </p>
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="planner-export">
        <p className="text-xs font-medium text-muted-foreground">Take the plan with you</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={exportCSV} disabled={tasks.length === 0}>
            <Download className="size-3.5" aria-hidden="true" /> Download CSV
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={exportJSON} disabled={tasks.length === 0}>
            <Download className="size-3.5" aria-hidden="true" /> Download JSON
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={pick}>
            <Upload className="size-3.5" aria-hidden="true" /> Import JSON
          </Button>
          <span className="text-xs text-muted-foreground">
            CSV columns: name, start, end, progress, color. The JSON holds the full state.
          </span>
        </div>
        {importInput}
        {importNote && (
          <p className="mt-2 text-xs text-amber-600" role="status" aria-live="polite">
            {importNote}
          </p>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Everything on this page is plain date arithmetic at local midnight — no timezone drift, no library. The header
        picks its own cell size from the span and says which it chose; refusals name their reasons; the stats count
        every task equally.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: the plan lives in this browser's localStorage under kontivo-project-v1 and nowhere else — no account, no sync, no server, nothing leaves the tab. Download CSV/JSON is the only export, and it happens only when you press it." />
    </div>
  )
}
