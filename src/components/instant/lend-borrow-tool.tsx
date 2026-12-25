'use client'

// Lend & Borrow — the two-sided register of who has whose things, in this
// tab: a title for the register, an optional footer contact carried onto the
// export, and up to sixty entries, each facing one of two fixed ways — lent
// out (rust) or borrowed in (green), each with its constant dot — with an
// item, a person (free text, hashed to a stable warm dot: same person, same
// dot), an out date as free text ("Mar 3" parses; "before the move" stays
// verbatim), a promised-back as free text, a returned toggle with a
// returned-on as free text, and a note. The math is honest and small:
// days-out printed for still-out entries whose out date parses, today
// included; overdue when the promised-back parses and is before today; due
// soon when it falls within the next seven days, today included. What does
// not parse stays verbatim with a dash — never a made-up number — and the
// verbatim promised-backs sit out of the watchlist, counted ("2 sit out —
// dates as written"). The watchlist gathers the still-out entries that are
// overdue or due within the window, highlighted in manual row order — a
// pointer, never a reorder, and never a reminder: no notifications exist
// here; it points when you open the page, and that is all it claims. A
// counts band runs with the register — lent out, borrowed in, returned,
// still out — where lent out and borrowed in split the still-out count and
// returned is everything back. The amber flags are counted, never blocking:
// the same item + person entered twice, unparsed dates ("as written"), and
// a returned entry with no returned-on ("returned, day not written").
// Deleting an entry is one step and the toast says what went; erasing
// everything is two steps. One renderer builds the register and feeds every
// consumer — the live preview, the standalone HTML export with zero
// JavaScript (the counts band, the flags, the watchlist, two sections in
// fixed order, and a footer that says the file carries no script) and the
// print path on A4 portrait — so the register you look at is the register
// you get. Storage is this browser only, under kontivo-lend-borrow-v1;
// nothing uploads, nothing syncs. A sample of eight entries — the ladder to
// Mr. Ravi overdue, the punch bowl from Didi due soon, the story books to
// Meera "after exams", the drill returned — loads on first visit, with one
// deliberate duplicate pair and four as-written dates so the honest edges
// are visible before you type. The neighbors are named: Home Inventory
// itemizes what you own, Local Checklist keeps one-off lists, Todo holds
// the tasks — nothing tracked who has whose ladder; this one does.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ArrowRightLeft, Check, ChevronDown, ChevronUp, Copy, Download, Plus, Printer, RotateCcw, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** The two ways an entry faces. The dot color is constant per direction
 *  across the panel, the preview, the export and the printout. */
type Direction = 'lent' | 'borrowed'

/** One entry. Dates are free text on purpose — what parses feeds the
 *  arithmetic, what does not stays verbatim, never a made-up number. */
interface EntryRow {
  id: string
  direction: Direction
  /** The thing itself: "the ladder", "the punch bowl". */
  item: string
  /** Free text, hashed to a stable warm dot — same person, same dot. */
  person: string
  /** The day it changed hands. */
  outDate: string
  /** The day it is promised back. */
  promisedBack: string
  /** Toggled when the thing has come home. */
  returned: boolean
  /** The day it came home — only meaningful when returned is on. */
  returnedOn: string
  note: string
}

