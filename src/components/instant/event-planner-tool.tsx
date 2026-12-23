'use client'

// Event Planner — one composite instant tool for a party, wedding or meetup:
// countdown, guest list with an RSVP tally, a budget split paid-vs-owed, a
// run-of-show agenda and a checklist — four lists that used to live in four
// chat threads, now one dashboard, all local. Money is plain numbers: no
// currency symbol is imposed, the unit is whatever you pay in. Caps keep it a
// party, not a database — 100 guests, 30 agenda rows, 60 checklist items —
// and the whole plan persists in this browser's localStorage (kontivo-event-v1).

import { useEffect, useMemo, useState } from 'react'
import { Check, Copy, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, localYMD, todayYMD, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { downloadBlob, safeFilename } from '@/lib/download'
import { cn } from '@/lib/utils'

type Rsvp = 'invited' | 'yes' | 'no' | 'maybe'

interface Guest {
  id: string
  name: string
  group: string
  rsvp: Rsvp
}

interface BudgetRow {
  id: string
  item: string
  /** A string on purpose: a controlled type=number input remaps "12." to 12
   *  mid-typing and makes decimals untapeable. The string becomes a number
   *  only at the edges (totals, export, storage). */
  cost: string
  paid: boolean
}

interface AgendaRow {
  id: string
  time: string
  item: string
}

interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

interface EventState {
  name: string
  date: string
  venue: string
  guests: Guest[]
  budget: BudgetRow[]
  agenda: AgendaRow[]
  checklist: ChecklistItem[]
}

const STORAGE_KEY = 'kontivo-event-v1'
const GUEST_CAP = 100
const AGENDA_CAP = 30
const CHECKLIST_CAP = 60
const DAY_MS = 86_400_000
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const RSVPS: Rsvp[] = ['invited', 'yes', 'no', 'maybe']
const RSVP_LABEL: Record<Rsvp, string> = { invited: 'Invited', yes: 'Yes', no: 'No', maybe: 'Maybe' }

const EMPTY_STATE: EventState = { name: '', date: '', venue: '', guests: [], budget: [], agenda: [], checklist: [] }

type Countdown =
  | { kind: 'unset' }
  | { kind: 'future'; days: number; weekday: string }
  | { kind: 'today'; weekday: string }
  | { kind: 'past'; days: number; weekday: string }

type Note = { kind: 'ok' | 'warn'; text: string }

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** Build a LOCAL Date from a yyyy-mm-dd string — the y/m/d constructor, never
 *  new Date('yyyy-mm-dd'), whose ISO form is UTC and reads as the day before
 *  between local midnight and UTC midnight in UTC+ zones. Feb 30 must
 *  round-trip to count as real. */
function parseYMD(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim())
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const date = new Date(y, mo - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null
  return date
}

/** Whole days a→b on the local y/m/d triples. Date.UTC of the two triples
 *  keeps the count immune to DST — raw 24h-ms math on local midnights can
 *  land on 23 or 25 hours across a clock change (date-calculator doctrine). */
function daysBetween(a: Date, b: Date): number {
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS,
  )
}

/** An offset date for the sample, as an input[type=date]-shaped string. */
function addDaysYMD(days: number): string {
  const t = new Date()
  return localYMD(new Date(t.getFullYear(), t.getMonth(), t.getDate() + days))
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

function fmtCost(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)))
}

function costOf(row: BudgetRow): number {
  const n = Number(row.cost)
  return Number.isFinite(n) && n > 0 ? n : 0
}

function isEmptyState(s: EventState): boolean {
  return (
    s.name.trim() === '' &&
    s.date === '' &&
    s.venue.trim() === '' &&
    s.guests.length === 0 &&
    s.budget.length === 0 &&
    s.agenda.length === 0 &&
    s.checklist.length === 0
  )
}

/** The stored/shared shape: cost as a real number, no internal ids. */
function toExport(s: EventState) {
  return {
    name: s.name,
    date: s.date,
    venue: s.venue,
    guests: s.guests.map((g) => ({ name: g.name, group: g.group, rsvp: g.rsvp })),
    budget: s.budget.map((b) => ({ item: b.item, cost: costOf(b), paid: b.paid })),
    agenda: s.agenda.map((a) => ({ time: a.time, item: a.item })),
    checklist: s.checklist.map((c) => ({ text: c.text, done: c.done })),
  }
}

/** "18:00", "9:30", "18:00:00" → zero-padded HH:MM; empty → ''. Anything
 *  else (junk times, 25:00) → null, and the import names it. */
