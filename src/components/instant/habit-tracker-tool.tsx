'use client'

// Habit Tracker — a month of habits marked honestly, in this tab: a free-text
// title ("the habits I am keeping this month"), a month select running from
// the current month back through the previous eleven, and up to twelve
// habits — each a free-text name with a dot color cycled from a fixed
// six-color warm palette — laid out as rows against the month's days, one tap
// cycling a cell blank -> done -> missed -> blank. The arithmetic never lies
// and never judges: done and missed are counted only where they are marked,
// a streak is consecutive done days (a missed day breaks it; a blank day
// neither breaks nor extends it — the rule is stated on the page in one
// sentence), the current streak walks back from today when the shown month
// is the current one and from the month's last day when it is a past one,
// and the "so far" tallies run through today only in the current month — a
// past month counts all of its days. The page never invents a done day. One
// renderer draws the sheet and feeds every consumer — the live grid, the
// standalone HTML export (zero JavaScript: the header, the grid, the
// tallies, and a footer that says the file carries no script) and the print
// pages all drink from the same well, so the sheet you look at is the sheet
// you get. Storage is this browser only, under one localStorage key
// (kontivo-habits-v1); nothing uploads, nothing syncs. The neighbors are
// named: Local Checklist keeps one-off lists, Study Planner plans one study
// week, Timer Studio counts pomodoros — nothing kept a habit across days,
// so this does. And the page says plainly what it is not: this is
// arithmetic over the dots you tapped, never a judgment — what counts as
// done is your call, and a blank day is a day off, not a failure.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { CalendarDays, Check, Copy, Download, Plus, Printer, Repeat, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** One habit row: a free-text name and a stable id. The dot color is NOT
 *  stored — it is cycled from the fixed palette by row position, so the
 *  preview, the export and the printout always agree without a field. */
interface Habit {
  id: string
  name: string
}

/** The two honest states a day can be marked. Blank (unmarked) is the
 *  absence of a key, not a third value — a day left blank is a day off. */
type MarkState = 'done' | 'missed'

/** The whole persisted sheet. Marks are keyed "YYYY-MM-DD:habitId" so every
 *  month keeps its own grid under one key and switching months starts a
 *  fresh grid without touching another month's marks. */
interface HabitStore {
  title: string
  footer: string
  /** The month the grid is showing, "YYYY-MM". */
  month: string
  habits: Habit[]
  marks: Record<string, MarkState>
}

/** Per-habit arithmetic for the shown month. All four numbers are counts of
 *  marked days — never a judgment about the person doing the marking. */
interface HabitTally {
  done: number
  missed: number
  current: number
  best: number
}

/** Everything the renderers (preview, export, print) need about the shown
 *  month, computed once so no consumer can drift from another. */
interface SheetView {
  isCurrent: boolean
  /** Days in the shown month, 28 through 31 — computed, never guessed. */
  dim: number
  /** The last day the tallies run through: today in the current month, the
   *  month's last day in a past one. */
  spanEnd: number
  monthLabel: string
  tallyById: Record<string, HabitTally>
  totalDone: number
  totalMissed: number
  dupNames: Array<{ name: string; count: number }>
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-habits-v1'
const MAX_HABITS = 12

// The fixed warm palette, cycled by row position — the same six colors the
// baby log's kinds wear, so the catalog's sheets read as one family.
const PALETTE: readonly string[] = ['#a14536', '#33604a', '#57534e', '#8b5e2a', '#7a3b52', '#2f5d68']

// The streak rule, stated in exactly one sentence — the same sentence on
// the page, in the export and in the printout.
const STREAK_RULE =
  'Streaks count consecutive done days: a missed day breaks one, a blank day neither breaks nor extends it, and the current streak walks back from today \u2014 from the month\u2019s last day in a past month.'

// The sheet's fixed look: the house paper ground, ink text, one green
// accent — the export and the printout wear it; the live grid wears the
// app's own theme, because the grid is an input, not a paper mock.
const HT_BG = '#fbf7ee'
const HT_TEXT = '#241c11'
const HT_MUTED = '#6f6455'
const HT_ACCENT = '#33604a'
const HT_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PRINT_ROOT = 'habit-tracker-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// The sticky first column of the live grid: solid card ground and an inset
// rule so scrolled day cells slide under it without showing through.
const STICKY_COL = 'sticky left-0 z-10 min-w-[10rem] max-w-[12rem] bg-card shadow-[inset_-1px_0_0_var(--border)]'

// The live tally table's repeated classes, lifted so the table reads as
// rows rather than a wall of class strings.
const TALLY_TH = 'border-b-2 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const TALLY_TH_NUM = `${TALLY_TH} text-right`
const TALLY_TD_NUM = 'border-b px-2 py-1.5 text-right tabular-nums'

// ---------- pure helpers ----------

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

function colorFor(index: number): string {
  return PALETTE[index % PALETTE.length]
}

/** "YYYY-MM" for a date, local time — the month select's value shape. */
function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function parseMonthKey(key: string): { year: number; monthIndex: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(key)
  if (!m) return null
  const monthIndex = Number(m[2]) - 1
  if (monthIndex < 0 || monthIndex > 11) return null
  return { year: Number(m[1]), monthIndex }
}

/** The month's real length: 28 through 31, computed with the standard
 *  day-zero trick — February is never guessed. */
function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate()
}

