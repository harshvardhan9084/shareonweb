'use client'

// Job Application Tracker — the hunt on one board, in this tab: a header for
// the hunt's name, and up to sixty applications — each with a company, a
// role, one of five fixed statuses (saved, applied, interview, offer,
// closed, each with its constant warm-palette dot), an applied-on as free
// text ("Jan 6", "2026-01-06", or "early December"), a follow-up as free
// text, a link and a note. The math is honest and small: counts per status
// — one printed line, "saved 4 · applied 18 · interviewing 3 · offers 1 ·
// closed 9" — and days-since-applied printed only where the date parses;
// what does not parse stays verbatim with a dash, never a made-up number.
// Follow-ups whose dates parse feed a seven-day watchlist; as-written ones
// ("call HR Friday") sit out, and the banner says so. Links render as
// anchors only when they validate as https — anything else prints as plain
// text with an amber flag, exactly the content-calendar discipline.
// Duplicate company + role pairs flag amber, counted never blocked. One
// renderer draws the board and feeds every consumer — the live preview, the
// standalone HTML export (zero JavaScript: the header, the pipeline band,
// the flags, the watchlist, the five status sections, and a footer that
// says the file carries no script) and the print pages all drink from the
// same well, so the board you look at is the board you get. The page says
// plainly what it is not: the counts describe the hunt, never coach it —
// when to follow up is your call. Storage is this browser only, under
// kontivo-job-apps-v1; nothing uploads, nothing syncs, nothing applies for
// you. The neighbors are named: Mini CRM tracks the client pipeline, Resume
// Builder builds the one document, Proposal Builder writes one proposal —
// nothing tracked the hunt itself, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, BriefcaseBusiness, CalendarClock, Check, Copy, Download, FileDown, FileUp, Printer, Trash2, Workflow } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface HuntHeader {
  /** The hunt's name, free text: "the hunt, winter". */
  title: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Five stages a hunt sorts. The dot color is constant per status across the
 *  panel, the preview, the export and the printout. */
type Status = 'saved' | 'applied' | 'interview' | 'offer' | 'closed'

/** One application. Dates are free text on purpose — what parses feeds the
 *  arithmetic, what does not stays verbatim, never a made-up number. */
interface AppRow {
  id: string
  company: string
  role: string
  status: Status
  applied: string
  followup: string
  link: string
  note: string
}

/** The full persisted shape — also the JSON export/import shape. */
interface Hunt extends HuntHeader {
  apps: AppRow[]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-job-apps-v1'
/** Sixty is the cap, named again where it binds — in the add row, on the
 *  disabled button, in the import validator and in the honest-limits line. */
const MAX_APPS = 60
const MAX_TITLE = 80
const MAX_FOOTER = 160
const MAX_COMPANY = 80
const MAX_ROLE = 80
const MAX_DATE = 40
const MAX_FOLLOWUP = 80
const MAX_LINK = 400
const MAX_NOTE = 240

const STATUSES: ReadonlyArray<{ key: Status; name: string; dot: string; chipBg: string; chipInk: string }> = [
  { key: 'saved', name: 'Saved', dot: '#8b5e2a', chipBg: 'rgba(139,94,42,.14)', chipInk: '#6f4a1f' },
  { key: 'applied', name: 'Applied', dot: '#a14536', chipBg: 'rgba(161,69,54,.13)', chipInk: '#8f3c2f' },
  { key: 'interview', name: 'Interviewing', dot: '#b45309', chipBg: 'rgba(180,83,9,.14)', chipInk: '#9a4a0c' },
  { key: 'offer', name: 'Offer', dot: '#33604a', chipBg: 'rgba(51,96,74,.16)', chipInk: '#33604a' },
  { key: 'closed', name: 'Closed', dot: '#57534e', chipBg: 'rgba(87,83,78,.12)', chipInk: '#57534e' },
]
const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.key, s] as const)) as Record<Status, (typeof STATUSES)[number]>
const STATUS_KEYS: Status[] = STATUSES.map((s) => s.key)

/** The watchlist window: follow-ups that parse and land between today and
 *  seven days out. Rows already past stay listed as past — history, not a
 *  nudge. */
const WATCH_DAYS = 7

// The board's fixed look: the house paper ground, ink text, one green
// accent, amber #b45309 for every flag — not a theme panel on purpose; the
// brief is the hunt, not the skins.
const JA_BG = '#fbf7ee'
const JA_TEXT = '#241c11'
const JA_MUTED = '#6f6455'
const JA_ACCENT = '#33604a'
const JA_EDGE = 'rgba(36,28,17,.14)'
const JA_AMBER = '#b45309'
const JA_AMBER_INK = '#7c2d12'
const JA_AMBER_EDGE = 'rgba(180,83,9,.45)'
const JA_AMBER_WASH = 'rgba(180,83,9,.08)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'job-apps-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'job-apps-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

const DAY_MS = 24 * 60 * 60 * 1000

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

function isStatus(v: unknown): v is Status {
  return typeof v === 'string' && (STATUS_KEYS as readonly string[]).includes(v)
}

