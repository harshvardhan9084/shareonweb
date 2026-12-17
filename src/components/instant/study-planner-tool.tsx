'use client'

// Study Planner — topics in, exam date in, a day-by-day plan out. Weak topics
// come first and get longer blocks; every topic gets a spaced revision pass
// days later; a buffer day lands before the exam. Sessions tick off against
// the progress bar. Deterministic scheduler, all client-side; the plan and
// its ticks persist in this browser (house store shape).

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, localYMD, todayYMD } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

interface Topic {
  id: string
  name: string
  weight: number // 1-5, how much material
  confidence: number // 0-100, how confident already
}

interface Session {
  topicId: string
  revision: boolean
}

interface Stored {
  examDate: string
  hoursPerDay: string
  topics: Topic[]
  sessions: Session[]
  done: number[] // indices of sessions checked off
  generated: boolean
}

const LS_KEY = 'sow-study-planner-v1'

const dateFromNow = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return localYMD(d)
}

function load(): Stored | null {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Stored
      if (Array.isArray(p.topics)) return p
    }
  } catch {
    /* storage unavailable — start with the sample plan inputs */
  }
  return null
}

const SAMPLE: Stored = {
  // examDate stays '' here on purpose: module scope runs at build time during
  // prerender, so a dateFromNow() call here would bake the build-day date
  // into the static HTML — the exam-date input value, the countdown text and
  // the "every day until" hint all render it. The device clock stamps the
  // real date after mount (see the effect in StudyPlannerTool).
  examDate: '',
  hoursPerDay: '3',
  topics: [
    { id: 't1', name: 'Thermodynamics', weight: 5, confidence: 30 },
    { id: 't2', name: 'Optics', weight: 3, confidence: 60 },
    { id: 't3', name: 'Electrostatics', weight: 4, confidence: 45 },
    { id: 't4', name: 'Modern physics', weight: 2, confidence: 75 },
  ],
  sessions: [],
  done: [],
  generated: false,
}

let cache: Stored | null = null
const listeners = new Set<() => void>()

function read(): Stored {
  if (cache) return cache
  cache = load() ?? SAMPLE
  return cache
}

