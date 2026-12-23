'use client'

// Itinerary Builder — plan a trip day by day in this tab: a header for the
// trip's facts, days that hold stops with times, places, links and costs,
// and budget math computed from those costs — per-day totals, the trip
// total, and a by-category breakdown shown beside the plan. One renderer
// draws every day card and feeds every consumer — the live preview, the
// standalone HTML export (zero JavaScript: the trip header, a day contents
// list with anchor links, every day card, the budget, and a footer that says
// the file carries no script) and the print pages all drink from the same
// well, so the plan you look at is the plan you get. Storage is this browser
// only, under one localStorage key; nothing uploads, nothing syncs. The
// neighbors are named: Event Planner holds ONE event's dashboard, Calendar
// Link turns that one event into an .ics, Project Planner sequences work
// tasks with dependencies, and Expense Tracker tracks spend after it happens
// — nothing laid out the days of a trip before it happens, so this tool does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Download, MapPinned, Plus, Printer, Trash2, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface TripMeta {
  title: string
  /** Where you sleep most nights — one line, not an address book. */
  homeBase: string
  /** Free text on purpose: "14–16 November" or "first week of March". */
  dates: string
  /** Free-text note: who is going, what they carry. */
  travelers: string
  /** The symbol printed before every cost — ₹, $, €, CHF. */
  currency: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Five ways a stop's cost sorts. The dot color is constant per category
 *  across the panel, the preview, the export and the printout. */
type CostCategory = 'travel' | 'food' | 'stay' | 'see' | 'other'

/** One stop on one day: a free-text time, a title, a place note, an optional
 *  link (https only, refused with the reason named) and an optional cost. */
interface Stop {
  id: string
  time: string
  title: string
  place: string
  link: string
  /** Kept as typed; parsed by parseCost() at every read. */
  cost: string
  category: CostCategory
}

interface Day {
  id: string
  label: string
  note: string
  stops: Stop[]
}

/** The budget math, computed from the costs and never stored — it is
 *  always re-derived, so the panel cannot disagree with the plan. */