/** The full persisted shape — also the JSON export/import shape. */
interface RegisterStore {
  title: string
  footer: string
  entries: EntryRow[]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-lend-borrow-v1'
/** Sixty is the cap, named again where it binds — in the add card, on the
 *  disabled buttons, in the validators and in the honest-limits line. */
const MAX_ENTRIES = 60
const MAX_TITLE = 80
const MAX_FOOTER = 160
const MAX_ITEM = 80
const MAX_PERSON = 60
const MAX_DATE = 40
const MAX_NOTE = 240

const DIRECTIONS: ReadonlyArray<{ key: Direction; name: string; dot: string; chipBg: string; chipInk: string }> = [
  { key: 'lent', name: 'Lent out', dot: '#a14536', chipBg: 'rgba(161,69,54,.13)', chipInk: '#8f3c2f' },
  { key: 'borrowed', name: 'Borrowed in', dot: '#33604a', chipBg: 'rgba(51,96,74,.16)', chipInk: '#33604a' },
]
const DIRECTION_MAP = Object.fromEntries(DIRECTIONS.map((d) => [d.key, d] as const)) as Record<Direction, (typeof DIRECTIONS)[number]>

/** The watchlist window: promised-backs that parse and land between today
 *  and seven days out. Rows already past print as overdue — history, named. */
const WATCH_DAYS = 7

/** A stable warm dot per person: hashed, not random, no blue in the set —
 *  the register is a kitchen drawer, not a dashboard. */
const PERSON_DOTS: ReadonlyArray<string> = ['#8b5e2a', '#a14536', '#b45309', '#33604a', '#57534e', '#7c2d12', '#4a5d23', '#8c6d1f']

// The register's fixed look: the house paper ground, ink text, one green
// accent, amber #b45309 for every flag — not a theme panel on purpose; the
// brief is who has what, not the skins.
const LB_BG = '#fbf7ee'
const LB_TEXT = '#241c11'
const LB_MUTED = '#6f6455'
const LB_ACCENT = '#33604a'
const LB_EDGE = 'rgba(36,28,17,.14)'
const LB_AMBER = '#b45309'
const LB_AMBER_INK = '#7c2d12'
const LB_AMBER_EDGE = 'rgba(180,83,9,.45)'
const LB_AMBER_WASH = 'rgba(180,83,9,.08)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'lend-borrow-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'lend-borrow-print-root'

const SELECT_CLS = 'min-h-11 sm:h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

const DAY_MS = 24 * 60 * 60 * 1000

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  export document — no exceptions. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

/** "row 1" · "rows 1 and 10" · "rows 1, 3 and 7". */
function rowList(ns: number[]): string {
  if (ns.length === 1) return `row ${ns[0]}`
  if (ns.length === 2) return `rows ${ns[0]} and ${ns[1]}`
  return `rows ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`
}

/** A stable dot color for a free-text person: hashed, not random. */
function personDot(person: string): string {
  const r = person.trim().toLowerCase() || 'unnamed'
  let h = 0
  for (let i = 0; i < r.length; i++) h = (h * 31 + r.charCodeAt(i)) >>> 0
  return PERSON_DOTS[h % PERSON_DOTS.length]
}

const MONTHS: ReadonlyArray<string> = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function monthIndex(word: string): number | null {
  const w = word.toLowerCase().replace(/\.$/, '')
  if (w.length < 3) return null
  const i = MONTHS.indexOf(w.slice(0, 3))
  return i < 0 ? null : i
}

/**
 * Parse a free-text date into a local Date, honestly. Accepted: "2026-01-06",
 * "2026/1/6", "Jan 6", "6 Jan", "Nov 3, 2025", "6 January 2026", ordinals
 * tolerated. A bare month-and-day defaults to the current year. Anything
 * else — "before the move", "after exams", "when the quilt is done" —
 * returns null and the caller keeps the text verbatim. Never a made-up
 * number.
 */
function parseDateLoose(raw: string): Date | null {
  const t = raw.trim()
  if (!t) return null
  const mk = (y: number, mo: number, d: number): Date | null => {
    const date = new Date(y, mo, d)
    if (date.getFullYear() !== y || date.getMonth() !== mo || date.getDate() !== d) return null
    return date
  }
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(t)
  if (iso) return mk(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const now = new Date()
  // "6 Mar", "6 March 2026", "2 Mar, 2026"
  const dmy = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\.?(?:,?\s+(\d{4}))?$/i.exec(t)
  if (dmy) {
    const mo = monthIndex(dmy[2])
    if (mo === null) return null
    return mk(Number(dmy[3] ?? now.getFullYear()), mo, Number(dmy[1]))
  }
  // "Mar 3", "March 3, 2026", "Feb 14"
  const mdy = /^([a-z]{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/i.exec(t)
  if (mdy) {
    const mo = monthIndex(mdy[1])
    if (mo === null) return null
    return mk(Number(mdy[3] ?? now.getFullYear()), mo, Number(mdy[2]))
  }
  return null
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

function startOfToday(): Date {
  const t = new Date()
  return new Date(t.getFullYear(), t.getMonth(), t.getDate())
}

/** Today's date as an yyyy-mm-dd string, n days from now — the sample's
 *  dates are relative so the watchlist is live on every first visit. */
function isoIn(days: number): string {
  const t = startOfToday()
  const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** "today" · "tomorrow" · "in 6 days" · "yesterday" · "12 days ago". */
function followupWhen(daysUntil: number): string {
  if (daysUntil === 0) return 'today'
  if (daysUntil === 1) return 'tomorrow'
  if (daysUntil === -1) return 'yesterday'
  if (daysUntil > 0) return `in ${daysUntil} days`
  return `${-daysUntil} days ago`
}

/** The still-out clock: "out today" · "1 day out" · "12 days out". */
function daysOutPhrase(diff: number): string {
  if (diff === 0) return 'out today'
  return `${plural(diff, 'day')} out`
}

/** The promised-back clock: "overdue 3 days" · "due today" · "due tomorrow"
 *  · "due in 4 days". */
function dueWhen(daysUntil: number): string {
  if (daysUntil < 0) return `overdue ${plural(-daysUntil, 'day')}`
  if (daysUntil === 0) return 'due today'
  if (daysUntil === 1) return 'due tomorrow'
  return `due in ${plural(daysUntil, 'day')}`
}

interface PromisedRead {
  state: 'none' | 'written' | 'ok'
  daysUntil: number | null
  overdue: boolean
  dueSoon: boolean
}

/** Read a promised-back: none, as-written (no date), or parsed with its
 *  clock. overdue is before today; dueSoon is today → today+7. watch is
 *  true only for still-out entries, which the caller knows. */
function readPromised(raw: string, today: Date): PromisedRead {
  const t = raw.trim()
  if (t === '') return { state: 'none', daysUntil: null, overdue: false, dueSoon: false }
  const d = parseDateLoose(t)
  if (d === null) return { state: 'written', daysUntil: null, overdue: false, dueSoon: false }
  const du = daysBetween(today, d)
  return { state: 'ok', daysUntil: du, overdue: du < 0, dueSoon: du >= 0 && du <= WATCH_DAYS }
}

/** Rows sharing an item + person pair (case-insensitive, both non-empty)
 *  map to their 0-based partner indexes. Counted, never blocked. */
function dupPartners(entries: EntryRow[]): Map<number, number[]> {
  const byKey = new Map<string, number[]>()
  entries.forEach((e, i) => {
    const it = e.item.trim().toLowerCase()
    const p = e.person.trim().toLowerCase()
    if (it === '' || p === '') return
    const key = `${it}\n${p}`
    byKey.set(key, [...(byKey.get(key) ?? []), i])
  })
  const out = new Map<number, number[]>()
  for (const rows of byKey.values()) {
    if (rows.length < 2) continue
    for (const i of rows) out.set(i, rows.filter((j) => j !== i))
  }
  return out
}

interface FlagItem {
  n: number
  field: string
  raw: string
}

interface RegisterFlags {
  /** Any non-empty date field that did not parse — out date, promised-back,
   *  returned-on. Counted as written; the math stays a dash. */
  writtenDates: FlagItem[]
  /** Returned entries whose returned-on is empty. */
  noReturnedOn: number[]
  /** Still-out entries overdue or due within the window, 1-based, in
   *  manual row order. */
  watchRows: number[]
  /** Still-out rows whose promised-back is as-written — they sit out of
   *  the watchlist and are counted ("2 sit out — dates as written"). */
  writtenPromised: number[]
}

/** Every honesty flag in one pass. The banner and the watchlist both read
 *  this. A future-parsed out date is not a counted flag — its dash and
 *  reason print inline on the entry, where it is typed. */
function registerFlags(entries: EntryRow[], today: Date): RegisterFlags {
  const writtenDates: FlagItem[] = []
  const noReturnedOn: number[] = []
  const watchRows: number[] = []
  const writtenPromised: number[] = []
  entries.forEach((e, i) => {
    const n = i + 1
    const out = e.outDate.trim()
    if (out !== '' && parseDateLoose(out) === null) writtenDates.push({ n, field: 'out date', raw: out })
    const promised = e.promisedBack.trim()
    if (promised !== '') {
      const d = parseDateLoose(promised)
      if (d === null) {
        writtenDates.push({ n, field: 'promised-back', raw: promised })
        if (!e.returned) writtenPromised.push(n)
      } else if (!e.returned) {
        const du = daysBetween(today, d)
        if (du < 0 || du <= WATCH_DAYS) watchRows.push(n)
      }
    }
    const back = e.returnedOn.trim()
    if (back !== '' && parseDateLoose(back) === null) writtenDates.push({ n, field: 'returned-on', raw: back })
    if (e.returned && back === '') noReturnedOn.push(n)
  })
  return { writtenDates, noReturnedOn, watchRows, writtenPromised }
}

interface Counts {
  lentOut: number
  borrowedIn: number
  returned: number
  stillOut: number
}

/** The counts band partitions the register: still-out splits by direction,
 *  returned is everything back — lent out + borrowed in = still out, and
 *  returned + still out = the whole register. */
function countsFor(entries: EntryRow[]): Counts {
  let lentOut = 0
  let borrowedIn = 0
  let returned = 0
  for (const e of entries) {
    if (e.returned) returned += 1
    else if (e.direction === 'lent') lentOut += 1
    else borrowedIn += 1
  }
  return { lentOut, borrowedIn, returned, stillOut: lentOut + borrowedIn }
}

/** The one printed line, exactly as the brief wrote it. */
function countsLine(c: Counts): string {
  return `lent out ${c.lentOut} \u00B7 borrowed in ${c.borrowedIn} \u00B7 returned ${c.returned} \u00B7 still out ${c.stillOut}`
}

// ---------- the renderer: one renderer, every consumer ----------
// lbCss(), headerMarkup(), bandMarkup(), flagsMarkup(), entryHtml(),
// sectionsMarkup(), watchlistMarkup(), registerPages() and
// buildRegisterDocument() are the single source for what this register is.
// The live preview, the exported document and the print pages all render
// their output, so nothing about an entry is ever implemented twice and the
// file cannot drift from the panel.

function lbCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${LB_BG};color:${LB_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.lb-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${LB_BG}}`,
    `${prefix}.lb-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${LB_ACCENT}}`,
    `${prefix}.lb-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.lb-rule{width:4rem;height:3px;border-radius:999px;background:${LB_ACCENT};margin:.9rem 0 1.1rem}`,
    `${prefix}.lb-band{margin:0 0 1.2rem;padding:.85rem 1rem;border:1px solid ${LB_EDGE};border-radius:.75rem;background:rgba(51,96,74,.06)}`,
    `${prefix}.lb-band-line{margin:0;font-size:1.02rem;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.lb-band-sub{margin:.3rem 0 0;font-size:.8rem;color:${LB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.lb-flags{margin:0 0 1.2rem;padding:.6rem .85rem;border:1px solid ${LB_AMBER_EDGE};border-radius:.6rem;background:${LB_AMBER_WASH}}`,
    `${prefix}.lb-flag-line{margin:.25rem 0;font-size:.85rem;color:${LB_AMBER_INK};overflow-wrap:anywhere}`,
    `${prefix}.lb-section-title{margin:1.3rem 0 .8rem;font-size:1.25rem;font-weight:700;padding-top:1.1rem;border-top:1px solid ${LB_EDGE};display:flex;align-items:center;gap:.5rem;overflow-wrap:anywhere}`,
    `${prefix}.lb-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;flex:none}`,
    `${prefix}.lb-entry{margin:0 0 .7rem;padding:.6rem .8rem .7rem;border:1px solid ${LB_EDGE};border-left:3px solid ${LB_EDGE};border-radius:.5rem;page-break-inside:avoid;break-inside:avoid}`,
    `${prefix}.lb-entry.lb-watch{background:${LB_AMBER_WASH};border-color:${LB_AMBER_EDGE}}`,
    `${prefix}.lb-entry-top{margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:.15rem .55rem}`,
    `${prefix}.lb-rownum{font-size:.7rem;color:${LB_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.lb-item{font-weight:700;font-size:1.02rem;overflow-wrap:anywhere}`,
    `${prefix}.lb-person{display:inline-flex;align-items:center;gap:.3rem;color:${LB_MUTED};font-size:.92rem;overflow-wrap:anywhere}`,
    `${prefix}.lb-person-dot{display:inline-block;width:.55rem;height:.55rem;border-radius:999px;flex:none}`,
    `${prefix}.lb-tag{margin-left:auto;font-size:.68rem;font-weight:600;letter-spacing:.05em;color:${LB_MUTED};white-space:nowrap}`,
    `${prefix}.lb-tag-back{color:${LB_ACCENT}}`,
    `${prefix}.lb-chip{display:inline-flex;align-items:center;gap:.35rem;padding:.08rem .5rem;border-radius:999px;font-size:.68rem;font-weight:600;letter-spacing:.05em;white-space:nowrap}`,
    `${prefix}.lb-line{margin:.35rem 0 0;font-size:.9rem;overflow-wrap:anywhere}`,
    `${prefix}.lb-muted{color:${LB_MUTED}}`,
    `${prefix}.lb-days{font-variant-numeric:tabular-nums;font-weight:600}`,
    `${prefix}.lb-overdue{color:${LB_AMBER_INK}}`,
    `${prefix}.lb-flag-inline{color:${LB_AMBER};font-size:.8rem;overflow-wrap:anywhere}`,
    `${prefix}.lb-note{margin:.35rem 0 0;font-size:.85rem;color:${LB_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.lb-watch-note{margin:.55rem 0 0;font-size:.85rem;color:${LB_AMBER};overflow-wrap:anywhere}`,
    `${prefix}.lb-stance{margin:.7rem 0 0;font-size:.85rem;color:rgba(36,28,17,.55);font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.lb-contact{margin:0 0 1rem;font-size:.9rem;color:${LB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.lb-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${LB_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${LB_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(header: { title: string }, entries: EntryRow[]): string {
  const title = header.title.trim() || 'Who has whose things'
  return [
    `<header class="lb-cover"><p class="lb-kicker">Lend &amp; borrow \u00B7 ${plural(entries.length, 'entry')}</p><h1 class="lb-cover-title">${escapeHtml(title)}</h1><div class="lb-rule" aria-hidden="true"></div></header>`,
  ].join('\n')
}

function bandMarkup(counts: Counts, entries: EntryRow[]): string {
  return [
    `<div class="lb-band">`,
    `<p class="lb-band-line">${countsLine(counts)}</p>`,
    `<p class="lb-band-sub">${plural(entries.length, 'entry')} in manual row order \u2014 the register never sorts itself; lent out and borrowed in split the still-out count, returned is everything back</p>`,
    `</div>`,
  ].join('\n')
}

/** The amber banner: every as-written date, every returned-without-a-day,
 *  every duplicate item + person pair — named, counted, never hidden. */
function flagsMarkup(flags: RegisterFlags, dupMap: Map<number, number[]>): string {
  const lines: string[] = []
  for (const f of flags.writtenDates) {
    lines.push(`<p class="lb-flag-line">\u201C${escapeHtml(f.raw)}\u201D on row ${f.n}'s ${f.field} did not parse \u2014 counted as written; the math stays a dash</p>`)
  }
  for (const n of flags.noReturnedOn) {
    lines.push(`<p class="lb-flag-line">row ${n} is marked returned, day not written \u2014 the day it came home is still blank</p>`)
  }
  const groups: number[][] = []
  const seen = new Set<number>()
  for (const i of [...dupMap.keys()].sort((x, y) => x - y)) {
    if (seen.has(i)) continue
    const group = [i, ...(dupMap.get(i) ?? [])].sort((x, y) => x - y)
    for (const g of group) seen.add(g)
    groups.push(group.map((g) => g + 1))
  }
  for (const g of groups) {
    lines.push(`<p class="lb-flag-line">${rowList(g)} share an item + person \u2014 counted, never blocked</p>`)
  }
  if (lines.length === 0) return ''
  return [`<div class="lb-flags">`, ...lines, `</div>`].join('\n')
}

function personHtml(person: string): string {
  const name = person.trim()
  return `<span class="lb-person"><span class="lb-person-dot" style="background:${personDot(name)}" aria-hidden="true"></span>${escapeHtml(name || 'unnamed')}</span>`
}

function dirChip(direction: Direction): string {
  const d = DIRECTION_MAP[direction]
  return `<span class="lb-chip" style="background:${d.chipBg};color:${d.chipInk}"><span class="lb-dot" style="background:${d.dot};width:.5rem;height:.5rem" aria-hidden="true"></span>${d.name.toLowerCase()}</span>`
}

function outLineHtml(e: EntryRow, today: Date): string {
  const raw = e.outDate.trim()
  if (raw === '') return `<p class="lb-line">out <span class="lb-muted">not written</span></p>`
  const d = parseDateLoose(raw)
  if (d === null) {
    return `<p class="lb-line">out ${escapeHtml(raw)} \u00B7 <span class="lb-days">\u2014</span> <span class="lb-muted">(as written)</span></p>`
  }
  if (!e.returned) {
    // Days-out is a still-out stat: the clock runs while the thing is away.
    const diff = daysBetween(d, today)
    if (diff < 0) {
      return `<p class="lb-line">out ${escapeHtml(raw)} \u00B7 <span class="lb-days">\u2014</span> <span class="lb-flag-inline">parses into the future \u2014 check the year</span></p>`
    }
    return `<p class="lb-line">out ${escapeHtml(raw)} \u00B7 <span class="lb-days">${daysOutPhrase(diff)}</span></p>`
  }
  return `<p class="lb-line">out ${escapeHtml(raw)}</p>`
}

function promisedLineHtml(e: EntryRow, today: Date): string {
  const raw = e.promisedBack.trim()
  if (raw === '') return ''
  if (e.returned) {
    // Settled debt: the promise prints as written, no clock.
    return `<p class="lb-line">promised back ${escapeHtml(raw)}</p>`
  }
  const pr = readPromised(raw, today)
  if (pr.state === 'written') {
    return `<p class="lb-line">promised back ${escapeHtml(raw)} <span class="lb-muted">(as written \u2014 the watchlist sits it out)</span></p>`
  }
  if (pr.state === 'none') return ''
  const cls = pr.overdue ? 'lb-days lb-overdue' : 'lb-days'
  return `<p class="lb-line">promised back ${escapeHtml(raw)} \u00B7 <span class="${cls}">${dueWhen(pr.daysUntil ?? 0)}</span></p>`
}

function returnedLineHtml(e: EntryRow, today: Date): string {
  if (!e.returned) return ''
  const raw = e.returnedOn.trim()
  if (raw === '') {
    return `<p class="lb-line">returned \u00B7 <span class="lb-flag-inline">day not written</span></p>`
  }
  const d = parseDateLoose(raw)
  if (d === null) {
    return `<p class="lb-line">returned ${escapeHtml(raw)} <span class="lb-muted">(as written)</span></p>`
  }
  return `<p class="lb-line">returned ${escapeHtml(raw)} \u00B7 <span class="lb-days">back ${followupWhen(daysBetween(today, d))}</span></p>`
}

function dupLineHtml(e: EntryRow, i: number, dupMap: Map<number, number[]>): string {
  const partners = dupMap.get(i)
  if (!partners || partners.length === 0) return ''
  return `<p class="lb-line"><span class="lb-flag-inline">same item + person as ${rowList(partners.map((p) => p + 1))} \u2014 counted, never blocked</span></p>`
}

function entryHtml(e: EntryRow, i: number, today: Date, dupMap: Map<number, number[]>): string {
  const item = e.item.trim()
  const note = e.note.trim()
  const pr = readPromised(e.promisedBack, today)
  const watch = !e.returned && (pr.overdue || pr.dueSoon)
  const statusTag = e.returned
    ? `<span class="lb-tag lb-tag-back">returned</span>`
    : `<span class="lb-tag">still out</span>`
  return [
    `<div class="lb-entry${watch ? ' lb-watch' : ''}">`,
    `<p class="lb-entry-top"><span class="lb-rownum">#${i + 1}</span><span class="lb-item">${escapeHtml(item || 'Untitled item')}</span>${personHtml(e.person)}${statusTag}${dirChip(e.direction)}</p>`,
    outLineHtml(e, today),
    promisedLineHtml(e, today),
    returnedLineHtml(e, today),
    dupLineHtml(e, i, dupMap),
    note !== '' ? `<p class="lb-note">${escapeHtml(note)}</p>` : '',
    `</div>`,
  ].filter((l) => l !== '').join('\n')
}

/** Two sections in fixed order — lent out, then borrowed in — cards keeping
 *  the manual row order; the register never sorts itself, empty sections
 *  say so. */
function sectionsMarkup(entries: EntryRow[], today: Date, dupMap: Map<number, number[]>): string {
  return DIRECTIONS.map((d) => {
    const rows = entries.map((e, i) => ({ e, i })).filter(({ e }) => e.direction === d.key)
    const cards = rows.map(({ e, i }) => entryHtml(e, i, today, dupMap)).join('\n')
    return [
      `<section><h3 class="lb-section-title"><span class="lb-dot" style="background:${d.dot}" aria-hidden="true"></span>${d.name.toLowerCase()} \u00B7 ${rows.length}</h3>`,
      rows.length === 0 ? `<p class="lb-line lb-muted">none yet</p>` : cards,
      `</section>`,
    ].join('\n')
  }).join('\n')
}

/** The watchlist: still-out entries overdue or due within the window, in
 *  manual row order — a highlight, never a reorder, and never a reminder. */
function watchlistMarkup(entries: EntryRow[], today: Date, flags: RegisterFlags): string {
  const items = flags.watchRows
    .map((n) => {
      const e = entries[n - 1]
      const pr = readPromised(e.promisedBack, today)
      const when = pr.daysUntil !== null ? dueWhen(pr.daysUntil) : ''
      return [
        `<div class="lb-entry lb-watch">`,
        `<p class="lb-entry-top"><span class="lb-rownum">#${n}</span><span class="lb-item">${escapeHtml(e.item.trim() || 'Untitled item')}</span>${personHtml(e.person)}</p>`,
        `<p class="lb-line">promised back ${escapeHtml(e.promisedBack.trim())} \u00B7 <span class="lb-days${pr.overdue ? ' lb-overdue' : ''}">${when}</span></p>`,
        `</div>`,
      ].join('\n')
    })
    .join('\n')
  const notes: string[] = []
  notes.push(
    items !== ''
      ? items
      : `<p class="lb-line lb-muted">Nothing is overdue or due in the next ${WATCH_DAYS} days \u2014 the watchlist stays empty.</p>`,
  )
  if (flags.writtenPromised.length > 0) {
    const w = flags.writtenPromised.length
    notes.push(`<p class="lb-watch-note">${w === 1 ? '1 sits out' : `${w} sit out`} \u2014 dates as written; the watchlist only reads dates that parse.</p>`)
  }
  notes.push(`<p class="lb-stance">Manual row order is never reordered \u2014 the watchlist only points, and it reminds no one: no notifications exist here; it points when you open the page, and that is all it claims.</p>`)
  return notes.join('\n')
}

function registerPages(header: { title: string }, entries: EntryRow[], today: Date): string[] {
  const counts = countsFor(entries)
  const dupMap = dupPartners(entries)
  const flags = registerFlags(entries, today)
  const page1 = [
    `<div class="lb-page">`,
    headerMarkup(header, entries),
    bandMarkup(counts, entries),
    flagsMarkup(flags, dupMap),
    `<h2 class="lb-section-title"><span class="lb-dot" style="background:${LB_AMBER}" aria-hidden="true"></span>The still-out watchlist \u00B7 overdue or due within ${WATCH_DAYS} days</h2>`,
    watchlistMarkup(entries, today, flags),
    `</div>`,
  ].join('\n')
  const pages: string[] = [page1]
  if (entries.length > 0) {
    pages.push(
      [
        `<div class="lb-page">`,
        `<h2 class="lb-section-title">The register \u00B7 two sections in fixed order</h2>`,
        sectionsMarkup(entries, today, dupMap),
        `</div>`,
      ].join('\n'),
    )
  }
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the
// counts band, the flags, the watchlist, the two sections — and zero
// JavaScript, because a register's navigation is scrolling, which is what
// pages do without script. The footer says so, plainly.
function buildRegisterDocument(header: { title: string; footer: string }, entries: EntryRow[], today: Date): string {
  const title = escapeHtml(header.title.trim() || 'Who has whose things')
  const pages = registerPages(header, entries, today).join('\n')
  const contact = header.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.lb-root{max-width:44rem;width:100%}',
    lbCss('.lb-root', '.lb-root '),
    '</style></head><body><main class="lb-root">',
    pages,
    contact ? `<p class="lb-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="lb-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Lend &amp; Borrow</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage: validate everything, refuse by name, never half-apply ----------

type Validated = { ok: true; store: RegisterStore } | { ok: false; reason: string }

/**
 * The whole shape is checked before anything applies — for the stored key
 * on mount and for an imported file alike. The first defect refuses with
 * the row and field named ("entry 5's direction is neither "lent" nor
 * "borrowed""), and nothing is applied half-way: a register over the cap is
 * refused, not truncated. A missing entry id is repaired on the way in —
 * ids are plumbing, not data, and the entry itself is whole.
 */
function validateRegister(raw: unknown, source: string): Validated {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, reason: `${source} is not an object` }
  }
  const e = raw as Record<string, unknown>
  if (typeof e.title !== 'string') return { ok: false, reason: `${source}'s title is not text` }
  if (typeof e.footer !== 'string') return { ok: false, reason: `${source}'s footer contact is not text` }
  if (!Array.isArray(e.entries)) return { ok: false, reason: `${source}'s entries are not a list` }
  if (e.entries.length > MAX_ENTRIES) {
    return { ok: false, reason: `${source} holds ${e.entries.length} entries \u2014 ${MAX_ENTRIES} is the cap` }
  }
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
  const entries: EntryRow[] = []
  for (let i = 0; i < e.entries.length; i++) {
    const r = e.entries[i]
    const n = i + 1
    if (!isObj(r)) return { ok: false, reason: `entry ${n} is not an object` }
    for (const [field, value] of [
      ['item', r.item],
      ['person', r.person],
      ['out date', r.outDate],
      ['promised-back', r.promisedBack],
      ['returned-on', r.returnedOn],
      ['note', r.note],
    ] as const) {
      if (typeof value !== 'string') return { ok: false, reason: `entry ${n}'s ${field} is not text` }
    }
    if (typeof r.returned !== 'boolean') return { ok: false, reason: `entry ${n}'s returned toggle is not on or off` }
    if (r.direction !== 'lent' && r.direction !== 'borrowed') {
      return { ok: false, reason: `entry ${n}'s direction is neither "lent" nor "borrowed"` }
    }
    entries.push({
      id: typeof r.id === 'string' && r.id !== '' ? r.id : mkId(),
      direction: r.direction,
      item: (r.item as string).slice(0, MAX_ITEM),
      person: (r.person as string).slice(0, MAX_PERSON),
      outDate: (r.outDate as string).slice(0, MAX_DATE),
      promisedBack: (r.promisedBack as string).slice(0, MAX_DATE),
      returned: r.returned,
      returnedOn: (r.returnedOn as string).slice(0, MAX_DATE),
      note: (r.note as string).slice(0, MAX_NOTE),
    })
  }
  return {
    ok: true,
    store: {
      title: e.title.slice(0, MAX_TITLE),
      footer: e.footer.slice(0, MAX_FOOTER),
      entries,
    },
  }
}

type StoredRead = { ok: true; store: RegisterStore | null } | { ok: false; reason: string }

/** Read the key back. Nothing stored — ok with null, and the sample fills
 *  in. Anything defective — refused with the defect named, and nothing of
 *  it is applied. */
function readStored(): StoredRead {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ok: true, store: null }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return { ok: false, reason: 'the stored register is not valid JSON' }
    }
    const res = validateRegister(parsed, 'the stored register')
    if (!res.ok) return { ok: false, reason: res.reason }
    return { ok: true, store: res.store }
  } catch {
    return { ok: false, reason: 'the browser refused to read the stored register' }
  }
}

// ---------- the sample ----------

// One register whose content doubles as the tool's own documentation: eight
// entries across both directions — the ladder to Mr. Ravi overdue, the punch
// bowl from Didi due soon, the pressure cooker to the neighbors with no
// promised-back written, the extension cord from Arun ("early April"), the
// story books to Meera ("after exams"), the sewing machine from Aunty Rina
// with both dates as-written, the drill returned with its day written, and
// the ladder to Mr. Ravi again — a returned entry with no returned-on and
// the register's one deliberate duplicate pair. Dates sit relative to today
// so the watchlist is live on every first visit.
type EntrySeed = Omit<EntryRow, 'id'>

function sampleRegister(): RegisterStore {
  const seeds: ReadonlyArray<EntrySeed> = [
    { direction: 'lent', item: 'the ladder', person: 'Mr. Ravi', outDate: 'Mar 3', promisedBack: isoIn(-2), returned: false, returnedOn: '', note: 'Borrowed for the gutters \u2014 knock twice, the doorbell is shy.' },
    { direction: 'borrowed', item: 'the punch bowl', person: 'Didi', outDate: isoIn(-9), promisedBack: isoIn(3), returned: false, returnedOn: '', note: 'For the Sunday gathering; the lid goes back with it.' },
    { direction: 'lent', item: 'the pressure cooker', person: 'the neighbors', outDate: '2 Mar', promisedBack: '', returned: false, returnedOn: '', note: 'The gasket ring went with it \u2014 part of the deal.' },
    { direction: 'borrowed', item: 'the extension cord', person: 'Arun', outDate: 'Feb 14', promisedBack: 'early April', returned: false, returnedOn: '', note: 'The eight-metre one with the taped clip.' },
    { direction: 'lent', item: 'the story books', person: 'Meera', outDate: 'Mar 10', promisedBack: 'after exams', returned: false, returnedOn: '', note: 'Five paperbacks in the blue tote \u2014 the list is written inside the cover.' },
    { direction: 'borrowed', item: 'the sewing machine', person: 'Aunty Rina', outDate: 'late February', promisedBack: 'when the quilt is done', returned: false, returnedOn: '', note: 'Sits by the window; oil it before it goes back.' },
    { direction: 'lent', item: 'the drill', person: 'Dev', outDate: isoIn(-40), promisedBack: isoIn(-20), returned: true, returnedOn: isoIn(-12), note: 'The bits box went with it and came back too.' },
    { direction: 'lent', item: 'the ladder', person: 'Mr. Ravi', outDate: isoIn(-30), promisedBack: '', returned: true, returnedOn: '', note: 'The first ladder trip \u2014 back whole; the day went unwritten, and the pair is flagged, never merged.' },
  ]
  const entries: EntryRow[] = seeds.map((s) => ({ id: mkId(), ...s }))
  return {
    title: 'who has whose things',
    footer: 'Returning something? Knock twice \u2014 the doorbell is shy.',
    entries,
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  lbCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays out the header, the
// counts band, the flags, the watchlist and the two sections — the browser's
// own dialog turns that into the PDF, A4 PORTRAIT on purpose: a register is
// a list to pin on the fridge, not a spreadsheet to scroll sideways.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.lb-print-page{page-break-after:always}',
  '.lb-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  lbCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- small shared pieces ----------

function TextField({ id, label, value, onChange, placeholder, max, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; max: number; hint?: string }) {
  return (
    // min-w-0: a grid child shrinks to the track instead of pushing the card
    // past the viewport with the input's intrinsic size (the 375px bug).
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className="mt-1.5 h-11 sm:h-9" />
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function ToggleChip({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'h-11 shrink-0 gap-1.5 px-2.5 text-xs sm:h-8',
        active ? 'bg-primary text-primary-foreground hover:bg-primary' : 'text-muted-foreground',
      )}
    >
      {children}
    </Button>
  )
}

// size-11 on touch, smaller once a pointer is precise: the 44px floor is a
// finger's floor, not a mouse's.
function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground sm:size-7" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function LendBorrowTool() {
  // Empty everything on both server and client for the first render; the
  // stored register arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the register is never less than whole.
  const [title, setTitle] = useState('')
  const [footer, setFooter] = useState('')
  const [entries, setEntries] = useState<EntryRow[]>([])
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [today, setToday] = useState(() => startOfToday())
  // Set by Erase everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty register.
  const skipSaveRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, footer, entries }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, footer, entries, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical. A stored register is applied
  // only when it validates whole; a defective one is refused with the
  // defect named and the sample fills in — never a half-applied state.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = readStored()
      if (stored.ok && stored.store) {
        setTitle(stored.store.title)
        setFooter(stored.store.footer)
        setEntries(stored.store.entries)
      } else {
        if (!stored.ok) {
          toast.error(`The stored register was refused: ${stored.reason} \u2014 the sample register fills in instead.`)
        }
        const sample = sampleRegister()
        setTitle(sample.title)
        setFooter(sample.footer)
        setEntries(sample.entries)
      }
      setToday(startOfToday())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const counts = useMemo(() => countsFor(entries), [entries])
  const dupMap = useMemo(() => dupPartners(entries), [entries])
  const flags = useMemo(() => registerFlags(entries, today), [entries, today])
  const hasContent = entries.length > 0

  // Group bounds for the move buttons: an entry moves within its own
  // direction only, so the two sections never interleave in the editor.
  const groupBounds = useMemo(() => {
    const first: Partial<Record<Direction, number>> = {}
    const last: Partial<Record<Direction, number>> = {}
    entries.forEach((e, i) => {
      if (first[e.direction] === undefined) first[e.direction] = i
      last[e.direction] = i
    })
    return { first, last }
  }, [entries])

  const updateEntry = (id: string, patch: Partial<Omit<EntryRow, 'id'>>) =>
    setEntries((cur) => cur.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  // Moving swaps with the nearest entry of the same direction — a manual
  // act by the person typing, never an automatic reorder.
  const moveEntry = (id: string, dir: -1 | 1) => {
    setEntries((cur) => {
      const idx = cur.findIndex((e) => e.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      if (cur[to].direction !== cur[idx].direction) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  // Deleting is one step; the toast says what went.
  const removeEntry = (id: string) => {
    const idx = entries.findIndex((e) => e.id === id)
    if (idx < 0) return
    const e = entries[idx]
    const label = [e.item.trim(), e.person.trim()].filter((s) => s !== '').join(' \u2014 ') || `entry ${idx + 1}`
    const remaining = entries.length - 1
    setEntries((cur) => cur.filter((x) => x.id !== id))
    toast.info(`${label} removed \u2014 ${plural(remaining, 'entry')} left on the register`)
  }

  const addEntry = (direction: Direction) => {
    if (entries.length >= MAX_ENTRIES) {
      toast.error(`The register holds ${MAX_ENTRIES} entries \u2014 clear a row to make room`)
      return
    }
    setEntries((cur) => [...cur, { id: mkId(), direction, item: '', person: '', outDate: '', promisedBack: '', returned: false, returnedOn: '', note: '' }])
  }

  const wipeAll = () => {
    const erased = entries.length
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitle('')
    setFooter('')
    setEntries([])
    toast.info(`Cleared \u2014 ${plural(erased, 'entry')} erased from this browser`)
  }

  const loadSample = () => {
    const sample = sampleRegister()
    setTitle(sample.title)
    setFooter(sample.footer)
    setEntries(sample.entries)
    toast.info('The sample register is on the page \u2014 it replaced whatever was here')
  }

  const onImportFile = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    let raw: unknown
    try {
      raw = JSON.parse(await file.text())
    } catch {
      toast.error('import refused: the file is not valid JSON')
      return
    }
    const res = validateRegister(raw, 'the file')
    if (!res.ok) {
      toast.error(`import refused: ${res.reason}`)
      return
    }
    setTitle(res.store.title)
    setFooter(res.store.footer)
    setEntries(res.store.entries)
    toast.success(`Imported \u2014 ${plural(res.store.entries.length, 'entry')} on the register`)
  }

  // One renderer, two consumers: the preview injects the same header, band,
  // flags, watchlist and sections the export writes, and the export writes
  // the very same functions' output into the standalone document.
  const pages = useMemo(() => registerPages({ title }, entries, today), [title, entries, today])
  const exportHtml = useMemo(() => (hasContent ? buildRegisterDocument({ title, footer }, entries, today) : ''), [hasContent, title, footer, entries, today])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'lend-borrow.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasContent) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const downloadJson = () => {
    if (!hasContent) return
    try {
      const payload: RegisterStore = { title, footer, entries }
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), 'lend-borrow.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="lend-borrow-sample">
            <RotateCcw className="size-4" aria-hidden="true" /> Load the sample register
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {entries.length} of {MAX_ENTRIES} entries &middot; {plural(flags.watchRows.length, 'row')} on the watchlist
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the register \u2014 ${plural(entries.length, 'entry')} and the stored copy from this browser?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="lend-borrow-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-meta">
            <p className="text-xs font-medium text-muted-foreground">The register header</p>
            <div className="mt-3 space-y-3">
              <TextField id="lb-f-title" label="Title (free text)" value={title} onChange={setTitle} placeholder="who has whose things" max={MAX_TITLE} hint="No picker on purpose — you type exactly what you mean and every export prints it as typed." />
              <TextField id="lb-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={footer} onChange={setFooter} placeholder="Returning something? Knock twice." max={MAX_FOOTER} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-add">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <ArrowRightLeft className="size-3.5" aria-hidden="true" /> Add an entry
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              An entry faces one of two fixed ways &mdash; lent out (rust) or borrowed in (green) &mdash; and joins the bottom of the register in manual order. An item + person pair entered twice flags amber and counts, never blocks.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DIRECTIONS.map((d) => (
                <Button key={d.key} type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-2.5 text-xs sm:h-8" onClick={() => addEntry(d.key)} disabled={entries.length >= MAX_ENTRIES} aria-label={`Add a ${d.name.toLowerCase()} entry`} data-testid={`lend-borrow-add-${d.key}`}>
                  <Plus className="size-4" aria-hidden="true" />
                  <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: d.dot }} aria-hidden="true" />
                  {d.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The register, in manual order</p>
              <p className="text-xs tabular-nums text-muted-foreground">{entries.length} of {MAX_ENTRIES}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Rows print in this order &mdash; the register never sorts itself; the groups only regroup the view, and a move swaps within its own group.</p>
            {entries.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No entries yet &mdash; add one above or load the sample register.</p>
            ) : (
              <div className="mt-3 max-h-[34rem] space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {DIRECTIONS.map((d) => {
                  const rows = entries.map((e, i) => ({ e, i })).filter(({ e }) => e.direction === d.key)
                  return (
                    <div key={d.key}>
                      <p className="flex items-center gap-1.5 border-b pb-1 text-xs font-semibold text-muted-foreground">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: d.dot }} aria-hidden="true" />
                        {d.name} &middot; {rows.length}
                      </p>
                      {rows.length === 0 ? (
                        <p className="mt-2 text-xs text-muted-foreground">none yet</p>
                      ) : (
                        <div className="mt-2 space-y-2">
                          {rows.map(({ e, i }) => {
                            const dir = DIRECTION_MAP[e.direction]
                            const outRaw = e.outDate.trim()
                            const outParsed = outRaw !== '' ? parseDateLoose(outRaw) : null
                            const outWritten = outRaw !== '' && outParsed === null
                            const outFuture = outParsed !== null && !e.returned && daysBetween(outParsed, today) < 0
                            const pr = readPromised(e.promisedBack, today)
                            const backRaw = e.returnedOn.trim()
                            const backWritten = e.returned && backRaw !== '' && parseDateLoose(backRaw) === null
                            const noDay = e.returned && backRaw === ''
                            const partners = dupMap.get(i)
                            const watch = !e.returned && (pr.overdue || pr.dueSoon)
                            const canUp = groupBounds.first[e.direction] !== i
                            const canDown = groupBounds.last[e.direction] !== i
                            return (
                              <div
                                key={e.id}
                                className={cn('rounded-lg border bg-background p-2.5', watch && 'border-l-4 border-l-amber-700/80')}
                                data-testid="lend-borrow-row"
                              >
                                <div className="flex items-start gap-1.5">
                                  <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                      <span className="text-xs tabular-nums text-muted-foreground">#{i + 1}</span>
                                      {watch && <span className="text-[10px] font-semibold text-amber-700">on the watchlist</span>}
                                      {partners && <span className="text-[10px] font-semibold text-amber-700">duplicate pair</span>}
                                      {noDay && <span className="text-[10px] font-semibold text-amber-700">returned, day not written</span>}
                                      <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: personDot(e.person) }} aria-hidden="true" />
                                        {e.person.trim() || 'unnamed'}
                                      </span>
                                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: dir.dot }} aria-hidden="true" />
                                        {dir.name.toLowerCase()}
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                                      <Input value={e.item} onChange={(ev) => updateEntry(e.id, { item: ev.target.value.slice(0, MAX_ITEM) })} placeholder="Item — the ladder, the punch bowl" maxLength={MAX_ITEM} aria-label={`Item for entry ${i + 1}`} className="h-11 min-w-0 text-sm sm:h-9" />
                                      <Input value={e.person} onChange={(ev) => updateEntry(e.id, { person: ev.target.value.slice(0, MAX_PERSON) })} placeholder="Person — Mr. Ravi, Didi" maxLength={MAX_PERSON} aria-label={`Person for entry ${i + 1}`} className="h-11 min-w-0 text-sm sm:h-9" />
                                    </div>
                                    <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[7.5rem_minmax(0,1fr)]">
                                      <div className="flex items-center gap-1.5">
                                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: dir.dot }} aria-hidden="true" />
                                        <select
                                          value={e.direction}
                                          onChange={(ev) => updateEntry(e.id, { direction: ev.target.value as Direction })}
                                          aria-label={`Direction for entry ${i + 1}`}
                                          className={cn(SELECT_CLS, 'min-w-0 flex-1')}
                                        >
                                          {DIRECTIONS.map((dd) => (
                                            <option key={dd.key} value={dd.key}>{dd.name}</option>
                                          ))}
                                        </select>
                                      </div>
                                      <Input value={e.outDate} onChange={(ev) => updateEntry(e.id, { outDate: ev.target.value.slice(0, MAX_DATE) })} placeholder="Out — Mar 3, 2026-03-03, before the move" maxLength={MAX_DATE} aria-label={`Out date for entry ${i + 1}`} className={cn('h-11 min-w-0 font-mono text-xs sm:h-9', outWritten && 'border-amber-700/60')} />
                                    </div>
                                    <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                                      <Input value={e.promisedBack} onChange={(ev) => updateEntry(e.id, { promisedBack: ev.target.value.slice(0, MAX_DATE) })} placeholder="Promised back — Apr 1, after exams" maxLength={MAX_DATE} aria-label={`Promised back for entry ${i + 1}`} className={cn('h-11 min-w-0 font-mono text-xs sm:h-9', pr.state === 'written' && 'border-amber-700/60')} />
                                      <div className="flex min-w-0 items-center gap-1.5">
                                        <ToggleChip active={e.returned} label={`Mark entry ${i + 1} as ${e.returned ? 'still out' : 'returned'}`} onClick={() => updateEntry(e.id, { returned: !e.returned })}>
                                          returned
                                        </ToggleChip>
                                        {e.returned ? (
                                          <Input value={e.returnedOn} onChange={(ev) => updateEntry(e.id, { returnedOn: ev.target.value.slice(0, MAX_DATE) })} placeholder="Returned on — Apr 5" maxLength={MAX_DATE} aria-label={`Returned on for entry ${i + 1}`} className={cn('h-11 min-w-0 flex-1 font-mono text-xs sm:h-9', backWritten && 'border-amber-700/60')} />
                                        ) : (
                                          <span className="text-xs text-muted-foreground">still out &mdash; the clock runs</span>
                                        )}
                                      </div>
                                    </div>
                                    <Textarea value={e.note} onChange={(ev) => updateEntry(e.id, { note: ev.target.value.slice(0, MAX_NOTE) })} placeholder="Note — what you'll want to remember when it comes home" maxLength={MAX_NOTE} rows={2} aria-label={`Note for entry ${i + 1}`} className="min-w-0 text-xs" />
                                    {outWritten && (
                                      <p className="text-xs text-amber-700" aria-live="polite">
                                        &ldquo;{outRaw}&rdquo; did not parse &mdash; counted as written; days-out stays a dash
                                      </p>
                                    )}
                                    {outFuture && (
                                      <p className="text-xs text-amber-700" aria-live="polite">
                                        &ldquo;{outRaw}&rdquo; parses into the future &mdash; days-out stays a dash until the calendar catches up
                                      </p>
                                    )}
                                    {pr.state === 'written' && (
                                      <p className="text-xs text-amber-700" aria-live="polite">
                                        &ldquo;{e.promisedBack.trim()}&rdquo; did not parse &mdash; the watchlist sits it out
                                      </p>
                                    )}
                                    {backWritten && (
                                      <p className="text-xs text-amber-700" aria-live="polite">
                                        &ldquo;{backRaw}&rdquo; did not parse &mdash; counted as written
                                      </p>
                                    )}
                                    {noDay && (
                                      <p className="text-xs text-amber-700" aria-live="polite">
                                        returned, day not written &mdash; write the day when it comes home
                                      </p>
                                    )}
                                    {partners && (
                                      <p className="text-xs text-amber-700" aria-live="polite">
                                        Same item + person as {rowList(partners.map((p) => p + 1))} &mdash; counted, never blocked
                                      </p>
                                    )}
                                  </div>
                                  {/* One column of 44px targets on touch — a register is
                                      worked one-handed, and three side-by-side 44px
                                      buttons would squeeze the fields off a phone. */}
                                  <div className="flex shrink-0 flex-col items-center gap-0.5">
                                    <IconAction label={`Move entry ${i + 1} up within its group`} disabled={!canUp} onClick={() => moveEntry(e.id, -1)}>
                                      <ChevronUp className="size-4" aria-hidden="true" />
                                    </IconAction>
                                    <IconAction label={`Move entry ${i + 1} down within its group`} disabled={!canDown} onClick={() => moveEntry(e.id, 1)}>
                                      <ChevronDown className="size-4" aria-hidden="true" />
                                    </IconAction>
                                    <IconAction label={`Delete entry ${i + 1}${e.item.trim() !== '' ? ` — ${e.item.trim()}` : ''}`} onClick={() => removeEntry(e.id)}>
                                      <Trash2 className="size-4" aria-hidden="true" />
                                    </IconAction>
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The register preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="lend-borrow-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: pages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <ArrowRightLeft className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No entries yet. Add one on the left, or load the sample register.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Live preview: the same renderer output the export writes &mdash; the counts band, the flags, the watchlist and the two sections.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-counts">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><ArrowRightLeft className="size-3.5" aria-hidden="true" /> The counts, kept live</p>
              <p className="text-xs text-muted-foreground">counts describe, never remind</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: DIRECTION_MAP.lent.dot }} aria-hidden="true" />
                      lent out
                    </p>
                    <p className="text-2xl font-bold tabular-nums">{counts.lentOut}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: DIRECTION_MAP.borrowed.dot }} aria-hidden="true" />
                      borrowed in
                    </p>
                    <p className="text-2xl font-bold tabular-nums">{counts.borrowedIn}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="inline-block size-2 shrink-0 rounded-full bg-stone-600" aria-hidden="true" />
                      returned
                    </p>
                    <p className="text-2xl font-bold tabular-nums">{counts.returned}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: LB_AMBER }} aria-hidden="true" />
                      still out
                    </p>
                    <p className="text-2xl font-bold tabular-nums">{counts.stillOut}</p>
                  </div>
                </div>
                <p className="mt-3 rounded-lg border bg-muted/40 px-3 py-2 text-sm font-semibold tabular-nums" aria-live="polite" data-testid="lend-borrow-counts-line">
                  {countsLine(counts)}
                </p>
                <div className="mt-2 space-y-0.5" data-testid="lend-borrow-flags">
                  {flags.writtenDates.length > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {plural(flags.writtenDates.length, 'date')} as-written &mdash; counted as written; the math stays a dash
                    </p>
                  )}
                  {flags.noReturnedOn.length > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {plural(flags.noReturnedOn.length, 'entry')} returned, day not written
                    </p>
                  )}
                  {dupMap.size > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {dupMap.size} {dupMap.size === 1 ? 'entry shares' : 'entries share'} an item + person &mdash; counted, never blocked
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the counts appear as the register fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Lent out and borrowed in split the still-out count; returned is everything back. The counts describe the register, never remind anyone.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-watchlist">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><TriangleAlert className="size-3.5" aria-hidden="true" /> The still-out watchlist</p>
              <p className="text-xs text-muted-foreground">overdue or due within {WATCH_DAYS} days</p>
            </div>
            {hasContent ? (
              <div className="mt-3 space-y-1.5">
                {flags.watchRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nothing is overdue or due in the next {WATCH_DAYS} days &mdash; the watchlist stays empty.</p>
                ) : (
                  flags.watchRows.map((n) => {
                    const e = entries[n - 1]
                    const pr = readPromised(e.promisedBack, today)
                    return (
                      <p key={e.id} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="shrink-0 tabular-nums text-muted-foreground">#{n}</span>
                          <span className="truncate">{e.item.trim() || 'Untitled item'}{e.person.trim() !== '' ? ` \u2014 ${e.person.trim()}` : ''}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{e.promisedBack.trim()}</span>
                        <span className={cn('shrink-0 font-semibold tabular-nums', pr.overdue && 'text-amber-700')}>{pr.daysUntil !== null ? dueWhen(pr.daysUntil) : ''}</span>
                      </p>
                    )
                  })
                )}
                {flags.writtenPromised.length > 0 && (
                  <p className="pt-1 text-xs text-amber-700" aria-live="polite">
                    {flags.writtenPromised.length === 1 ? '1 sits out' : `${flags.writtenPromised.length} sit out`} &mdash; dates as written; the watchlist only reads dates that parse.
                  </p>
                )}
                <p className="pt-1 text-xs italic leading-relaxed text-muted-foreground">
                  Manual row order is never reordered &mdash; the watchlist only points, and it reminds no one: no notifications exist here; it points when you open the page, and that is all it claims.
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">The watchlist fills as still-out entries with parseable promised-backs land on the register.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" className="h-11 sm:h-9" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the register
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the counts band, the flags, the watchlist, the two sections in fixed order, and a footer that says it carries no script. Every string is escaped; it opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON, in and out</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={downloadJson} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Export the JSON
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => fileInputRef.current?.click()}>
                <Upload className="size-4" aria-hidden="true" /> Import a JSON
              </Button>
              <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import a register JSON file" onChange={(e) => void onImportFile(e)} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the exact shape this browser stores &mdash; title, footer contact, every entry. Import validates the whole file first and refuses it by name (a direction that is neither lent nor borrowed, a field that is not text, more than sixty entries) &mdash; nothing is applied partway.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="lend-borrow-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the register
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the counts band, the flags and the watchlist, then the two sections on A4 portrait; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: this register reminds no one &mdash; no notifications exist here; the watchlist points when you open the page, and that is all it claims. Home Inventory itemizes what you own, Local Checklist keeps one-off lists, Todo holds the tasks &mdash; nothing tracked who has whose ladder, so this does. Sixty is the cap, dates parse or stay verbatim with a dash, duplicates are counted never blocked, and a returned entry without a day says so. Nothing here touches the network: the register is built, counted, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything stays in this browser: the register is built, counted, exported and printed locally, and the only thing stored is the register itself under one localStorage key here. Nothing uploads, nothing syncs — and nothing reminds anyone; the watchlist only points when you open the page." />

      {/* Print-only: the header, the band, the flags, the watchlist and the
          two sections, laid out from the same renderer output as the preview
          and the export — A4 portrait, one page div per printed page. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          pages.map((page, i) => (
            <div key={i} className="lb-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
