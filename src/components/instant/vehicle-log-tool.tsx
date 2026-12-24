'use client'

// Vehicle Maintenance Log — every machine's history in one tab: a header for
// what the machines are owed, and up to six vehicles, each with a free-text
// sub line (plate, year, engine — whatever identifies it) and up to sixty
// entries — a service, a fill-up, a repair, tires, an "other" — each with a
// date as free text ("2026-01-14", "Jan 14", or "sometime in the rains"), an
// odometer as plain-number text ("142,500" works; "unknown" stays verbatim,
// never a guess), what was done, a cost as plain-number text ("9,100" works;
// "parts + labour, didn't itemize" stays verbatim, flagged amber, never
// priced) and a note. The math is honest and small: spend over parsed costs
// only — the as-written costs counted in an amber line, never summed —
// entries per kind, the odometer span printed with both ends (a missing side
// prints a dash, never a guess), and the gap between consecutive same-kind
// entries whose dates both parse — "9 months between services" — while
// backward pairs are skipped and named, never silently bent. One renderer
// draws the book and feeds every consumer — the live preview, the standalone
// HTML export (zero JavaScript, the footer says so) and the print pages (A4
// portrait, one vehicle per page) all drink from the same well, so the log
// you look at is the log you get. Storage is this browser only, under one
// localStorage key (kontivo-vehicle-log-v1); nothing uploads, nothing syncs;
// the JSON import validates the whole document and refuses by name rather
// than half-apply. The neighbors are named: Trip Fuel Cost Calculator
// computes one trip's cost, Home Inventory itemizes a home, Expense Tracker
// scores spend generally — nothing kept a vehicle's history, so this does.
// And the page says plainly what it is not: arithmetic over what you typed,
// never maintenance advice — what is due next is your manual's call.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Car, Check, Copy, Download, FileJson, FileUp, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface LogHeader {
  /** Free text on purpose: "what the machines are owed", "the fleet book". */
  title: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** The full persisted shape — storage key, JSON export and import all agree. */
interface VehicleLogState extends LogHeader {
  vehicles: Vehicle[]
}

/** One machine: a name, a free-text sub line (plate, year, engine), its book. */
interface Vehicle { id: string; name: string; subline: string; entries: LogEntry[] }

/** Five kinds an entry sorts. The dot color is constant per kind across the
 *  panel, the preview, the export and the printout. */
type EntryKind = 'service' | 'fuel' | 'repair' | 'tires' | 'other'

/** One entry: a kind, a date as free text, an odometer as plain-number text,
 *  what was done, a cost as plain-number text and a note. Dates, odometers
 *  and costs that do not parse stay verbatim — never a made-up number. */
interface LogEntry { id: string; kind: EntryKind; date: string; odometer: string; done: string; cost: string; note: string }

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-vehicle-log-v1'
const MAX_VEHICLES = 6
const MAX_ENTRIES = 60

const KINDS: ReadonlyArray<{ key: EntryKind; name: string; dot: string }> = [
  { key: 'service', name: 'Service', dot: '#a14536' },
  { key: 'fuel', name: 'Fuel', dot: '#33604a' },
  { key: 'repair', name: 'Repair', dot: '#8b5e2a' },
  { key: 'tires', name: 'Tires', dot: '#57534e' },
  { key: 'other', name: 'Other', dot: '#b06a3b' },
]
const KIND_KEYS: EntryKind[] = KINDS.map((k) => k.key)

/** The plurals the gap lines use: "9 months between services". */
const KIND_PLURAL: Record<EntryKind, string> = { service: 'services', fuel: 'fill-ups', repair: 'repairs', tires: 'tires', other: 'others' }

// The log's fixed look: the house paper ground, ink text, one rust accent —
// not a theme panel on purpose; the brief is the book, not the skins. Amber
// (#b45309) is reserved for the honest flags.
const VL_BG = '#fbf7ee'
const VL_TEXT = '#241c11'
const VL_MUTED = '#6f6455'
const VL_ACCENT = '#a14536'
const VL_EDGE = 'rgba(36,28,17,.14)'
const AMBER = '#b45309'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'vehicle-log-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'vehicle-log-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function isEntryKind(v: unknown): v is EntryKind {
  return typeof v === 'string' && (KIND_KEYS as readonly string[]).includes(v)
}

function kindMeta(kind: EntryKind): { key: EntryKind; name: string; dot: string } {
  return KINDS.find((k) => k.key === kind) ?? KINDS[KINDS.length - 1]
}

