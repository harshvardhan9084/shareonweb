'use client'

// Release Notes Builder — the notes that ship with a ship, written in this
// tab: a header with a free-text product name ("Fieldnote"), a free-text
// audience line ("for the 3,000 beta users") and an optional footer contact
// carried onto the export; then up to twenty releases, each with a free-text
// version ("1.4.0"), a free-text date ("Dec 24" — as written; nothing parses
// dates into numbers, a date that reads like a date is still printed
// verbatim) and up to forty entries, each a category from five fixed kinds —
// added, fixed, changed, removed, known (known = known issues), each with a
// constant dot color — and free text. The math is honest and small:
// per-release entry counts by category printed in each release's section
// header, and a document total band — releases, entries, entries per
// category — counted from the data on every render. Order is manual and
// stays manual: the page never reorders by date or category, and the
// category grouping in the exports groups within a release but preserves
// your entry order inside each category. One renderer draws the notes and
// feeds every consumer — the live preview, the zero-JavaScript standalone
// HTML export (product header, audience line, one section per release
// grouped by category, and a footer that says the file carries no script)
// and the print pages (A4 portrait) all drink from the same well — and a
// Markdown twin copies the same store into "# Product name", the audience
// line, "## 1.4.0 — Dec 24" and "### Added" through "### Known issues" with
// "- " bullets, empty categories skipped. Storage is this browser only,
// under one localStorage key (kontivo-release-notes-v1); nothing uploads,
// nothing syncs; the JSON import validates the whole document and refuses by
// name ("import refused: release 1 has no version") rather than half-apply.
// Deleting a release takes its entries with it — a release holding entries
// deletes two-step, an entry deletes in one, and the toast says how many
// went. The neighbors are named: Markdown Studio owns one free-form
// document, OG Preview shows how one link unfurls, HTML CSS JS Playground
// runs code — nothing shipped the notes that accompany a ship; this one
// does. And the page says plainly what it is not: the notes are exactly the
// entries you wrote — nothing here generates release copy for you.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Download, FileJson, FileText, Plus, Printer, Rocket, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** The five fixed kinds an entry can be — the same five, in this same fixed
 *  order, that the Markdown export prints as "### Added" … "### Known
 *  issues". A category is a label the writer chose, never a guess. */
type RnCategory = 'added' | 'fixed' | 'changed' | 'removed' | 'known'

/** One entry: a category and the line as typed. Nothing else — the text is
 *  the note, verbatim; an empty one stays empty and is flagged, never
 *  filled. */
interface RnEntry {
  id: string
  category: RnCategory
  text: string
}

/** One release: version and date as free text ("1.4.0", "Dec 24" — printed
 *  as written, never parsed into numbers) and up to forty entries kept in
 *  the order you typed them. */
interface RnRelease {
  id: string
  version: string
  date: string
  entries: RnEntry[]
}

/** The full persisted shape — storage key, JSON export and import all agree. */
interface ReleaseNotesStore {
  /** Free text, "Fieldnote" — the export's title and the Markdown's # line. */
  product: string
  /** The audience line, "for the 3,000 beta users" — printed as typed. */
  audience: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
  releases: RnRelease[]
}

/** Per-release arithmetic: the entry total and the five per-category counts
 *  the release's section header prints. Counts of entries — never authorship. */
interface ReleaseMath {
  entries: number
  perCategory: Record<RnCategory, number>
}

/** The document total band, summed across releases on every render. */
interface DocTotals {
  releases: number
  entries: number
  perCategory: Record<RnCategory, number>
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-release-notes-v1'
const MAX_RELEASES = 20
const MAX_ENTRIES = 40

// Five fixed categories, five constant dot colors — the same colors on the
// panel, in the preview, in the export and on the printout. The order here
// is the order every grouping and every Markdown heading uses.
const CATEGORIES: ReadonlyArray<{ key: RnCategory; name: string; dot: string }> = [
  { key: 'added', name: 'Added', dot: '#33604a' },
  { key: 'fixed', name: 'Fixed', dot: '#a14536' },
  { key: 'changed', name: 'Changed', dot: '#8b5e2a' },
  { key: 'removed', name: 'Removed', dot: '#57534e' },
  { key: 'known', name: 'Known issues', dot: '#7a3b52' },
]
const CATEGORY_KEYS: RnCategory[] = CATEGORIES.map((c) => c.key)

// The notes' fixed look: the house paper ground, ink text, one rust accent —
// not a theme panel on purpose; the brief is the document, not the skins.
// Amber (#b45309, via the amber text classes) is reserved for the honest
// flags, and never blue or indigo anywhere.
const RN_BG = '#fbf7ee'
const RN_TEXT = '#241c11'
const RN_MUTED = '#6f6455'
const RN_ACCENT = '#a14536'
const RN_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'release-notes-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'release-notes-print-root'

// Touch-target floor: the category select is h-11 (44px) — a tap, not a
// pointer-only control.
const SELECT_CLS = 'h-11 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the export
 *  document — no exceptions. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function isCategory(v: unknown): v is RnCategory {
  return typeof v === 'string' && (CATEGORY_KEYS as readonly string[]).includes(v)
}

function categoryMeta(key: RnCategory): { key: RnCategory; name: string; dot: string } {
  return CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1]
}

function newEntry(category: RnCategory = 'added'): RnEntry {
  return { id: mkId(), category, text: '' }
}

/** The release's label as toasts and questions name it: the version as
 *  typed, or "the untitled release" — never a made-up number. */
