'use client'

// Attendance Register — who showed up, marked in the grid, in this tab: a
// header for what the register is ("Tuesday pottery class", "the March night
// shift"), an optional footer contact line, up to forty people (free-text
// names, each hashed to a stable warm dot — same name, same dot) and up to
// thirty-one date columns as free text ("Mar 3", "03-14", "week 2 — Thursday"
// — no date picker on purpose), kept in row order and movable left and right.
// The grid is people × dates; each cell cycles on tap: blank -> present ->
// absent -> late -> excused -> blank. The percentages follow ONE stated rule,
// printed above the tallies in the panel and again in the export: present and
// late count as attended; excused and absent do not; a day not yet taken sits
// out of both sides — a blank is not a miss. Percentage = attended ÷ taken ×
// 100, rounded to whole, and days-taken is per person — their own blank days
// sit out. Arithmetic with one printed rule — never a judgment on anyone.
// Duplicate names flag amber and count, never blocked; deleting a person or
// a date column takes its marks along, and the toast says how many. One
// renderer draws the register and feeds every consumer — the live preview,
// the standalone HTML export (zero JavaScript, and a footer that says so)
// and the print pages on A4 landscape all drink from the same well, so the
// register you look at is the register you get. Storage is this browser
// only, under one localStorage key (kontivo-attendance-v1); nothing uploads,
// and the full shape moves as JSON — a file that does not validate is
// refused whole, by name, never half-applied. The neighbors are named:
// Roster Builder assigns shifts before they happen, Time Card Calculator
// counts hours after they are worked, Appointment Scheduler books one
// person's clients — nothing marked who showed up, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Copy, Download, Plus, Printer, Trash2, Upload, UserCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface AttMeta {
  /** Free text on purpose: "Tuesday pottery class", "the March night shift". */
  title: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

interface DateCol {
  id: string
  /** Free text, kept raw: "Mar 3", "03-14", "week 2 — Thursday". */
  label: string
}

interface Person {
  id: string
  /** Free text. Blank renders as "Unnamed"; same name, same dot. */
  name: string
}

/** The four marks, and only these four. Blank (not taken yet) is the
 *  absence of a key, never a stored value. */
type Mark = 'P' | 'A' | 'L' | 'E'

/** The full persisted shape — exactly what localStorage holds and what the
 *  JSON export writes and the JSON import demands, whole. */
interface RegisterState {
  title: string
  footer: string
  dates: DateCol[]
  people: Person[]
  marks: Record<string, Mark>
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-attendance-v1'
const MAX_PEOPLE = 40
const MAX_DATES = 31

// The tap cycle: blank (not taken yet) -> present -> absent -> late ->
// excused -> blank. One order, everywhere.
const CYCLE: ReadonlyArray<Mark | ''> = ['', 'P', 'A', 'L', 'E']

const MARK_META: Record<Mark, { name: string; color: string }> = {
  P: { name: 'present', color: '#33604a' },
  A: { name: 'absent', color: '#a14536' },
  L: { name: 'late', color: '#b45309' },
  E: { name: 'excused', color: '#57534e' },
}

// THE rule, verbatim, printed above the tallies in the panel and in the
// export. There is no second rule to consult.
const RULE_TEXT = 'present and late count as attended; excused and absent do not; a day not yet taken sits out of both sides — a blank is not a miss.'
const RULE_FORMULA = 'percentage = attended ÷ taken × 100, rounded to whole — and days-taken is per person: their own blank days sit out.'

// The person palette: the dot color is hashed from the name, so the same
// name paints the same dot in the panel, the grid, the tallies and the file
// (the roster / family-tree convention). Fixed warm tones only.
const PERSON_DOTS: ReadonlyArray<string> = ['#a14536', '#33604a', '#8b5e2a', '#b45309', '#7c2d12', '#57534e', '#8a6d3b', '#604a35']

// The register's fixed look: the house paper ground, ink text, the register's
// green — not a theme panel on purpose; the brief is who showed up, not skins.
const ATT_BG = '#fbf7ee'
const ATT_TEXT = '#241c11'
const ATT_MUTED = '#6f6455'
const ATT_ACCENT = '#33604a'
const ATT_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'attendance-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'attendance-print-root'
const TALLY_ROOT = 'attendance-tallies-root'
const TALLY_SEL = `#${TALLY_ROOT}`

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isMark(v: unknown): v is Mark {
  return v === 'P' || v === 'A' || v === 'L' || v === 'E'
}

function normName(name: string): string {
  return name.trim().toLowerCase()
}

/** A stable dot color for a free-text name: hashed, not random. */
function personDot(name: string): string {
  const r = normName(name) || 'unnamed'
  let h = 0
  for (let i = 0; i < r.length; i++) h = (h * 31 + r.charCodeAt(i)) >>> 0
  return PERSON_DOTS[h % PERSON_DOTS.length]
}

function personLabel(name: string): string {
  return name.trim() || 'Unnamed'
}

function dateLabel(d: DateCol): string {
  return d.label.trim() || '(untitled)'
}

function markKey(dateId: string, personId: string): string {
  return `${dateId}:${personId}`
}

function nextMark(cur: Mark | ''): Mark | '' {
  return CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length]
}

/** Attended ÷ taken × 100, rounded to whole. No taken days — no percentage;
 *  the caller prints a dash rather than inventing a zero. */
