'use client'

// Subscription Tracker — every recurring charge in one list, in this tab: a
// header naming what recurs in the house, and up to forty subscriptions, each
// with an amount as plain-number text ("₹1,499", "$1,499.50" and "1 499" all
// parse — currency symbols, thousands commas and spaces strip away, while
// "1.499,50" refuses politely and counts as written, never read as 1.499, and
// "varies — winter months" stays verbatim, flagged amber, never summed), a
// fixed cycle — weekly, monthly, quarterly, yearly — a next renewal as free
// text ("2026-03-01" and "March 3" parse into the watchlist; "renews when the
// promo ends" stays verbatim, counted as written), a category as free text
// hashed to a stable warm color dot, and an active / cancelled toggle —
// cancelled rows stay listed, sit out of every total, and the toast says so.
// The math is honest and stated on the page: monthly as-is, quarterly ÷ 3,
// yearly ÷ 12, weekly × 52 ÷ 12 — the calendar has 52 weeks, not 48; four is
// a rounding lie — and the yearly equivalent is the monthly one times twelve.
// Totals count parsed amounts only; the as-written rows are named in an amber
// banner, counted, never estimated. The renewal watchlist highlights rows due
// within the next thirty days, sorted by date — a highlight section, never an
// auto-reorder of your rows. One renderer draws the list and feeds every
// consumer — the live preview, the standalone HTML export (zero JavaScript:
// the header, the totals band, the active table with due-soon flags, the
// cancelled section, and a footer that says the file carries no script) and
// the print pages all drink from the same well, so the list you look at is
// the list you get. Storage is this browser only, under one localStorage key;
// nothing uploads, nothing syncs. The neighbors are named: Expense Tracker
// scores money after it is spent, Payment Reminder Generator writes one
// letter, Bill Split splits one bill, Loan & Interest computes one loan —
// nothing watched the recurring charges, so this does. And the page says
// plainly what it is not: the totals are arithmetic over what you typed,
// never a judgment — whether a subscription is worth keeping is your call,
// never the page's.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, CalendarClock, Check, Copy, Download, FileDown, FileUp, Plus, Printer, Trash2, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** What recurs in the house: a free-text title and the optional footer
 *  contact line carried onto the export, over the list itself. */
interface TrackerState {
  title: string
  footer: string
  subs: Sub[]
}

/** One recurring charge. Amount and renewal are raw text on purpose — what
 *  parses feeds the math and the watchlist; what doesn't stays verbatim. */
interface Sub {
  id: string
  name: string
  /** Raw text: "₹1,499", "$1,499.50", "1 499", "varies — winter months". */
  amount: string
  cycle: Cycle
  /** Raw text: "2026-03-01", "March 3", "renews when the promo ends". */
  renewal: string
  /** Free text, hashed to a stable warm color dot — same name, same dot. */
  category: string
  /** Cancelled rows stay listed and sit out of every total. */
  cancelled: boolean
}

/** Four cycles, fixed on purpose — the math for each is stated, not magic. */
type Cycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly'

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-subscriptions-v1'
const MAX_SUBS = 40
const WATCH_DAYS = 30
const WEEKS_PER_YEAR = 52

const CYCLES: ReadonlyArray<{ key: Cycle; name: string }> = [
  { key: 'weekly', name: 'Weekly' },
  { key: 'monthly', name: 'Monthly' },
  { key: 'quarterly', name: 'Quarterly' },
  { key: 'yearly', name: 'Yearly' },
]
const CYCLE_KEYS: Cycle[] = CYCLES.map((c) => c.key)

// The fixed warm palette category names hash into — same name, same dot, on
// the panel, the preview, the export and the printout. No blues, no indigos.
const CATEGORY_PALETTE: ReadonlyArray<string> = ['#a14536', '#33604a', '#8b5e2a', '#7c2d12', '#57534e', '#6b7f3a', '#a86b32', '#8c3b5d']
const DOT_UNFILED = '#a8a29e'

// The list's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the money, not the skins.
const ST_BG = '#fbf7ee'
const ST_TEXT = '#241c11'
const ST_MUTED = '#6f6455'
const ST_ACCENT = '#33604a'
const ST_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'subscription-tracker-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'subscription-tracker-print-root'

// A deterministic date that only ever backs a render with no content — the
// real "today" arrives after mount, with the stored or sample list.
const FALLBACK_TODAY = new Date(2000, 0, 1)

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers: parsing, honestly ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function isCycle(v: unknown): v is Cycle {
  return typeof v === 'string' && (CYCLE_KEYS as readonly string[]).includes(v)
}

