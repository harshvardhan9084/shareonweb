'use client'

// Rent Ledger — the landlord's rent book, kept honestly, in this tab: a
// ledger name ("the two flats on Maple") and an optional landlord line,
// both carried onto the export and the printout; up to twelve tenants, each
// a free-text name, a free-text property ("Flat 1"), a monthly rent as
// plain text — "₹12,500" and "$1,499.50" strip clean and count, "varies —
// winter months" stays verbatim, flagged amber, sits out of every total —
// and a free-text start note; and up to 24 month columns with free-text
// labels ("Jul 2026", "Dec") — no date picker, on purpose. Between them
// sits the marks grid: one cell per tenant per month, cycling blank → paid
// → partial → unpaid → blank, with constant dot colors — green paid, amber
// partial, rust unpaid — and the name column sticking on phones while the
// months scroll. The arithmetic is honest or it is absent: per tenant,
// paid, partial and unpaid counts and a balance of rent × unpaid months,
// printed only when the rent parses, under the rule printed above the
// table — the balance counts unpaid months only; partial months print
// separately and settle by hand. The ledger band totals the rents that
// parse (rents as written sit out, counted in an amber line) and counts
// unpaid months across all tenants; the arrears watchlist lists everyone
// with an unpaid month, in manual row order — the ledger never reorders.
// Amber flags are counted, never blocking: duplicate tenant names,
// duplicate month labels, rents that do not parse, partial months; blanks
// are blanks, never assumed paid or owed. One renderer builds the book and
// feeds every consumer — the live preview, the standalone HTML export with
// zero JavaScript, and the print path on A4 landscape (the mark rows need
// the width) — so the sheet you look at is the sheet you get. Deleting a
// tenant or a month takes its marks with it, and the toast says how many;
// erasing everything is two steps. Storage is this browser only, under one
// localStorage key (kontivo-rent-ledger-v1); the saved book and the JSON
// import both pass the same strict validator, which refuses a defective
// ledger by name rather than apply it half-way. A sample — the two flats
// on Maple, four tenants × six months, mixed marks with partials, unpaid
// runs, blanks and one rent as written — loads on first visit only. And
// the page says plainly what it is not: no money moves here and this is
// not a payment processor — the book remembers what happened and what is
// owed, as written. The neighbors are named: Expense Tracker scores money
// after it is spent, Invoice raises one bill, Bill Split splits one dinner
// — nothing kept a landlord's rent book; this one does.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, Download, House, Plus, Printer, RotateCcw, Trash2, TriangleAlert, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** One month's mark on one tenant's row. Blank is the absence of a mark —
 *  the key is simply left out of the record, never stored as a fourth
 *  value that could be misread as "paid" or "owed". */
type MarkKind = 'paid' | 'partial' | 'unpaid'

/** One tenant row: free text everywhere except the rent, which is
 *  plain-number text — what parses counts, what doesn't stays as written,
 *  flagged amber, out of every total. */
interface Tenant {
  id: string
  name: string
  /** Free text — "Flat 1", "Flat 2, rear room", whatever the book calls it. */
  unit: string
  rent: string
  /** Free-text start note, carried through the section untouched. */
  note: string
}

/** One month column: a free-text label ("Jul 2026", "Dec") — no date
 *  picker, on purpose. */
interface MonthCol {
  id: string
  label: string
}

/** The whole persisted book — the storage key, the JSON export and the
 *  JSON import all agree on it. Marks are keyed "tenantId::monthId"; ids
 *  keep to letters, numbers, dashes and underscores (mkId and the
 *  validator both enforce it), so the "::" separator is unambiguous and a
 *  key names exactly one cell. */
interface RentLedgerStore {
  ledgerName: string
  landlord: string
  tenants: Tenant[]
  months: MonthCol[]
  marks: Record<string, MarkKind>
}

/** One tenant, computed: the parsed rent (null when blank or unparseable),
 *  the honest counts over the months that exist, and the balance —
 *  rent × unpaid — claimed only when the rent parses. */
interface TenantView {
  tenant: Tenant
  name: string
  rent: number | null
  rentBlank: boolean
  rentWritten: boolean
  paid: number
  partial: number
  unpaid: number
  blank: number
  balance: number | null
  dupName: boolean
}

/** The whole book, computed once for every consumer — the live cards, the
 *  preview, the export document and the print pages all read these
 *  numbers, so nothing can drift. */
