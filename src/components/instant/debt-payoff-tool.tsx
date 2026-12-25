'use client'

// Debt Payoff Planner — the way out of several balances, planned in one tab:
// up to twenty debts in your own manual order, each with a name, a balance,
// a monthly payment, an optional APR and an optional note, every number as
// plain text. "₹1,499", "$1,499.50" and "1 499" strip clean — currency
// symbols, thousands commas and single spaces — while "about 12k" refuses
// politely: words around the digits are never guessed into a number, and the
// text stays verbatim, flagged amber, sitting out of every total. One pace
// field above the list says how much extra lands each month — blank means
// the plan runs at the minimums, and the field says so beside itself. The
// math is floors, honestly: per debt, balance ÷ payment prints "about
// N months", "clears in one payment", or a dash — and a parsed balance with
// no payment written flags amber ("no way out written — no months printed").
// The totals band sums parsed balances and payments, adds the pace, and
// prints one combined floor — "at this pace, at least N months" — with the
// stated caveat: this is balance ÷ payment arithmetic, interest is your
// lender's math and is never simulated here, and nothing is promised but
// the floor. Two strategy lenses point, never reorder: Snowball orders the
// smallest parsed balance first, Avalanche the highest parsed APR first —
// each names the suggested first target and lists the order while the
// ledger above keeps your manual order untouched; debts whose numbers sit
// as written are counted out ("1 sits out — numbers as written"), never
// estimated, and the APR is displayed as written, never compounded — it
// only orders the avalanche lens. Amber flags are counted, never blocking:
// duplicate names, as-written balances, payments and APRs, zero payments
// with parsed balances. One renderer builds the plan as an HTML string that
// feeds the live preview, the standalone export (zero JavaScript: the
// header, the debt table exactly as typed, both lenses, the totals band
// with the no-interest sentence) and the print path (A4 portrait through a
// dedicated print root) — the plan you look at is the plan you keep.
// Deleting a debt is one step and the toast says what went; erase-all is
// two-step. Storage is this browser only, under one localStorage key
// (kontivo-debt-payoff-v1); JSON export and import validate the whole
// shape — a defective file is refused by name, never applied half-way. A
// five-debt sample loads on first visit only. The page says plainly what
// it is not, twice: this is not financial advice, and no interest is
// simulated — the plan is floors over what is written. The neighbors are
// named: Loan & Interest amortizes one loan, Expense Tracker scores spend
// after it happens, Subscription Tracker watches the recurring charges —
// nothing planned the way out of several balances; this one does.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronUp, Coins, Copy, Download, Plus, Printer, RotateCcw, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** One debt row. Balance, payment and APR are raw text on purpose — what
 *  parses feeds the floors and the lenses; what doesn't stays verbatim. */
interface Debt {
  id: string
  /** Free text: the card, the loan, the ledger. */
  name: string
  /** Raw text: "₹84,000", "$6,200", "1 499", "about 12k". */
  balance: string
  /** Raw text: "3,500", "$310", "" — a missing or zero payment flags amber. */
  payment: string
  /** Raw text: "18.5%", "24", "" — displayed as written, never compounded. */
  apr: string
  /** Optional free text. */
  note: string
}

/** The whole persisted plan under one localStorage key. */
interface PlanStore {
  title: string
  /** The pace — extra each month, raw text ("500", "", "about 500"). */
  extra: string
  debts: Debt[]
}

/** One debt as the math sees it: parsed numbers where they parse, the
 *  verbatim trims always, and the per-row amber facts. */
interface ParsedDebt {
  debt: Debt
  /** 1-based position in the person's own ledger order. */
  at: number
  nameTrim: string
  balanceTrim: string
  paymentTrim: string
  aprTrim: string
  balance: number | null
  payment: number | null
  apr: number | null
  balanceWritten: boolean
  paymentWritten: boolean
  aprWritten: boolean
  /** Parsed balance with no way out written — dash, no months printed. */
  noWayOut: boolean
  dup: boolean
}

/** The totals, counted honestly over parsed values only. */
interface Totals {
  parsedBalances: number
  parsedPayments: number
  asWrittenBalances: number
  asWrittenPayments: number
  asWrittenAprs: number
  noWayOut: number
  /** Parsed payments whose balance doesn't parse — they sit out of the floor. */
  orphanPayments: number
  dupExtras: number
  totalBalance: number
  minMonthly: number
  /** Parsed payments on parsed balances — the only payments the floor spends. */
  floorPayments: number
  extra: number | null
  extraTrim: string
  extraWritten: string | null
  withExtra: number
  floorMonths: number | null
}

/** One ordered row in a strategy lens. Points at the ledger; never moves it. */
interface LensRow {
  debt: Debt
  at: number
  nameTrim: string
  balanceTrim: string
  aprTrim: string
  balance: number
  apr: number
}

type LensKey = 'snowball' | 'avalanche'

interface Lens {
  key: LensKey
  rows: LensRow[]
  sitOut: number
}

/** One amber flag for the counted band: which debt (null = whole plan). */
interface FlagLine {
  at: number | null
  text: string
}

