'use client'

// Roster Builder — the recurring week's shifts assigned to people before
// they happen, in this tab: a header for the roster's facts, up to thirty
// people with free-text roles and an optional hours cap, and a seven-day
// week (a closed day is real and says so) holding up to eight shifts per day
// — a person, a start and an end as free text ("09:00", "6 am", "night"),
// and a note. The math banner keeps the arithmetic live: total hours, the
// hours per person against their cap, open shifts, and the double-booked
// clashes — flagged amber, counted, never blocked; a start that does not
// parse prints verbatim as "as written" instead of a made-up number. One
// renderer draws every section and feeds every consumer — the live preview,
// the standalone HTML export (zero JavaScript: the header, the week, the
// hours table, the conflicts list, and a footer that says the file carries
// no script) and the print pages all drink from the same well, so the roster
// you look at is the roster you get. Storage is this browser only, under one
// localStorage key; nothing uploads, nothing syncs. The neighbors are named:
// Time Card Calculator counts hours after they are worked, Appointment
// Scheduler books one person's clients, Event Planner holds one event,
// Seating Chart seats guests once — nothing assigned a recurring week's
// shifts and counted the hours before they happen, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, CalendarRange, Check, Clock, Copy, Download, Eraser, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface RosterMeta {
  title: string
  /** The site or team the week belongs to — free text. */
  site: string
  /** Free text on purpose: "Week 29 — school holidays". */
  week: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** One person: a name, a free-text role whose dot color follows the role
 *  name, and an optional weekly-hours cap ("40" — blank or unparseable
 *  means no cap, and the table says so with a dash, never a guess). */
interface Person {
  id: string
  name: string
  role: string
  maxHours: string
}

/** One shift on one day: a person (or nobody — an open shift is honest),
 *  a start and an end as free text, and a note. Times that do not parse
 *  stay verbatim and are excluded from the hour math, counted "as written". */
interface Shift {
  id: string
  dayIndex: number
  personId: string
  start: string
  end: string
  note: string
}

/** One conflict the arithmetic found — counted, never blocked. */
interface Conflict {
  kind: 'clash' | 'over-cap' | 'as-written' | 'open'
  text: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-roster-v1'
const MAX_PEOPLE = 30
const MAX_SHIFTS = 60
const MAX_PER_DAY = 8

// The week is the week: seven rows, Monday through Sunday, no add-day button
// and no delete-day button on purpose. A day with no shifts prints as closed.
const DAY_LABELS: ReadonlyArray<string> = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

// The roster's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is the week, not skins.
const ROSTER_BG = '#fbf7ee'
const ROSTER_TEXT = '#241c11'
const ROSTER_MUTED = '#6f6455'
const ROSTER_ACCENT = '#33604a'
const ROSTER_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// The role palette: the dot color is hashed from the role name, so the same
// role paints the same dot in the panel, the grid, the table and the file.
const ROLE_DOTS: ReadonlyArray<string> = [
  '#a14536',
  '#33604a',
  '#8b5e2a',
  '#b45309',
  '#86198f',
  '#0f766e',
  '#57534e',
  '#7c2d12',
]

const PREVIEW_ROOT = 'roster-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'roster-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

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

/** A stable dot color for a free-text role: hashed, not random. */
function roleDot(role: string): string {
  const r = role.trim().toLowerCase()
  if (!r) return ROLE_DOTS[ROLE_DOTS.length - 1]
  let h = 0
  for (let i = 0; i < r.length; i++) h = (h * 31 + r.charCodeAt(i)) >>> 0
  return ROLE_DOTS[h % ROLE_DOTS.length]
}

function personName(p: Person | undefined): string {
  const n = p?.name.trim()
  return n || 'Unnamed'
}

/**
 * Parse a free-text time into minutes past midnight, honestly. Accepted:
 * "09:00", "9.30", "9 am", "9:30 pm", "noon", "midnight". Anything else
 * returns null and the caller keeps the text verbatim — never a made-up
 * number.
 */
function parseTime(raw: string): number | null {
  const t = raw.trim().toLowerCase()
  if (!t) return null
  if (t === 'noon') return 12 * 60
  if (t === 'midnight') return 0
  const m = /^(\d{1,2})(?::|\.)(\d{1,2})\s*(am|pm)?$/i.exec(t)
  const h12 = /^(\d{1,2})\s*(am|pm)$/i.exec(t)
  if (!m && !h12) return null
  let h = 0
  let min = 0
  if (m) {
    h = Number(m[1])
    min = Number(m[2])
  } else if (h12) {
    h = Number(h12[1])
    min = 0
  }
  const ap = m?.[3] ?? h12?.[2]
  if (Number.isNaN(h) || Number.isNaN(min)) return null
  if (h < 0 || h > 23 || min < 0 || min > 59) return null
  if (ap) {
    const lower = ap.toLowerCase()
    if (lower === 'am') {
      if (h === 12) h = 0
      if (h > 12) return null
    } else {
      if (h < 1 || h > 12) return null
      if (h === 12) h = 12
      else h += 12
    }
  }
  return h * 60 + min
}

/** The parsed interval of a shift, or null when either end refuses to
 *  parse. An end earlier than the start counts across midnight — stated,
 *  never hidden. */
function shiftInterval(s: Shift): { start: number; end: number } | null {
  const a = parseTime(s.start)
  const b = parseTime(s.end)
  if (a === null || b === null) return null
  let end = b
  if (end < a) end += 24 * 60
  return { start: a, end }
}

function shiftMinutes(s: Shift): number | null {
  const iv = shiftInterval(s)
  if (!iv) return null
  return iv.end - iv.start
}

function formatHours(minutes: number): string {
  const h = minutes / 60
  return Number.isInteger(h) ? String(h) : (Math.round(h * 10) / 10).toFixed(1)
}

function parseMaxHours(raw: string): number | null {
  const t = raw.trim()
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || n <= 0) return null
  return n
}