function releaseLabel(r: RnRelease): string {
  const v = r.version.trim()
  return v !== '' ? `\u201C${v}\u201D` : 'the untitled release'
}

/** "1.4.0 — Dec 24": version and date exactly as written, joined with an em
 *  dash; a missing side is simply left out. Nothing parses either into a
 *  number — a date that reads like a date is still printed verbatim. */
function releaseHeading(r: RnRelease): string {
  const v = r.version.trim()
  const d = r.date.trim()
  const parts: string[] = [v !== '' ? v : 'Untitled release']
  if (d !== '') parts.push(d)
  return parts.join(' \u2014 ')
}

function emptyCounts(): Record<RnCategory, number> {
  return { added: 0, fixed: 0, changed: 0, removed: 0, known: 0 }
}

/** Per-release arithmetic, counted from the entries on every render. */
function computeReleaseMath(r: RnRelease): ReleaseMath {
  const perCategory = emptyCounts()
  for (const e of r.entries) perCategory[e.category] += 1
  return { entries: r.entries.length, perCategory }
}

/** The document total band: releases, entries, entries per category —
 *  summed from the per-release math, never recomputed differently. */
function computeTotals(releases: RnRelease[], maths: ReleaseMath[]): DocTotals {
  const perCategory = emptyCounts()
  let entries = 0
  for (const m of maths) {
    entries += m.entries
    for (const c of CATEGORY_KEYS) perCategory[c] += m.perCategory[c]
  }
  return { releases: releases.length, entries, perCategory }
}

// ---------- the renderer: one renderer, every consumer ----------
// rnCss(), headerMarkup(), releaseMetaMarkup(), releaseSectionMarkup(),
// docBodyMarkup() and buildReleaseDocument() are the single source for what
// these notes are — the live preview, the exported file and the print pages
// all render their output, so nothing about a release is ever implemented
// twice and the file cannot drift from the panel. buildMarkdown() is the
// Markdown twin: a second consumer of the same store, in Markdown's shape,
// same fixed category order, same manual entry order inside each category.

function rnCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.9rem;background:${RN_BG};color:${RN_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.rn-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${RN_ACCENT}}`,
    `${prefix}.rn-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.rn-audience{margin:.45rem 0 0;font-size:.95rem;color:${RN_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.rn-rule{width:4rem;height:3px;border-radius:999px;background:${RN_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.rn-section-title{margin:1.6rem 0 .15rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${RN_EDGE};page-break-after:avoid}`,
    `${prefix}.rn-meta{margin:.2rem 0 1.1rem;font-size:.85rem;color:${RN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.rn-count{white-space:nowrap}`,
    `${prefix}.rn-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.35rem;vertical-align:baseline}`,
    `${prefix}.rn-cat-title{margin:1.1rem 0 .4rem;font-size:.95rem;font-weight:700;letter-spacing:.02em;page-break-after:avoid}`,
    `${prefix}.rn-list{margin:0;padding:0 0 0 1.3rem}`,
    `${prefix}.rn-list li{margin:.28rem 0;overflow-wrap:anywhere}`,
    `${prefix}.rn-empty{margin:.6rem 0;font-size:.9rem;color:${RN_MUTED};font-style:italic}`,
    `${prefix}.rn-contact{margin:0 0 1rem;font-size:.9rem;color:${RN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.rn-foot{margin:1.6rem 0 2.5rem;padding-top:1rem;border-top:1px solid ${RN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${RN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The document header: the product name as typed, the audience line as
 *  typed, and the document total band — releases, entries, entries per
 *  category with their constant dots — counted from the data on every
 *  render. */
function headerMarkup(state: ReleaseNotesStore, totals: DocTotals): string {
  const product = state.product.trim() || 'Release notes'
  const catCounts = CATEGORIES.map((c) => `<span class="rn-count"><span class="rn-dot" style="background:${c.dot}" aria-hidden="true"></span>${c.name.toLowerCase()} ${totals.perCategory[c.key]}</span>`).join('<span class="rn-muted"> \u00B7 </span>')
  return [
    '<header class="rn-cover">',
    `<p class="rn-kicker">Release notes \u00B7 ${totals.releases} ${totals.releases === 1 ? 'release' : 'releases'} \u00B7 ${totals.entries} ${totals.entries === 1 ? 'entry' : 'entries'}</p>`,
    `<h1 class="rn-title">${escapeHtml(product)}</h1>`,
    state.audience.trim() !== '' ? `<p class="rn-audience">${escapeHtml(state.audience.trim())}</p>` : '',
    '<div class="rn-rule" aria-hidden="true"></div>',
    `<p class="rn-meta">${catCounts}</p>`,
    '</header>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The counts line a release's section header carries: the total, then the
 *  per-category counts with their dots — zero categories left out, so the
 *  line stays readable in a shipped document. */
function releaseMetaMarkup(m: ReleaseMath): string {
  const bits = CATEGORIES.filter((c) => m.perCategory[c.key] > 0).map(
    (c) => `<span class="rn-count"><span class="rn-dot" style="background:${c.dot}" aria-hidden="true"></span>${c.name.toLowerCase()} ${m.perCategory[c.key]}</span>`,
  )
  const total = `${m.entries} ${m.entries === 1 ? 'entry' : 'entries'}`
  const line = bits.length > 0 ? `${total}<span class="rn-muted"> \u00B7 </span>${bits.join('<span class="rn-muted"> \u00B7 </span>')}` : total
  return `<p class="rn-meta">${line}</p>`
}

/** One release's section: the version and date as written, the counts line,
 *  then the entries grouped by the five fixed categories — the manual entry
 *  order preserved inside each group. An empty text prints an empty bullet:
 *  the note is exactly what was written, nothing invented. */
function releaseSectionMarkup(r: RnRelease, index: number, m: ReleaseMath): string {
  const groups = CATEGORIES.map((c) => {
    const items = r.entries.filter((e) => e.category === c.key)
    if (items.length === 0) return ''
    return [
      `<h3 class="rn-cat-title"><span class="rn-dot" style="background:${c.dot}" aria-hidden="true"></span>${c.name}</h3>`,
      `<ul class="rn-list">${items.map((e) => `<li>${escapeHtml(e.text.trim())}</li>`).join('')}</ul>`,
    ].join('\n')
  })
  return [
    '<section class="rn-section">',
    `<h2 class="rn-section-title">${index + 1} \u00B7 ${escapeHtml(releaseHeading(r))}</h2>`,
    releaseMetaMarkup(m),
    r.entries.length > 0 ? groups.filter((g) => g !== '').join('\n') : '<p class="rn-empty">No entries yet \u2014 this release ships with its first line.</p>',
    '</section>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The whole notes body: the header, one section per release in your manual
 *  order, the footer contact — and the export footer that states, plainly,
 *  that the file carries no script. */
function docBodyMarkup(state: ReleaseNotesStore, maths: ReleaseMath[]): string {
  const totals = computeTotals(state.releases, maths)
  return [
    headerMarkup(state, totals),
    state.releases.map((r, i) => releaseSectionMarkup(r, i, maths[i])).join('\n'),
    state.releases.length === 0 ? '<p class="rn-empty">No releases yet \u2014 the notes start with the first version.</p>' : '',
    state.footer.trim() !== '' ? `<p class="rn-contact">${escapeHtml(state.footer.trim())}</p>` : '',
    '<footer class="rn-foot"><span>Built with ShareOnWeb&#8217;s Release Notes Builder</span><span>This file carries no JavaScript.</span></footer>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, one
// section per release, the footer contact — and zero JavaScript, because a
// changelog's navigation is scrolling, which is what pages do without
// script. The print block inside the file lays one release per A4 portrait
// page for anyone who prints the export directly.
function buildReleaseDocument(state: ReleaseNotesStore, maths: ReleaseMath[]): string {
  const title = escapeHtml(state.product.trim() || 'Release notes')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.rn-root{max-width:46rem;width:100%}',
    rnCss('.rn-root', '.rn-root '),
    '@media print{.rn-section{page-break-after:always}.rn-section:last-of-type{page-break-after:auto}.rn-list li{page-break-inside:avoid}}',
    '@page{size:A4 portrait;margin:14mm 16mm}',
    '</style></head><body><main class="rn-root">',
    docBodyMarkup(state, maths),
    '</main></body></html>',
  ].join('\n')
}

/**
 * The Markdown twin: "# Product name", the audience line, then per release
 * "## 1.4.0 — Dec 24" followed by "### Added" / "### Fixed" / "### Changed"
 * / "### Removed" / "### Known issues" with "- " bullets — empty categories
 * skipped, the fixed five as the heading order, and your manual entry order
 * untouched inside each category. Version and date print as written here
 * too; nothing parses either into a number. The footer contact, if there is
 * one, closes the document as a plain paragraph.
 */
function buildMarkdown(state: ReleaseNotesStore): string {
  const blocks: string[] = []
  const title = state.product.trim() || 'Release notes'
  const audience = state.audience.trim()
  blocks.push(`# ${title}${audience !== '' ? `\n\n${audience}` : ''}`)
  for (const r of state.releases) {
    const catBlocks: string[] = []
    for (const c of CATEGORIES) {
      const items = r.entries.filter((e) => e.category === c.key)
      if (items.length === 0) continue
      const bullets = items.map((e) => `- ${e.text.trim()}`).join('\n')
      catBlocks.push(`### ${c.name}\n\n${bullets}`)
    }
    blocks.push([`## ${releaseHeading(r)}`, ...catBlocks].join('\n\n'))
  }
  const footer = state.footer.trim()
  if (footer !== '') blocks.push(footer)
  return blocks.join('\n\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, clamp the counts to their caps. An entry whose category
 *  is unknown becomes "added" and stays, because the line it records was
 *  still written. (The JSON import is the strict door: it refuses by name.) */
function loadStored(): ReleaseNotesStore | null {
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
      product: str(o.product, 80),
      audience: str(o.audience, 160),
      footer: str(o.footer, 160),
      releases: list(o.releases, MAX_RELEASES).map((rr) => ({
        id: str(rr.id, 64) || mkId(),
        version: str(rr.version, 60),
        date: str(rr.date, 40),
        entries: list(rr.entries, MAX_ENTRIES).map((ee) => ({
          id: str(ee.id, 64) || mkId(),
          category: isCategory(ee.category) ? ee.category : 'added',
          text: str(ee.text, 200),
        })),
      })),
    }
  } catch {
    return null
  }
}

// ---------- the strict door: JSON import ----------

type ImportResult = { ok: true; store: ReleaseNotesStore } | { ok: false; reason: string }

/**
 * The whole shape is checked before anything applies: every refusal names
 * the release and the entry it found (1-based, as people count) — "import
 * refused: release 1 has no version" — and nothing is ever half-applied.
 */
function validateImport(parsed: unknown): ImportResult {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: 'the file has no release-notes document at the top \u2014 it is not an object' }
  }
  const o = parsed as Record<string, unknown>
  if (typeof o.product !== 'string') return { ok: false, reason: 'the product name is missing or not text' }
  if (typeof o.audience !== 'string') return { ok: false, reason: 'the audience line is missing or not text' }
  if (typeof o.footer !== 'string') return { ok: false, reason: 'the footer contact is missing or not text' }
  if (!Array.isArray(o.releases)) return { ok: false, reason: 'releases is missing or not a list' }
  if (o.releases.length > MAX_RELEASES) return { ok: false, reason: `${o.releases.length} releases is past the cap of ${MAX_RELEASES}` }
  const releases: RnRelease[] = []
  for (let i = 0; i < o.releases.length; i++) {
    const rr = o.releases[i]
    if (typeof rr !== 'object' || rr === null || Array.isArray(rr)) return { ok: false, reason: `release ${i + 1} is not a release` }
    const r = rr as Record<string, unknown>
    if (typeof r.version !== 'string') return { ok: false, reason: `release ${i + 1} has no version` }
    if (typeof r.date !== 'string') return { ok: false, reason: `release ${i + 1} has a date that is not text` }
    if (!Array.isArray(r.entries)) return { ok: false, reason: `release ${i + 1} has no entry list` }
    if (r.entries.length > MAX_ENTRIES) return { ok: false, reason: `release ${i + 1} holds ${r.entries.length} entries, past the cap of ${MAX_ENTRIES}` }
    const entries: RnEntry[] = []
    for (let j = 0; j < r.entries.length; j++) {
      const re = r.entries[j]
      if (typeof re !== 'object' || re === null || Array.isArray(re)) return { ok: false, reason: `release ${i + 1} entry ${j + 1} is not an entry` }
      const e = re as Record<string, unknown>
      if (!isCategory(e.category)) {
        return { ok: false, reason: `release ${i + 1} entry ${j + 1} has no category \u2014 it must be one of the five: added, fixed, changed, removed, known` }
      }
      if (typeof e.text !== 'string') return { ok: false, reason: `release ${i + 1} entry ${j + 1} has no text` }
      entries.push({
        id: typeof e.id === 'string' && e.id !== '' ? e.id : mkId(),
        category: e.category,
        text: e.text,
      })
    }
    releases.push({
      id: typeof r.id === 'string' && r.id !== '' ? r.id : mkId(),
      version: r.version,
      date: r.date,
      entries,
    })
  }
  return { ok: true, store: { product: o.product, audience: o.audience, footer: o.footer, releases } }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  rnCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:42rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header and one
// release per page. The page breaks are scoped to the print root so the
// hidden preview can never manufacture blank pages. A4 PORTRAIT on purpose:
// a changelog is a column of lines, not a grid.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .rn-section{page-break-after:always}`,
  `#${PRINT_ROOT} .rn-section:last-of-type{page-break-after:auto}`,
  `#${PRINT_ROOT} .rn-list li{page-break-inside:avoid}`,
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  rnCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// Two releases whose counts visibly differ — seven entries across four
// categories, then four across two — so the per-release headers and the
// document band have real arithmetic to print, and the Markdown hierarchy
// (## release, ### category, - bullet) demonstrates itself. The dates are
// "Dec 24" and "Dec 9" as written; nothing parses them.
type EntrySeed = { category: RnCategory; text: string }

function sampleStore(): ReleaseNotesStore {
  const entry = (seed: EntrySeed): RnEntry => ({ id: mkId(), category: seed.category, text: seed.text })
  const releaseOneSeeds: ReadonlyArray<EntrySeed> = [
    { category: 'added', text: 'Export to PDF — one tap on any invoice, the same layout the print view draws' },
    { category: 'added', text: 'Cmd+Enter repeats the last action — the shortcut the beta survey asked for, top to bottom' },
    { category: 'added', text: 'A second currency slot on the invoice header, for the odd cross-border job' },
    { category: 'fixed', text: 'A saved filter no longer forgets itself after you rename it' },
    { category: 'fixed', text: 'Long invoice numbers wrap inside the PDF instead of running off the page' },
    { category: 'changed', text: 'The invoice list holds your manual order now — it silently re-sorted before' },
    { category: 'known', text: 'Exports past five hundred pages still print slowly — we know; it is the next thing' },
  ]
  const releaseTwoSeeds: ReadonlyArray<EntrySeed> = [
    { category: 'fixed', text: 'Scheduled reminders follow the invoice’s time zone now, not the browser’s' },
    { category: 'fixed', text: 'A crashed import no longer leaves half an invoice behind' },
    { category: 'fixed', text: 'The empty dashboard finally mentions the keyboard shortcuts' },
    { category: 'removed', text: 'The old export-as-ODT button is gone — nobody opened it in a year' },
  ]
  return {
    product: 'Fieldnote',
    audience: 'for the 3,000 beta users',
    footer: 'Questions about anything above: releases@fieldnote.example — a human reads them.',
    releases: [
      { id: 'sample-rn-140', version: '1.4.0', date: 'Dec 24', entries: releaseOneSeeds.map(entry) },
      { id: 'sample-rn-132', version: '1.3.2', date: 'Dec 9', entries: releaseTwoSeeds.map(entry) },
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
      {hint ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

// size-11, not size-7: these sit beside touch keyboards in the field — the
// tap-target floor is 44px.
function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function ReleaseNotesTool() {
  // Empty header and no releases on both server and client for the first
  // render; the stored notes arrive after mount. Reading storage in the
  // state initializer would render a different first paint on each side, so
  // it doesn't happen here — and the notes are never less than whole.
  const [state, setState] = useState<ReleaseNotesStore>({ product: '', audience: '', footer: '', releases: [] })
  const [sel, setSel] = useState(0)
  const [copiedHtml, setCopiedHtml] = useState(false)
  const [copiedMd, setCopiedMd] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with empty notes.
  const skipSaveRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
  // render keeps SSR and hydration identical, and the notes are only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in (first visit only; from then on what you wrote is saved).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      setState(stored ?? sampleStore())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The clamp: deletes and imports can leave sel pointing past the end, and
  // the switcher never does.
  const selIdx = Math.min(sel, state.releases.length - 1)
  const current = selIdx >= 0 ? state.releases[selIdx] : undefined

  // One math pass per render: per-release counts for the section headers and
  // the document total band, all from the same numbers.
  const maths = useMemo(() => state.releases.map(computeReleaseMath), [state.releases])
  const totals = useMemo(() => computeTotals(state.releases, maths), [state.releases, maths])
  const currentMath = current ? maths[selIdx] : undefined

  const hasContent = state.releases.length > 0 || state.product.trim() !== '' || state.audience.trim() !== '' || state.footer.trim() !== ''

  // Amber flags, counted never blocked: two releases may share a version
  // string (each keeps its own entries), a release may have no version yet
  // (it prints as "Untitled release"), and an entry may still be blank (it
  // prints as an empty bullet — the notes are exactly what was written).
  const dupVersions = useMemo(() => {
    const counts = new Map<string, number>()
    const display = new Map<string, string>()
    for (const r of state.releases) {
      const v = r.version.trim()
      if (v === '') continue
      const key = v.toLowerCase()
      counts.set(key, (counts.get(key) ?? 0) + 1)
      if (!display.has(key)) display.set(key, v)
    }
    const out: Array<{ version: string; count: number }> = []
    counts.forEach((count, key) => {
      if (count > 1) out.push({ version: display.get(key) ?? key, count })
    })
    return out
  }, [state.releases])
  const dupKeys = useMemo(() => new Set(dupVersions.map((d) => d.version.toLowerCase())), [dupVersions])
  const blankVersions = useMemo(() => state.releases.filter((r) => r.version.trim() === '').length, [state.releases])
  const blankEntries = useMemo(
    () => state.releases.reduce((acc, r) => acc + r.entries.filter((e) => e.text.trim() === '').length, 0),
    [state.releases],
  )
  const currentDup = current !== undefined && current.version.trim() !== '' && dupKeys.has(current.version.trim().toLowerCase())

  const patchHeader = (patch: Partial<Pick<ReleaseNotesStore, 'product' | 'audience' | 'footer'>>) => setState((s) => ({ ...s, ...patch }))

  const patchRelease = (id: string, patch: Partial<Pick<RnRelease, 'version' | 'date'>>) =>
    setState((s) => ({ ...s, releases: s.releases.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))

  const patchEntry = (rId: string, eId: string, patch: Partial<Omit<RnEntry, 'id'>>) =>
    setState((s) => ({
      ...s,
      releases: s.releases.map((r) => (r.id === rId ? { ...r, entries: r.entries.map((e) => (e.id === eId ? { ...e, ...patch } : e)) } : r)),
    }))

  // Manual order is the only order: these arrows are how it is set, and
  // nothing on this page — or in either export — ever reorders by date or
  // category behind them.
  const moveRelease = (id: string, dir: -1 | 1) => {
    const idx = state.releases.findIndex((r) => r.id === id)
    const to = idx + dir
    if (idx < 0 || to < 0 || to >= state.releases.length) return
    const releases = [...state.releases]
    ;[releases[idx], releases[to]] = [releases[to], releases[idx]]
    setState((s) => ({ ...s, releases }))
    setSel(to)
  }

  const moveEntry = (rId: string, eId: string, dir: -1 | 1) => {
    setState((s) => ({
      ...s,
      releases: s.releases.map((r) => {
        if (r.id !== rId) return r
        const idx = r.entries.findIndex((e) => e.id === eId)
        const to = idx + dir
        if (idx < 0 || to < 0 || to >= r.entries.length) return r
        const entries = [...r.entries]
        ;[entries[idx], entries[to]] = [entries[to], entries[idx]]
        return { ...r, entries }
      }),
    }))
  }

  const addRelease = () => {
    if (state.releases.length >= MAX_RELEASES) {
      toast.error(`${MAX_RELEASES} releases is the cap for one notes document \u2014 delete one to make room`)
      return
    }
    setState((s) => ({ ...s, releases: [...s.releases, { id: mkId(), version: '', date: '', entries: [] }] }))
    setSel(state.releases.length)
  }

  // Deleting a release takes its entries; the toast says how many went.
  const removeRelease = (id: string) => {
    const gone = state.releases.find((r) => r.id === id)
    if (!gone) return
    const count = gone.entries.length
    setState((s) => ({ ...s, releases: s.releases.filter((r) => r.id !== id) }))
    toast.success(`${releaseLabel(gone)} deleted \u2014 ${count === 0 ? 'no entries went with it' : `${count} ${count === 1 ? 'entry' : 'entries'} went with it`}`)
  }

  const addEntry = (category: RnCategory) => {
    if (!current) return
    if (current.entries.length >= MAX_ENTRIES) {
      toast.error(`${MAX_ENTRIES} entries is the cap for one release \u2014 this release is full`)
      return
    }
    setState((s) => ({
      ...s,
      releases: s.releases.map((r) => (r.id === current.id ? { ...r, entries: [...r.entries, newEntry(category)] } : r)),
    }))
  }

  // One entry leaves with a plain toast that says what is left — one step,
  // because an entry is a line, not a book.
  const removeEntry = (rId: string, eId: string) => {
    const release = state.releases.find((r) => r.id === rId)
    if (!release) return
    const left = release.entries.length - 1
    setState((s) => ({
      ...s,
      releases: s.releases.map((r) => (r.id === rId ? { ...r, entries: r.entries.filter((e) => e.id !== eId) } : r)),
    }))
    toast(`Entry deleted \u2014 ${left === 0 ? 'no entries left' : `${left} ${left === 1 ? 'entry' : 'entries'} left`} in ${release.version.trim() !== '' ? `\u201C${release.version.trim()}\u201D` : 'this release'}`)
  }

  const wipeAll = () => {
    const erasedReleases = state.releases.length
    const erasedEntries = totals.entries
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState({ product: '', audience: '', footer: '', releases: [] })
    setSel(0)
    toast.info(
      `Cleared \u2014 ${erasedReleases} ${erasedReleases === 1 ? 'release' : 'releases'} and ${erasedEntries} ${erasedEntries === 1 ? 'entry' : 'entries'} erased from this browser`,
    )
  }

  const loadSample = () => {
    setState(sampleStore())
    setSel(0)
    toast.info('The sample notes are on the page \u2014 two releases, eleven entries \u2014 they replaced whatever was here')
  }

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
    const res = validateImport(raw)
    if (!res.ok) {
      toast.error(`import refused: ${res.reason}`)
      return
    }
    const n = res.store.releases.length
    const e = res.store.releases.reduce((acc, r) => acc + r.entries.length, 0)
    setState(res.store)
    setSel(0)
    toast.success(
      n === 0
        ? 'Imported an empty notes document \u2014 it replaced what was here'
        : `Imported ${n} ${n === 1 ? 'release' : 'releases'}, ${e} ${e === 1 ? 'entry' : 'entries'} \u2014 it replaced what was here`,
    )
  }

  // One renderer, two consumers: the preview injects the same sections the
  // export writes, and the export writes the very same functions' output
  // into the standalone document — the print root drinks from it too.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(state, maths) : ''), [state, maths, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildReleaseDocument(state, maths) : ''), [state, maths, hasContent])
  const markdown = useMemo(() => (hasContent ? buildMarkdown(state) : ''), [state, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'release-notes.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasContent) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopiedHtml(true)
      window.setTimeout(() => setCopiedHtml(false), 1600)
    }
  }

  const downloadMarkdown = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), 'release-notes.md')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyMarkdown = async () => {
    if (!hasContent) return
    const ok = await copyWithFeedback(markdown)
    if (ok) {
      setCopiedMd(true)
      window.setTimeout(() => setCopiedMd(false), 1600)
    }
  }

  const downloadJson = () => {
    if (!hasContent) return
    try {
      const payload: ReleaseNotesStore = state
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), 'release-notes.json')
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
          <Button type="button" variant="ghost" size="sm" className="h-11 text-muted-foreground sm:h-9" onClick={loadSample} data-testid="release-notes-sample">
            <Rocket className="size-4" aria-hidden="true" /> Load the sample notes
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {totals.releases} {totals.releases === 1 ? 'release' : 'releases'} &middot; {totals.entries} {totals.entries === 1 ? 'entry' : 'entries'}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the release notes \u2014 ${state.releases.length} ${state.releases.length === 1 ? 'release' : 'releases'} and ${totals.entries} ${totals.entries === 1 ? 'entry' : 'entries'}?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="release-notes-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-header">
            <p className="text-xs font-medium text-muted-foreground">The header</p>
            <div className="mt-3 space-y-3">
              <TextField
                id="rn-f-product"
                label="Product name (free text)"
                hint="Printed as typed — the export’s title and the Markdown’s # line."
                value={state.product}
                onChange={(v) => patchHeader({ product: v })}
                placeholder="Fieldnote"
                max={80}
              />
              <TextField
                id="rn-f-audience"
                label="Audience line (free text)"
                hint="One line under the product name, as typed — carried to both exports."
                value={state.audience}
                onChange={(v) => patchHeader({ audience: v })}
                placeholder="for the 3,000 beta users"
                max={160}
              />
              <TextField
                id="rn-f-footer"
                label="Footer contact (optional)"
                hint="Carried onto the export’s footer and the Markdown’s last line."
                value={state.footer}
                onChange={(v) => patchHeader({ footer: v })}
                placeholder="Questions about anything above: releases@example.com"
                max={160}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-releases">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The releases</p>
              <p className="text-xs tabular-nums text-muted-foreground">{state.releases.length} of {MAX_RELEASES}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Up to twenty. The switcher picks whose entries you are editing; releases stay in your manual order — the page never reorders them by date.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Release switcher">
              {state.releases.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSel(i)}
                  aria-pressed={i === selIdx}
                  className={cn(
                    'flex min-h-11 max-w-full items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                    i === selIdx ? 'border-foreground/30 bg-foreground text-primary-foreground' : 'border-input bg-background text-muted-foreground hover:bg-muted/60',
                  )}
                >
                  <span className="max-w-[9rem] truncate">{r.version.trim() !== '' ? r.version.trim() : 'Untitled'}</span>
                  <span className="tabular-nums opacity-70">{r.entries.length}</span>
                </button>
              ))}
              <Button type="button" variant="outline" size="sm" className="min-h-11 gap-1.5 px-3 text-xs" onClick={addRelease} aria-label="Add a release">
                <Plus className="size-4" aria-hidden="true" /> Add a release
              </Button>
            </div>
            {(dupVersions.length > 0 || blankVersions > 0) && (
              <div className="mt-2 space-y-0.5 text-xs text-amber-600" aria-live="polite">
                {dupVersions.map((d) => (
                  <p key={d.version}>
                    {d.count} releases are all called &ldquo;{d.version}&rdquo; &mdash; counted, never blocked; each keeps its own entries.
                  </p>
                ))}
                {blankVersions > 0 && (
                  <p>
                    {blankVersions} {blankVersions === 1 ? 'release has' : 'releases have'} no version yet &mdash; counted, never blocked; they print as
                    &ldquo;Untitled release&rdquo;.
                  </p>
                )}
              </div>
            )}
            {current ? (
              <div className="mt-4 border-t pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-muted-foreground">Release {selIdx + 1} &mdash; version and date</p>
                  <div className="flex items-center gap-0.5">
                    <IconAction label={`Move release ${selIdx + 1} up`} disabled={selIdx === 0} onClick={() => moveRelease(current.id, -1)}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </IconAction>
                    <IconAction label={`Move release ${selIdx + 1} down`} disabled={selIdx === state.releases.length - 1} onClick={() => moveRelease(current.id, 1)}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </IconAction>
                    {current.entries.length > 0 ? (
                      <TwoStepClear
                        question={`Delete ${releaseLabel(current)} and its ${current.entries.length} ${current.entries.length === 1 ? 'entry' : 'entries'}?`}
                        onErase={() => removeRelease(current.id)}
                        testId="release-notes-erase-release"
                        trigger={<><Trash2 className="size-4" aria-hidden="true" /> Delete the release</>}
                      />
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-11 text-muted-foreground sm:h-9"
                        onClick={() => removeRelease(current.id)}
                        aria-label="Delete this empty release"
                      >
                        <Trash2 className="size-4" aria-hidden="true" /> Delete the release
                      </Button>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                  <TextField
                    id={`rn-ver-${current.id}`}
                    label="Version (free text)"
                    hint="“1.4.0”, “2.0-beta” — printed as written."
                    value={current.version}
                    onChange={(v) => patchRelease(current.id, { version: v })}
                    placeholder="1.4.0"
                    max={60}
                  />
                  <TextField
                    id={`rn-date-${current.id}`}
                    label="Date (free text)"
                    hint="“Dec 24” as written — nothing parses dates into numbers."
                    value={current.date}
                    onChange={(v) => patchRelease(current.id, { date: v })}
                    placeholder="Dec 24"
                    max={40}
                  />
                </div>
                {currentDup && (
                  <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                    &ldquo;{current.version.trim()}&rdquo; is also another release&rsquo;s version here &mdash; counted, never blocked.
                  </p>
                )}
                {current.entries.length > 0 && (
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums text-muted-foreground">
                    <span>{current.entries.length} {current.entries.length === 1 ? 'entry' : 'entries'}</span>
                    {CATEGORIES.map((c) => {
                      const n = currentMath ? currentMath.perCategory[c.key] : 0
                      return (
                        <span key={c.key} className={cn('flex items-center gap-1', n === 0 && 'opacity-60')}>
                          <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: c.dot }} aria-hidden="true" />
                          {c.name.toLowerCase()} {n}
                        </span>
                      )
                    })}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No releases yet &mdash; add one to start the notes.</p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="release-notes-entries">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">The entries &mdash; {current.version.trim() !== '' ? current.version.trim() : 'this release'}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{current.entries.length} of {MAX_ENTRIES}</p>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Five fixed categories, each with its constant dot. Entries keep the order you type them in &mdash; the exports group by category within the
                release but never touch the order inside a group.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <Button
                    key={c.key}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 gap-1.5 px-3 text-xs"
                    onClick={() => addEntry(c.key)}
                    disabled={current.entries.length >= MAX_ENTRIES}
                    aria-label={`Add an entry: ${c.name.toLowerCase()}`}
                  >
                    <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: c.dot }} aria-hidden="true" />
                    {c.name}
                  </Button>
                ))}
              </div>
              {current.entries.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No entries yet &mdash; add one above; the release ships with its first line.</p>
              ) : (
                <div className="mt-3 max-h-[36rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {current.entries.map((e, i) => {
                    const c = categoryMeta(e.category)
                    const label = current.version.trim() !== '' ? current.version.trim() : 'this release'
                    const blank = e.text.trim() === ''
                    return (
                      <div key={e.id} className="rounded-lg border bg-background p-2.5">
                        <div className="flex items-start gap-1.5">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: c.dot }} aria-hidden="true" />
                              <select
                                value={e.category}
                                onChange={(ev) => patchEntry(current.id, e.id, { category: ev.target.value as RnCategory })}
                                aria-label={`Category for entry ${i + 1} of ${label}`}
                                className={cn(SELECT_CLS, 'min-w-0 flex-1')}
                              >
                                {CATEGORIES.map((cc) => (
                                  <option key={cc.key} value={cc.key}>
                                    {cc.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <Input
                              value={e.text}
                              onChange={(ev) => patchEntry(current.id, e.id, { text: ev.target.value.slice(0, 200) })}
                              placeholder="The line as it should read in the notes"
                              maxLength={200}
                              aria-label={`Text for entry ${i + 1} of ${label}`}
                              className={cn('min-w-0 text-xs', blank && 'border-amber-500/60')}
                            />
                            {blank && (
                              <p className="text-xs text-amber-600" aria-live="polite">
                                This entry is still blank &mdash; it prints as an empty bullet; counted, never blocked.
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-col gap-0.5">
                            <IconAction label={`Move entry ${i + 1} up`} disabled={i === 0} onClick={() => moveEntry(current.id, e.id, -1)}>
                              <ArrowUp className="size-4" aria-hidden="true" />
                            </IconAction>
                            <IconAction label={`Move entry ${i + 1} down`} disabled={i === current.entries.length - 1} onClick={() => moveEntry(current.id, e.id, 1)}>
                              <ArrowDown className="size-4" aria-hidden="true" />
                            </IconAction>
                            <IconAction label={`Delete entry ${i + 1} of ${label}`} onClick={() => removeEntry(current.id, e.id)}>
                              <Trash2 className="size-4" aria-hidden="true" />
                            </IconAction>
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
          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-preview">
            <p className="text-xs font-medium text-muted-foreground">The notes preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Rocket className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No releases yet. Add one on the left, or load the sample notes.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; product header, audience line, one section per release with the counts in its
              header, entries grouped by category with your order kept inside each group.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-counted">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Rocket className="size-3.5" aria-hidden="true" /> The document, counted
              </p>
              <p className="text-xs text-muted-foreground">arithmetic, never authorship</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-5">
                  {CATEGORIES.map((c) => (
                    <div key={c.key}>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: c.dot }} aria-hidden="true" />
                        {c.name.toLowerCase()}
                      </p>
                      <p className="text-2xl font-bold tabular-nums">{totals.perCategory[c.key]}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 space-y-0.5 border-t pt-3 text-xs">
                  <p className="flex items-baseline justify-between gap-3 py-0.5">
                    <span className="text-muted-foreground">Releases</span>
                    <span className="shrink-0 tabular-nums">{totals.releases}</span>
                  </p>
                  <p className="flex items-baseline justify-between gap-3 py-0.5">
                    <span className="text-muted-foreground">Entries</span>
                    <span className="shrink-0 tabular-nums">{totals.entries}</span>
                  </p>
                  {blankEntries > 0 && (
                    <p className="py-0.5 text-amber-600" aria-live="polite">
                      {blankEntries} {blankEntries === 1 ? 'entry is' : 'entries are'} still blank &mdash; counted, never blocked; they print as empty
                      bullets.
                    </p>
                  )}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  The band is counted from the data on every render &mdash; arithmetic over the entries you wrote, never a rewrite of them.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet &mdash; the band fills as releases and entries arrive.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" className="h-11 sm:h-9" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the notes
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copiedHtml ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copiedHtml ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the product header and audience line, one section per release with the version and date as written
              and the entries grouped by category, and a footer that says the file carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-markdown">
            <p className="text-xs font-medium text-muted-foreground">The Markdown twin</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => void copyMarkdown()} disabled={!hasContent} aria-label="Copy the Markdown">
                {copiedMd ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copiedMd ? 'Copied' : 'Copy the Markdown'}
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={downloadMarkdown} disabled={!hasContent}>
                <FileText className="size-4" aria-hidden="true" /> Download the .md
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              &ldquo;# Product name&rdquo;, the audience line, then &ldquo;## 1.4.0 &mdash; Dec 24&rdquo; and &ldquo;### Added&rdquo; through &ldquo;### Known
              issues&rdquo; with &ldquo;- &rdquo; bullets &mdash; empty categories skipped, your entry order kept inside each one.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-json">
            <p className="text-xs font-medium text-muted-foreground">The JSON</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={downloadJson} disabled={!hasContent}>
                <FileJson className="size-4" aria-hidden="true" /> Export the JSON
              </Button>
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => fileInputRef.current?.click()}>
                <Upload className="size-4" aria-hidden="true" /> Import a JSON file
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                aria-label="Import a release notes JSON file"
                onChange={(e) => void onImportFile(e)}
              />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The JSON is the full persisted shape &mdash; product, audience, footer contact, releases, entries, every raw string. Import validates the whole
              document first and refuses by name (&ldquo;import refused: release 1 has no version&rdquo;) rather than half-apply.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="release-notes-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the notes
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One release per page on A4 portrait &mdash; header, audience line, the categories with their dots &mdash; and the browser&rsquo;s own dialog does
              the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Markdown Studio owns one free-form document; OG Preview shows how one link unfurls; HTML CSS JS Playground runs code &mdash; nothing
        shipped the notes that accompany a ship, so this does. The notes are exactly the entries you wrote &mdash; nothing here generates release copy for you,
        and nothing reorders what you wrote: releases and entries stay in your manual order, and a date that reads like a date is still printed verbatim.
        Nothing here touches the network: the notes are built, counted, exported and printed locally, and persist under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the notes are built, counted, exported and printed locally, and the only thing stored is the notes document itself in this browser under one localStorage key." />

      {/* Print-only: the header and one release per page, laid out from the
          same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