function cycleMeta(cycle: Cycle): { key: Cycle; name: string } {
  return CYCLES.find((c) => c.key === cycle) ?? CYCLES[1]
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/**
 * Parse an amount as plain-number text, honestly. Accepted: currency symbols
 * strip away ("₹1,499", "$1,499.50"), thousands commas and single spaces
 * between three-digit groups strip away ("1,499.50", "1 499"). Refused, and
 * counted as written, never guessed: the European decimal comma — "1.499,50"
 * is never read as 1.499 — a bare decimal comma ("499,50"), a range or a
 * negative ("5–10", "-5"), and words ("varies — winter months").
 */
function parseAmount(raw: string): number | null {
  const t = raw.trim()
  if (!t) return null
  if (/[-–—−]/.test(t)) return null
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(t)) return null
  if (/^\d+,\d{1,2}$/.test(t)) return null
  const bare = t.replace(/[^0-9.,\s]/g, '').trim()
  if (!bare) return null
  let body = bare
  if (body.includes(',')) {
    if (!/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(body)) return null
    body = body.replace(/,/g, '')
  }
  if (/\s/.test(body)) {
    if (!/^\d{1,3}( \d{3})+(\.\d+)?$/.test(body)) return null
    body = body.replace(/ /g, '')
  }
  if (!/^\d+(\.\d+)?$/.test(body)) return null
  const n = Number(body)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

/** The monthly-equivalent of one amount, per the stated math. */
function monthlyEquivalent(amount: number, cycle: Cycle): number {
  switch (cycle) {
    case 'weekly':
      return (amount * WEEKS_PER_YEAR) / 12
    case 'monthly':
      return amount
    case 'quarterly':
      return amount / 3
    case 'yearly':
      return amount / 12
  }
}

const MONTH_NAMES: ReadonlyArray<string> = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

/** Full month name or its first three letters, case-insensitive. */
function monthFromName(word: string): number | null {
  const w = word.toLowerCase().replace(/\.$/, '')
  if (w.length < 3) return null
  const idx = MONTH_NAMES.findIndex((m) => m === w || m.slice(0, 3) === w.slice(0, 3))
  return idx >= 0 ? idx : null
}

/** A real calendar date or nothing — overflow ("Feb 30") refuses. */
function buildDate(y: number, monthIdx: number, d: number): Date | null {
  const dt = new Date(y, monthIdx, d)
  if (dt.getFullYear() !== y || dt.getMonth() !== monthIdx || dt.getDate() !== d) return null
  return dt
}

/**
 * Parse a renewal written as free text into a date, honestly. Accepted:
 * "2026-03-01", "March 3", "3 Mar 2026", "March 3rd, 2026". A month and day
 * without a year reads as its next occurrence — this year's, or next year's
 * once it has passed. Anything else — "renews when the promo ends" — returns
 * null and the caller keeps the text verbatim, counted as written.
 */
function parseRenewal(raw: string, today: Date): Date | null {
  const t = raw.trim()
  if (!t) return null
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)
  if (iso) return buildDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const lower = t.toLowerCase()
  const mFirst = /^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?$/.exec(lower)
  const dFirst = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\.?(?:,?\s+(\d{4}))?$/.exec(lower)
  const m = mFirst ?? dFirst
  if (!m) return null
  const monthIdx = monthFromName(mFirst ? m[1] : m[2])
  const day = Number(mFirst ? m[2] : m[1])
  if (monthIdx === null) return null
  const year = m[3] ? Number(m[3]) : null
  if (year !== null) {
    if (year < 1900 || year > 2999) return null
    return buildDate(year, monthIdx, day)
  }
  const thisYear = buildDate(today.getFullYear(), monthIdx, day)
  if (thisYear && thisYear.getTime() >= startOfDay(today).getTime()) return thisYear
  return buildDate(today.getFullYear() + 1, monthIdx, day)
}

function daysUntil(date: Date, today: Date): number {
  return Math.round((startOfDay(date).getTime() - startOfDay(today).getTime()) / 86400000)
}

/** Hash a category name into the fixed warm palette — same name, same dot. */
function categoryDot(category: string): string {
  const key = category.trim().toLowerCase()
  if (!key) return DOT_UNFILED
  let h = 5381
  for (let i = 0; i < key.length; i++) h = ((h * 33) ^ key.charCodeAt(i)) >>> 0
  return CATEGORY_PALETTE[h % CATEGORY_PALETTE.length]
}

// ---------- pure helpers: the math ----------

const MONEY_FMT = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const DATE_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function formatMoney(n: number): string {
  return MONEY_FMT.format(n)
}

function formatDate(d: Date): string {
  return DATE_FMT.format(d)
}

function formatDaysUntil(days: number): string {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `in ${days} days`
}

/** The totals, counted honestly: parsed amounts only, active rows only. */
interface Totals {
  activeCount: number
  cancelledCount: number
  parsedCount: number
  asWritten: number
  monthly: number
  yearly: number
  dueSoon: number
  renewalAsWritten: number
}

function totalsFor(subs: Sub[], today: Date): Totals {
  const t: Totals = { activeCount: 0, cancelledCount: 0, parsedCount: 0, asWritten: 0, monthly: 0, yearly: 0, dueSoon: 0, renewalAsWritten: 0 }
  for (const s of subs) {
    if (s.cancelled) {
      t.cancelledCount += 1
      continue
    }
    t.activeCount += 1
    const amount = s.amount.trim()
    if (amount !== '') {
      const parsed = parseAmount(amount)
      if (parsed === null) {
        t.asWritten += 1
      } else {
        t.parsedCount += 1
        const m = monthlyEquivalent(parsed, s.cycle)
        t.monthly += m
        t.yearly += m * 12
      }
    }
    const renewal = s.renewal.trim()
    if (renewal === '') continue
    const date = parseRenewal(renewal, today)
    if (date === null) {
      t.renewalAsWritten += 1
      continue
    }
    const days = daysUntil(date, today)
    if (days >= 0 && days <= WATCH_DAYS) t.dueSoon += 1
  }
  return t
}

/** One watchlist row: a parsed renewal landing inside the next 30 days. */
interface WatchRow {
  sub: Sub
  /** 1-based position in the person's own row order. */
  at: number
  date: Date
  days: number
  monthly: number | null
}

/** The watchlist: active rows whose renewal parses and lands within the next
 *  WATCH_DAYS of today, sorted by date — a highlight, never a reorder. */
function watchlistFor(subs: Sub[], today: Date): WatchRow[] {
  const rows: WatchRow[] = []
  subs.forEach((s, i) => {
    if (s.cancelled) return
    const renewal = s.renewal.trim()
    if (renewal === '') return
    const date = parseRenewal(renewal, today)
    if (date === null) return
    const days = daysUntil(date, today)
    if (days < 0 || days > WATCH_DAYS) return
    const parsed = parseAmount(s.amount)
    rows.push({ sub: s, at: i + 1, date, days, monthly: parsed !== null ? monthlyEquivalent(parsed, s.cycle) : null })
  })
  rows.sort((a, b) => a.date.getTime() - b.date.getTime())
  return rows
}