function pct(attended: number, taken: number): number | null {
  return taken > 0 ? Math.round((attended / taken) * 100) : null
}

interface PersonTally {
  person: Person
  present: number
  late: number
  excused: number
  absent: number
  taken: number
  attended: number
  percent: number | null
}

/** One person's counts, under the one stated rule. Days-taken is per person:
 *  only the cells actually marked count toward their taken. */
function tallyFor(person: Person, dates: DateCol[], marks: Record<string, Mark>): PersonTally {
  const t: PersonTally = { person, present: 0, late: 0, excused: 0, absent: 0, taken: 0, attended: 0, percent: null }
  for (const d of dates) {
    const m = marks[markKey(d.id, person.id)]
    if (!m) continue
    t.taken += 1
    t[m === 'P' ? 'present' : m === 'L' ? 'late' : m === 'E' ? 'excused' : 'absent'] += 1
    if (m === 'P' || m === 'L') t.attended += 1
  }
  t.percent = pct(t.attended, t.taken)
  return t
}

interface Totals {
  cells: number
  taken: number
  attended: number
  present: number
  late: number
  excused: number
  absent: number
  percent: number | null
}

/** The "all people" row: the same arithmetic summed over every tally — one
 *  source for the counts, never a second implementation of the rule. */
function totalsFrom(tallies: PersonTally[], cells: number): Totals {
  const t: Totals = { cells, taken: 0, attended: 0, present: 0, late: 0, excused: 0, absent: 0, percent: null }
  for (const x of tallies) {
    t.present += x.present
    t.late += x.late
    t.excused += x.excused
    t.absent += x.absent
    t.taken += x.taken
    t.attended += x.attended
  }
  t.percent = pct(t.attended, t.taken)
  return t
}

/** Names on more than one row, normalized — the amber flag set. Counted,
 *  never blocked: two rows named the same are still two rows of marks. */
function duplicateNameSet(people: Person[]): Set<string> {
  const counts = new Map<string, number>()
  for (const p of people) {
    const k = normName(p.name)
    if (!k) continue
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return new Set([...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k))
}

/** Is this person's name on more than one row? Empty names never flag. */
function dupHas(doc: Doc, p: Person): boolean {
  return doc.dup.has(normName(p.name))
}

/** Marks minus the keys a delete takes with it (a person's suffix or a date
 *  column's prefix) — the pure half of the named delete toasts. */
function marksWithout(marks: Record<string, Mark>, pred: (k: string) => boolean): Record<string, Mark> {
  return Object.fromEntries(Object.entries(marks).filter(([k]) => !pred(k)))
}

interface Doc {
  meta: AttMeta
  dates: DateCol[]
  people: Person[]
  marks: Record<string, Mark>
  tallies: PersonTally[]
  totals: Totals
  dup: Set<string>
}

function buildDoc(meta: AttMeta, dates: DateCol[], people: Person[], marks: Record<string, Mark>): Doc {
  const tallies = people.map((p) => tallyFor(p, dates, marks))
  return { meta, dates, people, marks, tallies, totals: totalsFrom(tallies, people.length * dates.length), dup: duplicateNameSet(people) }
}

// ---------- the renderer: one renderer, every consumer ----------
// attCss(), headerMarkup(), ruleMarkup(), gridMarkup(), tallyMarkup(),
// attPageList() and buildAttendanceDocument() are the single source for what
// this register is. The live preview, the exported document and the print
// pages all render their output, so nothing about a mark is ever implemented
// twice and the file cannot drift from the panel.

function attCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${ATT_BG};color:${ATT_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.at-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${ATT_BG}}`,
    `${prefix}.at-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${ATT_ACCENT}}${prefix}.at-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.at-bar{width:4rem;height:3px;border-radius:999px;background:${ATT_ACCENT};margin:.9rem 0 1rem}${prefix}.at-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${ATT_EDGE}}`,
    `${prefix}.at-law{margin:0 0 1.1rem;padding:.7rem .9rem;border-left:3px solid ${ATT_ACCENT};border-radius:.4rem;background:rgba(51,96,74,.07);font-size:.92rem}${prefix}.at-law strong{font-weight:700}${prefix}.at-law-formula{display:block;margin-top:.3rem;color:${ATT_MUTED};font-size:.85rem}`,
    `${prefix}.at-gridwrap{overflow-x:auto}${prefix}.at-grid{width:100%;border-collapse:collapse;font-size:.88rem}`,
    `${prefix}.at-grid th,${prefix}.at-grid td{border:1px solid ${ATT_EDGE};padding:.3rem .4rem;vertical-align:top}${prefix}.at-grid thead th{font-size:.68rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${ATT_MUTED};background:rgba(36,28,17,.03)}`,
    `${prefix}.at-grid .at-name{text-align:left;font-weight:600;white-space:nowrap;min-width:8rem}${prefix}.at-grid td{text-align:center;font-variant-numeric:tabular-nums}`,
    `${prefix}.at-dot{display:inline-block;width:.55rem;height:.55rem;border-radius:999px;margin-right:.45rem;vertical-align:baseline}${prefix}.at-dup{margin-left:.4rem;font-size:.62rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#b45309;white-space:nowrap}`,
    `${prefix}.at-dupnote{margin:.4rem 0 0;font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}${prefix}.at-cellmark{font-weight:700}`,
    `${prefix}.at-m-p{color:#33604a}${prefix}.at-m-a{color:#a14536}${prefix}.at-m-l{color:#b45309}${prefix}.at-m-e{color:#57534e}`,
    `${prefix}.at-table{width:100%;border-collapse:collapse;font-size:.92rem;margin:0 0 1.1rem}${prefix}.at-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${ATT_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.at-table td{padding:.38rem .55rem;border-bottom:1px solid ${ATT_EDGE};overflow-wrap:anywhere;vertical-align:top}${prefix}.at-table th.num,${prefix}.at-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}${prefix}.at-table tfoot td{border-top:2px solid rgba(36,28,17,.25);border-bottom:none;font-weight:600}`,
    `${prefix}.at-contact{margin:0 0 1rem;font-size:.9rem;color:${ATT_MUTED};overflow-wrap:anywhere}${prefix}.at-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${ATT_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${ATT_MUTED};flex-wrap:wrap}${prefix}.at-empty{margin:0;color:${ATT_MUTED};font-style:italic}`,
  ].join('\n')
}