/** The current month plus the previous eleven, newest first. */
function monthOptions(): Array<{ value: string; label: string }> {
  const now = new Date()
  const out: Array<{ value: string; label: string }> = []
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({ value: monthKey(d), label: monthLabelOf(monthKey(d)) })
  }
  return out
}

/** "March 2025" — or the raw key if it does not parse. */
function monthLabelOf(key: string): string {
  const p = parseMonthKey(key)
  if (!p) return key
  return new Date(p.year, p.monthIndex, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/** The storage key for one cell: "YYYY-MM-DD:habitId". Habit ids are
 *  validated to never hold a colon, so the last colon is always the split. */
function dayKey(month: string, day: number, habitId: string): string {
  return `${month}-${String(day).padStart(2, '0')}:${habitId}`
}

/** Is "YYYY-MM-DD" a real calendar date (no 2025-02-30)? */
function isRealDate(datePart: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) return false
  const year = Number(datePart.slice(0, 4))
  const monthIndex = Number(datePart.slice(5, 7)) - 1
  const day = Number(datePart.slice(8, 10))
  if (monthIndex < 0 || monthIndex > 11) return false
  return day >= 1 && day <= daysInMonth(year, monthIndex)
}

/**
 * The month's honest arithmetic for one habit, over days 1..spanEnd:
 *  - done / missed: exactly the days marked that way, nothing invented;
 *  - current streak: walk BACKWARD from spanEnd — a done day extends, a
 *    missed day breaks (the walk stops there), a blank day is skipped
 *    without breaking or extending;
 *  - best streak: the same rule scanned forward across the whole span —
 *    runs grow on done days, reset on missed days, hold across blanks.
 * Days after spanEnd (the planned-ahead future of the current month) are
 * deliberately outside the arithmetic: they have not happened yet.
 */
function tallyFor(habitId: string, marks: Record<string, MarkState>, month: string, spanEnd: number): HabitTally {
  let done = 0
  let missed = 0
  let best = 0
  let run = 0
  for (let d = 1; d <= spanEnd; d++) {
    const s = marks[dayKey(month, d, habitId)]
    if (s === 'done') {
      done += 1
      run += 1
      if (run > best) best = run
    } else if (s === 'missed') {
      missed += 1
      run = 0
    }
    // blank: neither breaks nor extends — the rule the page states.
  }
  let current = 0
  for (let d = spanEnd; d >= 1; d--) {
    const s = marks[dayKey(month, d, habitId)]
    if (s === 'missed') break
    if (s === 'done') current += 1
    // blank: keep walking, but the blank itself adds nothing.
  }
  return { done, missed, current, best }
}

/** Duplicate names, lowercased and trimmed for comparison — flagged, never
 *  blocked: two rows may both say "stretch" and each keeps its own tally. */
function duplicateNames(habits: Habit[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>()
  for (const h of habits) {
    const n = h.name.trim().toLowerCase()
    if (n === '') continue
    counts.set(n, (counts.get(n) ?? 0) + 1)
  }
  const out: Array<{ name: string; count: number }> = []
  for (const [name, count] of counts) {
    if (count > 1) out.push({ name, count })
  }
  return out
}

// ---------- the renderer: one renderer, every consumer ----------
// htCss(), headerMarkup(), gridMarkup(), tallyMarkup(), sheetPageList() and
// buildHabitDocument() are the single source for what this sheet is. The
// exported document and the print pages both render their output, so nothing
// about the sheet is ever implemented twice and the file cannot drift from
// the tallies the live grid shows. (The live grid itself is interactive
// React — the one consumer that must handle taps — but it drinks from the
// same sheet state and the same tally function.)

function htCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${HT_BG};color:${HT_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.ht-page{box-sizing:border-box;padding:2.2rem 1.8rem;background:${HT_BG}}`,
    `${prefix}.ht-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${HT_ACCENT}}`,
    `${prefix}.ht-cover-title{margin:0;font-size:2rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.ht-rule-line{width:4rem;height:3px;border-radius:999px;background:${HT_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.ht-section-title{margin:1.3rem 0 .8rem;font-size:1.25rem;font-weight:700;padding-top:1.1rem;border-top:1px solid ${HT_EDGE}}`,
    `${prefix}.ht-grid-wrap{overflow-x:auto;border:1px solid ${HT_EDGE};border-radius:.6rem;background:${HT_BG}}`,
    `${prefix}.ht-grid{border-collapse:collapse;font-size:.8rem}`,
    `${prefix}.ht-grid th,${prefix}.ht-grid td{border:1px solid ${HT_EDGE};padding:.3rem .32rem;text-align:center}`,
    `${prefix}.ht-grid .ht-dayhead{font-size:.62rem;font-weight:600;color:${HT_MUTED};font-variant-numeric:tabular-nums;padding:.26rem .14rem}`,
    `${prefix}.ht-grid .ht-name{position:sticky;left:0;min-width:9rem;max-width:11rem;background:${HT_BG};text-align:left;font-size:.8rem;font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.ht-grid td.ht-cell{min-width:1.55rem;height:1.55rem}`,
    `${prefix}.ht-dot{display:inline-block;width:.68rem;height:.68rem;border-radius:999px;vertical-align:middle}`,
    `${prefix}.ht-name .ht-dot{margin-right:.4rem}`,
    `${prefix}.ht-cell-x{font-weight:700;color:${HT_TEXT}}`,
    `${prefix}.ht-cell-blank{color:${HT_MUTED}}`,
    `${prefix}.ht-future{opacity:.45}`,
    `${prefix}.ht-legend{margin:.7rem 0 0;font-size:.82rem;color:${HT_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ht-flag{margin:.2rem 0 .8rem;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.ht-flag p{margin:0 0 .25rem}${prefix}.ht-flag p:last-child{margin:0}`,
    `${prefix}.ht-streak-rule{margin:.2rem 0 .8rem;font-size:.85rem;color:${HT_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.ht-tally{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.2rem}`,
    `${prefix}.ht-tally th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${HT_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.ht-tally td{padding:.38rem .55rem;border-bottom:1px solid ${HT_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.ht-tally th.num,${prefix}.ht-tally td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.ht-contact{margin:0 0 1rem;font-size:.9rem;color:${HT_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ht-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${HT_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${HT_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the title as typed, the month, whether the tallies run through
 *  today or the whole month, and the sheet-wide totals. */
function headerMarkup(title: string, sheet: SheetView, habits: Habit[]): string {
  const shown = title.trim() || 'Habit tracker'
  const spanNote = sheet.isCurrent ? `through day ${sheet.spanEnd} so far` : 'the whole month'
  return [
    '<header class="ht-cover">',
    `<p class="ht-kicker">Habit tracker \u00B7 ${escapeHtml(sheet.monthLabel)} \u00B7 ${spanNote} \u00B7 ${habits.length} ${habits.length === 1 ? 'habit' : 'habits'} \u00B7 ${sheet.totalDone} done \u00B7 ${sheet.totalMissed} missed</p>`,
    `<h1 class="ht-cover-title">${escapeHtml(shown)}</h1>`,
    '<div class="ht-rule-line" aria-hidden="true"></div>',
    '</header>',
  ].join('\n')
}

/** The month grid as a plain table: habit rows, day-number columns, and the
 *  three cell states as glyphs — a colored span dot for done, "x" for
 *  missed, "\u00B7" for blank. Days after today in the current month stay
 *  dimmed, exactly as the live grid dims them. The raw month key is passed
 *  alongside the view so the mark lookups key exactly like the live grid's. */
function gridMarkup(month: string, sheet: SheetView, habits: Habit[], marks: Record<string, MarkState>): string {
  const days: number[] = Array.from({ length: sheet.dim }, (_, i) => i + 1)
  const minW = 150 + sheet.dim * 26
  const head = `<tr><th class="ht-name" scope="col">Habit</th>${days.map((d) => `<th class="ht-dayhead${sheet.isCurrent && d > sheet.spanEnd ? ' ht-future' : ''}" scope="col">${d}</th>`).join('')}</tr>`
  const rows = habits
    .map((h, hi) => {
      const color = colorFor(hi)
      const label = h.name.trim() || 'unnamed'
      const cells = days
        .map((d) => {
          const s = marks[dayKey(month, d, h.id)]
          const future = sheet.isCurrent && d > sheet.spanEnd
          const cls = ['ht-cell', future ? 'ht-future' : ''].filter(Boolean).join(' ')
          const inner =
            s === 'done'
              ? `<span class="ht-dot" style="background:${color}" aria-hidden="true"></span>`
              : s === 'missed'
                ? '<span class="ht-cell-x">x</span>'
                : '<span class="ht-cell-blank">&middot;</span>'
          return `<td class="${cls}">${inner}</td>`
        })
        .join('')
      return `<tr><th class="ht-name" scope="row"><span class="ht-dot" style="background:${color}" aria-hidden="true"></span>${escapeHtml(label)}</th>${cells}</tr>`
    })
    .join('\n')
  const legend = `A colored dot is a day done; \u201Cx\u201D is a day missed; \u201C\u00B7\u201D is a day left blank${sheet.isCurrent ? ' \u2014 the dimmed columns are days after today' : ''}.`
  return [
    `<div class="ht-grid-wrap"><table class="ht-grid" style="min-width:${minW}px"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`,
    `<p class="ht-legend">${escapeHtml(legend)}</p>`,
  ].join('\n')
}

function tallyMarkup(sheet: SheetView, habits: Habit[]): string {
  const rows = habits
    .map((h, hi) => {
      const t = sheet.tallyById[h.id] ?? { done: 0, missed: 0, current: 0, best: 0 }
      const label = h.name.trim() || 'unnamed'
      const color = colorFor(hi)
      return `<tr><td><span class="ht-dot" style="background:${color}" aria-hidden="true"></span>${escapeHtml(label)}</td><td class="num">${t.done}</td><td class="num">${t.missed}</td><td class="num">${t.current}</td><td class="num">${t.best}</td></tr>`
    })
    .join('\n')
  const dupFlag =
    sheet.dupNames.length > 0
      ? `<div class="ht-flag">${sheet.dupNames
          .map((d) => `<p>${d.count} rows say \u201C${escapeHtml(d.name)}\u201D \u2014 each keeps its own tally; duplicates are counted, never blocked.</p>`)
          .join('')}</div>`
      : ''
  return [
    dupFlag,
    `<p class="ht-streak-rule">${escapeHtml(STREAK_RULE)}</p>`,
    '<table class="ht-tally"><thead><tr><th scope="col">Habit</th><th scope="col" class="num">Done</th><th scope="col" class="num">Missed</th><th scope="col" class="num">Current streak</th><th scope="col" class="num">Best streak</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** Two print pages on A4 landscape: the cover and the grid on the first,
 *  the tallies (with the streak rule printed above them) on the second.
 *  Thirty-one columns need the width, so the tallies get their own page. */
function sheetPageList(title: string, month: string, sheet: SheetView, habits: Habit[], marks: Record<string, MarkState>): string[] {
  const grid = gridMarkup(month, sheet, habits, marks)
  const tallies = tallyMarkup(sheet, habits)
  return [
    `<div class="ht-page">${headerMarkup(title, sheet, habits)}<h2 class="ht-section-title">The month grid \u2014 ${escapeHtml(sheet.monthLabel)}</h2>${grid}</div>`,
    `<div class="ht-page"><h2 class="ht-section-title" style="border-top:none;padding-top:0">The month, counted</h2>${tallies}</div>`,
  ]
}

// The standalone document: doctype, inline stylesheet, the grid, the
// tallies — and zero JavaScript, because a printed sheet's navigation is
// scrolling and paper, which is what pages do without script. The footer
// says so, plainly.
function buildHabitDocument(title: string, footer: string, month: string, sheet: SheetView, habits: Habit[], marks: Record<string, MarkState>): string {
  const docTitle = escapeHtml(title.trim() || 'Habit tracker')
  const pages = sheetPageList(title, month, sheet, habits, marks).join('\n')
  const contact = footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.ht-root{max-width:52rem;width:100%}',
    htCss('.ht-root', '.ht-root '),
    '</style></head><body><main class="ht-root">',
    pages,
    contact ? `<p class="ht-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="ht-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Habit Tracker</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, clamp the counts to their caps. A mark whose habit no
 *  longer exists, whose date is not real, or whose value is neither done
 *  nor missed is dropped — the sheet stays whole or it stays out. */
function loadStored(): HabitStore | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const month = typeof e.month === 'string' && parseMonthKey(e.month) !== null ? e.month : monthKey(new Date())
    const seenIds = new Set<string>()
    const habits: Habit[] = (Array.isArray(e.habits) ? e.habits : [])
      .filter((h): h is Record<string, unknown> => typeof h === 'object' && h !== null && !Array.isArray(h))
      .slice(0, MAX_HABITS)
      .map((h, i) => {
        const rawId = typeof h.id === 'string' && /^[\w-]+$/.test(h.id) ? h.id : ''
        const id = rawId !== '' && !seenIds.has(rawId) ? rawId : `${mkId()}-${i}`
        seenIds.add(id)
        return { id, name: str(h.name).slice(0, 60) }
      })
    const ids = new Set(habits.map((h) => h.id))
    const marks: Record<string, MarkState> = {}
    if (typeof e.marks === 'object' && e.marks !== null && !Array.isArray(e.marks)) {
      for (const [k, v] of Object.entries(e.marks)) {
        if (v !== 'done' && v !== 'missed') continue
        const split = k.lastIndexOf(':')
        if (split <= 0 || split === k.length - 1) continue
        const datePart = k.slice(0, split)
        const habitId = k.slice(split + 1)
        if (!ids.has(habitId)) continue
        if (!isRealDate(datePart)) continue
        marks[k] = v
      }
    }
    return {
      title: str(e.title).slice(0, 80),
      footer: str(e.footer).slice(0, 160),
      month,
      habits,
      marks,
    }
  } catch {
    return null
  }
}

// ---------- JSON import: validate everything, then apply, or refuse by name ----------

type ImportResult = { ok: true; store: HabitStore; markCount: number } | { ok: false; defect: string }

/**
 * The whole shape is checked before anything applies: title, footer, month,
 * every habit, every mark. The first defect refuses the file — the defect
 * is named precisely enough to fix, and nothing is applied half-way.
 */
function validateImport(raw: unknown): ImportResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no habit sheet at the top \u2014 it is not an object' }
  }
  const e = raw as Record<string, unknown>
  if (typeof e.title !== 'string') return { ok: false, defect: 'title is missing or not text' }
  if (typeof e.footer !== 'string') return { ok: false, defect: 'footer is missing or not text' }
  if (typeof e.month !== 'string' || parseMonthKey(e.month) === null) {
    return { ok: false, defect: `month ${JSON.stringify(e.month ?? null)} is not a YYYY-MM month` }
  }
  const options = monthOptions()
  if (!options.some((o) => o.value === e.month)) {
    return { ok: false, defect: `month ${e.month} is outside the twelve months this sheet keeps (${options[11].label} back through ${options[0].label})` }
  }
  if (!Array.isArray(e.habits)) return { ok: false, defect: 'habits is missing or not a list' }
  if (e.habits.length > MAX_HABITS) {
    return { ok: false, defect: `${e.habits.length} habits \u2014 the cap is ${MAX_HABITS}` }
  }
  const seenIds = new Set<string>()
  const habits: Habit[] = []
  for (let i = 0; i < e.habits.length; i++) {
    const h = e.habits[i]
    if (typeof h !== 'object' || h === null || Array.isArray(h)) {
      return { ok: false, defect: `habit ${i + 1} is not an object` }
    }
    const r = h as Record<string, unknown>
    const id = typeof r.id === 'string' ? r.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `habit ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `habit id "${id}" appears twice` }
    if (typeof r.name !== 'string') return { ok: false, defect: `habit ${i + 1} ("${id}") has no name text` }
    seenIds.add(id)
    habits.push({ id, name: r.name.slice(0, 60) })
  }
  if (typeof e.marks !== 'object' || e.marks === null || Array.isArray(e.marks)) {
    return { ok: false, defect: 'marks is missing or not an object' }
  }
  const entries = Object.entries(e.marks)
  if (entries.length > 20000) {
    return { ok: false, defect: `${entries.length} marks is far more than twelve months of daily marks could hold` }
  }
  const marks: Record<string, MarkState> = {}
  for (let i = 0; i < entries.length; i++) {
    const [k, v] = entries[i]
    const split = k.lastIndexOf(':')
    if (split <= 0 || split === k.length - 1) return { ok: false, defect: `marks entry ${i + 1} has no habit id` }
    const datePart = k.slice(0, split)
    const habitId = k.slice(split + 1)
    if (!isRealDate(datePart)) return { ok: false, defect: `marks entry ${i + 1} names ${JSON.stringify(datePart)}, which is not a real date` }
    if (!seenIds.has(habitId)) return { ok: false, defect: `marks entry ${i + 1} points at habit "${habitId}", which is not on the sheet` }
    if (v !== 'done' && v !== 'missed') {
      return { ok: false, defect: `marks entry ${i + 1} is ${JSON.stringify(v)} \u2014 only "done" or "missed" count` }
    }
    marks[k] = v
  }
  return {
    ok: true,
    store: {
      title: e.title.slice(0, 80),
      footer: e.footer.slice(0, 160),
      month: e.month,
      habits,
      marks,
    },
    markCount: entries.length,
  }
}

// ---------- scoped styles ----------

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the cover, the grid
// and the tallies — the browser's own dialog turns that into the PDF. A4
// LANDSCAPE on purpose: thirty-one day columns need the width.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.ht-print-page{page-break-after:always}',
  '.ht-print-page:last-child{page-break-after:auto}',
  `#${PRINT_ROOT} .ht-page{padding:0}`,
  `#${PRINT_ROOT} .ht-cover-title{font-size:18pt}`,
  `#${PRINT_ROOT} .ht-grid-wrap{overflow:visible;border-radius:0}`,
  `#${PRINT_ROOT} .ht-grid{min-width:0!important;width:100%;font-size:7.2pt}`,
  `#${PRINT_ROOT} .ht-grid th,#${PRINT_ROOT} .ht-grid td{padding:.12rem .1rem}`,
  `#${PRINT_ROOT} .ht-grid .ht-name{min-width:5rem;max-width:7rem;font-size:7.2pt}`,
  `#${PRINT_ROOT} .ht-grid td.ht-cell{min-width:0;height:auto}`,
  `#${PRINT_ROOT} .ht-dot{width:.5rem;height:.5rem}`,
  `#${PRINT_ROOT} .ht-section-title{font-size:12pt;margin:.8rem 0 .5rem;border-top:none;padding-top:0}`,
  '}',
  '@page{size:A4 landscape;margin:10mm 12mm}',
  htCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// One month of a real routine, built around today so the grid is always
// mid-month: four habits with misses that break runs and blanks that don't,
// so best streak and current streak visibly differ (the stretch habit
// misses yesterday on purpose — its current streak restarts at 1 while its
// best run sits earlier in the month), and several days left blank — days
// off, not failures. Days after today stay unmarked: not yet taken.
function sampleStore(): HabitStore {
  const now = new Date()
  const month = monthKey(now)
  const today = now.getDate()
  const dim = daysInMonth(now.getFullYear(), now.getMonth())
  const habits: Habit[] = [
    { id: 'ht-sample-read', name: 'read 20 pages' },
    { id: 'ht-sample-stretch', name: 'stretch for ten minutes' },
    { id: 'ht-sample-phone', name: 'no phone in bed' },
    { id: 'ht-sample-write', name: 'write 200 words' },
  ]
  const marks: Record<string, MarkState> = {}
  const put = (habitId: string, day: number, state: MarkState) => {
    marks[dayKey(month, day, habitId)] = state
  }
  const last = Math.min(today, dim)
  for (let d = 1; d <= last; d++) {
    // read 20 pages: kept most days; the 6th and the 15th missed outright;
    // the 9th and the 22nd left blank — days off, so the runs carry across.
    if (d === 6 || d === 15) put('ht-sample-read', d, 'missed')
    else if (d !== 9 && d !== 22) put('ht-sample-read', d, 'done')
    // stretch for ten minutes: kept daily except yesterday and the 11th
    // (both missed) and the 17th (a day off) — current streak 1, best run 10.
    if (d === today - 1 || d === 11) put('ht-sample-stretch', d, 'missed')
    else if (d !== 17) put('ht-sample-stretch', d, 'done')
    // no phone in bed: lost every fifth day, the 3rd left blank, the rest kept.
    if (d % 5 === 0) put('ht-sample-phone', d, 'missed')
    else if (d !== 3) put('ht-sample-phone', d, 'done')
    // write 200 words: a rocky start (the 2nd and 3rd missed), a good middle
    // run, the 19th missed, the 13th and the 24th left blank.
    if (d === 2 || d === 3 || d === 19) put('ht-sample-write', d, 'missed')
    else if (d !== 13 && d !== 24) put('ht-sample-write', d, 'done')
  }
  return {
    title: 'Four small habits, one month of dots',
    footer: 'A blank day is a day off, not a failure \u2014 the tally counts, it never judges.',
    month,
    habits,
    marks,
  }
}

// ---------- small shared pieces ----------

function TextField({ id, label, value, onChange, placeholder, max, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; max: number; hint?: string }) {
  return (
    // min-w-0: a grid child shrinks to the track instead of pushing the card
    // past the viewport with the input's intrinsic size (the 375px bug).
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className="mt-1.5" />
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function HabitTrackerTool() {
  // Empty everything on both server and client for the first render; the
  // stored sheet arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the sheet is never less than whole.
  const [title, setTitle] = useState('')
  const [footer, setFooter] = useState('')
  const [month, setMonth] = useState('')
  const [habits, setHabits] = useState<Habit[]>([])
  const [marks, setMarks] = useState<Record<string, MarkState>>({})
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty sheet.
  const skipSaveRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, footer, month, habits, marks }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, footer, month, habits, marks, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a sheet is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // month fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setTitle(stored.title)
        setFooter(stored.footer)
        setMonth(stored.month)
        setHabits(stored.habits)
        setMarks(stored.marks)
      } else {
        const sample = sampleStore()
        setTitle(sample.title)
        setFooter(sample.footer)
        setMonth(sample.month)
        setHabits(sample.habits)
        setMarks(sample.marks)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The month select: current month first, then the previous eleven. Built
  // after the deferred load so the server-rendered markup matches hydration.
  const monthOpts = loaded ? monthOptions() : []

  // One view of the shown month for every consumer — the live tally card,
  // the export document and the print pages all read these same numbers.
  const sheet = useMemo<SheetView>(() => {
    const now = new Date()
    const parsed = parseMonthKey(month) ?? { year: now.getFullYear(), monthIndex: now.getMonth() }
    const dim = daysInMonth(parsed.year, parsed.monthIndex)
    const isCurrent = month !== '' && month === monthKey(now)
    const spanEnd = isCurrent ? Math.min(now.getDate(), dim) : dim
    const monthLabel = monthLabelOf(month) || monthLabelOf(monthKey(now))
    const tallyById: Record<string, HabitTally> = {}
    let totalDone = 0
    let totalMissed = 0
    for (const h of habits) {
      const t = tallyFor(h.id, marks, month || monthKey(now), spanEnd)
      tallyById[h.id] = t
      totalDone += t.done
      totalMissed += t.missed
    }
    return {
      isCurrent,
      dim,
      spanEnd,
      monthLabel,
      tallyById,
      totalDone,
      totalMissed,
      dupNames: duplicateNames(habits),
    }
  }, [month, habits, marks])

  const days = useMemo(() => Array.from({ length: sheet.dim }, (_, i) => i + 1), [sheet.dim])
  const isFutureDay = (d: number) => sheet.isCurrent && d > sheet.spanEnd
  const hasContent = habits.length > 0

  const renameHabit = (id: string, name: string) => setHabits((cur) => cur.map((h) => (h.id === id ? { ...h, name } : h)))

  const addHabit = () => {
    if (habits.length >= MAX_HABITS) {
      toast.error(`${MAX_HABITS} habits is the cap for one sheet \u2014 clear a row to make room`)
      return
    }
    setHabits((cur) => [...cur, { id: mkId(), name: '' }])
  }

  const removeHabit = (id: string) => {
    const habit = habits.find((h) => h.id === id)
    if (!habit) return
    const label = habit.name.trim() !== '' ? `\u201C${habit.name.trim()}\u201D` : 'the unnamed habit'
    const erased = Object.keys(marks).filter((k) => k.endsWith(`:${id}`)).length
    setHabits((cur) => cur.filter((h) => h.id !== id))
    setMarks((cur) => {
      const next: Record<string, MarkState> = {}
      for (const [k, v] of Object.entries(cur)) {
        if (!k.endsWith(`:${id}`)) next[k] = v
      }
      return next
    })
    toast.info(
      `${label} removed \u2014 ${erased === 0 ? 'no marked days went with it' : `${erased} marked ${erased === 1 ? 'day' : 'days'} went with it`}`,
    )
  }

  const cycleMark = (habitId: string, day: number) => {
    const key = dayKey(month, day, habitId)
    setMarks((cur) => {
      const next = { ...cur }
      const s = next[key]
      if (s === undefined) next[key] = 'done'
      else if (s === 'done') next[key] = 'missed'
      else delete next[key]
      return next
    })
  }

  const onMonthChange = (next: string) => {
    if (next === month) return
    const prevLabel = monthLabelOf(month)
    const nextLabel = monthLabelOf(next)
    const existing = Object.keys(marks).filter((k) => k.startsWith(`${next}-`)).length
    setMonth(next)
    // The honest version of the fresh-grid line: a month the sheet has
    // never touched starts empty; a month already marked says so instead
    // of pretending.
    if (existing === 0) {
      toast.info(`The grid starts empty for ${nextLabel} \u2014 ${prevLabel}\u2019s sheet lives in your exports`)
    } else {
      toast.info(`Back in ${nextLabel} \u2014 ${existing} marked ${existing === 1 ? 'day' : 'days'} came with it`)
    }
  }

  const wipeAll = () => {
    const erasedHabits = habits.length
    const erasedMarks = Object.keys(marks).length
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitle('')
    setFooter('')
    setMonth(monthKey(new Date()))
    setHabits([])
    setMarks({})
    toast.info(
      `Cleared \u2014 ${erasedHabits} ${erasedHabits === 1 ? 'habit' : 'habits'} and ${erasedMarks} marked ${erasedMarks === 1 ? 'day' : 'days'} erased from this browser`,
    )
  }

  const loadSample = () => {
    const sample = sampleStore()
    setTitle(sample.title)
    setFooter(sample.footer)
    setMonth(sample.month)
    setHabits(sample.habits)
    setMarks(sample.marks)
    toast.info('The sample month is on the grid \u2014 it replaced whatever was here')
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
    const res = validateImport(raw)
    if (!res.ok) {
      toast.error(`import refused: ${res.defect}`)
      return
    }
    setTitle(res.store.title)
    setFooter(res.store.footer)
    setMonth(res.store.month)
    setHabits(res.store.habits)
    setMarks(res.store.marks)
    toast.success(
      `Imported \u2014 ${res.store.habits.length} ${res.store.habits.length === 1 ? 'habit' : 'habits'}, ${res.markCount} marked ${res.markCount === 1 ? 'day' : 'days'}, the grid set to ${monthLabelOf(res.store.month)}`,
    )
  }

  // One renderer, two consumers: the print root injects the same cover,
  // grid and tallies the export writes, and the export writes the very
  // same functions' output into the standalone document.
  const printPages = useMemo(() => sheetPageList(title, month, sheet, habits, marks), [title, month, sheet, habits, marks])
  const exportHtml = useMemo(
    () => (hasContent ? buildHabitDocument(title, footer, month, sheet, habits, marks) : ''),
    [hasContent, title, footer, month, sheet, habits, marks],
  )

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'habit-tracker.html')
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
      const payload: HabitStore = { title, footer, month, habits, marks }
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), 'habit-tracker.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  return (
    <div className="space-y-4">
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="habit-tracker-sample">
            <Repeat className="size-4" aria-hidden="true" /> Load the sample month
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {habits.length} {habits.length === 1 ? 'habit' : 'habits'} &middot; {sheet.totalDone} done &middot; {sheet.totalMissed} missed
              {sheet.isCurrent ? ` \u00B7 through day ${sheet.spanEnd}` : ''}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every habit, every mark and the stored months from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="habit-tracker-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* The month grid — the tool's hero, full width. The table scrolls inside
          its own wrapper on phones (a 31-column month is ~900px of cells) and
          the habit-name column sticks to the left edge while it does. Days
          after today sit dimmed but stay tappable: planning ahead is allowed. */}
      <div className="rounded-xl border bg-card p-4" data-testid="habit-tracker-grid-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" /> The month grid &mdash; {sheet.monthLabel}
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {sheet.isCurrent ? `through day ${sheet.spanEnd} of ${sheet.dim} \u2014 the month so far` : `all ${sheet.dim} days`}
          </p>
        </div>
        {habits.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No habits yet &mdash; add one below or load the sample month.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-lg border bg-background pb-1 [scrollbar-width:thin]" data-testid="habit-tracker-grid">
            <table className="border-collapse text-xs" style={{ minWidth: 152 + sheet.dim * 24 }}>
              <thead>
                <tr>
                  <th scope="col" className={cn(STICKY_COL, 'p-2 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground')}>Habit</th>
                  {days.map((d) => (
                    <th
                      key={d}
                      scope="col"
                      className={cn('w-6 p-0.5 text-center text-[10px] font-semibold tabular-nums', isFutureDay(d) ? 'text-muted-foreground/50' : 'text-muted-foreground')}
                    >
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habits.map((h, hi) => (
                  <tr key={h.id}>
                    <th scope="row" className={cn(STICKY_COL, 'p-2 text-left align-middle')}>
                      <span className="inline-block size-2 shrink-0 rounded-full align-middle" style={{ background: colorFor(hi) }} aria-hidden="true" />
                      <span className="ml-1.5 align-middle">{h.name.trim() !== '' ? h.name.trim() : <span className="text-muted-foreground">unnamed</span>}</span>
                    </th>
                    {days.map((d) => {
                      const state = marks[dayKey(month, d, h.id)]
                      const future = isFutureDay(d)
                      return (
                        <td key={d} className="p-0.5">
                          <button
                            type="button"
                            onClick={() => cycleMark(h.id, d)}
                            aria-label={`${sheet.monthLabel} ${d} \u2014 ${h.name.trim() || 'unnamed habit'}: ${state === 'done' ? 'done' : state === 'missed' ? 'missed' : 'not marked'}`}
                            className={cn('flex size-6 items-center justify-center rounded-md border border-transparent transition-colors hover:border-input', future && 'opacity-40')}
                          >
                            {state === 'done' ? (
                              <span className="block size-3 rounded-full" style={{ background: colorFor(hi) }} aria-hidden="true" />
                            ) : state === 'missed' ? (
                              <span className="text-[10px] font-bold leading-none text-muted-foreground">x</span>
                            ) : null}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Tap a cell to cycle it: blank &rarr; done &rarr; missed &rarr; blank. A dot is a day done, an x is a day missed, nothing left is a day blank. In the current month the days after today sit dimmed &mdash; still tappable, for planning ahead.
        </p>
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="habit-tracker-meta">
            <p className="text-xs font-medium text-muted-foreground">The month header</p>
            <div className="mt-3 space-y-3">
              <TextField id="ht-f-title" label="Title" value={title} onChange={setTitle} placeholder="the habits I am keeping this month" max={80} />
              <div className="min-w-0">
                <Label htmlFor="ht-f-month">The month</Label>
                <select
                  id="ht-f-month"
                  value={month}
                  disabled={!loaded}
                  onChange={(e) => onMonthChange(e.target.value)}
                  aria-label="The month shown on the grid"
                  className={cn(SELECT_CLS, 'mt-1.5 w-full')}
                >
                  {loaded ? monthOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>) : <option value="">Loading the months&hellip;</option>}
                </select>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Switching months starts a fresh grid &mdash; each month keeps its own marks in this browser. In the current month the tallies run through today; a past month counts all of its days.
                </p>
              </div>
              <TextField id="ht-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={footer} onChange={setFooter} placeholder="Nudge me about Thursday&rsquo;s column: jordan@example.com" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="habit-tracker-habits">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The habits</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {habits.length} of {MAX_HABITS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Names are free text; the dot color cycles a fixed six-color palette by row. Two rows may share a name &mdash; flagged amber in the tally below, counted, never blocked.
            </p>
            {habits.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No habits yet &mdash; add one, or load the sample month.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {habits.map((h, i) => (
                  <div key={h.id} className="flex items-center gap-1.5 rounded-lg border bg-background p-2">
                    <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: colorFor(i) }} aria-hidden="true" />
                    <Input
                      value={h.name}
                      onChange={(e) => renameHabit(h.id, e.target.value.slice(0, 60))}
                      placeholder={`Habit ${i + 1} \u2014 e.g. \u201Cread 20 pages\u201D`}
                      maxLength={60}
                      aria-label={`Name for habit ${i + 1}`}
                      className="min-w-0 flex-1 text-xs"
                    />
                    <IconAction label={`Delete habit ${i + 1}${h.name.trim() !== '' ? ` \u2014 ${h.name.trim()}` : ''}`} onClick={() => removeHabit(h.id)}>
                      <Trash2 className="size-4" aria-hidden="true" />
                    </IconAction>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs" onClick={addHabit} aria-label="Add a habit">
                <Plus className="size-4" aria-hidden="true" /> Add a habit
              </Button>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="habit-tracker-tally">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden="true" /> The month, counted
              </p>
              <p className="text-xs text-muted-foreground">arithmetic, never judgment</p>
            </div>
            {habits.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the tallies appear as rows and dots arrive.</p>
            ) : (
              <>
                {sheet.dupNames.length > 0 && (
                  <div className="mt-3 rounded-lg border border-[#b45309]/40 bg-[#b45309]/5 px-3 py-2 text-xs leading-relaxed text-[#b45309]" aria-live="polite">
                    {sheet.dupNames.map((d) => (
                      <p key={d.name}>{d.count} rows say &ldquo;{d.name}&rdquo; &mdash; each keeps its own tally; duplicates are counted, never blocked.</p>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs italic leading-relaxed text-muted-foreground">{STREAK_RULE}</p>
                <div className="overflow-x-auto">
                <table className="mt-2 w-full border-collapse text-xs">
                  <thead>
                    <tr>
                      <th scope="col" className={TALLY_TH}>Habit</th>
                      <th scope="col" className={TALLY_TH_NUM}>Done</th>
                      <th scope="col" className={TALLY_TH_NUM}>Missed</th>
                      <th scope="col" className={TALLY_TH_NUM}>Current</th>
                      <th scope="col" className={TALLY_TH_NUM}>Best</th>
                    </tr>
                  </thead>
                  <tbody>
                    {habits.map((h, hi) => {
                      const t = sheet.tallyById[h.id] ?? { done: 0, missed: 0, current: 0, best: 0 }
                      return (
                        <tr key={h.id}>
                          <th scope="row" className="border-b px-2 py-1.5 text-left font-medium">
                            <span className="inline-block size-2 shrink-0 rounded-full align-middle" style={{ background: colorFor(hi) }} aria-hidden="true" />
                            <span className="ml-1.5 align-middle">{h.name.trim() !== '' ? h.name.trim() : <span className="text-muted-foreground">unnamed</span>}</span>
                          </th>
                          <td className={TALLY_TD_NUM}>{t.done}</td>
                          <td className={TALLY_TD_NUM}>{t.missed}</td>
                          <td className={TALLY_TD_NUM}>{t.current}</td>
                          <td className={TALLY_TD_NUM}>{t.best}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  The tallies are arithmetic over the dots you tapped &mdash; a dot means you say it happened. What counts as done is your call, and a blank day is a day off, not a failure.
                </p>
              </>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="habit-tracker-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the month
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the grid as a table, the tallies with the streak rule printed above them, and the footer contact &mdash; the same sheet the page renders, every string escaped, working opened straight from disk.
            </p>
            <div className="mt-4 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">The whole sheet as JSON</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={downloadJson} disabled={!hasContent}>
                  <Download className="size-4" aria-hidden="true" /> Download the JSON
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="size-4" aria-hidden="true" /> Import a JSON
                </Button>
                <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import a habit sheet JSON file" onChange={(e) => void onImportFile(e)} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                The JSON carries every month&rsquo;s marks. Import validates the whole shape first &mdash; a defect refuses the file by name, and nothing is applied half-way.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="habit-tracker-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the month
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The header and the grid, then the tallies, on A4 landscape &mdash; thirty-one columns need the width; the browser&rsquo;s own dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Local Checklist keeps one-off lists; Study Planner plans one study week; Timer Studio counts pomodoros &mdash; nothing kept a habit
        across days, so this does. The counts and streaks are arithmetic over the dots you tapped, never a judgment: what counts as done is your call, a
        missed day is a day missed, and a blank day is a day off, not a failure. Nothing here touches the network: the grid is built, counted, exported and
        printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything stays in this browser: the habits, the months and every mark are built, counted, exported and printed locally, and the only thing stored is the sheet itself under one localStorage key here." />

      {/* Print-only: the cover, the grid and the tallies, laid out from the
          same renderer output as the export — A4 landscape, because thirty-one
          columns need the width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          printPages.map((page, i) => (
            <div key={i} className="ht-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