interface Budget {
  dayTotals: number[]
  tripTotal: number
  byCategory: Record<CostCategory, number>
  anyCost: boolean
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-itinerary-v1'
const MAX_DAYS = 21
const MAX_STOPS = 12

const CATEGORIES: ReadonlyArray<{ key: CostCategory; name: string; dot: string }> = [
  { key: 'travel', name: 'Travel', dot: '#8b5e2a' },
  { key: 'food', name: 'Food', dot: '#b45309' },
  { key: 'stay', name: 'Stay', dot: '#86198f' },
  { key: 'see', name: 'See', dot: '#3f6212' },
  { key: 'other', name: 'Other', dot: '#57534e' },
]
const CATEGORY_KEYS: CostCategory[] = CATEGORIES.map((c) => c.key)

// The plan's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the trip, not the skins.
const PLAN_BG = '#fbf7ee'
const PLAN_TEXT = '#241c11'
const PLAN_MUTED = '#6f6455'
const PLAN_ACCENT = '#33604a'
const PLAN_EDGE = 'rgba(36,28,17,.14)'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'itinerary-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'itinerary-print-root'
/** Used when the header's currency field is empty — the number still prints,
 *  just without a symbol. */
const DEFAULT_CURRENCY = '₹'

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

function newStop(): Stop {
  return { id: mkId(), time: '', title: '', place: '', link: '', cost: '', category: 'other' }
}

function newDay(): Day {
  return { id: mkId(), label: '', note: '', stops: [] }
}

function isCostCategory(v: unknown): v is CostCategory {
  return typeof v === 'string' && (CATEGORY_KEYS as readonly string[]).includes(v)
}

/** A cost is one decimal number, 0 or more — no commas, no symbols; the
 *  currency lives in the trip header. Anything else parses to null and the
 *  stop simply shows no cost, with the reason named where it is typed. */
function parseCost(raw: string): number | null {
  const t = raw.trim()
  if (t === '') return null
  const n = Number(t)
  if (!Number.isFinite(n) || n < 0) return null
  return Math.round(n * 100) / 100
}

/** A validated https URL, or null. The renderer refuses anything else with
 *  the reason named where it is typed: javascript: URLs do not belong in a
 *  document, and http pages trip browser warnings. */
function httpsUrl(raw: string): string | null {
  const t = raw.trim()
  if (t === '') return null
  try {
    const u = new URL(t)
    return u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}

/** Money as it prints everywhere: the symbol the header names, then the
 *  number grouped the same way in the panel and the export — en-US digits
 *  on purpose, so the file does not change shape across machines. */
function money(n: number, symbol: string): string {
  return `${symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

function budgetFor(days: Day[]): Budget {
  const dayTotals = days.map((d) => Math.round(d.stops.reduce((sum, s) => sum + (parseCost(s.cost) ?? 0), 0) * 100) / 100)
  const byCategory: Record<CostCategory, number> = { travel: 0, food: 0, stay: 0, see: 0, other: 0 }
  for (const d of days) {
    for (const s of d.stops) {
      const c = parseCost(s.cost)
      if (c !== null) byCategory[s.category] += c
    }
  }
  for (const key of CATEGORY_KEYS) byCategory[key] = Math.round(byCategory[key] * 100) / 100
  const tripTotal = Math.round(dayTotals.reduce((a, b) => a + b, 0) * 100) / 100
  return { dayTotals, tripTotal, byCategory, anyCost: tripTotal > 0 }
}

function dayName(d: Day, index: number): string {
  return d.label.trim() || `Day ${index + 1}`
}

// ---------- the renderer: one renderer, every consumer ----------
// planCss(), stopMarkup(), dayCardMarkup(), headerMarkup(), contentsMarkup()
// and budgetMarkup() are the single source for what this plan is. The live
// preview, the exported document and the print pages all render their
// output, so nothing about a day card is ever implemented twice and the
// panel cannot drift from the file.

function planCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${PLAN_BG};color:${PLAN_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.it-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${PLAN_BG}}`,
    `${prefix}.it-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.it-cover,.it-day{margin:0}`,
    `${prefix}.it-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}${prefix}.it-rule{width:4rem;height:3px;border-radius:999px;background:${PLAN_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.it-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.it-meta-line strong{color:${PLAN_TEXT};font-weight:600}`,
    `${prefix}.it-toc-wrap{margin:0;padding-top:1.2rem;border-top:1px solid ${PLAN_EDGE}}${prefix}.it-toc-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700}`,
    `${prefix}.it-toc{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.5rem}${prefix}.it-toc a{display:flex;gap:.75rem;align-items:baseline;color:${PLAN_TEXT};text-decoration:none;font-size:.98rem}`,
    `${prefix}.it-toc a:hover .it-toc-name{text-decoration:underline;text-underline-offset:3px}${prefix}.it-toc-num{color:${PLAN_ACCENT};font-variant-numeric:tabular-nums;min-width:1.8rem;font-size:.82rem}${prefix}.it-toc-name{overflow-wrap:anywhere}`,
    `${prefix}.it-day-num{margin:0 0 .25rem;font-size:.72rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.it-day-label{margin:0;font-size:1.5rem;line-height:1.25;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.it-day-note{margin:.2rem 0 1.2rem;font-size:.95rem;font-style:italic;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.it-stops{margin:0;padding:0;list-style:none}`,
    `${prefix}.it-stop{position:relative;margin:0 0 1.05rem;padding:0 0 .35rem 1.6rem;border-left:2px solid ${PLAN_EDGE}}${prefix}.it-stop:last-child{border-left-color:transparent}`,
    `${prefix}.it-dot{position:absolute;left:-.46rem;top:.3rem;width:.72rem;height:.72rem;border-radius:999px;box-shadow:0 0 0 3px ${PLAN_BG}}${prefix}.it-stop-head{display:flex;align-items:baseline;gap:.7rem}`,
    `${prefix}.it-stop-time{margin:0;flex:0 0 auto;min-width:3rem;font-family:${MONO_STACK};font-size:.82rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.it-stop-title{margin:0;font-size:1.03rem;font-weight:600;overflow-wrap:anywhere}${prefix}.it-stop-cost{margin:0 0 0 auto;flex:0 0 auto;font-size:.88rem;font-variant-numeric:tabular-nums;white-space:nowrap}${prefix}.it-stop-cat{color:${PLAN_MUTED};font-size:.8rem}`,
    `${prefix}.it-stop-place{margin:.2rem 0 0;font-size:.92rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.it-stop-link{margin:.3rem 0 0;font-size:.85rem;overflow-wrap:anywhere}`,
    `${prefix}.it-stop-link a{color:${PLAN_ACCENT};text-decoration:none}${prefix}.it-stop-link a:hover{text-decoration:underline;text-underline-offset:3px}`,
    `${prefix}.it-day-empty{margin:.3rem 0 0;font-size:.92rem;color:${PLAN_MUTED};font-style:italic}${prefix}.it-day-total{margin:1.2rem 0 0;padding-top:.7rem;border-top:1px dashed rgba(36,28,17,.22);text-align:right;font-size:.9rem;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.it-budget-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700}${prefix}.it-btable{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.it-btable th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.it-btable td{padding:.38rem .55rem;border-bottom:1px solid ${PLAN_EDGE};overflow-wrap:anywhere}${prefix}.it-btable th.num,.it-btable td.num{text-align:right;font-variant-numeric:tabular-nums}`,
    `${prefix}.it-btable tfoot td{font-weight:700;border-bottom:none;border-top:2px solid rgba(36,28,17,.25)}${prefix}.it-bcat-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.5rem}`,
    `${prefix}.it-budget-note{margin:.2rem 0 0;font-size:.82rem;color:${PLAN_MUTED};font-style:italic}${prefix}.it-contact{margin:0 0 1rem;font-size:.9rem;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.it-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${PLAN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${PLAN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The markup for ONE stop: the category dot, the free-text time when it is
 *  typed, the title, the place note, the cost with its category named, and
 *  the link as a plain anchor — only after https validation. */
function stopMarkup(stop: Stop, n: number, currency: string): string {
  const cat = CATEGORIES.find((c) => c.key === stop.category) ?? CATEGORIES[4]
  const cost = parseCost(stop.cost)
  const time = stop.time.trim()
  const title = stop.title.trim() || `Stop ${n}`
  const place = stop.place.trim()
  const link = httpsUrl(stop.link)
  const head = [
    time ? `<p class="it-stop-time">${escapeHtml(time)}</p>` : '',
    `<p class="it-stop-title">${escapeHtml(title)}</p>`,
    cost !== null ? `<p class="it-stop-cost">${escapeHtml(money(cost, currency))}<span class="it-stop-cat"> · ${cat.name.toLowerCase()}</span></p>` : '',
    place ? `<p class="it-stop-place">${escapeHtml(place)}</p>` : '',
    link ? `<p class="it-stop-link"><a href="${escapeHtml(link)}" rel="noopener noreferrer" target="_blank">${escapeHtml(link)}</a></p>` : '',
  ].filter((l) => l !== '').join('\n')
  return ['<li class="it-stop">', `<span class="it-dot" style="background:${cat.dot}" aria-hidden="true"></span>`, `<div class="it-stop-head">${head}</div>`, '</li>'].join('\n')
}

/** The markup for ONE day card: the day's number, its label, the note, the
 *  stop timeline, and the day total only when the day carries costs — a day
 *  with no costs simply shows no cost. */
function dayCardMarkup(day: Day, index: number, total: number, currency: string, dayTotal: number): string {
  const note = day.note.trim()
  const stops =
    day.stops.length > 0
      ? `<ol class="it-stops">${day.stops.map((s, i) => stopMarkup(s, i + 1, currency)).join('\n')}</ol>`
      : '<p class="it-day-empty">No stops yet — the day is still open.</p>'
  return [
    `<section class="it-day" id="it-day-${index + 1}">`,
    `<p class="it-day-num">Day ${index + 1} of ${total}</p>`,
    `<h2 class="it-day-label">${escapeHtml(dayName(day, index))}</h2>`,
    note ? `<p class="it-day-note">${escapeHtml(note)}</p>` : '',
    stops,
    dayTotal > 0 ? `<p class="it-day-total">Day total ${escapeHtml(money(dayTotal, currency))}</p>` : '',
    '</section>',
  ].filter((l) => l !== '').join('\n')
}

function headerMarkup(meta: TripMeta, totalDays: number): string {
  const title = meta.title.trim() || 'Untitled trip'
  const home = meta.homeBase.trim()
  const dates = meta.dates.trim()
  const travelers = meta.travelers.trim()
  return [
    `<header class="it-cover"><p class="it-kicker">Trip plan · ${totalDays} ${totalDays === 1 ? 'day' : 'days'}</p><h1 class="it-cover-title">${escapeHtml(title)}</h1><div class="it-rule" aria-hidden="true"></div>`,
    home ? `<p class="it-meta-line"><strong>Home base</strong> ${escapeHtml(home)}</p>` : '',
    dates ? `<p class="it-meta-line"><strong>Dates</strong> ${escapeHtml(dates)}</p>` : '',
    travelers ? `<p class="it-meta-line"><strong>Travelers</strong> ${escapeHtml(travelers)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The day contents list: anchor links built from your own day labels. */
function contentsMarkup(days: Day[]): string {
  const rows = days
    .map((d, i) => `<li><a href="#it-day-${i + 1}"><span class="it-toc-num">${i + 1}</span><span class="it-toc-name">${escapeHtml(dayName(d, i))}</span></a></li>`)
    .join('\n')
  return ['<nav class="it-toc-wrap" aria-label="Day contents">', '<h2 class="it-toc-title">The days</h2>', `<ul class="it-toc">${rows}</ul>`, '</nav>'].join('\n')
}

function budgetMarkup(budget: Budget, days: Day[], currency: string): string {
  const dayRows = days
    .map((d, i) => {
      const t = budget.dayTotals[i] ?? 0
      return `<tr><td>${escapeHtml(dayName(d, i))}</td><td class="num">${t > 0 ? escapeHtml(money(t, currency)) : '—'}</td></tr>`
    })
    .join('\n')
  const catRows = CATEGORIES.map((c) => `<tr><td><span class="it-bcat-dot" style="background:${c.dot}" aria-hidden="true"></span>${c.name.toLowerCase()}</td><td class="num">${budget.byCategory[c.key] > 0 ? escapeHtml(money(budget.byCategory[c.key], currency)) : '—'}</td></tr>`).join('\n')
  return [
    '<section class="it-budget" id="it-budget">',
    '<h2 class="it-budget-title">The budget</h2>',
    '<table class="it-btable"><thead><tr><th scope="col">Day</th><th scope="col" class="num">Planned</th></tr></thead>',
    `<tbody>${dayRows}</tbody>`,
    `<tfoot><tr><td>Trip total</td><td class="num">${escapeHtml(money(budget.tripTotal, currency))}</td></tr></tfoot></table>`,
    '<table class="it-btable"><thead><tr><th scope="col">Category</th><th scope="col" class="num">Planned</th></tr></thead>',
    `<tbody>${catRows}</tbody></table>`,
    '<p class="it-budget-note">Self-reported numbers in one currency; the math is addition, nothing more.</p>',
    '</section>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the trip header, the
// day contents, every day card, the budget by day and by category — and zero
// JavaScript, because a trip plan's navigation is links, which is what
// anchors were for. The footer says so, plainly.
function buildTripDocument(meta: TripMeta, days: Day[], budget: Budget): string {
  const cur = meta.currency.trim() || DEFAULT_CURRENCY
  const title = escapeHtml(meta.title.trim() || 'Trip plan')
  const pages = [
    `<div class="it-page">${headerMarkup(meta, days.length)}${contentsMarkup(days)}</div>`,
    ...days.map((d, i) => `<div class="it-page">${dayCardMarkup(d, i, days.length, cur, budget.dayTotals[i] ?? 0)}</div>`),
    `<div class="it-page">${budgetMarkup(budget, days, cur)}</div>`,
  ].join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.it-root{max-width:44rem;width:100%}',
    planCss('.it-root', '.it-root '),
    '</style></head><body><main class="it-root">',
    pages,
    contact ? `<p class="it-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="it-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Itinerary Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the lists to their caps, and fall back to the sample — a
 *  corrupt or half-written key never becomes a broken page. */
function loadStored(): { meta: TripMeta; days: Day[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.days)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const days: Day[] = (e.days as unknown[])
      .filter(isObj)
      .slice(0, MAX_DAYS)
      .map((r) => {
        const stops: Stop[] = (Array.isArray(r.stops) ? (r.stops as unknown[]) : [])
          .filter(isObj)
          .slice(0, MAX_STOPS)
          .map((s) => ({
            id: str(s.id) || mkId(),
            time: str(s.time).slice(0, 24),
            title: str(s.title).slice(0, 160),
            place: str(s.place).slice(0, 220),
            link: str(s.link).slice(0, 400),
            cost: str(s.cost).slice(0, 16),
            category: isCostCategory(s.category) ? s.category : 'other',
          }))
        return { id: str(r.id) || mkId(), label: str(r.label).slice(0, 160), note: str(r.note).slice(0, 400), stops }
      })
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        homeBase: str(m.homeBase).slice(0, 120),
        dates: str(m.dates).slice(0, 120),
        travelers: str(m.travelers).slice(0, 120),
        currency: str(m.currency).slice(0, 4),
        footer: str(m.footer).slice(0, 160),
      },
      days,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  planCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the day
// contents, one day per page and the budget — the browser's own dialog
// turns that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.it-print-page{page-break-after:always}',
  '.it-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  planCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// A three-day Jaipur sample whose content doubles as the tool's own
// documentation: every field — free-text times, a validated link, costs in
// all five categories, days with no costs — is exercised before a word is
// typed.
function sampleTrip(): { meta: TripMeta; days: Day[] } {
  const meta: TripMeta = {
    title: 'Jaipur, three days on foot and by rickshaw',
    homeBase: 'A homestay inside the old city',
    dates: '14–16 November',
    travelers: 'Two adults, one small bag each',
    currency: '₹',
    footer: 'Plans change — check the group chat before you set out.',
  }
  const days: Day[] = [
    {
      ...newDay(),
      label: 'Day 1 — the pink city on foot',
      note: 'Everything today fits inside the old city walls; no rickshaw until dinner. Times are typed free — 09:30 here, \u201Cmid-morning\u201D there, both fine.',
      stops: [
        { ...newStop(), time: '09:30', title: 'Hawa Mahal', place: 'Photo stop first, before the crowds thicken.', cost: '50', category: 'see' },
        { ...newStop(), time: '11:00', title: 'Johari Bazaar walk', place: 'The jewellers\u2019 lane. Bargain gently, walk away twice.', category: 'see' },
        { ...newStop(), time: '13:00', title: 'Lunch at LMB', place: 'The 1727 sweet shop; thali, no more.', cost: '600', category: 'food' },
        { ...newStop(), time: '16:00', title: 'City Palace', place: 'Tickets at the gate; the armoury wing is the quiet one.', cost: '300', category: 'see' },
        { ...newStop(), time: '18:30', title: 'Chai at Gulab', place: 'Steam, brass kettles, no seats worth keeping.', cost: '40', category: 'food' },
      ],
    },
    {
      ...newDay(),
      label: 'Day 2 — the fort and the walk down',
      note: 'Costs feed the budget beside the plan; leave one blank and the stop simply shows none. Links render only when they validate as https.',
      stops: [
        { ...newStop(), time: '07:30', title: 'Amber Fort', place: 'Reach it before the bus tours do.', cost: '200', category: 'see', link: 'https://en.wikipedia.org/wiki/Amber_Fort' },
        { ...newStop(), time: '10:30', title: 'Panna Meena ka Kund', place: 'The criss-cross steps; photograph, do not climb.', category: 'see' },
        { ...newStop(), time: '12:30', title: 'Lunch near Jal Mahal', place: 'Whatever the highway dhaba is serving.', cost: '450', category: 'food' },
        { ...newStop(), time: '16:00', title: 'Hotel, second night', place: 'Pay the balance on arrival.', cost: '2200', category: 'stay' },
        { ...newStop(), time: '19:30', title: 'Dinner at Tapri', place: 'Rooftop, train-station view, strong ginger tea.', cost: '700', category: 'food' },
      ],
    },
    {
      ...newDay(),
      label: 'Day 3 — markets and the way home',
      note: 'The last day holds the awkward hours: shopping, packing, the airport run. Reorder days and stops with the arrows; duplicate a day to clone it.',
      stops: [
        { ...newStop(), time: '09:00', title: 'Bapu Bazaar', place: 'Mojris and bandhani; the bags must still close.', category: 'see' },
        { ...newStop(), time: '12:30', title: 'Kachori lunch', place: 'Standing room only, worth it.', cost: '120', category: 'food' },
        { ...newStop(), time: '14:00', title: 'Postcards and stamps', place: 'The little post office near the bazaar gate.', cost: '90', category: 'other' },
        { ...newStop(), time: '15:30', title: 'Rickshaw to the airport', place: 'Agree the fare before you sit.', cost: '350', category: 'travel' },
      ],
    },
  ]
  return { meta, days }
}

// ---------- small JSX economy helpers ----------
// The labeled fields and the quiet icon actions repeat a lot; these keep the
// file inside its house line budget without hiding any behavior.

function TextField({ id, label, hint, value, onChange, placeholder, max }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder: string; max: number }) {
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

export function ItineraryTool() {
  // Defaults on both server and client for the first render; the stored trip
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<TripMeta>({ title: '', homeBase: '', dates: '', travelers: '', currency: '', footer: '' })
  const [days, setDays] = useState<Day[]>([])
  const [selectedDayId, setSelectedDayId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty trip.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, days }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, days, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a trip is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.days.length > 0) {
        setMeta(stored.meta)
        setDays(stored.days)
        setSelectedDayId(stored.days[0]?.id ?? null)
      } else {
        const sample = sampleTrip()
        setMeta(sample.meta)
        setDays(sample.days)
        setSelectedDayId(sample.days[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const budget = useMemo(() => budgetFor(days), [days])
  const currency = meta.currency.trim() || DEFAULT_CURRENCY

  const currentIdx = Math.max(0, days.findIndex((d) => d.id === selectedDayId))
  const current = days[currentIdx] ?? null

  const updateMeta = (patch: Partial<TripMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updateDay = (id: string, patch: Partial<Pick<Day, 'label' | 'note'>>) =>
    setDays((cur) => cur.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  const moveDay = (id: string, dir: -1 | 1) => {
    setDays((cur) => {
      const idx = cur.findIndex((d) => d.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const duplicateDay = (id: string) => {
    const idx = days.findIndex((d) => d.id === id)
    if (idx < 0) return
    if (days.length >= MAX_DAYS) {
      toast.error(`${MAX_DAYS} days is the cap — a trip that long wants two files anyway`)
      return
    }
    const src = days[idx]
    const copy: Day = { id: mkId(), label: src.label, note: src.note, stops: src.stops.map((s) => ({ ...s, id: mkId() })) }
    const next = [...days]
    next.splice(idx + 1, 0, copy)
    setDays(next)
    setSelectedDayId(copy.id)
  }

  const removeDay = (id: string) => {
    const idx = days.findIndex((d) => d.id === id)
    if (idx < 0) return
    const next = days.filter((d) => d.id !== id)
    setDays(next)
    setSelectedDayId(next[Math.min(idx, next.length - 1)]?.id ?? null)
  }

  const addDay = () => {
    if (days.length >= MAX_DAYS) {
      toast.error(`${MAX_DAYS} days is the cap — a trip that long wants two files anyway`)
      return
    }
    const d = newDay()
    setDays([...days, d])
    setSelectedDayId(d.id)
  }

  const addStop = (dayId: string) => {
    const day = days.find((d) => d.id === dayId)
    if (!day) return
    if (day.stops.length >= MAX_STOPS) {
      toast.error(`${MAX_STOPS} stops is the cap for a day — split a long day into two`)
      return
    }
    setDays((cur) => cur.map((d) => (d.id === dayId ? { ...d, stops: [...d.stops, newStop()] } : d)))
  }

  const updateStop = (dayId: string, stopId: string, patch: Partial<Omit<Stop, 'id'>>) =>
    setDays((cur) => cur.map((d) => (d.id === dayId ? { ...d, stops: d.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)) } : d)))

  const moveStop = (dayId: string, stopId: string, dir: -1 | 1) => {
    setDays((cur) =>
      cur.map((d) => {
        if (d.id !== dayId) return d
        const idx = d.stops.findIndex((s) => s.id === stopId)
        const to = idx + dir
        if (idx < 0 || to < 0 || to >= d.stops.length) return d
        const stops = [...d.stops]
        ;[stops[idx], stops[to]] = [stops[to], stops[idx]]
        return { ...d, stops }
      }),
    )
  }

  const removeStop = (dayId: string, stopId: string) =>
    setDays((cur) => cur.map((d) => (d.id === dayId ? { ...d, stops: d.stops.filter((s) => s.id !== stopId) } : d)))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', homeBase: '', dates: '', travelers: '', currency: '', footer: '' })
    setDays([])
    setSelectedDayId(null)
  }

  const loadSample = () => {
    const sample = sampleTrip()
    setMeta(sample.meta)
    setDays(sample.days)
    setSelectedDayId(sample.days[0]?.id ?? null)
  }

  // One renderer, two consumers: the preview injects the same header, day
  // and budget markup the export writes, and the export writes the very
  // same functions' output into the standalone document.
  const previewMarkup = useMemo(() => {
    if (days.length === 0) return ''
    return [
      `<div class="it-page">${headerMarkup(meta, days.length)}${contentsMarkup(days)}</div>`,
      ...days.map((d, i) => `<div class="it-page">${dayCardMarkup(d, i, days.length, currency, budget.dayTotals[i] ?? 0)}</div>`),
      `<div class="it-page">${budgetMarkup(budget, days, currency)}</div>`,
    ].join('\n')
  }, [meta, days, budget, currency])

  const exportHtml = useMemo(() => (days.length > 0 ? buildTripDocument(meta, days, budget) : ''), [meta, days, budget])

  const hasDays = days.length > 0
  const atDayCap = days.length >= MAX_DAYS
  const totalStops = days.reduce((n, d) => n + d.stops.length, 0)

  const downloadHtml = () => {
    if (!hasDays) return
    try {
      const name = meta.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'trip-plan'
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasDays) return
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
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
            <MapPinned className="size-4" aria-hidden="true" /> Load the sample trip
          </Button>
          {hasDays && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {days.length} {days.length === 1 ? 'day' : 'days'} &middot; {totalStops} {totalStops === 1 ? 'stop' : 'stops'}
              {budget.anyCost ? ` · ${money(budget.tripTotal, currency)} planned` : ' · no costs yet'}
            </p>
          )}
        </div>
        {hasDays && (
          <TwoStepClear
            question="Delete every day, stop and the stored trip from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="itinerary-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. minmax(0,1fr) respects the track. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="itinerary-trip-meta">
            <p className="text-xs font-medium text-muted-foreground">The trip header</p>
            <div className="mt-3 space-y-3">
              <TextField id="it-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="Jaipur, three days on foot" max={160} />
              <TextField id="it-f-home" label="Home base" value={meta.homeBase} onChange={(v) => updateMeta({ homeBase: v })} placeholder="Where you sleep most nights" max={120} />
              <TextField id="it-f-dates" label="Dates (free text)" hint="No calendar picker on purpose: you type exactly what you mean, and the plan prints it as typed." value={meta.dates} onChange={(v) => updateMeta({ dates: v })} placeholder="14–16 November, or first week of March" max={120} />
              <TextField id="it-f-travelers" label="Travelers" value={meta.travelers} onChange={(v) => updateMeta({ travelers: v })} placeholder="Two adults, one small bag each" max={120} />
              {/* One column below 480px: two side-by-side inputs have an
                  intrinsic min width the card cannot shrink below on a phone. */}
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="it-f-currency" label="Currency symbol" hint="Printed before every cost." value={meta.currency} onChange={(v) => updateMeta({ currency: v })} placeholder="₹" max={4} />
                <TextField id="it-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Questions? Message the group chat" max={160} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="itinerary-days">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The days</p>
              <p className="text-xs tabular-nums text-muted-foreground">{days.length} of {MAX_DAYS}</p>
            </div>
            {hasDays ? (
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {days.map((d, i) => {
                  const selected = d.id === selectedDayId
                  const dayTotal = budget.dayTotals[i] ?? 0
                  return (
                    <div key={d.id} className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <button type="button" onClick={() => setSelectedDayId(d.id)} aria-current={selected ? 'true' : undefined} aria-label={`Go to day ${i + 1}: ${dayName(d, i)}`} className="min-w-0 flex-1 rounded-md text-left">
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{i + 1}</span>
                          <span className="mt-0.5 block truncate text-sm">{dayName(d, i)}</span>
                          <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
                            {d.stops.length} {d.stops.length === 1 ? 'stop' : 'stops'}{dayTotal > 0 ? ` · ${money(dayTotal, currency)}` : ' · no costs yet'}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move day ${i + 1} up`} disabled={i === 0} onClick={() => moveDay(d.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move day ${i + 1} down`} disabled={i === days.length - 1} onClick={() => moveDay(d.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Duplicate day ${i + 1}`} disabled={atDayCap} onClick={() => duplicateDay(d.id)}><Copy className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete day ${i + 1}`} onClick={() => removeDay(d.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No days yet. Add one below, or load the sample trip to see the shape.</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addDay} disabled={atDayCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a day
              </Button>
            </div>
            {atDayCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_DAYS} days is the cap; a trip that long wants two files anyway.</p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_DAYS} days. Rows reorder, duplicate and delete; the selected day edits below.</p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="itinerary-day-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Day {currentIdx + 1} of {days.length}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{current.stops.length} of {MAX_STOPS} stops</p>
              </div>
              <div className="mt-3 space-y-3">
                <TextField id="it-f-day-label" label="Day label" value={current.label} onChange={(v) => updateDay(current.id, { label: v })} placeholder="Day 1 — old town on foot" max={160} />
                <div>
                  <Label htmlFor="it-f-day-note">Short note (optional)</Label>
                  <Textarea id="it-f-day-note" value={current.note} onChange={(e) => updateDay(current.id, { note: e.target.value.slice(0, 400) })} rows={2} placeholder="One line about how this day flows." className="mt-1.5 min-h-16" />
                </div>
                <div className="border-t pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">The stops</p>
                    <p className="text-xs tabular-nums text-muted-foreground">{current.stops.length} of {MAX_STOPS}</p>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">Time is free text — 09:30 or &ldquo;mid-morning&rdquo;, whatever you&rsquo;d actually say. No picker, on purpose.</p>
                  {current.stops.length > 0 ? (
                    <div className="mt-3 space-y-3">
                      {current.stops.map((s, i) => {
                        const costOk = parseCost(s.cost) !== null
                        const linkOk = httpsUrl(s.link) !== null
                        return (
                          <div key={s.id} className="rounded-lg border bg-background p-2.5">
                            <div className="flex items-center justify-between gap-1.5">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Stop {i + 1}</p>
                              <div className="flex items-center gap-0.5">
                                <IconAction label={`Move stop ${i + 1} up`} disabled={i === 0} onClick={() => moveStop(current.id, s.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                                <IconAction label={`Move stop ${i + 1} down`} disabled={i === current.stops.length - 1} onClick={() => moveStop(current.id, s.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                                <IconAction label={`Delete stop ${i + 1}`} onClick={() => removeStop(current.id, s.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                              </div>
                            </div>
                            <div className="mt-2 flex gap-2">
                              <Input value={s.time} onChange={(e) => updateStop(current.id, s.id, { time: e.target.value })} placeholder="09:30" maxLength={24} aria-label={`Time for stop ${i + 1}`} className="w-24 shrink-0 font-mono text-xs" />
                              <Input value={s.title} onChange={(e) => updateStop(current.id, s.id, { title: e.target.value })} placeholder="What you do there" maxLength={160} aria-label={`Title for stop ${i + 1}`} className="min-w-0 flex-1" />
                            </div>
                            <Input value={s.place} onChange={(e) => updateStop(current.id, s.id, { place: e.target.value })} placeholder="Place note — crossing, floor, landmark" maxLength={220} aria-label={`Place note for stop ${i + 1}`} className="mt-2 text-xs" />
                            <div className="mt-2 flex flex-wrap gap-2">
                              <Input value={s.cost} onChange={(e) => updateStop(current.id, s.id, { cost: e.target.value })} placeholder="Cost" maxLength={16} inputMode="decimal" aria-label={`Cost for stop ${i + 1}`} className="w-28 shrink-0 font-mono text-xs tabular-nums" />
                              <select value={s.category} onChange={(e) => updateStop(current.id, s.id, { category: e.target.value as CostCategory })} aria-label={`Cost category for stop ${i + 1}`} className={SELECT_CLS}>
                                {CATEGORIES.map((c) => (<option key={c.key} value={c.key}>{c.name}</option>))}
                              </select>
                              <Input value={s.link} onChange={(e) => updateStop(current.id, s.id, { link: e.target.value })} placeholder="https://… (optional)" maxLength={400} aria-label={`Link for stop ${i + 1}`} className="min-w-40 flex-1 font-mono text-xs" />
                            </div>
                            {s.cost.trim() !== '' && !costOk && (
                              <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                                Not a number 0 or more — this stop shows no cost until it is. One plain number, no commas, no symbols; the currency sits in the header.
                              </p>
                            )}
                            {s.link.trim() !== '' && !linkOk && (
                              <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                                Not an https link — the stop will carry none. javascript: URLs do not belong in a document, and http pages trip browser warnings.
                              </p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-muted-foreground">No stops yet. Add one below — a stop is a time, a title, a place note, and a cost if you know one.</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => addStop(current.id)} disabled={current.stops.length >= MAX_STOPS}>
                      <Plus className="size-4" aria-hidden="true" /> Add a stop
                    </Button>
                  </div>
                  {current.stops.length >= MAX_STOPS && (
                    <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_STOPS} stops is the cap for a day; split a long day into two.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The plan preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="itinerary-preview">
              {hasDays ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <MapPinned className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No days yet. Add one, or load the sample trip.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes, trip header to budget table.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="itinerary-budget">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Wallet className="size-3.5" aria-hidden="true" /> The budget</p>
              <p className="text-xs text-muted-foreground">computed live from the costs</p>
            </div>
            {budget.anyCost ? (
              <>
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground">Trip total</p>
                  <p className="text-2xl font-bold tabular-nums">{money(budget.tripTotal, currency)}</p>
                </div>
                <div className="mt-3 max-h-44 space-y-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {days.map((d, i) => (
                    <p key={d.id} className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">{dayName(d, i)}</span>
                      <span className="tabular-nums">{(budget.dayTotals[i] ?? 0) > 0 ? money(budget.dayTotals[i] ?? 0, currency) : '—'}</span>
                    </p>
                  ))}
                </div>
                <div className="mt-3 border-t pt-3">
                  {CATEGORIES.map((c) => (
                    <p key={c.key} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                      <span className="flex min-w-0 items-baseline gap-1.5">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: c.dot }} aria-hidden="true" />
                        <span className="text-muted-foreground">{c.name.toLowerCase()}</span>
                      </span>
                      <span className="tabular-nums">{budget.byCategory[c.key] > 0 ? money(budget.byCategory[c.key], currency) : '—'}</span>
                    </p>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No costs yet — add amounts to stops and the math appears here. Days with no costs simply show no cost.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Self-reported numbers in one currency — no conversion, no live prices. The math is addition, honestly.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="itinerary-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasDays}>
                <Download className="size-4" aria-hidden="true" /> Download the plan
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasDays} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the trip header, a day contents list with anchor links, every day card, the budget by day and by category, and a
              footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="itinerary-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasDays}>
                <Printer className="size-4" aria-hidden="true" /> Print the plan
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the contents, one day per page and the budget table; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_DAYS} days and {MAX_STOPS} stops per day are the caps, each named where it binds; times are free text, not validated clock times — the
        plan shows exactly what you type; costs are self-reported numbers in one currency, no conversion and no live prices; links render only when they validate as
        https, because javascript: URLs do not belong in a document; and the trip persists under {STORAGE_KEY} in this browser only, one browser, no account, no sync.
        The neighbors are named: Event Planner runs the day of one event, Calendar Link hands that event its .ics, Project Planner sequences work tasks with
        dependencies, and Expense Tracker keeps score after the money is spent &mdash; this one lays out the days before they happen, and nothing here touches the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the trip is planned, budgeted and exported locally, and the only thing stored is the trip itself in this browser under one localStorage key." />

      {/* Print-only: header, contents, one day per page and the budget, laid
          out from the same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasDays && (
          <>
            <div className="it-print-page" dangerouslySetInnerHTML={{ __html: `${headerMarkup(meta, days.length)}${contentsMarkup(days)}` }} />
            {days.map((d, i) => (
              <div key={d.id} className="it-print-page" dangerouslySetInnerHTML={{ __html: dayCardMarkup(d, i, days.length, currency, budget.dayTotals[i] ?? 0) }} />
            ))}
            <div className="it-print-page" dangerouslySetInnerHTML={{ __html: budgetMarkup(budget, days, currency) }} />
          </>
        )}
      </div>
    </div>
  )
}
