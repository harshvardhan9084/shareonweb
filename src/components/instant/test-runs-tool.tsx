'use client'

// Test Run Log — the pass/fail ledger before the ship, kept in this tab: a
// header that names the suite ("checkout flow — v2.4") and an optional
// target line, both carried onto the export and the printout; up to forty
// cases, each defined once — a free-text title, optional multi-line steps,
// an expected result — kept in manual order and movable only by the arrows;
// and up to twelve runs as free-text names ("rc1", "rc2", "Dec 24 smoke" —
// no date picker, on purpose), the last column always the most recent sweep.
// The marks grid is case × run: each cell cycles on tap blank → pass →
// fail → skip, P in the ledger's green, F in red, S in gray-amber, and the
// case column sticks on phones while the grid scrolls sideways on
// proportional minmax(0,1fr) tracks — never fixed pixel widths. One stated
// rule is printed above the tallies and again in the export: pass rate =
// passes ÷ (passes + fails); skip counts separately; a blank is not a miss
// — a case not yet run in that sweep sits out of both sides. The live math
// is computed from the marks on every render and never stored: per-run
// pass, fail, skip, not-yet and pass rate under the rule; a mixed flag on
// any case holding at least one pass and one fail across runs — named
// arithmetic, never judgment — and a watchlist of the cases that failed in
// the most recent run, highlighted in manual row order because the board
// never reorders; when the last run has no marks, the watchlist says so in
// one honest sentence. Amber flags are counted, never blocked: duplicate
// case titles, duplicate run names — both rows keep their marks; blanks
// are blanks. Deleting a case or a run takes its marks with it, and the
// toast names the count; erasing everything is two-step. One renderer
// builds the ledger and feeds every consumer — the live preview, the
// standalone HTML export with zero JavaScript, and the print pages on A4
// landscape (the grid needs the width) — so the ledger you look at is the
// ledger you get. Storage is this browser only, under one localStorage key
// (kontivo-test-runs-v1); nothing uploads, nothing syncs; the whole ledger
// moves as JSON and a file — or a saved state — that does not validate is
// refused by name, never half-applied. The page says plainly what it is
// not: this is not a CI runner — nothing executes here; the ledger
// remembers what you marked, and the marks are the truth it owns. The
// neighbors are named: API Tester fires one request, Device Test checks one
// device, Release Notes ships the notes — nothing kept the pass/fail
// ledger before the ship; this one does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, Download, ListChecks, Plus, Printer, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** The three marks, and only these three. Blank — not yet run in that
 *  sweep — is the absence of a key, never a stored value. */
type Mark = 'P' | 'F' | 'S'

/** One test case, defined once: a free-text title, optional multi-line
 *  steps, an expected result. The id keys its marks. */
interface TestCase {
  id: string
  title: string
  steps: string
  expected: string
}

/** One run: a free-text name ("rc1", "Dec 24 smoke") — no date picker, on
 *  purpose. Manual order is the sweep order; the last row is the latest. */
interface RunCol {
  id: string
  name: string
}

/** The whole persisted shape — the storage key, the JSON export and the
 *  JSON import all agree on it, whole or not at all. */
interface TestRunsState {
  suite: string
  target: string
  cases: TestCase[]
  runs: RunCol[]
  /** Keyed `${runId}:${caseId}`; a missing key is a blank — not yet run. */
  marks: Record<string, Mark>
}

/** One run's counts under the stated rule. Not-yet is the cases this sweep
 *  has not touched; a blank sits out of both sides of the rate. */
interface RunTally {
  run: RunCol
  pass: number
  fail: number
  skip: number
  notYet: number
  rate: number | null
}

/** One case, computed: the runs it passed and failed in, the mixed flag
 *  (≥1 pass AND ≥1 fail — named arithmetic, never judgment), and whether
 *  it failed in the most recent sweep. */
interface CaseMath {
  testCase: TestCase
  index: number
  mixed: boolean
  passedIn: RunCol[]
  failedIn: RunCol[]
  failedLast: boolean
}

/** Everything the renderers and the panels need, computed once so no
 *  consumer can drift from another. */