function minutesLabel(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** The conflicts the arithmetic finds, in one honest list. Overlaps count
 *  for the same person on the same day; caps compare the week's hours. */
function conflictsFor(people: Person[], shifts: Shift[]): Conflict[] {
  const byId = new Map(people.map((p) => [p.id, p]))
  const out: Conflict[] = []
  // Same-person, same-day overlaps.
  const groups = new Map<string, Shift[]>()
  for (const s of shifts) {
    if (!s.personId) continue
    const key = `${s.dayIndex}|${s.personId}`
    const arr = groups.get(key) ?? []
    arr.push(s)
    groups.set(key, arr)
  }
  for (const [key, arr] of groups) {
    if (arr.length < 2) continue
    const [dayStr, personId] = key.split('|')
    const day = DAY_LABELS[Number(dayStr)] ?? 'the day'
    const person = byId.get(personId)
    for (let i = 0; i < arr.length; i++) {
      const ivA = shiftInterval(arr[i])
      if (!ivA) continue
      for (let j = i + 1; j < arr.length; j++) {
        const ivB = shiftInterval(arr[j])
        if (!ivB) continue
        if (ivA.start < ivB.end && ivB.start < ivA.end) {
          out.push({
            kind: 'clash',
            text: `${day} \u2014 ${personName(person)} is double-booked: ${arr[i].start.trim()} \u2013 ${arr[i].end.trim()} overlaps ${arr[j].start.trim()} \u2013 ${arr[j].end.trim()}`,
          })
        }
      }
    }
  }
  // Weekly hours against the cap.
  for (const p of people) {
    const cap = parseMaxHours(p.maxHours)
    if (cap === null) continue
    let total = 0
    for (const s of shifts) {
      if (s.personId !== p.id) continue
      const min = shiftMinutes(s)
      if (min === null) continue
      total += min
    }
    const totalH = total / 60
    if (totalH > cap) {
      out.push({ kind: 'over-cap', text: `${personName(p)} is at ${formatHours(total)} h against a ${formatHours(cap * 60)} h cap` })
    }
  }
  // Unparseable times, verbatim.
  for (const s of shifts) {
    const badStart = parseTime(s.start) === null && s.start.trim() !== ''
    const badEnd = parseTime(s.end) === null && s.end.trim() !== ''
    if (badStart || badEnd) {
      const day = DAY_LABELS[s.dayIndex] ?? 'the day'
      const who = s.personId ? personName(byId.get(s.personId)) : 'open shift'
      out.push({ kind: 'as-written', text: `${day}, ${who}: \u201C${badStart ? s.start.trim() : s.end.trim()}\u201D did not parse \u2014 counted as written, not as hours` })
    }
  }
  // Open shifts.
  for (const s of shifts) {
    if (!s.personId) {
      const day = DAY_LABELS[s.dayIndex] ?? 'the day'
      out.push({ kind: 'open', text: `${day} ${s.start.trim()} \u2013 ${s.end.trim()} is open \u2014 nobody is on it yet` })
    }
  }
  return out
}

function hoursFor(people: Person[], shifts: Shift[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const p of people) totals.set(p.id, 0)
  for (const s of shifts) {
    if (!s.personId || !totals.has(s.personId)) continue
    const min = shiftMinutes(s)
    if (min === null) continue
    totals.set(s.personId, (totals.get(s.personId) ?? 0) + min)
  }
  return totals
}

function newShift(dayIndex: number, personId = ''): Shift {
  return { id: mkId(), dayIndex, personId, start: '', end: '', note: '' }
}

function rosterSlug(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'roster'
}

// ---------- the renderer: one renderer, every consumer ----------
// rosterCss(), headerMarkup(), weekMarkup(), hoursTableMarkup(),
// conflictsMarkup(), rosterPageList() and buildRosterDocument() are the
// single source for what this roster is. The live preview, the exported
// document and the print pages all render their output, so nothing about a
// day is ever implemented twice and the file cannot drift from the panel.

function rosterCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${ROSTER_BG};color:${ROSTER_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.ro-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${ROSTER_BG}}`,
    `${prefix}.ro-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${ROSTER_ACCENT}}`,
    `${prefix}.ro-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.ro-rule{width:4rem;height:3px;border-radius:999px;background:${ROSTER_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.ro-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${ROSTER_MUTED};overflow-wrap:anywhere}${prefix}.ro-meta-line strong{color:${ROSTER_TEXT};font-weight:600}`,
    `${prefix}.ro-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${ROSTER_EDGE}}`,
    `${prefix}.ro-day{margin:0 0 1.1rem;page-break-inside:avoid}`,
    `${prefix}.ro-day-name{margin:0 0 .4rem;font-size:.72rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${ROSTER_ACCENT}}`,
    `${prefix}.ro-shift{margin:0;padding:.3rem 0;border-bottom:1px dashed rgba(36,28,17,.18);font-size:.93rem;overflow-wrap:anywhere}${prefix}.ro-shift strong{font-weight:600}`,
    `${prefix}.ro-shift .ro-time{font-variant-numeric:tabular-nums;font-weight:600}`,
    `${prefix}.ro-shift .ro-note{display:block;font-size:.82rem;color:${ROSTER_MUTED}}`,
    `${prefix}.ro-closed{margin:.2rem 0 0;font-size:.92rem;color:${ROSTER_MUTED};font-style:italic}`,
    `${prefix}.ro-table{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.ro-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${ROSTER_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.ro-table td{padding:.38rem .55rem;border-bottom:1px solid ${ROSTER_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.ro-table th.num,.ro-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.ro-table tfoot td{font-weight:700;border-bottom:none;border-top:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.ro-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.5rem;vertical-align:baseline}`,
    `${prefix}.ro-flag{margin:.2rem 0 .8rem;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.ro-flag-line{margin:.2rem 0}`,
    `${prefix}.ro-contact{margin:0 0 1rem;font-size:.9rem;color:${ROSTER_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ro-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${ROSTER_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${ROSTER_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(meta: RosterMeta, people: number, shifts: number, totalMinutes: number, conflicts: Conflict[]): string {
  const title = meta.title.trim() || 'Untitled roster'
  const site = meta.site.trim()
  const week = meta.week.trim()
  const clash = conflicts.filter((c) => c.kind === 'clash').length
  const open = conflicts.filter((c) => c.kind === 'open').length
  const written = conflicts.filter((c) => c.kind === 'as-written').length
  return [
    `<header class="ro-cover"><p class="ro-kicker">Roster \u00B7 ${people} ${people === 1 ? 'person' : 'people'} \u00B7 ${shifts} ${shifts === 1 ? 'shift' : 'shifts'} \u00B7 ${formatHours(totalMinutes)} h${open > 0 ? ` \u00B7 ${open} open` : ''}${clash > 0 ? ` \u00B7 ${clash} ${clash === 1 ? 'clash' : 'clashes'}` : ''}${written > 0 ? ` \u00B7 ${written} as written` : ''}</p><h1 class="ro-cover-title">${escapeHtml(title)}</h1><div class="ro-rule" aria-hidden="true"></div>`,
    site ? `<p class="ro-meta-line"><strong>Site</strong> ${escapeHtml(site)}</p>` : '',
    week ? `<p class="ro-meta-line"><strong>Week</strong> ${escapeHtml(week)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The week: one block per day, shifts in row order, closed days named as
 *  closed — never padded with filler. */
function weekMarkup(shifts: Shift[], people: Person[]): string {
  const byId = new Map(people.map((p) => [p.id, p]))
  return DAY_LABELS.map((label, di) => {
    const dayShifts = shifts.filter((s) => s.dayIndex === di)
    if (dayShifts.length === 0) {
      return `<div class="ro-day"><p class="ro-day-name">${escapeHtml(label)}</p><p class="ro-closed">Closed \u2014 nothing on the roster, and the roster says so honestly.</p></div>`
    }
    const rows = dayShifts
      .map((s) => {
        const who = s.personId ? personName(byId.get(s.personId)) : 'Open shift'
        const role = s.personId ? (byId.get(s.personId)?.role.trim() ?? '') : ''
        const startOk = parseTime(s.start) !== null || s.start.trim() === ''
        const endOk = parseTime(s.end) !== null || s.end.trim() === ''
        const honestStart = startOk ? escapeHtml(s.start.trim() || '?') : `${escapeHtml(s.start.trim())} (as written)`
        const honestEnd = endOk ? escapeHtml(s.end.trim() || '?') : `${escapeHtml(s.end.trim())} (as written)`
        const mins = shiftMinutes(s)
        const hours = mins !== null ? ` \u00B7 ${formatHours(mins)} h` : ''
        const note = s.note.trim()
        return `<p class="ro-shift"><span class="ro-time">${honestStart} \u2013 ${honestEnd}</span> \u2014 <strong>${escapeHtml(who)}</strong>${role ? ` (${escapeHtml(role)})` : ''}${hours}${note ? `<span class="ro-note">${escapeHtml(note)}</span>` : ''}</p>`
      })
      .join('\n')
    const dayMins = dayShifts.reduce((acc, s) => acc + (shiftMinutes(s) ?? 0), 0)
    return `<div class="ro-day"><p class="ro-day-name">${escapeHtml(label)} \u00B7 ${formatHours(dayMins)} h</p>${rows}</div>`
  }).join('\n')
}

/** The hours table: one row per person, the week's hours against the cap —
 *  a dash when there is no cap, amber when the cap is passed. */
function hoursTableMarkup(people: Person[], shifts: Shift[]): string {
  if (people.length === 0) return ''
  const totals = hoursFor(people, shifts)
  const rows = people
    .map((p) => {
      const cap = parseMaxHours(p.maxHours)
      const total = totals.get(p.id) ?? 0
      const over = cap !== null && total / 60 > cap
      return `<tr><td><span class="ro-dot" style="background:${roleDot(p.role)}" aria-hidden="true"></span>${escapeHtml(personName(p))}${p.role.trim() ? ` <span style="color:${ROSTER_MUTED}">(${escapeHtml(p.role.trim())})</span>` : ''}</td><td class="num">${formatHours(total)} h</td><td class="num">${cap !== null ? `${escapeHtml(p.maxHours.trim())} h` : '\u2014'}</td><td class="num">${over ? '<span style="color:#7c2d12;font-weight:600">over</span>' : '\u2014'}</td></tr>`
    })
    .join('\n')
  const totalAll = shifts.reduce((acc, s) => {
    if (!s.personId) return acc
    return acc + (shiftMinutes(s) ?? 0)
  }, 0)
  return [
    '<table class="ro-table"><thead><tr><th scope="col">Person</th><th scope="col" class="num">Week hours</th><th scope="col" class="num">Cap</th><th scope="col" class="num">Cap check</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    `<tfoot><tr><td>Assigned hours</td><td class="num">${formatHours(totalAll)} h</td><td class="num"></td><td class="num"></td></tr></tfoot>`,
    '</table>',
    '<p style="margin:.2rem 0 1.2rem;font-size:.85rem;color:rgba(36,28,17,.55);font-style:italic">Counted, not policed \u2014 the cap check is arithmetic over what the week holds, and the fix is yours to make.</p>',
  ].join('\n')
}

function conflictsMarkup(conflicts: Conflict[]): string {
  if (conflicts.length === 0) return '<p style="margin:.2rem 0;font-size:.93rem;color:rgba(36,28,17,.6)">No clashes, no caps passed, no unparseable times, no open shifts \u2014 the arithmetic found nothing to flag.</p>'
  const lines = conflicts.map((c) => `<p class="ro-flag-line">${escapeHtml(c.text)}</p>`).join('\n')
  return `<div class="ro-flag">${lines}</div>`
}

function flagsMarkup(conflicts: Conflict[]): string {
  const clash = conflicts.filter((c) => c.kind === 'clash').length
  const cap = conflicts.filter((c) => c.kind === 'over-cap').length
  const written = conflicts.filter((c) => c.kind === 'as-written').length
  const open = conflicts.filter((c) => c.kind === 'open').length
  const bits: string[] = []
  if (clash > 0) bits.push(`${clash} double-booking ${clash === 1 ? 'clash' : 'clashes'}`)
  if (cap > 0) bits.push(`${cap} ${cap === 1 ? 'person' : 'people'} past their cap`)
  if (written > 0) bits.push(`${written} time${written === 1 ? '' : 's'} counted as written`)
  if (open > 0) bits.push(`${open} open ${open === 1 ? 'shift' : 'shifts'}`)
  if (bits.length === 0) return ''
  return `<p class="ro-flag">${escapeHtml(bits.join(' \u00B7 '))} \u2014 counted, never blocked.</p>`
}

function rosterPageList(meta: RosterMeta, people: Person[], shifts: Shift[], conflicts: Conflict[], totalMinutes: number): string[] {
  const counts = { people: people.length, shifts: shifts.length }
  const pages: string[] = []
  pages.push(`<div class="ro-page">${headerMarkup(meta, counts.people, counts.shifts, totalMinutes, conflicts)}${flagsMarkup(conflicts)}${weekMarkup(shifts, people)}</div>`)
  if (people.length > 0) {
    pages.push(`<div class="ro-page"><h2 class="ro-section-title">The hours, counted</h2>${hoursTableMarkup(people, shifts)}</div>`)
  }
  if (conflicts.length > 0) {
    pages.push(`<div class="ro-page"><h2 class="ro-section-title">What the arithmetic flags</h2>${conflictsMarkup(conflicts)}</div>`)
  }
  return pages
}

// The standalone document: doctype, inline stylesheet, the header with the
// week, the hours table, the conflicts — and zero JavaScript, because a
// roster's navigation is scrolling, which is what pages do without script.
function buildRosterDocument(meta: RosterMeta, people: Person[], shifts: Shift[], conflicts: Conflict[], totalMinutes: number): string {
  const title = escapeHtml(meta.title.trim() || 'Roster')
  const pages = rosterPageList(meta, people, shifts, conflicts, totalMinutes).join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.ro-root{max-width:46rem;width:100%}',
    rosterCss('.ro-root', '.ro-root '),
    '</style></head><body><main class="ro-root">',
    pages,
    contact ? `<p class="ro-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="ro-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Roster Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the counts to their caps, and keep shifts whose person no
 *  longer exists as open shifts rather than deleting work someone planned. */
function loadStored(): { meta: RosterMeta; people: Person[]; shifts: Shift[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const m = isObj(e.meta) ? e.meta : {}
    const list = (v: unknown, cap: number): Record<string, unknown>[] => (Array.isArray(v) ? (v as unknown[]).filter(isObj).slice(0, cap) : [])
    const people: Person[] = list(e.people, MAX_PEOPLE).map((p) => ({
      id: str(p.id) || mkId(),
      name: str(p.name).slice(0, 80),
      role: str(p.role).slice(0, 60),
      maxHours: str(p.maxHours).slice(0, 12),
    }))
    const shifts: Shift[] = list(e.shifts, MAX_SHIFTS).map((s) => {
      const day = Number(s.dayIndex)
      return {
        id: str(s.id) || mkId(),
        dayIndex: Number.isInteger(day) && day >= 0 && day <= 6 ? day : 0,
        personId: str(s.personId),
        start: str(s.start).slice(0, 24),
        end: str(s.end).slice(0, 24),
        note: str(s.note).slice(0, 160),
      }
    })
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        site: str(m.site).slice(0, 120),
        week: str(m.week).slice(0, 80),
        footer: str(m.footer).slice(0, 160),
      },
      people,
      shifts,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  rosterCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header with the
// week, the hours table and the conflicts — the browser's own dialog turns
// that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.ro-print-page{page-break-after:always}',
  '.ro-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 landscape;margin:12mm 14mm}',
  rosterCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A café's summer-cover week whose content doubles as the tool's own
// documentation: every field — a "6 am" start, an overnight "22:00–06:00"
// that counts across midnight, one "night" that will not parse and stays as
// written, one deliberate double-booking, one person past her cap, and one
// open shift — is exercised before a word is typed. Sunday stays empty:
// closed, named as closed everywhere the week renders.
type PersonSeed = Partial<Omit<Person, 'id'>> & { name: string }
type ShiftSeed = Partial<Omit<Shift, 'id'>> & { dayIndex: number }

function sampleRoster(): { meta: RosterMeta; people: Person[]; shifts: Shift[] } {
  const meta: RosterMeta = {
    title: 'The Copper Kettle — summer cover',
    site: 'The Copper Kettle, Alder Street',
    week: 'Week 29 — school holidays, market Saturdays',
    footer: 'Swap requests by Thursday, in writing; the roster prints Friday.',
  }
  const people: Person[] = [
    { name: 'Vera Lin', role: 'manager', maxHours: '40' },
    { name: 'Dara Okafor', role: 'barista', maxHours: '40' },
    { name: 'Sol Maret', role: 'barista', maxHours: '24' },
    { name: 'Riv Tarn', role: 'kitchen', maxHours: '30' },
    { name: 'Ada Quinn', role: 'front of house', maxHours: '' },
    { name: 'June Park', role: 'pastry', maxHours: '16' },
  ].map((p) => ({ ...p, id: mkId() }))
  const idOf = (name: string): string => people.find((p) => p.name === name)?.id ?? ''
  const s = (dayIndex: number, name: string, start: string, end: string, note = ''): Shift => ({
    ...newShift(dayIndex, name ? idOf(name) : ''),
    start,
    end,
    note,
  })
  const shifts: Shift[] = [
    // Monday
    s(0, 'Vera Lin', '07:30', '15:30', 'Order delivery lands at 8; count the till first.'),
    s(0, 'Dara Okafor', '08:00', '16:00'),
    s(0, 'Ada Quinn', '11:00', '17:00', 'Lunch rush 12\u20132.'),
    // Tuesday — Dara is deliberately double-booked: the flag is the lesson.
    s(1, 'Dara Okafor', '08:00', '16:00'),
    s(1, 'Dara Okafor', '11:00', '17:00', 'Deliberate clash \u2014 fix one of the two and the flag clears.'),
    s(1, 'Sol Maret', '12:00', '18:00'),
    s(1, 'June Park', '06:00', '12:00', 'Croissants proof overnight; the 6 am is hers.'),
    // Wednesday
    s(2, 'Vera Lin', '07:30', '15:30'),
    s(2, 'Ada Quinn', '11:00', '17:00'),
    s(2, 'Riv Tarn', '10:00', '18:00'),
    // Thursday — "night" will not parse and stays as written; Riv's overnight
    // counts across midnight, honestly.
    s(3, 'Dara Okafor', '08:00', '16:00'),
    s(3, 'Sol Maret', '12:00', '20:00', 'Closes; keys with the magnet above the door.'),
    s(3, 'June Park', '06:00', '12:00'),
    s(3, 'Riv Tarn', 'night', '06:00', 'The market bake \u2014 "night" is as written; the hours math sits it out.'),
    // Friday — one shift deliberately left open.
    s(4, 'Vera Lin', '07:30', '15:30'),
    s(4, 'Dara Okafor', '08:00', '16:00'),
    s(4, 'Ada Quinn', '11:00', '17:00'),
    s(4, '', '17:30', '22:00', 'Open \u2014 cover for the wine evening; nobody on it yet.'),
    // Saturday — Dara deliberately past her 40-hour cap.
    s(5, 'Sol Maret', '09:00', '17:00'),
    s(5, 'June Park', '07:00', '13:00'),
    s(5, 'Riv Tarn', '10:00', '18:00'),
    s(5, 'Dara Okafor', '08:00', '19:00', 'Market day \u2014 pushes her past the 40; the table says so.'),
    // Sunday — closed, honestly.
  ]
  return { meta, people, shifts }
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

export function RosterBuilderTool() {
  // Empty lists on both server and client for the first render; the stored
  // roster arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here — and the week is never less than whole.
  const [meta, setMeta] = useState<RosterMeta>({ title: '', site: '', week: '', footer: '' })
  const [people, setPeople] = useState<Person[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty week.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, people, shifts }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, people, shifts, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a roster is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setPeople(stored.people)
        setShifts(stored.shifts)
      } else {
        const sample = sampleRoster()
        setMeta(sample.meta)
        setPeople(sample.people)
        setShifts(sample.shifts)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const conflicts = useMemo(() => conflictsFor(people, shifts), [people, shifts])
  const totals = useMemo(() => hoursFor(people, shifts), [people, shifts])
  const totalMinutes = useMemo(
    () => shifts.reduce((acc, s) => (s.personId ? acc + (shiftMinutes(s) ?? 0) : acc), 0),
    [shifts],
  )
  const openCount = conflicts.filter((c) => c.kind === 'open').length
  const clashCount = conflicts.filter((c) => c.kind === 'clash').length
  const capCount = conflicts.filter((c) => c.kind === 'over-cap').length
  const writtenCount = conflicts.filter((c) => c.kind === 'as-written').length
  const hasContent = people.length + shifts.length > 0

  const byId = new Map(people.map((p) => [p.id, p]))

  const updateMeta = (patch: Partial<RosterMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const updatePerson = (id: string, patch: Partial<Omit<Person, 'id'>>) =>
    setPeople((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const movePerson = (id: string, dir: -1 | 1) => {
    setPeople((cur) => {
      const idx = cur.findIndex((p) => p.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const addPerson = () => {
    if (people.length >= MAX_PEOPLE) {
      toast.error(`${MAX_PEOPLE} people is the cap — a crew that big is two crews`)
      return
    }
    setPeople((cur) => [...cur, { id: mkId(), name: '', role: '', maxHours: '' }])
  }

  // Deleting a person opens their shifts — never deletes the work someone
  // planned; the toast says how many shifts went open.
  const removePerson = (id: string) => {
    const name = personName(people.find((p) => p.id === id))
    const touched = shifts.filter((s) => s.personId === id).length
    setPeople((cur) => cur.filter((p) => p.id !== id))
    setShifts((cur) => cur.map((s) => (s.personId === id ? { ...s, personId: '' } : s)))
    if (touched > 0) toast.message(`Removed ${name}; ${touched} ${touched === 1 ? 'shift goes' : 'shifts go'} open, not away`)
  }

  const addShift = (dayIndex: number) => {
    if (shifts.length >= MAX_SHIFTS) {
      toast.error(`${MAX_SHIFTS} shifts is the cap for one week`)
      return
    }
    const dayCount = shifts.filter((s) => s.dayIndex === dayIndex).length
    if (dayCount >= MAX_PER_DAY) {
      toast.error(`${MAX_PER_DAY} shifts is the cap for one day — a day that full is two days anyway`)
      return
    }
    setShifts((cur) => [...cur, newShift(dayIndex)])
  }

  const updateShift = (id: string, patch: Partial<Omit<Shift, 'id'>>) =>
    setShifts((cur) => cur.map((s) => (s.id === id ? { ...s, ...patch } : s)))

  const removeShift = (id: string) => setShifts((cur) => cur.filter((s) => s.id !== id))

  const clearDay = (dayIndex: number) => {
    setShifts((cur) => cur.filter((s) => s.dayIndex !== dayIndex))
    toast.message(`${DAY_LABELS[dayIndex]} cleared — it prints as closed`)
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', site: '', week: '', footer: '' })
    setPeople([])
    setShifts([])
  }

  const loadSample = () => {
    const sample = sampleRoster()
    setMeta(sample.meta)
    setPeople(sample.people)
    setShifts(sample.shifts)
  }

  // One renderer, two consumers: the preview injects the same header, week,
  // hours table and conflicts the export writes, and the export writes the
  // very same functions' output into the standalone document.
  const rosterPages = useMemo(
    () => rosterPageList(meta, people, shifts, conflicts, totalMinutes),
    [meta, people, shifts, conflicts, totalMinutes],
  )
  const exportHtml = useMemo(
    () => (hasContent ? buildRosterDocument(meta, people, shifts, conflicts, totalMinutes) : ''),
    [meta, people, shifts, conflicts, totalMinutes, hasContent],
  )

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${rosterSlug(meta.title)}.html`)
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

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="roster-sample">
            <CalendarRange className="size-4" aria-hidden="true" /> Load the sample week
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {people.length} {people.length === 1 ? 'person' : 'people'} &middot; {shifts.length} {shifts.length === 1 ? 'shift' : 'shifts'} &middot; {formatHours(totalMinutes)} h
              {openCount > 0 && ` \u00B7 ${openCount} open`}
              {clashCount > 0 && ` \u00B7 ${clashCount} ${clashCount === 1 ? 'clash' : 'clashes'}`}
              {writtenCount > 0 && ` \u00B7 ${writtenCount} as written`}
            </p>
          )}
          {(clashCount > 0 || capCount > 0 || writtenCount > 0) && (
            <p className="text-xs text-amber-600" aria-live="polite">
              {clashCount > 0 && `${clashCount} double-booked`}
              {clashCount > 0 && capCount > 0 && ' \u00B7 '}
              {capCount > 0 && `${capCount} past a cap`}
              {(clashCount > 0 || capCount > 0) && writtenCount > 0 && ' \u00B7 '}
              {writtenCount > 0 && `${writtenCount} as written`}
              {' \u2014 counted, never blocked'}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every person, shift and the stored roster from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="roster-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="roster-meta">
            <p className="text-xs font-medium text-muted-foreground">The roster header</p>
            <div className="mt-3 space-y-3">
              <TextField id="ro-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="The Copper Kettle — summer cover" max={160} />
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="ro-f-site" label="Site or team" value={meta.site} onChange={(v) => updateMeta({ site: v })} placeholder="The Copper Kettle, Alder Street" max={120} />
                <TextField id="ro-f-week" label="Week (free text)" hint="No date picker on purpose: &ldquo;Week 29&rdquo;, &ldquo;holiday cover&rdquo;, printed as typed." value={meta.week} onChange={(v) => updateMeta({ week: v })} placeholder="Week 29 — school holidays" max={80} />
              </div>
              <TextField id="ro-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Swap requests by Thursday, in writing" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="roster-people">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The people</p>
              <p className="text-xs tabular-nums text-muted-foreground">{people.length} of {MAX_PEOPLE}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              The role&rsquo;s dot color follows the role name; the cap is optional &mdash; blank means no cap, and the table says so with a dash, never a guess.
            </p>
            {people.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No people yet — add one below or load the sample week.</p>
            ) : (
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {people.map((p, i) => {
                  const cap = parseMaxHours(p.maxHours)
                  const total = totals.get(p.id) ?? 0
                  const over = cap !== null && total / 60 > cap
                  return (
                    <div key={p.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex items-start gap-1.5">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block size-2 shrink-0 self-center rounded-full" style={{ background: roleDot(p.role) }} aria-hidden="true" />
                            <Input value={p.name} onChange={(e) => updatePerson(p.id, { name: e.target.value.slice(0, 80) })} placeholder="Vera Lin" maxLength={80} aria-label={`Name for person ${i + 1}`} className="min-w-0 flex-1 text-sm" />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 min-[480px]:grid-cols-[minmax(0,1fr)_6rem]">
                            <Input value={p.role} onChange={(e) => updatePerson(p.id, { role: e.target.value.slice(0, 60) })} placeholder="barista" maxLength={60} aria-label={`Role for person ${i + 1}`} className="min-w-0 text-xs" />
                            <Input value={p.maxHours} onChange={(e) => updatePerson(p.id, { maxHours: e.target.value.slice(0, 12) })} placeholder="cap, e.g. 40" maxLength={12} inputMode="decimal" aria-label={`Weekly hours cap for person ${i + 1}`} className="min-w-0 font-mono text-xs tabular-nums" />
                          </div>
                          {over && (
                            <p className="text-xs text-amber-600" aria-live="polite">
                              {formatHours(total)} h this week against the {escapeHtml(p.maxHours.trim())} h cap &middot; counted, never blocked
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move person ${i + 1} up`} disabled={i === 0} onClick={() => movePerson(p.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move person ${i + 1} down`} disabled={i === people.length - 1} onClick={() => movePerson(p.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Remove ${personName(p)} — their shifts go open, not away`} onClick={() => removePerson(p.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={addPerson} disabled={people.length >= MAX_PEOPLE}>
                <Plus className="size-4" aria-hidden="true" /> Add person
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="roster-week">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The week</p>
              <p className="text-xs tabular-nums text-muted-foreground">{shifts.length} of {MAX_SHIFTS} shifts</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              The week is the week &mdash; seven days, always. Times are free text (&ldquo;09:00&rdquo;, &ldquo;6 am&rdquo;, &ldquo;night&rdquo;); what parses is
              counted as hours, what doesn&rsquo;t prints as written. An end earlier than the start counts across midnight.
            </p>
            <div className="mt-3 max-h-[34rem] space-y-3 overflow-y-auto pr-1 [scrollbar-width:thin]">
              {DAY_LABELS.map((label, di) => {
                const dayShifts = shifts.filter((s) => s.dayIndex === di)
                return (
                  <div key={label} className="rounded-lg border bg-background p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {label} &middot; {dayShifts.length > 0 ? `${dayShifts.length} of ${MAX_PER_DAY}` : 'closed'}
                      </p>
                      <div className="flex items-center gap-0.5">
                        <IconAction label={`Clear every shift from ${label}`} disabled={dayShifts.length === 0} onClick={() => clearDay(di)}><Eraser className="size-4" aria-hidden="true" /></IconAction>
                      </div>
                    </div>
                    {dayShifts.map((s, si) => {
                      const person = s.personId ? byId.get(s.personId) : undefined
                      const badStart = s.start.trim() !== '' && parseTime(s.start) === null
                      const badEnd = s.end.trim() !== '' && parseTime(s.end) === null
                      return (
                        <div key={s.id} className={cn('mt-2 rounded-md border p-2', clashCount > 0 && conflicts.some((c) => c.kind === 'clash' && c.text.includes(`${label}`)) && s.personId && conflicts.some((c) => c.kind === 'clash' && c.text.includes(label) && c.text.includes(personName(person))) ? 'border-amber-500/60 bg-amber-500/5' : '')}>
                          <div className="flex items-center gap-1.5">
                            <span className="w-4 shrink-0 text-center text-[10px] font-semibold text-muted-foreground">{si + 1}</span>
                            <select
                              value={s.personId}
                              onChange={(e) => updateShift(s.id, { personId: e.target.value })}
                              aria-label={`Person for shift ${si + 1} on ${label}`}
                              className={cn(SELECT_CLS, 'min-w-0 flex-1')}
                            >
                              <option value="">— open shift —</option>
                              {people.map((p) => (<option key={p.id} value={p.id}>{personName(p)}{p.role.trim() ? ` (${p.role.trim()})` : ''}</option>))}
                            </select>
                            <IconAction label={`Delete shift ${si + 1} on ${label}`} onClick={() => removeShift(s.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                          </div>
                          <div className="mt-1.5 grid grid-cols-2 gap-1.5 min-[480px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.6fr)]">
                            <Input value={s.start} onChange={(e) => updateShift(s.id, { start: e.target.value.slice(0, 24) })} placeholder="09:00" maxLength={24} aria-label={`Start for shift ${si + 1} on ${label}`} className={cn('min-w-0 font-mono text-xs tabular-nums', badStart && 'border-amber-500/60')} />
                            <Input value={s.end} onChange={(e) => updateShift(s.id, { end: e.target.value.slice(0, 24) })} placeholder="17:30" maxLength={24} aria-label={`End for shift ${si + 1} on ${label}`} className={cn('min-w-0 font-mono text-xs tabular-nums', badEnd && 'border-amber-500/60')} />
                            <Input value={s.note} onChange={(e) => updateShift(s.id, { note: e.target.value.slice(0, 160) })} placeholder="Note" maxLength={160} aria-label={`Note for shift ${si + 1} on ${label}`} className="col-span-2 min-w-0 text-xs min-[480px]:col-span-1" />
                          </div>
                          {(badStart || badEnd) && (
                            <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                              {badStart && `\u201C${s.start.trim()}\u201D`}
                              {badStart && badEnd && ' and '}
                              {badEnd && `\u201C${s.end.trim()}\u201D`}
                              {' '}did not parse \u2014 counted as written, not as hours
                            </p>
                          )}
                        </div>
                      )
                    })}
                    <div className="mt-2">
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => addShift(di)} disabled={shifts.length >= MAX_SHIFTS || dayShifts.length >= MAX_PER_DAY}>
                        <Plus className="size-3.5" aria-hidden="true" /> Add shift to {label}
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The roster preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="roster-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: rosterPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <CalendarRange className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No people and no shifts yet. Add one, or load the sample week.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, week, hours table, conflicts.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="roster-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Clock className="size-3.5" aria-hidden="true" /> The hours, counted</p>
              <p className="text-xs text-muted-foreground">before they happen</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  <div><p className="text-xs text-muted-foreground">People</p><p className="text-2xl font-bold tabular-nums">{people.length}</p></div>
                  <div><p className="text-xs text-muted-foreground">Shifts</p><p className="text-2xl font-bold tabular-nums">{shifts.length}</p></div>
                  <div><p className="text-xs text-muted-foreground">Assigned hours</p><p className="text-2xl font-bold tabular-nums">{formatHours(totalMinutes)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Open shifts</p><p className="text-2xl font-bold tabular-nums">{openCount}</p></div>
                </div>
                {people.length > 0 && (
                  <div className="mt-3 max-h-44 space-y-1 overflow-y-auto border-t pt-3 pr-1 [scrollbar-width:thin]">
                    {people.map((p) => {
                      const cap = parseMaxHours(p.maxHours)
                      const total = totals.get(p.id) ?? 0
                      const over = cap !== null && total / 60 > cap
                      return (
                        <p key={p.id} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                          <span className="flex min-w-0 items-baseline gap-1.5">
                            <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: roleDot(p.role) }} aria-hidden="true" />
                            <span className="truncate text-muted-foreground">{personName(p)}</span>
                          </span>
                          <span className={cn('shrink-0 tabular-nums', over && 'font-semibold text-amber-600')}>
                            {formatHours(total)} h{cap !== null ? ` / ${p.maxHours.trim()} h` : ''}
                          </span>
                        </p>
                      )
                    })}
                  </div>
                )}
                {(clashCount > 0 || capCount > 0 || writtenCount > 0) && (
                  <p className="mt-3 text-xs text-amber-600" aria-live="polite">
                    {clashCount > 0 && `${clashCount} double-booking ${clashCount === 1 ? 'clash' : 'clashes'}`}
                    {clashCount > 0 && capCount > 0 && ' \u00B7 '}
                    {capCount > 0 && `${capCount} ${capCount === 1 ? 'person' : 'people'} past a cap`}
                    {(clashCount > 0 || capCount > 0) && writtenCount > 0 && ' \u00B7 '}
                    {writtenCount > 0 && `${writtenCount} time${writtenCount === 1 ? '' : 's'} as written`}
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet — the banner appears as the week fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The counts are arithmetic over what the week holds &mdash; they are not a recommendation, and this page never tells you who should work when.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="roster-conflicts">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">What the arithmetic flags</p>
              <p className="text-xs text-muted-foreground">{conflicts.length} {conflicts.length === 1 ? 'flag' : 'flags'}</p>
            </div>
            {conflicts.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No clashes, no caps passed, no unparseable times, no open shifts — nothing to flag yet.</p>
            ) : (
              <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {conflicts.map((c, i) => (
                  <p key={i} className="text-xs leading-relaxed text-muted-foreground">{c.text}</p>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="roster-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the roster
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header with the week, the hours table against the caps, the conflicts list, and a footer that says
              it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="roster-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the roster
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header with the week, then the hours and the flags on A4 landscape; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Time Card Calculator counts hours after they are worked; Appointment Scheduler books one person&rsquo;s clients; Event Planner holds
        one event; Seating Chart seats guests once &mdash; nothing assigned a recurring week&rsquo;s shifts before they happen, so this does. The cap check and
        the clash flags are arithmetic, never policing: what the schedule should be is your call, not a formula in this tab. Nothing here touches the network:
        the roster is built, counted, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the roster is built, counted, exported and printed locally, and the only thing stored is the roster itself in this browser under one localStorage key." />

      {/* Print-only: the header with the week, the hours table and the
          conflicts, laid out from the same renderer output as the preview
          and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          rosterPages.map((page, i) => (
            <div key={i} className="ro-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
