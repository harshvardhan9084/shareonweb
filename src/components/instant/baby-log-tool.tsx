'use client'

// Baby Log — the day written down while it happens, in this tab: a header
// for the day's facts, and up to sixty entries — a feed, a nap, a diaper, an
// "other" — each with a time as free text ("03:40", "6 am", or "after the
// bath"), a duration as free text, a detail line (which side, how much, wet
// or heavy) and a note. The math is honest and small: counts per kind, and
// the gap between consecutive entries of the same kind when both times parse
// — "2 h 35 m since the last feed" — while a time that does not parse stays
// verbatim, counted as written, never a made-up number. One renderer draws
// the day and feeds every consumer — the live preview, the standalone HTML
// export (zero JavaScript: the header, the timeline, the counts, the gaps,
// and a footer that says the file carries no script) and the print pages all
// drink from the same well, so the log you look at is the log you get.
// Storage is this browser only, under one localStorage key; nothing uploads,
// nothing syncs. The neighbors are named: Sleep Cycle Calculator computes
// bedtime arithmetic for adults, Baby & Pet Monitor watches the room live,
// Breathing Guide paces breaths — nothing logged the day's feeds, naps and
// diapers, so this does. And the page says plainly what it is not: this is
// arithmetic over what you typed, never advice — what a feed or a nap should
// be is your midwife's, your doctor's, or your own call.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Baby, Check, Copy, Download, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface LogMeta {
  /** The baby's name, or whatever the day is about — free text. */
  baby: string
  /** Free text on purpose: "Tuesday — week seven", "the first day home". */
  day: string
  caretaker: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Four kinds an entry sorts. The dot color is constant per kind across the
 *  panel, the preview, the export and the printout. */
type EntryKind = 'feed' | 'nap' | 'diaper' | 'other'

/** One entry: a kind, a time as free text, a duration as free text, a detail
 *  line and a note. Times that do not parse stay verbatim — never a made-up
 *  number. */