interface LedgerView {
  tenants: TenantView[]
  dupTenants: Array<{ name: string; count: number }>
  dupMonths: Array<{ name: string; count: number }>
  rentsWritten: number
  /** Sum over the rents that parse — null when none do (no total claimed). */
  totalRent: number | null
  unpaidTotal: number
  partialTotal: number
  blankTotal: number
  markTotal: number
  /** Tenants with an unpaid month, in manual row order. */
  watch: TenantView[]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-rent-ledger-v1'
const MAX_TENANTS = 12
const MAX_MONTHS = 24

/** The cycling order of one cell: blank → paid → partial → unpaid → blank.
 *  Blank is null — the absence of a mark. */
const MARK_ORDER: ReadonlyArray<MarkKind | null> = [null, 'paid', 'partial', 'unpaid']

const MARK_TEXT: Record<MarkKind, string> = {
  paid: 'paid in full',
  partial: 'partial',
  unpaid: 'unpaid',
}

// The book's fixed look: the house paper ground, ink text, one green
// accent — the export and the printout wear it; the live page wears the
// app's own theme, because the inputs are inputs, not a paper mock. The
// dot colors are constant wherever a mark shows, in the grid, the preview,
// the export and the printout: green paid, amber partial, rust unpaid —
// and amber (#b45309) doubles as the honest-flag color.
const RL_BG = '#fbf7ee'
const RL_TEXT = '#241c11'
const RL_MUTED = '#6f6455'
const RL_ACCENT = '#33604a'
const RL_EDGE = 'rgba(36,28,17,.14)'
const RL_PAID = '#33604a'
const RL_PARTIAL = '#b45309'
const RL_UNPAID = '#a14536'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'rent-ledger-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'rent-ledger-print-root'

const ID_RE = /^[\w-]+$/

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  export document — no exceptions. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/**
 * Parse a rent honestly: one leading currency mark (₹ $ € £ ¥) strips,
 * then commas and spaces strip — "₹12,500" and "$1,499.50" both parse —
 * and anything else ("varies — winter months", "6,500 + water, see note")
 * returns null. The caller keeps the text verbatim, flags it amber and
 * never forces it into arithmetic.
 */
function parseRent(raw: string): number | null {
  const t = raw.trim().replace(/^[$€£¥₹]/, '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** Money prints with the grouping people know; a rent has at most two
 *  decimals, so rent × a whole count of months is exact at two. */
function fmtMoney(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

function markKey(tenantId: string, monthId: string): string {
  return `${tenantId}::${monthId}`
}

function nextMark(cur: MarkKind | null): MarkKind | null {
  const i = MARK_ORDER.indexOf(cur)
  return MARK_ORDER[(i + 1) % MARK_ORDER.length]
}

/** Marks belong to the cell they name: deleting a tenant takes every mark
 *  whose key starts with its id, deleting a month every mark whose key
 *  ends with its id. Ids hold no colons, so the "::" guard makes both
 *  exact — "t1" never eats "t11"'s marks. */
function stripTenantMarks(marks: Record<string, MarkKind>, tenantId: string): Record<string, MarkKind> {
  const out: Record<string, MarkKind> = {}
  for (const [k, v] of Object.entries(marks)) {
    if (!k.startsWith(`${tenantId}::`)) out[k] = v
  }
  return out
}

function stripMonthMarks(marks: Record<string, MarkKind>, monthId: string): Record<string, MarkKind> {
  const out: Record<string, MarkKind> = {}
  for (const [k, v] of Object.entries(marks)) {
    if (!k.endsWith(`::${monthId}`)) out[k] = v
  }
  return out
}

/** Duplicated free-text values, first-seen original kept for the flag
 *  line, counted in manual order — flagged, never blocked. Empty values
 *  never collide. */
function dupList(values: string[]): Array<{ name: string; count: number }> {
  const counts = new Map<string, { name: string; count: number }>()
  for (const v of values) {
    const key = v.trim().toLowerCase()
    if (key === '') continue
    const cur = counts.get(key)
    if (cur) cur.count += 1
    else counts.set(key, { name: v.trim(), count: 1 })
  }
  return [...counts.values()].filter((d) => d.count > 1)
}

// ---------- the honest math, computed once ----------

/**
 * The whole book, computed once. Nothing is invented: a rent that is blank
 * claims no balance (a dash, never a guess); a rent that does not parse is
 * counted "as written" and sits out of every total; the balance is rent ×
 * unpaid months and is claimed only when the rent parses — partial months
 * never enter it, they settle by hand; blanks stay blank. Everything sits
 * in manual order — the ledger never reorders.
 */
function computeLedgerView(state: RentLedgerStore): LedgerView {
  const dupTenants = dupList(state.tenants.map((t) => t.name))
  const dupMonths = dupList(state.months.map((m) => m.label))
  const dupKeys = new Set(dupTenants.map((d) => d.name.toLowerCase()))

  const tenants: TenantView[] = state.tenants.map((t) => {
    const name = t.name.trim()
    const rentRaw = t.rent.trim()
    const rent = rentRaw === '' ? null : parseRent(rentRaw)
    let paid = 0
    let partial = 0
    let unpaid = 0
    let blank = 0
    for (const m of state.months) {
      const mark = state.marks[markKey(t.id, m.id)]
      if (mark === 'paid') paid += 1
      else if (mark === 'partial') partial += 1
      else if (mark === 'unpaid') unpaid += 1
      else blank += 1
    }
    return {
      tenant: t,
      name: name !== '' ? name : 'unnamed tenant',
      rent,
      rentBlank: rentRaw === '',
      rentWritten: rentRaw !== '' && rent === null,
      paid,
      partial,
      unpaid,
      blank,
      balance: rent !== null ? rent * unpaid : null,
      dupName: name !== '' && dupKeys.has(name.toLowerCase()),
    }
  })

  let rentsWritten = 0
  let parsedRents = 0
  let totalRent = 0
  let unpaidTotal = 0
  let partialTotal = 0
  let blankTotal = 0
  let markTotal = 0
  for (const tv of tenants) {
    if (tv.rentWritten) rentsWritten += 1
    if (tv.rent !== null) {
      parsedRents += 1
      totalRent += tv.rent
    }
    unpaidTotal += tv.unpaid
    partialTotal += tv.partial
    blankTotal += tv.blank
    markTotal += tv.paid + tv.partial + tv.unpaid
  }

  return {
    tenants,
    dupTenants,
    dupMonths,
    rentsWritten,
    totalRent: parsedRents > 0 ? totalRent : null,
    unpaidTotal,
    partialTotal,
    blankTotal,
    markTotal,
    watch: tenants.filter((tv) => tv.unpaid > 0),
  }
}

/** The per-tenant counts line, honest in every branch: the balance prints
 *  only when the rent parses — unpaid × rent — and a blank or as-written
 *  rent prints why no balance is claimed. */
function countsLineText(tv: TenantView): string {
  const counts = `${tv.paid} paid \u00B7 ${tv.partial} partial \u00B7 ${tv.unpaid} unpaid`
  if (tv.rent !== null) {
    const balancePart =
      tv.unpaid > 0
        ? `balance ${fmtMoney(tv.rent * tv.unpaid)} (${tv.unpaid} \u00D7 ${fmtMoney(tv.rent)})`
        : 'balance 0 \u2014 nothing owed as written'
    return `${counts} \u2014 ${balancePart}`
  }
  return `${counts} \u2014 ${tv.rentBlank ? 'no rent written \u2014 no balance claimed' : 'rent as written \u2014 no balance claimed'}`
}

// ---------- the renderer: one renderer, every consumer ----------
// rlCss(), headerMarkup(), bandMarkup(), stripMarkup(), tenantMarkup(),
// watchlistMarkup(), dupMonthsFlagMarkup(), docBodyMarkup() and
// buildLedgerDocument() are the single source for what this book is — the
// live preview, the exported file and the print pages all render their
// output, so nothing about the ledger is ever implemented twice and the
// file cannot drift from the counts and balances the page shows.

function rlCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;padding:2.2rem 1.8rem;background:${RL_BG};color:${RL_TEXT};font-family:${SANS_STACK};line-height:1.6}`,
    `${prefix}.rl-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${RL_ACCENT}}`,
    `${prefix}.rl-cover-title{margin:0;font-size:1.9rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.rl-landlord{margin:.5rem 0 0;font-size:.9rem;color:${RL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.rl-rule-mark{width:4rem;height:3px;border-radius:999px;background:${RL_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.rl-stance{margin:.4rem 0 0;font-size:.85rem;color:${RL_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.rl-section-title{margin:1.5rem 0 .7rem;font-size:1.2rem;font-weight:700;padding-top:1.1rem;border-top:1px solid ${RL_EDGE};page-break-after:avoid}`,
    `${prefix}.rl-band{width:100%;border-collapse:collapse;font-size:.9rem;margin:0 0 .5rem}`,
    `${prefix}.rl-band th{text-align:left;font-size:.8rem;font-weight:600;color:${RL_TEXT};padding:.4rem .6rem .4rem 0;vertical-align:top;width:12rem}`,
    `${prefix}.rl-band td{padding:.4rem 0;overflow-wrap:anywhere;vertical-align:top;font-variant-numeric:tabular-nums}`,
    `${prefix}.rl-flag{margin:.4rem 0 .9rem;padding:.55rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.rl-flag p{margin:.2rem 0}`,
    `${prefix}.rl-tenant{margin:0 0 1.4rem;page-break-inside:avoid;break-inside:avoid}`,
    `${prefix}.rl-tenant-name{margin:0;font-size:1.02rem;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.rl-tenant-sub{margin:.15rem 0 .5rem;font-size:.85rem;color:${RL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.rl-written{color:${RL_PARTIAL};font-style:italic}`,
    `${prefix}.rl-strip-wrap{overflow-x:auto;margin:0 0 .5rem}`,
    `${prefix}.rl-strip{border-collapse:separate;border-spacing:0;width:100%;font-size:.8rem}`,
    `${prefix}.rl-strip th{font-size:.62rem;font-weight:600;color:${RL_MUTED};border-bottom:1px solid rgba(36,28,17,.25);padding:.25rem .2rem;text-align:center;overflow-wrap:anywhere}`,
    `${prefix}.rl-strip .rl-strip-name{width:7rem;min-width:7rem;text-align:left;font-size:.66rem;letter-spacing:.08em;text-transform:uppercase}`,
    `${prefix}.rl-strip td{border-bottom:1px solid ${RL_EDGE};padding:.42rem .2rem;text-align:center}`,
    `${prefix}.rl-dot{display:inline-block;width:.62rem;height:.62rem;border-radius:999px;vertical-align:middle}`,
    `${prefix}.rl-blank{color:${RL_MUTED}}`,
    `${prefix}.rl-counts{margin:.2rem 0 0;font-size:.88rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.rl-note{margin:.5rem 0 .9rem;font-size:.82rem;color:rgba(36,28,17,.55);font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.rl-empty{margin:.5rem 0;font-size:.9rem;color:${RL_MUTED};font-style:italic}`,
    `${prefix}.rl-watch{list-style:none;margin:0 0 .4rem;padding:0}`,
    `${prefix}.rl-watch li{margin:0 0 .5rem;padding:.45rem .7rem;border-left:3px solid ${RL_UNPAID};background:rgba(161,69,54,.06);font-size:.9rem;overflow-wrap:anywhere;page-break-inside:avoid}`,
    `${prefix}.rl-contact{margin:0 0 1rem;font-size:.9rem;color:${RL_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.rl-foot{margin:1.5rem 0 2.4rem;padding-top:1rem;border-top:1px solid ${RL_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${RL_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the ledger name as typed (or the honest default), the
 *  landlord line when written, the counts, and the one sentence that says
 *  what this page is not. */
function headerMarkup(state: RentLedgerStore, view: LedgerView): string {
  const bits = [
    `${view.tenants.length} ${view.tenants.length === 1 ? 'tenant' : 'tenants'}`,
    `${state.months.length} ${state.months.length === 1 ? 'month' : 'months'}`,
    `${view.markTotal} ${view.markTotal === 1 ? 'mark' : 'marks'}`,
    `${view.unpaidTotal} unpaid ${view.unpaidTotal === 1 ? 'month' : 'months'}`,
  ]
  const landlord = state.landlord.trim()
  return [
    '<header class="rl-cover">',
    `<p class="rl-kicker">Rent ledger \u00B7 ${bits.join(' \u00B7 ')}</p>`,
    `<h1 class="rl-cover-title">${escapeHtml(state.ledgerName.trim() || 'The rent book')}</h1>`,
    landlord !== '' ? `<p class="rl-landlord">${escapeHtml(landlord)}</p>` : '',
    '<div class="rl-rule-mark" aria-hidden="true"></div>',
    '<p class="rl-stance">No money moves here and this is not a payment processor \u2014 the book remembers what happened and what is owed, as written.</p>',
    '</header>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The ledger band: the total over the rents that parse (never over the
 *  rents as written), unpaid and partial months across all tenants, and
 *  the blanks counted as blanks. Rents that do not parse sit out of the
 *  total, named in the amber line. */
function bandMarkup(view: LedgerView): string {
  const totalCell =
    view.totalRent !== null
      ? `${fmtMoney(view.totalRent)} across the rents that parse`
      : 'no total claimed \u2014 no rent on the book parses'
  const rows: Array<[string, string]> = [
    ['Total monthly rent', totalCell],
    ['Unpaid months', `${view.unpaidTotal} across all tenants`],
    ['Partial months', `${view.partialTotal} \u2014 they print separately and settle by hand`],
    ['Blank months', `${view.blankTotal} \u2014 blank is blank, never assumed paid or owed`],
  ]
  const body = rows.map(([k, v]) => `<tr><th scope="row">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join('')
  const amber =
    view.rentsWritten > 0
      ? `<div class="rl-flag"><p>${view.rentsWritten} ${view.rentsWritten === 1 ? 'rent' : 'rents'} as written ${view.rentsWritten === 1 ? 'sits' : 'sit'} out of the total \u2014 counted, never blocked.</p></div>`
      : ''
  return [`<table class="rl-band"><tbody>${body}</tbody></table>`, amber].filter((l) => l !== '').join('\n')
}

/** One tenant's mark row: the free-text month labels as typed (an unnamed
 *  month prints a dash) over the constant dots — green paid, amber
 *  partial, rust unpaid, a middle dot for blank. */
function stripMarkup(tenantId: string, months: MonthCol[], marks: Record<string, MarkKind>): string {
  const head = `<tr><th class="rl-strip-name" scope="col">Month</th>${months
    .map((m) => {
      const label = m.label.trim()
      return `<th scope="col">${label !== '' ? escapeHtml(label) : '<span class="rl-blank">\u2014</span>'}</th>`
    })
    .join('')}</tr>`
  const row = `<tr><th class="rl-strip-name" scope="row">Marks</th>${months
    .map((m) => {
      const mark = marks[markKey(tenantId, m.id)]
      const inner = mark === 'paid' || mark === 'partial' || mark === 'unpaid' ? dotHtml(mark) : '<span class="rl-blank">\u00B7</span>'
      return `<td>${inner}</td>`
    })
    .join('')}</tr>`
  return `<div class="rl-strip-wrap"><table class="rl-strip"><thead>${head}</thead><tbody>${row}</tbody></table></div>`
}

function dotHtml(mark: MarkKind): string {
  const color = mark === 'paid' ? RL_PAID : mark === 'partial' ? RL_PARTIAL : RL_UNPAID
  return `<span class="rl-dot" style="background:${color}" aria-hidden="true"></span>`
}

/** One tenant's section: the name and unit as typed, the rent line
 *  (verbatim, "as written" when it does not parse), the amber flags this
 *  row raises, the mark row, and the counts with the balance — only where
 *  the arithmetic can honestly claim one. */
function tenantMarkup(tv: TenantView, index: number, months: MonthCol[], marks: Record<string, MarkKind>): string {
  const t = tv.tenant
  const unit = t.unit.trim()
  const note = t.note.trim()
  const rentRaw = t.rent.trim()
  const rentLine =
    rentRaw === ''
      ? '<span class="rl-blank">no rent written \u2014 no balance claimed</span>'
      : tv.rent !== null
        ? `rent ${escapeHtml(rentRaw)} a month`
        : `rent ${escapeHtml(rentRaw)} <span class="rl-written">(as written \u2014 sits out of every total, no balance claimed)</span>`
  const subBits: string[] = []
  if (unit !== '') subBits.push(escapeHtml(unit))
  if (note !== '') subBits.push(`note: ${escapeHtml(note)}`)
  const flags: string[] = []
  if (tv.dupName) {
    flags.push(`<p>&ldquo;${escapeHtml(t.name.trim())}&rdquo; is also another tenant&rsquo;s name here &mdash; counted, never blocked.</p>`)
  }
  return [
    '<section class="rl-tenant">',
    `<h3 class="rl-tenant-name">${index + 1} \u00B7 ${escapeHtml(tv.name)}</h3>`,
    `<p class="rl-tenant-sub">${rentLine}${subBits.length > 0 ? ` \u00B7 ${subBits.join(' \u00B7 ')}` : ''}</p>`,
    flags.length > 0 ? `<div class="rl-flag">${flags.join('')}</div>` : '',
    months.length > 0 ? stripMarkup(t.id, months, marks) : '<p class="rl-empty">No months on the book yet \u2014 the mark row starts with the first month.</p>',
    `<p class="rl-counts">${escapeHtml(countsLineText(tv))}</p>`,
    '</section>',
  ].join('\n')
}

/** The arrears watchlist: everyone with an unpaid month, in manual row
 *  order — the ledger never reorders. The balance prints only when the
 *  rent parses; otherwise the reason it doesn't. */
function watchlistMarkup(view: LedgerView): string {
  if (view.watch.length === 0) {
    return '<p class="rl-empty">No unpaid months on the book \u2014 everyone is square as written.</p>'
  }
  const items = view.watch.map((tv) => {
    const unit = tv.tenant.unit.trim()
    const who = unit !== '' ? `${escapeHtml(tv.name)} \u00B7 ${escapeHtml(unit)}` : escapeHtml(tv.name)
    const owed =
      tv.rent !== null
        ? `balance ${fmtMoney(tv.rent * tv.unpaid)} (${tv.unpaid} \u00D7 ${fmtMoney(tv.rent)})`
        : tv.rentBlank
          ? 'no rent written \u2014 no balance claimed'
          : 'rent as written \u2014 no balance claimed'
    return `<li><strong>${who}</strong> \u2014 ${tv.unpaid} ${tv.unpaid === 1 ? 'month' : 'months'} unpaid \u2014 ${escapeHtml(owed)}</li>`
  })
  return [`<ul class="rl-watch">${items.join('')}</ul>`, '<p class="rl-note">Listed in the order the rows sit \u2014 the ledger never reorders.</p>'].join('\n')
}

function dupMonthsFlagMarkup(view: LedgerView): string {
  if (view.dupMonths.length === 0) return ''
  return `<div class="rl-flag">${view.dupMonths
    .map((d) => `<p>${d.count} months share the label &ldquo;${escapeHtml(d.name)}&rdquo; &mdash; counted, never blocked.</p>`)
    .join('')}</div>`
}

function docBodyMarkup(state: RentLedgerStore, view: LedgerView): string {
  return [
    headerMarkup(state, view),
    '<h2 class="rl-section-title">The ledger band</h2>',
    bandMarkup(view),
    '<h2 class="rl-section-title">The rent book</h2>',
    '<p class="rl-note">The balance counts unpaid months only; partial months print separately and settle by hand \u2014 and a blank stays blank, never assumed paid or owed.</p>',
    dupMonthsFlagMarkup(view),
    view.tenants.length === 0
      ? '<p class="rl-empty">No tenants on the book yet \u2014 the rent book starts with the first row.</p>'
      : view.tenants.map((tv, i) => tenantMarkup(tv, i, state.months, state.marks)).join('\n'),
    '<h2 class="rl-section-title">The arrears watchlist</h2>',
    watchlistMarkup(view),
    state.landlord.trim() !== '' ? `<p class="rl-contact">${escapeHtml(state.landlord.trim())}</p>` : '',
    '<footer class="rl-foot"><span>Built with ShareOnWeb&#8217;s Rent Ledger</span><span>This file carries no JavaScript.</span></footer>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the band, one
// section per tenant, the watchlist — and zero JavaScript, because a rent
// book's navigation is scrolling and paper, which is what pages do without
// script. The print block inside the file lays A4 landscape for anyone who
// prints the export directly: the mark rows need the width.
function buildLedgerDocument(state: RentLedgerStore, view: LedgerView): string {
  const docTitle = escapeHtml(state.ledgerName.trim() || 'Rent ledger')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.rl-root{max-width:56rem;width:100%}',
    rlCss('.rl-root', '.rl-root '),
    '@media print{.rl-section-title{page-break-after:avoid}.rl-strip-wrap{overflow:visible}.rl-tenant{page-break-inside:avoid}}',
    '@page{size:A4 landscape;margin:10mm 12mm}',
    '</style></head><body><main class="rl-root">',
    docBodyMarkup(state, view),
    '</main></body></html>',
  ].join('\n')
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  rlCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:46rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the whole book — the
// band, the tenant sections with their mark rows, the watchlist. A4
// LANDSCAPE on purpose: twenty-four month columns across a tenant need the
// width. Each tenant section keeps together across page breaks.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .rl-section-title{page-break-after:avoid}`,
  `#${PRINT_ROOT} .rl-strip-wrap{overflow:visible}`,
  `#${PRINT_ROOT} .rl-tenant{page-break-inside:avoid;break-inside:avoid}`,
  `#${PRINT_ROOT} .rl-cover-title{font-size:18pt}`,
  `#${PRINT_ROOT} .rl-section-title{font-size:12pt}`,
  '}',
  '@page{size:A4 landscape;margin:10mm 12mm}',
  rlCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- storage ----------

type LoadResult = { kind: 'empty' } | { kind: 'loaded'; store: RentLedgerStore } | { kind: 'refused'; defect: string }

/**
 * Read the key back through the strict door: the same validator the JSON
 * import uses, so a defective stored state is refused BY NAME and never
 * applied half-way. An empty key means first visit — the sample fills in.
 */
function loadStored(): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { kind: 'empty' }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return { kind: 'refused', defect: 'the saved ledger is not valid JSON' }
    }
    const res = validateLedger(parsed)
    return res.ok ? { kind: 'loaded', store: res.store } : { kind: 'refused', defect: res.defect }
  } catch {
    // storage blocked entirely — treat as a first visit
    return { kind: 'empty' }
  }
}

// ---------- the strict door: saved state and JSON import ----------

type ImportResult = { ok: true; store: RentLedgerStore } | { ok: false; defect: string }

/**
 * The whole shape is checked before anything applies: the header, every
 * tenant, every month, every mark. The first defect refuses the ledger —
 * named precisely enough to fix ("tenant 3 has no name", "the mark
 * "x::y" does not name one tenant and one month on the book") — and
 * nothing is ever applied half-way. Caps are hard: over 12 tenants or 24
 * months is a refusal, not a truncation.
 */
function validateLedger(raw: unknown): ImportResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no rent ledger at the top \u2014 it is not an object' }
  }
  const e = raw as Record<string, unknown>
  if (typeof e.ledgerName !== 'string') return { ok: false, defect: 'the ledger name is missing or not text' }
  if (typeof e.landlord !== 'string') return { ok: false, defect: 'the landlord line is missing or not text' }
  if (!Array.isArray(e.tenants)) return { ok: false, defect: 'tenants is missing or not a list' }
  if (e.tenants.length > MAX_TENANTS) {
    return { ok: false, defect: `${e.tenants.length} tenants \u2014 the ledger holds ${MAX_TENANTS}` }
  }
  const tenantIds = new Set<string>()
  const tenants: Tenant[] = []
  for (let i = 0; i < e.tenants.length; i++) {
    const rt = e.tenants[i]
    if (typeof rt !== 'object' || rt === null || Array.isArray(rt)) {
      return { ok: false, defect: `tenant ${i + 1} is not an object` }
    }
    const t = rt as Record<string, unknown>
    const id = typeof t.id === 'string' ? t.id.trim() : ''
    if (!ID_RE.test(id)) {
      return { ok: false, defect: `tenant ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (tenantIds.has(id)) return { ok: false, defect: `tenant id "${id}" appears twice` }
    if (typeof t.name !== 'string') return { ok: false, defect: `tenant ${i + 1} has no name` }
    for (const f of ['unit', 'rent', 'note'] as const) {
      if (typeof t[f] !== 'string') return { ok: false, defect: `tenant ${i + 1} has a ${f} that is not text` }
    }
    tenantIds.add(id)
    tenants.push({
      id,
      name: t.name.slice(0, 60),
      unit: (t.unit as string).slice(0, 60),
      rent: (t.rent as string).slice(0, 40),
      note: (t.note as string).slice(0, 120),
    })
  }
  if (!Array.isArray(e.months)) return { ok: false, defect: 'months is missing or not a list' }
  if (e.months.length > MAX_MONTHS) {
    return { ok: false, defect: `${e.months.length} months \u2014 the ledger holds ${MAX_MONTHS}` }
  }
  const monthIds = new Set<string>()
  const months: MonthCol[] = []
  for (let i = 0; i < e.months.length; i++) {
    const rm = e.months[i]
    if (typeof rm !== 'object' || rm === null || Array.isArray(rm)) {
      return { ok: false, defect: `month ${i + 1} is not an object` }
    }
    const m = rm as Record<string, unknown>
    const id = typeof m.id === 'string' ? m.id.trim() : ''
    if (!ID_RE.test(id)) {
      return { ok: false, defect: `month ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (monthIds.has(id)) return { ok: false, defect: `month id "${id}" appears twice` }
    if (typeof m.label !== 'string') return { ok: false, defect: `month ${i + 1} has no label` }
    monthIds.add(id)
    months.push({ id, label: m.label.slice(0, 24) })
  }
  if (typeof e.marks !== 'object' || e.marks === null || Array.isArray(e.marks)) {
    return { ok: false, defect: 'marks is missing or not an object' }
  }
  const marks: Record<string, MarkKind> = {}
  for (const [key, value] of Object.entries(e.marks as Record<string, unknown>)) {
    const sep = key.indexOf('::')
    const tenantId = sep >= 0 ? key.slice(0, sep) : ''
    const monthId = sep >= 0 ? key.slice(sep + 2) : ''
    if (tenantId === '' || monthId === '' || !tenantIds.has(tenantId) || !monthIds.has(monthId)) {
      return { ok: false, defect: `the mark "${key}" does not name one tenant and one month on the book` }
    }
    if (value !== 'paid' && value !== 'partial' && value !== 'unpaid') {
      return { ok: false, defect: `the mark "${key}" is neither paid, partial nor unpaid` }
    }
    marks[key] = value
  }
  return {
    ok: true,
    store: {
      ledgerName: e.ledgerName.slice(0, 80),
      landlord: e.landlord.slice(0, 120),
      tenants,
      months,
      marks,
    },
  }
}

// ---------- the sample ----------

// The two flats on Maple: four tenants × six months (Jul 2026…Dec 2026),
// built to exercise every branch of the arithmetic in one look — Asha all
// paid (balance 0), Bilal with a partial and two unpaid (a watchlist row
// with a balance), Rifa with an unpaid run and one blank (blank stays
// blank), and Chanda carrying the rent as written ("6,500 + water, see
// note") so the band's amber line and the no-balance branches both show
// themselves.
function sampleStore(): RentLedgerStore {
  const tenants: Tenant[] = [
    { id: 'rl-sample-t1', name: 'Asha K.', unit: 'Flat 1', rent: '12,500', note: 'whole flat, since March' },
    { id: 'rl-sample-t2', name: 'Bilal R.', unit: 'Flat 2', rent: '8,500', note: '' },
    { id: 'rl-sample-t3', name: 'Rifa R.', unit: 'Flat 2, other half', rent: '4,000', note: 'pays her half separately' },
    { id: 'rl-sample-t4', name: 'Chanda V.', unit: 'Flat 2, rear room', rent: '6,500 + water, see note', note: 'water share settles each quarter' },
  ]
  const months: MonthCol[] = [
    { id: 'rl-sample-m1', label: 'Jul 2026' },
    { id: 'rl-sample-m2', label: 'Aug 2026' },
    { id: 'rl-sample-m3', label: 'Sep 2026' },
    { id: 'rl-sample-m4', label: 'Oct 2026' },
    { id: 'rl-sample-m5', label: 'Nov 2026' },
    { id: 'rl-sample-m6', label: 'Dec 2026' },
  ]
  const marks: Record<string, MarkKind> = {
    // Asha — all six paid
    'rl-sample-t1::rl-sample-m1': 'paid',
    'rl-sample-t1::rl-sample-m2': 'paid',
    'rl-sample-t1::rl-sample-m3': 'paid',
    'rl-sample-t1::rl-sample-m4': 'paid',
    'rl-sample-t1::rl-sample-m5': 'paid',
    'rl-sample-t1::rl-sample-m6': 'paid',
    // Bilal — paid, paid, partial, unpaid, unpaid, paid
    'rl-sample-t2::rl-sample-m1': 'paid',
    'rl-sample-t2::rl-sample-m2': 'paid',
    'rl-sample-t2::rl-sample-m3': 'partial',
    'rl-sample-t2::rl-sample-m4': 'unpaid',
    'rl-sample-t2::rl-sample-m5': 'unpaid',
    'rl-sample-t2::rl-sample-m6': 'paid',
    // Rifa — paid, unpaid, unpaid, blank, paid, paid
    'rl-sample-t3::rl-sample-m1': 'paid',
    'rl-sample-t3::rl-sample-m2': 'unpaid',
    'rl-sample-t3::rl-sample-m3': 'unpaid',
    'rl-sample-t3::rl-sample-m5': 'paid',
    'rl-sample-t3::rl-sample-m6': 'paid',
    // Chanda — paid, paid, blank, partial, unpaid, unpaid
    'rl-sample-t4::rl-sample-m1': 'paid',
    'rl-sample-t4::rl-sample-m2': 'paid',
    'rl-sample-t4::rl-sample-m4': 'partial',
    'rl-sample-t4::rl-sample-m5': 'unpaid',
    'rl-sample-t4::rl-sample-m6': 'unpaid',
  }
  return {
    ledgerName: 'the two flats on Maple',
    landlord: 'Keys and repairs: ring before eight \u2014 M.',
    tenants,
    months,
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
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className="mt-1.5 h-11 sm:h-9" />
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

// ---------- the tool ----------

export function RentLedgerTool() {
  // Empty everything on both server and client for the first render; the
  // stored book arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the ledger is never less than whole.
  const [state, setState] = useState<RentLedgerStore>({ ledgerName: '', landlord: '', tenants: [], months: [], marks: {} })
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [countingOpen, setCountingOpen] = useState(false)
  // Set on erase-everything and on a refused saved book: the save effect
  // skips one round so the wiped (or defective) key is not immediately
  // rewritten from whatever is on the page.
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
  // render keeps SSR and hydration identical. A saved book is only applied
  // when the validator accepts it whole; a defective one is refused by
  // name (nothing half-applied, the page stays empty); no key means first
  // visit and the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const res = loadStored()
      if (res.kind === 'loaded') {
        setState(res.store)
      } else if (res.kind === 'refused') {
        skipSaveRef.current = true
        toast.error(`Saved ledger refused: ${res.defect} \u2014 nothing was applied`)
      } else {
        setState(sampleStore())
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // One view of the whole book for every consumer — the live cards, the
  // preview, the export document and the print pages all read these numbers.
  const view = useMemo(() => computeLedgerView(state), [state])

  const tenantViewById = useMemo(() => {
    const m = new Map<string, TenantView>()
    for (const tv of view.tenants) m.set(tv.tenant.id, tv)
    return m
  }, [view])

  // Amber flags, counted, never blocking: duplicates, rents as written,
  // partial months. Blanks are not flagged — a blank is a blank.
  const flags = useMemo(() => {
    const out: string[] = []
    for (const d of view.dupTenants) {
      out.push(`${d.count} tenants share the name \u201C${d.name}\u201D \u2014 counted, never blocked`)
    }
    for (const d of view.dupMonths) {
      out.push(`${d.count} months share the label \u201C${d.name}\u201D \u2014 counted, never blocked`)
    }
    if (view.rentsWritten > 0) {
      out.push(`${view.rentsWritten} ${view.rentsWritten === 1 ? 'rent' : 'rents'} as written ${view.rentsWritten === 1 ? 'sits' : 'sit'} out of every total`)
    }
    if (view.partialTotal > 0) {
      out.push(`${view.partialTotal} partial ${view.partialTotal === 1 ? 'month' : 'months'} on the book \u2014 they print separately and settle by hand`)
    }
    return out
  }, [view])

  const hasContent = state.tenants.length > 0 || state.months.length > 0 || state.ledgerName.trim() !== '' || state.landlord.trim() !== ''

  const patchHeader = (patch: Partial<Pick<RentLedgerStore, 'ledgerName' | 'landlord'>>) => setState((s) => ({ ...s, ...patch }))

  const patchTenant = (id: string, patch: Partial<Omit<Tenant, 'id'>>) =>
    setState((s) => ({ ...s, tenants: s.tenants.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))

  const patchMonth = (id: string, patch: Partial<Omit<MonthCol, 'id'>>) =>
    setState((s) => ({ ...s, months: s.months.map((m) => (m.id === id ? { ...m, ...patch } : m)) }))

  const addTenant = () => {
    if (state.tenants.length >= MAX_TENANTS) {
      toast.error(`The ledger holds ${MAX_TENANTS} tenants \u2014 clear a row to make room`)
      return
    }
    setState((s) => ({ ...s, tenants: [...s.tenants, { id: mkId(), name: '', unit: '', rent: '', note: '' }] }))
  }

  // Deleting a tenant takes its marks with it, and the toast names the count.
  const removeTenant = (id: string) => {
    const gone = state.tenants.find((t) => t.id === id)
    if (!gone) return
    const marksGone = state.months.filter((m) => state.marks[markKey(id, m.id)] !== undefined).length
    const name = gone.name.trim() !== '' ? `\u201C${gone.name.trim()}\u201D` : 'The unnamed tenant'
    const remaining = state.tenants.length - 1
    setState((s) => ({
      ...s,
      tenants: s.tenants.filter((t) => t.id !== id),
      marks: stripTenantMarks(s.marks, id),
    }))
    toast.info(
      `${name} removed \u2014 ${marksGone === 0 ? 'no marks went with it' : `${marksGone} ${marksGone === 1 ? 'mark' : 'marks'} went with it`}, ${remaining} ${remaining === 1 ? 'tenant' : 'tenants'} left on the book`,
    )
  }

  const addMonth = () => {
    if (state.months.length >= MAX_MONTHS) {
      toast.error(`The ledger holds ${MAX_MONTHS} months \u2014 clear a column to make room`)
      return
    }
    setState((s) => ({ ...s, months: [...s.months, { id: mkId(), label: '' }] }))
  }

  // Deleting a month column takes its marks with it, and the toast names the count.
  const removeMonth = (id: string) => {
    const gone = state.months.find((m) => m.id === id)
    if (!gone) return
    const marksGone = state.tenants.filter((t) => state.marks[markKey(t.id, id)] !== undefined).length
    const label = gone.label.trim() !== '' ? `\u201C${gone.label.trim()}\u201D` : 'The unnamed month'
    const remaining = state.months.length - 1
    setState((s) => ({
      ...s,
      months: s.months.filter((m) => m.id !== id),
      marks: stripMonthMarks(s.marks, id),
    }))
    toast.info(
      `${label} deleted \u2014 ${marksGone === 0 ? 'no marks went with it' : `${marksGone} ${marksGone === 1 ? 'mark' : 'marks'} went with it`}, ${remaining} ${remaining === 1 ? 'month' : 'months'} left on the book`,
    )
  }

  const cycleMark = (tenantId: string, monthId: string) => {
    const key = markKey(tenantId, monthId)
    setState((s) => {
      const next = nextMark(s.marks[key] ?? null)
      const marks = { ...s.marks }
      if (next === null) delete marks[key]
      else marks[key] = next
      return { ...s, marks }
    })
  }

  const wipeAll = () => {
    const erasedTenants = state.tenants.length
    const erasedMonths = state.months.length
    const erasedMarks = view.markTotal
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState({ ledgerName: '', landlord: '', tenants: [], months: [], marks: {} })
    toast.info(
      `Cleared \u2014 ${erasedTenants} ${erasedTenants === 1 ? 'tenant' : 'tenants'}, ${erasedMonths} ${erasedMonths === 1 ? 'month' : 'months'} and ${erasedMarks} ${erasedMarks === 1 ? 'mark' : 'marks'} erased from this browser`,
    )
  }

  const loadSample = () => {
    setState(sampleStore())
    toast.info('The sample ledger is on the page \u2014 it replaced whatever was here')
  }

  const importFile = async (file: File) => {
    let parsed: unknown
    try {
      parsed = JSON.parse(await file.text())
    } catch {
      toast.error(`import refused: \u201C${file.name}\u201D is not valid JSON`)
      return
    }
    const r = validateLedger(parsed)
    if (!r.ok) {
      toast.error(`import refused: ${r.defect}`)
      return
    }
    const nT = r.store.tenants.length
    const nM = r.store.months.length
    setState(r.store)
    toast.success(`Imported \u2014 ${nT} ${nT === 1 ? 'tenant' : 'tenants'}, ${nM} ${nM === 1 ? 'month' : 'months'} \u2014 it replaced what was here`)
  }

  const { pick, input: fileInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  // One renderer, three consumers: the preview injects the same book the
  // export writes, the export writes the very same functions' output into
  // the standalone document, and the print root lays it for paper.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(state, view) : ''), [state, view, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildLedgerDocument(state, view) : ''), [state, view, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'rent-ledger.html')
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
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' }), 'rent-ledger.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const gridEmpty = state.tenants.length === 0 || state.months.length === 0

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="rent-ledger-sample">
            <RotateCcw className="size-4" aria-hidden="true" /> Load the sample ledger
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {state.tenants.length} of {MAX_TENANTS} tenants &middot; {state.months.length} of {MAX_MONTHS} months &middot; {view.markTotal}{' '}
              {view.markTotal === 1 ? 'mark' : 'marks'}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the ledger \u2014 ${state.tenants.length} ${state.tenants.length === 1 ? 'tenant' : 'tenants'}, ${state.months.length} ${state.months.length === 1 ? 'month' : 'months'} and ${view.markTotal} ${view.markTotal === 1 ? 'mark' : 'marks'}?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="rent-ledger-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Erase everything
              </>
            }
          />
        )}
      </div>

      {/* The marks grid — the tool's hero, full width: one cell per tenant
          per month, cycling blank → paid → partial → unpaid → blank. The
          grid rides on minmax tracks (never fixed px), and the name column
          sticks while the months scroll on phones. */}
      <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-grid-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <House className="size-3.5" aria-hidden="true" /> The marks grid &mdash; tap a cell to cycle blank &rarr; paid &rarr; partial &rarr; unpaid
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {state.months.length} {state.months.length === 1 ? 'month' : 'months'} &times; {state.tenants.length} {state.tenants.length === 1 ? 'tenant' : 'tenants'}
          </p>
        </div>
        <div className="mt-3 overflow-x-auto rounded-lg border" data-testid="rent-ledger-grid">
          {gridEmpty ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {state.tenants.length === 0
                ? 'No tenants on the book yet \u2014 add one below, or load the sample ledger.'
                : 'No months on the book yet \u2014 add one below, or load the sample ledger.'}
            </p>
          ) : (
            <table className="w-full border-separate border-spacing-0">
              <caption className="sr-only">Marks grid &mdash; tenants by month; activate a cell to cycle blank, paid, partial and unpaid.</caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-20 w-36 min-w-36 max-w-52 border-b border-r bg-card px-3 py-1.5 text-left text-xs font-medium text-muted-foreground"
                  >
                    Tenant
                  </th>
                  {state.months.map((m) => {
                    const label = m.label.trim()
                    const marksInCol = state.tenants.filter((t) => state.marks[markKey(t.id, m.id)] !== undefined).length
                    return (
                      <th key={m.id} scope="col" className="min-w-[4rem] border-b px-1 pb-1 pt-1.5 text-center align-bottom">
                        <span
                          className={cn(
                            'block max-w-[5.5rem] truncate px-1 text-xs font-medium leading-tight',
                            label === '' && 'italic text-muted-foreground',
                          )}
                        >
                          {label !== '' ? label : 'unnamed'}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeMonth(m.id)}
                          aria-label={`Delete month ${label !== '' ? `\u201C${label}\u201D` : 'unnamed'} \u2014 ${marksInCol} ${marksInCol === 1 ? 'mark goes' : 'marks go'} with it`}
                          className="mx-auto mt-0.5 flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground sm:size-8"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {state.tenants.map((t, i) => {
                  const tv = tenantViewById.get(t.id)
                  const tenantName = t.name.trim() !== '' ? t.name.trim() : `tenant ${i + 1}`
                  return (
                    <tr key={t.id}>
                      <th
                        scope="row"
                        className="sticky left-0 z-10 w-36 min-w-36 max-w-52 border-b border-r bg-card px-3 py-1 text-left align-middle"
                      >
                        <span className={cn('block truncate text-xs font-semibold', tv?.dupName && 'text-amber-600')}>
                          {i + 1} &middot; {tenantName}
                        </span>
                        {t.unit.trim() !== '' && (
                          <span className="block truncate text-[11px] font-normal text-muted-foreground">{t.unit.trim()}</span>
                        )}
                      </th>
                      {state.months.map((m) => {
                        const mark = state.marks[markKey(t.id, m.id)] ?? null
                        const monthLabel = m.label.trim() !== '' ? m.label.trim() : 'unnamed month'
                        return (
                          <td key={m.id} className="border-b p-0.5">
                            <button
                              type="button"
                              onClick={() => cycleMark(t.id, m.id)}
                              aria-label={`Mark for ${tenantName}, ${monthLabel}: ${mark === null ? 'blank' : MARK_TEXT[mark]}. Activate to cycle to the next state.`}
                              className="flex min-h-11 w-full items-center justify-center rounded-md transition-colors hover:bg-muted/60 sm:h-9"
                            >
                              {mark === null ? (
                                <span className="text-sm text-muted-foreground/50" aria-hidden="true">
                                  &middot;
                                </span>
                              ) : (
                                <span
                                  className="size-3 rounded-full"
                                  style={{ backgroundColor: mark === 'paid' ? RL_PAID : mark === 'partial' ? RL_PARTIAL : RL_UNPAID }}
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The balance counts unpaid months only; partial months print separately and settle by hand &mdash; and a blank stays blank, never assumed paid or
          owed. The name column sticks on phones while the months scroll.
        </p>
        <div className="mt-2 border-t pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-11 gap-1.5 px-2.5 text-xs sm:h-8"
            onClick={() => setCountingOpen((o) => !o)}
            aria-expanded={countingOpen}
            data-testid="rent-ledger-counting-toggle"
          >
            {countingOpen ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />} How the counting works
          </Button>
          {countingOpen && (
            <div className="mt-1 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              <p>
                Rents are free text: &ldquo;&#8377;12,500&rdquo; and &ldquo;$1,499.50&rdquo; strip clean and count; &ldquo;varies &mdash; winter
                months&rdquo; stays as written, flagged amber, out of every total.
              </p>
              <p>
                A balance is rent &times; unpaid months, printed only when the rent parses &mdash; otherwise a dash and no number is invented. Partial
                months never enter the balance; they settle by hand.
              </p>
              <p>
                Months are free-text labels (&ldquo;Jul 2026&rdquo;, &ldquo;Dec&rdquo;) &mdash; no date picker, on purpose. Everything sits in manual
                order; the ledger never reorders.
              </p>
            </div>
          )}
        </div>
        {flags.length > 0 && (
          <div
            className="mt-3 rounded-lg border border-[#b45309]/40 bg-[#b45309]/5 px-3 py-2 text-xs leading-relaxed text-[#b45309]"
            aria-live="polite"
            data-testid="rent-ledger-flags"
          >
            <p className="flex items-center gap-1.5 font-semibold">
              <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> {flags.length} {flags.length === 1 ? 'flag' : 'flags'} &mdash; counted,
              never blocking; the book still exports and prints.
            </p>
            {flags.map((f) => (
              <p key={f}>{f}.</p>
            ))}
          </div>
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-header">
            <p className="text-xs font-medium text-muted-foreground">The ledger header</p>
            <div className="mt-3 space-y-3">
              <TextField
                id="rl-f-name"
                label="Ledger name"
                hint='Printed as typed on the export and the printout &mdash; e.g. "the two flats on Maple".'
                value={state.ledgerName}
                onChange={(v) => patchHeader({ ledgerName: v })}
                placeholder="the two flats on Maple"
                max={80}
              />
              <TextField
                id="rl-f-landlord"
                label="Landlord line (optional)"
                hint="Carried onto the export and the printout."
                value={state.landlord}
                onChange={(v) => patchHeader({ landlord: v })}
                placeholder="Keys and repairs: ring before eight &mdash; M."
                max={120}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-tenants">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The tenants</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {state.tenants.length} of {MAX_TENANTS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Up to twelve rows, in the order you enter them &mdash; the ledger never reorders. Name, unit and note are free text; the rent is plain text
              where &ldquo;&#8377;12,500&rdquo; and &ldquo;$1,499.50&rdquo; strip clean and &ldquo;varies &mdash; winter months&rdquo; stays as written, out
              of every total.
            </p>
            {state.tenants.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No tenants yet &mdash; add one, or load the sample ledger.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {state.tenants.map((t, i) => {
                  const tv = tenantViewById.get(t.id)
                  const rentWritten = tv?.rentWritten ?? false
                  return (
                    <div key={t.id} className="rounded-lg border bg-background p-2.5" data-testid="rent-ledger-tenant-row">
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">
                          {i + 1}
                        </span>
                        <Input
                          value={t.name}
                          onChange={(e) => patchTenant(t.id, { name: e.target.value.slice(0, 60) })}
                          placeholder={`Tenant ${i + 1} \u2014 name`}
                          maxLength={60}
                          aria-label={`Name for tenant ${i + 1}`}
                          className="h-11 min-w-0 flex-1 text-sm sm:h-9"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11 shrink-0 text-muted-foreground sm:size-8"
                          aria-label={`Delete tenant ${i + 1}${t.name.trim() !== '' ? ` \u2014 ${t.name.trim()}` : ''}`}
                          onClick={() => removeTenant(t.id)}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:pl-7">
                        <Input
                          value={t.unit}
                          onChange={(e) => patchTenant(t.id, { unit: e.target.value.slice(0, 60) })}
                          placeholder="unit / property (optional)"
                          maxLength={60}
                          aria-label={`Unit or property for tenant ${i + 1}`}
                          className="h-11 min-w-0 text-xs sm:h-9"
                        />
                        <Input
                          value={t.rent}
                          onChange={(e) => patchTenant(t.id, { rent: e.target.value.slice(0, 40) })}
                          placeholder="rent a month \u2014 12,500 or as written"
                          inputMode="decimal"
                          maxLength={40}
                          aria-label={`Monthly rent for tenant ${i + 1}, as free text`}
                          className={cn('h-11 min-w-0 font-mono text-xs tabular-nums sm:h-9', rentWritten && 'border-amber-500/60')}
                        />
                      </div>
                      <div className="mt-1.5 sm:pl-7">
                        <Input
                          value={t.note}
                          onChange={(e) => patchTenant(t.id, { note: e.target.value.slice(0, 120) })}
                          placeholder="start note (optional)"
                          maxLength={120}
                          aria-label={`Start note for tenant ${i + 1}`}
                          className="h-11 min-w-0 text-xs sm:h-9"
                        />
                      </div>
                      {tv && <p className="mt-2 text-xs tabular-nums text-muted-foreground sm:pl-7">{countsLineText(tv)}</p>}
                      {tv?.dupName && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{t.name.trim()}&rdquo; is also another tenant&rsquo;s name here &mdash; counted, never blocked.
                        </p>
                      )}
                      {rentWritten && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{t.rent.trim()}&rdquo; kept as written &mdash; it sits out of every total and no balance is claimed from it.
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
                className="h-11 gap-1.5 px-3 text-xs sm:h-8"
                onClick={addTenant}
                aria-label="Add a tenant"
                data-testid="rent-ledger-add-tenant"
              >
                <Plus className="size-4" aria-hidden="true" /> Add a tenant
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-months">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The months</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {state.months.length} of {MAX_MONTHS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Up to 24 columns, free-text labels &mdash; &ldquo;Jul 2026&rdquo;, &ldquo;Dec&rdquo;, whatever the book calls them. No date picker, on
              purpose. Deleting a column takes its marks with it.
            </p>
            {state.months.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No months yet &mdash; add one, or load the sample ledger.</p>
            ) : (
              <div className="mt-3 grid max-h-96 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {state.months.map((m, i) => {
                  const marksInCol = state.tenants.filter((t) => state.marks[markKey(t.id, m.id)] !== undefined).length
                  const label = m.label.trim()
                  const dupMonth =
                    label !== '' && view.dupMonths.some((d) => d.name.toLowerCase() === label.toLowerCase())
                  return (
                    <div key={m.id} className="flex items-center gap-1.5">
                      <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">
                        {i + 1}
                      </span>
                      <Input
                        value={m.label}
                        onChange={(e) => patchMonth(m.id, { label: e.target.value.slice(0, 24) })}
                        placeholder={`Month ${i + 1} \u2014 e.g. \u201CJul 2026\u201D`}
                        maxLength={24}
                        aria-label={`Label for month ${i + 1}`}
                        className={cn('h-11 min-w-0 flex-1 text-xs sm:h-9', dupMonth && 'border-amber-500/60')}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 text-muted-foreground sm:size-8"
                        aria-label={`Delete month ${label !== '' ? `\u201C${label}\u201D` : `${i + 1}`} \u2014 ${marksInCol} ${marksInCol === 1 ? 'mark goes' : 'marks go'} with it`}
                        onClick={() => removeMonth(m.id)}
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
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
                className="h-11 gap-1.5 px-3 text-xs sm:h-8"
                onClick={addMonth}
                aria-label="Add a month"
                data-testid="rent-ledger-add-month"
              >
                <Plus className="size-4" aria-hidden="true" /> Add a month
              </Button>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The sheet preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="rent-ledger-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} data-testid="rent-ledger-sheet" dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <House className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No book yet. Add a tenant and a month, or load the sample ledger.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; the ledger band, one section per tenant with its mark row and counts, the
              arrears watchlist.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the ledger
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the ledger band, one section per tenant with its mark row and counts, the watchlist, the landlord
              line &mdash; and a print block that lays the same A4 landscape pages, opened straight from disk.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={exportJson} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Export the JSON
              </Button>
              <Button type="button" variant="outline" onClick={pick}>
                <Upload className="size-4" aria-hidden="true" /> Import a JSON file
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the full persisted book &mdash; header, tenants, months, marks. Import validates the whole shape first and refuses a defective
              file by name (&ldquo;import refused: tenant 3 has no name&rdquo;) rather than half-apply.
            </p>
            {fileInput}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="rent-ledger-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the ledger
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The whole book on A4 landscape &mdash; the mark rows need the width; each tenant section keeps together across page breaks.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: no money moves here and this is not a payment processor &mdash; the book remembers what happened and what is owed, as written.
        Expense Tracker scores money after it is spent; Invoice raises one bill; Bill Split splits one dinner &mdash; nothing kept a landlord&rsquo;s rent
        book, so this does. Arithmetic runs only over the rents that parse: a balance is rent &times; unpaid months, never invented, and a blank is never
        assumed paid or owed. Nothing here touches the network: the ledger is built, counted, exported and printed locally, and persists under{' '}
        {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the tenants, the months and every mark are built, counted, exported and printed locally, and the only thing stored is the ledger itself in this browser under one localStorage key." />

      {/* Print-only: the whole book, laid out from the same renderer output
          as the preview and the export — A4 landscape, the mark rows need
          the width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