function normalizeTime(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim()
  if (t === '') return ''
  const m = /^(\d{1,2}):(\d{1,2})(?::\d{1,2})?$/.exec(t)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

/** Validate a parsed plan (from storage or an imported file). Every refusal
 *  names the field that failed — the caller echoes the reason verbatim. */
function readPlan(raw: unknown): { ok: true; state: EventState } | { ok: false; reason: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, reason: 'the top level is not a JSON object — this does not look like an exported event plan' }
  }
  const o = raw as Record<string, unknown>
  for (const key of ['name', 'date', 'venue'] as const) {
    if (typeof o[key] !== 'string') return { ok: false, reason: `"${key}" is missing or not a string` }
  }
  const date = o.date as string
  if (date !== '' && !parseYMD(date)) return { ok: false, reason: `the date "${date}" is not a real calendar date` }
  // Four explicit checks (not a loop): only a direct Array.isArray narrows
  // the unknown property for the reads below.
  if (!Array.isArray(o.guests)) return { ok: false, reason: '"guests" is missing or not a list' }
  if (!Array.isArray(o.budget)) return { ok: false, reason: '"budget" is missing or not a list' }
  if (!Array.isArray(o.agenda)) return { ok: false, reason: '"agenda" is missing or not a list' }
  if (!Array.isArray(o.checklist)) return { ok: false, reason: '"checklist" is missing or not a list' }
  const rawGuests: unknown[] = o.guests
  const rawBudget: unknown[] = o.budget
  const rawAgenda: unknown[] = o.agenda
  const rawChecklist: unknown[] = o.checklist
  if (rawGuests.length > GUEST_CAP) return { ok: false, reason: `the file carries ${rawGuests.length} guests — the cap is ${GUEST_CAP}` }
  if (rawAgenda.length > AGENDA_CAP) return { ok: false, reason: `the file carries ${rawAgenda.length} agenda rows — the cap is ${AGENDA_CAP}` }
  if (rawChecklist.length > CHECKLIST_CAP) return { ok: false, reason: `the file carries ${rawChecklist.length} checklist items — the cap is ${CHECKLIST_CAP}` }

  const guests: Guest[] = []
  for (let i = 0; i < rawGuests.length; i++) {
    const e = rawGuests[i]
    if (typeof e !== 'object' || e === null || typeof (e as Record<string, unknown>).name !== 'string') {
      return { ok: false, reason: `guests[${i}] is not a guest with a name` }
    }
    const g = e as Record<string, unknown>
    if (g.rsvp !== 'invited' && g.rsvp !== 'yes' && g.rsvp !== 'no' && g.rsvp !== 'maybe') {
      return { ok: false, reason: `guests[${i}] has rsvp "${String(g.rsvp)}" — expected invited, yes, no or maybe` }
    }
    guests.push({ id: uid(), name: g.name as string, group: typeof g.group === 'string' ? g.group : '', rsvp: g.rsvp })
  }

  const budget: BudgetRow[] = []
  for (let i = 0; i < rawBudget.length; i++) {
    const e = rawBudget[i]
    if (typeof e !== 'object' || e === null || typeof (e as Record<string, unknown>).item !== 'string') {
      return { ok: false, reason: `budget[${i}] is not a row with an item name` }
    }
    const b = e as Record<string, unknown>
    if (typeof b.cost !== 'number' || !Number.isFinite(b.cost) || b.cost < 0) {
      return { ok: false, reason: `budget[${i}] has cost "${String(b.cost)}" — expected a plain non-negative number` }
    }
    if (typeof b.paid !== 'boolean') {
      return { ok: false, reason: `budget[${i}] has paid "${String(b.paid)}" — expected true or false` }
    }
    budget.push({ id: uid(), item: b.item as string, cost: String(b.cost), paid: b.paid })
  }

  const agenda: AgendaRow[] = []
  for (let i = 0; i < rawAgenda.length; i++) {
    const e = rawAgenda[i]
    if (typeof e !== 'object' || e === null || typeof (e as Record<string, unknown>).item !== 'string') {
      return { ok: false, reason: `agenda[${i}] is not a row with an item` }
    }
    const a = e as Record<string, unknown>
    const time = normalizeTime(a.time)
    if (time === null) {
      return { ok: false, reason: `agenda[${i}] has time "${String(a.time)}" — expected HH:MM or empty` }
    }
    agenda.push({ id: uid(), time, item: a.item as string })
  }

  const checklist: ChecklistItem[] = []
  for (let i = 0; i < rawChecklist.length; i++) {
    const e = rawChecklist[i]
    if (typeof e !== 'object' || e === null || typeof (e as Record<string, unknown>).text !== 'string') {
      return { ok: false, reason: `checklist[${i}] is not an item with text` }
    }
    const c = e as Record<string, unknown>
    if (typeof c.done !== 'boolean') {
      return { ok: false, reason: `checklist[${i}] has done "${String(c.done)}" — expected true or false` }
    }
    checklist.push({ id: uid(), text: c.text as string, done: c.done })
  }

  return {
    ok: true,
    state: { name: o.name as string, date, venue: o.venue as string, guests, budget, agenda, checklist },
  }
}