interface RunsView {
  tallies: RunTally[]
  all: { pass: number; fail: number; skip: number; notYet: number; marks: number; rate: number | null }
  casesMath: CaseMath[]
  mixedCases: CaseMath[]
  watchlist: CaseMath[]
  lastRun: RunCol | null
  lastRunHasMarks: boolean
  dupTitles: Set<string>
  dupRuns: Set<string>
  flagCount: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-test-runs-v1'
const MAX_CASES = 40
const MAX_RUNS = 12

const LEN_SUITE = 120
const LEN_TARGET = 160
const LEN_TITLE = 80
const LEN_STEPS = 600
const LEN_EXPECTED = 160
const LEN_RUN = 40

// The tap cycle: blank (not yet run) -> pass -> fail -> skip -> blank.
// One order, everywhere.
const CYCLE: ReadonlyArray<Mark | ''> = ['', 'P', 'F', 'S']

const MARK_META: Record<Mark, { name: string; color: string }> = {
  P: { name: 'pass', color: '#33604a' },
  F: { name: 'fail', color: '#a14536' },
  S: { name: 'skip', color: '#8a6d3b' },
}

// THE rule, verbatim, printed above the tallies in the panel and again in
// the export. There is no second rule to consult.
const RULE_TEXT = 'pass rate = passes \u00F7 (passes + fails); skip counts separately; a blank is not a miss \u2014 a case not yet run in that sweep sits out of both sides.'
const RULE_FORMULA = 'printed as a percentage, rounded to whole \u2014 and not-yet counts the cases with no mark in that run.'

// The ledger's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is a ledger, not skins.
const TR_BG = '#fbf7ee'
const TR_TEXT = '#241c11'
const TR_MUTED = '#6f6455'
const TR_ACCENT = '#33604a'
const TR_EDGE = 'rgba(36,28,17,.14)'
const AMBER = '#b45309'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'test-runs-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const TALLY_ROOT = 'test-runs-tallies-root'
const TALLY_SEL = `#${TALLY_ROOT}`
const WATCH_ROOT = 'test-runs-watch-root'
const WATCH_SEL = `#${WATCH_ROOT}`
const PRINT_ROOT = 'test-runs-print-root'

const EMPTY_STATE: TestRunsState = { suite: '', target: '', cases: [], runs: [], marks: {} }

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  ledger document — no exceptions. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isMark(v: unknown): v is Mark {
  return v === 'P' || v === 'F' || v === 'S'
}

function normKey(s: string): string {
  return s.trim().toLowerCase()
}

function caseTitle(c: TestCase): string {
  return c.title.trim() || '(untitled case)'
}

function runLabel(r: RunCol): string {
  return r.name.trim() || '(untitled run)'
}

function markKey(runId: string, caseId: string): string {
  return `${runId}:${caseId}`
}

function nextMark(cur: Mark | ''): Mark | '' {
  return CYCLE[(CYCLE.indexOf(cur) + 1) % CYCLE.length]
}

/** passes ÷ (passes + fails), as a whole percentage. No pass and no fail —
 *  no rate; the caller prints a dash rather than inventing one. */
function rateOf(pass: number, fail: number): number | null {
  const taken = pass + fail
  return taken > 0 ? Math.round((pass / taken) * 100) : null
}

/** Marks minus the keys a delete takes with it (a run's prefix or a case's
 *  suffix) — the pure half of the named delete toasts. */
function marksWithout(marks: Record<string, Mark>, pred: (k: string) => boolean): Record<string, Mark> {
  return Object.fromEntries(Object.entries(marks).filter(([k]) => !pred(k)))
}

// ---------- the honest math, computed once ----------

/**
 * The whole ledger, computed once for every consumer. Nothing is invented:
 * the rate is claimed only where passes and fails exist; skips and blanks
 * stay out of both sides of the rule; the mixed flag is the named
 * arithmetic (at least one pass AND one fail across runs); the watchlist
 * reads the last column in manual order and never reorders the board.
 */
function computeRunsView(state: TestRunsState): RunsView {
  const tallies: RunTally[] = state.runs.map((run) => {
    let pass = 0
    let fail = 0
    let skip = 0
    for (const c of state.cases) {
      const m = state.marks[markKey(run.id, c.id)]
      if (m === 'P') pass += 1
      else if (m === 'F') fail += 1
      else if (m === 'S') skip += 1
    }
    return { run, pass, fail, skip, notYet: state.cases.length - pass - fail - skip, rate: rateOf(pass, fail) }
  })

  const passAll = tallies.reduce((n, t) => n + t.pass, 0)
  const failAll = tallies.reduce((n, t) => n + t.fail, 0)
  const skipAll = tallies.reduce((n, t) => n + t.skip, 0)
  const all = {
    pass: passAll,
    fail: failAll,
    skip: skipAll,
    notYet: state.cases.length * state.runs.length - passAll - failAll - skipAll,
    marks: passAll + failAll + skipAll,
    rate: rateOf(passAll, failAll),
  }

  const lastRun = state.runs.length > 0 ? state.runs[state.runs.length - 1] : null
  const lastRunHasMarks =
    lastRun !== null && state.cases.some((c) => state.marks[markKey(lastRun.id, c.id)] !== undefined)

  const casesMath: CaseMath[] = state.cases.map((testCase, index) => {
    const passedIn = state.runs.filter((r) => state.marks[markKey(r.id, testCase.id)] === 'P')
    const failedIn = state.runs.filter((r) => state.marks[markKey(r.id, testCase.id)] === 'F')
    return {
      testCase,
      index,
      mixed: passedIn.length > 0 && failedIn.length > 0,
      passedIn,
      failedIn,
      failedLast: lastRun !== null && state.marks[markKey(lastRun.id, testCase.id)] === 'F',
    }
  })

  const titleCounts = new Map<string, number>()
  for (const c of state.cases) {
    const k = normKey(c.title)
    if (k === '') continue
    titleCounts.set(k, (titleCounts.get(k) ?? 0) + 1)
  }
  const dupTitles = new Set([...titleCounts.entries()].filter(([, n]) => n > 1).map(([k]) => k))

  const runCounts = new Map<string, number>()
  for (const r of state.runs) {
    const k = normKey(r.name)
    if (k === '') continue
    runCounts.set(k, (runCounts.get(k) ?? 0) + 1)
  }
  const dupRuns = new Set([...runCounts.entries()].filter(([, n]) => n > 1).map(([k]) => k))

  const flaggedCases = state.cases.filter((c) => c.title.trim() !== '' && dupTitles.has(normKey(c.title))).length
  const flaggedRuns = state.runs.filter((r) => r.name.trim() !== '' && dupRuns.has(normKey(r.name))).length

  return {
    tallies,
    all,
    casesMath,
    mixedCases: casesMath.filter((cm) => cm.mixed),
    watchlist: casesMath.filter((cm) => cm.failedLast),
    lastRun,
    lastRunHasMarks,
    dupTitles,
    dupRuns,
    flagCount: flaggedCases + flaggedRuns,
  }
}

// ---------- the renderer: one renderer, every consumer ----------
// trCss(), headerMarkup(), casesMarkup(), ledgerMarkup(), ruleMarkup(),
// tallyMarkup(), mixedMarkup(), watchMarkup(), trPageList() and
// buildTestRunsDocument() are the single source for what this ledger is.
// The live preview, the exported document and the print pages all render
// their output, so nothing about a mark is ever implemented twice and the
// file cannot drift from the panels.

function trCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.9rem;background:${TR_BG};color:${TR_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.tr-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${TR_ACCENT}}`,
    `${prefix}.tr-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.tr-target{margin:.35rem 0 0;font-size:.9rem;color:${TR_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.tr-bar{width:4rem;height:3px;border-radius:999px;background:${TR_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.tr-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${TR_EDGE};page-break-after:avoid}`,
    `${prefix}.tr-law{margin:0 0 1.1rem;padding:.7rem .9rem;border-left:3px solid ${TR_ACCENT};border-radius:.4rem;background:rgba(51,96,74,.07);font-size:.92rem}`,
    `${prefix}.tr-law strong{font-weight:700}`,
    `${prefix}.tr-law-formula{display:block;margin-top:.3rem;color:${TR_MUTED};font-size:.85rem}`,
    `${prefix}.tr-gridwrap{overflow-x:auto}`,
    `${prefix}.tr-grid{width:100%;border-collapse:collapse;font-size:.88rem}`,
    `${prefix}.tr-grid th,${prefix}.tr-grid td{border:1px solid ${TR_EDGE};padding:.3rem .4rem;text-align:center;vertical-align:middle}`,
    `${prefix}.tr-grid thead th{font-size:.68rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${TR_MUTED};background:rgba(36,28,17,.03)}`,
    `${prefix}.tr-grid .tr-name{text-align:left;font-weight:600;min-width:9rem;overflow-wrap:anywhere}`,
    `${prefix}.tr-grid tr{page-break-inside:avoid}`,
    `${prefix}.tr-cellmark{font-weight:700}`,
    `${prefix}.tr-m-p{color:${TR_ACCENT}}`,
    `${prefix}.tr-m-f{color:#a14536}`,
    `${prefix}.tr-m-s{color:#8a6d3b}`,
    `${prefix}.tr-tag{margin-left:.4rem;font-size:.62rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${AMBER};white-space:nowrap}`,
    `${prefix}.tr-last{margin-left:.3rem;font-size:.6rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${TR_ACCENT};white-space:nowrap}`,
    `${prefix}.tr-legend{margin:.5rem 0 0;font-size:.8rem;color:${TR_MUTED}}`,
    `${prefix}.tr-tablewrap{overflow-x:auto}`,
    `${prefix}.tr-table{width:100%;border-collapse:collapse;font-size:.92rem;margin:0 0 1.1rem}`,
    `${prefix}.tr-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${TR_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.tr-table td{padding:.38rem .55rem;border-bottom:1px solid ${TR_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.tr-table th.num,${prefix}.tr-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.tr-table tfoot td{border-top:2px solid rgba(36,28,17,.25);border-bottom:none;font-weight:600}`,
    `${prefix}.tr-table tr{page-break-inside:avoid}`,
    `${prefix}.tr-item{margin:.3rem 0;font-size:.92rem;overflow-wrap:anywhere}`,
    `${prefix}.tr-watch{margin:0 0 .6rem;padding:.6rem .8rem;border:1px solid rgba(161,69,54,.45);border-radius:.5rem;background:rgba(161,69,54,.07)}`,
    `${prefix}.tr-watch .tr-item{margin:.25rem 0;color:#7c2d12}`,
    `${prefix}.tr-note{margin:.4rem 0;font-size:.82rem;color:${TR_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.tr-empty{margin:.6rem 0;color:${TR_MUTED};font-style:italic}`,
    `${prefix}.tr-muted{color:${TR_MUTED}}`,
    `${prefix}.tr-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${TR_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${TR_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the suite band (cases, runs, marks entered), the title as
 *  typed (or the honest default), and the target line carried verbatim
 *  when it exists. */
function headerMarkup(state: TestRunsState): string {
  const nCases = state.cases.length
  const nRuns = state.runs.length
  const nMarks = Object.keys(state.marks).length
  return [
    '<header class="tr-cover">',
    `<p class="tr-kicker">Test run log \u00B7 ${nCases} ${nCases === 1 ? 'case' : 'cases'} \u00B7 ${nRuns} ${nRuns === 1 ? 'run' : 'runs'} \u00B7 ${nMarks} marks entered</p>`,
    `<h1 class="tr-cover-title">${escapeHtml(state.suite.trim() || 'Untitled suite')}</h1>`,
    state.target.trim() !== '' ? `<p class="tr-target">${escapeHtml(state.target.trim())}</p>` : '',
    '<div class="tr-bar" aria-hidden="true"></div>',
    '</header>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The cases as defined: title, steps (line breaks kept), expected — the
 *  one place the ledger carries what each case asks. Blanks print dashes. */
function casesMarkup(state: TestRunsState): string {
  if (state.cases.length === 0) {
    return '<p class="tr-empty">No cases yet — the ledger starts with the first case defined.</p>'
  }
  const rows = state.cases
    .map((c, i) => {
      const steps = c.steps.trim()
      const stepsCell = steps === '' ? '<span class="tr-muted">\u2014</span>' : escapeHtml(steps).replace(/\r?\n/g, '<br>')
      const expected = c.expected.trim()
      const expectedCell = expected === '' ? '<span class="tr-muted">\u2014</span>' : escapeHtml(expected)
      return `<tr><td class="num">${i + 1}</td><td>${escapeHtml(caseTitle(c))}</td><td>${stepsCell}</td><td>${expectedCell}</td></tr>`
    })
    .join('')
  return [
    '<div class="tr-tablewrap">',
    '<table class="tr-table"><thead><tr><th scope="col" class="num">#</th><th scope="col">Case</th><th scope="col">Steps</th><th scope="col">Expected</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table></div>',
  ].join('\n')
}

/** The ledger grid: case rows × run columns, the mark letters in their
 *  colors, blank cells honestly empty, dup and mixed tags riding the row
 *  header, and "latest" riding the last column. */
function ledgerMarkup(state: TestRunsState, view: RunsView): string {
  if (state.cases.length === 0 || state.runs.length === 0) {
    return '<p class="tr-empty">The grid is empty — no cases or no runs yet.</p>'
  }
  const head = state.runs
    .map((r, i) => {
      const last = i === state.runs.length - 1 ? ' <span class="tr-last">latest</span>' : ''
      const dup = view.dupRuns.has(normKey(r.name)) ? ' <span class="tr-tag">dup</span>' : ''
      return `<th scope="col">${escapeHtml(runLabel(r))}${last}${dup}</th>`
    })
    .join('')
  const rows = view.casesMath
    .map((cm) => {
      const mixed = cm.mixed ? ' <span class="tr-tag">mixed</span>' : ''
      const dup = view.dupTitles.has(normKey(cm.testCase.title)) ? ' <span class="tr-tag">dup</span>' : ''
      const cells = state.runs
        .map((r) => {
          const m = state.marks[markKey(r.id, cm.testCase.id)]
          return m ? `<td><span class="tr-cellmark tr-m-${m.toLowerCase()}">${m}</span></td>` : '<td></td>'
        })
        .join('')
      return `<tr><th scope="row" class="tr-name">${cm.index + 1} \u00B7 ${escapeHtml(caseTitle(cm.testCase))}${mixed}${dup}</th>${cells}</tr>`
    })
    .join('\n')
  return [
    '<div class="tr-gridwrap">',
    '<table class="tr-grid">',
    `<thead><tr><th scope="col" class="tr-name">Case</th>${head}</tr></thead>`,
    `<tbody>${rows}</tbody>`,
    '</table></div>',
    '<p class="tr-legend">P pass in green \u00B7 F fail in red \u00B7 S skip in gray-amber \u00B7 blank \u2014 not yet run in that sweep.</p>',
  ].join('\n')
}

function ruleMarkup(): string {
  return `<div class="tr-law"><strong>The one rule:</strong> ${escapeHtml(RULE_TEXT)}<span class="tr-law-formula">${escapeHtml(RULE_FORMULA)}</span></div>`
}

/** The full tally table: one row per run in manual order, and an "all
 *  runs" row of the same arithmetic summed over every mark. */
function tallyMarkup(view: RunsView): string {
  if (view.tallies.length === 0) {
    return '<p class="tr-empty">No runs yet — the tallies appear with the first sweep.</p>'
  }
  const head = ['Run', 'Pass', 'Fail', 'Skip', 'Not yet', 'Pass rate']
    .map((h, i) => `<th scope="col"${i > 0 ? ' class="num"' : ''}>${h}</th>`)
    .join('')
  const rateCell = (rate: number | null) => (rate === null ? '<span class="tr-muted">\u2014</span>' : `${rate}%`)
  const rows = view.tallies
    .map((t) => {
      const dup = view.dupRuns.has(normKey(t.run.name)) ? ' <span class="tr-tag">dup</span>' : ''
      return `<tr><td>${escapeHtml(runLabel(t.run))}${dup}</td><td class="num">${t.pass}</td><td class="num">${t.fail}</td><td class="num">${t.skip}</td><td class="num">${t.notYet}</td><td class="num">${rateCell(t.rate)}</td></tr>`
    })
    .join('\n')
  const a = view.all
  const foot = `<tfoot><tr><td>All runs</td><td class="num">${a.pass}</td><td class="num">${a.fail}</td><td class="num">${a.skip}</td><td class="num">${a.notYet}</td><td class="num">${rateCell(a.rate)}</td></tr></tfoot>`
  return [
    '<table class="tr-table">',
    `<thead><tr>${head}</tr></thead>`,
    `<tbody>${rows}</tbody>`,
    foot,
    '</table>',
  ].join('\n')
}

/** The mixed list: the named arithmetic printed out — which runs a case
 *  passed and which it failed. Manual order, never a judgment. */
function mixedMarkup(view: RunsView): string {
  if (view.mixedCases.length === 0) {
    return '<p class="tr-empty">No case holds both a pass and a fail across runs — the mixed list is empty.</p>'
  }
  const items = view.mixedCases
    .map((cm) => {
      const passed = cm.passedIn.map((r) => escapeHtml(runLabel(r))).join(', ')
      const failed = cm.failedIn.map((r) => escapeHtml(runLabel(r))).join(', ')
      return `<p class="tr-item">${cm.index + 1} \u00B7 ${escapeHtml(caseTitle(cm.testCase))} \u2014 passed in ${passed} \u00B7 failed in ${failed}</p>`
    })
    .join('')
  return [
    items,
    '<p class="tr-note">Mixed is named arithmetic — at least one pass and one fail across runs; what to do about it is the tester&#8217;s call.</p>',
  ].join('\n')
}

/** The watchlist: the cases that failed in the most recent sweep — the
 *  LAST column in manual order — or the one honest sentence when that
 *  sweep has no marks yet. The board never reorders. */
function watchMarkup(view: RunsView): string {
  if (view.lastRun === null) {
    return '<p class="tr-empty">No runs yet — the watchlist starts with the first sweep.</p>'
  }
  const lr = view.lastRun
  if (!view.lastRunHasMarks) {
    return `<p class="tr-empty">\u201C${escapeHtml(runLabel(lr))}\u201D has no marks yet \u2014 the watchlist waits for a sweep with marks in it.</p>`
  }
  if (view.watchlist.length === 0) {
    return `<p class="tr-empty">No fails in \u201C${escapeHtml(runLabel(lr))}\u201D \u2014 the watchlist is clear.</p>`
  }
  const rows = view.watchlist
    .map((cm) => `<p class="tr-item">${cm.index + 1} \u00B7 ${escapeHtml(caseTitle(cm.testCase))} \u2014 failed in \u201C${escapeHtml(runLabel(lr))}\u201D</p>`)
    .join('')
  return [
    `<div class="tr-watch">${rows}</div>`,
    '<p class="tr-note">The watchlist reads the last column in manual row order \u2014 the board never reorders; clearing a case means marking it again.</p>',
  ].join('\n')
}

/** The ledger as print pages, in order: header, cases, the grid, the
 *  stated rule above the tallies, the mixed list, the watchlist. */
function trPageList(state: TestRunsState, view: RunsView): string[] {
  const pages: string[] = []
  pages.push(`<div class="tr-page">${headerMarkup(state)}</div>`)
  if (state.cases.length > 0) {
    pages.push(`<div class="tr-page"><h2 class="tr-section-title">The cases</h2>${casesMarkup(state)}</div>`)
  }
  if (state.cases.length > 0 && state.runs.length > 0) {
    pages.push(`<div class="tr-page"><h2 class="tr-section-title">The ledger</h2>${ledgerMarkup(state, view)}</div>`)
  }
  if (state.cases.length > 0 && state.runs.length > 0) {
    pages.push(`<div class="tr-page"><h2 class="tr-section-title">The tallies</h2>${ruleMarkup()}${tallyMarkup(view)}</div>`)
  }
  if (state.cases.length > 0 && state.runs.length > 0) {
    pages.push(`<div class="tr-page"><h2 class="tr-section-title">The mixed cases</h2>${mixedMarkup(view)}</div>`)
  }
  if (state.runs.length > 0) {
    pages.push(`<div class="tr-page"><h2 class="tr-section-title">The watchlist</h2>${watchMarkup(view)}</div>`)
  }
  return pages
}

// The standalone document: doctype, inline stylesheet, the pages, and zero
// JavaScript — a ledger's navigation is scrolling and paper, which is what
// pages do without script. The print block inside the file lays A4
// landscape for anyone who prints the export directly: the grid needs the
// width.
function buildTestRunsDocument(state: TestRunsState, view: RunsView): string {
  const docTitle = escapeHtml(state.suite.trim() || 'Test run log')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.tr-root{max-width:52rem;width:100%}',
    trCss('.tr-root', '.tr-root '),
    '@media print{.tr-gridwrap,.tr-tablewrap{overflow:visible}.tr-page{page-break-after:always;break-after:page}.tr-page:last-of-type{page-break-after:auto}}',
    '@page{size:A4 landscape;margin:12mm 14mm}',
    '</style></head><body><main class="tr-root">',
    trPageList(state, view).join('\n'),
    '<footer class="tr-foot"><span>Built with ShareOnWeb&#8217;s Test Run Log</span><span>This file carries no JavaScript \u2014 the marks are the truth it owns.</span></footer>',
    '</main></body></html>',
  ].join('\n')
}

// ---------- the strict door: one validator, two consumers ----------

type LedgerCheck = { ok: true; state: TestRunsState } | { ok: false; defect: string }

/**
 * Validate the whole ledger before anything is applied: the header, every
 * case, every run, every mark. The first defect refuses — named precisely
 * enough to fix — and nothing is ever applied half-way. Both the saved
 * localStorage state and the imported JSON file pass through this same
 * door, so the saved tab and the moved file are held to one standard.
 */
function validateLedger(raw: unknown): LedgerCheck {
  const refuse = (defect: string): LedgerCheck => ({ ok: false, defect })
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return refuse('the file has no ledger at the top \u2014 it is not an object')
  }
  const e = raw as Record<string, unknown>
  if (typeof e.suite !== 'string') return refuse('the suite name is missing or not text')
  if (typeof e.target !== 'string') return refuse('the target line is missing or not text')

  if (!Array.isArray(e.cases)) return refuse('"cases" is not a list')
  if (e.cases.length > MAX_CASES) return refuse(`${e.cases.length} cases \u2014 the ledger holds ${MAX_CASES}`)
  const seen = new Set<string>()
  const caseIds = new Set<string>()
  const cases: TestCase[] = []
  for (let i = 0; i < e.cases.length; i++) {
    const rc: unknown = e.cases[i]
    if (typeof rc !== 'object' || rc === null || Array.isArray(rc)) return refuse(`case ${i + 1} is not an object`)
    const c = rc as Record<string, unknown>
    const id = typeof c.id === 'string' ? c.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return refuse(`case ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)`)
    }
    if (seen.has(id)) return refuse(`id "${id}" appears twice`)
    if (typeof c.title !== 'string') return refuse(`case ${i + 1} has no title text`)
    if (typeof c.steps !== 'string') return refuse(`case ${i + 1} has steps that are not text`)
    if (typeof c.expected !== 'string') return refuse(`case ${i + 1} has an expected result that is not text`)
    seen.add(id)
    caseIds.add(id)
    cases.push({
      id,
      title: c.title.slice(0, LEN_TITLE),
      steps: c.steps.slice(0, LEN_STEPS),
      expected: c.expected.slice(0, LEN_EXPECTED),
    })
  }

  if (!Array.isArray(e.runs)) return refuse('"runs" is not a list')
  if (e.runs.length > MAX_RUNS) return refuse(`${e.runs.length} runs \u2014 the ledger holds ${MAX_RUNS}`)
  const runIds = new Set<string>()
  const runs: RunCol[] = []
  for (let i = 0; i < e.runs.length; i++) {
    const rr: unknown = e.runs[i]
    if (typeof rr !== 'object' || rr === null || Array.isArray(rr)) return refuse(`run ${i + 1} is not an object`)
    const r = rr as Record<string, unknown>
    const id = typeof r.id === 'string' ? r.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return refuse(`run ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)`)
    }
    if (seen.has(id)) return refuse(`id "${id}" appears twice`)
    if (typeof r.name !== 'string') return refuse(`run ${i + 1} has no name text`)
    seen.add(id)
    runIds.add(id)
    runs.push({ id, name: r.name.slice(0, LEN_RUN) })
  }

  if (typeof e.marks !== 'object' || e.marks === null || Array.isArray(e.marks)) return refuse('"marks" is not a table')
  const marks: Record<string, Mark> = {}
  for (const [k, v] of Object.entries(e.marks as Record<string, unknown>)) {
    const i = k.indexOf(':')
    if (i <= 0 || k.indexOf(':', i + 1) !== -1) return refuse(`mark key "${k}" does not name a run and a case as runId:caseId`)
    const runId = k.slice(0, i)
    const caseId = k.slice(i + 1)
    if (!runIds.has(runId)) return refuse(`marks reference run "${runId}", which the ledger does not contain`)
    if (!caseIds.has(caseId)) return refuse(`marks reference case "${caseId}", which the ledger does not contain`)
    if (!isMark(v)) return refuse(`the mark at "${k}" is not P, F or S`)
    marks[k] = v
  }

  return {
    ok: true,
    state: {
      suite: e.suite.slice(0, LEN_SUITE),
      target: e.target.slice(0, LEN_TARGET),
      cases,
      runs,
      marks,
    },
  }
}

/** Read the key back through the strict door: a defective stored state is
 *  refused BY NAME and never applied half-way. null means the key holds
 *  nothing — the first visit. */
function loadStored(): LedgerCheck | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, defect: 'the saved ledger is not valid JSON' }
  }
  return validateLedger(parsed)
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  trCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The rule/tallies panel and the watch panel drink from the same well: the
// renderer's own output, injected under scoped paper roots — what the
// panels show is byte-for-byte what the export and the printout carry.
const PANEL_CSS = [
  trCss(TALLY_SEL, `${TALLY_SEL} `),
  trCss(WATCH_SEL, `${WATCH_SEL} `),
  `${TALLY_SEL},${WATCH_SEL}{padding:1rem 1.1rem;border-radius:1rem}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the same pages the
// export writes. A4 LANDSCAPE on purpose: the marks grid needs the width,
// and the print grid drops its padding a notch so twelve columns fit.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.tr-print-page{page-break-after:always}',
  '.tr-print-page:last-child{page-break-after:auto}',
  `#${PRINT_ROOT} .tr-grid{font-size:.72rem}`,
  `#${PRINT_ROOT} .tr-grid th,#${PRINT_ROOT} .tr-grid td{padding:.16rem .22rem}`,
  `#${PRINT_ROOT} .tr-gridwrap,#${PRINT_ROOT} .tr-tablewrap{overflow:visible}`,
  '}',
  '@page{size:A4 landscape;margin:12mm 14mm}',
  trCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// The editing grid's own wrapper: thin scrollbars in both directions, so a
// forty-case, twelve-run book is still navigable on a phone.
const LIVE_CSS = '.tr-live-scroll{scrollbar-width:thin}.tr-live-scroll::-webkit-scrollbar{width:8px;height:8px}.tr-live-scroll::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}'

// ---------- the sample ----------

// The checkout flow suite, built to exercise the features in one look:
// eight cases across three sweeps with mixed marks — discount stacking and
// expired card pass and fail across runs (mixed, named arithmetic), order
// email carries the one skip, refund window fails in the latest sweep (the
// watchlist's member), and saved address, currency switch and empty cart
// hold honest blanks the tallies sit out. The rule demonstrates itself
// before a word is typed.
const CASE_SEEDS: ReadonlyArray<{ title: string; steps: string; expected: string }> = [
  { title: 'guest checkout', steps: 'add one item to the cart\ngo to checkout\ntap continue as guest', expected: 'the order confirms without an account' },
  { title: 'discount stacking', steps: 'apply WELCOME10\napply FREESHIP\nread the total', expected: 'both codes apply once and the total reflects both' },
  { title: 'expired card', steps: 'save a card past its expiry\npay with it', expected: 'the payment declines with a clear message' },
  { title: 'saved address', steps: '', expected: 'the saved address fills in and stays editable' },
  { title: 'currency switch', steps: 'switch the currency mid-cart', expected: '' },
  { title: 'order email', steps: '', expected: 'one confirmation email, in the order\u2019s locale' },
  { title: 'refund window', steps: 'refund on day 13\nrefund on day 15', expected: 'the window boundary matches the policy page' },
  { title: 'empty cart', steps: '', expected: '' },
]

const RUN_SEEDS: ReadonlyArray<string> = ['rc1', 'rc2', 'Dec 24 smoke']

type MarkSeed = Mark | ''

// Rows are cases, columns are [rc1, rc2, Dec 24 smoke]; '' is a blank.
const MARK_SEEDS: ReadonlyArray<ReadonlyArray<MarkSeed>> = [
  ['P', 'P', 'P'], // guest checkout — clean across all three sweeps
  ['P', 'F', 'P'], // discount stacking — mixed: passed in rc1 and the smoke, failed in rc2
  ['F', 'P', 'P'], // expired card — mixed, red in rc1 only
  ['P', 'P', ''], // saved address — the latest sweep has not reached it yet
  ['P', '', 'P'], // currency switch — skipped in rc2, honestly blank
  ['P', 'P', 'S'], // order email — the one skip, in the latest sweep
  ['', 'P', 'F'], // refund window — blank in rc1, failed in the latest sweep
  ['P', '', ''], // empty cart — barely run, the blanks sit out
]

function sampleState(): TestRunsState {
  const cases: TestCase[] = CASE_SEEDS.map((c, i) => ({ id: `tr-sample-case-${i + 1}`, title: c.title, steps: c.steps, expected: c.expected }))
  const runs: RunCol[] = RUN_SEEDS.map((name, i) => ({ id: `tr-sample-run-${i + 1}`, name }))
  const marks: Record<string, Mark> = {}
  cases.forEach((c, ci) => {
    MARK_SEEDS[ci].forEach((m, ri) => {
      if (m) marks[markKey(runs[ri].id, c.id)] = m
    })
  })
  return { suite: 'checkout flow \u2014 v2.4', target: 'clear the reds before Thursday\u2019s ship', cases, runs, marks }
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

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground sm:size-8" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// Shared tailwind classes for the editing grid: proportional minmax(0,1fr)
// tracks set on the container (never fixed px), the case column and the
// header row sticky inside the scroll box.
const GRID_CORNER = 'sticky left-0 top-0 z-30 border-b border-r bg-card px-2 py-1.5 text-left text-[10px] font-semibold uppercase tracking-wide text-muted-foreground'
const GRID_HEAD = 'sticky top-0 z-20 border-b bg-card px-1 py-1.5 text-center text-[10px] font-semibold leading-tight text-muted-foreground'
const GRID_CASE = 'sticky left-0 z-10 flex items-center gap-1 overflow-hidden border-r bg-card px-2 text-left text-xs font-medium'
const GRID_CELL = 'flex h-11 w-full items-center justify-center text-sm font-bold tabular-nums transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:h-9'

// ---------- the tool ----------

export function TestRunsTool() {
  // Empty everything on both server and client for the first render; the
  // stored ledger arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the ledger is never applied half-way.
  const [state, setState] = useState<TestRunsState>(EMPTY_STATE)
  const [newRun, setNewRun] = useState('')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Erase everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty ledger.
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

  // Load once after mount through the strict door: a ledger is applied only
  // when the whole stored state validates — a defective state is refused by
  // name and nothing of it lands. Nothing saved at all means the first
  // visit, and the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored === null) {
        setState(sampleState())
      } else if (stored.ok) {
        setState(stored.state)
      } else {
        setState(EMPTY_STATE)
        toast.error(`saved ledger refused: ${stored.defect} \u2014 starting empty; load the sample for a starting point`)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // One view of the whole ledger for every consumer — the editing grid,
  // the panels, the preview, the export document and the print pages all
  // read these numbers; computed from the marks on every render, never stored.
  const view = useMemo(() => computeRunsView(state), [state])
  const printPages = useMemo(() => trPageList(state, view), [state, view])
  const hasContent =
    state.cases.length > 0 || state.runs.length > 0 || Object.keys(state.marks).length > 0 || state.suite.trim() !== '' || state.target.trim() !== ''
  const exportHtml = useMemo(() => (hasContent ? buildTestRunsDocument(state, view) : ''), [state, view, hasContent])
  const gridReady = state.cases.length > 0 && state.runs.length > 0
  const lastRunName = state.runs.length > 0 ? runLabel(state.runs[state.runs.length - 1]) : ''

  const patchHeader = (patch: Partial<Pick<TestRunsState, 'suite' | 'target'>>) => setState((s) => ({ ...s, ...patch }))

  const patchCase = (id: string, patch: Partial<Omit<TestCase, 'id'>>) =>
    setState((s) => ({ ...s, cases: s.cases.map((c) => (c.id === id ? { ...c, ...patch } : c)) }))

  const patchRun = (id: string, name: string) => setState((s) => ({ ...s, runs: s.runs.map((r) => (r.id === id ? { ...r, name } : r)) }))

  const addCase = () => {
    if (state.cases.length >= MAX_CASES) {
      toast.error(`${MAX_CASES} cases is the cap \u2014 the ledger holds ${MAX_CASES} cases; delete one to make room`)
      return
    }
    setState((s) => ({ ...s, cases: [...s.cases, { id: mkId(), title: '', steps: '', expected: '' }] }))
  }

  const moveCase = (id: string, dir: -1 | 1) => {
    setState((s) => {
      const idx = s.cases.findIndex((c) => c.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= s.cases.length) return s
      const cases = [...s.cases]
      ;[cases[idx], cases[to]] = [cases[to], cases[idx]]
      return { ...s, cases }
    })
  }

  // Deleting a case takes its marks with it; the toast names the count.
  const removeCase = (id: string) => {
    const idx = state.cases.findIndex((c) => c.id === id)
    if (idx < 0) return
    const gone = state.cases[idx]
    const marksGone = Object.keys(state.marks).filter((k) => k.endsWith(`:${id}`)).length
    const name = gone.title.trim() !== '' ? `\u201C${gone.title.trim()}\u201D` : `the untitled case ${idx + 1}`
    setState((s) => ({
      ...s,
      cases: s.cases.filter((c) => c.id !== id),
      marks: marksWithout(s.marks, (k) => k.endsWith(`:${id}`)),
    }))
    toast.info(`${name} removed \u2014 ${marksGone === 0 ? 'no marks went with it' : `${marksGone} ${marksGone === 1 ? 'mark' : 'marks'} went with it`}`)
  }

  const addRun = () => {
    const name = newRun.trim().slice(0, LEN_RUN)
    if (state.runs.length >= MAX_RUNS) {
      toast.error(`${MAX_RUNS} runs is the cap \u2014 the ledger holds ${MAX_RUNS} runs; delete one to make room`)
      return
    }
    setState((s) => ({ ...s, runs: [...s.runs, { id: mkId(), name }] }))
    setNewRun('')
  }

  const moveRun = (id: string, dir: -1 | 1) => {
    setState((s) => {
      const idx = s.runs.findIndex((r) => r.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= s.runs.length) return s
      const runs = [...s.runs]
      ;[runs[idx], runs[to]] = [runs[to], runs[idx]]
      return { ...s, runs }
    })
  }

  // Deleting a run takes its marks with it; the toast names the count.
  const removeRun = (id: string) => {
    const idx = state.runs.findIndex((r) => r.id === id)
    if (idx < 0) return
    const gone = state.runs[idx]
    const marksGone = Object.keys(state.marks).filter((k) => k.startsWith(`${id}:`)).length
    setState((s) => ({
      ...s,
      runs: s.runs.filter((r) => r.id !== id),
      marks: marksWithout(s.marks, (k) => k.startsWith(`${id}:`)),
    }))
    toast.info(`\u201C${runLabel(gone)}\u201D removed \u2014 ${marksGone === 0 ? 'no marks went with it' : `${marksGone} ${marksGone === 1 ? 'mark' : 'marks'} went with it`}`)
  }

  const cycleMark = (runId: string, caseId: string) => {
    setState((s) => {
      const k = markKey(runId, caseId)
      const next = nextMark(s.marks[k] ?? '')
      const marks: Record<string, Mark> = { ...s.marks }
      if (next === '') delete marks[k]
      else marks[k] = next
      return { ...s, marks }
    })
  }

  const wipeAll = () => {
    const erasedCases = state.cases.length
    const erasedRuns = state.runs.length
    const erasedMarks = Object.keys(state.marks).length
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState(EMPTY_STATE)
    toast.info(`Cleared \u2014 ${erasedCases} ${erasedCases === 1 ? 'case' : 'cases'}, ${erasedRuns} ${erasedRuns === 1 ? 'run' : 'runs'} and ${erasedMarks} ${erasedMarks === 1 ? 'mark' : 'marks'} erased from this browser`)
  }

  const loadSample = () => {
    setState(sampleState())
    toast.info('The sample ledger is on the page \u2014 it replaced whatever was here')
  }

  const applyState = (s: TestRunsState) => setState(s)

  const importFile = async (file: File) => {
    let text = ''
    try {
      text = await file.text()
    } catch {
      toast.error(`\u201C${file.name}\u201D could not be read \u2014 the browser refused the file`)
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch {
      toast.error(`import refused: \u201C${file.name}\u201D is not valid JSON`)
      return
    }
    const r = validateLedger(parsed)
    if (!r.ok) {
      toast.error(`import refused: ${r.defect}`)
      return
    }
    applyState(r.state)
    const n = r.state.cases.length
    const m = r.state.runs.length
    toast.success(`Imported \u2014 ${n} ${n === 1 ? 'case' : 'cases'} across ${m} ${m === 1 ? 'run' : 'runs'}, ${Object.keys(r.state.marks).length} marks entered`)
  }

  const { pick, input: fileInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'test-run-log.html')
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
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' }), 'test-run-log.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const flagsWord = (n: number) => `${n} amber ${n === 1 ? 'flag' : 'flags'}`

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PANEL_CSS}</style>
      <style>{PRINT_CSS}</style>
      <style>{LIVE_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="test-runs-sample">
            <ListChecks className="size-4" aria-hidden="true" /> Load the sample ledger
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {state.cases.length} of {MAX_CASES} cases &middot; {state.runs.length} of {MAX_RUNS} runs &middot; {view.all.marks} marks entered
              {view.flagCount > 0 && ` \u00B7 ${flagsWord(view.flagCount)}`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the ledger \u2014 ${state.cases.length} ${state.cases.length === 1 ? 'case' : 'cases'}, ${state.runs.length} ${state.runs.length === 1 ? 'run' : 'runs'} and ${view.all.marks} marks?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="test-runs-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-header">
            <p className="text-xs font-medium text-muted-foreground">The suite header</p>
            <div className="mt-3 space-y-3">
              <TextField
                id="tr-f-suite"
                label="Suite name"
                hint="Printed as typed &mdash; &ldquo;checkout flow &mdash; v2.4&rdquo; &mdash; and carried onto the export and the printout."
                value={state.suite}
                onChange={(v) => patchHeader({ suite: v })}
                placeholder="checkout flow — v2.4"
                max={LEN_SUITE}
              />
              <TextField
                id="tr-f-target"
                label="The target line (optional)"
                hint="Carried onto the export and the printout, under the suite name."
                value={state.target}
                onChange={(v) => patchHeader({ target: v })}
                placeholder="clear the reds before Thursday’s ship"
                max={LEN_TARGET}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-cases">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The cases</p>
              <p className="text-xs tabular-nums text-muted-foreground">{state.cases.length} of {MAX_CASES}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Each case is defined once: a free-text title, optional multi-line steps, an expected result. Manual order rules &mdash; the arrows are the only
              mover; the board never reorders, and the watchlist reads that order.
            </p>
            {state.cases.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No cases yet &mdash; add one below or load the sample ledger.</p>
            ) : (
              <div className="mt-3 max-h-[30rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {state.cases.map((c, i) => {
                  const cm = view.casesMath[i]
                  const dup = c.title.trim() !== '' && view.dupTitles.has(normKey(c.title))
                  const mixedBits = cm
                    ? [
                        cm.passedIn.length > 0 ? `passed in ${cm.passedIn.map(runLabel).join(', ')}` : '',
                        cm.failedIn.length > 0 ? `failed in ${cm.failedIn.map(runLabel).join(', ')}` : '',
                      ].filter((b) => b !== '')
                    : []
                  return (
                    <div key={c.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">{i + 1}</span>
                        <Input
                          value={c.title}
                          onChange={(e) => patchCase(c.id, { title: e.target.value.slice(0, LEN_TITLE) })}
                          placeholder={`Case ${i + 1} \u2014 e.g. \u201Cguest checkout\u201D`}
                          maxLength={LEN_TITLE}
                          aria-label={`Title for case ${i + 1}`}
                          className="h-11 min-w-0 flex-1 text-sm sm:h-9"
                        />
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move case ${i + 1} up`} disabled={i === 0} onClick={() => moveCase(c.id, -1)}>
                            <ChevronUp className="size-4" aria-hidden="true" />
                          </IconAction>
                          <IconAction label={`Move case ${i + 1} down`} disabled={i === state.cases.length - 1} onClick={() => moveCase(c.id, 1)}>
                            <ChevronDown className="size-4" aria-hidden="true" />
                          </IconAction>
                          <IconAction label={`Delete case ${i + 1}${c.title.trim() !== '' ? ` \u2014 ${c.title.trim()}` : ''}`} onClick={() => removeCase(c.id)}>
                            <Trash2 className="size-4" aria-hidden="true" />
                          </IconAction>
                        </div>
                      </div>
                      <div className="mt-1.5 space-y-1.5 pl-7">
                        <Textarea
                          value={c.steps}
                          onChange={(e) => patchCase(c.id, { steps: e.target.value.slice(0, LEN_STEPS) })}
                          placeholder="Steps (optional) — one per line"
                          aria-label={`Steps for case ${i + 1}`}
                          rows={2}
                          className="min-h-11 text-xs"
                        />
                        <Input
                          value={c.expected}
                          onChange={(e) => patchCase(c.id, { expected: e.target.value.slice(0, LEN_EXPECTED) })}
                          placeholder="Expected result (optional)"
                          maxLength={LEN_EXPECTED}
                          aria-label={`Expected result for case ${i + 1}`}
                          className="h-11 min-w-0 text-xs sm:h-9"
                        />
                      </div>
                      {cm && cm.mixed && (
                        <p className="mt-1.5 pl-7 text-xs text-[#b45309]" aria-live="polite">
                          mixed &mdash; {mixedBits.join(' \u00B7 ')}
                        </p>
                      )}
                      {dup && (
                        <p className="mt-1.5 pl-7 text-xs text-[#b45309]" aria-live="polite">
                          &ldquo;{c.title.trim()}&rdquo; is also another case&rsquo;s title here &mdash; counted, never blocked.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-2.5 text-xs sm:h-8" onClick={addCase} aria-label="Add a case" data-testid="test-runs-add-case">
                <Plus className="size-4" aria-hidden="true" /> Add a case
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-runs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The runs</p>
              <p className="text-xs tabular-nums text-muted-foreground">{state.runs.length} of {MAX_RUNS}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Run names are free text &mdash; &ldquo;rc1&rdquo;, &ldquo;rc2&rdquo;, &ldquo;Dec 24 smoke&rdquo; &mdash; no date picker, on purpose. The last run
              is the most recent sweep; the watchlist reads it. Deleting a run takes its marks with it.
            </p>
            <div className="mt-3 flex gap-2">
              <Input
                id="tr-f-newrun"
                value={newRun}
                onChange={(e) => setNewRun(e.target.value.slice(0, LEN_RUN))}
                placeholder="rc1"
                maxLength={LEN_RUN}
                aria-label="New run name"
                className="h-11 min-w-0 flex-1 font-mono text-xs sm:h-9"
              />
              <Button type="button" variant="outline" className="h-11 shrink-0 gap-1.5 px-3 text-xs sm:h-9" onClick={addRun} aria-label="Add a run">
                <Plus className="size-4" aria-hidden="true" /> Add run
              </Button>
            </div>
            {state.runs.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No runs yet &mdash; name the first sweep above.</p>
            ) : (
              <div className="mt-3 max-h-[24rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {state.runs.map((r, i) => {
                  const t = view.tallies[i]
                  const dup = r.name.trim() !== '' && view.dupRuns.has(normKey(r.name))
                  const isLast = i === state.runs.length - 1
                  return (
                    <div key={r.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">{i + 1}</span>
                        <Input
                          value={r.name}
                          onChange={(e) => patchRun(r.id, e.target.value.slice(0, LEN_RUN))}
                          placeholder={`Run ${i + 1} \u2014 e.g. \u201Crc1\u201D`}
                          maxLength={LEN_RUN}
                          aria-label={`Name for run ${i + 1}`}
                          className="h-11 min-w-0 flex-1 font-mono text-xs sm:h-9"
                        />
                        <div className="flex shrink-0 items-center gap-0.5">
                          <IconAction label={`Move run ${i + 1} left`} disabled={i === 0} onClick={() => moveRun(r.id, -1)}>
                            <ChevronUp className="size-4" aria-hidden="true" />
                          </IconAction>
                          <IconAction label={`Move run ${i + 1} right`} disabled={!isLast} onClick={() => moveRun(r.id, 1)}>
                            <ChevronDown className="size-4" aria-hidden="true" />
                          </IconAction>
                          <IconAction label={`Delete run ${i + 1}${r.name.trim() !== '' ? ` \u2014 ${r.name.trim()}` : ''}`} onClick={() => removeRun(r.id)}>
                            <Trash2 className="size-4" aria-hidden="true" />
                          </IconAction>
                        </div>
                      </div>
                      {t && (
                        <p className="mt-1.5 pl-7 text-xs tabular-nums text-muted-foreground">
                          {t.pass} pass &middot; {t.fail} fail &middot; {t.skip} skip &middot; {t.notYet} not yet
                          {t.rate !== null ? ` \u00B7 ${t.rate}% pass rate` : ' \u00B7 no pass rate yet'}
                          {isLast && ' \u00B7 latest sweep'}
                        </p>
                      )}
                      {dup && (
                        <p className="mt-1 text-xs text-[#b45309]" aria-live="polite">
                          &ldquo;{r.name.trim()}&rdquo; is also another run&rsquo;s name here &mdash; counted, never blocked.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-grid">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ListChecks className="size-3.5" aria-hidden="true" /> The marks grid
              </p>
              <p className="text-xs tabular-nums text-muted-foreground">{state.cases.length} &times; {state.runs.length}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Tap a cell: blank &rarr; pass &rarr; fail &rarr; skip &rarr; blank. P is the ledger&rsquo;s green, F red, S gray-amber. The grid scrolls
              sideways; the case column sticks.
            </p>
            {!gridReady ? (
              <p className="mt-3 text-sm text-muted-foreground">The grid is empty &mdash; add cases and runs on the left.</p>
            ) : (
              <div className="tr-live-scroll mt-3 max-h-[34rem] overflow-auto rounded-lg border">
                {/* Proportional minmax(0,1fr) tracks only — never fixed px —
                    and min-w-max so the grid grows to its content on phones
                    and the sticky case column has something to stick over. */}
                <div
                  className="grid min-w-max"
                  style={{ gridTemplateColumns: `minmax(0, 1fr) repeat(${state.runs.length}, minmax(0, 1fr))` }}
                  data-testid="test-runs-grid-table"
                >
                  <div className={GRID_CORNER}>Case</div>
                  {state.runs.map((r, i) => {
                    const dup = r.name.trim() !== '' && view.dupRuns.has(normKey(r.name))
                    return (
                      <div key={r.id} className={cn(GRID_HEAD, dup && 'text-[#b45309]')} title={runLabel(r)}>
                        <span className="line-clamp-2 break-all">{runLabel(r)}</span>
                        {i === state.runs.length - 1 && (
                          <span className="block text-[8px] font-bold uppercase tracking-widest text-primary">latest</span>
                        )}
                        {dup && <span className="block text-[8px] font-bold uppercase tracking-widest">dup</span>}
                      </div>
                    )
                  })}
                  {view.casesMath.map((cm, ci) => {
                    const c = cm.testCase
                    const dup = c.title.trim() !== '' && view.dupTitles.has(normKey(c.title))
                    const lastRow = ci === state.cases.length - 1
                    return (
                      <div key={c.id} className="contents">
                        <div
                          className={cn(GRID_CASE, !lastRow && 'border-b', dup && 'text-[#b45309]')}
                          title={caseTitle(c)}
                        >
                          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">{ci + 1}</span>
                          <span className="truncate">{caseTitle(c)}</span>
                          {cm.mixed && <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide text-[#b45309]">mixed</span>}
                          {dup && <span className="shrink-0 text-[9px] font-bold uppercase tracking-wide">dup</span>}
                        </div>
                        {state.runs.map((r, ri) => {
                          const cur = state.marks[markKey(r.id, c.id)] ?? ''
                          const next = nextMark(cur)
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => cycleMark(r.id, c.id)}
                              aria-label={`${runLabel(r)}, ${caseTitle(c)}: ${cur ? MARK_META[cur].name : 'not yet run'}. Tap for ${next === '' ? 'blank \u2014 not yet run' : MARK_META[next].name}.`}
                              className={cn(
                                GRID_CELL,
                                !lastRow && 'border-b',
                                ri !== state.runs.length - 1 && 'border-r',
                                cur ? 'text-white' : 'text-muted-foreground hover:bg-muted/60',
                              )}
                              style={cur ? { background: MARK_META[cur].color } : undefined}
                            >
                              {cur}
                            </button>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
            {view.flagCount > 0 && (
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-[#b45309]" aria-live="polite" data-testid="test-runs-flags">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {flagsWord(view.flagCount)} &mdash; duplicate case titles and duplicate run names are counted, never blocked; blanks are blanks.
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-tallies">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The tallies</p>
              <p className="text-xs text-muted-foreground">arithmetic with one printed rule</p>
            </div>
            {!gridReady ? (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the tallies appear once cases and runs both exist.</p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
                <div id={TALLY_ROOT} dangerouslySetInnerHTML={{ __html: `${ruleMarkup()}${tallyMarkup(view)}` }} />
              </div>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The rule is arithmetic over the marks that exist &mdash; nothing invented, nothing smarter than it says. The same renderer draws this panel,
              the preview, the export and the printout.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-watch">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The watchlist</p>
              <p className="text-xs text-muted-foreground">
                {state.runs.length > 0 ? `the latest sweep is \u201C${lastRunName}\u201D \u2014 the last column` : 'no runs yet'}
              </p>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              <div id={WATCH_ROOT} dangerouslySetInnerHTML={{ __html: `${mixedMarkup(view)}${watchMarkup(view)}` }} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The watchlist reads the last column in manual row order &mdash; the board never reorders. The mixed list above it is named arithmetic: at
              least one pass and one fail across runs, never a judgment.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-preview">
            <p className="text-xs font-medium text-muted-foreground">The ledger preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasContent ? (
                <div id={PREVIEW_ROOT} data-testid="test-runs-sheet" dangerouslySetInnerHTML={{ __html: printPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <ListChecks className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No ledger yet. Add cases and runs, or load the sample.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; header, cases, the grid, the rule, the tallies, the mixed list and the
              watchlist.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-export">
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
              One standalone file with zero JavaScript: the header, the cases with their steps, the grid with the mark letters, the stated rule above the
              full tally table, the per-run counts, the mixed list and the watchlist. It opens from disk or any static host.
            </p>
            <div className="mt-4 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">The JSON &mdash; the whole ledger, exactly as stored</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={downloadJson} disabled={!hasContent}>
                  <Download className="size-4" aria-hidden="true" /> Download the JSON
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={pick}>
                  <Upload className="size-4" aria-hidden="true" /> Import a JSON file
                </Button>
                {fileInput}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Import validates the whole shape first &mdash; a defect refuses the file by name, and nothing is applied half-way.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="test-runs-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the ledger
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The header, the cases, the grid, the tallies, the mixed list and the watchlist on A4 landscape &mdash; the grid needs the width; the
              browser&rsquo;s own dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: API Tester fires one request, Device Test checks one device, Release Notes ships the notes &mdash; nothing kept the pass/fail
        ledger before the ship, so this does. This page is not a CI runner &mdash; nothing executes here; the ledger remembers what you marked, and the
        marks are the truth it owns. The pass rate is the one printed rule, nothing smarter. Nothing here touches the network: the ledger is built,
        counted, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the suite, the cases, the runs and every mark are built, counted, exported and printed locally, and the only thing stored is the ledger itself in this browser under one localStorage key." />

      {/* Print-only: the ledger pages, laid out from the same renderer output
          as the preview and the export — A4 landscape, the grid needs the
          width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && printPages.map((page, i) => <div key={i} className="tr-print-page" dangerouslySetInnerHTML={{ __html: page }} />)}
      </div>
    </div>
  )
}