/** Everything the renderer needs, as one plain object. */
interface Model {
  rows: ParsedDebt[]
  totals: Totals
  snowball: Lens
  avalanche: Lens
  flags: FlagLine[]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-debt-payoff-v1'
const MAX_DEBTS = 20

// The plan's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the plan, not the skins.
const DP_BG = '#fbf7ee'
const DP_TEXT = '#241c11'
const DP_MUTED = '#6f6455'
const DP_ACCENT = '#33604a'
const DP_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'debt-payoff-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'debt-payoff-print-root'

// ---------- pure helpers: parsing, honestly ----------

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
 * Parse a number as plain-number text, honestly. Accepted: currency symbols
 * strip away ("₹1,499", "$1,499.50"), thousands commas and single spaces
 * between three-digit groups strip away ("1,499.50", "1 499"), and a bare
 * percent sign ("18.5%") strips too — the APR never compounds, it only
 * orders. Refused, and counted as written, never guessed: any word around
 * the digits ("about 12k" is never read as 12), the European decimal comma
 * ("1.499,50" and bare "499,50"), a range or a negative ("5–10", "-5"), and
 * plain prose ("varies — winter months").
 */
function parseMoney(raw: string): number | null {
  const t = raw.trim()
  if (!t) return null
  if (/\p{L}/u.test(t)) return null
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

const MONEY_FMT = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function formatMoney(n: number): string {
  return MONEY_FMT.format(n)
}

/** The per-debt floor, worded once for the row, the table and the export:
 *  "about N months" only when both parse and the payment is positive;
 *  "clears in one payment" when the payment covers the balance; otherwise
 *  the honest dash — never an invented number. */
function floorFor(p: { balance: number | null; payment: number | null }): string {
  if (p.balance === null || p.payment === null || p.payment <= 0) return '—'
  if (p.payment >= p.balance) return 'clears in one payment'
  const m = Math.ceil(p.balance / p.payment)
  return `about ${m} ${m === 1 ? 'month' : 'months'}`
}

/** Duplicate names flag amber, counted, never blocked — extras beyond the
 *  first occurrence are what the band counts. */
function duplicateInfo(debts: Debt[]): { keys: Set<string>; extraRows: number } {
  const seen = new Map<string, number>()
  for (const d of debts) {
    const key = d.name.trim().toLowerCase()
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

// ---------- pure helpers: the model ----------

function lensFor(rows: ParsedDebt[], key: LensKey): Lens {
  const eligible: LensRow[] = []
  let sitOut = 0
  for (const p of rows) {
    const hasAnything = p.nameTrim !== '' || p.balanceTrim !== '' || p.paymentTrim !== '' || p.aprTrim !== '' || p.debt.note.trim() !== ''
    const ok = p.balance !== null && p.balance > 0 && p.payment !== null && p.payment > 0 && (key === 'snowball' || p.apr !== null)
    if (ok && p.balance !== null && p.payment !== null) {
      eligible.push({
        debt: p.debt,
        at: p.at,
        nameTrim: p.nameTrim,
        balanceTrim: p.balanceTrim,
        aprTrim: p.aprTrim,
        balance: p.balance,
        apr: p.apr ?? 0,
      })
    } else if (hasAnything) {
      sitOut += 1
    }
  }
  eligible.sort((a, b) => {
    if (key === 'snowball') return a.balance - b.balance
    return b.apr - a.apr
  })
  return { key, rows: eligible, sitOut }
}

function sitOutLine(lens: Lens): string {
  const n = lens.sitOut
  const why = lens.key === 'avalanche' ? 'no APR written, numbers as written, or no payment to route' : 'numbers as written or no payment to route'
  return `${n} ${n === 1 ? 'debt sits' : 'debts sit'} out — ${why}`
}

function flagsFor(rows: ParsedDebt[], dupExtras: number, extraWritten: string | null): FlagLine[] {
  const out: FlagLine[] = []
  for (const p of rows) {
    if (p.balanceWritten) out.push({ at: p.at, text: `"${p.balanceTrim}" counts as written — not summed` })
    if (p.paymentWritten) out.push({ at: p.at, text: `"${p.paymentTrim}" counts as written — out of the months and the totals` })
    if (p.aprWritten) out.push({ at: p.at, text: `"${p.aprTrim}" counts as written — out of the avalanche lens` })
    if (p.noWayOut) out.push({ at: p.at, text: 'no way out written — no months printed' })
  }
  if (dupExtras > 0) out.push({ at: null, text: `${dupExtras} duplicate ${dupExtras === 1 ? 'name' : 'names'} — counted, never blocked` })
  if (extraWritten !== null) out.push({ at: null, text: `"${extraWritten}" pace counts as written — the plan runs at the minimums` })
  return out
}

function buildModel(debts: Debt[], extraRaw: string): Model {
  const dup = duplicateInfo(debts)
  const rows: ParsedDebt[] = debts.map((d, i) => {
    const nameTrim = d.name.trim()
    const balanceTrim = d.balance.trim()
    const paymentTrim = d.payment.trim()
    const aprTrim = d.apr.trim()
    const balance = balanceTrim !== '' ? parseMoney(balanceTrim) : null
    const payment = paymentTrim !== '' ? parseMoney(paymentTrim) : null
    const apr = aprTrim !== '' ? parseMoney(aprTrim) : null
    return {
      debt: d,
      at: i + 1,
      nameTrim,
      balanceTrim,
      paymentTrim,
      aprTrim,
      balance,
      payment,
      apr,
      balanceWritten: balanceTrim !== '' && balance === null,
      paymentWritten: paymentTrim !== '' && payment === null,
      aprWritten: aprTrim !== '' && apr === null,
      noWayOut: balance !== null && (payment === null || payment === 0),
      dup: nameTrim !== '' && dup.keys.has(nameTrim.toLowerCase()),
    }
  })
  let parsedBalances = 0
  let parsedPayments = 0
  let asWrittenBalances = 0
  let asWrittenPayments = 0
  let asWrittenAprs = 0
  let noWayOut = 0
  let orphanPayments = 0
  let totalBalance = 0
  let minMonthly = 0
  let floorPayments = 0
  for (const p of rows) {
    if (p.balance !== null) {
      parsedBalances += 1
      totalBalance += p.balance
    } else if (p.balanceWritten) {
      asWrittenBalances += 1
    }
    if (p.payment !== null && p.payment > 0) {
      parsedPayments += 1
      minMonthly += p.payment
      if (p.balance !== null) floorPayments += p.payment
      else orphanPayments += 1
    } else if (p.paymentWritten) {
      asWrittenPayments += 1
    }
    if (p.aprWritten) asWrittenAprs += 1
    if (p.noWayOut) noWayOut += 1
  }
  const extraTrim = extraRaw.trim()
  const extra = extraTrim !== '' ? parseMoney(extraTrim) : null
  const extraWritten = extraTrim !== '' && extra === null ? extraTrim : null
  const extraPart = extra !== null && extra > 0 ? extra : 0
  const withExtra = minMonthly + extraPart
  const floorMonths = totalBalance > 0 && floorPayments + extraPart > 0 ? Math.ceil(totalBalance / (floorPayments + extraPart)) : null
  const totals: Totals = {
    parsedBalances,
    parsedPayments,
    asWrittenBalances,
    asWrittenPayments,
    asWrittenAprs,
    noWayOut,
    orphanPayments,
    dupExtras: dup.extraRows,
    totalBalance,
    minMonthly,
    floorPayments,
    extra,
    extraTrim,
    extraWritten,
    withExtra,
    floorMonths,
  }
  return {
    rows,
    totals,
    snowball: lensFor(rows, 'snowball'),
    avalanche: lensFor(rows, 'avalanche'),
    flags: flagsFor(rows, dup.extraRows, extraWritten),
  }
}

/** The pace sentence, worded once for the band and the live card. */
function paceLine(t: Totals): string {
  if (t.extraWritten !== null) return 'the pace counts as written — the plan runs at the minimums'
  if (t.extra !== null && t.extra > 0) return `${formatMoney(t.extra)} extra each month, on top of the minimums`
  return 'blank (or zero) — the plan runs at the minimums, as the field says'
}

function floorHeadline(t: Totals): string {
  if (t.floorMonths === null) return '—'
  return `at least ${t.floorMonths} ${t.floorMonths === 1 ? 'month' : 'months'}`
}

function floorSubLine(t: Totals): string {
  if (t.floorMonths !== null) {
    const orphan = t.orphanPayments > 0 ? ` — ${t.orphanPayments} payment${t.orphanPayments === 1 ? ' sits' : 's sit'} out (balance as written)` : ''
    return `total balance ÷ (payments on parsed balances${t.extra !== null && t.extra > 0 ? ' + pace' : ''}), floored up${orphan}`
  }
  return t.totalBalance > 0 ? 'no payments on parsed balances yet — no floor prints' : 'no parsed balances yet — no floor prints'
}

// ---------- the renderer: one renderer, every consumer ----------
// dpCss(), headerMarkup(), totalsMarkup(), debtTableMarkup(), lensMarkup(),
// docPages() and buildDocument() are the single source for what this plan
// is. The live preview, the exported document and the print pages all
// render their output, so nothing about a debt is ever implemented twice
// and the file cannot drift from the panel.

function dpCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${DP_BG};color:${DP_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.dp-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${DP_BG}}`,
    `${prefix}.dp-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${DP_ACCENT}}`,
    `${prefix}.dp-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.dp-rule{width:4rem;height:3px;border-radius:999px;background:${DP_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.dp-section-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${DP_EDGE}}`,
    `${prefix}.dp-totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.8rem;margin:0 0 .4rem}`,
    `${prefix}.dp-total{border:1px solid ${DP_EDGE};border-radius:.6rem;padding:.7rem .8rem;background:rgba(51,96,74,.05)}`,
    `${prefix}.dp-total-label{margin:0 0 .15rem;font-size:.7rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${DP_MUTED}}`,
    `${prefix}.dp-total-num{margin:0;font-size:1.45rem;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}`,
    `${prefix}.dp-total-sub{margin:.1rem 0 0;font-size:.78rem;color:${DP_MUTED}}`,
    `${prefix}.dp-note{margin:.5rem 0 0;font-size:.85rem;color:${DP_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.dp-caveat{margin:.9rem 0 0;padding:.7rem .85rem;border:1px solid ${DP_EDGE};border-left:3px solid ${DP_ACCENT};border-radius:.5rem;font-size:.88rem;color:${DP_TEXT};overflow-wrap:anywhere}`,
    `${prefix}.dp-flag{margin:.6rem 0 0;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.dp-table-wrap{overflow-x:auto;margin:0 0 .4rem}`,
    `${prefix}.dp-table{width:100%;min-width:34rem;border-collapse:collapse;font-size:.93rem}`,
    `${prefix}.dp-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${DP_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.dp-table td{padding:.38rem .55rem;border-bottom:1px solid ${DP_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.dp-table th.num,.dp-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.dp-written{color:#b45309;font-size:.82rem}`,
    `${prefix}.dp-dimcell{color:${DP_MUTED}}`,
    `${prefix}.dp-start{margin:0 0 .7rem;font-size:.95rem;overflow-wrap:anywhere}`,
    `${prefix}.dp-order{margin:0;padding:0;list-style:none}`,
    `${prefix}.dp-order li{display:flex;flex-wrap:wrap;align-items:baseline;gap:.3rem .7rem;padding:.32rem 0;border-bottom:1px solid ${DP_EDGE}}`,
    `${prefix}.dp-order-idx{flex:none;width:1.6rem;text-align:right;color:${DP_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.dp-order-name{font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.dp-order-meta{color:${DP_MUTED};font-size:.85rem;overflow-wrap:anywhere}`,
    `${prefix}.dp-lens + .dp-lens{margin-top:1.8rem}`,
    `${prefix}.dp-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${DP_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${DP_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(title: string, model: Model): string {
  const shown = title.trim() || 'The way out of several balances'
  const n = model.rows.length
  const t = model.totals
  const kicker = [
    'Debt payoff planner',
    `${n} ${n === 1 ? 'debt' : 'debts'}`,
    `${t.parsedBalances} parsed ${t.parsedBalances === 1 ? 'balance' : 'balances'}`,
    `${model.flags.length} ${model.flags.length === 1 ? 'flag' : 'flags'}`,
  ].join(' · ')
  return `<header class="dp-cover"><p class="dp-kicker">${escapeHtml(kicker)}</p><h1 class="dp-cover-title">${escapeHtml(shown)}</h1><div class="dp-rule" aria-hidden="true"></div></header>`
}

function totalsMarkup(t: Totals, flags: FlagLine[]): string {
  return [
    '<div class="dp-totals">',
    `<div class="dp-total"><p class="dp-total-label">Total balance</p><p class="dp-total-num">${formatMoney(t.totalBalance)}</p><p class="dp-total-sub">${t.parsedBalances} parsed ${t.parsedBalances === 1 ? 'balance' : 'balances'}${t.asWrittenBalances > 0 ? `, ${t.asWrittenBalances} as written` : ''}</p></div>`,
    `<div class="dp-total"><p class="dp-total-label">Monthly at minimums</p><p class="dp-total-num">${formatMoney(t.minMonthly)}</p><p class="dp-total-sub">${t.parsedPayments} parsed ${t.parsedPayments === 1 ? 'payment' : 'payments'}</p></div>`,
    `<div class="dp-total"><p class="dp-total-label">With the pace</p><p class="dp-total-num">${formatMoney(t.withExtra)}</p><p class="dp-total-sub">${t.extra !== null && t.extra > 0 ? `minimums + ${formatMoney(t.extra)} extra` : 'the minimums alone'}</p></div>`,
    `<div class="dp-total"><p class="dp-total-label">The floor at this pace</p><p class="dp-total-num">${escapeHtml(floorHeadline(t))}</p><p class="dp-total-sub">${escapeHtml(floorSubLine(t))}</p></div>`,
    '</div>',
    `<p class="dp-note">The pace: ${escapeHtml(paceLine(t))}. You point the extra; the ledger never moves for you.</p>`,
    '<p class="dp-caveat">This is balance &divide; payment arithmetic &mdash; interest is your lender&#8217;s math and is never simulated here. This is not financial advice: the plan is floors over what is written, nothing more.</p>',
    ...flags.map((f) => `<p class="dp-flag">${f.at !== null ? `Debt ${f.at} — ` : ''}${escapeHtml(f.text)}</p>`),
  ].join('\n')
}

function debtTableMarkup(rows: ParsedDebt[]): string {
  if (rows.length === 0) return '<p class="dp-note">No debts yet — the table fills as the list does.</p>'
  const body = rows
    .map((p) => {
      const nameCell = p.nameTrim !== '' ? escapeHtml(p.nameTrim) : '<span class="dp-dimcell">untitled</span>'
      const cell = (raw: string, parsed: number | null): string => {
        if (raw === '') return '<span class="dp-dimcell">—</span>'
        return parsed === null ? `${escapeHtml(raw)} <span class="dp-written">(as written)</span>` : escapeHtml(raw)
      }
      const floor = floorFor(p)
      const floorCell = floor === '—' ? '<span class="dp-dimcell">—</span>' : escapeHtml(floor)
      const noteTrim = p.debt.note.trim()
      const noteCell = noteTrim !== '' ? escapeHtml(noteTrim) : '<span class="dp-dimcell">—</span>'
      return `<tr><td class="num">${p.at}</td><td>${nameCell}</td><td class="num">${cell(p.balanceTrim, p.balance)}</td><td class="num">${cell(p.paymentTrim, p.payment)}</td><td class="num">${cell(p.aprTrim, p.apr)}</td><td>${floorCell}</td><td>${noteCell}</td></tr>`
    })
    .join('\n')
  return [
    '<div class="dp-table-wrap"><table class="dp-table"><thead><tr><th scope="col" class="num">#</th><th scope="col">Name</th><th scope="col" class="num">Balance, as typed</th><th scope="col" class="num">Payment, as typed</th><th scope="col" class="num">APR, as typed</th><th scope="col">The floor</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${body}</tbody></table></div>`,
    '<p class="dp-note">The ledger stays in your order — the lenses point, they never reorder it. Parsed numbers are currency-free arithmetic; the symbols stay in your cells, as typed, and the APR is shown as written, never compounded.</p>',
  ].join('\n')
}

function lensMarkup(lens: Lens): string {
  const isAva = lens.key === 'avalanche'
  const title = isAva ? 'The avalanche lens — highest APR first' : 'The snowball lens — smallest balance first'
  const head = `<h2 class="dp-section-title">${title}</h2>`
  const sitOut = lens.sitOut > 0 ? `<p class="dp-flag">${escapeHtml(sitOutLine(lens))}</p>` : ''
  if (lens.rows.length === 0) {
    return [head, `<p class="dp-note">Nothing to point at yet — the lens fills as balances, payments${isAva ? ' and APRs' : ''} parse.</p>`, sitOut]
      .filter((l) => l !== '')
      .join('\n')
  }
  const first = lens.rows[0]
  const firstName = first.nameTrim !== '' ? first.nameTrim : `debt ${first.at}`
  const start = isAva
    ? `Start with: <strong>${escapeHtml(firstName)}</strong> — row ${first.at} in your ledger, APR ${escapeHtml(first.aprTrim)} as typed.`
    : `Start with: <strong>${escapeHtml(firstName)}</strong> — row ${first.at} in your ledger, balance ${escapeHtml(first.balanceTrim)} as typed.`
  const items = lens.rows
    .map((r, i) => {
      const name = r.nameTrim !== '' ? r.nameTrim : `debt ${r.at}`
      const meta = isAva ? `APR ${r.aprTrim} as typed · row ${r.at}` : `balance ${r.balanceTrim} as typed · row ${r.at}`
      return `<li><span class="dp-order-idx">${i + 1}.</span><span class="dp-order-name">${escapeHtml(name)}</span><span class="dp-order-meta">${escapeHtml(meta)}</span></li>`
    })
    .join('\n')
  return [
    head,
    `<p class="dp-start">${start}</p>`,
    `<ol class="dp-order">${items}</ol>`,
    sitOut,
    '<p class="dp-note">A lens points — the ledger above keeps your order, and no payment is ever moved for you. Ties keep ledger order.</p>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

function docPages(title: string, model: Model): string[] {
  return [
    `<div class="dp-page">${headerMarkup(title, model)}${totalsMarkup(model.totals, model.flags)}</div>`,
    `<div class="dp-page"><h2 class="dp-section-title">The debts, in your order</h2>${debtTableMarkup(model.rows)}</div>`,
    `<div class="dp-page"><div class="dp-lens">${lensMarkup(model.snowball)}</div><div class="dp-lens">${lensMarkup(model.avalanche)}</div></div>`,
  ]
}

// The standalone document: doctype, inline stylesheet, the pages, and zero
// JavaScript — a plan's navigation is scrolling, which is what pages do
// without script. The footer says so, plainly.
function buildDocument(title: string, model: Model): string {
  const docTitle = escapeHtml(title.trim() || 'Debt payoff plan')
  const pages = docPages(title, model).join('\n')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.dp-root{max-width:46rem;width:100%}',
    dpCss('.dp-root', '.dp-root '),
    '</style></head><body><main class="dp-root">',
    pages,
    '<footer class="dp-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Debt Payoff Planner</span><span>This file carries no JavaScript &mdash; the plan is text and arithmetic, floors over what is written.</span></footer>',
    '</main></body></html>',
  ].join('\n')
}

// ---------- storage ----------

type ValidateResult = { ok: true; store: PlanStore } | { ok: false; defect: string }

/**
 * The whole shape is checked before anything applies: the title, the pace,
 * every debt, every line. The first defect refuses the file — the defect is
 * named precisely enough to fix ("debt 3 has no payment line"), and nothing
 * is applied half-way. The same validator guards the localStorage load and
 * the JSON import.
 */
function validatePlan(raw: unknown): ValidateResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no plan at the top — it is not an object' }
  }
  const e = raw as Record<string, unknown>
  if (typeof e.title !== 'string') return { ok: false, defect: 'the plan title is missing or not text' }
  if (typeof e.extra !== 'string') return { ok: false, defect: 'the pace field is missing or not text' }
  if (!Array.isArray(e.debts)) return { ok: false, defect: 'debts is missing or not a list' }
  if (e.debts.length > MAX_DEBTS) return { ok: false, defect: `${e.debts.length} debts — the cap is ${MAX_DEBTS}` }
  const seenIds = new Set<string>()
  const debts: Debt[] = []
  for (let i = 0; i < e.debts.length; i++) {
    const d: unknown = e.debts[i]
    if (typeof d !== 'object' || d === null || Array.isArray(d)) {
      return { ok: false, defect: `debt ${i + 1} is not an object` }
    }
    const r = d as Record<string, unknown>
    const id = typeof r.id === 'string' ? r.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `debt ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `debt id "${id}" appears twice` }
    if (typeof r.name !== 'string') return { ok: false, defect: `debt ${i + 1} has no name` }
    if (typeof r.balance !== 'string') return { ok: false, defect: `debt ${i + 1} has no balance line` }
    if (typeof r.payment !== 'string') return { ok: false, defect: `debt ${i + 1} has no payment line` }
    if (typeof r.apr !== 'string') return { ok: false, defect: `debt ${i + 1} has no APR line` }
    if (typeof r.note !== 'string') return { ok: false, defect: `debt ${i + 1} has no note line` }
    seenIds.add(id)
    debts.push({
      id,
      name: r.name.slice(0, 80),
      balance: r.balance.slice(0, 24),
      payment: r.payment.slice(0, 24),
      apr: r.apr.slice(0, 12),
      note: r.note.slice(0, 120),
    })
  }
  return { ok: true, store: { title: e.title.slice(0, 80), extra: e.extra.slice(0, 24), debts } }
}

type LoadResult = { kind: 'ok'; store: PlanStore } | { kind: 'refused'; defect: string } | null

/** Read the key back through the same validator the import uses: a saved
 *  plan applies whole or is refused by name — never half-way. */
function loadStored(): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return { kind: 'refused', defect: 'the saved plan is not valid JSON' }
    }
    const res = validatePlan(parsed)
    return res.ok ? { kind: 'ok', store: res.store } : { kind: 'refused', defect: res.defect }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

// The preview and the print root both lay out the same renderer pages, so
// the document's styles are scoped to each root. The preview scrolls; the
// print root stays off-screen until the browser's own dialog turns it into
// A4 PORTRAIT pages.
const TOOL_CSS = [
  dpCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
  '.dp-editor{scrollbar-width:thin}',
  '.dp-editor::-webkit-scrollbar{width:6px}.dp-editor::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}',
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.dp-print-page{page-break-after:always}',
  '.dp-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  dpCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A real settle-up session whose content doubles as the tool's own
// documentation: a currency-marked card, a dollar loan, a bare-number
// instalment, a ledger that will not parse ("about 12k" — flagged, counted
// as written, sitting out of every total), and one card with no payment
// written so the honest dash and its amber flag show themselves on day one.
// Five debts, all five rules exercised before a word is typed.
function sampleStore(): PlanStore {
  const debts: Debt[] = [
    { id: 'dp-sample-01', name: 'Credit card', balance: '₹84,000', payment: '3,500', apr: '18.5%', note: 'statement lands on the 4th' },
    { id: 'dp-sample-02', name: 'Personal loan', balance: '$6,200', payment: '$310', apr: '11.9', note: '' },
    { id: 'dp-sample-03', name: 'TV instalment', balance: '24000', payment: '2000', apr: '', note: 'nine of twelve instalments done' },
    { id: 'dp-sample-04', name: 'The shop ledger', balance: 'about 12k', payment: '800', apr: '', note: 'running tab, settled monthly' },
    { id: 'dp-sample-05', name: 'The store card', balance: '9,750', payment: '', apr: '24%', note: 'the app decides the minimum' },
  ]
  return { title: 'the way out', extra: '500', debts }
}

// ---------- small shared pieces ----------

function TextField({ id, label, value, onChange, placeholder, max, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; max: number; hint?: string }) {
  return (
    // min-w-0: a grid child shrinks to the track instead of pushing the card
    // past the viewport with the input's intrinsic size (the 375px bug).
    <div className="min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max} className="mt-1.5 h-11 sm:h-9" />
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

// size-11, not the 28px ghost: a row's move and delete buttons are touched
// on phones, and the house touch-target floor is 44px.
function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground sm:size-8" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

function LensCard({ lens, testId }: { lens: Lens; testId: string }) {
  const isAva = lens.key === 'avalanche'
  const first = lens.rows[0]
  return (
    <div className="rounded-xl border bg-card p-4" data-testid={testId}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{isAva ? 'The avalanche lens — highest APR first' : 'The snowball lens — smallest balance first'}</p>
        <p className="text-xs text-muted-foreground">a lens, never a reorder</p>
      </div>
      {lens.rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nothing to point at yet — the lens fills as balances, payments{isAva ? ' and APRs' : ''} parse.</p>
      ) : (
        <>
          <p className="mt-3 text-sm leading-relaxed">
            Start with <span className="font-semibold">{first.nameTrim !== '' ? first.nameTrim : `debt ${first.at}`}</span> — row {first.at} in your
            ledger, {isAva ? <>APR &ldquo;{first.aprTrim}&rdquo; as typed</> : <>balance &ldquo;{first.balanceTrim}&rdquo; as typed</>}.
          </p>
          <ol className="mt-2 space-y-0.5">
            {lens.rows.map((r, i) => (
              <li key={r.debt.id} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-0.5 text-xs">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="w-5 shrink-0 text-right tabular-nums text-muted-foreground" aria-hidden="true">
                    {i + 1}.
                  </span>
                  <span className="min-w-0 truncate font-medium">{r.nameTrim !== '' ? r.nameTrim : `debt ${r.at}`}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {isAva ? (
                    <>
                      APR &ldquo;{r.aprTrim}&rdquo; &middot; row {r.at}
                    </>
                  ) : (
                    <>
                      balance &ldquo;{r.balanceTrim}&rdquo; &middot; row {r.at}
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      {lens.sitOut > 0 && (
        <p className="mt-2 text-xs text-amber-700" aria-live="polite">
          {sitOutLine(lens)}
        </p>
      )}
      <p className="mt-3 border-t pt-2 text-xs leading-relaxed text-muted-foreground">
        A lens points — the ledger keeps your order, and no payment is ever moved for you. The order is computed from parsed rows only; ties keep ledger order.
      </p>
    </div>
  )
}

// ---------- the tool ----------

export function DebtPayoffTool() {
  // Empty everything on both server and client for the first render; the
  // stored plan arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the plan is never less than whole.
  const [title, setTitle] = useState('')
  const [extra, setExtra] = useState('')
  const [debts, setDebts] = useState<Debt[]>([])
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Erase everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty plan.
  const skipSaveRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      const payload: PlanStore = { title, extra, debts }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, extra, debts, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical. A stored plan applies whole
  // through the validator; a defective one is refused by name (and the
  // first-visit sample does not clobber it — the page stays empty); no key
  // at all means first visit, and the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored === null) {
        const sample = sampleStore()
        setTitle(sample.title)
        setExtra(sample.extra)
        setDebts(sample.debts)
      } else if (stored.kind === 'ok') {
        setTitle(stored.store.title)
        setExtra(stored.store.extra)
        setDebts(stored.store.debts)
      } else {
        toast.error(`the saved plan was refused: ${stored.defect}`)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const model = useMemo(() => buildModel(debts, extra), [debts, extra])
  const { rows: parsedRows, totals, snowball, avalanche, flags } = model
  const hasContent = debts.length > 0

  // One renderer, two consumers: the preview injects the same header, totals
  // band, debt table and lenses the export writes, and the export writes the
  // very same functions' output into the standalone document.
  const pages = useMemo(() => (hasContent ? docPages(title, model) : []), [title, model, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildDocument(title, model) : ''), [title, model, hasContent])

  const updateDebt = (id: string, patch: Partial<Omit<Debt, 'id'>>) => setDebts((cur) => cur.map((d) => (d.id === id ? { ...d, ...patch } : d)))

  const moveDebt = (id: string, dir: -1 | 1) => {
    setDebts((cur) => {
      const idx = cur.findIndex((d) => d.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const addDebt = () => {
    if (debts.length >= MAX_DEBTS) {
      toast.error(`${MAX_DEBTS} is the cap — the plan holds ${MAX_DEBTS} debts`)
      return
    }
    setDebts((cur) => [...cur, { id: mkId(), name: '', balance: '', payment: '', apr: '', note: '' }])
  }

  // Deleting is one step; the toast says what went.
  const removeDebt = (id: string) => {
    const idx = debts.findIndex((d) => d.id === id)
    if (idx < 0) return
    const d = debts[idx]
    const name = d.name.trim() !== '' ? `“${d.name.trim()}”` : `the empty debt ${idx + 1}`
    const remaining = debts.length - 1
    setDebts((cur) => cur.filter((x) => x.id !== id))
    toast.info(`${name} removed — ${remaining} ${remaining === 1 ? 'debt' : 'debts'} left on the plan`)
  }

  const wipeAll = () => {
    const erased = debts.length
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitle('')
    setExtra('')
    setDebts([])
    toast.info(`Cleared — ${erased} ${erased === 1 ? 'debt' : 'debts'} erased from this browser`)
  }

  const loadSample = () => {
    const sample = sampleStore()
    skipSaveRef.current = false
    setTitle(sample.title)
    setExtra(sample.extra)
    setDebts(sample.debts)
    toast.info('The sample plan is on the page — it replaced whatever was here')
  }

  const downloadHtml = () => {
    if (!exportHtml) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'debt-payoff-plan.html')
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

  const downloadJson = () => {
    try {
      const payload: PlanStore = { title, extra, debts }
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), 'debt-payoff.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  /** Whole-file or nothing: every debt validates before anything applies,
   *  and a refusal names the first debt that failed — never a partial import. */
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
    const res = validatePlan(raw)
    if (!res.ok) {
      toast.error(`import refused: ${res.defect}`)
      return
    }
    skipSaveRef.current = false
    setTitle(res.store.title)
    setExtra(res.store.extra)
    setDebts(res.store.debts)
    toast.success(`Imported — ${res.store.debts.length} ${res.store.debts.length === 1 ? 'debt' : 'debts'} on the plan`)
  }

  return (
    <div className="space-y-4">
      <style>{TOOL_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="debt-payoff-sample">
            <RotateCcw className="size-4" aria-hidden="true" /> Load the sample plan
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {debts.length} of {MAX_DEBTS} debts &middot; {totals.parsedBalances} parsed &middot; {flags.length} {flags.length === 1 ? 'flag' : 'flags'}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the plan — ${debts.length} ${debts.length === 1 ? 'debt' : 'debts'}?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="debt-payoff-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Erase everything
              </>
            }
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-meta">
            <p className="text-xs font-medium text-muted-foreground">The plan header</p>
            <div className="mt-3">
              <TextField
                id="dp-f-title"
                label="Title (free text)"
                hint="The export and the printout carry it as the plan&rsquo;s own heading."
                value={title}
                onChange={setTitle}
                placeholder="the way out"
                max={80}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-pace">
            <p className="text-xs font-medium text-muted-foreground">The pace — extra each month</p>
            <div className="mt-3">
              <TextField
                id="dp-f-extra"
                label="Extra each month, on top of the minimums (optional)"
                value={extra}
                onChange={setExtra}
                placeholder="500"
                max={24}
              />
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Blank means the plan runs at the minimums — the floor is computed from the payments as written. The extra is pointed by you; the ledger never moves for it. &ldquo;{extra.trim() || '500'}&rdquo; parses when it is a plain number — words around the digits stay as written.
              </p>
              {totals.extraWritten !== null && (
                <p className="mt-1 text-xs text-amber-700" aria-live="polite">
                  &ldquo;{totals.extraWritten}&rdquo; pace counts as written — the plan runs at the minimums
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-debts">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Coins className="size-3.5" aria-hidden="true" /> The debts, in your order
              </p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {debts.length} of {MAX_DEBTS}
              </p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Rows stay where you put them — the move buttons keep it manual; the lenses point, they never reorder. Every number is plain text:
              &ldquo;₹1,499&rdquo;, &ldquo;$1,499.50&rdquo; and &ldquo;1 499&rdquo; parse; &ldquo;about 12k&rdquo; counts as written. The APR is shown as written and never compounded — it only orders the avalanche lens.
            </p>
            {totals.dupExtras > 0 && (
              <p className="mt-2 text-xs text-amber-700" aria-live="polite">
                {totals.dupExtras} duplicate {totals.dupExtras === 1 ? 'name' : 'names'} in the list — counted, never blocked
              </p>
            )}
            {debts.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No debts yet — add one, or load the sample plan.</p>
            ) : (
              <div className="dp-editor mt-3 max-h-[38rem] space-y-2 overflow-y-auto pr-1">
                {parsedRows.map((p, i) => {
                  const floor = floorFor(p)
                  return (
                    <div key={p.debt.id} className="rounded-lg border bg-background p-2.5" data-testid="debt-payoff-row">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">
                          {p.at}
                        </span>
                        <Input
                          value={p.debt.name}
                          onChange={(e) => updateDebt(p.debt.id, { name: e.target.value.slice(0, 80) })}
                          placeholder={`Debt ${p.at} — the card, the loan, the ledger`}
                          maxLength={80}
                          aria-label={`Name for debt ${p.at}`}
                          className={cn('h-11 min-w-0 flex-1 text-sm sm:h-9', p.dup && 'border-amber-700/60')}
                        />
                        <IconAction label={`Delete debt ${p.at}${p.nameTrim !== '' ? ` — ${p.nameTrim}` : ''}`} onClick={() => removeDebt(p.debt.id)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </IconAction>
                      </div>
                      <div className="mt-1.5 grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem]">
                        <Input
                          value={p.debt.balance}
                          onChange={(e) => updateDebt(p.debt.id, { balance: e.target.value.slice(0, 24) })}
                          placeholder="Balance — ₹84,000 or 6,200"
                          maxLength={24}
                          aria-label={`Balance for debt ${p.at} — plain text`}
                          className={cn('h-11 min-w-0 font-mono text-xs sm:h-9', p.balanceWritten && 'border-amber-700/60')}
                        />
                        <Input
                          value={p.debt.payment}
                          onChange={(e) => updateDebt(p.debt.id, { payment: e.target.value.slice(0, 24) })}
                          placeholder="Payment — 3,500/mo"
                          maxLength={24}
                          aria-label={`Monthly payment for debt ${p.at} — plain text`}
                          className={cn('h-11 min-w-0 font-mono text-xs sm:h-9', p.paymentWritten && 'border-amber-700/60')}
                        />
                        <Input
                          value={p.debt.apr}
                          onChange={(e) => updateDebt(p.debt.id, { apr: e.target.value.slice(0, 12) })}
                          placeholder="APR — 18.5%"
                          maxLength={12}
                          aria-label={`APR for debt ${p.at} — optional, as written`}
                          className={cn('h-11 min-w-0 font-mono text-xs sm:h-9', p.aprWritten && 'border-amber-700/60')}
                        />
                      </div>
                      <Input
                        value={p.debt.note}
                        onChange={(e) => updateDebt(p.debt.id, { note: e.target.value.slice(0, 120) })}
                        placeholder="Note — due on the 4th, dispute open (optional)"
                        maxLength={120}
                        aria-label={`Note for debt ${p.at} — optional`}
                        className="mt-1.5 h-11 min-w-0 text-xs sm:h-9"
                      />
                      {(p.balanceTrim !== '' || p.paymentTrim !== '') && (
                        <p className={cn('mt-1.5 text-xs tabular-nums', floor === '—' && !p.noWayOut ? 'text-muted-foreground' : floor === '—' ? 'text-amber-700' : 'text-foreground')}>
                          the floor: {floor === '—' ? <span aria-hidden="true">—</span> : floor}
                        </p>
                      )}
                      {(p.balanceWritten || p.paymentWritten || p.aprWritten || p.noWayOut || p.dup) && (
                        <div className="mt-1 space-y-0.5">
                          {p.balanceWritten && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              &ldquo;{p.balanceTrim}&rdquo; counts as written &mdash; not summed
                            </p>
                          )}
                          {p.paymentWritten && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              &ldquo;{p.paymentTrim}&rdquo; counts as written &mdash; out of the months and the totals
                            </p>
                          )}
                          {p.aprWritten && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              &ldquo;{p.aprTrim}&rdquo; counts as written &mdash; out of the avalanche lens
                            </p>
                          )}
                          {p.noWayOut && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              no way out written &mdash; no months printed
                            </p>
                          )}
                          {p.dup && (
                            <p className="text-xs text-amber-700" aria-live="polite">
                              duplicate name &mdash; counted, never blocked
                            </p>
                          )}
                        </div>
                      )}
                      <div className="mt-1.5 flex items-center justify-end gap-1 border-t pt-1.5">
                        <IconAction label={`Move debt ${p.at} up`} disabled={i === 0} onClick={() => moveDebt(p.debt.id, -1)}>
                          <ChevronUp className="size-4" aria-hidden="true" />
                        </IconAction>
                        <IconAction label={`Move debt ${p.at} down`} disabled={i === debts.length - 1} onClick={() => moveDebt(p.debt.id, 1)}>
                          <ChevronDown className="size-4" aria-hidden="true" />
                        </IconAction>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-3 text-xs sm:h-8" onClick={addDebt} aria-label="Add a debt" data-testid="debt-payoff-add">
                <Plus className="size-4" aria-hidden="true" /> Add a debt
              </Button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Debts beyond the {MAX_DEBTS}-debt cap are refused and named in the toast.</p>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-preview">
            <p className="text-xs font-medium text-muted-foreground">The plan preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: pages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Coins className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No debts yet — the plan preview fills as the list does.</p>
                </div>
              )}
            </div>
            {hasContent && flags.length > 0 && (
              <div className="mt-3 rounded-lg border border-[#b45309]/40 bg-[#b45309]/5 px-3 py-2 text-xs leading-relaxed text-[#b45309]" aria-live="polite" data-testid="debt-payoff-flags">
                <p className="flex items-center gap-1.5 font-semibold">
                  <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> {flags.length} {flags.length === 1 ? 'flag' : 'flags'} &mdash; counted, never blocking; the plan still exports and prints.
                </p>
                {flags.map((f, i) => (
                  <p key={i}>
                    {f.at !== null ? `Debt ${f.at} — ` : ''}
                    {f.text}
                  </p>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Live preview: the same renderer output the export writes — the header, the totals band with the no-interest sentence, the debt table exactly as typed, and both lenses.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-totals">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Coins className="size-3.5" aria-hidden="true" /> The totals band, live
              </p>
              <p className="text-xs text-muted-foreground">floors, not forecasts</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Total balance</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMoney(totals.totalBalance)}</p>
                    <p className="text-xs text-muted-foreground">
                      {totals.parsedBalances} parsed {totals.parsedBalances === 1 ? 'balance' : 'balances'}
                      {totals.asWrittenBalances > 0 ? `, ${totals.asWrittenBalances} as written` : ''}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Monthly at minimums</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMoney(totals.minMonthly)}</p>
                    <p className="text-xs text-muted-foreground">
                      {totals.parsedPayments} parsed {totals.parsedPayments === 1 ? 'payment' : 'payments'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">With the pace</p>
                    <p className="text-2xl font-bold tabular-nums">{formatMoney(totals.withExtra)}</p>
                    <p className="text-xs text-muted-foreground">{totals.extra !== null && totals.extra > 0 ? `minimums + ${formatMoney(totals.extra)} extra` : 'the minimums alone'}</p>
                  </div>
                </div>
                <div className="mt-4 border-t pt-3">
                  <p className="text-xs text-muted-foreground">The combined floor</p>
                  <p className="text-xl font-bold tabular-nums">{floorHeadline(totals) === '—' ? <span aria-hidden="true">—</span> : `At this pace, ${floorHeadline(totals)}`}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{floorSubLine(totals)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">The pace: {paceLine(totals)}.</p>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to total yet — the band fills as the list does.</p>
            )}
            <p className="mt-3 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
              This page is not financial advice, and no interest is simulated — the plan is floors over what is written: balance &divide; payment arithmetic, floored up, and interest stays your lender&rsquo;s math. Nothing is promised but the floor.
            </p>
          </div>

          <LensCard lens={snowball} testId="debt-payoff-snowball" />
          <LensCard lens={avalanche} testId="debt-payoff-avalanche" />

          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download HTML
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
              <Button type="button" variant="outline" onClick={downloadJson} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Export JSON
              </Button>
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="size-4" aria-hidden="true" /> Import JSON
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone HTML file with zero JavaScript: the header, the totals band with the no-interest sentence, the debt table exactly as typed, and both lenses — it opens from disk or any static host. The JSON is the full persisted shape; an import that fails any check is refused by name and never partially applied.
            </p>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import a debt plan JSON file" onChange={(e) => void onImportFile(e)} />
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="debt-payoff-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the plan
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The same pages, straight to the browser&rsquo;s own dialog: A4 portrait — the header with the totals band, the debt table in your order, then the two lenses.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: this plan is not financial advice, and no interest is simulated — the plan is floors over what is written, never a promised payoff date. Loan &amp; Interest amortizes one loan; Expense Tracker scores spend after it happens; Subscription Tracker watches the recurring charges — nothing planned the way out of several balances, so this does. Nothing here touches the network: the plan is built, floored, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the plan is built, floored, exported and printed locally, and the only thing stored is the plan itself in this browser under one localStorage key." />

      {/* Print-only: the header with the totals band, the debt table and the
          two lenses, laid out from the same renderer output as the preview
          and the export — A4 portrait, one page div per printed page. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && pages.map((page, i) => <div key={i} className="dp-print-page" dangerouslySetInnerHTML={{ __html: page }} />)}
      </div>
    </div>
  )
}