/** localStorage → state, or null when the key is absent or the shape is off. */
function loadState(): EventState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    const r = readPlan(parsed)
    return r.ok ? r.state : null
  } catch {
    return null
  }
}

function sampleState(): EventState {
  const guestRows: Array<[string, string, Rsvp]> = [
    ['Ada', 'family', 'yes'],
    ['Ben', 'family', 'yes'],
    ['Chidi', 'family', 'maybe'],
    ['Ifeoma', 'family', 'invited'],
    ['Dara', 'college', 'yes'],
    ['Emeka', 'college', 'no'],
    ['Fatima', 'college', 'yes'],
    ['Gita', 'neighbors', 'yes'],
    ['Henk', 'neighbors', 'invited'],
    ['Jonas', 'neighbors', 'yes'],
  ]
  return {
    name: "Maya's 30th birthday, at home",
    date: addDaysYMD(17),
    venue: 'Our flat — living room and balcony',
    guests: guestRows.map(([name, group, rsvp]) => ({ id: uid(), name, group, rsvp })),
    budget: [
      { id: uid(), item: 'Cake from the corner bakery', cost: '45', paid: true },
      { id: uid(), item: 'Balloons and streamers', cost: '12', paid: true },
      { id: uid(), item: 'Snack platters', cost: '38', paid: false },
      { id: uid(), item: 'Drinks — soft, and something fizzy', cost: '26', paid: false },
      { id: uid(), item: 'Prizes for the party games', cost: '15', paid: false },
    ],
    agenda: [
      { id: uid(), time: '18:00', item: 'Doors open — music on, snacks out' },
      { id: uid(), time: '18:45', item: 'Food, and the toast' },
      { id: uid(), time: '19:30', item: 'Cake, and the slideshow' },
      { id: uid(), time: '20:15', item: 'Party games with prizes' },
      { id: uid(), time: '21:30', item: 'Wind-down, and calls for taxis' },
    ],
    checklist: [
      { id: uid(), text: 'Send the last two invitations', done: true },
      { id: uid(), text: 'Borrow two extra chairs from Henk', done: false },
      { id: uid(), text: 'Order the cake — by Tuesday', done: true },
      { id: uid(), text: 'Make the slideshow', done: false },
      { id: uid(), text: 'Charge the speaker', done: false },
      { id: uid(), text: 'Buy candles that actually fit the cake', done: false },
    ],
  }
}

/** The structured plain-text summary the copy button puts on the clipboard —
 *  a module function, not a useMemo: the react-compiler lint refuses manual
 *  memoization it cannot preserve, and building a few dozen strings is cheap
 *  enough that the compiler's own memo can own it. */
function buildPlanText(
  s: EventState,
  countdown: Countdown,
  namedGuests: Guest[],
  tally: { total: number; yes: number; no: number; maybe: number; unanswered: number },
  totals: { planned: number; paid: number; owed: number },
  sortedAgenda: AgendaRow[],
  doneCount: number,
): string {
  const L: string[] = []
  L.push(`EVENT PLAN — ${s.name.trim() || 'Untitled event'}`)
  if (s.date) {
    const when =
      countdown.kind === 'today'
        ? `${s.date} — today (a ${countdown.weekday})`
        : countdown.kind === 'future'
          ? `${s.date} — a ${countdown.weekday}, in ${plural(countdown.days, 'day')}`
          : countdown.kind === 'past'
            ? `${s.date} — the date has passed, ${plural(countdown.days, 'day')} since (it was a ${countdown.weekday})`
            : s.date
    L.push(`Date: ${when}`)
  } else {
    L.push('Date: not set')
  }
  if (s.venue.trim()) L.push(`Venue: ${s.venue.trim()}`)
  if (tally.total > 0) {
    L.push('')
    L.push(`GUESTS — ${plural(tally.total, 'named guest')}: ${tally.yes} yes, ${tally.no} no, ${tally.maybe} maybe, ${tally.unanswered} yet to reply`)
    for (const g of namedGuests) L.push(`  - ${g.name.trim()}${g.group.trim() ? ` (${g.group.trim()})` : ''} — ${RSVP_LABEL[g.rsvp]}`)
  }
  if (s.budget.length > 0) {
    L.push('')
    L.push(`BUDGET — plain numbers, no currency symbol: planned ${fmtCost(totals.planned)}, paid ${fmtCost(totals.paid)}, still owed ${fmtCost(totals.owed)}`)
    for (const b of s.budget) L.push(`  - ${b.item.trim() || '(unnamed item)'}: ${fmtCost(costOf(b))} — ${b.paid ? 'paid' : 'owed'}`)
  }
  if (sortedAgenda.length > 0) {
    L.push('')
    L.push('RUN OF SHOW')
    for (const a of sortedAgenda) L.push(`  - ${a.time || '--:--'}  ${a.item.trim() || '(unnamed item)'}`)
  }
  if (s.checklist.length > 0) {
    L.push('')
    L.push(`CHECKLIST — ${plural(doneCount, 'item')} done of ${s.checklist.length}`)
    for (const c of s.checklist) L.push(`  - [${c.done ? 'x' : ' '}] ${c.text.trim() || '(unnamed item)'}`)
  }
  return L.join('\n')
}