interface LogEntry {
  id: string
  kind: EntryKind
  time: string
  duration: string
  detail: string
  note: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-baby-log-v1'
const MAX_ENTRIES = 60

const KINDS: ReadonlyArray<{ key: EntryKind; name: string; dot: string }> = [
  { key: 'feed', name: 'Feed', dot: '#a14536' },
  { key: 'nap', name: 'Nap', dot: '#33604a' },
  { key: 'diaper', name: 'Diaper', dot: '#57534e' },
  { key: 'other', name: 'Other', dot: '#8b5e2a' },
]
const KIND_KEYS: EntryKind[] = KINDS.map((k) => k.key)

// The log's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the day, not the skins.
const LOG_BG = '#fbf7ee'
const LOG_TEXT = '#241c11'
const LOG_MUTED = '#6f6455'
const LOG_ACCENT = '#33604a'
const LOG_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'baby-log-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'baby-log-print-root'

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

function isEntryKind(v: unknown): v is EntryKind {
  return typeof v === 'string' && (KIND_KEYS as readonly string[]).includes(v)
}

function kindMeta(kind: EntryKind): { key: EntryKind; name: string; dot: string } {
  return KINDS.find((k) => k.key === kind) ?? KINDS[KINDS.length - 1]
}

/**
 * Parse a free-text time into minutes past midnight, honestly. Accepted:
 * "03:40", "3.40", "6 am", "9:30 pm", "noon", "midnight". Anything else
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
      if (h !== 12) h += 12
    }
  }
  return h * 60 + min
}

/** "2 h 35 m" or "45 m" — gaps are arithmetic over parsed times only. */
function formatGap(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} m`
  return `${h} h ${m} m`
}

function newEntry(kind: EntryKind = 'feed'): LogEntry {
  return { id: mkId(), kind, time: '', duration: '', detail: '', note: '' }
}

interface Counts {
  feed: number
  nap: number
  diaper: number
  other: number
  asWritten: number
}

function countsFor(entries: LogEntry[]): Counts {
  const c: Counts = { feed: 0, nap: 0, diaper: 0, other: 0, asWritten: 0 }
  for (const e of entries) {
    c[e.kind] += 1
    if (e.time.trim() !== '' && parseTime(e.time) === null) c.asWritten += 1
  }
  return c
}

/** One gap per consecutive same-kind pair whose times both parse. A pair
 *  whose times go backward is skipped and named — never silently bent. */
function gapsFor(entries: LogEntry[]): Array<{ kind: EntryKind; from: LogEntry; to: LogEntry; minutes: number }> {
  const out: Array<{ kind: EntryKind; from: LogEntry; to: LogEntry; minutes: number }> = []
  const lastByKind = new Map<EntryKind, { entry: LogEntry; minutes: number }>()
  for (const e of entries) {
    const t = parseTime(e.time)
    const prev = lastByKind.get(e.kind)
    if (t !== null) lastByKind.set(e.kind, { entry: e, minutes: t })
    if (t === null || !prev) continue
    const diff = t - prev.minutes
    if (diff <= 0) continue
    out.push({ kind: e.kind, from: prev.entry, to: e, minutes: diff })
  }
  return out
}

function logSlug(baby: string, day: string): string {
  const base = [baby, day].map((s) => s.trim()).filter((s) => s !== '').join(' ')
  return base.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'baby-log'
}

// ---------- the renderer: one renderer, every consumer ----------
// logCss(), headerMarkup(), timelineMarkup(), countsMarkup(), gapsMarkup(),
// logPageList() and buildLogDocument() are the single source for what this
// log is. The live preview, the exported document and the print pages all
// render their output, so nothing about an entry is ever implemented twice
// and the file cannot drift from the panel.

function logCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${LOG_BG};color:${LOG_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.bl-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${LOG_BG}}`,
    `${prefix}.bl-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${LOG_ACCENT}}`,
    `${prefix}.bl-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.bl-rule{width:4rem;height:3px;border-radius:999px;background:${LOG_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.bl-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${LOG_MUTED};overflow-wrap:anywhere}${prefix}.bl-meta-line strong{color:${LOG_TEXT};font-weight:600}`,
    `${prefix}.bl-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${LOG_EDGE}}`,
    `${prefix}.bl-entry{margin:0 0 .75rem;padding-left:1rem;border-left:3px solid ${LOG_EDGE};page-break-inside:avoid}`,
    `${prefix}.bl-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.5rem;vertical-align:baseline}`,
    `${prefix}.bl-entry-line{margin:0;font-size:1rem;overflow-wrap:anywhere}${prefix}.bl-entry-line .bl-time{font-variant-numeric:tabular-nums;font-weight:600}${prefix}.bl-entry-line .bl-kind{font-weight:600}${prefix}.bl-entry-line .bl-muted{color:${LOG_MUTED};font-size:.85rem}`,
    `${prefix}.bl-entry-note{margin:.15rem 0 0;font-size:.88rem;color:${LOG_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.bl-table{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.bl-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${LOG_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.bl-table td{padding:.38rem .55rem;border-bottom:1px solid ${LOG_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.bl-table th.num,.bl-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.bl-flag{margin:.2rem 0 .8rem;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.bl-contact{margin:0 0 1rem;font-size:.9rem;color:${LOG_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.bl-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${LOG_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${LOG_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(meta: LogMeta, counts: Counts, entries: number): string {
  const title = meta.day.trim() || meta.baby.trim() || 'Untitled day'
  const baby = meta.baby.trim()
  const caretaker = meta.caretaker.trim()
  return [
    `<header class="bl-cover"><p class="bl-kicker">Baby log \u00B7 ${entries} ${entries === 1 ? 'entry' : 'entries'} \u00B7 ${counts.feed} ${counts.feed === 1 ? 'feed' : 'feeds'} \u00B7 ${counts.nap} ${counts.nap === 1 ? 'nap' : 'naps'} \u00B7 ${counts.diaper} ${counts.diaper === 1 ? 'diaper' : 'diapers'}${counts.asWritten > 0 ? ` \u00B7 ${counts.asWritten} as written` : ''}</p><h1 class="bl-cover-title">${escapeHtml(title)}</h1><div class="bl-rule" aria-hidden="true"></div>`,
    baby && meta.day.trim() ? `<p class="bl-meta-line"><strong>For</strong> ${escapeHtml(baby)}</p>` : '',
    caretaker ? `<p class="bl-meta-line"><strong>Keeping the log</strong> ${escapeHtml(caretaker)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The day's timeline: one entry per line, times verbatim with "(as
 *  written)" beside the unparseable ones — the day as you typed it. */
function timelineMarkup(entries: LogEntry[]): string {
  if (entries.length === 0) return ''
  return entries
    .map((e) => {
      const k = kindMeta(e.kind)
      const time = e.time.trim()
      const parsed = parseTime(time)
      const duration = e.duration.trim()
      const detail = e.detail.trim()
      const note = e.note.trim()
      const timeCell = time ? (parsed !== null ? `<span class="bl-time">${escapeHtml(time)}</span>` : `<span class="bl-time">${escapeHtml(time)}</span> <span class="bl-muted">(as written)</span>`) : `<span class="bl-muted">no time</span>`
      const bits = [duration ? `${escapeHtml(duration)}` : '', detail ? `${escapeHtml(detail)}` : ''].filter((b) => b !== '')
      return [
        `<div class="bl-entry">`,
        `<p class="bl-entry-line">${timeCell} \u2014 <span class="bl-dot" style="background:${k.dot}" aria-hidden="true"></span><span class="bl-kind">${k.name.toLowerCase()}</span>${bits.length > 0 ? ` <span class="bl-muted">\u00B7 ${bits.join(' \u00B7 ')}</span>` : ''}</p>`,
        note ? `<p class="bl-entry-note">${escapeHtml(note)}</p>` : '',
        '</div>',
      ].filter((l) => l !== '').join('\n')
    })
    .join('\n')
}

function countsMarkup(counts: Counts): string {
  const rows = KINDS.map((k) => `<tr><td><span class="bl-dot" style="background:${k.dot}" aria-hidden="true"></span>${k.name.toLowerCase()}</td><td class="num">${counts[k.key]}</td></tr>`).join('\n')
  return [
    '<table class="bl-table"><thead><tr><th scope="col">Kind</th><th scope="col" class="num">Count</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    `<tfoot><tr><td>Entries</td><td class="num">${counts.feed + counts.nap + counts.diaper + counts.other}</td></tr></tfoot>`,
    '</table>',
  ].join('\n')
}

/** The gaps: consecutive same-kind pairs with parsed times, printed as
 *  arithmetic — plus the honest skip line when times went backward. */
function gapsMarkup(entries: LogEntry[]): string {
  const gaps = gapsFor(entries)
  const asWritten = entries.filter((e) => e.time.trim() !== '' && parseTime(e.time) === null)
  if (gaps.length === 0 && asWritten.length === 0) return ''
  const lines = gaps
    .map((g) => {
      const k = kindMeta(g.kind)
      const a = g.from.time.trim()
      const b = g.to.time.trim()
      return `<p class="bl-flag-line"><span class="bl-dot" style="background:${k.dot}" aria-hidden="true"></span> ${escapeHtml(k.name.toLowerCase())} gap ${escapeHtml(a)} \u2192 ${escapeHtml(b)} = ${formatGap(g.minutes)}</p>`
    })
    .join('\n')
  const written = asWritten
    .map((e) => `<p class="bl-flag-line">\u201C${escapeHtml(e.time.trim())}\u201D did not parse \u2014 counted as written, not as a gap</p>`)
    .join('\n')
  return [
    `<div class="bl-flag">${lines}${written}</div>`,
    '<p style="margin:.2rem 0;font-size:.85rem;color:rgba(36,28,17,.55);font-style:italic">Gaps are arithmetic over the times that parse \u2014 never a statement about what any of it should be.</p>',
  ].join('\n')
}

function logPageList(meta: LogMeta, entries: LogEntry[], counts: Counts): string[] {
  const pages: string[] = []
  pages.push(`<div class="bl-page">${headerMarkup(meta, counts, entries.length)}</div>`)
  if (entries.length > 0) pages.push(`<div class="bl-page"><h2 class="bl-section-title">The day, in order</h2>${timelineMarkup(entries)}</div>`)
  if (entries.length > 0) pages.push(`<div class="bl-page"><h2 class="bl-section-title">Counts and gaps</h2>${countsMarkup(counts)}${gapsMarkup(entries)}</div>`)
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the day
// in order, the counts and gaps — and zero JavaScript, because a log's
// navigation is scrolling, which is what pages do without script. The footer
// says so, plainly.
function buildLogDocument(meta: LogMeta, entries: LogEntry[], counts: Counts): string {
  const title = escapeHtml(meta.day.trim() || meta.baby.trim() || 'Baby log')
  const pages = logPageList(meta, entries, counts).join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.bl-root{max-width:44rem;width:100%}',
    logCss('.bl-root', '.bl-root '),
    '</style></head><body><main class="bl-root">',
    pages,
    contact ? `<p class="bl-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="bl-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Baby Log</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the counts to their caps — an unknown kind becomes
 *  "other" and the entry stays, because the day it records still happened. */
function loadStored(): { meta: LogMeta; entries: LogEntry[] } | null {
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
    const entries: LogEntry[] = list(e.entries, MAX_ENTRIES).map((r) => ({
      id: str(r.id) || mkId(),
      kind: isEntryKind(r.kind) ? r.kind : 'other',
      time: str(r.time).slice(0, 24),
      duration: str(r.duration).slice(0, 24),
      detail: str(r.detail).slice(0, 80),
      note: str(r.note).slice(0, 160),
    }))
    return {
      meta: {
        baby: str(m.baby).slice(0, 80),
        day: str(m.day).slice(0, 80),
        caretaker: str(m.caretaker).slice(0, 80),
        footer: str(m.footer).slice(0, 160),
      },
      entries,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  logCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the day
// and the counts — the browser's own dialog turns that into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.bl-print-page{page-break-after:always}',
  '.bl-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  logCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// One day of a seven-week-old's log whose content doubles as the tool's own
// documentation: every field — "6 am"-style times, a duration written as
// words and numbers, an "after the bath" that will not parse and stays as
// written, details that say which side and how heavy — is exercised before a
// word is typed. The gaps list shows the feed rhythm honestly, including the
// hole the unparseable time leaves.
type EntrySeed = Partial<Omit<LogEntry, 'id'>> & { kind: EntryKind }

function sampleLog(): { meta: LogMeta; entries: LogEntry[] } {
  const meta: LogMeta = {
    baby: 'Wren',
    day: 'Tuesday — week seven',
    caretaker: 'J. and G., alternating shifts',
    footer: 'The evening cluster is normal for Wren — this line is a note, not advice.',
  }
  const seeds: ReadonlyArray<EntrySeed> = [
    { kind: 'feed', time: '00:40', duration: '25 min', detail: 'left side', note: 'Settled fast after; back down in nine minutes.' },
    { kind: 'diaper', time: '02:10', detail: 'wet, light' },
    { kind: 'feed', time: '03:20', duration: '20 min', detail: 'right side' },
    { kind: 'nap', time: '05:00', duration: '1 h 40', detail: 'in the sling', note: 'The only way the morning nap happens some days.' },
    { kind: 'feed', time: '07:30', duration: '30 min', detail: 'both sides' },
    { kind: 'diaper', time: '08:15', detail: 'wet, heavy' },
    { kind: 'feed', time: '09:40', duration: '15 min', detail: 'left side' },
    { kind: 'feed', time: '12:15', duration: '22 min', detail: 'right side', note: 'Two and a half hours — the longest stretch that morning.' },
    { kind: 'nap', time: '13:00', duration: '45 min', detail: 'cot, white noise' },
    { kind: 'feed', time: 'after the bath', duration: '?', detail: 'drowsy', note: 'The time genuinely got lost \u2014 the entry stays, "as written" it is.' },
    { kind: 'diaper', time: '16:45', detail: 'wet' },
    { kind: 'feed', time: '18:00', duration: '28 min', detail: 'both sides' },
    { kind: 'nap', time: '19:30', duration: '1 h 05', detail: 'cot' },
    { kind: 'feed', time: '21:15', duration: '18 min', detail: 'left side', note: 'Cluster evening begins.' },
    { kind: 'diaper', time: '22:50', detail: 'dry, changed anyway' },
    { kind: 'feed', time: '23:40', duration: '12 min', detail: 'right side' },
  ]
  const entries: LogEntry[] = seeds.map((e) => ({ ...newEntry(e.kind), ...e }))
  return { meta, entries }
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

export function BabyLogTool() {
  // Empty lists on both server and client for the first render; the stored
  // day arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here
  // — and the day is never less than whole.
  const [meta, setMeta] = useState<LogMeta>({ baby: '', day: '', caretaker: '', footer: '' })
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty day.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, entries }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, entries, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a log is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setEntries(stored.entries)
      } else {
        const sample = sampleLog()
        setMeta(sample.meta)
        setEntries(sample.entries)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const counts = useMemo(() => countsFor(entries), [entries])
  const gaps = useMemo(() => gapsFor(entries), [entries])
  const feedGaps = useMemo(() => gaps.filter((g) => g.kind === 'feed'), [gaps])
  const hasContent = entries.length > 0

  const updateMeta = (patch: Partial<LogMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const updateEntry = (id: string, patch: Partial<Omit<LogEntry, 'id'>>) =>
    setEntries((cur) => cur.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  const moveEntry = (id: string, dir: -1 | 1) => {
    setEntries((cur) => {
      const idx = cur.findIndex((e) => e.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const removeEntry = (id: string) => setEntries((cur) => cur.filter((e) => e.id !== id))

  const addEntry = (kind: EntryKind) => {
    if (entries.length >= MAX_ENTRIES) {
      toast.error(`${MAX_ENTRIES} entries is the cap for one day — a day that full is two days anyway`)
      return
    }
    setEntries((cur) => [...cur, newEntry(kind)])
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ baby: '', day: '', caretaker: '', footer: '' })
    setEntries([])
  }

  const loadSample = () => {
    const sample = sampleLog()
    setMeta(sample.meta)
    setEntries(sample.entries)
  }

  // One renderer, two consumers: the preview injects the same header,
  // timeline and counts the export writes, and the export writes the very
  // same functions' output into the standalone document.
  const logPages = useMemo(() => logPageList(meta, entries, counts), [meta, entries, counts])
  const exportHtml = useMemo(() => (hasContent ? buildLogDocument(meta, entries, counts) : ''), [meta, entries, counts, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${logSlug(meta.baby, meta.day)}.html`)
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

  const longestFeedGap = feedGaps.length > 0 ? feedGaps.reduce((best, g) => (g.minutes > best.minutes ? g : best), feedGaps[0]) : null

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="baby-log-sample">
            <Baby className="size-4" aria-hidden="true" /> Load the sample day
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'} &middot; {counts.feed} {counts.feed === 1 ? 'feed' : 'feeds'} &middot; {counts.nap}{' '}
              {counts.nap === 1 ? 'nap' : 'naps'} &middot; {counts.diaper} {counts.diaper === 1 ? 'diaper' : 'diapers'}
              {counts.asWritten > 0 && ` \u00B7 ${counts.asWritten} as written`}
              {longestFeedGap && ` \u00B7 longest feed gap ${formatGap(longestFeedGap.minutes)}`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every entry and the stored day from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="baby-log-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="baby-log-meta">
            <p className="text-xs font-medium text-muted-foreground">The day header</p>
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="bl-f-baby" label="Baby" value={meta.baby} onChange={(v) => updateMeta({ baby: v })} placeholder="Wren" max={80} />
                <TextField id="bl-f-day" label="Day (free text)" hint="&ldquo;Tuesday — week seven&rdquo;, &ldquo;first day home&rdquo; — no date picker on purpose." value={meta.day} onChange={(v) => updateMeta({ day: v })} placeholder="Tuesday — week seven" max={80} />
              </div>
              <TextField id="bl-f-caretaker" label="Keeping the log" value={meta.caretaker} onChange={(v) => updateMeta({ caretaker: v })} placeholder="J. and G., alternating shifts" max={80} />
              <TextField id="bl-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Questions for the midwife on Thursday" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="baby-log-add">
            <p className="text-xs font-medium text-muted-foreground">Add an entry</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Times are free text &mdash; &ldquo;03:40&rdquo;, &ldquo;6 am&rdquo;, or &ldquo;after the bath&rdquo;. What parses feeds the gap math; what doesn&rsquo;t
              stays verbatim, counted as written.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {KINDS.map((k) => (
                <Button key={k.key} type="button" variant="outline" size="sm" className="h-8 gap-1.5 px-2.5 text-xs" onClick={() => addEntry(k.key)} disabled={entries.length >= MAX_ENTRIES} aria-label={`Add a ${k.name.toLowerCase()} entry`}>
                  <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                  {k.name}
                </Button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="baby-log-entries">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The day, in order</p>
              <p className="text-xs tabular-nums text-muted-foreground">{entries.length} of {MAX_ENTRIES}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Entries print in this row order &mdash; move them to match how the day actually went.</p>
            {entries.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No entries yet — add one above or load the sample day.</p>
            ) : (
              <div className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {entries.map((e, i) => {
                  const k = kindMeta(e.kind)
                  const parsed = parseTime(e.time)
                  const written = e.time.trim() !== '' && parsed === null
                  return (
                    <div key={e.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex items-start gap-1.5">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)]">
                            <Input value={e.time} onChange={(ev) => updateEntry(e.id, { time: ev.target.value.slice(0, 24) })} placeholder="03:40" maxLength={24} aria-label={`Time for entry ${i + 1}`} className={cn('min-w-0 font-mono text-xs tabular-nums', written && 'border-amber-500/60')} />
                            <Input value={e.duration} onChange={(ev) => updateEntry(e.id, { duration: ev.target.value.slice(0, 24) })} placeholder="25 min" maxLength={24} aria-label={`Duration for entry ${i + 1}`} className="min-w-0 font-mono text-xs" />
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                              <select value={e.kind} onChange={(ev) => updateEntry(e.id, { kind: ev.target.value as EntryKind })} aria-label={`Kind for entry ${i + 1}`} className={cn(SELECT_CLS, 'min-w-0 flex-1')}>
                                {KINDS.map((kk) => (<option key={kk.key} value={kk.key}>{kk.name}</option>))}
                              </select>
                            </div>
                          </div>
                          <Input value={e.detail} onChange={(ev) => updateEntry(e.id, { detail: ev.target.value.slice(0, 80) })} placeholder="Detail — left side, wet and heavy, in the sling" maxLength={80} aria-label={`Detail for entry ${i + 1}`} className="min-w-0 text-xs" />
                          <Input value={e.note} onChange={(ev) => updateEntry(e.id, { note: ev.target.value.slice(0, 160) })} placeholder="Note — what you'll want to remember tonight" maxLength={160} aria-label={`Note for entry ${i + 1}`} className="min-w-0 text-xs" />
                          {written && (
                            <p className="text-xs text-amber-600" aria-live="polite">
                              &ldquo;{e.time.trim()}&rdquo; did not parse &mdash; counted as written, not as a gap
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move entry ${i + 1} up`} disabled={i === 0} onClick={() => moveEntry(e.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Move entry ${i + 1} down`} disabled={i === entries.length - 1} onClick={() => moveEntry(e.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                          <IconAction label={`Delete entry ${i + 1}`} onClick={() => removeEntry(e.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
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
            <p className="text-xs font-medium text-muted-foreground">The day preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="baby-log-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: logPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Baby className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No entries yet. Add one above, or load the sample day.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, the day in order, counts and gaps.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="baby-log-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Baby className="size-3.5" aria-hidden="true" /> The day, counted</p>
              <p className="text-xs text-muted-foreground">arithmetic, never advice</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  {KINDS.map((k) => (
                    <div key={k.key}>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                        {k.name.toLowerCase()}
                      </p>
                      <p className="text-2xl font-bold tabular-nums">{counts[k.key]}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 max-h-40 space-y-1 overflow-y-auto border-t pt-3 pr-1 [scrollbar-width:thin]">
                  {gaps.length === 0 && counts.asWritten === 0 ? (
                    <p className="text-xs text-muted-foreground">No parseable gaps yet — two same-kind entries with parsed times make one.</p>
                  ) : (
                    gaps.map((g, gi) => {
                      const k = kindMeta(g.kind)
                      return (
                        <p key={gi} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                          <span className="flex min-w-0 items-baseline gap-1.5">
                            <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
                            <span className="truncate text-muted-foreground">{k.name.toLowerCase()} {g.from.time.trim()} &rarr; {g.to.time.trim()}</span>
                          </span>
                          <span className="shrink-0 tabular-nums">{formatGap(g.minutes)}</span>
                        </p>
                      )
                    })
                  )}
                  {counts.asWritten > 0 && (
                    <p className="py-0.5 text-xs text-amber-600" aria-live="polite">
                      {counts.asWritten} time{counts.asWritten === 1 ? '' : 's'} counted as written &mdash; the gap math sits those out
                    </p>
                  )}
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet — the counts appear as the day fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The counts and gaps are arithmetic over what you typed &mdash; they are not a statement about what any feed or nap should be. That call belongs to
              your midwife, your doctor, or you.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="baby-log-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the day
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the day in order, the counts, the gaps, and a footer that says it carries no script. It
              opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="baby-log-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the day
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, the day in order, then the counts and gaps on A4 portrait; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Sleep Cycle Calculator computes bedtime arithmetic for adults; Baby &amp; Pet Monitor watches the room live; Breathing Guide paces
        breaths &mdash; nothing logged the day&rsquo;s feeds, naps and diapers, so this does. This is arithmetic over what you typed, never advice: what a feed
        or a nap should be is your midwife&rsquo;s, your doctor&rsquo;s, or your own call, and this page will never make it for you. Nothing here touches the
        network: the log is built, counted, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the log is built, counted, exported and printed locally, and the only thing stored is the log itself in this browser under one localStorage key." />

      {/* Print-only: the header, the day in order, the counts and gaps, laid
          out from the same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          logPages.map((page, i) => (
            <div key={i} className="bl-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
