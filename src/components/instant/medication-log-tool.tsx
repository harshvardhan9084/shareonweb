'use client'

// Medication Log — the medicines a household keeps, tended honestly, in this
// tab: a free-text title ("the medicines this household keeps" — no date
// picker on purpose, the day lives with the grid), an optional footer contact
// line carried onto the export, and up to 25 medicines — each a free-text
// name, a dose as free text ("500 mg", "2 puffs"; a line that does not read
// as a dose stays verbatim, flagged "as written" in amber, never invented),
// up to 4 fixed time slots as free-text labels ("08:00", "after breakfast",
// "at night" — free text on purpose, no time picker), and free-text
// instructions ("with food", "avoid grapefruit"). Each medicine may carry a
// supply count — a plain number ("30") whose only math is floor(supply ÷ the
// time slots that carry text), printed "about 15 days left at the times
// written"; supply with no slots prints a dash, no supply prints a dash, and
// nothing is invented. The taken grid shows one local day at a time: each
// medicine is a row of its own time slots, one tap cycling a cell blank ->
// taken -> skipped -> blank (taken = filled dot, skipped = small x, blank =
// nothing). Marks are stored per day keyed by "YYYY-MM-DD", so past days
// keep their state; a small day select reaches the previous seven days and
// today, and the tallies count the shown day only — arithmetic over the
// taps, where a skipped slot is a deliberate skip, not a failure, and the
// page says so. Two amber flags, counted and never blocking: two medicines
// sharing a name, and a dose (or supply) kept as written. Deleting a
// medicine takes its marks with it — the toast says how many marked days
// went — and the delete is two-step when marks exist. One renderer draws the
// sheet and feeds every consumer — the live preview, the standalone HTML
// export (zero JavaScript: the header, the medicines table, the eight-day
// mark window, and a footer that says the file carries no script) and the
// print pages (A4 portrait) all drink from the same well, so the sheet you
// look at is the sheet you get. Storage is this browser only, under one
// localStorage key (kontivo-meds-v1); nothing uploads, nothing syncs. A
// saved sheet of the wrong shape keeps the defaults silently; the JSON
// import is the strict door — it validates the whole shape and refuses by
// name ("import refused: medicine 2 has no name") rather than half-apply.
// Sample data fills the first visit only when nothing is saved. And the page
// says plainly what it is not: this is arithmetic over what you tapped —
// never medical advice; what counts as taken is your call. The neighbors are
// named: Habit Tracker marks habits without doses or times, Baby Log holds a
// baby's day, Subscription Tracker watches money renewals, Timer Studio
// counts pomodoros — nothing tended a household's medicines; this one does.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { CalendarDays, Check, Copy, Download, FileJson, Pill, Plus, Printer, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** The two honest states a slot can be marked. Blank (unmarked) is the
 *  absence of a key, not a third value — a slot left blank was simply not
 *  touched. A skip is deliberate: the person said so, and the page treats it
 *  that way. */
type MarkState = 'taken' | 'skipped'

/** One fixed time slot: a free-text label on purpose — "08:00", "after
 *  breakfast", "at night". No time picker, nothing parsed out of it; the
 *  label is the truth everywhere it prints. */
interface MedSlot {
  id: string
  label: string
}

/** One medicine row: a free-text name, a dose kept verbatim, up to 4 time
 *  slots, free-text instructions, and an optional supply count held as
 *  plain-number text. Nothing here is ever repaired or guessed. */
interface Medicine {
  id: string
  name: string
  dose: string
  slots: MedSlot[]
  instructions: string
  supply: string
}

/** The whole persisted store — the localStorage key, the JSON export and the
 *  JSON import all agree on this one shape. Marks are keyed
 *  "YYYY-MM-DD:medicineId:slotId" so every day keeps its own grid under one
 *  key and past days never lose their state. */
interface MedicationStore {
  title: string
  footer: string
  medicines: Medicine[]
  marks: Record<string, MarkState>
}

/** Per-medicine arithmetic for the shown day: counts of marked slots —
 *  never a judgment about the person doing the marking. */
interface MedTally {
  taken: number
  skipped: number
}

/** Everything the renderers (preview, export, print) need about the shown
 *  day, computed once so no consumer can drift from another. */
interface SheetView {
  /** The day the grid is showing, "YYYY-MM-DD" local — "" before load. */
  shownDay: string
  dayLabelText: string
  /** The shown day and the seven before it, oldest first. */
  windowDays: string[]
  tallyByMed: Record<string, MedTally>
  shownTaken: number
  shownSkipped: number
  dupNames: Array<{ name: string; count: number }>
  totalMarks: number
  writtenDose: number
  writtenSupply: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-meds-v1'
const MAX_MEDS = 25
const MAX_SLOTS = 4

// The fixed warm palette, cycled by row position — the same six colors the
// habit tracker's dots wear, so the catalog's sheets read as one family.
const PALETTE: readonly string[] = ['#a14536', '#33604a', '#57534e', '#8b5e2a', '#7a3b52', '#2f5d68']

// The sheet's fixed look: the house paper ground, ink text, one green
// accent — the export and the printout wear it; the live grid wears the
// app's own theme, because the grid is an input, not a paper mock. Amber
// (#b45309) is reserved for the honest flags.
const ML_BG = '#fbf7ee'
const ML_TEXT = '#241c11'
const ML_MUTED = '#6f6455'
const ML_ACCENT = '#33604a'
const ML_EDGE = 'rgba(36,28,17,.14)'
const AMBER = '#b45309'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'medication-log-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'medication-log-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// The honesty line, stated on the page twice — near the grid (it closes the
// cover in the sheet markup) and again in the export's footer.
const HONESTY_LINE = 'Arithmetic over what you tapped \u2014 never medical advice; what counts as taken is your call.'

// The skip sentence, stated wherever marks are counted.
const SKIP_LINE = 'A skipped slot is a deliberate skip, not a failure.'

// The slot placeholders cycle by position — free text on purpose.
const SLOT_PLACEHOLDERS: readonly string[] = ['08:00', 'after breakfast', 'at night', 'with lunch']

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  sheet markup — no exceptions. */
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

/** "YYYY-MM-DD" from calendar parts, local time — never toISOString(), which
 *  is UTC and reads as yesterday between local midnight and UTC midnight. */
function ymdOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Parse a "YYYY-MM-DD" key into calendar parts, or null when the shape is
 *  wrong. Realness (no 2025-02-30) is isRealDate's job. */
function parseYMD(ymd: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd)
  if (!m) return null
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) }
}

/** Is "YYYY-MM-DD" a real calendar date (no 2025-02-30)? February is never
 *  guessed — the day-zero trick settles it. */
function isRealDate(datePart: string): boolean {
  const p = parseYMD(datePart)
  if (!p || p.m < 1 || p.m > 12) return false
  return p.d >= 1 && p.d <= new Date(p.y, p.m, 0).getDate()
}

/** A date shifted by whole days, local time — the Date constructor
 *  normalizes out-of-range days, so arithmetic never invents a date. */
function shiftYMD(ymd: string, days: number): string {
  const p = parseYMD(ymd)
  if (!p) return ymd
  return ymdOf(new Date(p.y, p.m - 1, p.d + days))
}

/** The review window: the shown day and the seven before it, oldest first —
 *  exactly the eight days the day select offers. */