function TallyPill({ label, n, pct }: { label: string; n: number; pct: number }) {
  return (
    <span className="rounded-lg border bg-muted/40 px-2.5 py-1 text-xs tabular-nums">
      <span className="font-medium">{label}</span> {n} <span className="text-muted-foreground">({pct}%)</span>
    </span>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/40 px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  )
}

export function EventPlannerTool() {
  // Empty on both server and first client render — the persisted plan arrives
  // in the mount effect below, so the hydrated HTML is always identical.
  const [event, setEvent] = useState<EventState>(EMPTY_STATE)
  const [loaded, setLoaded] = useState(false)
  const [note, setNote] = useState<Note | null>(null)
  const [planOpen, setPlanOpen] = useState(false)
  const [guestCapped, setGuestCapped] = useState(false)
  const [agendaCapped, setAgendaCapped] = useState(false)
  const [checklistCapped, setChecklistCapped] = useState(false)
  const [draft, setDraft] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')

  useEffect(() => {
    // deferred probe (date-calculator pattern) — sync setState in an effect
    // body is a cascading-render hazard per the react-hooks lint, so the
    // storage read lands on the next tick, just after mount
    const t = window.setTimeout(() => {
      const s = loadState()
      if (s) setEvent(s)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Single write path: every change persists, and an emptied plan removes the
  // key instead of leaving an empty shell behind. Storage that is full or
  // blocked is caught — the tab keeps working, it just won't survive reloads.
  useEffect(() => {
    if (!loaded) return
    try {
      if (isEmptyState(event)) window.localStorage.removeItem(STORAGE_KEY)
      else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toExport(event)))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [event, loaded])

  const patch = (p: Partial<EventState>) => setEvent((cur) => ({ ...cur, ...p }))
  const patchGuest = (id: string, p: Partial<Omit<Guest, 'id'>>) =>
    setEvent((cur) => ({ ...cur, guests: cur.guests.map((g) => (g.id === id ? { ...g, ...p } : g)) }))
  const patchBudget = (id: string, p: Partial<Omit<BudgetRow, 'id'>>) =>
    setEvent((cur) => ({ ...cur, budget: cur.budget.map((b) => (b.id === id ? { ...b, ...p } : b)) }))
  const patchAgenda = (id: string, p: Partial<Omit<AgendaRow, 'id'>>) =>
    setEvent((cur) => ({ ...cur, agenda: cur.agenda.map((a) => (a.id === id ? { ...a, ...p } : a)) }))
  const patchChecklist = (id: string, p: Partial<Omit<ChecklistItem, 'id'>>) =>
    setEvent((cur) => ({ ...cur, checklist: cur.checklist.map((c) => (c.id === id ? { ...c, ...p } : c)) }))

  const addGuest = () => {
    setGuestCapped(false)
    if (event.guests.length >= GUEST_CAP) {
      setGuestCapped(true)
      return
    }
    patch({ guests: [...event.guests, { id: uid(), name: '', group: '', rsvp: 'invited' }] })
  }

  const addBudgetRow = () => patch({ budget: [...event.budget, { id: uid(), item: '', cost: '', paid: false }] })

  const addAgendaRow = () => {
    setAgendaCapped(false)
    if (event.agenda.length >= AGENDA_CAP) {
      setAgendaCapped(true)
      return
    }
    patch({ agenda: [...event.agenda, { id: uid(), time: '', item: '' }] })
  }

  const addChecklistItem = () => {
    setChecklistCapped(false)
    const text = draft.trim()
    if (!text) return
    if (event.checklist.length >= CHECKLIST_CAP) {
      setChecklistCapped(true)
      return
    }
    patch({ checklist: [...event.checklist, { id: uid(), text, done: false }] })
    setDraft('')
  }

  const startEdit = (c: ChecklistItem) => {
    setEditId(c.id)
    setEditText(c.text)
  }

  const commitEdit = () => {
    const text = editText.trim()
    if (editId && text) patchChecklist(editId, { text })
    setEditId(null)
    setEditText('')
  }

  const removeGuest = (id: string) => patch({ guests: event.guests.filter((g) => g.id !== id) })
  const removeBudgetRow = (id: string) => patch({ budget: event.budget.filter((b) => b.id !== id) })
  const removeAgendaRow = (id: string) => patch({ agenda: event.agenda.filter((a) => a.id !== id) })
  const removeChecklistItem = (id: string) => patch({ checklist: event.checklist.filter((c) => c.id !== id) })

  const fillSample = () => {
    if (!isEmptyState(event) && !window.confirm('Fill a sample? This replaces everything currently in the planner.')) return
    setGuestCapped(false)
    setAgendaCapped(false)
    setChecklistCapped(false)
    setEvent(sampleState())
  }

  const clearAll = () => {
    setEvent(EMPTY_STATE)
    setDraft('')
    setEditId(null)
    setEditText('')
    setGuestCapped(false)
    setAgendaCapped(false)
    setChecklistCapped(false)
    setNote({ kind: 'ok', text: 'Everything cleared — the planner and its localStorage key are gone.' })
  }

  const importFile = async (file: File) => {
    let raw: string
    try {
      raw = await file.text()
    } catch {
      setNote({ kind: 'warn', text: `"${file.name}" could not be read — the browser refused the file.` })
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      setNote({ kind: 'warn', text: `Import refused: "${file.name}" is not valid JSON.` })
      return
    }
    const r = readPlan(parsed)
    if (!r.ok) {
      setNote({ kind: 'warn', text: `Import refused: ${r.reason}.` })
      return
    }
    const s = r.state
    const ok = window.confirm(
      `Import "${s.name.trim() || 'untitled event'}" — ${plural(s.guests.length, 'guest')}, ${plural(s.budget.length, 'budget row')}, ${plural(s.agenda.length, 'agenda row')}, ${plural(s.checklist.length, 'checklist item')}?\n\nThis replaces everything currently in the planner.`,
    )
    if (!ok) {
      setNote({ kind: 'ok', text: 'Import cancelled — your current plan is untouched.' })
      return
    }
    setEvent(s)
    setNote({ kind: 'ok', text: `Imported "${s.name.trim() || 'untitled event'}" — the previous plan was replaced.` })
  }

  const { pick, input: fileInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(toExport(event), null, 2)], { type: 'application/json' })
    downloadBlob(blob, safeFilename(`${event.name.trim() || 'event'} plan.json`, 'event-plan.json'))
  }

  const copyPlan = async () => {
    if (!navigator.clipboard?.writeText) {
      setPlanOpen(true)
      setNote({ kind: 'warn', text: 'This browser has no clipboard API — the full plan is printed below; select the text and copy by hand.' })
      return
    }
    try {
      await navigator.clipboard.writeText(planText)
      setNote({ kind: 'ok', text: 'Copied — the plan is on the clipboard as plain text.' })
    } catch {
      setPlanOpen(true)
      setNote({ kind: 'warn', text: 'The clipboard refused the write — the full plan is printed below; select the text and copy by hand.' })
    }
  }

  // The countdown basis is today's LOCAL midnight (todayYMD → the y/m/d
  // constructor). The date is only ever set from the mount-loaded state or
  // the user's own typing, both after hydration — so no render-time clock is
  // baked into the static HTML, and server and first client render agree.
  const countdown = useMemo<Countdown>(() => {
    if (!event.date) return { kind: 'unset' }
    const target = parseYMD(event.date)
    const today = parseYMD(todayYMD())
    if (!target || !today) return { kind: 'unset' }
    const diff = daysBetween(today, target)
    const weekday = WEEKDAYS[target.getDay()]
    if (diff === 0) return { kind: 'today', weekday }
    if (diff > 0) return { kind: 'future', days: diff, weekday }
    return { kind: 'past', days: -diff, weekday }
  }, [event.date])

  // A row counts as a guest once it carries a name — blank rows from a
  // half-typed add are honest blanks, not people.
  const namedGuests = useMemo(() => event.guests.filter((g) => g.name.trim() !== ''), [event.guests])

  const tally = useMemo(() => {
    const total = namedGuests.length
    const count = (r: Rsvp) => namedGuests.filter((g) => g.rsvp === r).length
    const yes = count('yes')
    const no = count('no')
    const maybe = count('maybe')
    const unanswered = count('invited')
    const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100))
    return { total, yes, no, maybe, unanswered, pct }
  }, [namedGuests])

  const totals = useMemo(() => {
    const planned = event.budget.reduce((s, b) => s + costOf(b), 0)
    const paid = event.budget.reduce((s, b) => (b.paid ? s + costOf(b) : s), 0)
    return { planned, paid, owed: planned - paid }
  }, [event.budget])

  // Display order only: timed rows by their HH:MM string (zero-padded, so a
  // plain comparison sorts correctly), untimed rows keep their place at the
  // end. The stored order is untouched.
  const sortedAgenda = useMemo(() => {
    const timed = event.agenda.filter((a) => a.time !== '').sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0))
    const untimed = event.agenda.filter((a) => a.time === '')
    return [...timed, ...untimed]
  }, [event.agenda])

  const doneCount = event.checklist.filter((c) => c.done).length

  const hasAnything =
    event.name.trim() !== '' ||
    event.date !== '' ||
    event.venue.trim() !== '' ||
    event.guests.length > 0 ||
    event.budget.length > 0 ||
    event.agenda.length > 0 ||
    event.checklist.length > 0

  const planText = buildPlanText(event, countdown, namedGuests, tally, totals, sortedAgenda, doneCount)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={fillSample}>
          Fill a sample
        </Button>
        {hasAnything && (
          <TwoStepClear
            question="Delete the whole plan — event, guests, budget, agenda and checklist?"
            onErase={clearAll}
            trigger="Clear everything"
            testId="event-clear-all"
          />
        )}
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr]">
          <div className="space-y-1.5">
            <Label htmlFor="event-name">Event name</Label>
            <Input
              id="event-name"
              value={event.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="A birthday, a wedding, the flat warming…"
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event-date">Date</Label>
            <Input
              id="event-date"
              type="date"
              value={event.date}
              onChange={(e) => patch({ date: e.target.value })}
              className="h-9 lg:w-40"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event-venue">
              Venue <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="event-venue"
              value={event.venue}
              onChange={(e) => patch({ venue: e.target.value })}
              placeholder="Our flat — living room and balcony"
              className="h-9"
            />
          </div>
        </div>

        <div data-testid="event-countdown" aria-live="polite" className="mt-4 rounded-lg border bg-muted/40 px-4 py-3">
          {countdown.kind === 'unset' && (
            <p className="text-sm text-muted-foreground">No date yet — the countdown starts the moment you pick one above.</p>
          )}
          {countdown.kind === 'future' && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-semibold tabular-nums">{countdown.days}</span>
              <span className="text-sm">{plural(countdown.days, 'day')} to go</span>
              <span className="text-sm text-muted-foreground">the date falls on a {countdown.weekday}</span>
            </div>
          )}
          {countdown.kind === 'today' && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-semibold">Today</span>
              <span className="text-sm text-muted-foreground">the day itself is a {countdown.weekday}</span>
            </div>
          )}
          {countdown.kind === 'past' && (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-3xl font-semibold">The date has passed</span>
              <span className="text-sm text-muted-foreground">
                {plural(countdown.days, 'day')} since — it was a {countdown.weekday}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="event-guests">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Guests — the RSVP tally</p>
          <span className="text-xs tabular-nums text-muted-foreground">
            {event.guests.length} of {GUEST_CAP} rows
          </span>
        </div>
        {tally.total > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">{plural(tally.total, 'named guest')}:</span>
            <TallyPill label="yes" n={tally.yes} pct={tally.pct(tally.yes)} />
            <TallyPill label="no" n={tally.no} pct={tally.pct(tally.no)} />
            <TallyPill label="maybe" n={tally.maybe} pct={tally.pct(tally.maybe)} />
            <TallyPill label="unanswered" n={tally.unanswered} pct={tally.pct(tally.unanswered)} />
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            No named guests yet — add rows below; a row counts in the tally once it has a name.
          </p>
        )}
        {event.guests.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            The list is empty. Add a guest per row — the group column is a free tag (family, college, neighbors) you can
            sort by eye.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5" aria-label="Guest list">
            {event.guests.map((g, i) => (
              <li key={g.id} className="flex flex-wrap items-center gap-2 rounded-lg border bg-background px-2 py-1.5">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                <Input
                  value={g.name}
                  onChange={(e) => patchGuest(g.id, { name: e.target.value })}
                  placeholder="Name"
                  aria-label={`Guest ${i + 1} name`}
                  className="h-8 min-w-[9rem] flex-1 text-sm"
                />
                <Input
                  value={g.group}
                  onChange={(e) => patchGuest(g.id, { group: e.target.value })}
                  placeholder="group? (optional)"
                  aria-label={`Guest ${i + 1} group`}
                  className="h-8 w-36 shrink-0 text-sm"
                />
                <Select value={g.rsvp} onValueChange={(v) => patchGuest(g.id, { rsvp: v as Rsvp })}>
                  <SelectTrigger
                    className="h-8 w-[6.75rem] shrink-0 text-xs"
                    aria-label={`RSVP for guest ${i + 1}${g.name.trim() ? `, ${g.name.trim()}` : ''}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RSVPS.map((r) => (
                      <SelectItem key={r} value={r} className="text-xs">
                        {RSVP_LABEL[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <button
                  type="button"
                  onClick={() => removeGuest(g.id)}
                  aria-label={`Delete ${g.name.trim() || `guest row ${i + 1}`}`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={addGuest}>
            <Plus className="size-3.5" aria-hidden="true" /> Add guest
          </Button>
          {guestCapped && (
            <p className="text-xs text-amber-600" aria-live="polite">
              {GUEST_CAP} guests is the cap — a party list, not a stadium. Delete a row to add another.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="event-budget">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Budget — paid vs still owed</p>
          {event.budget.length > 0 && (
            <span className="text-xs tabular-nums text-muted-foreground">{plural(event.budget.length, 'row')}</span>
          )}
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <Stat label="Planned total" value={fmtCost(totals.planned)} />
          <Stat label="Paid" value={fmtCost(totals.paid)} />
          <Stat label="Still owed" value={fmtCost(totals.owed)} />
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Plain numbers, no currency symbol — the unit is whatever you pay in; the panel only adds and subtracts.
        </p>
        {event.budget.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            No costs yet. One row per thing you&apos;ll pay for; the switch marks what is already paid.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5" aria-label="Budget rows">
            {event.budget.map((b, i) => (
              <li key={b.id} className="flex flex-wrap items-center gap-2 rounded-lg border bg-background px-2 py-1.5">
                <Input
                  value={b.item}
                  onChange={(e) => patchBudget(b.id, { item: e.target.value })}
                  placeholder="What you'll pay for"
                  aria-label={`Budget item ${i + 1}`}
                  className="h-8 min-w-[9rem] flex-1 text-sm"
                />
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={b.cost}
                  onChange={(e) => patchBudget(b.id, { cost: e.target.value })}
                  placeholder="0"
                  aria-label={`Cost of budget item ${i + 1}`}
                  className="h-8 w-24 shrink-0 text-right text-sm tabular-nums"
                />
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <Switch
                    checked={b.paid}
                    onCheckedChange={(v) => patchBudget(b.id, { paid: v })}
                    aria-label={`Mark ${b.item.trim() || `budget item ${i + 1}`} as ${b.paid ? 'not paid' : 'paid'}`}
                  />
                  {b.paid ? 'paid' : 'owed'}
                </span>
                <button
                  type="button"
                  onClick={() => removeBudgetRow(b.id)}
                  aria-label={`Delete ${b.item.trim() || `budget row ${i + 1}`}`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <Button type="button" variant="outline" size="sm" onClick={addBudgetRow}>
            <Plus className="size-3.5" aria-hidden="true" /> Add cost
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="event-agenda">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Run of show — sorted by time, untimed rows last</p>
          <span className="text-xs tabular-nums text-muted-foreground">
            {event.agenda.length} of {AGENDA_CAP} rows
          </span>
        </div>
        {event.agenda.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            No agenda yet. A time and a line each — the display sorts itself as you type the times.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5" aria-label="Run of show">
            {sortedAgenda.map((a, i) => (
              <li key={a.id} className="flex flex-wrap items-center gap-2 rounded-lg border bg-background px-2 py-1.5">
                <Input
                  type="time"
                  value={a.time}
                  onChange={(e) => patchAgenda(a.id, { time: e.target.value })}
                  aria-label={`Start time of agenda row ${i + 1}`}
                  className="h-8 w-32 shrink-0 text-sm tabular-nums"
                />
                <Input
                  value={a.item}
                  onChange={(e) => patchAgenda(a.id, { item: e.target.value })}
                  placeholder="What happens"
                  aria-label={`Agenda row ${i + 1}`}
                  className="h-8 min-w-[9rem] flex-1 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeAgendaRow(a.id)}
                  aria-label={`Delete agenda row ${i + 1}${a.item.trim() ? `, ${a.item.trim()}` : ''}`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={addAgendaRow}>
            <Plus className="size-3.5" aria-hidden="true" /> Add row
          </Button>
          {agendaCapped && (
            <p className="text-xs text-amber-600" aria-live="polite">
              {AGENDA_CAP} rows is the agenda&apos;s cap — a run of show fits on one screen for a reason.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="event-checklist">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Checklist — who does what before the day</p>
          <span className="text-xs tabular-nums text-muted-foreground">
            {event.checklist.length > 0 ? `${plural(doneCount, 'item')} done · ` : ''}
            {event.checklist.length} of {CHECKLIST_CAP}
          </span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Label htmlFor="event-checklist-input" className="sr-only">
            New checklist item
          </Label>
          <Input
            id="event-checklist-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addChecklistItem()}
            placeholder="What needs doing? Type and press Enter"
            className="h-9"
          />
          <Button type="button" onClick={addChecklistItem} disabled={!draft.trim()}>
            <Plus className="size-4" aria-hidden="true" /> Add
          </Button>
        </div>
        {event.checklist.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            Nothing yet — chairs to borrow, cakes to order, playlists to charge.
          </p>
        ) : (
          <ul className="mt-3 space-y-1.5" aria-label="Event checklist">
            {event.checklist.map((c) => (
              <li key={c.id} className="group flex items-center gap-2 rounded-lg border bg-background px-2 py-2">
                <button
                  type="button"
                  onClick={() => patchChecklist(c.id, { done: !c.done })}
                  aria-label={c.done ? `Mark ${c.text} as open` : `Mark ${c.text} as done`}
                  aria-pressed={c.done}
                  className={cn(
                    'flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                    c.done ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary',
                  )}
                >
                  {c.done && <Check className="size-3" aria-hidden="true" />}
                </button>
                {editId === c.id ? (
                  <Input
                    autoFocus
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit()
                      if (e.key === 'Escape') {
                        setEditId(null)
                        setEditText('')
                      }
                    }}
                    onBlur={commitEdit}
                    aria-label="Edit checklist item"
                    className="h-8 flex-1 text-sm"
                  />
                ) : (
                  <span
                    onDoubleClick={() => startEdit(c)}
                    className={cn('flex-1 cursor-default text-sm leading-relaxed', c.done && 'text-muted-foreground line-through')}
                    title="Double-click to edit"
                  >
                    {c.text.trim() === '' ? <span className="text-muted-foreground">(empty item)</span> : c.text}
                  </span>
                )}
                <span className="flex shrink-0 items-center gap-1.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
                  {editId !== c.id && (
                    <button
                      type="button"
                      onClick={() => startEdit(c)}
                      aria-label={`Edit ${c.text.trim() || 'this item'}`}
                      className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeChecklistItem(c.id)}
                    aria-label={`Delete ${c.text.trim() || 'this item'}`}
                    className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {checklistCapped && (
          <p className="mt-3 text-xs text-amber-600" aria-live="polite">
            {CHECKLIST_CAP} items is the checklist&apos;s cap — a party list, not a life audit.
          </p>
        )}
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="event-export">
        <p className="text-xs font-medium text-muted-foreground">Take the plan with you</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void copyPlan()} disabled={!hasAnything}>
            <Copy className="size-3.5" aria-hidden="true" /> Copy the plan as text
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={downloadJson} disabled={!hasAnything}>
            <Download className="size-3.5" aria-hidden="true" /> Download JSON
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={pick}>
            <Upload className="size-3.5" aria-hidden="true" /> Import JSON
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setPlanOpen((v) => !v)}>
            {planOpen ? 'Hide the text' : 'View the text'}
          </Button>
        </div>
        {note && (
          <p className={cn('mt-2 text-xs', note.kind === 'warn' ? 'text-amber-600' : 'text-muted-foreground')} aria-live="polite">
            {note.text}
          </p>
        )}
        {planOpen && (
          <pre
            className="mt-3 max-h-72 overflow-auto rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed whitespace-pre-wrap"
            aria-label="The plan as plain text"
          >
            {planText}
          </pre>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          The copy is structured plain text — event, countdown, RSVP tally, budget, agenda, checklist — and pastes
          cleanly into a chat thread or a doc. Import replaces the whole plan, and only after a confirm.
        </p>
        {fileInput}
      </div>

      <PrivacyStrip detail="Everything on this page lives in this browser's localStorage under one key — kontivo-event-v1 — with no account, no sync and no server: nothing leaves the device. Clear everything deletes the whole plan, state and stored key together; so does wiping your browser data." />
    </div>
  )
}