function write(next: Stored) {
  cache = next
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(next))
  } catch {
    /* storage full or blocked — the tab still works, it just won't persist */
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Cross-tab 'storage' events are not free: notifying while the cache still
  // holds the old object makes getSnapshot return the same reference, so
  // useSyncExternalStore bails out and the other tab's write never renders
  // (the next local write would then silently overwrite it). Drop the cache
  // first — the next getSnapshot re-reads storage and returns a fresh object.
  const onStorage = () => {
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

interface PlannedDay {
  date: string
  items: Array<{ sessionIndex: number; topic: Topic; revision: boolean; hours: number }>
  buffer: boolean
}

/**
 * The scheduler. Inputs: days available, hours per day, topics with weight
 * and confidence. Priority score = weight × (100 − confidence): weak-and-heavy
 * topics come first. First passes are big blocks front-loaded into the first
 * 70% of the window; revision passes (40% the size) land 3+ days later; the
 * last day is a buffer.
 */
function plan(state: Stored): PlannedDay[] {
  const topics = state.topics
  if (topics.length === 0) return []
  const start = todayYMD()
  const days = Math.max(1, Math.round((new Date(state.examDate + 'T00:00:00').getTime() - new Date(start + 'T00:00:00').getTime()) / 86400000))
  if (!Number.isFinite(days) || days < 1) return []
  const hours = Math.max(0.5, Number(state.hoursPerDay) || 2)
  const bufferDays = days >= 5 ? 1 : 0
  const studyDays = days - bufferDays

  const sessions: Session[] = []
  const scored = topics
    .map((t) => ({ t, score: t.weight * (100 - t.confidence) }))
    .sort((a, b) => b.score - a.score)

  // blocks: first passes sized by weight, spread over the first 70% of days
  const blockWindow = Math.max(1, Math.floor(studyDays * 0.7))
  const revisionWindow = Math.max(1, studyDays - blockWindow)
  const totalScore = scored.reduce((s, x) => s + x.score, 0) || 1

  // assign each topic a first-pass day proportionally to its priority
  let cursor = 0
  const firstPass: Array<{ sessionIndex: number; topic: Topic; day: number; size: number; revision: boolean }> = []
  scored.forEach(({ t, score }) => {
    const day = Math.min(blockWindow - 1, Math.floor((cursor / totalScore) * blockWindow))
    cursor += score
    const size = Math.max(0.5, Math.round(((score / totalScore) * hours * blockWindow * 0.82) * 10) / 10)
    const sessionIndex = sessions.length
    sessions.push({ topicId: t.id, revision: false })
    firstPass.push({ sessionIndex, topic: t, day, size, revision: false })
  })

  // revision passes: a few days after the first pass, smaller
  const revisions: Array<{ sessionIndex: number; topic: Topic; day: number; size: number; revision: boolean }> = []
  for (const fp of firstPass) {
    const revDay = Math.min(studyDays - 1, fp.day + blockWindow + Math.floor(revisionWindow / 2))
    const sessionIndex = sessions.length
    sessions.push({ topicId: fp.topic.id, revision: true })
    revisions.push({ sessionIndex, topic: fp.topic, day: Math.max(fp.day + 3, revDay), size: Math.max(0.5, Math.round(fp.size * 0.4 * 10) / 10), revision: true })
  }

  // bucket sessions into days; a day holds items until its hours are used
  const buckets: Array<Array<{ sessionIndex: number; topic: Topic; revision: boolean; hours: number }>> = Array.from({ length: studyDays }, () => [])
  const dayLoad: number[] = Array.from({ length: studyDays }, () => 0)
  for (const s of [...firstPass, ...revisions].sort((a, b) => a.day - b.day)) {
    let d = Math.min(s.day, studyDays - 1)
    // if the preferred day is full, spill forward (never past the last day)
    while (d < studyDays - 1 && dayLoad[d] + s.size > hours * 1.25) d++
    buckets[d].push({ sessionIndex: s.sessionIndex, topic: s.topic, revision: s.revision, hours: s.size })
    dayLoad[d] += s.size
  }

  const out: PlannedDay[] = []
  const startD = new Date(start + 'T00:00:00')
  for (let d = 0; d < days; d++) {
    // setDate walks the calendar in local time — adding 86400000 ms and then
    // slicing toISOString() would read the UTC date and drift a day in UTC+
    // zones (the same off-by-one todayYMD() exists to prevent).
    const day = new Date(startD)
    day.setDate(day.getDate() + d)
    const date = localYMD(day)
    const isBuffer = d >= studyDays
    out.push({
      date,
      items: isBuffer ? [] : buckets[d].sort((a, b) => Number(a.revision) - Number(b.revision)),
      buffer: isBuffer,
    })
  }
  return out
}

/** A small SVG progress ring — 28px, stroke-dasharray progress circle.
 *  Deterministic: the fraction comes only from stored plan state, never
 *  from Date.now(), so server and client renders agree. */
function ProgressRing({ done, total, label, testid }: { done: number; total: number; label: string; testid: string }) {
  const r = 11
  const c = 2 * Math.PI * r
  const pct = total > 0 ? Math.min(1, Math.max(0, done / total)) : 0
  return (
    <svg
      width={28}
      height={28}
      viewBox="0 0 28 28"
      role="img"
      aria-label={label}
      data-testid={testid}
      className="shrink-0 -rotate-90"
    >
      <circle cx={14} cy={14} r={r} fill="none" strokeWidth={3.5} className="stroke-muted" />
      <circle
        cx={14}
        cy={14}
        r={r}
        fill="none"
        strokeWidth={3.5}
        strokeLinecap="round"
        className="stroke-primary transition-[stroke-dashoffset]"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
      />
    </svg>
  )
}

export function StudyPlannerTool() {
  // Server snapshot: the neutral sample — examDate '' keeps the static HTML
  // clock-free; the real stored (or stamped sample) values arrive with the
  // client snapshot after hydration.
  const state = useSyncExternalStore(subscribe, read, () => SAMPLE)
  const [name, setName] = useState('')
  const [weight, setWeight] = useState('3')
  const [confidence, setConfidence] = useState('40')
  const [hoursPerDay, setHoursPerDay] = useState(state.hoursPerDay)
  const [examDate, setExamDate] = useState(state.examDate)
  // the date input's min is set after mount — a render-time todayYMD() would
  // bake the build-day date into the prerendered min attribute
  const [minDate, setMinDate] = useState<string | undefined>(undefined)

  // One deferred mount probe: sync the inputs seeded from the neutral server
  // snapshot with the real stored values, stamp the untouched sample's exam
  // date from the device clock, and set the date input's min. Every clock
  // read lives here — after mount — never at module scope, which runs at
  // build time and would bake build-day dates into the prerendered page.
  useEffect(() => {
    const t = window.setTimeout(() => {
      let cur = read()
      if (cur === SAMPLE) {
        cur = { ...SAMPLE, examDate: dateFromNow(21) }
        write(cur)
      }
      setExamDate(/^\d{4}-\d{2}-\d{2}$/.test(cur.examDate) ? cur.examDate : '')
      setHoursPerDay(cur.hoursPerDay)
      setMinDate(todayYMD())
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // days until the exam; null while no valid exam date is set — that is also
  // the neutral static-HTML state, since the server snapshot ships ''
  const daysLeft = /^\d{4}-\d{2}-\d{2}$/.test(state.examDate)
    ? Math.round((new Date(state.examDate + 'T00:00:00').getTime() - new Date(todayYMD() + 'T00:00:00').getTime()) / 86400000)
    : null

  const addTopic = useCallback(() => {
    if (!name.trim()) return
    const t: Topic = {
      id: `t${Date.now().toString(36)}`,
      name: name.trim().slice(0, 60),
      weight: Math.min(5, Math.max(1, Math.round(Number(weight) || 3))),
      confidence: Math.min(100, Math.max(0, Math.round(Number(confidence) || 40))),
    }
    write({ ...state, topics: [...state.topics, t], generated: false, sessions: [], done: [] })
    setName('')
  }, [name, weight, confidence, state])

  const removeTopic = useCallback(
    (id: string) => write({ ...state, topics: state.topics.filter((t) => t.id !== id), generated: false, sessions: [], done: [] }),
    [state],
  )

  const generate = useCallback(() => {
    const next: Stored = { ...state, examDate: /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? examDate : dateFromNow(14), hoursPerDay, generated: true, sessions: [], done: [] }
    // plan() is deterministic — the session indices it assigns while planning
    // are exactly what the day list renders, so store the flat session list
    // for persistence while the rendered indices keep coming from plan().
    const planned = plan(next)
    const flat: Session[] = []
    for (const d of planned) for (const it of d.items) flat.push({ topicId: it.topic.id, revision: it.revision })
    write({ ...next, sessions: flat, done: [] })
  }, [state, examDate, hoursPerDay])

  const toggle = useCallback(
    (idx: number) => write({ ...state, done: state.done.includes(idx) ? state.done.filter((i) => i !== idx) : [...state.done, idx] }),
    [state],
  )

  const days = useMemo(() => (state.generated ? plan(state) : []), [state])

  // per-subject progress: sessions the rendered plan assigns to each topic,
  // and how many of those are checked off — the ring always agrees with the
  // day list it sits beside
  const perTopic = useMemo(() => {
    const map = new Map<string, { done: number; total: number }>()
    for (const t of state.topics) map.set(t.id, { done: 0, total: 0 })
    for (const d of days) {
      for (const it of d.items) {
        const e = map.get(it.topic.id)
        if (!e) continue
        e.total++
        if (state.done.includes(it.sessionIndex)) e.done++
      }
    }
    return map
  }, [state, days])

  const totalSessions = days.reduce((s, d) => s + d.items.length, 0)
  const doneCount = state.done.length
  const progressPct = totalSessions > 0 ? (Math.min(doneCount, totalSessions) / totalSessions) * 100 : 0

  return (
    <div>
      {/* ------------------------------------------------------ inputs */}
      <div className="rounded-xl border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
          <div>
            <Label htmlFor="sp-name" className="text-xs font-medium text-muted-foreground">Topic / subject</Label>
            <Input
              id="sp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addTopic() }}
              placeholder="e.g. Thermodynamics"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label htmlFor="sp-weight" className="text-xs font-medium text-muted-foreground">Weight (1-5)</Label>
            <Input id="sp-weight" inputMode="numeric" value={weight} onChange={(e) => setWeight(e.target.value)} className="mt-1.5 w-20" aria-label="Topic weight" />
          </div>
          <div>
            <Label htmlFor="sp-conf" className="text-xs font-medium text-muted-foreground">Confidence %</Label>
            <Input id="sp-conf" inputMode="numeric" value={confidence} onChange={(e) => setConfidence(e.target.value)} className="mt-1.5 w-24" aria-label="Confidence percent" />
          </div>
          <Button className="h-10 gap-1.5" onClick={addTopic} disabled={!name.trim()}>
            <Plus className="size-4" aria-hidden="true" /> Add
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Weight = how much material it carries. Confidence = how ready you already feel. Weak-and-heavy topics get the longest blocks.</p>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <div>
          <Label htmlFor="sp-date" className="text-xs font-medium text-muted-foreground">Exam date</Label>
          <Input id="sp-date" type="date" value={examDate} min={minDate} onChange={(e) => setExamDate(e.target.value)} className="mt-1.5" aria-label="Exam date" />
        </div>
        <div>
          <Label htmlFor="sp-hours" className="text-xs font-medium text-muted-foreground">Hours per day</Label>
          <Input id="sp-hours" inputMode="decimal" value={hoursPerDay} onChange={(e) => setHoursPerDay(e.target.value)} className="mt-1.5 w-24" aria-label="Hours per day" />
        </div>
        <Button className="h-10" onClick={generate} disabled={state.topics.length === 0 || daysLeft === null || daysLeft < 1}>
          {state.generated ? 'Regenerate plan' : 'Build the plan'}
        </Button>
        {state.generated && (
          <Button
            variant="ghost"
            className="h-10 gap-1.5"
            onClick={() => write({ ...state, generated: false, sessions: [], done: [] })}
          >
            <RotateCcw className="size-4" aria-hidden="true" /> Clear
          </Button>
        )}
        <p className={cn('text-sm', daysLeft !== null && daysLeft < 1 ? 'text-destructive' : 'text-muted-foreground')}>
          {daysLeft === null
            ? 'Pick an exam date to start the countdown.'
            : daysLeft < 1
              ? 'The exam date has passed; pick a new one.'
              : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
        </p>
      </div>

      {/* ------------------------------------------------------ topics */}
      {state.topics.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {state.topics.map((t) => {
            const prog = perTopic.get(t.id) ?? { done: 0, total: 0 }
            return (
              <li key={t.id} className="flex items-center gap-2 rounded-full border bg-card py-1 pl-1.5 pr-1.5 text-sm">
                <ProgressRing
                  done={prog.done}
                  total={prog.total}
                  testid="study-ring"
                  label={
                    prog.total > 0
                      ? `Subject ${t.name}: ${prog.done} of ${prog.total} sessions done`
                      : `Subject ${t.name}: no sessions planned yet. Build the plan to see progress`
                  }
                />
                <span>{t.name}</span>
                <span className="text-xs text-muted-foreground">w{t.weight} · {t.confidence}%</span>
                <button
                  type="button"
                  className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-destructive"
                  onClick={() => removeTopic(t.id)}
                  aria-label={`Remove topic ${t.name}`}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* --------------------------------------------------- the plan */}
      {state.generated && days.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <ProgressRing
                done={doneCount}
                total={totalSessions}
                testid="study-ring-total"
                label={`Plan progress: ${doneCount} of ${totalSessions} sessions done`}
              />
              {doneCount} of {totalSessions} sessions done
            </span>
            <span className="font-semibold">{Math.round(progressPct)}%</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-full origin-left rounded-full bg-primary transition-transform motion-reduce:transition-none" style={{ transform: `scaleX(${Math.min(1, Math.max(0, progressPct / 100))})` }} role="progressbar" aria-valuenow={Math.round(progressPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Plan progress" />
          </div>

          <ol className="mt-4 space-y-2">
            {days.map((d, di) => {
              const dateLabel = new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
              return (
                <li key={d.date} className={cn('rounded-xl border bg-card p-3.5', d.buffer && 'border-dashed')}>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {dateLabel}
                    {d.buffer && ' (buffer day: light revision, early sleep)'}
                  </p>
                  {d.items.length === 0 ? (
                    !d.buffer && <p className="mt-1.5 text-sm italic text-muted-foreground">Rest day, or pull something forward.</p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {d.items.map((it) => {
                        const idx = it.sessionIndex
                        const isDone = state.done.includes(idx)
                        return (
                          <li key={idx}>
                            <button
                              type="button"
                              onClick={() => toggle(idx)}
                              aria-pressed={isDone}
                              className={cn(
                                'flex w-full items-center gap-2.5 rounded-lg border p-2.5 text-left text-sm transition-colors',
                                isDone ? 'border-primary/40 bg-accent/50' : 'hover:bg-accent/30',
                              )}
                            >
                              <span
                                className={cn(
                                  'flex size-5 shrink-0 items-center justify-center rounded-full border',
                                  isDone && 'border-primary bg-primary text-primary-foreground',
                                )}
                                aria-hidden="true"
                              >
                                {isDone && (
                                  <svg viewBox="0 0 12 12" className="size-3 fill-none stroke-current stroke-[2]"><path d="M2 6.5 4.5 9 10 3" /></svg>
                                )}
                              </span>
                              <span className={cn('flex-1', isDone && 'text-muted-foreground line-through')}>
                                {it.revision && <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 text-xs font-semibold text-muted-foreground">revise</span>}
                                {it.topic.name}
                              </span>
                              <span className="text-xs text-muted-foreground tabular-nums">{it.hours}h</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {di === days.length - 1 && <p className="mt-2 text-[11px] text-muted-foreground">Exam day. You have done what you could. Sleep well.</p>}
                </li>
              )
            })}
          </ol>
        </div>
      )}

      {!state.generated && state.topics.length > 0 && daysLeft !== null && daysLeft >= 1 && (
        <p className="mt-5 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          {state.topics.length} topics ready. Press “Build the plan” and every day until {state.examDate} gets its list.
        </p>
      )}

      <PrivacyStrip detail="The plan, its topics and every tick live in this browser's localStorage; no account, no server. Regenerate whenever the syllabus or the dates move." />
    </div>
  )
}