function headerMarkup(doc: Doc): string {
  const title = doc.meta.title.trim() || 'Untitled register'
  const k = doc.totals
  const n = doc.people.length
  return [
    '<header class="at-cover">',
    `<p class="at-kicker">Attendance register \u00B7 ${n} ${n === 1 ? 'person' : 'people'} \u00B7 ${doc.dates.length} ${doc.dates.length === 1 ? 'date column' : 'date columns'} \u00B7 ${k.taken} of ${k.cells} marks taken${k.percent !== null ? ` \u00B7 ${k.percent}% attended` : ''}</p>`,
    `<h1 class="at-cover-title">${escapeHtml(title)}</h1>`,
    '<div class="at-bar" aria-hidden="true"></div>',
    '</header>',
  ].join('\n')
}

function ruleMarkup(): string {
  return `<div class="at-law"><strong>The one rule:</strong> ${escapeHtml(RULE_TEXT)}<span class="at-law-formula">${escapeHtml(RULE_FORMULA)}</span></div>`
}

function dupFlag(): string {
  return '<span class="at-dup" title="this name is on more than one row">dup</span>'
}

function dupNoteMarkup(doc: Doc): string {
  if (doc.dup.size === 0) return ''
  return '<p class="at-dupnote">The amber dup flag marks a name on more than one row \u2014 both rows count, nothing blocked.</p>'
}

/** The grid, as a paper table: person rows × date columns, the mark letters
 *  in their colors, blank cells empty — a blank is not a miss, and it does
 *  not pretend to be a mark. */
function gridMarkup(doc: Doc): string {
  if (doc.people.length === 0 || doc.dates.length === 0) {
    return '<p class="at-empty">The grid is empty — no people or no date columns yet.</p>'
  }
  const head = doc.dates.map((d) => `<th scope="col">${escapeHtml(dateLabel(d))}</th>`).join('')
  const rows = doc.people
    .map((p) => {
      const dup = doc.dup.has(normName(p.name)) ? dupFlag() : ''
      const cells = doc.dates
        .map((d) => {
          const m = doc.marks[markKey(d.id, p.id)]
          return m ? `<td><span class="at-cellmark at-m-${m.toLowerCase()}">${m}</span></td>` : '<td></td>'
        })
        .join('')
      return `<tr><th scope="row" class="at-name"><span class="at-dot" style="background:${personDot(p.name)}" aria-hidden="true"></span>${escapeHtml(personLabel(p.name))}${dup}</th>${cells}</tr>`
    })
    .join('\n')
  return [
    '<div class="at-gridwrap">',
    '<table class="at-grid">',
    `<thead><tr><th scope="col" class="at-name">Person</th>${head}</tr></thead>`,
    `<tbody>${rows}</tbody>`,
    '</table>',
    '</div>',
    dupNoteMarkup(doc),
  ].filter((l) => l !== '').join('\n')
}

/** The tallies: the stated rule printed first, then one row per person —
 *  present, late, excused, absent, taken, attended, percent — and an "all
 *  people" row of the same arithmetic over every mark in the book. */
function tallyMarkup(doc: Doc): string {
  if (doc.people.length === 0) {
    return '<p class="at-empty">No people yet — the tallies appear as the rows fill.</p>'
  }
  const head = ['Person', 'Present', 'Late', 'Excused', 'Absent', 'Taken', 'Attended', '%']
    .map((h, i) => `<th scope="col"${i > 0 ? ' class="num"' : ''}>${h}</th>`)
    .join('')
  const rows = doc.tallies
    .map((t) => {
      const dup = doc.dup.has(normName(t.person.name)) ? dupFlag() : ''
      const nums = [t.present, t.late, t.excused, t.absent, t.taken, t.attended].map((v) => `<td class="num">${v}</td>`).join('')
      const percent = t.percent === null ? '\u2014' : `${t.percent}%`
      return `<tr><td><span class="at-dot" style="background:${personDot(t.person.name)}" aria-hidden="true"></span>${escapeHtml(personLabel(t.person.name))}${dup}</td>${nums}<td class="num">${percent}</td></tr>`
    })
    .join('\n')
  const k = doc.totals
  const foot = [k.present, k.late, k.excused, k.absent, k.taken, k.attended].map((v) => `<td class="num">${v}</td>`).join('')
  return [
    '<table class="at-table">',
    `<thead><tr>${head}</tr></thead>`,
    `<tbody>${rows}</tbody>`,
    `<tfoot><tr><td>All people</td>${foot}<td class="num">${k.percent === null ? '\u2014' : `${k.percent}%`}</td></tr></tfoot>`,
    '</table>',
  ].join('\n')
}