/** Duplicate names flag amber, counted, never blocked — extras beyond the
 *  first occurrence are what the banner counts. */
function duplicateInfo(subs: Sub[]): { keys: Set<string>; extraRows: number } {
  const seen = new Map<string, number>()
  for (const s of subs) {
    const key = s.name.trim().toLowerCase()
    if (!key) continue
    seen.set(key, (seen.get(key) ?? 0) + 1)
  }
  const keys = new Set<string>()
  let extra = 0
  for (const [k, n] of seen) {
    if (n > 1) {
      keys.add(k)
      extra += n - 1
    }
  }
  return { keys, extraRows: extra }
}

// ---------- the renderer: one renderer, every consumer ----------
// stCss(), headerMarkup(), totalsMarkup(), activeTableMarkup(),
// cancelledMarkup(), docPages() and buildDocument() are the single source
// for what this list is. The live preview, the exported document and the
// print pages all render their output, so nothing about a row is ever
// implemented twice and the file cannot drift from the panel.

function stCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${ST_BG};color:${ST_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.st-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${ST_BG}}`,
    `${prefix}.st-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${ST_ACCENT}}`,
    `${prefix}.st-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.st-rule{width:4rem;height:3px;border-radius:999px;background:${ST_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.st-section-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${ST_EDGE}}`,
    `${prefix}.st-totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.8rem;margin:0 0 .4rem}`,
    `${prefix}.st-total{border:1px solid ${ST_EDGE};border-radius:.6rem;padding:.7rem .8rem;background:rgba(51,96,74,.05)}`,
    `${prefix}.st-total-label{margin:0 0 .15rem;font-size:.7rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${ST_MUTED}}`,
    `${prefix}.st-total-num{margin:0;font-size:1.45rem;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.st-total-sub{margin:.1rem 0 0;font-size:.78rem;color:${ST_MUTED}}`,
    `${prefix}.st-note{margin:.5rem 0 0;font-size:.85rem;color:${ST_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.st-flag{margin:.6rem 0 0;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.st-table-wrap{overflow-x:auto;margin:0 0 .4rem}`,
    `${prefix}.st-table{width:100%;min-width:33rem;border-collapse:collapse;font-size:.93rem}`,
    `${prefix}.st-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${ST_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.st-table td{padding:.38rem .55rem;border-bottom:1px solid ${ST_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.st-table th.num,.st-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.st-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.45rem;vertical-align:baseline}`,
    `${prefix}.st-chip{display:inline-block;margin-left:.35rem;padding:.05rem .45rem;border-radius:999px;border:1px solid rgba(180,83,9,.5);background:rgba(180,83,9,.1);font-size:.72rem;font-weight:600;color:#9a3412;white-space:nowrap}`,
    `${prefix}.st-written{color:#b45309;font-size:.82rem}`,
    `${prefix}.st-dimcell{color:${ST_MUTED}}`,
    `${prefix}.st-contact{margin:0 0 1rem;font-size:.9rem;color:${ST_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.st-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${ST_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${ST_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(state: TrackerState, totals: Totals): string {
  const title = state.title.trim() || 'What recurs in this house'
  const kicker = [
    'Subscription tracker',
    `${totals.activeCount} active`,
    `${totals.cancelledCount} cancelled`,
    `${totals.parsedCount} parsed ${totals.parsedCount === 1 ? 'amount' : 'amounts'}`,
    totals.asWritten > 0 ? `${totals.asWritten} as written` : '',
    totals.dueSoon > 0 ? `${totals.dueSoon} due soon` : '',
  ].filter((b) => b !== '').join(' · ')
  return `<header class="st-cover"><p class="st-kicker">${escapeHtml(kicker)}</p><h1 class="st-cover-title">${escapeHtml(title)}</h1><div class="st-rule" aria-hidden="true"></div></header>`
}

function totalsMarkup(totals: Totals): string {
  return [
    '<div class="st-totals">',
    `<div class="st-total"><p class="st-total-label">Monthly-equivalent</p><p class="st-total-num">${formatMoney(totals.monthly)}</p><p class="st-total-sub">${totals.parsedCount} parsed ${totals.parsedCount === 1 ? 'amount' : 'amounts'}, active rows only</p></div>`,
    `<div class="st-total"><p class="st-total-label">Yearly-equivalent</p><p class="st-total-num">${formatMoney(totals.yearly)}</p><p class="st-total-sub">the monthly number × 12</p></div>`,
    `<div class="st-total"><p class="st-total-label">As written</p><p class="st-total-num">${totals.asWritten}</p><p class="st-total-sub">counted, never summed</p></div>`,
    '</div>',
    `<p class="st-note">Monthly math, stated: monthly counts as-is · quarterly ÷ 3 · yearly ÷ 12 · weekly × ${WEEKS_PER_YEAR} ÷ 12 — the calendar has ${WEEKS_PER_YEAR} weeks, not 48; four is a rounding lie.</p>`,
    totals.asWritten > 0 ? `<div class="st-flag">${amountsAsWrittenLine(totals.asWritten)}</div>` : '',
    totals.renewalAsWritten > 0 ? `<div class="st-flag">${renewalsAsWrittenLine(totals.renewalAsWritten)}</div>` : '',
  ].filter((l) => l !== '').join('\n')
}

function activeTableMarkup(subs: Sub[], today: Date): string {
  const active = subs.filter((s) => !s.cancelled)
  if (active.length === 0) return '<p class="st-note">No active rows — everything is cancelled, or the list is empty.</p>'
  const rows = active
    .map((s) => {
      const name = s.name.trim()
      const amount = s.amount.trim()
      const category = s.category.trim()
      const parsed = parseAmount(amount)
      const monthly = parsed !== null ? monthlyEquivalent(parsed, s.cycle) : null
      const renewal = s.renewal.trim()
      const renewalDate = renewal !== '' ? parseRenewal(renewal, today) : null
      const days = renewalDate !== null ? daysUntil(renewalDate, today) : null
      const dueSoon = days !== null && days >= 0 && days <= WATCH_DAYS
      const amountCell = amount
        ? `<span class="st-amount">${escapeHtml(amount)}</span>${parsed === null ? ' <span class="st-written">(as written)</span>' : ''}`
        : '<span class="st-dimcell">no amount</span>'
      const monthlyCell = monthly !== null ? formatMoney(monthly) : amount !== '' ? '<span class="st-written">as written</span>' : '<span class="st-dimcell">—</span>'
      const renewalCell = renewal
        ? [escapeHtml(renewal), renewalDate !== null ? `<span class="st-dimcell">${escapeHtml(formatDate(renewalDate))}</span>` : '<span class="st-written">(as written)</span>', dueSoon ? '<span class="st-chip">due soon</span>' : ''].filter((c) => c !== '').join(' ')
        : '<span class="st-dimcell">—</span>'
      const categoryCell = category !== '' ? `<span class="st-dot" style="background:${categoryDot(s.category)}" aria-hidden="true"></span>${escapeHtml(category)}` : '<span class="st-dimcell">—</span>'
      const nameCell = name !== '' ? escapeHtml(name) : '<span class="st-dimcell">untitled</span>'
      return `<tr><td>${nameCell}</td><td class="num">${amountCell}</td><td>${escapeHtml(cycleMeta(s.cycle).name.toLowerCase())}</td><td class="num">${monthlyCell}</td><td>${renewalCell}</td><td>${categoryCell}</td></tr>`
    })
    .join('\n')
  return [
    '<div class="st-table-wrap"><table class="st-table"><thead><tr><th scope="col">Name</th><th scope="col" class="num">Amount, as typed</th><th scope="col">Cycle</th><th scope="col" class="num">Monthly</th><th scope="col">Renewal, as typed</th><th scope="col">Category</th></tr></thead>',
    `<tbody>${rows}</tbody></table></div>`,
    `<p class="st-note">Monthly: monthly as-is · quarterly ÷ 3 · yearly ÷ 12 · weekly × ${WEEKS_PER_YEAR} ÷ 12 — the calendar has ${WEEKS_PER_YEAR} weeks, not 48; four is a rounding lie. The totals are arithmetic over what you typed — whether a subscription is worth keeping is your call, never the page&#8217;s.</p>`,
  ].join('\n')
}

function cancelledMarkup(subs: Sub[]): string {
  const cancelled = subs.filter((s) => s.cancelled)
  if (cancelled.length === 0) return ''
  const rows = cancelled
    .map((s) => {
      const name = s.name.trim()
      const amount = s.amount.trim()
      const category = s.category.trim()
      const nameCell = name !== '' ? escapeHtml(name) : '<span class="st-dimcell">untitled</span>'
      const amountCell = amount !== '' ? escapeHtml(amount) : '<span class="st-dimcell">—</span>'
      const categoryCell = category !== '' ? `<span class="st-dot" style="background:${categoryDot(s.category)}" aria-hidden="true"></span>${escapeHtml(category)}` : '<span class="st-dimcell">—</span>'
      return `<tr><td>${nameCell}</td><td class="num">${amountCell}</td><td>${escapeHtml(cycleMeta(s.cycle).name.toLowerCase())}</td><td>${categoryCell}</td></tr>`
    })
    .join('\n')
  return [
    `<p class="st-note">${cancelled.length} ${cancelled.length === 1 ? 'row stays' : 'rows stay'} listed, out of every total — marked cancelled, kept for the record.</p>`,
    '<div class="st-table-wrap"><table class="st-table"><thead><tr><th scope="col">Name</th><th scope="col" class="num">Amount, as typed</th><th scope="col">Cycle</th><th scope="col">Category</th></tr></thead>',
    `<tbody>${rows}</tbody></table></div>`,
  ].join('\n')
}

function docPages(state: TrackerState, totals: Totals, today: Date): string[] {
  const pages: string[] = []
  pages.push(`<div class="st-page">${headerMarkup(state, totals)}${totalsMarkup(totals)}</div>`)
  pages.push(`<div class="st-page"><h2 class="st-section-title">The active rows, in your order</h2>${activeTableMarkup(state.subs, today)}</div>`)
  const cancelled = cancelledMarkup(state.subs)
  if (cancelled !== '') pages.push(`<div class="st-page"><h2 class="st-section-title">Marked cancelled — kept, out of the totals</h2>${cancelled}</div>`)
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the
// totals band, the active table, the cancelled rows — and zero JavaScript,
// because a list's navigation is scrolling, which is what pages do without
// script. The footer says so, plainly.
function buildDocument(state: TrackerState, totals: Totals, today: Date): string {
  const title = escapeHtml(state.title.trim() || 'Subscriptions')
  const pages = docPages(state, totals, today).join('\n')
  const contact = state.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.st-root{max-width:46rem;width:100%}',
    stCss('.st-root', '.st-root '),
    '</style></head><body><main class="st-root">',
    pages,
    contact ? `<p class="st-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="st-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Subscription Tracker</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the list to the cap — an unknown cycle becomes "monthly"
 *  and the row stays, because the charge it records still recurs. */
function loadStored(): TrackerState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const subs: Sub[] = (Array.isArray(e.subs) ? (e.subs as unknown[]).filter(isObj) : [])
      .slice(0, MAX_SUBS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        name: str(r.name).slice(0, 80),
        amount: str(r.amount).slice(0, 24),
        cycle: isCycle(r.cycle) ? r.cycle : 'monthly',
        renewal: str(r.renewal).slice(0, 40),
        category: str(r.category).slice(0, 40),
        cancelled: r.cancelled === true,
      }))
    return { title: str(e.title).slice(0, 80), footer: str(e.footer).slice(0, 160), subs }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  stCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header with the
// totals band, the active table and the cancelled rows — the browser's own
// dialog turns that into the PDF, A4 portrait.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.st-print-page{page-break-after:always}',
  '.st-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  stCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A household's list whose content doubles as the tool's own documentation:
// every rule is exercised before a word is typed — a space-grouped "2 499",
// a comma-grouped "4,500", a currency-marked "$14.99", an amount that will
// not parse ("varies — winter months"), a renewal that will not parse
// ("renews when the promo ends"), all four cycles, and one cancelled row
// that stays listed but sits out of every total. Renewal dates are written
// relative to the first visit so the watchlist shows itself on day one.
type SubSeed = Partial<Omit<Sub, 'id'>> & { name: string }

function isoInDays(days: number, from: Date): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function newSub(): Sub {
  return { id: mkId(), name: '', amount: '', cycle: 'monthly', renewal: '', category: '', cancelled: false }
}

function sampleTracker(today: Date): TrackerState {
  const seeds: ReadonlyArray<SubSeed> = [
    { name: 'Streambox — old tier', amount: '649', cycle: 'monthly', renewal: isoInDays(9, today), category: 'Entertainment', cancelled: true },
    { name: 'Cloud locker 200 GB', amount: '2 499', cycle: 'yearly', renewal: isoInDays(130, today), category: 'Storage' },
    { name: 'Gym — the one by the station', amount: '4,500', cycle: 'quarterly', renewal: 'March 3', category: 'Health' },
    { name: 'Domain renewal', amount: '$14.99', cycle: 'yearly', renewal: isoInDays(21, today), category: 'Web' },
    { name: 'The Daily Sheet', amount: '99', cycle: 'weekly', renewal: 'renews when the promo ends', category: 'News' },
    { name: 'Phone insurance', amount: '349', cycle: 'monthly', renewal: isoInDays(5, today), category: 'Insurance' },
    { name: 'Music plan — family', amount: '199', cycle: 'monthly', renewal: isoInDays(27, today), category: 'Entertainment' },
    { name: 'Meal kit — weeknight box', amount: 'varies — winter months', cycle: 'weekly', renewal: isoInDays(16, today), category: 'Food' },
  ]
  return {
    title: 'What recurs in this house',
    footer: 'Corrections and cancellations go to M. before the first of the month.',
    subs: seeds.map((s) => ({ ...newSub(), ...s })),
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

// size-11, not the 28px ghost: a row's move and delete buttons are touched
// on phones, and the house touch-target floor is 44px.
function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

/** The as-written banner lines, worded once for the document renderer, the
 *  math panel and the watchlist — counted, never estimated. */
function amountsAsWrittenLine(n: number): string {
  return `${n} ${n === 1 ? 'amount counts' : 'amounts count'} as written — not summed`
}

function renewalsAsWrittenLine(n: number): string {
  return `${n} renewal${n === 1 ? '' : 's'} count${n === 1 ? 's' : ''} as written — the watchlist sits those out`
}

// ---------- import validation: whole-file or nothing ----------

/** The first structural fault in an imported file, named like the house
 *  names it ("row 4 has no cycle"), or null when every row validates. */
function importFaultFor(parsed: unknown, rawSubs: unknown[]): string | null {
  const rec = parsed as Record<string, unknown>
  if (typeof rec.title !== 'string' || typeof rec.footer !== 'string') return 'the saved header is missing'
  if (rawSubs.length > MAX_SUBS) return `${rawSubs.length} rows is past the cap of ${MAX_SUBS}`
  const checks: ReadonlyArray<{ label: string; ok: (v: unknown) => boolean }> = [
    { label: 'name', ok: (v) => typeof v === 'string' },
    { label: 'amount', ok: (v) => typeof v === 'string' },
    { label: 'cycle', ok: isCycle },
    { label: 'renewal', ok: (v) => typeof v === 'string' },
    { label: 'category', ok: (v) => typeof v === 'string' },
    { label: 'status', ok: (v) => typeof v === 'boolean' },
  ]
  for (let i = 0; i < rawSubs.length; i++) {
    const r: unknown = rawSubs[i]
    if (typeof r !== 'object' || r === null || Array.isArray(r)) return `row ${i + 1} is not a subscription`
    const row = r as Record<string, unknown>
    for (const c of checks) {
      if (!c.ok(row[c.label === 'status' ? 'cancelled' : c.label])) return `row ${i + 1} has no ${c.label}`
    }
  }
  return null
}

// ---------- the tool ----------

export function SubscriptionTrackerTool() {
  // Empty lists on both server and client for the first render; the stored
  // list arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here
  // — and the list is never less than whole.
  const [title, setTitle] = useState('')
  const [footer, setFooter] = useState('')
  const [subs, setSubs] = useState<Sub[]>([])
  const [today, setToday] = useState<Date | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty list.
  const skipSaveRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, footer, subs }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, footer, subs, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a list is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  // "Today" is fixed here too, so the watchlist's 30-day window is one
  // stable day for the whole session.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const d = new Date()
      const now = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      setToday(now)
      const next = loadStored() ?? sampleTracker(now)
      setTitle(next.title)
      setFooter(next.footer)
      setSubs(next.subs)
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const effToday = today ?? FALLBACK_TODAY
  const totals = useMemo(() => totalsFor(subs, effToday), [subs, effToday])
  const watchlist = useMemo(() => watchlistFor(subs, effToday), [subs, effToday])
  const dupInfo = useMemo(() => duplicateInfo(subs), [subs])
  const hasContent = subs.length > 0

  const updateSub = (id: string, patch: Partial<Omit<Sub, 'id'>>) => setSubs((cur) => cur.map((s) => (s.id === id ? { ...s, ...patch } : s)))

  const moveSub = (id: string, dir: -1 | 1) => {
    setSubs((cur) => {
      const idx = cur.findIndex((s) => s.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const removeSub = (id: string) => setSubs((cur) => cur.filter((s) => s.id !== id))

  const addSub = () => {
    if (subs.length >= MAX_SUBS) {
      toast.error(`${MAX_SUBS} is the cap — the list refuses a ${MAX_SUBS + 1}st, politely`)
      return
    }
    setSubs((cur) => [...cur, newSub()])
  }

  const toggleCancelled = (id: string) => {
    const sub = subs.find((s) => s.id === id)
    if (!sub) return
    const next = !sub.cancelled
    toast(next ? 'marked cancelled — kept in the list, out of the totals' : 'back to active — counted again')
    setSubs((cur) => cur.map((s) => (s.id === id ? { ...s, cancelled: next } : s)))
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitle('')
    setFooter('')
    setSubs([])
  }

  const loadSample = () => {
    const d = new Date()
    const now = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    const sample = sampleTracker(now)
    skipSaveRef.current = false
    setTitle(sample.title)
    setFooter(sample.footer)
    setSubs(sample.subs)
  }

  // One renderer, two consumers: the preview injects the same header, totals
  // band, active table and cancelled section the export writes, and the
  // export writes the very same functions' output into the standalone
  // document.
  const pages = useMemo(() => (hasContent ? docPages({ title, footer, subs }, totals, effToday) : []), [title, footer, subs, totals, effToday, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildDocument({ title, footer, subs }, totals, effToday) : ''), [title, footer, subs, totals, effToday, hasContent])

  const downloadHtml = () => {
    if (!exportHtml) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'subscriptions.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!exportHtml) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const exportJson = () => {
    try {
      downloadBlob(new Blob([JSON.stringify({ title, footer, subs }, null, 2)], { type: 'application/json' }), 'subscriptions.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  /** Whole-file or nothing: every row validates before anything applies,
   *  and a refusal names the first row that failed — never a partial import. */
  const importJson = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const refuse = (why: string) => toast.error(`import refused: ${why}`)
      try {
        const parsed: unknown = JSON.parse(String(reader.result))
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return refuse('this file is not a saved subscriptions file')
        const rawSubs = (parsed as Record<string, unknown>).subs
        if (!Array.isArray(rawSubs)) return refuse('the saved list is missing')
        const fault = importFaultFor(parsed, rawSubs)
        if (fault !== null) return refuse(fault)
        const rec = parsed as Record<string, unknown>
        const out: Sub[] = (rawSubs as Array<Record<string, unknown>>).map((row) => ({
          id: typeof row.id === 'string' && row.id !== '' ? row.id : mkId(),
          name: (row.name as string).slice(0, 80),
          amount: (row.amount as string).slice(0, 24),
          cycle: row.cycle as Cycle,
          renewal: (row.renewal as string).slice(0, 40),
          category: (row.category as string).slice(0, 40),
          cancelled: row.cancelled as boolean,
        }))
        skipSaveRef.current = false
        setTitle((rec.title as string).slice(0, 80))
        setFooter((rec.footer as string).slice(0, 160))
        setSubs(out)
        toast.success(`imported ${out.length} ${out.length === 1 ? 'row' : 'rows'} — validated whole, applied once`)
      } catch {
        refuse('this file is not a saved subscriptions file')
      }
    }
    reader.readAsText(file)
  }

  const onImportFile = (ev: ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0]
    ev.target.value = ''
    if (f) importJson(f)
  }

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="subscription-tracker-sample">
            <Wallet className="size-4" aria-hidden="true" /> Load the sample list
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {subs.length} {subs.length === 1 ? 'row' : 'rows'} &middot; {totals.activeCount} active &middot; {totals.cancelledCount} cancelled
              {totals.asWritten > 0 && ` \u00B7 ${totals.asWritten} as written`}
              {totals.dueSoon > 0 && ` \u00B7 ${totals.dueSoon} due soon`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear question="Delete every row and the stored list from this browser?" confirmLabel="Delete" keepLabel="Keep" onErase={wipeAll} testId="subscription-tracker-clear" trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>} />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-meta">
            <p className="text-xs font-medium text-muted-foreground">The list header</p>
            <div className="mt-3 space-y-3">
              <TextField id="st-f-title" label="Title (free text)" hint="No date picker on purpose — the list prints what you type." value={title} onChange={setTitle} placeholder="What recurs in this house" max={80} />
              <TextField id="st-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={footer} onChange={setFooter} placeholder="Corrections go to M. before the first of the month" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-add">
            <p className="text-xs font-medium text-muted-foreground">Add a subscription</p>
            <p className="mt-1 text-xs text-muted-foreground">Amounts are plain text &mdash; &ldquo;₹1,499&rdquo;, &ldquo;$1,499.50&rdquo; and &ldquo;1 499&rdquo; parse; &ldquo;1.499,50&rdquo; refuses politely and counts as written; &ldquo;varies &mdash; winter months&rdquo; stays verbatim, never summed. Renewals are free text &mdash; &ldquo;2026-03-01&rdquo;, &ldquo;March 3&rdquo;, or &ldquo;renews when the promo ends&rdquo;.</p>
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-3 text-xs" onClick={addSub} aria-label="Add a subscription row"><Plus className="size-4" aria-hidden="true" /> Add a subscription</Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-subs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The list, in row order</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {subs.length} of {MAX_SUBS}
              </p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Rows print in this order &mdash; the move buttons keep it manual; the watchlist highlights, it never reorders your rows.</p>
            {dupInfo.extraRows > 0 && <p className="mt-2 text-xs text-amber-700" aria-live="polite">{dupInfo.extraRows} duplicate {dupInfo.extraRows === 1 ? 'row' : 'rows'} in the list &mdash; counted as they stand, never blocked</p>}
            {subs.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No subscriptions yet — add one above or load the sample list.</p>
            ) : (
              <div className="mt-3 max-h-[38rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {subs.map((s, i) => {
                  const parsed = parseAmount(s.amount)
                  const amountWritten = s.amount.trim() !== '' && parsed === null
                  const renewalTrim = s.renewal.trim()
                  const renewalParsed = renewalTrim !== '' ? parseRenewal(renewalTrim, effToday) : null
                  const renewalWritten = renewalTrim !== '' && renewalParsed === null
                  const days = renewalParsed !== null ? daysUntil(renewalParsed, effToday) : null
                  const dueSoon = days !== null && days >= 0 && days <= WATCH_DAYS
                  const dup = s.name.trim() !== '' && dupInfo.keys.has(s.name.trim().toLowerCase())
                  return (
                    <div key={s.id} className={cn('rounded-lg border bg-background p-2.5', s.cancelled && 'opacity-70')}>
                      <div className="space-y-1.5">
                        <Input value={s.name} onChange={(ev) => updateSub(s.id, { name: ev.target.value.slice(0, 80) })} placeholder="Name — the streaming plan, the gym, the domain" maxLength={80} aria-label={`Name for subscription ${i + 1}`} className={cn('min-w-0 text-xs', dup && 'border-amber-700/60')} />
                        <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[minmax(0,1fr)_7.5rem_minmax(0,1fr)]">
                          <Input value={s.amount} onChange={(ev) => updateSub(s.id, { amount: ev.target.value.slice(0, 24) })} placeholder="Amount — ₹1,499 or “varies”" maxLength={24} aria-label={`Amount for subscription ${i + 1}`} className={cn('min-w-0 font-mono text-xs tabular-nums', amountWritten && 'border-amber-700/60')} />
                          <select value={s.cycle} onChange={(ev) => updateSub(s.id, { cycle: ev.target.value as Cycle })} aria-label={`Cycle for subscription ${i + 1}`} className={cn(SELECT_CLS, 'w-full min-w-0')}>
                            {CYCLES.map((c) => (
                              <option key={c.key} value={c.key}>{c.name}</option>
                            ))}
                          </select>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: categoryDot(s.category) }} aria-hidden="true" />
                            <Input value={s.category} onChange={(ev) => updateSub(s.id, { category: ev.target.value.slice(0, 40) })} placeholder="Category" maxLength={40} aria-label={`Category for subscription ${i + 1}`} className="min-w-0 flex-1 text-xs" />
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Input value={s.renewal} onChange={(ev) => updateSub(s.id, { renewal: ev.target.value.slice(0, 40) })} placeholder="Next renewal — 2026-03-01, March 3, or “renews when the promo ends”" maxLength={40} aria-label={`Next renewal for subscription ${i + 1}`} className={cn('min-w-0 flex-1 font-mono text-xs', renewalWritten && 'border-amber-700/60')} />
                          {dueSoon && <span className="shrink-0 rounded-full border border-amber-700/50 bg-amber-700/10 px-2 py-1 text-[0.68rem] font-semibold text-amber-700">due soon</span>}
                        </div>
                        {(amountWritten || renewalWritten || dup || dueSoon || (renewalParsed !== null && !dueSoon)) && (
                          <div className="space-y-0.5">
                            {amountWritten && <p className="text-xs text-amber-700" aria-live="polite">&ldquo;{s.amount.trim()}&rdquo; counts as written &mdash; not summed</p>}
                            {renewalWritten && <p className="text-xs text-amber-700" aria-live="polite">&ldquo;{renewalTrim}&rdquo; counts as written &mdash; the watchlist sits it out</p>}
                            {dup && <p className="text-xs text-amber-700" aria-live="polite">duplicate name &mdash; counted, never blocked</p>}
                            {renewalParsed !== null && days !== null && dueSoon && <p className="text-xs text-amber-700" aria-live="polite">due {formatDaysUntil(days)} &mdash; {formatDate(renewalParsed)}</p>}
                            {renewalParsed !== null && days !== null && !dueSoon && (
                              <p className="text-xs text-muted-foreground">reads as {formatDate(renewalParsed)}{days < 0 ? ' — already passed; the watchlist sits it out' : ` — outside the ${WATCH_DAYS}-day window`}</p>
                            )}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 border-t pt-2">
                          <Button type="button" variant="outline" size="sm" className={cn('h-11 shrink-0 gap-1.5 px-3 text-xs', s.cancelled && 'text-muted-foreground')} aria-pressed={s.cancelled} aria-label={`Status for subscription ${i + 1}: ${s.cancelled ? 'cancelled — press to mark it active again' : 'active — press to mark it cancelled'}`} onClick={() => toggleCancelled(s.id)}>
                            <span className={cn('inline-block size-2 shrink-0 rounded-full', s.cancelled ? 'bg-stone-400' : 'bg-[#33604a]')} aria-hidden="true" />
                            {s.cancelled ? 'Cancelled' : 'Active'}
                          </Button>
                          <span className="flex-1" aria-hidden="true" />
                          <IconAction label={`Move row ${i + 1} up`} disabled={i === 0} onClick={() => moveSub(s.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move row ${i + 1} down`} disabled={i === subs.length - 1} onClick={() => moveSub(s.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete row ${i + 1}`} onClick={() => removeSub(s.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The list preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="subscription-tracker-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: pages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center"><Wallet className="size-5 text-muted-foreground" aria-hidden="true" /><p className="text-sm text-muted-foreground">No subscriptions yet. Add one above, or load the sample list.</p></div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, totals band, the active table with due-soon flags, the cancelled section.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Wallet className="size-3.5" aria-hidden="true" /> The math, stated</p>
              <p className="text-xs text-muted-foreground">arithmetic, never judgment</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Monthly-equivalent</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMoney(totals.monthly)}</p>
                    <p className="text-xs text-muted-foreground">{totals.parsedCount} parsed {totals.parsedCount === 1 ? 'amount' : 'amounts'}, active rows only</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Yearly-equivalent</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMoney(totals.yearly)}</p>
                    <p className="text-xs text-muted-foreground">the monthly number &times; 12</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">As written</p>
                    <p className="text-2xl font-bold tabular-nums">{totals.asWritten}</p>
                    <p className="text-xs text-muted-foreground">counted, never summed</p>
                  </div>
                </div>
                {totals.asWritten > 0 && <p className="mt-3 text-xs text-amber-700" aria-live="polite">{amountsAsWrittenLine(totals.asWritten)}</p>}
                <div className="mt-3 space-y-1 border-t pt-3 text-xs text-muted-foreground">
                  <p><span className="font-medium text-foreground">monthly</span> counts as-is</p>
                  <p><span className="font-medium text-foreground">quarterly</span> &divide; 3</p>
                  <p><span className="font-medium text-foreground">yearly</span> &divide; 12</p>
                  <p><span className="font-medium text-foreground">weekly</span> &times; {WEEKS_PER_YEAR} &divide; 12 &mdash; the calendar has {WEEKS_PER_YEAR} weeks, not 48; four is a rounding lie</p>
                  <p>the yearly-equivalent is the monthly-equivalent &times; 12</p>
                </div>
                {totals.renewalAsWritten > 0 && <p className="mt-3 text-xs text-amber-700" aria-live="polite">{renewalsAsWrittenLine(totals.renewalAsWritten)}</p>}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to total yet — the math appears as the list fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The totals are arithmetic over what you typed &mdash; never a judgment. Whether a subscription is worth keeping is your call, and this page will never make it for you.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-watchlist">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarClock className="size-3.5" aria-hidden="true" /> The renewal watchlist &mdash; the next {WATCH_DAYS} days</p>
              <p className="text-xs text-muted-foreground">a highlight, never a reorder</p>
            </div>
            {hasContent ? (
              watchlist.length === 0 && totals.renewalAsWritten === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Nothing parsed lands in the next {WATCH_DAYS} days &mdash; or nothing has a renewal the page can read yet.</p>
              ) : (
                <div className="mt-3 max-h-56 space-y-1 overflow-y-auto border-t pt-3 pr-1 [scrollbar-width:thin]">
                  {watchlist.map((w) => (
                    <p key={w.sub.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-0.5 text-xs">
                      <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: categoryDot(w.sub.category) }} aria-hidden="true" />
                        <span className="truncate">{w.sub.name.trim() || `row ${w.at}`}</span>
                        <span className="shrink-0 text-muted-foreground">&ldquo;{w.sub.renewal.trim()}&rdquo;</span>
                      </span>
                      <span className="flex shrink-0 items-baseline gap-2">
                        {w.monthly !== null && <span className="tabular-nums text-muted-foreground">{formatMoney(w.monthly)}/mo</span>}
                        <span className="tabular-nums">{formatDaysUntil(w.days)} &middot; {formatDate(w.date)}</span>
                        <span className="rounded-full border border-amber-700/50 bg-amber-700/10 px-1.5 py-0.5 text-[0.65rem] font-semibold text-amber-700">due soon</span>
                      </span>
                    </p>
                  ))}
                  {totals.renewalAsWritten > 0 && <p className="py-0.5 text-xs text-amber-700" aria-live="polite">{renewalsAsWrittenLine(totals.renewalAsWritten)}</p>}
                </div>
              )
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">The watchlist fills as rows gain renewals that parse.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              A renewal is &ldquo;due soon&rdquo; when its parsed date lands within the next {WATCH_DAYS} days of today &mdash; the due rows list first here, sorted by date, while your row order stays exactly as you moved it.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}><Download className="size-4" aria-hidden="true" /> Download HTML</Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">{copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copied ? 'Copied' : 'Copy the HTML'}</Button>
              <Button type="button" variant="outline" onClick={exportJson} disabled={!hasContent}><FileDown className="size-4" aria-hidden="true" /> Export JSON</Button>
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}><FileUp className="size-4" aria-hidden="true" /> Import JSON</Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone HTML file with zero JavaScript: the header, the totals band, the active table with due-soon flags, the cancelled section, and a footer that says it carries no script. It opens from disk or any static host. The JSON is the full persisted shape &mdash; an import that fails any check is refused by name and never partially applied.
            </p>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" tabIndex={-1} aria-hidden="true" onChange={onImportFile} />
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="subscription-tracker-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}><Printer className="size-4" aria-hidden="true" /> Print the list</Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header with the totals band, then the active table, then the cancelled rows, on A4 portrait; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Expense Tracker scores money after it is spent; Payment Reminder Generator writes one letter; Bill Split splits one bill; Loan &amp; Interest computes one loan &mdash; nothing watched the recurring charges, so this does. The totals are arithmetic over what you typed &mdash; never a judgment: whether a subscription is worth keeping is your call, and this page will never make it for you. Nothing here touches the network: the list is built, totaled, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the list is built, totaled, exported and printed locally, and the only thing stored is the list itself in this browser under one localStorage key." />

      {/* Print-only: the header with the totals band, the active table and the
          cancelled rows, laid out from the same renderer output as the
          preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && pages.map((page, i) => <div key={i} className="st-print-page" dangerouslySetInnerHTML={{ __html: page }} />)}
      </div>
    </div>
  )
}