function statusMeta(status: Status): (typeof STATUSES)[number] {
  return STATUS_MAP[status] ?? STATUSES[0]
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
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
 * tolerated. A bare year defaults to the current year — and when that lands
 * in the future the row says so instead of pretending. Anything else —
 * "early December", "call HR Friday" — returns null and the caller keeps the
 * text verbatim. Never a made-up number.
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
  // "6 Jan", "6 January 2026", "3 Nov, 2025"
  const dmy = /^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\.?(?:,?\s+(\d{4}))?$/i.exec(t)
  if (dmy) {
    const mo = monthIndex(dmy[2])
    if (mo === null) return null
    return mk(Number(dmy[3] ?? now.getFullYear()), mo, Number(dmy[1]))
  }
  // "Jan 6", "January 6, 2026", "Nov 3, 2025"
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
 *  follow-ups are relative so the watchlist is live on every first visit. */
function isoIn(days: number): string {
  const t = startOfToday()
  const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface FollowRead {
  state: 'none' | 'written' | 'ok'
  daysUntil: number | null
  watch: boolean
}

/** Read a follow-up: none, as-written (no date), or parsed with its days-
 *  until. watch is true only inside today → today+7. */
function readFollowup(raw: string, today: Date): FollowRead {
  const t = raw.trim()
  if (t === '') return { state: 'none', daysUntil: null, watch: false }
  const d = parseDateLoose(t)
  if (d === null) return { state: 'written', daysUntil: null, watch: false }
  const du = daysBetween(today, d)
  return { state: 'ok', daysUntil: du, watch: du >= 0 && du <= WATCH_DAYS }
}

/** "today" · "tomorrow" · "in 6 days" · "yesterday" · "12 days ago". */
function followupWhen(daysUntil: number): string {
  if (daysUntil === 0) return 'today'
  if (daysUntil === 1) return 'tomorrow'
  if (daysUntil === -1) return 'yesterday'
  if (daysUntil > 0) return `in ${daysUntil} days`
  return `${-daysUntil} days ago`
}

/** Rows sharing a company + role (case-insensitive, both non-empty) map to
 *  their 0-based partner indexes. Counted, never blocked. */
function dupPartners(apps: AppRow[]): Map<number, number[]> {
  const byKey = new Map<string, number[]>()
  apps.forEach((a, i) => {
    const c = a.company.trim().toLowerCase()
    const r = a.role.trim().toLowerCase()
    if (c === '' || r === '') return
    const key = `${c}\n${r}`
    byKey.set(key, [...(byKey.get(key) ?? []), i])
  })
  const out = new Map<number, number[]>()
  for (const rows of byKey.values()) {
    if (rows.length < 2) continue
    for (const i of rows) out.set(i, rows.filter((j) => j !== i))
  }
  return out
}

/** The duplicate groups as 1-based row-number lists, in row order. */
function dupGroupsOf(dupMap: Map<number, number[]>): number[][] {
  const seen = new Set<number>()
  const out: number[][] = []
  for (const i of [...dupMap.keys()].sort((x, y) => x - y)) {
    if (seen.has(i)) continue
    const group = [i, ...(dupMap.get(i) ?? [])].sort((x, y) => x - y)
    for (const g of group) seen.add(g)
    out.push(group.map((g) => g + 1))
  }
  return out
}

/** "row 1" · "rows 1 and 10" · "rows 1, 3 and 7". */
function rowList(ns: number[]): string {
  if (ns.length === 1) return `row ${ns[0]}`
  if (ns.length === 2) return `rows ${ns[0]} and ${ns[1]}`
  return `rows ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`
}

interface FlagItem {
  n: number
  raw: string
}

interface HuntFlags {
  writtenApplied: FlagItem[]
  futureApplied: FlagItem[]
  writtenFollow: FlagItem[]
  nonHttps: FlagItem[]
  watchRows: number[]
}

/** Every honesty flag in one pass: as-written applied-ons, applied-ons that
 *  parse into the future, as-written follow-ups, non-https links, and the
 *  watchlist membership. The banner and the watchlist both read this. */
function huntFlags(apps: AppRow[], today: Date): HuntFlags {
  const writtenApplied: FlagItem[] = []
  const futureApplied: FlagItem[] = []
  const writtenFollow: FlagItem[] = []
  const nonHttps: FlagItem[] = []
  const watchRows: number[] = []
  apps.forEach((a, i) => {
    const n = i + 1
    const applied = a.applied.trim()
    if (applied !== '') {
      const d = parseDateLoose(applied)
      if (d === null) writtenApplied.push({ n, raw: applied })
      else if (daysBetween(d, today) < 0) futureApplied.push({ n, raw: applied })
    }
    const fr = readFollowup(a.followup, today)
    if (fr.state === 'written') writtenFollow.push({ n, raw: a.followup.trim() })
    if (fr.watch) watchRows.push(n)
    const link = a.link.trim()
    if (link !== '' && httpsUrl(link) === null) nonHttps.push({ n, raw: link })
  })
  return { writtenApplied, futureApplied, writtenFollow, nonHttps, watchRows }
}

function countsFor(apps: AppRow[]): Record<Status, number> {
  const c: Record<Status, number> = { saved: 0, applied: 0, interview: 0, offer: 0, closed: 0 }
  for (const a of apps) c[a.status] += 1
  return c
}

/** The one printed line, exactly as the brief wrote it. */
function pipelineLine(c: Record<Status, number>): string {
  return `saved ${c.saved} \u00B7 applied ${c.applied} \u00B7 interviewing ${c.interview} \u00B7 offers ${c.offer} \u00B7 closed ${c.closed}`
}

// ---------- the renderer: one renderer, every consumer ----------
// jaCss(), headerMarkup(), pipelineMarkup(), flagsMarkup(), boardMarkup(),
// watchlistItems(), jaPages() and buildJaDocument() are the single source
// for what this board is. The live preview, the exported document and the
// print pages all render their output, so nothing about an application is
// ever implemented twice and the file cannot drift from the panel.

function jaCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${JA_BG};color:${JA_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.ja-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${JA_BG}}`,
    `${prefix}.ja-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${JA_ACCENT}}`,
    `${prefix}.ja-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.ja-rule{width:4rem;height:3px;border-radius:999px;background:${JA_ACCENT};margin:.9rem 0 1.1rem}`,
    `${prefix}.ja-band{margin:0 0 1.2rem;padding:.85rem 1rem;border:1px solid ${JA_EDGE};border-radius:.75rem;background:rgba(51,96,74,.06)}`,
    `${prefix}.ja-band-line{margin:0;font-size:1.02rem;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.ja-band-sub{margin:.3rem 0 0;font-size:.8rem;color:${JA_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ja-flags{margin:0 0 1.2rem;padding:.6rem .85rem;border:1px solid ${JA_AMBER_EDGE};border-radius:.6rem;background:${JA_AMBER_WASH}}`,
    `${prefix}.ja-flag-line{margin:.25rem 0;font-size:.85rem;color:${JA_AMBER_INK};overflow-wrap:anywhere}`,
    `${prefix}.ja-section-title{margin:1.3rem 0 .8rem;font-size:1.25rem;font-weight:700;padding-top:1.1rem;border-top:1px solid ${JA_EDGE};display:flex;align-items:center;gap:.5rem;overflow-wrap:anywhere}`,
    `${prefix}.ja-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;flex:none}`,
    `${prefix}.ja-app{margin:0 0 .7rem;padding:.6rem .8rem .7rem;border:1px solid ${JA_EDGE};border-left:3px solid ${JA_EDGE};border-radius:.5rem;page-break-inside:avoid}`,
    `${prefix}.ja-app.ja-watch{background:${JA_AMBER_WASH};border-color:${JA_AMBER_EDGE}}`,
    `${prefix}.ja-app-top{margin:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:.15rem .55rem}`,
    `${prefix}.ja-rownum{font-size:.7rem;color:${JA_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.ja-company{font-weight:700;font-size:1.02rem;overflow-wrap:anywhere}`,
    `${prefix}.ja-role{color:${JA_MUTED};font-size:.92rem;overflow-wrap:anywhere}`,
    `${prefix}.ja-chip{display:inline-flex;align-items:center;gap:.35rem;padding:.08rem .5rem;border-radius:999px;font-size:.68rem;font-weight:600;letter-spacing:.05em;white-space:nowrap}`,
    `${prefix}.ja-line{margin:.35rem 0 0;font-size:.9rem;overflow-wrap:anywhere}`,
    `${prefix}.ja-muted{color:${JA_MUTED}}`,
    `${prefix}.ja-days{font-variant-numeric:tabular-nums;font-weight:600}`,
    `${prefix}.ja-app a{color:${JA_ACCENT};text-decoration:none}`,
    `${prefix}.ja-app a:hover{text-decoration:underline;text-underline-offset:3px}`,
    `${prefix}.ja-flag-inline{color:${JA_AMBER};font-size:.8rem;overflow-wrap:anywhere}`,
    `${prefix}.ja-note{margin:.35rem 0 0;font-size:.85rem;color:${JA_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.ja-watch-note{margin:.55rem 0 0;font-size:.85rem;color:${JA_AMBER};overflow-wrap:anywhere}`,
    `${prefix}.ja-stance{margin:.7rem 0 0;font-size:.85rem;color:rgba(36,28,17,.55);font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.ja-contact{margin:0 0 1rem;font-size:.9rem;color:${JA_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ja-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${JA_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${JA_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(header: HuntHeader, apps: AppRow[]): string {
  const title = header.title.trim() || 'The hunt'
  return [
    `<header class="ja-cover"><p class="ja-kicker">Job applications \u00B7 ${plural(apps.length, 'application')}</p><h1 class="ja-cover-title">${escapeHtml(title)}</h1><div class="ja-rule" aria-hidden="true"></div></header>`,
  ].join('\n')
}

function pipelineMarkup(counts: Record<Status, number>, apps: AppRow[]): string {
  return [
    `<div class="ja-band">`,
    `<p class="ja-band-line">${pipelineLine(counts)}</p>`,
    `<p class="ja-band-sub">${plural(apps.length, 'application')} in manual row order \u2014 the board never sorts itself</p>`,
    `</div>`,
  ].join('\n')
}

/** The amber banner: every as-written value, every future date, every
 *  non-https link and every duplicate pair — named, counted, never hidden. */
function flagsMarkup(flags: HuntFlags, dupMap: Map<number, number[]>): string {
  const lines: string[] = []
  for (const f of flags.writtenApplied) {
    lines.push(`<p class="ja-flag-line">\u201C${escapeHtml(f.raw)}\u201D on row ${f.n} did not parse \u2014 counted as written; days-since stays a dash</p>`)
  }
  for (const f of flags.futureApplied) {
    lines.push(`<p class="ja-flag-line">row ${f.n}'s applied-on \u201C${escapeHtml(f.raw)}\u201D parses into the future \u2014 days-since stays a dash</p>`)
  }
  for (const f of flags.writtenFollow) {
    lines.push(`<p class="ja-flag-line">\u201C${escapeHtml(f.raw)}\u201D on row ${f.n} did not parse \u2014 the watchlist sits it out</p>`)
  }
  for (const f of flags.nonHttps) {
    lines.push(`<p class="ja-flag-line">\u201C${escapeHtml(f.raw)}\u201D on row ${f.n} is not https \u2014 it prints as plain text, never an anchor</p>`)
  }
  for (const g of dupGroupsOf(dupMap)) {
    lines.push(`<p class="ja-flag-line">${rowList(g)} share a company + role \u2014 counted, never blocked</p>`)
  }
  if (lines.length === 0) return ''
  return [`<div class="ja-flags">`, ...lines, `</div>`].join('\n')
}

function chipHtml(status: Status): string {
  const s = statusMeta(status)
  return `<span class="ja-chip" style="background:${s.chipBg};color:${s.chipInk}"><span class="ja-dot" style="background:${s.dot};width:.5rem;height:.5rem" aria-hidden="true"></span>${s.name.toLowerCase()}</span>`
}

function appliedLineHtml(a: AppRow, today: Date): string {
  const raw = a.applied.trim()
  if (raw === '') return `<p class="ja-line"><span class="ja-muted">not applied yet</span></p>`
  const d = parseDateLoose(raw)
  if (d === null) {
    return `<p class="ja-line">applied ${escapeHtml(raw)} \u00B7 <span class="ja-days">\u2014</span> <span class="ja-muted">(as written)</span></p>`
  }
  const diff = daysBetween(d, today)
  if (diff < 0) {
    return `<p class="ja-line">applied ${escapeHtml(raw)} \u00B7 <span class="ja-days">\u2014</span> <span class="ja-flag-inline">parses into the future \u2014 check the year</span></p>`
  }
  return `<p class="ja-line">applied ${escapeHtml(raw)} \u00B7 <span class="ja-days">${plural(diff, 'day')}</span></p>`
}

function followupLineHtml(a: AppRow, today: Date): string {
  const raw = a.followup.trim()
  if (raw === '') return ''
  const d = parseDateLoose(raw)
  if (d === null) {
    return `<p class="ja-line">follow-up ${escapeHtml(raw)} <span class="ja-muted">(as written \u2014 the watchlist sits it out)</span></p>`
  }
  return `<p class="ja-line">follow-up ${escapeHtml(raw)} \u00B7 <span class="ja-days">${followupWhen(daysBetween(today, d))}</span></p>`
}

/** The link line: an anchor only when the URL validates as https; anything
 *  else prints as plain text with the amber flag — never an anchor. */
function linkLineHtml(a: AppRow): string {
  const raw = a.link.trim()
  if (raw === '') return ''
  const url = httpsUrl(raw)
  if (url !== null) {
    return `<p class="ja-line"><a href="${escapeHtml(url)}" rel="noopener noreferrer" target="_blank">${escapeHtml(url)}</a></p>`
  }
  return `<p class="ja-line">${escapeHtml(raw)} <span class="ja-flag-inline">not https \u2014 prints as plain text, never an anchor</span></p>`
}

function dupLineHtml(a: AppRow, i: number, dupMap: Map<number, number[]>): string {
  const partners = dupMap.get(i)
  if (!partners || partners.length === 0) return ''
  return `<p class="ja-line"><span class="ja-flag-inline">same company + role as ${rowList(partners.map((p) => p + 1))} \u2014 counted, never blocked</span></p>`
}

function appCardHtml(a: AppRow, i: number, today: Date, dupMap: Map<number, number[]>): string {
  const s = statusMeta(a.status)
  const company = a.company.trim()
  const role = a.role.trim()
  const note = a.note.trim()
  const watch = readFollowup(a.followup, today).watch
  return [
    `<div class="ja-app${watch ? ' ja-watch' : ''}" style="border-left-color:${s.dot}">`,
    `<p class="ja-app-top"><span class="ja-rownum">#${i + 1}</span><span class="ja-company">${escapeHtml(company || 'Untitled company')}</span>${role !== '' ? `<span class="ja-role">\u2014 ${escapeHtml(role)}</span>` : ''}${chipHtml(a.status)}</p>`,
    appliedLineHtml(a, today),
    followupLineHtml(a, today),
    linkLineHtml(a),
    dupLineHtml(a, i, dupMap),
    note !== '' ? `<p class="ja-note">${escapeHtml(note)}</p>` : '',
    `</div>`,
  ].filter((l) => l !== '').join('\n')
}

/** Five status sections in fixed order; cards keep the manual row order —
 *  the board never sorts itself, empty sections say so. */
function boardMarkup(apps: AppRow[], today: Date, dupMap: Map<number, number[]>): string {
  return STATUSES.map((s) => {
    const rows = apps.map((a, i) => ({ a, i })).filter(({ a }) => a.status === s.key)
    const cards = rows.map(({ a, i }) => appCardHtml(a, i, today, dupMap)).join('\n')
    return [
      `<section><h3 class="ja-section-title"><span class="ja-dot" style="background:${s.dot}" aria-hidden="true"></span>${s.name.toLowerCase()} \u00B7 ${rows.length}</h3>`,
      rows.length === 0 ? `<p class="ja-line ja-muted">none yet</p>` : cards,
      `</section>`,
    ].join('\n')
  }).join('\n')
}

/** The watchlist: rows whose parsed follow-up lands in the next 7 days
 *  (today included), in manual row order — a highlight, never a reorder. */
function watchlistItems(apps: AppRow[], today: Date, flags: HuntFlags): string {
  const items = flags.watchRows
    .map((n) => {
      const a = apps[n - 1]
      const role = a.role.trim()
      const d = parseDateLoose(a.followup)
      const when = d !== null ? followupWhen(daysBetween(today, d)) : ''
      return [
        `<div class="ja-app ja-watch" style="border-left-color:${JA_AMBER}">`,
        `<p class="ja-app-top"><span class="ja-rownum">#${n}</span><span class="ja-company">${escapeHtml(a.company.trim() || 'Untitled company')}</span>${role !== '' ? `<span class="ja-role">\u2014 ${escapeHtml(role)}</span>` : ''}</p>`,
        `<p class="ja-line">follow-up ${escapeHtml(a.followup.trim())} \u00B7 <span class="ja-days">${when}</span></p>`,
        `</div>`,
      ].join('\n')
    })
    .join('\n')
  const notes: string[] = []
  notes.push(
    items !== ''
      ? items
      : `<p class="ja-line ja-muted">Nothing lands in the next ${WATCH_DAYS} days \u2014 the watchlist stays empty.</p>`,
  )
  if (flags.writtenFollow.length > 0) {
    notes.push(`<p class="ja-watch-note">${plural(flags.writtenFollow.length, 'follow-up')} as-written sit out \u2014 the watchlist only reads dates that parse.</p>`)
  }
  notes.push(`<p class="ja-stance">Manual row order is never reordered \u2014 the watchlist only highlights, and when to follow up is your call.</p>`)
  return notes.join('\n')
}

function jaPages(header: HuntHeader, apps: AppRow[], today: Date): string[] {
  const counts = countsFor(apps)
  const dupMap = dupPartners(apps)
  const flags = huntFlags(apps, today)
  const page1 = [
    `<div class="ja-page">`,
    headerMarkup(header, apps),
    pipelineMarkup(counts, apps),
    flagsMarkup(flags, dupMap),
    `<h2 class="ja-section-title"><span class="ja-dot" style="background:${JA_AMBER}" aria-hidden="true"></span>The follow-up watchlist \u00B7 the next ${WATCH_DAYS} days</h2>`,
    watchlistItems(apps, today, flags),
    `</div>`,
  ].join('\n')
  const pages: string[] = [page1]
  if (apps.length > 0) {
    pages.push(
      [
        `<div class="ja-page">`,
        `<h2 class="ja-section-title">The board \u00B7 five sections in fixed order</h2>`,
        boardMarkup(apps, today, dupMap),
        `</div>`,
      ].join('\n'),
    )
  }
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the
// pipeline band, the flags, the watchlist, the five status sections — and
// zero JavaScript, because a board's navigation is scrolling, which is what
// pages do without script. The footer says so, plainly.
function buildJaDocument(header: HuntHeader, apps: AppRow[], today: Date): string {
  const title = escapeHtml(header.title.trim() || 'The hunt')
  const pages = jaPages(header, apps, today).join('\n')
  const contact = header.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.ja-root{max-width:44rem;width:100%}',
    jaCss('.ja-root', '.ja-root '),
    '</style></head><body><main class="ja-root">',
    pages,
    contact ? `<p class="ja-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="ja-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Job Application Tracker</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the lengths. An unknown status repairs to "saved" — the
 *  first of the five, where nothing has happened yet — and the row stays,
 *  because the application it records still happened. */
function loadStored(): Hunt | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const list = Array.isArray(e.apps) ? (e.apps as unknown[]).filter(isObj).slice(0, MAX_APPS) : []
    const apps: AppRow[] = list.map((r) => ({
      id: str(r.id) || mkId(),
      company: str(r.company).slice(0, MAX_COMPANY),
      role: str(r.role).slice(0, MAX_ROLE),
      status: isStatus(r.status) ? r.status : 'saved',
      applied: str(r.applied).slice(0, MAX_DATE),
      followup: str(r.followup).slice(0, MAX_FOLLOWUP),
      link: str(r.link).slice(0, MAX_LINK),
      note: str(r.note).slice(0, MAX_NOTE),
    }))
    return {
      title: str(e.title).slice(0, MAX_TITLE),
      footer: str(e.footer).slice(0, MAX_FOOTER),
      apps,
    }
  } catch {
    return null
  }
}

// ---------- import: validate the whole file, refuse by name ----------

type ImportRead = { ok: true; hunt: Hunt } | { ok: false; reason: string }

/** Import validates everything before anything is applied — a wrong type, a
 *  status outside the five, or a row over the cap refuses the whole file
 *  with the row named. Never partially applied. */
function importHunt(parsed: unknown): ImportRead {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: 'the top level is not an object' }
  }
  const e = parsed as Record<string, unknown>
  if (typeof e.title !== 'string') return { ok: false, reason: 'the title is not text' }
  if (typeof e.footer !== 'string') return { ok: false, reason: 'the footer contact is not text' }
  if (!Array.isArray(e.apps)) return { ok: false, reason: '"apps" is not a list of applications' }
  if (e.apps.length > MAX_APPS) {
    return { ok: false, reason: `the file holds ${e.apps.length} applications \u2014 ${MAX_APPS} is the cap` }
  }
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
  const apps: AppRow[] = []
  for (let i = 0; i < e.apps.length; i++) {
    const r = e.apps[i]
    const n = i + 1
    if (!isObj(r)) return { ok: false, reason: `application ${n} is not an object` }
    for (const [field, value] of [
      ['company', r.company],
      ['role', r.role],
      ['applied-on', r.applied],
      ['follow-up', r.followup],
      ['link', r.link],
      ['note', r.note],
    ] as const) {
      if (typeof value !== 'string') return { ok: false, reason: `application ${n}'s ${field} is not text` }
    }
    if (!isStatus(r.status)) {
      return { ok: false, reason: `application ${n} has status '${String(r.status)}' which is not one of the five` }
    }
    apps.push({
      id: typeof r.id === 'string' && r.id !== '' ? r.id : mkId(),
      company: (r.company as string).slice(0, MAX_COMPANY),
      role: (r.role as string).slice(0, MAX_ROLE),
      status: r.status,
      applied: (r.applied as string).slice(0, MAX_DATE),
      followup: (r.followup as string).slice(0, MAX_FOLLOWUP),
      link: (r.link as string).slice(0, MAX_LINK),
      note: (r.note as string).slice(0, MAX_NOTE),
    })
  }
  return { ok: true, hunt: { title: e.title.slice(0, MAX_TITLE), footer: e.footer.slice(0, MAX_FOOTER), apps } }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  jaCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays out the header, the
// pipeline band, the flags, the watchlist and the board — the browser's own
// dialog turns that into the PDF, A4 portrait.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.ja-print-page{page-break-after:always}',
  '.ja-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  jaCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// One hunt whose content doubles as the tool's own documentation: ten
// applications across all five statuses, an ISO applied-on and a "6 Jan",
// one deliberately as-written "early December" and one as-written "call HR
// Friday", an https link and a deliberately http one, a duplicate
// company + role pair, and follow-ups placed relative to today so the
// watchlist is live on the first visit — one inside the window, one outside
// it, both honest.
type AppSeed = Omit<AppRow, 'id'>

function sampleHunt(): Hunt {
  // One row per line, house-style: each seed is small enough to read whole.
  const seeds: ReadonlyArray<AppSeed> = [
    { status: 'applied', company: 'Meridian Water', role: 'Product Designer', applied: isoIn(-21), followup: isoIn(1), link: 'https://meridianwater.example/careers/product-designer', note: 'Panel said two more rounds after the portfolio review — prep the mapping exercise.' },
    { status: 'interview', company: 'Foxglove Studio', role: 'Frontend Engineer', applied: '6 Jan', followup: 'call HR Friday', link: '', note: 'Mara said the panel meets Thursdays; the sample app is due the day before.' },
    { status: 'saved', company: 'Barrow & Finch', role: 'Content Lead', applied: '', followup: '', link: '', note: 'Found via Tess\u2019s newsletter — apply once the writing sample is picked.' },
    { status: 'applied', company: 'Halcyon Transit', role: 'UX Researcher', applied: isoIn(-9), followup: isoIn(6), link: 'http://old-portal.example', note: 'Referral from Dev. The take-home is a transit-diary study; the old portal still runs plain http.' },
    { status: 'closed', company: 'Ostrander Bank', role: 'Design Systems Lead', applied: isoIn(-96), followup: '', link: '', note: 'A kind rejection, actually signed — which somehow helped.' },
    { status: 'saved', company: 'Piqued Press', role: 'Editorial Designer', applied: '', followup: '', link: '', note: 'Their careers page posts in bursts — check Wednesdays.' },
    { status: 'interview', company: 'Corvid Analytics', role: 'Data Visualization Engineer', applied: 'early December', followup: '', link: '', note: 'The date got away from me — as written it is. Second call scheduled; the take-home scored well.' },
    { status: 'offer', company: 'Tansy & Co.', role: 'Brand Designer', applied: isoIn(-38), followup: isoIn(2), link: 'https://tansy.example/offer-letter', note: 'The letter is with a lawyer friend before anything is signed.' },
    { status: 'closed', company: 'Ridgeline Health', role: 'Service Designer', applied: isoIn(-110), followup: '', link: '', note: 'Closed without a word after three weeks. The dash beside it is honest arithmetic, not a judgment.' },
    { status: 'saved', company: 'Meridian Water', role: 'Product Designer', applied: isoIn(-3), followup: isoIn(20), link: '', note: 'The same role reposted — contract this time. Kept both; the pair is flagged, never merged.' },
  ]
  const apps: AppRow[] = seeds.map((s) => ({ id: mkId(), ...s }))
  return { title: 'the hunt, winter', footer: 'Referrals welcome — the usual email works fastest.', apps }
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

export function JobApplicationsTool() {
  // Empty lists on both server and client for the first render; the stored
  // hunt arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here
  // — and the hunt is never less than whole.
  const [title, setTitle] = useState('')
  const [footer, setFooter] = useState('')
  const [apps, setApps] = useState<AppRow[]>([])
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [today, setToday] = useState(() => startOfToday())
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty hunt.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, footer, apps }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, footer, apps, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a hunt is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setTitle(stored.title)
        setFooter(stored.footer)
        setApps(stored.apps)
      } else {
        const sample = sampleHunt()
        setTitle(sample.title)
        setFooter(sample.footer)
        setApps(sample.apps)
      }
      setToday(startOfToday())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const counts = useMemo(() => countsFor(apps), [apps])
  const dupMap = useMemo(() => dupPartners(apps), [apps])
  const flags = useMemo(() => huntFlags(apps, today), [apps, today])
  const hasContent = apps.length > 0

  const updateApp = (id: string, patch: Partial<Omit<AppRow, 'id'>>) =>
    setApps((cur) => cur.map((a) => (a.id === id ? { ...a, ...patch } : a)))

  const moveApp = (id: string, dir: -1 | 1) => {
    setApps((cur) => {
      const idx = cur.findIndex((a) => a.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const removeApp = (id: string) => {
    const idx = apps.findIndex((a) => a.id === id)
    if (idx < 0) return
    const a = apps[idx]
    const label = [a.company.trim(), a.role.trim()].filter((s) => s !== '').join(' \u2014 ') || `application ${idx + 1}`
    setApps((cur) => cur.filter((x) => x.id !== id))
    toast(`Deleted ${label}`)
  }

  const addApp = (status: Status) => {
    if (apps.length >= MAX_APPS) {
      toast.error(`${MAX_APPS} is the cap \u2014 a board that full wants pruning, not adding`)
      return
    }
    setApps((cur) => [...cur, { id: mkId(), company: '', role: '', status, applied: '', followup: '', link: '', note: '' }])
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
    setApps([])
  }

  const loadSample = () => {
    const sample = sampleHunt()
    setTitle(sample.title)
    setFooter(sample.footer)
    setApps(sample.apps)
  }

  // One renderer, two consumers: the preview injects the same header, band,
  // flags, watchlist and board the export writes, and the export writes the
  // very same functions' output into the standalone document.
  const boardPages = useMemo(() => jaPages({ title, footer }, apps, today), [title, footer, apps, today])
  const exportHtml = useMemo(() => (hasContent ? buildJaDocument({ title, footer }, apps, today) : ''), [hasContent, title, footer, apps, today])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'job-applications.html')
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
    try {
      downloadBlob(new Blob([JSON.stringify({ title, footer, apps }, null, 2)], { type: 'application/json' }), 'job-applications.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const importFile = async (file: File) => {
    let raw: string
    try {
      raw = await file.text()
    } catch {
      toast.error(`"${file.name}" could not be read \u2014 the browser refused the file.`)
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      toast.error('Import refused: the file is not valid JSON.')
      return
    }
    const r = importHunt(parsed)
    if (!r.ok) {
      toast.error(`Import refused: ${r.reason}.`)
      return
    }
    const s = r.hunt
    const ok = window.confirm(
      `Import "${s.title.trim() || 'the hunt'}" \u2014 ${plural(s.apps.length, 'application')}?\n\nThis replaces everything currently on the board.`,
    )
    if (!ok) {
      toast('Import cancelled \u2014 the board is untouched.')
      return
    }
    setTitle(s.title)
    setFooter(s.footer)
    setApps(s.apps)
    toast.success(`Imported ${plural(s.apps.length, 'application')} \u2014 the previous board was replaced.`)
  }

  const { pick: pickJson, input: jsonInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="job-applications-sample">
            <BriefcaseBusiness className="size-4" aria-hidden="true" /> Load the sample hunt
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {apps.length} of {MAX_APPS} applications &middot; {plural(flags.watchRows.length, 'row')} on the watchlist
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every application and the stored hunt from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="job-applications-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-meta">
            <p className="text-xs font-medium text-muted-foreground">The hunt header</p>
            <div className="mt-3 space-y-3">
              <TextField id="ja-f-title" label="Title (free text)" value={title} onChange={setTitle} placeholder="the hunt, winter" max={MAX_TITLE} hint="No picker on purpose — you type exactly what you mean and every export prints it as typed." />
              <TextField id="ja-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={footer} onChange={setFooter} placeholder="Referrals welcome — the usual email works fastest." max={MAX_FOOTER} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-add">
            <p className="text-xs font-medium text-muted-foreground">Add an application</p>
            <p className="mt-1 text-xs text-muted-foreground">
              A row is a company + role pair &mdash; duplicates flag amber and count, never block. Dates are free text; what parses feeds the math.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {STATUSES.map((s) => (
                <Button key={s.key} type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-2.5 text-xs sm:h-8" onClick={() => addApp(s.key)} disabled={apps.length >= MAX_APPS} aria-label={`Add a ${s.name.toLowerCase()} application`}>
                  <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: s.dot }} aria-hidden="true" />
                  {s.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The hunt, in row order</p>
              <p className="text-xs tabular-nums text-muted-foreground">{apps.length} of {MAX_APPS}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Rows print in this order &mdash; the board never sorts itself; the watchlist only highlights.</p>
            {apps.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No applications yet &mdash; add one above or load the sample hunt.</p>
            ) : (
              <div className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {apps.map((a, i) => {
                  const s = statusMeta(a.status)
                  const appliedRaw = a.applied.trim()
                  const appliedParsed = appliedRaw !== '' ? parseDateLoose(appliedRaw) : null
                  const appliedWritten = appliedRaw !== '' && appliedParsed === null
                  const appliedFuture = appliedParsed !== null && daysBetween(appliedParsed, today) < 0
                  const fr = readFollowup(a.followup, today)
                  const linkRaw = a.link.trim()
                  const linkOk = httpsUrl(a.link) !== null
                  const partners = dupMap.get(i)
                  return (
                    <div
                      key={a.id}
                      className={cn('rounded-lg border bg-background p-2.5', fr.watch && 'border-l-4 border-l-amber-700/80')}
                      data-testid="job-applications-row"
                    >
                      <div className="flex items-start gap-1.5">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-xs tabular-nums text-muted-foreground">#{i + 1}</span>
                            {fr.watch && <span className="text-[10px] font-semibold text-amber-700">on the watchlist</span>}
                            {partners && <span className="text-[10px] font-semibold text-amber-700">duplicate pair</span>}
                            <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                              <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: s.dot }} aria-hidden="true" />
                              {s.name.toLowerCase()}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                            <Input value={a.company} onChange={(ev) => updateApp(a.id, { company: ev.target.value.slice(0, MAX_COMPANY) })} placeholder="Company" maxLength={MAX_COMPANY} aria-label={`Company for application ${i + 1}`} className="min-w-0 text-xs" />
                            <Input value={a.role} onChange={(ev) => updateApp(a.id, { role: ev.target.value.slice(0, MAX_ROLE) })} placeholder="Role" maxLength={MAX_ROLE} aria-label={`Role for application ${i + 1}`} className="min-w-0 text-xs" />
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[8rem_minmax(0,1fr)]">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: s.dot }} aria-hidden="true" />
                              <select value={a.status} onChange={(ev) => updateApp(a.id, { status: ev.target.value as Status })} aria-label={`Status for application ${i + 1}`} className={cn(SELECT_CLS, 'min-w-0 flex-1')}>
                                {STATUSES.map((ss) => (
                                  <option key={ss.key} value={ss.key}>{ss.name}</option>
                                ))}
                              </select>
                            </div>
                            <Input value={a.applied} onChange={(ev) => updateApp(a.id, { applied: ev.target.value.slice(0, MAX_DATE) })} placeholder="Applied on — Jan 6, 2026-01-06, early December" maxLength={MAX_DATE} aria-label={`Applied on for application ${i + 1}`} className={cn('min-w-0 font-mono text-xs', appliedWritten && 'border-amber-700/60')} />
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                            <Input value={a.followup} onChange={(ev) => updateApp(a.id, { followup: ev.target.value.slice(0, MAX_FOLLOWUP) })} placeholder="Follow-up — 2026-02-01, call HR Friday" maxLength={MAX_FOLLOWUP} aria-label={`Follow-up for application ${i + 1}`} className={cn('min-w-0 font-mono text-xs', fr.state === 'written' && 'border-amber-700/60')} />
                            <Input value={a.link} onChange={(ev) => updateApp(a.id, { link: ev.target.value.slice(0, MAX_LINK) })} placeholder="https://… (optional)" maxLength={MAX_LINK} aria-label={`Link for application ${i + 1}`} className={cn('min-w-0 font-mono text-xs', linkRaw !== '' && !linkOk && 'border-amber-700/60')} />
                          </div>
                          <Textarea value={a.note} onChange={(ev) => updateApp(a.id, { note: ev.target.value.slice(0, MAX_NOTE) })} placeholder="Note — what you'll want to remember before the next touch" maxLength={MAX_NOTE} rows={2} aria-label={`Note for application ${i + 1}`} className="min-w-0 text-xs" />
                          {appliedWritten && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              &ldquo;{appliedRaw}&rdquo; did not parse &mdash; counted as written; days-since stays a dash
                            </p>
                          )}
                          {appliedFuture && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              &ldquo;{appliedRaw}&rdquo; parses into the future &mdash; days-since stays a dash until the calendar catches up
                            </p>
                          )}
                          {fr.state === 'written' && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              &ldquo;{a.followup.trim()}&rdquo; did not parse &mdash; the watchlist sits it out
                            </p>
                          )}
                          {linkRaw !== '' && !linkOk && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              Not an https link &mdash; it prints as plain text with an amber flag. javascript: URLs do not belong in a document; http pages trip browser warnings.
                            </p>
                          )}
                          {partners && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              Same company + role as {rowList(partners.map((p) => p + 1))} &mdash; counted, never blocked
                            </p>
                          )}
                        </div>
                        {/* One column of 44px targets on touch — a hunt is
                            worked one-handed, and three side-by-side 44px
                            buttons would squeeze the fields off a phone. */}
                        <div className="flex shrink-0 flex-col items-center gap-0.5">
                          <IconAction label={`Move application ${i + 1} up`} disabled={i === 0} onClick={() => moveApp(a.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move application ${i + 1} down`} disabled={i === apps.length - 1} onClick={() => moveApp(a.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete application ${i + 1}`} onClick={() => removeApp(a.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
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
            <p className="text-xs font-medium text-muted-foreground">The board preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="job-applications-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: boardPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <BriefcaseBusiness className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No applications yet. Add one above, or load the sample hunt.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes &mdash; header, the pipeline band, the flags, the watchlist and the five status sections.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-pipeline">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Workflow className="size-3.5" aria-hidden="true" /> The pipeline, counted</p>
              <p className="text-xs text-muted-foreground">counts describe, never coach</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-5">
                  {STATUSES.map((s) => (
                    <div key={s.key}>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: s.dot }} aria-hidden="true" />
                        {s.name.toLowerCase()}
                      </p>
                      <p className="text-2xl font-bold tabular-nums">{counts[s.key]}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 rounded-lg border bg-muted/40 px-3 py-2 text-sm font-semibold tabular-nums" aria-live="polite" data-testid="job-applications-pipeline-line">
                  {pipelineLine(counts)}
                </p>
                <div className="mt-2 space-y-0.5">
                  {flags.writtenApplied.length > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {plural(flags.writtenApplied.length, 'applied-on')} as-written &mdash; counted as written; days-since stays a dash
                    </p>
                  )}
                  {flags.futureApplied.length > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {plural(flags.futureApplied.length, 'applied-on')} parses into the future &mdash; days-since stays a dash
                    </p>
                  )}
                  {flags.writtenFollow.length > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {plural(flags.writtenFollow.length, 'follow-up')} as-written &mdash; the watchlist sits {flags.writtenFollow.length === 1 ? 'it' : 'them'} out
                    </p>
                  )}
                  {flags.nonHttps.length > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {plural(flags.nonHttps.length, 'link')} not https &mdash; prints as plain text, never an anchor
                    </p>
                  )}
                  {dupMap.size > 0 && (
                    <p className="text-xs text-amber-700" aria-live="polite">
                      {dupMap.size} {dupMap.size === 1 ? 'application shares' : 'applications share'} a company + role &mdash; counted, never blocked
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the counts appear as the hunt fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The counts describe the hunt, never coach it &mdash; when to follow up is your call, and this page will never make it for you.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-watchlist">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><CalendarClock className="size-3.5" aria-hidden="true" /> The follow-up watchlist</p>
              <p className="text-xs text-muted-foreground">the next {WATCH_DAYS} days</p>
            </div>
            {hasContent ? (
              <div className="mt-3 space-y-1.5">
                {flags.watchRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nothing lands in the next {WATCH_DAYS} days &mdash; the watchlist stays empty.</p>
                ) : (
                  flags.watchRows.map((n) => {
                    const a = apps[n - 1]
                    const d = parseDateLoose(a.followup)
                    const when = d !== null ? followupWhen(daysBetween(today, d)) : ''
                    return (
                      <p key={a.id} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="shrink-0 tabular-nums text-muted-foreground">#{n}</span>
                          <span className="truncate">{a.company.trim() || 'Untitled company'}{a.role.trim() !== '' ? ` \u2014 ${a.role.trim()}` : ''}</span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{a.followup.trim()}</span>
                        <span className="shrink-0 font-semibold tabular-nums">{when}</span>
                      </p>
                    )
                  })
                )}
                {flags.writtenFollow.length > 0 && (
                  <p className="pt-1 text-xs text-amber-700" aria-live="polite">
                    {plural(flags.writtenFollow.length, 'follow-up')} as-written sit out &mdash; the watchlist only reads dates that parse.
                  </p>
                )}
                <p className="pt-1 text-xs italic text-muted-foreground">Manual row order is never reordered &mdash; the watchlist only highlights.</p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">The watchlist fills as follow-ups with parseable dates land on the board.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" className="h-11 sm:h-9" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the board
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the pipeline band, the flags, the watchlist, the five status sections, and a footer that
              says it carries no script. Every https link is a real anchor; nothing else is. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON, in and out</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={downloadJson} disabled={!hasContent}>
                <FileDown className="size-4" aria-hidden="true" /> Export the JSON
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={pickJson}>
                <FileUp className="size-4" aria-hidden="true" /> Import a JSON
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the exact shape this browser stores &mdash; title, footer, every application. Import validates the whole file first and refuses it
              by name (a status that is not one of the five, a field that is not text, more than sixty rows) &mdash; nothing is applied partway.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="job-applications-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the board
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the pipeline band, the flags and the watchlist, then the five sections on A4 portrait; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Mini CRM tracks the client pipeline; Resume Builder builds the one document; Proposal Builder writes one proposal &mdash; nothing
        tracked the hunt itself, so this does. The counts describe the hunt, never coach it: when to follow up is your call, and the watchlist is a
        highlight, not an order. Sixty is the cap, dates parse or stay verbatim, links anchor only when they validate as https, and duplicates are counted,
        never blocked. Nothing here touches the network: the board is built, counted, exported and printed locally, and persists under {STORAGE_KEY} in this
        browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the board is built, counted, exported and printed locally, and the only thing stored is the hunt itself in this browser under one localStorage key." />

      {/* Print-only: the header, the band, the flags, the watchlist and the
          board, laid out from the same renderer output as the preview and
          the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          boardPages.map((page, i) => (
            <div key={i} className="ja-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>

      {jsonInput}
    </div>
  )
}