function windowOf(shown: string): string[] {
  const p = parseYMD(shown)
  if (!p) return []
  const out: string[] = []
  for (let i = 7; i >= 0; i--) out.push(shiftYMD(shown, -i))
  return out
}

/** "Wed, Feb 19" — or the raw key if it does not parse. */
function dayLabel(ymd: string): string {
  const p = parseYMD(ymd)
  if (!p) return ymd
  return new Date(p.y, p.m - 1, p.d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

/** "Feb 19" — the compact head the eight-day window's columns wear. */
function shortDayLabel(ymd: string): string {
  const p = parseYMD(ymd)
  if (!p) return ymd
  return new Date(p.y, p.m - 1, p.d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/** The day select: today first is wrong — it runs oldest to newest, so
 *  reading down the list walks forward through the week. */
function dayOptions(): Array<{ value: string; label: string }> {
  const now = new Date()
  const out: Array<{ value: string; label: string }> = []
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const value = ymdOf(d)
    const label = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    out.push({
      value,
      label: i === 0 ? `Today \u2014 ${label}` : i === 1 ? `Yesterday \u2014 ${label}` : label,
    })
  }
  return out
}

/** The storage key for one mark: "YYYY-MM-DD:medicineId:slotId". Ids are
 *  validated to keep to letters, numbers, dashes and underscores, so no id
 *  ever holds a colon and the parse below is exact — or it is null. */
interface MarkKeyParts {
  date: string
  medId: string
  slotId: string
}

function parseMarkKey(key: string): MarkKeyParts | null {
  if (key.indexOf(':') !== 10) return null
  const date = key.slice(0, 10)
  const rest = key.slice(11)
  const split = rest.indexOf(':')
  if (split <= 0 || split === rest.length - 1) return null
  return { date, medId: rest.slice(0, split), slotId: rest.slice(split + 1) }
}

/** Parse a plain-number field (supply) honestly: commas and spaces are
 *  stripped, so "30" and "1,200" work; anything else — "a few strips" —
 *  returns null and the caller keeps the text verbatim, never a made-up
 *  number. */
function parsePlainNumber(raw: string): number | null {
  const t = raw.trim().replace(/[₹$€£¥]/gu, '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/**
 * A dose parses when the line starts with a plain number — "500 mg",
 * "2 puffs", "1.5 ml", "500mg" (commas ignored). Anything else — "half a
 * tablet", "as directed" — does not parse, and the caller keeps the text
 * verbatim, flagged "as written" in amber. The dose is never fed into any
 * math; parsing only decides whether the flag shows.
 */
function doseParses(raw: string): boolean {
  return /^\s*\d+(?:\.\d+)?/.test(raw.replace(/,/g, ''))
}

/** The time slots that carry text — the only ones that count as schedule.
 *  An empty slot row is a slot not yet written, not a dose. */
function labeledSlots(med: Medicine): MedSlot[] {
  return med.slots.filter((s) => s.label.trim() !== '')
}

/**
 * The honest refill line: floor(supply ÷ the slots that carry text) —
 * "about 15 days left at the times written". Supply with no slots prints a
 * dash, no supply prints a dash, and a supply that does not parse never
 * reaches here as a number (the caller flags it "as written") — nothing is
 * invented, and nothing rounds up.
 */
function supplyLine(med: Medicine): string {
  const raw = med.supply.trim()
  if (raw === '') return '\u2014'
  const n = parsePlainNumber(raw)
  if (n === null) return '\u2014'
  const slots = labeledSlots(med).length
  if (slots === 0) return '\u2014'
  return `about ${Math.floor(n / slots)} days left at the times written`
}

/** Duplicate names, lowercased and trimmed for comparison — flagged, never
 *  blocked: two rows may both say "amoxicillin" and each keeps its own
 *  marks. */
function duplicateNames(meds: Medicine[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>()
  for (const m of meds) {
    const n = m.name.trim().toLowerCase()
    if (n === '') continue
    counts.set(n, (counts.get(n) ?? 0) + 1)
  }
  const out: Array<{ name: string; count: number }> = []
  for (const [name, count] of counts) {
    if (count > 1) out.push({ name, count })
  }
  return out
}

/** How many marks a medicine (or one of its slots) holds — the number the
 *  delete toasts state honestly. */
function countMarksFor(marks: Record<string, MarkState>, medId: string, slotId?: string): number {
  let n = 0
  for (const k of Object.keys(marks)) {
    const p = parseMarkKey(k)
    if (!p || p.medId !== medId) continue
    if (slotId !== undefined && p.slotId !== slotId) continue
    n += 1
  }
  return n
}

/** Marks minus the ones a predicate claims — deleting a medicine or a slot
 *  takes its marks with it, all under the same store shape. */
function stripMarks(marks: Record<string, MarkState>, pred: (p: MarkKeyParts) => boolean): Record<string, MarkState> {
  const next: Record<string, MarkState> = {}
  for (const [k, v] of Object.entries(marks)) {
    const p = parseMarkKey(k)
    if (p && pred(p)) continue
    next[k] = v
  }
  return next
}

// ---------- the renderer: one renderer, every consumer ----------
// mlCss(), headerMarkup(), medsTableMarkup(), marksGridMarkup(),
// docBodyMarkup() and buildMedDocument() are the single source for what this
// sheet is. The exported document, the live preview and the print pages all
// render their output, so nothing about the sheet is ever implemented twice
// and the file cannot drift from the counts the live grid shows. (The taken
// grid itself is interactive React — the one consumer that must handle taps
// — but it drinks from the same store state and the same tally arithmetic.)

function mlCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.9rem;background:${ML_BG};color:${ML_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.ml-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${ML_ACCENT}}`,
    `${prefix}.ml-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.ml-rule{width:4rem;height:3px;border-radius:999px;background:${ML_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.ml-stance{margin:.4rem 0 0;font-size:.85rem;color:${ML_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.ml-section-title{margin:1.6rem 0 .7rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${ML_EDGE};page-break-after:avoid}`,
    `${prefix}.ml-flag{margin:.2rem 0 .8rem;padding:.55rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.ml-flag p{margin:0 0 .25rem}${prefix}.ml-flag p:last-child{margin:0}`,
    `${prefix}.ml-table-wrap{overflow-x:auto}`,
    `${prefix}.ml-table{width:100%;min-width:30rem;border-collapse:collapse;font-size:.9rem;margin:0 0 .6rem}`,
    `${prefix}.ml-table th{text-align:left;font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${ML_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.ml-table td{padding:.4rem .55rem;border-bottom:1px solid ${ML_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.ml-table tr{page-break-inside:avoid}`,
    `${prefix}.ml-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.4rem;vertical-align:baseline}`,
    `${prefix}.ml-muted{color:${ML_MUTED}}`,
    `${prefix}.ml-written{color:${AMBER};font-style:italic}`,
    `${prefix}.ml-note{margin:.2rem 0 0;font-size:.8rem;color:${ML_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.ml-grid-wrap{overflow-x:auto}`,
    `${prefix}.ml-grid{border-collapse:collapse;font-size:.85rem;margin:0 0 .6rem}`,
    `${prefix}.ml-grid th,${prefix}.ml-grid td{border:1px solid ${ML_EDGE};padding:.3rem .45rem;text-align:center}`,
    `${prefix}.ml-grid th{font-size:.68rem;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:${ML_MUTED}}`,
    `${prefix}.ml-grid .ml-dayhead{font-size:.66rem;letter-spacing:0;text-transform:none;white-space:nowrap;font-variant-numeric:tabular-nums}`,
    `${prefix}.ml-grid .ml-dayhead.shown{color:${ML_ACCENT};font-weight:700}`,
    `${prefix}.ml-grid .ml-name{min-width:9rem;max-width:12rem;background:${ML_BG};text-align:left;font-size:.8rem;font-weight:600;letter-spacing:0;text-transform:none;overflow-wrap:anywhere}`,
    `${prefix}.ml-grid td{min-width:3.2rem;height:1.5rem}`,
    `${prefix}.ml-x{font-weight:700;color:${ML_TEXT}}`,
    `${prefix}.ml-blank{color:rgba(36,28,17,.4)}`,
    `${prefix}.ml-legend{margin:.2rem 0 .8rem;font-size:.82rem;color:${ML_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ml-tally-line{margin:.2rem 0 .8rem;font-size:.9rem;overflow-wrap:anywhere}`,
    `${prefix}.ml-empty{margin:.6rem 0;font-size:.9rem;color:${ML_MUTED};font-style:italic}`,
    `${prefix}.ml-contact{margin:0 0 1rem;font-size:.9rem;color:${ML_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ml-honest{margin:0 0 1rem;font-size:.85rem;color:${ML_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.ml-foot{margin:1.6rem 0 2.5rem;padding-top:1rem;border-top:1px solid ${ML_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${ML_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the title as typed, the counts the sheet stands on, and the
 *  honesty line — which here sits near the grid, and again in the export's
 *  footer. */
function headerMarkup(store: MedicationStore, view: SheetView): string {
  const n = store.medicines.length
  const bits = [`${n} ${n === 1 ? 'medicine' : 'medicines'}`, `${view.totalMarks} marked ${view.totalMarks === 1 ? 'day' : 'days'}`]
  const written = view.writtenDose + view.writtenSupply
  if (written > 0) bits.push(`${written} as written`)
  return [
    '<header class="ml-cover">',
    `<p class="ml-kicker">Medication log \u00B7 ${bits.join(' \u00B7 ')}</p>`,
    `<h1 class="ml-cover-title">${escapeHtml(store.title.trim() || 'Medication log')}</h1>`,
    '<div class="ml-rule" aria-hidden="true"></div>',
    `<p class="ml-stance">${escapeHtml(HONESTY_LINE)}</p>`,
    '</header>',
  ].join('\n')
}

/** The medicines table, in row order: name, dose as typed (with the "as
 *  written" mark where it does not parse), the time slots as written,
 *  instructions, the supply as typed, and the refill line — floor arithmetic
 *  or a dash, never a guess. */
function medsTableMarkup(store: MedicationStore): string {
  if (store.medicines.length === 0) {
    return '<p class="ml-empty">No medicines yet \u2014 the table starts with the first row.</p>'
  }
  const dups = duplicateNames(store.medicines)
  const flag =
    dups.length > 0
      ? `<div class="ml-flag">${dups
          .map((d) => `<p>${d.count} medicines say \u201C${escapeHtml(d.name)}\u201D \u2014 each keeps its own row and its own marks; duplicates are counted, never blocked.</p>`)
          .join('')}</div>`
      : ''
  const rows = store.medicines
    .map((m, i) => {
      const color = colorFor(i)
      const name = m.name.trim() || 'unnamed'
      const dose = m.dose.trim()
      const doseWritten = dose !== '' && !doseParses(dose)
      const doseCell = dose === '' ? '<span class="ml-muted">\u2014</span>' : `${escapeHtml(dose)}${doseWritten ? ' <span class="ml-written">(as written)</span>' : ''}`
      const slots = m.slots.map((s) => s.label.trim()).filter((l) => l !== '')
      const timesCell = slots.length === 0 ? '<span class="ml-muted">\u2014</span>' : escapeHtml(slots.join(' \u00B7 '))
      const instr = m.instructions.trim()
      const instrCell = instr === '' ? '<span class="ml-muted">\u2014</span>' : escapeHtml(instr)
      const supply = m.supply.trim()
      const supplyWritten = supply !== '' && parsePlainNumber(supply) === null
      const supplyCell =
        supply === ''
          ? '<span class="ml-muted">\u2014</span>'
          : `<span class="${supplyWritten ? 'ml-written' : ''}">${escapeHtml(supply)}</span>${supplyWritten ? ' <span class="ml-written">(as written)</span>' : ''}`
      const refill = supplyLine(m)
      const refillCell = refill === '\u2014' ? '<span class="ml-muted">\u2014</span>' : escapeHtml(refill)
      return `<tr><th scope="row"><span class="ml-dot" style="background:${color}" aria-hidden="true"></span>${escapeHtml(name)}</th><td>${doseCell}</td><td>${timesCell}</td><td>${instrCell}</td><td>${supplyCell}</td><td>${refillCell}</td></tr>`
    })
    .join('\n')
  return [
    flag,
    '<div class="ml-table-wrap">',
    '<table class="ml-table"><thead><tr><th scope="col">Medicine</th><th scope="col">Dose</th><th scope="col">Times</th><th scope="col">Instructions</th><th scope="col">Supply</th><th scope="col">Refill</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table></div>',
    '<p class="ml-note">Doses, times and instructions print exactly as written. The refill line is arithmetic \u2014 supply divided by the time slots that carry text, floored \u2014 and a dash means no supply counted or no time slots written; nothing is invented.</p>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The eight-day mark window as a plain table: medicine rows, day columns
 *  (the shown day's column wears the accent), and the cell glyphs — a dot
 *  per taken slot, an x per skipped slot, "\u00B7" per blank, in the order
 *  the times are written. A dash marks a medicine with no fixed times. */
function marksGridMarkup(store: MedicationStore, view: SheetView): string {
  if (view.windowDays.length === 0) {
    return '<p class="ml-empty">No day is shown yet \u2014 the window opens when a day is picked.</p>'
  }
  const shownIdx = view.windowDays.length - 1
  const head = `<tr><th class="ml-name" scope="col">Medicine</th>${view.windowDays
    .map((d, i) => `<th class="ml-dayhead${i === shownIdx ? ' shown' : ''}" scope="col">${escapeHtml(shortDayLabel(d))}</th>`)
    .join('')}</tr>`
  const rows = store.medicines
    .map((m, i) => {
      const color = colorFor(i)
      const label = m.name.trim() || 'unnamed'
      const slots = labeledSlots(m)
      const cells = view.windowDays
        .map((d) => {
          if (slots.length === 0) return '<td><span class="ml-muted">\u2014</span></td>'
          const glyphs = slots
            .map((s) => {
              const v = store.marks[`${d}:${m.id}:${s.id}`]
              if (v === 'taken') return `<span class="ml-dot" style="background:${color}" aria-hidden="true"></span>`
              if (v === 'skipped') return '<span class="ml-x">x</span>'
              return '<span class="ml-blank">&middot;</span>'
            })
            .join(' ')
          return `<td>${glyphs}</td>`
        })
        .join('')
      return `<tr><th class="ml-name" scope="row"><span class="ml-dot" style="background:${color}" aria-hidden="true"></span>${escapeHtml(label)}</th>${cells}</tr>`
    })
    .join('\n')
  const tally =
    view.shownDay !== ''
      ? `<p class="ml-tally-line">On ${escapeHtml(view.dayLabelText)} (${escapeHtml(view.shownDay)}): ${view.shownTaken} taken \u00B7 ${view.shownSkipped} skipped \u2014 ${escapeHtml(SKIP_LINE)}</p>`
      : ''
  return [
    '<div class="ml-grid-wrap">',
    `<table class="ml-grid"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`,
    tally,
    '<p class="ml-legend">Rows are medicines; each cell reads that day\u2019s time slots in the order written \u2014 a dot is a slot taken, an x is a slot skipped, \u201C\u00B7\u201D is a slot left blank, and a dash is a medicine with no fixed times. The accent column is the shown day; the window runs eight days, and the JSON export carries every marked day.</p>',
  ].join('\n')
}

/** The sheet body the preview, the print root and the export all share. */
function docBodyMarkup(store: MedicationStore, view: SheetView): string {
  return [
    headerMarkup(store, view),
    '<h2 class="ml-section-title">The medicines</h2>',
    medsTableMarkup(store),
    `<h2 class="ml-section-title">The taken window \u2014 ${escapeHtml(view.dayLabelText || 'today')} and the seven days before</h2>`,
    marksGridMarkup(store, view),
    store.footer.trim() ? `<p class="ml-contact">${escapeHtml(store.footer.trim())}</p>` : '',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, the
// medicines table, the mark window, the footer contact — and zero
// JavaScript, because a sheet's navigation is scrolling and paper, which is
// what pages do without script. The honesty line returns in the footer, and
// the footer says the file carries no script, plainly.
function buildMedDocument(store: MedicationStore, view: SheetView): string {
  const docTitle = escapeHtml(store.title.trim() || 'Medication log')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.ml-root{max-width:46rem;width:100%}',
    mlCss('.ml-root', '.ml-root '),
    '@media print{.ml-table-wrap,.ml-grid-wrap{overflow:visible}}',
    '@page{size:A4 portrait;margin:14mm 16mm}',
    '</style></head><body><main class="ml-root">',
    docBodyMarkup(store, view),
    `<p class="ml-honest">${escapeHtml(HONESTY_LINE)} ${escapeHtml(SKIP_LINE)}</p>`,
    '<footer class="ml-foot"><span>Built with ShareOnWeb&#8217;s Medication Log</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, clamp the counts to their caps. A mark whose medicine
 *  or slot no longer exists, whose date is not real, or whose value is
 *  neither taken nor skipped is dropped — the sheet stays whole or it stays
 *  out. A wrong shape returns null and the caller keeps the defaults
 *  silently. (The JSON import is the strict door: it refuses by name.) */
function loadStored(): MedicationStore | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')
    const seenMeds = new Set<string>()
    const medicines: Medicine[] = (Array.isArray(e.medicines) ? e.medicines : [])
      .filter(isObj)
      .slice(0, MAX_MEDS)
      .map((m, i) => {
        const rawId = typeof m.id === 'string' && /^[\w-]+$/.test(m.id) ? m.id : ''
        const id = rawId !== '' && !seenMeds.has(rawId) ? rawId : `${mkId()}-${i}`
        seenMeds.add(id)
        const seenSlots = new Set<string>()
        const slots: MedSlot[] = (Array.isArray(m.slots) ? m.slots : [])
          .filter(isObj)
          .slice(0, MAX_SLOTS)
          .map((s, j) => {
            const rawSid = typeof s.id === 'string' && /^[\w-]+$/.test(s.id) ? s.id : ''
            const sid = rawSid !== '' && !seenSlots.has(rawSid) ? rawSid : `${id}-s${j}`
            seenSlots.add(sid)
            return { id: sid, label: str(s.label, 40) }
          })
        return {
          id,
          name: str(m.name, 60),
          dose: str(m.dose, 40),
          slots,
          instructions: str(m.instructions, 120),
          supply: str(m.supply, 12),
        }
      })
    const slotIdsByMed = new Map<string, Set<string>>(medicines.map((m) => [m.id, new Set(m.slots.map((s) => s.id))]))
    const marks: Record<string, MarkState> = {}
    if (typeof e.marks === 'object' && e.marks !== null && !Array.isArray(e.marks)) {
      for (const [k, v] of Object.entries(e.marks)) {
        if (v !== 'taken' && v !== 'skipped') continue
        const p = parseMarkKey(k)
        if (!p || !isRealDate(p.date)) continue
        if (!slotIdsByMed.get(p.medId)?.has(p.slotId)) continue
        marks[k] = v
      }
    }
    return {
      title: str(e.title, 120),
      footer: str(e.footer, 160),
      medicines,
      marks,
    }
  } catch {
    return null
  }
}

// ---------- the strict door: JSON import ----------

type ImportResult = { ok: true; store: MedicationStore; markCount: number } | { ok: false; defect: string }

/**
 * The whole shape is checked before anything applies: title, footer, every
 * medicine, every slot, every mark. The first defect refuses the file — the
 * defect is named precisely enough to fix ("import refused: medicine 2 has
 * no name") and nothing is ever applied half-way.
 */
function validateImport(raw: unknown): ImportResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no medication log at the top \u2014 it is not an object' }
  }
  const e = raw as Record<string, unknown>
  if (typeof e.title !== 'string') return { ok: false, defect: 'the title is missing or not text' }
  if (typeof e.footer !== 'string') return { ok: false, defect: 'the footer contact is missing or not text' }
  if (!Array.isArray(e.medicines)) return { ok: false, defect: 'medicines is missing or not a list' }
  if (e.medicines.length > MAX_MEDS) {
    return { ok: false, defect: `${e.medicines.length} medicines \u2014 the cap is ${MAX_MEDS}` }
  }
  const seenMeds = new Set<string>()
  const medicines: Medicine[] = []
  for (let i = 0; i < e.medicines.length; i++) {
    const m = e.medicines[i]
    if (typeof m !== 'object' || m === null || Array.isArray(m)) {
      return { ok: false, defect: `medicine ${i + 1} is not an object` }
    }
    const r = m as Record<string, unknown>
    const id = typeof r.id === 'string' ? r.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `medicine ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenMeds.has(id)) return { ok: false, defect: `medicine id "${id}" appears twice` }
    if (typeof r.name !== 'string') return { ok: false, defect: `medicine ${i + 1} has no name` }
    for (const f of ['dose', 'instructions', 'supply'] as const) {
      if (typeof r[f] !== 'string') return { ok: false, defect: `medicine ${i + 1} has a ${f} that is not text` }
    }
    if (!Array.isArray(r.slots)) return { ok: false, defect: `medicine ${i + 1} has no slot list` }
    if (r.slots.length > MAX_SLOTS) {
      return { ok: false, defect: `medicine ${i + 1} carries ${r.slots.length} time slots \u2014 the cap is ${MAX_SLOTS}` }
    }
    const seenSlots = new Set<string>()
    const slots: MedSlot[] = []
    for (let j = 0; j < r.slots.length; j++) {
      const s = r.slots[j]
      if (typeof s !== 'object' || s === null || Array.isArray(s)) {
        return { ok: false, defect: `medicine ${i + 1} slot ${j + 1} is not an object` }
      }
      const rs = s as Record<string, unknown>
      const sid = typeof rs.id === 'string' ? rs.id.trim() : ''
      if (!/^[\w-]+$/.test(sid)) {
        return { ok: false, defect: `medicine ${i + 1} slot ${j + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
      }
      if (seenSlots.has(sid)) return { ok: false, defect: `medicine ${i + 1} repeats the slot id "${sid}"` }
      if (typeof rs.label !== 'string') return { ok: false, defect: `medicine ${i + 1} slot ${j + 1} has no label text` }
      seenSlots.add(sid)
      slots.push({ id: sid, label: rs.label.slice(0, 40) })
    }
    seenMeds.add(id)
    medicines.push({
      id,
      name: (r.name as string).slice(0, 60),
      dose: (r.dose as string).slice(0, 40),
      slots,
      instructions: (r.instructions as string).slice(0, 120),
      supply: (r.supply as string).slice(0, 12),
    })
  }
  if (typeof e.marks !== 'object' || e.marks === null || Array.isArray(e.marks)) {
    return { ok: false, defect: 'marks is missing or not an object' }
  }
  const entries = Object.entries(e.marks)
  if (entries.length > 50000) {
    return { ok: false, defect: `${entries.length} marks is far more than one medicine log could hold` }
  }
  const marks: Record<string, MarkState> = {}
  for (let i = 0; i < entries.length; i++) {
    const [k, v] = entries[i]
    const p = parseMarkKey(k)
    if (!p) return { ok: false, defect: `marks entry ${i + 1} is not "date:medicine:slot"` }
    if (!isRealDate(p.date)) {
      return { ok: false, defect: `marks entry ${i + 1} names ${JSON.stringify(p.date)}, which is not a real date` }
    }
    if (!seenMeds.has(p.medId)) {
      return { ok: false, defect: `marks entry ${i + 1} points at medicine "${p.medId}", which is not on the sheet` }
    }
    const med = medicines.find((m) => m.id === p.medId)
    if (med && !med.slots.some((s) => s.id === p.slotId)) {
      return { ok: false, defect: `marks entry ${i + 1} points at slot "${p.slotId}", which medicine "${p.medId}" does not carry` }
    }
    if (v !== 'taken' && v !== 'skipped') {
      return { ok: false, defect: `marks entry ${i + 1} is ${JSON.stringify(v)} \u2014 only "taken" or "skipped" count` }
    }
    marks[k] = v
  }
  return {
    ok: true,
    store: {
      title: e.title.slice(0, 120),
      footer: e.footer.slice(0, 160),
      medicines,
      marks,
    },
    markCount: entries.length,
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  mlCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:42rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the cover, the
// medicines table and the mark window — the browser's own dialog turns that
// into the PDF. A4 PORTRAIT: eight day columns and six table fields fit the
// page's width with room to spare.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .ml-cover-title{font-size:18pt}`,
  `#${PRINT_ROOT} .ml-section-title{font-size:12pt}`,
  `#${PRINT_ROOT} .ml-table-wrap,#${PRINT_ROOT} .ml-grid-wrap{overflow:visible}`,
  `#${PRINT_ROOT} .ml-table tr,#${PRINT_ROOT} .ml-grid tr{page-break-inside:avoid}`,
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  mlCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// Three medicines that double as the tool's own documentation: the
// amoxicillin is twice daily with a supply of 30, so "about 15 days left at
// the times written" shows itself; the cetirizine runs once at night and is
// deliberately skipped today — the one skip that makes taken and skipped
// visibly differ; the ibuprofen is as-needed with no fixed times, so its
// refill row prints a dash and its grid row has nothing to tap — and its
// dose, "half a tablet", stays verbatim under the amber "as written" flag.
// Three previous days carry marks so the day select visibly shows state
// kept.
function sampleStore(): MedicationStore {
  const today = todayYMD()
  const amox = 'meds-sample-amox'
  const amoxA = 'meds-sample-amox-breakfast'
  const amoxB = 'meds-sample-amox-bedtime'
  const ceti = 'meds-sample-ceti'
  const cetiN = 'meds-sample-ceti-night'
  const ibu = 'meds-sample-ibu'
  const medicines: Medicine[] = [
    {
      id: amox,
      name: 'Amoxicillin',
      dose: '500 mg',
      instructions: 'with food, until the course is done',
      supply: '30',
      slots: [
        { id: amoxA, label: 'after breakfast' },
        { id: amoxB, label: 'at bedtime' },
      ],
    },
    {
      id: ceti,
      name: 'Cetirizine',
      dose: '10 mg',
      instructions: 'for the hay fever \u2014 it makes her drowsy, so nights only',
      supply: '',
      slots: [{ id: cetiN, label: 'at night' }],
    },
    {
      id: ibu,
      name: 'Ibuprofen',
      dose: 'half a tablet',
      instructions: 'only if the fever comes back \u2014 never on an empty stomach',
      supply: '16',
      slots: [],
    },
  ]
  const marks: Record<string, MarkState> = {}
  const put = (medId: string, slotId: string, back: number, state: MarkState) => {
    marks[`${shiftYMD(today, -back)}:${medId}:${slotId}`] = state
  }
  // Today: both amoxicillin slots taken; the cetirizine slot deliberately
  // skipped — the one skip on the sheet.
  put(amox, amoxA, 0, 'taken')
  put(amox, amoxB, 0, 'taken')
  put(ceti, cetiN, 0, 'skipped')
  // Yesterday: everything kept.
  put(amox, amoxA, 1, 'taken')
  put(amox, amoxB, 1, 'taken')
  put(ceti, cetiN, 1, 'taken')
  // Two days ago: the bedtime slot left blank — a day partly remembered,
  // and a blank cell in the review window.
  put(amox, amoxA, 2, 'taken')
  put(ceti, cetiN, 2, 'taken')
  // Three days ago: kept.
  put(amox, amoxA, 3, 'taken')
  put(amox, amoxB, 3, 'taken')
  return {
    title: 'The medicines this household keeps',
    footer: 'Refill day is Friday \u2014 questions for the pharmacist go on the list by the kettle.',
    medicines,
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
  // size-11: the 44px tap-target floor, same as the vehicle log's row icons.
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground sm:size-8" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function MedicationLogTool() {
  // Empty everything on both server and client for the first render; the
  // stored log arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the log is never less than whole.
  const [title, setTitle] = useState('')
  const [footer, setFooter] = useState('')
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [marks, setMarks] = useState<Record<string, MarkState>>({})
  // The day the taken grid is showing — view state, not store: it starts at
  // today after mount and is never persisted.
  const [day, setDay] = useState('')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty log.
  const skipSaveRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, footer, medicines, marks }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, footer, medicines, marks, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a log is only seeded from
  // storage when the key actually holds one — otherwise the sample fills
  // in, and the shown day starts at today, local.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setTitle(stored.title)
        setFooter(stored.footer)
        setMedicines(stored.medicines)
        setMarks(stored.marks)
      } else {
        const sample = sampleStore()
        setTitle(sample.title)
        setFooter(sample.footer)
        setMedicines(sample.medicines)
        setMarks(sample.marks)
      }
      setDay(todayYMD())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The day select: the previous seven days and today, oldest first. Built
  // after the deferred load so the server-rendered markup matches hydration.
  const dayOpts = useMemo(() => (loaded ? dayOptions() : []), [loaded])

  // One view of the shown day for every consumer — the live counts, the
  // export document and the print pages all read these same numbers.
  const view = useMemo<SheetView>(() => {
    const windowDays = day === '' ? [] : windowOf(day)
    const tallyByMed: Record<string, MedTally> = {}
    let shownTaken = 0
    let shownSkipped = 0
    for (const m of medicines) {
      const t: MedTally = { taken: 0, skipped: 0 }
      for (const s of m.slots) {
        if (s.label.trim() === '') continue
        const v = marks[`${day}:${m.id}:${s.id}`]
        if (v === 'taken') {
          t.taken += 1
          shownTaken += 1
        } else if (v === 'skipped') {
          t.skipped += 1
          shownSkipped += 1
        }
      }
      tallyByMed[m.id] = t
    }
    let writtenDose = 0
    let writtenSupply = 0
    for (const m of medicines) {
      if (m.dose.trim() !== '' && !doseParses(m.dose)) writtenDose += 1
      if (m.supply.trim() !== '' && parsePlainNumber(m.supply) === null) writtenSupply += 1
    }
    return {
      shownDay: day,
      dayLabelText: day === '' ? '' : dayLabel(day),
      windowDays,
      tallyByMed,
      shownTaken,
      shownSkipped,
      dupNames: duplicateNames(medicines),
      totalMarks: Object.keys(marks).length,
      writtenDose,
      writtenSupply,
    }
  }, [day, medicines, marks])

  // Marks per medicine, counted once — the delete questions and the tap
  // grid's row tallies read the same map.
  const marksPerMed = useMemo(() => {
    const byMed = new Map<string, number>()
    for (const k of Object.keys(marks)) {
      const p = parseMarkKey(k)
      if (!p) continue
      byMed.set(p.medId, (byMed.get(p.medId) ?? 0) + 1)
    }
    return byMed
  }, [marks])

  // Duplicate names are counted, never blocked — the amber line says so.
  const dupCount = useMemo(() => medicines.filter((m) => m.name.trim() !== '' && (view.dupNames.some((d) => d.name === m.name.trim().toLowerCase()))).length, [medicines, view.dupNames])

  const store = useMemo<MedicationStore>(() => ({ title, footer, medicines, marks }), [title, footer, medicines, marks])

  const hasContent = medicines.length > 0 || title.trim() !== '' || footer.trim() !== ''
  const writtenTotal = view.writtenDose + view.writtenSupply

  const patchMed = (id: string, patch: Partial<Omit<Medicine, 'id' | 'slots'>>) =>
    setMedicines((cur) => cur.map((m) => (m.id === id ? { ...m, ...patch } : m)))

  const patchSlot = (medId: string, slotId: string, label: string) =>
    setMedicines((cur) =>
      cur.map((m) => (m.id === medId ? { ...m, slots: m.slots.map((s) => (s.id === slotId ? { ...s, label } : s)) } : m)),
    )

  const addMed = () => {
    if (medicines.length >= MAX_MEDS) {
      toast.error(`${MAX_MEDS} medicines is the cap for one log \u2014 remove a row to make room`)
      return
    }
    setMedicines((cur) => [...cur, { id: mkId(), name: '', dose: '', slots: [], instructions: '', supply: '' }])
  }

  const addSlot = (medId: string) => {
    const med = medicines.find((m) => m.id === medId)
    if (!med) return
    if (med.slots.length >= MAX_SLOTS) {
      toast.error('Four time slots is the cap for one medicine')
      return
    }
    setMedicines((cur) =>
      cur.map((m) => (m.id === medId ? { ...m, slots: [...m.slots, { id: `${m.id}-s-${mkId()}`, label: '' }] } : m)),
    )
  }

  const removeMed = (id: string) => {
    const med = medicines.find((m) => m.id === id)
    if (!med) return
    const label = med.name.trim() !== '' ? `\u201C${med.name.trim()}\u201D` : 'the unnamed medicine'
    const gone = countMarksFor(marks, id)
    setMedicines((cur) => cur.filter((m) => m.id !== id))
    setMarks((cur) => stripMarks(cur, (p) => p.medId === id))
    toast.info(
      `${label} removed \u2014 ${gone === 0 ? 'no marked days went with it' : `${gone} marked ${gone === 1 ? 'day' : 'days'} went with it`}`,
    )
  }

  const removeSlot = (medId: string, slotId: string) => {
    const med = medicines.find((m) => m.id === medId)
    const slot = med?.slots.find((s) => s.id === slotId)
    if (!med || !slot) return
    const medName = med.name.trim() !== '' ? `\u201C${med.name.trim()}\u201D` : 'the unnamed medicine'
    const gone = countMarksFor(marks, medId, slotId)
    setMedicines((cur) => cur.map((m) => (m.id === medId ? { ...m, slots: m.slots.filter((s) => s.id !== slotId) } : m)))
    setMarks((cur) => stripMarks(cur, (p) => p.medId === medId && p.slotId === slotId))
    toast.info(
      `Slot \u201C${slot.label.trim() !== '' ? slot.label.trim() : 'unnamed time'}\u201D removed from ${medName} \u2014 ${gone === 0 ? 'no marked days went with it' : `${gone} marked ${gone === 1 ? 'day' : 'days'} went with it`}`,
    )
  }

  // One tap cycles a cell: blank -> taken -> skipped -> blank. The key
  // carries the shown day, so past days keep their own state.
  const cycleMark = (medId: string, slotId: string) => {
    const key = `${day}:${medId}:${slotId}`
    setMarks((cur) => {
      const next = { ...cur }
      const s = next[key]
      if (s === undefined) next[key] = 'taken'
      else if (s === 'taken') next[key] = 'skipped'
      else delete next[key]
      return next
    })
  }

  const wipeAll = () => {
    const erasedMeds = medicines.length
    const erasedMarks = Object.keys(marks).length
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitle('')
    setFooter('')
    setMedicines([])
    setMarks({})
    toast.info(
      `Cleared \u2014 ${erasedMeds} ${erasedMeds === 1 ? 'medicine' : 'medicines'} and ${erasedMarks} marked ${erasedMarks === 1 ? 'day' : 'days'} erased from this browser`,
    )
  }

  const loadSample = () => {
    const sample = sampleStore()
    setTitle(sample.title)
    setFooter(sample.footer)
    setMedicines(sample.medicines)
    setMarks(sample.marks)
    setDay(todayYMD())
    toast.info('The sample log is on the page \u2014 it replaced whatever was here')
  }

  const onImportFile = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    let raw: unknown
    try {
      raw = JSON.parse(await file.text())
    } catch {
      toast.error(`import refused: \u201C${file.name}\u201D is not valid JSON`)
      return
    }
    const res = validateImport(raw)
    if (!res.ok) {
      toast.error(`import refused: ${res.defect}`)
      return
    }
    setTitle(res.store.title)
    setFooter(res.store.footer)
    setMedicines(res.store.medicines)
    setMarks(res.store.marks)
    const n = res.store.medicines.length
    toast.success(
      `Imported \u2014 ${n} ${n === 1 ? 'medicine' : 'medicines'}, ${res.markCount} marked ${res.markCount === 1 ? 'day' : 'days'}; it replaced what was here`,
    )
  }

  // One renderer, two consumers: the preview injects the same sheet the
  // export writes, and the export writes the very same functions' output
  // into the standalone document.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(store, view) : ''), [hasContent, store, view])
  const exportHtml = useMemo(() => (hasContent ? buildMedDocument(store, view) : ''), [hasContent, store, view])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'medication-log.html')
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
      downloadBlob(new Blob([JSON.stringify(store, null, 2)], { type: 'application/json;charset=utf-8' }), 'medication-log.json')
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
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="medication-log-sample">
            <Pill className="size-4" aria-hidden="true" /> Load the sample log
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {medicines.length} {medicines.length === 1 ? 'medicine' : 'medicines'} &middot; {view.totalMarks} marked {view.totalMarks === 1 ? 'day' : 'days'}
              {writtenTotal > 0 && ` \u00B7 ${writtenTotal} as written`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the medication log \u2014 ${medicines.length} ${medicines.length === 1 ? 'medicine' : 'medicines'} and ${view.totalMarks} marked ${view.totalMarks === 1 ? 'day' : 'days'}?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="medication-log-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* The taken grid — the tool's hero, full width. One local day at a
          time: each medicine is a row of its own time slots, one tap cycling
          blank -> taken -> skipped -> blank. The day select reaches the
          previous seven days and today; past days keep their marks, so
          reviewing turns into correcting with one tap. */}
      <div className="rounded-xl border bg-card p-4" data-testid="medication-log-grid">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" /> The taken grid{view.dayLabelText !== '' ? ` \u2014 ${view.dayLabelText}` : ''}
          </p>
          <select
            id="ml-day"
            value={day}
            disabled={!loaded}
            onChange={(e) => setDay(e.target.value)}
            aria-label="The day shown on the taken grid"
            className={cn(SELECT_CLS, 'h-11 w-full max-w-64 sm:h-9')}
            data-testid="medication-log-day"
          >
            {loaded ? (
              dayOpts.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))
            ) : (
              <option value="">Loading the days&hellip;</option>
            )}
          </select>
        </div>
        {view.shownDay !== '' && (
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">
            Shown day {view.shownDay} &mdash; {view.shownTaken} taken &middot; {view.shownSkipped} skipped. The grid counts the shown day only.
          </p>
        )}
        {medicines.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No medicines yet &mdash; add one below or load the sample log.</p>
        ) : (
          <div className="mt-3 space-y-2" data-testid="medication-log-grid-rows">
            {medicines.map((m, i) => {
              const medName = m.name.trim() !== '' ? m.name.trim() : `medicine ${i + 1}`
              const slots = labeledSlots(m)
              const t = view.tallyByMed[m.id] ?? { taken: 0, skipped: 0 }
              const doseWritten = m.dose.trim() !== '' && !doseParses(m.dose)
              return (
                <div key={m.id} className="rounded-lg border bg-background p-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="min-w-0 text-xs font-semibold">
                      <span className="mr-1.5 inline-block size-2 shrink-0 rounded-full align-middle" style={{ background: colorFor(i) }} aria-hidden="true" />
                      <span className="align-middle">{m.name.trim() !== '' ? m.name.trim() : <span className="font-normal text-muted-foreground">unnamed</span>}</span>
                      {m.dose.trim() !== '' && (
                        <span className="ml-1.5 align-middle font-normal text-muted-foreground">
                          &mdash; {m.dose.trim()}
                          {doseWritten && <span className="text-amber-600"> (as written)</span>}
                        </span>
                      )}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {slots.length === 0 ? 'no fixed times \u2014 nothing to tap' : `${t.taken} taken \u00B7 ${t.skipped} skipped`}
                    </p>
                  </div>
                  {slots.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                      {slots.map((s) => {
                        const state = marks[`${day}:${m.id}:${s.id}`]
                        return (
                          <div key={s.id} className="flex w-12 min-w-0 flex-col items-center gap-1">
                            <span className="max-w-full truncate text-center text-[10px] leading-tight text-muted-foreground" title={s.label.trim()}>
                              {s.label.trim()}
                            </span>
                            {/* size-11: the 44px tap-target floor. */}
                            <button
                              type="button"
                              onClick={() => cycleMark(m.id, s.id)}
                              aria-label={`${s.label.trim()} \u2014 ${medName}: ${state === 'taken' ? 'taken' : state === 'skipped' ? 'skipped' : 'not marked'} on ${day}`}
                              className="flex size-11 items-center justify-center rounded-md border border-transparent transition-colors hover:border-input"
                            >
                              {state === 'taken' ? (
                                <span className="block size-3.5 rounded-full" style={{ background: colorFor(i) }} aria-hidden="true" />
                              ) : state === 'skipped' ? (
                                <span className="text-sm font-bold leading-none text-muted-foreground">x</span>
                              ) : null}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      As needed &mdash; no fixed times written, so there is nothing to tap and the refill line prints a dash.
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Tap a cell to cycle it: blank &rarr; taken &rarr; skipped &rarr; blank. A dot is a slot taken, an x is a slot skipped, nothing left is a slot not
          marked. The previous seven days keep their marks &mdash; pick a day above to review or correct one.
        </p>
        <p className="mt-1.5 text-xs italic leading-relaxed text-muted-foreground">
          {HONESTY_LINE} {SKIP_LINE}
        </p>
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="medication-log-header">
            <p className="text-xs font-medium text-muted-foreground">The header</p>
            <div className="mt-3 space-y-3">
              <TextField
                id="ml-f-title"
                label="Title (free text)"
                hint="No date picker on purpose &mdash; the day lives with the taken grid, not here."
                value={title}
                onChange={setTitle}
                placeholder="the medicines this household keeps"
                max={120}
              />
              <TextField
                id="ml-f-footer"
                label="Footer contact (optional)"
                hint="Carried onto the export&rsquo;s footer."
                value={footer}
                onChange={setFooter}
                placeholder="Refill day is Friday &mdash; questions for the pharmacist: sam@example.com"
                max={160}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="medication-log-meds">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The medicines</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {medicines.length} of {MAX_MEDS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              The name, the dose, the times and the instructions are free text and print as typed &mdash; a dose that does not read as a number is flagged
              &ldquo;as written&rdquo; in amber, never invented. Supply is a plain number of doses left; the refill line is supply divided by the time slots
              that carry text, floored &mdash; a dash means no supply or no time slots, nothing invented. Two medicines may share a name &mdash; flagged
              amber, counted, never blocked.
            </p>
            {dupCount > 0 && (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {dupCount} {dupCount === 1 ? 'medicine' : 'medicines'} share a name &mdash; counted, never blocked.
              </p>
            )}
            {medicines.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No medicines yet &mdash; add one, or load the sample log.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {medicines.map((m, i) => {
                  const medMarks = marksPerMed.get(m.id) ?? 0
                  const medName = m.name.trim() !== '' ? m.name.trim() : `medicine ${i + 1}`
                  const isDup = m.name.trim() !== '' && view.dupNames.some((d) => d.name === m.name.trim().toLowerCase())
                  const doseWritten = m.dose.trim() !== '' && !doseParses(m.dose)
                  const supplyWritten = m.supply.trim() !== '' && parsePlainNumber(m.supply) === null
                  const refill = supplyLine(m)
                  const slotsLeft = MAX_SLOTS - m.slots.length
                  return (
                    <div key={m.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: colorFor(i) }} aria-hidden="true" />
                        <Input
                          value={m.name}
                          onChange={(e) => patchMed(m.id, { name: e.target.value.slice(0, 60) })}
                          placeholder={`Medicine ${i + 1} \u2014 e.g. \u201CAmoxicillin\u201D`}
                          maxLength={60}
                          aria-label={`Name for medicine ${i + 1}`}
                          className="min-w-[9rem] flex-1 text-xs"
                        />
                        {medMarks > 0 ? (
                          <TwoStepClear
                            question={`Erase ${medName} \u2014 ${medMarks} marked ${medMarks === 1 ? 'day goes' : 'days go'} with it?`}
                            confirmLabel="Erase"
                            keepLabel="Keep"
                            onErase={() => removeMed(m.id)}
                            testId={`medication-log-erase-${m.id}`}
                            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase</>}
                          />
                        ) : (
                          <IconAction
                            label={`Delete medicine ${i + 1}${m.name.trim() !== '' ? ` \u2014 ${m.name.trim()}` : ''} (no marks to lose)`}
                            onClick={() => removeMed(m.id)}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </IconAction>
                        )}
                      </div>
                      {isDup && (
                        <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{m.name.trim()}&rdquo; is also another medicine&rsquo;s name here &mdash; counted, never blocked.
                        </p>
                      )}
                      <div className="mt-2 grid grid-cols-1 gap-1.5 min-[560px]:grid-cols-2">
                        <div className="min-w-0">
                          <Input
                            value={m.dose}
                            onChange={(e) => patchMed(m.id, { dose: e.target.value.slice(0, 40) })}
                            placeholder="Dose \u2014 \u201C500 mg\u201D, \u201C2 puffs\u201D"
                            maxLength={40}
                            aria-label={`Dose for medicine ${i + 1}`}
                            className={cn('min-w-0 text-xs', doseWritten && 'border-amber-500/60')}
                          />
                          {doseWritten && (
                            <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                              &ldquo;{m.dose.trim()}&rdquo; does not read as a dose &mdash; kept as written, never invented
                            </p>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Input
                            value={m.supply}
                            onChange={(e) => patchMed(m.id, { supply: e.target.value.slice(0, 12) })}
                            placeholder="Supply \u2014 e.g. 30"
                            maxLength={12}
                            inputMode="numeric"
                            aria-label={`Supply count for medicine ${i + 1}`}
                            className={cn('min-w-0 font-mono text-xs tabular-nums', supplyWritten && 'border-amber-500/60')}
                          />
                          <p className="mt-1 text-xs">
                            <span className="text-muted-foreground">Supply &amp; refill: </span>
                            {refill === '\u2014' ? <span className="text-muted-foreground">&mdash;</span> : refill}
                          </p>
                          {supplyWritten && (
                            <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                              &ldquo;{m.supply.trim()}&rdquo; is kept as written &mdash; it does not enter the refill math
                            </p>
                          )}
                        </div>
                      </div>
                      <Input
                        value={m.instructions}
                        onChange={(e) => patchMed(m.id, { instructions: e.target.value.slice(0, 120) })}
                        placeholder="Instructions \u2014 \u201Cwith food\u201D, \u201Cavoid grapefruit\u201D"
                        maxLength={120}
                        aria-label={`Instructions for medicine ${i + 1}`}
                        className="mt-1.5 min-w-0 text-xs"
                      />
                      <div className="mt-2">
                        <p className="text-xs font-medium text-muted-foreground">
                          Time slots ({m.slots.length} of {MAX_SLOTS}) &mdash; free text, no time picker
                        </p>
                        {m.slots.length > 0 && (
                          <div className="mt-1.5 space-y-1.5">
                            {m.slots.map((s, j) => (
                              <div key={s.id} className="flex items-center gap-1.5">
                                <Input
                                  value={s.label}
                                  onChange={(e) => patchSlot(m.id, s.id, e.target.value.slice(0, 40))}
                                  placeholder={SLOT_PLACEHOLDERS[j % SLOT_PLACEHOLDERS.length]}
                                  maxLength={40}
                                  aria-label={`Time slot ${j + 1} for medicine ${i + 1}`}
                                  className="min-w-0 flex-1 text-xs"
                                />
                                <IconAction label={`Delete time slot ${j + 1} of ${medName}`} onClick={() => removeSlot(m.id, s.id)}>
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </IconAction>
                              </div>
                            ))}
                          </div>
                        )}
                        {slotsLeft > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-1.5 h-11 gap-1.5 px-2.5 text-xs sm:h-8"
                            onClick={() => addSlot(m.id)}
                            aria-label={`Add a time slot to medicine ${i + 1}`}
                          >
                            <Plus className="size-4" aria-hidden="true" /> Add a time slot
                          </Button>
                        )}
                      </div>
                      {labeledSlots(m).length === 0 && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          No time slots with text yet &mdash; nothing to tap in the taken grid, and the refill line prints a dash.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 gap-1.5 px-3 text-xs sm:h-9"
                onClick={addMed}
                aria-label="Add a medicine"
              >
                <Plus className="size-4" aria-hidden="true" /> Add a medicine
              </Button>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The sheet preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="medication-log-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Pill className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No medicines yet. Add one on the left, or load the sample log.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; the header, the medicines table with the refill math, and the eight-day mark
              window.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="medication-log-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent} className="h-11 sm:h-9">
                <Download className="size-4" aria-hidden="true" /> Download the sheet
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML" className="h-11 sm:h-9">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the medicines table with the refill math, the eight-day mark window, and a footer that
              says the file carries no script &mdash; the same sheet the page renders, every string escaped, working opened straight from disk.
            </p>
            <div className="mt-4 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">The whole log as JSON</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-9" onClick={downloadJson} disabled={!hasContent}>
                  <FileJson className="size-4" aria-hidden="true" /> Download the JSON
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-9" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="size-4" aria-hidden="true" /> Import a JSON
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  aria-label="Import a medication log JSON file"
                  onChange={(e) => void onImportFile(e)}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                The JSON carries the whole store &mdash; title, footer, medicines, slots and every marked day. Import validates the whole shape first &mdash; a
                defect refuses the file by name (&ldquo;import refused: medicine 2 has no name&rdquo;) and nothing is applied half-way.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="medication-log-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent} className="h-11 sm:h-9">
                <Printer className="size-4" aria-hidden="true" /> Print the log
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The header, the medicines table and the mark window on A4 portrait &mdash; the browser&rsquo;s own dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Habit Tracker marks habits without doses or times; Baby Log holds a baby&rsquo;s day; Subscription Tracker watches money renewals;
        Timer Studio counts pomodoros &mdash; nothing tended a household&rsquo;s medicines, so this does. The tallies and the refill lines are arithmetic over
        what you typed and tapped, never medical advice: what counts as taken is your call, a skipped slot is a deliberate skip, not a failure, and doses,
        times and supplies print exactly as written. Nothing here touches the network: the log is built, counted, exported and printed locally, and persists
        under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything stays in this browser: the medicines, the time slots and every mark are built, counted, exported and printed locally, and the only thing stored is the log itself under one localStorage key here." />

      {/* Print-only: the cover, the medicines table and the mark window,
          laid out from the same renderer output as the preview and the export
          — A4 portrait, because eight day columns fit the page's width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