function attPageList(doc: Doc): string[] {
  const pages: string[] = []
  pages.push(`<div class="at-page">${headerMarkup(doc)}</div>`)
  if (doc.people.length > 0 && doc.dates.length > 0) {
    pages.push(`<div class="at-page"><h2 class="at-section-title">The grid</h2>${gridMarkup(doc)}</div>`)
  }
  if (doc.people.length > 0) {
    pages.push(`<div class="at-page"><h2 class="at-section-title">The tallies</h2>${ruleMarkup()}${tallyMarkup(doc)}</div>`)
  }
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the grid,
// the stated rule above the tallies — and zero JavaScript, because a
// register's navigation is scrolling, which is what pages do without script.
// The footer says so, plainly.
function buildAttendanceDocument(doc: Doc): string {
  const title = escapeHtml(doc.meta.title.trim() || 'Attendance register')
  const contact = doc.meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.at-root{max-width:52rem;width:100%}',
    attCss('.at-root', '.at-root '),
    '</style></head><body><main class="at-root">',
    attPageList(doc).join('\n'),
    contact ? `<p class="at-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="at-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Attendance Register</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the lists to their caps, and keep only marks whose key
 *  parses, references people and dates that exist, and holds a real mark.
 *  A stored register is never less than whole. */
function loadStored(): RegisterState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const list = (v: unknown, cap: number): Record<string, unknown>[] => (Array.isArray(v) ? (v as unknown[]).filter(isObj).slice(0, cap) : [])
    const dates: DateCol[] = list(e.dates, MAX_DATES).map((r, i) => ({ id: str(r.id) || `d${i}-${mkId()}`, label: str(r.label).slice(0, 60) }))
    const people: Person[] = list(e.people, MAX_PEOPLE).map((r) => ({ id: str(r.id) || mkId(), name: str(r.name).slice(0, 80) }))
    const dateIds = new Set(dates.map((d) => d.id))
    const personIds = new Set(people.map((p) => p.id))
    const marks: Record<string, Mark> = {}
    if (isObj(e.marks)) {
      for (const [k, v] of Object.entries(e.marks)) {
        const i = k.indexOf(':')
        if (i <= 0 || k.indexOf(':', i + 1) !== -1) continue
        if (!dateIds.has(k.slice(0, i)) || !personIds.has(k.slice(i + 1))) continue
        if (isMark(v)) marks[k] = v
      }
    }
    return { title: str(e.title).slice(0, 160), footer: str(e.footer).slice(0, 160), dates, people, marks }
  } catch {
    return null
  }
}

// ---------- import validation: the whole file or nothing ----------

/** Validate a picked register file. Every problem refuses BY NAME and
 *  nothing is applied until the whole file has passed — a half-applied
 *  register is worse than a refused one. */
function validateRegister(text: string): { ok: true; state: RegisterState } | { ok: false; reason: string } {
  const refuse = (why: string): { ok: false; reason: string } => ({ ok: false, reason: `import refused: ${why}` })
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return refuse('the file is not JSON')
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return refuse('the file is not a saved register')
  }
  const e = parsed as Record<string, unknown>

  if ('title' in e && typeof e.title !== 'string') return refuse('"title" is not text')
  if ('footer' in e && typeof e.footer !== 'string') return refuse('"footer" is not text')
  const title = typeof e.title === 'string' ? e.title.slice(0, 160) : ''
  const footer = typeof e.footer === 'string' ? e.footer.slice(0, 160) : ''

  if (!Array.isArray(e.dates)) return refuse('"dates" is not a list')
  if (e.dates.length > MAX_DATES) return refuse(`${e.dates.length} date columns — the register holds at most ${MAX_DATES}`)
  const dates: DateCol[] = []
  const dateIds = new Set<string>()
  for (let i = 0; i < e.dates.length; i++) {
    const r: unknown = e.dates[i]
    if (typeof r !== 'object' || r === null || Array.isArray(r)) return refuse(`date column ${i + 1} is not a record`)
    const c = r as Record<string, unknown>
    if (typeof c.id !== 'string' || c.id === '') return refuse(`date column ${i + 1} has no id`)
    if (c.id.includes(':')) return refuse(`date id "${c.id}" contains ":" — ids must not, marks are keyed dateId:personId`)
    if (dateIds.has(c.id)) return refuse(`date id "${c.id}" appears twice`)
    if ('label' in c && typeof c.label !== 'string') return refuse(`date column ${i + 1} ("${c.id}") has a label that is not text`)
    dateIds.add(c.id)
    dates.push({ id: c.id, label: typeof c.label === 'string' ? c.label.slice(0, 60) : '' })
  }

  if (!Array.isArray(e.people)) return refuse('"people" is not a list')
  if (e.people.length > MAX_PEOPLE) return refuse(`${e.people.length} people — the register holds at most ${MAX_PEOPLE}`)
  const people: Person[] = []
  const personIds = new Set<string>()
  for (let i = 0; i < e.people.length; i++) {
    const r: unknown = e.people[i]
    if (typeof r !== 'object' || r === null || Array.isArray(r)) return refuse(`person row ${i + 1} is not a record`)
    const c = r as Record<string, unknown>
    if (typeof c.id !== 'string' || c.id === '') return refuse(`person row ${i + 1} has no id`)
    if (c.id.includes(':')) return refuse(`person id "${c.id}" contains ":" — ids must not, marks are keyed dateId:personId`)
    if (personIds.has(c.id)) return refuse(`person id "${c.id}" appears twice`)
    if ('name' in c && typeof c.name !== 'string') return refuse(`person row ${i + 1} ("${c.id}") has a name that is not text`)
    personIds.add(c.id)
    people.push({ id: c.id, name: typeof c.name === 'string' ? c.name.slice(0, 80) : '' })
  }

  if (typeof e.marks !== 'object' || e.marks === null || Array.isArray(e.marks)) return refuse('"marks" is not a table')
  const marks: Record<string, Mark> = {}
  for (const [k, v] of Object.entries(e.marks as Record<string, unknown>)) {
    const i = k.indexOf(':')
    if (i <= 0 || k.indexOf(':', i + 1) !== -1) return refuse(`mark key "${k}" does not name a date and a person as dateId:personId`)
    const dId = k.slice(0, i)
    const pId = k.slice(i + 1)
    if (!dateIds.has(dId)) return refuse(`marks reference date "${dId}" which the file does not contain`)
    if (!personIds.has(pId)) return refuse(`marks reference person ${pId} which the file does not contain`)
    if (!isMark(v)) return refuse(`the mark at "${k}" is not P, A, L or E`)
    marks[k] = v
  }

  return { ok: true, state: { title, footer, dates, people, marks } }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  attCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the grid
// and the tallies — the browser's own dialog turns that into the PDF. A4
// LANDSCAPE on purpose: the grid needs the width, and the print grid drops
// its padding a notch so thirty-one columns fit the page.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.at-print-page{page-break-after:always}',
  '.at-print-page:last-child{page-break-after:auto}',
  `#${PRINT_ROOT} .at-grid{font-size:.72rem}`,
  `#${PRINT_ROOT} .at-grid th,#${PRINT_ROOT} .at-grid td{padding:.16rem .22rem}`,
  `#${PRINT_ROOT} .at-gridwrap{overflow:visible}`,
  '}',
  '@page{size:A4 landscape;margin:12mm 14mm}',
  attCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// The tallies panel drinks from the same well: the rule box and the tally
// table are the renderer's own output, injected under a scoped paper root —
// what the panel shows is byte-for-byte what sits above the tallies in the
// export and the printout.
const TALLY_CSS = [attCss(TALLY_SEL, `${TALLY_SEL} `), `${TALLY_SEL}{padding:1rem 1.1rem;border-radius:1rem}`].join('\n')

// The editing grid's own wrapper: thin scrollbars in both directions, so a
// forty-person, thirty-one-column book is still navigable on a phone.
const LIVE_CSS = '.at-live-scroll{scrollbar-width:thin}.at-live-scroll::-webkit-scrollbar{width:8px;height:8px}.at-live-scroll::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}'

// ---------- the sample ----------

// One month of a twelve-person evening pottery class whose content doubles
// as the tool's own documentation: mixed marks with a late, an excused and
// an absence; blanks mid-month where a person joined late and the roll has
// not run yet; a last column only partly marked; and one name deliberately
// on two rows so the amber dup flag shows itself. The tallies come out with
// different "taken" per person — June joins on Mar 10 and her blanks sit
// out, while the absences and the excused genuinely count against — so the
// stated rule demonstrates itself before a word is typed.
const SAMPLE_TITLE = 'Tuesday pottery class — evening wheel, March'
const SAMPLE_FOOTER = 'Missed a week? Makeup sessions run the last Thursday — email the studio.'

const DATE_SEEDS: ReadonlyArray<string> = ['Tue Mar 3', 'Thu Mar 5', 'Tue Mar 10', 'Thu Mar 12', 'Tue Mar 17', 'Thu Mar 19']

const PEOPLE_SEEDS: ReadonlyArray<string> = [
  'Maren Voss', 'Desh Iyer', 'June Okafor', 'Petra Lindt', 'Sam Alvarez', 'Dana Kim',
  'Iris Ferro', 'Tom Barra', 'Lena Ash', 'Sam Alvarez', 'Noor Haddad', 'Elio Marsh',
]

type MarkSeed = Mark | ''

const MARK_SEEDS: ReadonlyArray<ReadonlyArray<MarkSeed>> = [
  ['P', 'P', 'P', 'P', 'P', 'P'], // Maren Voss — never missed: 100% of 6
  ['P', 'L', 'A', 'P', 'P', 'P'], // Desh Iyer — one late, one absence: 83%
  ['', '', 'P', 'P', 'P', 'P'], // June Okafor — joined Mar 10; blanks sit out: 100% of 4
  ['P', 'P', 'A', 'P', 'P', ''], // Petra Lindt — roll not run on the 19th: 80% of 5
  ['P', 'P', 'P', 'P', 'P', 'P'], // Sam Alvarez (first row): 100%
  ['P', 'P', 'L', 'P', 'P', 'P'], // Dana Kim — a late still attended: 100%
  ['A', 'P', 'P', 'P', 'P', ''], // Iris Ferro — missed the first night: 80%
  ['P', 'P', 'P', 'P', 'L', ''], // Tom Barra — late on the 17th, still attended: 100%
  ['P', 'P', 'P', 'E', 'P', ''], // Lena Ash — one excused: 80%
  ['P', 'P', 'P', 'A', 'P', ''], // Sam Alvarez (the dup row): 80%
  ['P', 'P', 'P', 'P', 'P', 'P'], // Noor Haddad — 100%
  ['P', 'P', 'P', 'P', 'P', 'A'], // Elio Marsh — absent on the 19th: 83%
]

function sampleRegister(): RegisterState {
  const dates: DateCol[] = DATE_SEEDS.map((label) => ({ id: mkId(), label }))
  const people: Person[] = PEOPLE_SEEDS.map((name) => ({ id: mkId(), name }))
  const marks: Record<string, Mark> = {}
  people.forEach((p, pi) => {
    MARK_SEEDS[pi].forEach((m, di) => {
      if (m) marks[markKey(dates[di].id, p.id)] = m
    })
  })
  return { title: SAMPLE_TITLE, footer: SAMPLE_FOOTER, dates, people, marks }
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

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

// Shared tailwind classes for the editing grid's sticky headers.
const GRID_TH = 'sticky top-0 z-20 w-11 min-w-11 border-b bg-card px-1 py-2 text-[10px] font-semibold leading-tight text-muted-foreground'
const GRID_ROWHEAD = 'sticky left-0 z-10 border-b border-r bg-card px-3 py-1 text-left text-xs font-medium'

export function AttendanceTool() {
  // Empty register on both server and client for the first render; the stored
  // book arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here
  // — and the register is never less than whole.
  const [meta, setMeta] = useState<AttMeta>({ title: '', footer: '' })
  const [dates, setDates] = useState<DateCol[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [marks, setMarks] = useState<Record<string, Mark>>({})
  const [newDate, setNewDate] = useState('')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty book.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title: meta.title, footer: meta.footer, dates, people, marks }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, dates, people, marks, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a register is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const s = loadStored() ?? sampleRegister()
      setMeta({ title: s.title, footer: s.footer })
      setDates(s.dates)
      setPeople(s.people)
      setMarks(s.marks)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // One renderer, three consumers: the preview injects the same pages the
  // print path lays out and the export writes, so the register you look at
  // is the register you get.
  const doc = useMemo(() => buildDoc(meta, dates, people, marks), [meta, dates, people, marks])
  const pages = useMemo(() => attPageList(doc), [doc])
  const hasRegister = people.length > 0 || dates.length > 0 || Object.keys(marks).length > 0
  const exportHtml = useMemo(() => (hasRegister ? buildAttendanceDocument(doc) : ''), [doc, hasRegister])
  const totals = doc.totals

  const applyState = (s: RegisterState) => {
    setMeta({ title: s.title, footer: s.footer })
    setDates(s.dates)
    setPeople(s.people)
    setMarks(s.marks)
  }

  const updateMeta = (patch: Partial<AttMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const addPerson = () => {
    if (people.length >= MAX_PEOPLE) {
      toast.error(`${MAX_PEOPLE} people is the cap for one register — delete a row to make room`)
      return
    }
    setPeople((cur) => [...cur, { id: mkId(), name: '' }])
  }

  const updatePerson = (id: string, name: string) => setPeople((cur) => cur.map((p) => (p.id === id ? { ...p, name } : p)))

  const removePerson = (id: string) => {
    const person = people.find((p) => p.id === id)
    if (!person) return
    const suffix = `:${id}`
    const gone = Object.keys(marks).filter((k) => k.endsWith(suffix)).length
    setMarks((cur) => marksWithout(cur, (k) => k.endsWith(suffix)))
    setPeople((cur) => cur.filter((p) => p.id !== id))
    toast.success(`${personLabel(person.name)} removed — ${gone} ${gone === 1 ? 'mark' : 'marks'} went with the row`)
  }

  const addDate = () => {
    const label = newDate.trim().slice(0, 60)
    if (dates.length >= MAX_DATES) {
      toast.error(`${MAX_DATES} date columns is the cap — "${label || 'the new column'}" waits for a column to go first`)
      return
    }
    setDates((cur) => [...cur, { id: mkId(), label }])
    setNewDate('')
  }

  const updateDate = (id: string, label: string) => setDates((cur) => cur.map((d) => (d.id === id ? { ...d, label } : d)))

  const moveDate = (id: string, dir: -1 | 1) => {
    setDates((cur) => {
      const idx = cur.findIndex((d) => d.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const removeDate = (id: string) => {
    const col = dates.find((d) => d.id === id)
    if (!col) return
    const prefix = `${id}:`
    const gone = Object.keys(marks).filter((k) => k.startsWith(prefix)).length
    setMarks((cur) => marksWithout(cur, (k) => k.startsWith(prefix)))
    setDates((cur) => cur.filter((d) => d.id !== id))
    toast.success(`"${dateLabel(col)}" removed — ${gone} ${gone === 1 ? 'mark' : 'marks'} went with the column`)
  }

  const cycleMark = (dateId: string, personId: string) => {
    setMarks((cur) => {
      const k = markKey(dateId, personId)
      const next = nextMark(cur[k] ?? '')
      const out: Record<string, Mark> = { ...cur }
      if (next === '') delete out[k]
      else out[k] = next
      return out
    })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', footer: '' })
    setDates([])
    setPeople([])
    setMarks({})
  }

  const loadSample = () => applyState(sampleRegister())

  const downloadHtml = () => {
    if (!hasRegister) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'attendance.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasRegister) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const downloadJson = () => {
    if (!hasRegister) return
    try {
      const json = JSON.stringify({ title: meta.title, footer: meta.footer, dates, people, marks }, null, 2)
      downloadBlob(new Blob([json], { type: 'application/json;charset=utf-8' }), 'attendance.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const importJsonFile = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const res = validateRegister(typeof reader.result === 'string' ? reader.result : '')
      if (!res.ok) {
        toast.error(res.reason)
        return
      }
      applyState(res.state)
      const n = res.state.people.length
      const d = res.state.dates.length
      toast.success(`Imported ${n} ${n === 1 ? 'person' : 'people'} across ${d} ${d === 1 ? 'date column' : 'date columns'} — ${Object.keys(res.state.marks).length} marks`)
    }
    reader.onerror = () => toast.error('Could not read the file — try again')
    reader.readAsText(file)
  }

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{TALLY_CSS}</style>
      <style>{PRINT_CSS}</style>
      <style>{LIVE_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="attendance-sample">
            <UserCheck className="size-4" aria-hidden="true" /> Load the sample register
          </Button>
          {hasRegister && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {people.length} {people.length === 1 ? 'person' : 'people'} &middot; {dates.length} {dates.length === 1 ? 'date column' : 'date columns'} &middot; {totals.taken} of {totals.cells} marks taken
              {totals.percent !== null && ` \u00B7 ${totals.percent}% attended`}
            </p>
          )}
        </div>
        {hasRegister && (
          <TwoStepClear
            question="Delete every person, every date column and every mark from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="attendance-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="attendance-meta">
            <p className="text-xs font-medium text-muted-foreground">The register header</p>
            <div className="mt-3 space-y-3">
              <TextField id="at-f-title" label="What the register is" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="Tuesday pottery class" max={160} hint="&ldquo;Tuesday pottery class&rdquo;, &ldquo;the March night shift&rdquo; — free text, printed as typed." />
              <TextField id="at-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Missed a week? Email the studio." max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="attendance-people">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The people</p>
              <p className="text-xs tabular-nums text-muted-foreground">{people.length} of {MAX_PEOPLE}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Names are free text; the dot follows the name &mdash; same name, same dot. A name on two rows flags amber and both rows count.</p>
            {people.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No people yet &mdash; add a row below or load the sample register.</p>
            ) : (
              <div className="mt-3 max-h-[26rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {people.map((p, i) => (
                  <div key={p.id} className="rounded-lg border bg-background p-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: personDot(p.name) }} aria-hidden="true" />
                      <Input value={p.name} onChange={(e) => updatePerson(p.id, e.target.value.slice(0, 80))} placeholder="Name" maxLength={80} aria-label={`Name for person ${i + 1}`} className="min-w-0 flex-1" />
                      <IconAction label={`Delete person ${i + 1}`} onClick={() => removePerson(p.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                    </div>
                    {dupHas(doc, p) && (
                      <p className="mt-1.5 text-xs text-[#b45309]" aria-live="polite">This name is on more than one row &mdash; both rows count, nothing blocked.</p>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-11 sm:h-9" onClick={addPerson} aria-label="Add a person row"><Plus className="size-4" aria-hidden="true" /> Add person</Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="attendance-dates">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The date columns</p>
              <p className="text-xs tabular-nums text-muted-foreground">{dates.length} of {MAX_DATES}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Dates are free text &mdash; &ldquo;Mar 3&rdquo;, &ldquo;03-14&rdquo;, &ldquo;week 2 &mdash; Thursday&rdquo; &mdash; no date picker on purpose. Columns keep row order and move left and right.</p>
            <div className="mt-3 flex gap-2">
              <Input id="at-f-newdate" value={newDate} onChange={(e) => setNewDate(e.target.value)} placeholder="Mar 3" maxLength={60} aria-label="New date column label" className="min-w-0 flex-1 font-mono text-xs" />
              <Button type="button" variant="outline" className="h-11 shrink-0 sm:h-9" onClick={addDate}><Plus className="size-4" aria-hidden="true" /> Add date</Button>
            </div>
            {dates.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No date columns yet &mdash; add one above or load the sample register.</p>
            ) : (
              <div className="mt-3 max-h-[26rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {dates.map((d, i) => (
                  <div key={d.id} className="rounded-lg border bg-background p-2.5">
                    <div className="flex items-center gap-1.5">
                      <Input value={d.label} onChange={(e) => updateDate(d.id, e.target.value.slice(0, 60))} placeholder="Mar 3" maxLength={60} aria-label={`Label for date column ${i + 1}`} className="min-w-0 flex-1 font-mono text-xs" />
                      <div className="flex shrink-0 items-center gap-0.5">
                        <IconAction label={`Move date column ${i + 1} left`} disabled={i === 0} onClick={() => moveDate(d.id, -1)}><ArrowLeft className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Move date column ${i + 1} right`} disabled={i === dates.length - 1} onClick={() => moveDate(d.id, 1)}><ArrowRight className="size-4" aria-hidden="true" /></IconAction>
                        <IconAction label={`Delete date column ${i + 1}`} onClick={() => removeDate(d.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="attendance-grid">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The grid</p>
              <p className="text-xs tabular-nums text-muted-foreground">{people.length} &times; {dates.length}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Tap a cell: blank &rarr; P &rarr; A &rarr; L &rarr; E &rarr; blank. P is the register&rsquo;s green, A rust, L amber, E stone. The book scrolls sideways; the names stick.</p>
            {people.length === 0 || dates.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">The grid is empty &mdash; add people and date columns on the left.</p>
            ) : (
              <div className="at-live-scroll mt-3 max-h-[32rem] overflow-auto rounded-lg border">
                <table className="w-max border-separate border-spacing-0">
                  <thead>
                    <tr>
                      <th scope="col" className={cn(GRID_ROWHEAD, 'top-0 z-30 min-w-[9rem] py-2 font-semibold text-muted-foreground')}>Person</th>
                      {dates.map((d) => (
                        <th key={d.id} scope="col" className={GRID_TH} title={dateLabel(d)}>
                          <span className="line-clamp-2 break-all">{dateLabel(d)}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {people.map((p) => {
                      const dupd = dupHas(doc, p)
                      return (
                        <tr key={p.id}>
                          <th scope="row" className={cn(GRID_ROWHEAD, dupd && 'text-[#b45309]')}>
                            <span className="inline-block size-2 shrink-0 rounded-full align-[-1px]" style={{ background: personDot(p.name) }} aria-hidden="true" />
                            <span className="ml-1.5 max-w-[7rem] align-middle">{personLabel(p.name)}</span>
                            {dupd && <span className="ml-1 align-middle text-[9px] font-bold uppercase tracking-wide">dup</span>}
                          </th>
                          {dates.map((d) => {
                            const cur = marks[markKey(d.id, p.id)] ?? ''
                            const nxt = nextMark(cur)
                            return (
                              <td key={d.id} className="w-11 min-w-11 border-b p-0">
                                <button
                                  type="button"
                                  onClick={() => cycleMark(d.id, p.id)}
                                  aria-label={`${dateLabel(d)}, ${personLabel(p.name)}: ${cur ? MARK_META[cur].name : 'not taken yet'}. Tap for ${nxt === '' ? 'blank — not taken yet' : MARK_META[nxt].name}.`}
                                  className={cn(
                                    'flex h-11 w-full items-center justify-center text-sm font-bold tabular-nums transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
                                    cur ? 'text-white' : 'hover:bg-muted/50',
                                  )}
                                  style={cur ? { background: MARK_META[cur].color } : undefined}
                                >
                                  {cur}
                                </button>
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="attendance-tallies">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><UserCheck className="size-3.5" aria-hidden="true" /> The tallies</p>
              <p className="text-xs text-muted-foreground">arithmetic with one printed rule</p>
            </div>
            {people.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the tallies appear as the rows fill.</p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
                <div id={TALLY_ROOT} dangerouslySetInnerHTML={{ __html: `${ruleMarkup()}${tallyMarkup(doc)}` }} />
              </div>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              These percentages are arithmetic with the one printed rule &mdash; never a judgment on anyone. The same renderer draws this panel, the preview,
              the export and the print pages.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="attendance-preview">
            <p className="text-xs font-medium text-muted-foreground">The register preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasRegister ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: pages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <UserCheck className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No register yet. Add people and date columns, or load the sample.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes &mdash; header, the grid, the stated rule and the tallies.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="attendance-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasRegister}><Download className="size-4" aria-hidden="true" /> Download the register</Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasRegister} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the grid, the stated rule, the tally table, the footer contact, and a footer that says it
              carries no script. It opens from disk or any static host.
            </p>
            <div className="mt-4 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">The JSON &mdash; the whole register, exactly as stored</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-9" onClick={downloadJson} disabled={!hasRegister}><Download className="size-4" aria-hidden="true" /> Download the JSON</Button>
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-9" onClick={() => fileRef.current?.click()}><Upload className="size-4" aria-hidden="true" /> Import a register</Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  aria-hidden="true"
                  tabIndex={-1}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    importJsonFile(f)
                  }}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">A file that does not validate is refused whole, by name &mdash; nothing is half-applied.</p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="attendance-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasRegister}><Printer className="size-4" aria-hidden="true" /> Print the register</Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the grid and the tallies on A4 landscape &mdash; the grid needs the width; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Roster Builder assigns shifts before they happen; Time Card Calculator counts hours after they are worked; Appointment Scheduler
        books one person&rsquo;s clients &mdash; nothing marked who showed up, so this does. The percentages here are arithmetic with one printed rule, never a
        judgment on anyone. Nothing here touches the network: the register is built, counted, exported and printed locally, and persists under {STORAGE_KEY} in
        this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the register is built, counted, exported and printed locally, and the only thing stored is the register itself in this browser under one localStorage key." />

      {/* Print-only: the header, the grid, and the tallies with the stated
          rule, laid out from the same renderer output as the preview and the
          export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasRegister && pages.map((page, i) => (<div key={i} className="at-print-page" dangerouslySetInnerHTML={{ __html: page }} />))}
      </div>
    </div>
  )
}