/** 1,420.5 → "1,420.5" — printed totals use the grouping people know. */
function fmtNum(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

/**
 * Parse a plain-number field (odometer, cost) honestly: currency symbols,
 * commas and spaces are stripped, so "142,500" and "₹ 9,100" work; anything
 * else — "unknown", "parts + labour, didn't itemize" — returns null and the
 * caller keeps the text verbatim, never a made-up number.
 */
function parsePlainNumber(raw: string): number | null {
  const t = raw.trim().replace(/[₹$€£¥]/gu, '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** One parsed date: calendar parts plus a day serial for gap arithmetic. */
interface ParsedDate { y: number; m: number; d: number; serial: number }

const MONTH_LOOKUP: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
  january: 0, february: 1, march: 2, april: 3, june: 5, july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
}

/** Build a ParsedDate only if the calendar round-trips — Feb 30 never does. */
function mkDate(y: number, mo: number, d: number): ParsedDate | null {
  if (y < 1 || mo < 1 || mo > 12 || d < 1 || d > 31) return null
  const ms = Date.UTC(y, mo - 1, d)
  const rt = new Date(ms)
  if (rt.getUTCFullYear() !== y || rt.getUTCMonth() !== mo - 1 || rt.getUTCDate() !== d) return null
  return { y, m: mo, d, serial: ms / 86400000 }
}

/**
 * Parse a free-text date into a day serial, honestly. Accepted: ISO forms
 * ("2026-01-14", "2026.1.14"), month-first ("Jan 14", "January 14 2026",
 * "Jan 14, 2026") and day-first ("14 Jan", "14 Jan 2026") — no year means
 * this year, a convention the panel states, not a guess. Day names and
 * phrases ("last Tuesday", "sometime in the rains") return null and the
 * caller keeps the text verbatim, counted as written.
 */
function parseDate(raw: string): ParsedDate | null {
  const t = raw.trim().toLowerCase().replace(/,/g, ' ').replace(/\s+/g, ' ')
  if (!t) return null
  const thisYear = new Date().getFullYear()
  let m = /^(\d{4})[-.](\d{1,2})[-.](\d{1,2})$/.exec(t)
  if (m) return mkDate(Number(m[1]), Number(m[2]), Number(m[3]))
  m = /^([a-z]+)\.?\s+(\d{1,2})(?:\s+(\d{4}))?$/.exec(t)
  if (m) {
    const mo = MONTH_LOOKUP[m[1]]
    if (mo === undefined) return null
    return mkDate(m[3] !== undefined ? Number(m[3]) : thisYear, mo + 1, Number(m[2]))
  }
  m = /^(\d{1,2})\s+([a-z]+)\.?(?:\s+(\d{4}))?$/.exec(t)
  if (m) {
    const mo = MONTH_LOOKUP[m[2]]
    if (mo === undefined) return null
    return mkDate(m[3] !== undefined ? Number(m[3]) : thisYear, mo + 1, Number(m[1]))
  }
  return null
}

/**
 * The calendar-true gap between two parsed dates: whole months to the
 * day-of-month anniversary, the remainder in days — and where the anniversary
 * rolls over a short month the remainder is recomputed down, so the number is
 * always the arithmetic the two printed ends support.
 */
function calGap(a: ParsedDate, b: ParsedDate): { months: number; days: number } {
  let months = (b.y - a.y) * 12 + (b.m - a.m)
  if (b.d < a.d) months -= 1
  if (months < 0) months = 0
  let anchor = Date.UTC(a.y, a.m - 1 + months, a.d) / 86400000
  let days = Math.round(b.serial - anchor)
  while (days < 0 && months > 0) {
    months -= 1
    anchor = Date.UTC(a.y, a.m - 1 + months, a.d) / 86400000
    days = Math.round(b.serial - anchor)
  }
  if (days < 0) days = 0
  return { months, days }
}

/** "9 months", "9 months 2 days", "23 days" — arithmetic, named plainly. */
function formatDateGap(months: number, days: number): string {
  const m = months === 1 ? '1 month' : `${months} months`
  const d = days === 1 ? '1 day' : `${days} days`
  if (months > 0 && days > 0) return `${m} ${d}`
  if (months > 0) return m
  return d
}

function newEntry(kind: EntryKind = 'service'): LogEntry {
  return { id: mkId(), kind, date: '', odometer: '', done: '', cost: '', note: '' }
}

// ---------- the honest math, per vehicle ----------

interface DateGap { kind: EntryKind; from: LogEntry; to: LogEntry; months: number; days: number }

/** A same-kind pair whose dates run backward (or land together) — skipped. */
interface SkipPair { kind: EntryKind; from: LogEntry; to: LogEntry; days: number }

interface VehicleMath {
  entries: number
  perKind: Record<EntryKind, number>
  /** Spend over parsed costs only — the as-written costs never enter it. */
  spend: number
  parsedCosts: number
  writtenCosts: LogEntry[]
  writtenDates: LogEntry[]
  parsedOdo: number
  odoFirst: number | null
  odoLast: number | null
  odoBackward: boolean
  gaps: DateGap[]
  skipped: SkipPair[]
}

/**
 * Per-vehicle arithmetic over what was typed. Row order is the truth: gaps
 * run between consecutive same-kind entries whose dates both parse, exactly
 * the baby-log discipline ported to dates — a pair whose dates run backward
 * (or land on the same day) is skipped and named, never silently bent.
 */
function computeVehicleMath(v: Vehicle): VehicleMath {
  const perKind: Record<EntryKind, number> = { service: 0, fuel: 0, repair: 0, tires: 0, other: 0 }
  let spend = 0
  let parsedCosts = 0
  let parsedOdo = 0
  let odoFirst: number | null = null
  let odoLast: number | null = null
  const writtenCosts: LogEntry[] = []
  const writtenDates: LogEntry[] = []
  const gaps: DateGap[] = []
  const skipped: SkipPair[] = []
  const lastByKind = new Map<EntryKind, { entry: LogEntry; parsed: ParsedDate }>()
  for (const e of v.entries) {
    perKind[e.kind] += 1
    const cost = e.cost.trim()
    if (cost !== '') {
      const n = parsePlainNumber(cost)
      if (n === null) writtenCosts.push(e)
      else {
        spend += n
        parsedCosts += 1
      }
    }
    const odo = e.odometer.trim()
    if (odo !== '') {
      const n = parsePlainNumber(odo)
      if (n !== null) {
        if (parsedOdo === 0) odoFirst = n
        odoLast = n
        parsedOdo += 1
      }
    }
    const parsed = parseDate(e.date)
    if (parsed === null) {
      if (e.date.trim() !== '') writtenDates.push(e)
      continue
    }
    const prev = lastByKind.get(e.kind)
    lastByKind.set(e.kind, { entry: e, parsed })
    if (!prev) continue
    const diff = parsed.serial - prev.parsed.serial
    if (diff <= 0) {
      skipped.push({ kind: e.kind, from: prev.entry, to: e, days: diff })
      continue
    }
    const g = calGap(prev.parsed, parsed)
    gaps.push({ kind: e.kind, from: prev.entry, to: e, months: g.months, days: g.days })
  }
  return {
    entries: v.entries.length,
    perKind,
    spend,
    parsedCosts,
    writtenCosts,
    writtenDates,
    parsedOdo,
    odoFirst,
    odoLast,
    odoBackward: parsedOdo >= 2 && odoFirst !== null && odoLast !== null && odoLast - odoFirst < 0,
    gaps,
    skipped,
  }
}

/** The odometer span: first and last parsed readings in row order, the
 *  difference printed between them. A missing side prints a dash — never a
 *  guess; one parsed reading is not a span; a backward span says so. */
function odometerSpanText(m: VehicleMath): string {
  if (m.parsedOdo === 0 || m.odoFirst === null) return '— no odometer readings parse yet — the span needs two'
  if (m.parsedOdo === 1 || m.odoLast === null) return `${fmtNum(m.odoFirst)} — one parsed reading is not a span`
  const diff = m.odoLast - m.odoFirst
  const base = `${fmtNum(m.odoFirst)} → ${fmtNum(m.odoLast)} (${fmtNum(diff)})`
  return diff < 0 ? `${base} — runs backward, checked as written` : base
}

function gapLineText(g: DateGap): string {
  const a = g.from.date.trim() || '(no date)'
  const b = g.to.date.trim() || '(no date)'
  return `${formatDateGap(g.months, g.days)} between ${KIND_PLURAL[g.kind]} · ${a} → ${b}`
}

function skipLineText(s: SkipPair): string {
  const a = s.from.date.trim() || '(no date)'
  const b = s.to.date.trim() || '(no date)'
  const why = s.days === 0 ? 'lands on the same day' : 'runs backward'
  return `no gap claimed — ${a} → ${b} ${why} — skipped, named`
}

function writtenDateLineText(e: LogEntry): string {
  return `“${e.date.trim()}” did not parse — counted as written, not in the gap math`
}

// ---------- the renderer: one renderer, every consumer ----------
// vlCss(), headerMarkup(), entriesTableMarkup(), totalsMarkup(), gapsMarkup(),
// vehicleSectionMarkup(), docBodyMarkup() and buildVehicleDocument() are the
// single source for what this log is — the live preview, the exported file
// and the print pages all render their output, so nothing about an entry is
// ever implemented twice and the file cannot drift from the panel.

function vlCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.9rem;background:${VL_BG};color:${VL_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.vl-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${VL_ACCENT}}`,
    `${prefix}.vl-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.vl-rule{width:4rem;height:3px;border-radius:999px;background:${VL_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.vl-stance{margin:.4rem 0 0;font-size:.85rem;color:${VL_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.vl-section-title{margin:1.6rem 0 .7rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${VL_EDGE};page-break-after:avoid}`,
    `${prefix}.vl-vehicle-line{margin:0 0 1rem;font-size:.95rem;color:${VL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.vl-table-wrap{overflow-x:auto}`,
    `${prefix}.vl-table{width:100%;min-width:33rem;border-collapse:collapse;font-size:.9rem;margin:0 0 1.1rem}`,
    `${prefix}.vl-table th{text-align:left;font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${VL_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.vl-table td{padding:.38rem .55rem;border-bottom:1px solid ${VL_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.vl-table th.num,.vl-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.vl-table tr{page-break-inside:avoid}`,
    `${prefix}.vl-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.4rem;vertical-align:baseline}`,
    `${prefix}.vl-muted{color:${VL_MUTED}}${prefix}.vl-written{color:${AMBER};font-style:italic}${prefix}.vl-kind-count{white-space:nowrap}`,
    `${prefix}.vl-totals{margin:.2rem 0 .4rem}`,
    `${prefix}.vl-total-line{margin:.25rem 0;font-size:.95rem;overflow-wrap:anywhere}${prefix}.vl-total-line strong{font-weight:600}`,
    `${prefix}.vl-flag{margin:.5rem 0 .9rem;padding:.55rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.vl-gap-line{margin:.2rem 0;font-size:.88rem;overflow-wrap:anywhere}`,
    `${prefix}.vl-gap-note{margin:.2rem 0 .6rem;font-size:.82rem;color:rgba(36,28,17,.55);font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.vl-empty{margin:.6rem 0;font-size:.9rem;color:${VL_MUTED};font-style:italic}`,
    `${prefix}.vl-contact{margin:0 0 1rem;font-size:.9rem;color:${VL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.vl-foot{margin:1.6rem 0 2.5rem;padding-top:1rem;border-top:1px solid ${VL_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${VL_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(state: VehicleLogState, totals: { vehicles: number; entries: number; writtenDates: number; writtenCosts: number }): string {
  const bits = [`${totals.vehicles} ${totals.vehicles === 1 ? 'vehicle' : 'vehicles'}`, `${totals.entries} ${totals.entries === 1 ? 'entry' : 'entries'}`]
  if (totals.writtenDates > 0) bits.push(`${totals.writtenDates} date${totals.writtenDates === 1 ? '' : 's'} as written`)
  if (totals.writtenCosts > 0) bits.push(`${totals.writtenCosts} cost${totals.writtenCosts === 1 ? '' : 's'} as written`)
  return [
    '<header class="vl-cover">',
    `<p class="vl-kicker">Vehicle log \u00B7 ${bits.join(' \u00B7 ')}</p>`,
    `<h1 class="vl-cover-title">${escapeHtml(state.title.trim() || 'Vehicle maintenance log')}</h1>`,
    '<div class="vl-rule" aria-hidden="true"></div>',
    '<p class="vl-stance">Arithmetic over what was typed \u2014 never maintenance advice; what is due next is the manual&#8217;s call.</p>',
    '</header>',
  ].join('\n')
}

/** One vehicle's entries table, in row order: date as typed, odometer as
 *  typed, kind dot, what was done, cost as typed, note. Unparseable dates
 *  and costs carry their "(as written)" marks beside the verbatim text. */
function entriesTableMarkup(v: Vehicle): string {
  const rows = v.entries
    .map((e) => {
      const k = kindMeta(e.kind)
      const date = e.date.trim()
      const dateCell = date === '' ? '<span class="vl-muted">—</span>' : `${escapeHtml(date)}${parseDate(date) === null ? ' <span class="vl-muted">(as written)</span>' : ''}`
      const odoCell = e.odometer.trim() === '' ? '<span class="vl-muted">—</span>' : escapeHtml(e.odometer.trim())
      const cost = e.cost.trim()
      const costWritten = cost !== '' && parsePlainNumber(cost) === null
      const costCell = cost === '' ? '<span class="vl-muted">—</span>' : `<span class="${costWritten ? 'vl-written' : ''}">${escapeHtml(cost)}</span>${costWritten ? ' <span class="vl-muted">(as written)</span>' : ''}`
      const doneCell = e.done.trim() === '' ? '<span class="vl-muted">—</span>' : escapeHtml(e.done.trim())
      const noteCell = e.note.trim() === '' ? '<span class="vl-muted">—</span>' : escapeHtml(e.note.trim())
      return `<tr><td>${dateCell}</td><td class="num">${odoCell}</td><td><span class="vl-dot" style="background:${k.dot}" aria-hidden="true"></span>${k.name.toLowerCase()}</td><td>${doneCell}</td><td class="num">${costCell}</td><td>${noteCell}</td></tr>`
    })
    .join('')
  return [
    '<div class="vl-table-wrap">',
    '<table class="vl-table"><thead><tr><th scope="col">Date</th><th scope="col" class="num">Odometer</th><th scope="col">Kind</th><th scope="col">What was done</th><th scope="col" class="num">Cost</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table></div>',
  ].join('\n')
}

function writtenCostsMarkup(m: VehicleMath): string {
  if (m.writtenCosts.length === 0) return ''
  const n = m.writtenCosts.length
  const lines = m.writtenCosts
    .map((e) => {
      const bits = [e.date.trim(), e.done.trim()].filter((b) => b !== '').map((b) => escapeHtml(b))
      return `<p class="vl-gap-line">\u201C${escapeHtml(e.cost.trim())}\u201D${bits.length > 0 ? ` \u00B7 ${bits.join(' \u00B7 ')}` : ''}</p>`
    })
    .join('\n')
  return `<div class="vl-flag"><p class="vl-gap-line">${n} cost${n === 1 ? '' : 's'} kept as written \u2014 counted, never summed:</p>${lines}</div>`
}

function totalsMarkup(m: VehicleMath): string {
  const kindCounts = KINDS.map((k) => `<span class="vl-kind-count"><span class="vl-dot" style="background:${k.dot}" aria-hidden="true"></span>${k.name.toLowerCase()} ${m.perKind[k.key]}</span>`).join('<span class="vl-muted"> \u00B7 </span>')
  const spend = m.parsedCosts === 0
    ? '<span class="vl-muted">no parsed costs yet — nothing priced</span>'
    : `${escapeHtml(fmtNum(m.spend))} <span class="vl-muted">\u00B7 ${m.parsedCosts} of ${m.entries} ${m.entries === 1 ? 'entry' : 'entries'} priced</span>`
  return [
    '<div class="vl-totals">',
    `<p class="vl-total-line"><strong>Spend</strong> ${spend}</p>`,
    writtenCostsMarkup(m),
    `<p class="vl-total-line"><strong>Entries</strong> ${kindCounts}</p>`,
    `<p class="vl-total-line"><strong>Odometer</strong> ${escapeHtml(odometerSpanText(m))}</p>`,
    '</div>',
  ].join('\n')
}

/** The gaps: consecutive same-kind pairs with parsed dates, printed as
 *  arithmetic — plus the named skips and the as-written dates, because the
 *  holes are part of the book too. */
function gapsMarkup(m: VehicleMath): string {
  const gapLines = m.gaps.map((g) => {
    const k = kindMeta(g.kind)
    return `<p class="vl-gap-line"><span class="vl-dot" style="background:${k.dot}" aria-hidden="true"></span> ${escapeHtml(gapLineText(g))}</p>`
  })
  const skipLines = m.skipped.map((s) => {
    const k = kindMeta(s.kind)
    return `<p class="vl-gap-line"><span class="vl-dot" style="background:${k.dot}" aria-hidden="true"></span> ${escapeHtml(skipLineText(s))}</p>`
  })
  const writtenLines = m.writtenDates.map((e) => `<p class="vl-gap-line">${escapeHtml(writtenDateLineText(e))}</p>`)
  const all = [...gapLines, ...skipLines, ...writtenLines]
  if (all.length === 0) return ''
  return [
    `<div class="vl-flag">${all.join('\n')}</div>`,
    '<p class="vl-gap-note">Gaps are arithmetic over the dates that parse \u2014 never a statement about what is due next; your manual&#8217;s call.</p>',
  ].join('\n')
}

function vehicleSectionMarkup(v: Vehicle, index: number, m: VehicleMath): string {
  const name = v.name.trim() || 'Unnamed vehicle'
  return [
    '<section class="vl-section">',
    `<h2 class="vl-section-title">${index + 1} \u00B7 ${escapeHtml(name)}</h2>`,
    v.subline.trim() ? `<p class="vl-vehicle-line">${escapeHtml(v.subline.trim())}</p>` : '',
    v.entries.length > 0 ? entriesTableMarkup(v) : '<p class="vl-empty">No entries yet \u2014 this one\u2019s book starts with its first line.</p>',
    m.entries > 0 ? totalsMarkup(m) : '',
    m.entries > 0 ? gapsMarkup(m) : '',
    '</section>',
  ].filter((l) => l !== '').join('\n')
}

function docBodyMarkup(state: VehicleLogState, maths: VehicleMath[]): string {
  const totals = { vehicles: state.vehicles.length, entries: 0, writtenDates: 0, writtenCosts: 0 }
  for (const m of maths) {
    totals.entries += m.entries
    totals.writtenDates += m.writtenDates.length
    totals.writtenCosts += m.writtenCosts.length
  }
  return [
    headerMarkup(state, totals),
    state.vehicles.map((v, i) => vehicleSectionMarkup(v, i, maths[i])).join('\n'),
    state.footer.trim() ? `<p class="vl-contact">${escapeHtml(state.footer.trim())}</p>` : '',
    '<footer class="vl-foot"><span>Built with ShareOnWeb&#8217;s Vehicle Maintenance Log</span><span>This file carries no JavaScript.</span></footer>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, one
// section per vehicle, the footer contact — and zero JavaScript, because a
// log's navigation is scrolling, which is what pages do without script. The
// print block inside the file lays one vehicle per A4 portrait page for
// anyone who prints the export directly.
function buildVehicleDocument(state: VehicleLogState, maths: VehicleMath[]): string {
  const title = escapeHtml(state.title.trim() || 'Vehicle maintenance log')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.vl-root{max-width:46rem;width:100%}',
    vlCss('.vl-root', '.vl-root '),
    '@media print{.vl-section{page-break-after:always}.vl-section:last-of-type{page-break-after:auto}.vl-table-wrap{overflow:visible}.vl-table tr{page-break-inside:avoid}}',
    '@page{size:A4 portrait;margin:14mm 16mm}',
    '</style></head><body><main class="vl-root">',
    docBodyMarkup(state, maths),
    '</main></body></html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the counts to their caps — an unknown kind becomes
 *  "other" and the entry stays, because the service it records still
 *  happened. (The JSON import is the strict door: it refuses by name.) */
function loadStored(): VehicleLogState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const o = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')
    const list = (v: unknown, cap: number): Record<string, unknown>[] => (Array.isArray(v) ? (v as unknown[]).filter(isObj).slice(0, cap) : [])
    return {
      title: str(o.title, 120),
      footer: str(o.footer, 160),
      vehicles: list(o.vehicles, MAX_VEHICLES).map((rv) => ({
        id: str(rv.id, 64) || mkId(),
        name: str(rv.name, 60),
        subline: str(rv.subline, 120),
        entries: list(rv.entries, MAX_ENTRIES).map((re) => ({
          id: str(re.id, 64) || mkId(),
          kind: isEntryKind(re.kind) ? re.kind : 'other',
          date: str(re.date, 40),
          odometer: str(re.odometer, 24),
          done: str(re.done, 120),
          cost: str(re.cost, 40),
          note: str(re.note, 160),
        })),
      })),
    }
  } catch {
    return null
  }
}

// ---------- the strict door: JSON import ----------

interface ImportResult {
  ok: boolean
  state?: VehicleLogState
  reason?: string
}

/**
 * Validate the whole document before anything is applied: every refusal
 * names the vehicle and the entry it found (1-based, as people count) —
 * "import refused: vehicle 2 entry 5 has no kind" — and nothing is ever
 * half-applied.
 */
function validateImport(parsed: unknown): ImportResult {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { ok: false, reason: 'the file is not a vehicle-log document' }
  const o = parsed as Record<string, unknown>
  if (typeof o.title !== 'string') return { ok: false, reason: 'the header title is not text' }
  if (typeof o.footer !== 'string') return { ok: false, reason: 'the footer contact is not text' }
  if (!Array.isArray(o.vehicles)) return { ok: false, reason: 'vehicles is not a list' }
  if (o.vehicles.length > MAX_VEHICLES) return { ok: false, reason: `${o.vehicles.length} vehicles is past the cap of ${MAX_VEHICLES}` }
  const vehicles: Vehicle[] = []
  for (let i = 0; i < o.vehicles.length; i++) {
    const rv = o.vehicles[i]
    if (typeof rv !== 'object' || rv === null || Array.isArray(rv)) return { ok: false, reason: `vehicle ${i + 1} is not a vehicle` }
    const v = rv as Record<string, unknown>
    if (typeof v.name !== 'string') return { ok: false, reason: `vehicle ${i + 1} has no name` }
    if (typeof v.subline !== 'string') return { ok: false, reason: `vehicle ${i + 1} has a sub line that is not text` }
    if (!Array.isArray(v.entries)) return { ok: false, reason: `vehicle ${i + 1} has no entry list` }
    if (v.entries.length > MAX_ENTRIES) return { ok: false, reason: `vehicle ${i + 1} holds ${v.entries.length} entries, past the cap of ${MAX_ENTRIES}` }
    const entries: LogEntry[] = []
    for (let j = 0; j < v.entries.length; j++) {
      const re = v.entries[j]
      if (typeof re !== 'object' || re === null || Array.isArray(re)) return { ok: false, reason: `vehicle ${i + 1} entry ${j + 1} is not an entry` }
      const e = re as Record<string, unknown>
      if (!isEntryKind(e.kind)) return { ok: false, reason: `vehicle ${i + 1} entry ${j + 1} has no kind` }
      for (const f of ['date', 'odometer', 'done', 'cost', 'note'] as const) {
        if (typeof e[f] !== 'string') return { ok: false, reason: `vehicle ${i + 1} entry ${j + 1} has a ${f} that is not text` }
      }
      entries.push({
        id: typeof e.id === 'string' && e.id !== '' ? e.id : mkId(),
        kind: e.kind,
        date: e.date as string,
        odometer: e.odometer as string,
        done: e.done as string,
        cost: e.cost as string,
        note: e.note as string,
      })
    }
    vehicles.push({ id: typeof v.id === 'string' && v.id !== '' ? v.id : mkId(), name: v.name, subline: v.subline, entries })
  }
  return { ok: true, state: { title: o.title, footer: o.footer, vehicles } }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  vlCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:42rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header and one
// vehicle per page. The page breaks are scoped to the print root so the
// hidden preview can never manufacture blank pages.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .vl-section{page-break-after:always}`,
  `#${PRINT_ROOT} .vl-section:last-of-type{page-break-after:auto}`,
  `#${PRINT_ROOT} .vl-table-wrap{overflow:visible}`,
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  vlCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// Two machines whose books double as the tool's own documentation: an
// odometer written "unknown", a cost the garage never itemized, a date that
// genuinely got lost in the rains. The hatch's services sit nine months and
// two days apart, so the gap math shows itself; the fill-ups make an exact
// "9 months"; the commuter's book is short and plain.
type EntrySeed = Partial<Omit<LogEntry, 'id'>> & { kind: EntryKind }

function sampleLog(): VehicleLogState {
  const seedsHatch: ReadonlyArray<EntrySeed> = [
    { kind: 'service', date: '2025-04-12', odometer: '58,400', done: 'Full service — oil, oil filter, air filter, brake fluid', cost: '8,400', note: 'Receipt clipped into the book.' },
    { kind: 'fuel', date: '2025-04-20', odometer: '58,900', done: 'Fill-up, 32 litres', cost: '2,150' },
    { kind: 'tires', date: '2025-06-03', odometer: '60,100', done: 'Two front tires, alignment', cost: '11,200', note: 'Old ones were down to the wear bars.' },
    { kind: 'repair', date: '2025-07-18', odometer: '61,350', done: 'Alternator replaced', cost: 'parts + labour, didn’t itemize', note: 'One number on the invoice — the math leaves it alone.' },
    { kind: 'service', date: '2026-01-14', odometer: '67,800', done: 'Service — oil, filters, inspection', cost: '9,100', note: 'Nine months on from the last one.' },
    { kind: 'fuel', date: '2026-01-20', odometer: '68,300', done: 'Fill-up, 34 litres', cost: '2,400' },
    { kind: 'other', date: '2026-02-02', odometer: 'unknown', done: 'Washed, waxed, new wiper blades', cost: '650', note: 'The odometer genuinely wasn’t checked — "unknown" it stays.' },
    { kind: 'fuel', date: 'sometime in the rains', odometer: '', done: 'Fill-up', cost: '2,050', note: 'The date genuinely got lost — the entry stays, "as written" it is.' },
    { kind: 'repair', date: '2026-03-01', odometer: '69,450', done: 'Radiator top hose, coolant', cost: '3,300' },
  ]
  const seedsCommuter: ReadonlyArray<EntrySeed> = [
    { kind: 'service', date: '2025-09-05', odometer: '31,200', done: 'Oil change, chain tensioned', cost: '1,450' },
    { kind: 'fuel', date: '2025-10-01', odometer: '31,900', done: 'Fill-up, 9 litres', cost: '900' },
    { kind: 'tires', date: '2025-12-11', odometer: '33,700', done: 'Rear tire', cost: '2,800', note: 'Bald after the monsoon commute.' },
    { kind: 'other', date: '2026-01-28', odometer: '', done: 'Chain and sprocket kit', cost: '3,600' },
    { kind: 'fuel', date: '2026-02-15', odometer: '34,600', done: 'Fill-up, 8.6 litres', cost: '880' },
  ]
  const build = (id: string, name: string, subline: string, seeds: ReadonlyArray<EntrySeed>): Vehicle => ({
    id,
    name,
    subline,
    entries: seeds.map((e) => ({ ...newEntry(e.kind), ...e })),
  })
  return {
    title: 'What the machines are owed',
    footer: 'Receipts live in the green folder — ask S. before a second opinion becomes a second bill.',
    vehicles: [
      build('sample-hatch', 'The hatch', '2016 hatchback · 1.2 petrol · KL 07 B 4412', seedsHatch),
      build('sample-commuter', 'The commuter', '150 cc motorcycle · daily ride, rain or shine', seedsCommuter),
    ],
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

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function VehicleLogTool() {
  // Empty header and no vehicles on both server and client for the first
  // render; the stored book arrives after mount. Reading storage in the
  // state initializer would render a different first paint on each side, so
  // it doesn't happen here — and the log is never less than whole.
  const [state, setState] = useState<VehicleLogState>({ title: '', footer: '', vehicles: [] })
  const [sel, setSel] = useState(0)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty log.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [state, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a log is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      setState(stored ?? sampleLog())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The clamp: deletes and imports can leave sel pointing past the end, and
  // the switcher never does.
  const selIdx = Math.min(sel, state.vehicles.length - 1)
  const current = selIdx >= 0 ? state.vehicles[selIdx] : undefined

  const maths = useMemo(() => state.vehicles.map(computeVehicleMath), [state.vehicles])
  const currentMath = current ? maths[selIdx] : undefined

  const totals = useMemo(() => {
    const t = { entries: 0, writtenDates: 0, writtenCosts: 0 }
    for (const m of maths) {
      t.entries += m.entries
      t.writtenDates += m.writtenDates.length
      t.writtenCosts += m.writtenCosts.length
    }
    return t
  }, [maths])

  // Duplicate names are counted, never blocked — the amber line says so.
  const nameCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of state.vehicles) {
      const key = v.name.trim().toLowerCase()
      if (key === '') continue
      m.set(key, (m.get(key) ?? 0) + 1)
    }
    return m
  }, [state.vehicles])
  const dupCount = useMemo(() => state.vehicles.filter((v) => v.name.trim() !== '' && (nameCounts.get(v.name.trim().toLowerCase()) ?? 0) > 1).length, [state.vehicles, nameCounts])
  const currentDup = current !== undefined && current.name.trim() !== '' && (nameCounts.get(current.name.trim().toLowerCase()) ?? 0) > 1

  const hasContent = state.vehicles.length > 0 || state.title.trim() !== '' || state.footer.trim() !== ''

  const patchHeader = (patch: Partial<Pick<VehicleLogState, 'title' | 'footer'>>) => setState((s) => ({ ...s, ...patch }))

  const patchVehicle = (id: string, patch: Partial<Pick<Vehicle, 'name' | 'subline'>>) =>
    setState((s) => ({ ...s, vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)) }))

  const patchEntry = (vId: string, eId: string, patch: Partial<Omit<LogEntry, 'id'>>) =>
    setState((s) => ({
      ...s,
      vehicles: s.vehicles.map((v) => (v.id === vId ? { ...v, entries: v.entries.map((e) => (e.id === eId ? { ...e, ...patch } : e)) } : v)),
    }))

  const moveEntry = (vId: string, eId: string, dir: -1 | 1) => {
    setState((s) => ({
      ...s,
      vehicles: s.vehicles.map((v) => {
        if (v.id !== vId) return v
        const idx = v.entries.findIndex((e) => e.id === eId)
        const to = idx + dir
        if (idx < 0 || to < 0 || to >= v.entries.length) return v
        const entries = [...v.entries]
        ;[entries[idx], entries[to]] = [entries[to], entries[idx]]
        return { ...v, entries }
      }),
    }))
  }

  // One entry leaves with a plain toast — the book, not the fleet, changed.
  const removeEntry = (vId: string, eId: string) => {
    setState((s) => ({
      ...s,
      vehicles: s.vehicles.map((v) => (v.id === vId ? { ...v, entries: v.entries.filter((e) => e.id !== eId) } : v)),
    }))
    toast('Entry deleted')
  }

  const addVehicle = () => {
    if (state.vehicles.length >= MAX_VEHICLES) {
      toast.error(`The cap is ${MAX_VEHICLES} vehicles — six machines is what the switcher holds`)
      return
    }
    const v: Vehicle = { id: mkId(), name: '', subline: '', entries: [] }
    setState((s) => ({ ...s, vehicles: [...s.vehicles, v] }))
    setSel(state.vehicles.length)
  }

  const eraseVehicle = (id: string) => {
    const gone = state.vehicles.find((v) => v.id === id)
    const count = gone ? gone.entries.length : 0
    const name = gone && gone.name.trim() !== '' ? `“${gone.name.trim()}”` : 'The unnamed vehicle'
    setState((s) => ({ ...s, vehicles: s.vehicles.filter((v) => v.id !== id) }))
    toast.success(`${name} erased — ${count} ${count === 1 ? 'entry' : 'entries'} went with it`)
  }

  const addEntry = (kind: EntryKind) => {
    if (!current) return
    if (current.entries.length >= MAX_ENTRIES) {
      toast.error(`The cap is ${MAX_ENTRIES} entries per vehicle — this book is full`)
      return
    }
    setState((s) => ({
      ...s,
      vehicles: s.vehicles.map((v) => (v.id === current.id ? { ...v, entries: [...v.entries, newEntry(kind)] } : v)),
    }))
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState({ title: '', footer: '', vehicles: [] })
    setSel(0)
  }

  const loadSample = () => {
    setState(sampleLog())
    setSel(0)
  }

  const importFile = async (file: File) => {
    let raw: string
    try {
      raw = await file.text()
    } catch {
      toast.error(`“${file.name}” could not be read — the browser refused the file`)
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      toast.error(`Import refused: “${file.name}” is not valid JSON`)
      return
    }
    const r = validateImport(parsed)
    if (!r.ok || !r.state) {
      toast.error(`Import refused: ${r.reason}`)
      return
    }
    const n = r.state.vehicles.length
    const e = r.state.vehicles.reduce((acc, v) => acc + v.entries.length, 0)
    setState(r.state)
    setSel(0)
    toast.success(n === 0 ? 'Imported an empty log — it replaced what was here' : `Imported ${n} ${n === 1 ? 'vehicle' : 'vehicles'}, ${e} ${e === 1 ? 'entry' : 'entries'} — it replaced what was here`)
  }

  const { pick, input: fileInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  // One renderer, two consumers: the preview injects the same sections the
  // export writes, and the export writes the very same functions' output
  // into the standalone document.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(state, maths) : ''), [state, maths, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildVehicleDocument(state, maths) : ''), [state, maths, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'vehicle-log.html')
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

  const exportJson = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), 'vehicle-log.json')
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
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="vehicle-log-sample">
            <Car className="size-4" aria-hidden="true" /> Load the sample log
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {state.vehicles.length} {state.vehicles.length === 1 ? 'vehicle' : 'vehicles'} &middot; {totals.entries} {totals.entries === 1 ? 'entry' : 'entries'}
              {totals.writtenDates > 0 && ` \u00B7 ${totals.writtenDates} date${totals.writtenDates === 1 ? '' : 's'} as written`}
              {totals.writtenCosts > 0 && ` \u00B7 ${totals.writtenCosts} cost${totals.writtenCosts === 1 ? '' : 's'} as written`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Clear everything — ${state.vehicles.length} ${state.vehicles.length === 1 ? 'vehicle' : 'vehicles'}, ${totals.entries} ${totals.entries === 1 ? 'entry' : 'entries'} — out of this browser?`}
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="vehicle-log-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-header">
            <p className="text-xs font-medium text-muted-foreground">The header</p>
            <div className="mt-3 space-y-3">
              <TextField id="vl-f-title" label="Title (free text)" hint="What the machines are owed — the log prints it as typed." value={state.title} onChange={(v) => patchHeader({ title: v })} placeholder="What the machines are owed" max={120} />
              <TextField id="vl-f-footer" label="Footer contact (optional)" hint="Carried onto the export’s footer." value={state.footer} onChange={(v) => patchHeader({ footer: v })} placeholder="Receipts live in the green folder — questions to S. on Fridays" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-vehicles">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The vehicles</p>
              <p className="text-xs tabular-nums text-muted-foreground">{state.vehicles.length} of {MAX_VEHICLES}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Up to six machines. The switcher picks whose book you are reading; each keeps its own entries, math and gaps.</p>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Vehicle switcher">
              {state.vehicles.map((v, i) => (
                <button key={v.id} type="button" onClick={() => setSel(i)} aria-pressed={i === selIdx} className={cn('flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors', i === selIdx ? 'border-foreground/30 bg-foreground text-primary-foreground' : 'border-input bg-background text-muted-foreground hover:bg-muted/60')}>
                  <span className="max-w-[9rem] truncate">{v.name.trim() || 'Untitled'}</span>
                  <span className="tabular-nums opacity-70">{v.entries.length}</span>
                </button>
              ))}
              <Button type="button" variant="outline" size="sm" className="min-h-11 gap-1.5 px-3 text-xs" onClick={addVehicle} aria-label="Add a vehicle">
                <Plus className="size-4" aria-hidden="true" /> Add a vehicle
              </Button>
            </div>
            {dupCount > 0 && <p className="mt-2 text-xs text-amber-600" aria-live="polite">{dupCount} vehicle{dupCount === 1 ? '' : 's'} share a name — counted, never blocked.</p>}
            {current ? (
              <div className="mt-4 border-t pt-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Vehicle {selIdx + 1} — name and sub line</p>
                  <TwoStepClear question={`Erase ${current.name.trim() ? `“${current.name.trim()}”` : 'this unnamed vehicle'} and its ${current.entries.length} ${current.entries.length === 1 ? 'entry' : 'entries'}?`} onErase={() => eraseVehicle(current.id)} testId="vehicle-log-erase-vehicle" trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase the vehicle</>} />
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <TextField id={`vl-name-${current.id}`} label="Name" value={current.name} onChange={(v) => patchVehicle(current.id, { name: v })} placeholder="The Astra" max={60} />
                  <TextField id={`vl-sub-${current.id}`} label="Sub line (free text)" hint="Plate, year, engine — whatever identifies it." value={current.subline} onChange={(v) => patchVehicle(current.id, { subline: v })} placeholder="2016 hatchback · 1.2 petrol" max={120} />
                </div>
                {currentDup && <p className="mt-2 text-xs text-amber-600" aria-live="polite">“{current.name.trim()}” is also another vehicle’s name here — counted, never blocked.</p>}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No vehicles yet — add one to start its book.</p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-entries">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">The entries — {current.name.trim() || 'this vehicle'}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{current.entries.length} of {MAX_ENTRIES}</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Dates are free text — “2026-01-14”, “Jan 14” (no year means this year), or “sometime in the rains”. Odometers and costs are plain numbers;
                commas are fine, currency symbols are stripped. What parses feeds the math; what doesn’t stays verbatim.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {KINDS.map((k) => (
                  <Button key={k.key} type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-3 text-xs" onClick={() => addEntry(k.key)} disabled={current.entries.length >= MAX_ENTRIES} aria-label={`Add an entry: ${k.name.toLowerCase()}`}>
                    <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                    {k.name}
                  </Button>
                ))}
              </div>
              {current.entries.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No entries yet — add one above or load the sample log.</p>
              ) : (
                <div className="mt-3 max-h-[36rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {current.entries.map((e, i) => {
                    const k = kindMeta(e.kind)
                    const writtenDate = e.date.trim() !== '' && parseDate(e.date) === null
                    const writtenCost = e.cost.trim() !== '' && parsePlainNumber(e.cost) === null
                    const writtenOdo = e.odometer.trim() !== '' && parsePlainNumber(e.odometer) === null
                    const label = current.name.trim() || 'this vehicle'
                    return (
                      <div key={e.id} className="rounded-lg border bg-background p-2.5">
                        <div className="flex items-start gap-1.5">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="grid grid-cols-1 gap-1.5 min-[560px]:grid-cols-3">
                              <Input value={e.date} onChange={(ev) => patchEntry(current.id, e.id, { date: ev.target.value.slice(0, 40) })} placeholder="2026-01-14" maxLength={40} aria-label={`Date for entry ${i + 1} of ${label}`} className={cn('min-w-0 font-mono text-xs tabular-nums', writtenDate && 'border-amber-500/60')} />
                              <Input value={e.odometer} onChange={(ev) => patchEntry(current.id, e.id, { odometer: ev.target.value.slice(0, 24) })} placeholder="142,500" maxLength={24} aria-label={`Odometer for entry ${i + 1} of ${label}`} className={cn('min-w-0 font-mono text-xs tabular-nums', writtenOdo && 'border-amber-500/60')} />
                              <Input value={e.cost} onChange={(ev) => patchEntry(current.id, e.id, { cost: ev.target.value.slice(0, 40) })} placeholder="9,100" maxLength={40} aria-label={`Cost for entry ${i + 1} of ${label}`} className={cn('min-w-0 font-mono text-xs tabular-nums', writtenCost && 'border-amber-500/60')} />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                              <select value={e.kind} onChange={(ev) => patchEntry(current.id, e.id, { kind: ev.target.value as EntryKind })} aria-label={`Kind for entry ${i + 1} of ${label}`} className={cn(SELECT_CLS, 'min-w-0 flex-1')}>
                                {KINDS.map((kk) => (<option key={kk.key} value={kk.key}>{kk.name}</option>))}
                              </select>
                            </div>
                            <Input value={e.done} onChange={(ev) => patchEntry(current.id, e.id, { done: ev.target.value.slice(0, 120) })} placeholder="What was done — oil and filters, two front tires" maxLength={120} aria-label={`What was done for entry ${i + 1} of ${label}`} className="min-w-0 text-xs" />
                            <Input value={e.note} onChange={(ev) => patchEntry(current.id, e.id, { note: ev.target.value.slice(0, 160) })} placeholder="Note — the garage’s words worth keeping" maxLength={160} aria-label={`Note for entry ${i + 1} of ${label}`} className="min-w-0 text-xs" />
                            {writtenDate && <p className="text-xs text-amber-600" aria-live="polite">“{e.date.trim()}” did not parse as a date — counted as written, not in the gap math</p>}
                            {writtenCost && <p className="text-xs text-amber-600" aria-live="polite">“{e.cost.trim()}” did not parse as a number — counted as written, never priced</p>}
                            {writtenOdo && <p className="text-xs text-amber-600" aria-live="polite">“{e.odometer.trim()}” is kept as written — not in the odometer span</p>}
                          </div>
                          <div className="flex shrink-0 flex-col gap-0.5">
                            <IconAction label={`Move entry ${i + 1} up`} disabled={i === 0} onClick={() => moveEntry(current.id, e.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                            <IconAction label={`Move entry ${i + 1} down`} disabled={i === current.entries.length - 1} onClick={() => moveEntry(current.id, e.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                            <IconAction label={`Delete entry ${i + 1} of ${label}`} onClick={() => removeEntry(current.id, e.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The log preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="vehicle-log-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Car className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No vehicles yet. Add one on the left, or load the sample log.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, every vehicle’s entries as typed, the totals bands and the gaps.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Car className="size-3.5" aria-hidden="true" /> The honest math — {current ? current.name.trim() || 'this vehicle' : 'no vehicle selected'}
              </p>
              <p className="text-xs text-muted-foreground">arithmetic, never advice</p>
            </div>
            {currentMath && current ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-5">
                  {KINDS.map((k) => (
                    <div key={k.key}>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                        {k.name.toLowerCase()}
                      </p>
                      <p className="text-2xl font-bold tabular-nums">{currentMath.perKind[k.key]}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-0.5 border-t pt-3 text-xs">
                  <p className="flex items-baseline justify-between gap-3 py-0.5">
                    <span className="text-muted-foreground">Spend, parsed costs only</span>
                    <span className="shrink-0 tabular-nums">{currentMath.parsedCosts === 0 ? 'nothing priced yet' : fmtNum(currentMath.spend)}</span>
                  </p>
                  <p className="py-0.5 text-muted-foreground">{currentMath.parsedCosts} of {currentMath.entries} {currentMath.entries === 1 ? 'entry' : 'entries'} priced</p>
                  {currentMath.writtenCosts.length > 0 && (
                    <p className="py-0.5 text-amber-600" aria-live="polite">
                      {currentMath.writtenCosts.length} cost{currentMath.writtenCosts.length === 1 ? '' : 's'} counted as written, never summed:{' '}
                      {currentMath.writtenCosts.map((e) => `“${e.cost.trim()}”`).join(', ')}
                    </p>
                  )}
                  <p className="py-0.5">
                    <span className="text-muted-foreground">Odometer </span>
                    {odometerSpanText(currentMath)}
                  </p>
                  {currentMath.odoBackward && <p className="py-0.5 text-amber-600" aria-live="polite">The odometer runs backward between the parsed ends — checked as written, not corrected.</p>}
                </div>
                <div className="mt-3 max-h-44 space-y-0.5 overflow-y-auto border-t pt-3 pr-1 [scrollbar-width:thin]">
                  {currentMath.gaps.length === 0 && currentMath.skipped.length === 0 && currentMath.writtenDates.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No parseable gaps yet — two same-kind entries with parsed dates make one.</p>
                  ) : (
                    <>
                      {currentMath.gaps.map((g, gi) => (
                        <p key={`g-${gi}`} className="flex items-baseline gap-1.5 py-0.5 text-xs">
                          <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: kindMeta(g.kind).dot }} aria-hidden="true" />
                          <span className="min-w-0 text-muted-foreground">{gapLineText(g)}</span>
                        </p>
                      ))}
                      {currentMath.skipped.map((s, si) => (
                        <p key={`s-${si}`} className="py-0.5 text-xs text-amber-600" aria-live="polite">{skipLineText(s)}</p>
                      ))}
                      {currentMath.writtenDates.map((e) => (
                        <p key={e.id} className="py-0.5 text-xs text-amber-600" aria-live="polite">{writtenDateLineText(e)}</p>
                      ))}
                    </>
                  )}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  The spend, the counts, the span and the gaps are arithmetic over what you typed — they are not maintenance advice. What is due next is your
                  manual’s call, and this page will never make it for you.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet — the math appears once a vehicle holds entries.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the log
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, every vehicle’s entries as typed, the totals bands, the gaps, and a footer that says it
              carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={exportJson} disabled={!hasContent}>
                <FileJson className="size-4" aria-hidden="true" /> Export the JSON
              </Button>
              <Button type="button" variant="outline" onClick={pick}>
                <FileUp className="size-4" aria-hidden="true" /> Import a JSON file
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the full persisted shape — title, footer, vehicles, entries, every raw string. Import validates the whole document first and refuses
              by name (“import refused: vehicle 2 entry 5 has no kind”) rather than half-apply.
            </p>
            {fileInput}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="vehicle-log-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the log
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">One vehicle per page on A4 portrait — header, entries as typed, totals and gaps — and the browser’s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Trip Fuel Cost Calculator computes one trip’s cost; Home Inventory itemizes a home; Expense Tracker scores spend generally —
        nothing kept a vehicle’s history, so this does. This is arithmetic over what you typed, never maintenance advice: what is due next is your manual’s
        call, and this page will never make it for you. Nothing here touches the network: the log is built, counted, exported and printed locally, and
        persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the log is built, counted, exported and printed locally, and the only thing stored is the log itself in this browser under one localStorage key." />

      {/* Print-only: the header and one vehicle per page, laid out from the
          same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
