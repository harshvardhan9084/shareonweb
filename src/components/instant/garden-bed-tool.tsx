'use client'

// Garden Bed Planner — a season of growing sketched honestly, in this tab: a
// free-text title ("the garden I am planning this season" — no date picker),
// an optional footer contact carried onto the export, up to twelve beds —
// each a free-text name (e.g. "Bed A — south wall") plus width and length in
// meters as plain-number text, where blank stays unknown and prints a dash,
// and text that does not parse prints as written, flagged amber, never
// forced into arithmetic — and up to sixty plants across the whole garden,
// each belonging to one bed, with a free-text name, a count, a spacing in
// centimeters as plain-number text, and two sets of month chips: sow months
// and harvest months, each zero or more of the fixed twelve (Jan–Dec). A
// fixed 24-plant library (tomato through marigold) fills in a name and a
// typical spacing the user can overwrite. A fixed table of well-known
// pairings — tomato+basil good, tomato+potato avoid, onion+bean avoid,
// carrot+onion good, carrot+tomato avoid, cucumber+radish good,
// cabbage+dill good, bean+corn good, potato+bean avoid, mint kept apart
// from everything (mint+tomato named), lettuce+radish good, marigold+tomato
// good — is checked inside each bed: an "avoid" pair is flagged amber with
// its reason, a "good" pair prints as a small companion note; pairs are
// flagged and listed in manual order, never blocked. The spacing math is
// arithmetic, never a recommendation: floor(area ÷ spacing²) printed as
// "fits ~N by spacing" only when the bed's width, length and the plant's
// spacing all parse — otherwise a dash, and when width or length do not
// parse the area line prints the values as written. One renderer draws the
// sheet and feeds every consumer — the live preview, the standalone HTML
// export (zero JavaScript; the footer says so) and the print pages (A4
// landscape — the twelve-month strips need the width) all drink from the
// same well, so the sheet you look at is the sheet you get. Storage is this
// browser only, under one localStorage key (kontivo-garden-v1); nothing
// uploads, nothing syncs; the JSON import validates the whole document and
// refuses by name ("import refused: bed 3 has no name") rather than
// half-apply. Deleting a bed takes its plants with it — two steps, and the
// toast says how many plants went; deleting a plant is one step. And the
// page says plainly what it is not: arithmetic over what was typed, never
// gardening advice. The neighbors are named: Meal Plan Studio plans the
// week's food after it is grown, Floor Plan Studio draws a room at real
// scale, Event Planner holds one event — nothing planned a season of
// growing; this one does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Download, FileJson, FileUp, Plus, Printer, Sprout, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob, useFilePick } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** One bed: a free-text name and width/length as plain-number text in
 *  meters. Blank means unknown — shown as a dash, never guessed; text that
 *  does not parse stays verbatim, flagged amber, never forced into math. */
interface GardenBed {
  id: string
  name: string
  width: string
  length: string
}

/** One plant: belongs to one bed by id, with a free-text name, a count and
 *  a spacing in cm as plain-number text, and two month lists — sow months
 *  and harvest months, each zero or more of the fixed twelve (0 is
 *  January). Months are chips, not dates: nothing here is a date picker. */
interface GardenPlant {
  id: string
  bedId: string
  name: string
  count: string
  spacing: string
  sowMonths: number[]
  harvestMonths: number[]
}

/** The whole persisted shape — the storage key, the JSON export and the
 *  JSON import all agree on it. */
interface GardenStore {
  title: string
  footer: string
  beds: GardenBed[]
  plants: GardenPlant[]
}

/** One bed, computed: the parsed dimensions (null when blank or
 *  unparseable), the "as written" marks, the plants that live in it with
 *  their own arithmetic, and the duplicate names inside this bed. */
interface BedView {
  bed: GardenBed
  bedName: string
  width: number | null
  length: number | null
  widthWritten: boolean
  lengthWritten: boolean
  area: number | null
  plants: PlantMath[]
  dupNames: Array<{ name: string; count: number }>
}

/** One plant, computed: parsed count and spacing, the "as written" marks,
 *  and the fits number — floor(area ÷ spacing²) — claimed only when the
 *  bed's area and the plant's spacing both exist and the spacing is not
 *  zero. Otherwise null, and the sheet prints a dash. */
interface PlantMath {
  plant: GardenPlant
  bedName: string
  count: number | null
  countWritten: boolean
  spacing: number | null
  spacingWritten: boolean
  fits: number | null
}

/** Two plants sharing a bed that the fixed pairing table knows: flagged
 *  amber with the reason when "avoid", printed as a small note when
 *  "good". Listed in manual order — bed by bed, then row by row. */
interface PairFlag {
  bedName: string
  a: string
  b: string
  kind: 'good' | 'avoid'
  reason: string
}

/** Everything the renderers (preview, export, print) need, computed once so
 *  no consumer can drift from another. */
interface GardenView {
  beds: BedView[]
  /** Beds sharing a name — counted, never blocked (names normalized). */
  dupBeds: Array<{ name: string; count: number }>
  pairs: PairFlag[]
  /** How many typed numbers did not parse — bed dims, counts, spacings. */
  writtenCount: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-garden-v1'
const MAX_BEDS = 12
const MAX_PLANTS = 60

/** The twelve fixed months, chips not dates: 0 is January. */
const MONTHS: ReadonlyArray<{ short: string; full: string }> = [
  { short: 'Jan', full: 'January' },
  { short: 'Feb', full: 'February' },
  { short: 'Mar', full: 'March' },
  { short: 'Apr', full: 'April' },
  { short: 'May', full: 'May' },
  { short: 'Jun', full: 'June' },
  { short: 'Jul', full: 'July' },
  { short: 'Aug', full: 'August' },
  { short: 'Sep', full: 'September' },
  { short: 'Oct', full: 'October' },
  { short: 'Nov', full: 'November' },
  { short: 'Dec', full: 'December' },
]

/** The fixed 24-plant library — one typical in-row spacing per plant, in
 *  cm. Inserting fills the name and the spacing as defaults; both are the
 *  user's to overwrite. The spacing is a starting number, never a rule. */
const PLANT_LIBRARY: ReadonlyArray<{ name: string; spacing: number }> = [
  { name: 'tomato', spacing: 60 },
  { name: 'basil', spacing: 25 },
  { name: 'carrot', spacing: 8 },
  { name: 'onion', spacing: 12 },
  { name: 'chili', spacing: 45 },
  { name: 'spinach', spacing: 20 },
  { name: 'radish', spacing: 6 },
  { name: 'bean', spacing: 15 },
  { name: 'pea', spacing: 10 },
  { name: 'potato', spacing: 35 },
  { name: 'eggplant', spacing: 60 },
  { name: 'okra', spacing: 40 },
  { name: 'lettuce', spacing: 25 },
  { name: 'cucumber', spacing: 45 },
  { name: 'pumpkin', spacing: 90 },
  { name: 'coriander', spacing: 15 },
  { name: 'mint', spacing: 30 },
  { name: 'garlic', spacing: 15 },
  { name: 'ginger', spacing: 25 },
  { name: 'beet', spacing: 12 },
  { name: 'cabbage', spacing: 45 },
  { name: 'cauliflower', spacing: 60 },
  { name: 'zucchini', spacing: 90 },
  { name: 'marigold', spacing: 25 },
]

/** One known pairing: two names (normalized lowercase), the verdict, and
 *  the reason in the hedged words the page uses — folklore this page
 *  carries, not advice it gives. */
interface KnownPair {
  a: string
  b: string
  kind: 'good' | 'avoid'
  reason: string
}

// The fixed table of well-known, uncontroversial pairings — twelve pairs,
// checked inside each bed in both orders. Pairs key off the exact names in
// the plant library, so "tomato" pairs but "roma tomatoes" does not until
// it is renamed; that rule is stated on the page.
const COMPANION_PAIRS: ReadonlyArray<KnownPair> = [
  { a: 'tomato', b: 'basil', kind: 'good', reason: 'basil is said to sit happily beside tomato' },
  { a: 'tomato', b: 'potato', kind: 'avoid', reason: 'same family — they share blight and feed from the same soil' },
  { a: 'onion', b: 'bean', kind: 'avoid', reason: 'onion is said to slow the beans growing beside it' },
  { a: 'carrot', b: 'onion', kind: 'good', reason: 'each is said to mask the other’s pest' },
  { a: 'carrot', b: 'tomato', kind: 'avoid', reason: 'tomato is said to stunt the carrot’s root' },
  { a: 'cucumber', b: 'radish', kind: 'good', reason: 'radish is said to lure the pests that seek cucumber' },
  { a: 'cabbage', b: 'dill', kind: 'good', reason: 'dill is said to draw the pests that seek cabbage' },
  { a: 'bean', b: 'corn', kind: 'good', reason: 'corn is said to give the beans something to climb' },
  { a: 'potato', b: 'bean', kind: 'avoid', reason: 'each is said to shade the other out' },
  { a: 'mint', b: 'tomato', kind: 'avoid', reason: 'mint runs underground — keep it apart from tomato (and everything else)' },
  { a: 'lettuce', b: 'radish', kind: 'good', reason: 'radish marks the row while the slow lettuce fills in' },
  { a: 'marigold', b: 'tomato', kind: 'good', reason: 'marigold is said to guard the tomato’s roots' },
]

// The mint rule runs wider than the table: mint is flagged against every
// other plant sharing its bed, whatever the bed holds.
const MINT_REASON = 'mint runs underground — give it its own pot or corner, apart from everything else'

// The sheet's fixed look: the house paper ground, ink text, one green
// accent — the export and the printout wear it; the live page wears the
// app's own theme, because the inputs are inputs, not a paper mock. Amber
// (#b45309) is reserved for the honest flags; rust is the harvest dot.
const GB_BG = '#fbf7ee'
const GB_TEXT = '#241c11'
const GB_MUTED = '#6f6455'
const GB_ACCENT = '#33604a'
const GB_EDGE = 'rgba(36,28,17,.14)'
const GB_SOW = '#33604a'
const GB_HARVEST = '#a14536'
const AMBER = '#b45309'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'garden-bed-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'garden-bed-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  sheet — no exceptions. */
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/**
 * Parse a plain-number field (width, length, count, spacing) honestly:
 * commas and spaces are stripped, so "1,200" works; anything else —
 * "about two meters", "depends" — returns null and the caller keeps the
 * text verbatim, never a made-up number.
 */
function parsePlainNumber(raw: string): number | null {
  const t = raw.trim().replace(/[,\s]/g, '')
  if (!/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}

/** 3.6 → "3.6", 12 → "12" — printed areas use the grouping people know. */
function fmtNum(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

/** Months in, months out: integers 0..11 only, deduped, in calendar
 *  order. Anything else a file claims is dropped, not repaired. */
function cleanMonths(v: unknown): number[] {
  if (!Array.isArray(v)) return []
  return Array.from(new Set(v.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 11))).sort((a, b) => a - b)
}

/** "Mar, Apr" — or an empty string when the list holds nothing. */
function monthListText(months: number[]): string {
  return months
    .map((m) => (m >= 0 && m < MONTHS.length ? MONTHS[m].short : ''))
    .filter((s) => s !== '')
    .join(', ')
}

/** The lookup the beds are checked with: exact normalized names, both
 *  orders, from the fixed table — plus the mint rule that runs wider than
 *  the table. Same-name pairs and empty names never pair. */
function lookupPair(a: string, b: string): KnownPair | null {
  const na = a.trim().toLowerCase()
  const nb = b.trim().toLowerCase()
  if (na === '' || nb === '' || na === nb) return null
  const hit = COMPANION_PAIRS.find((p) => (p.a === na && p.b === nb) || (p.a === nb && p.b === na))
  if (hit) return hit
  if (na === 'mint' || nb === 'mint') return { a: na, b: nb, kind: 'avoid', reason: MINT_REASON }
  return null
}

// ---------- the honest math, computed once ----------

/**
 * The whole garden, computed once for every consumer. Nothing is invented:
 * a bed whose width or length is blank has no area (a dash, never a
 * guess); a number that does not parse is counted "as written"; a fits
 * number is claimed only when area and spacing both exist and the spacing
 * is not zero — floor(area ÷ spacing²) is arithmetic, never a
 * recommendation.
 */
function computeGardenView(state: GardenStore): GardenView {
  const bedViews: BedView[] = state.beds.map((bed) => {
    const wRaw = bed.width.trim()
    const lRaw = bed.length.trim()
    const width = wRaw === '' ? null : parsePlainNumber(wRaw)
    const length = lRaw === '' ? null : parsePlainNumber(lRaw)
    const area = width !== null && length !== null ? width * length : null
    const bedName = bed.name.trim() || 'Unnamed bed'
    const plants: PlantMath[] = state.plants
      .filter((p) => p.bedId === bed.id)
      .map((plant) => {
        const cRaw = plant.count.trim()
        const sRaw = plant.spacing.trim()
        const count = cRaw === '' ? null : parsePlainNumber(cRaw)
        const spacing = sRaw === '' ? null : parsePlainNumber(sRaw)
        const fits = area !== null && spacing !== null && spacing > 0 ? Math.floor((area * 10000) / (spacing * spacing)) : null
        return {
          plant,
          bedName,
          count,
          countWritten: cRaw !== '' && count === null,
          spacing,
          spacingWritten: sRaw !== '' && spacing === null,
          fits,
        }
      })
    // Duplicate names inside this bed — counted, never blocked.
    const nameCounts = new Map<string, number>()
    for (const pm of plants) {
      const n = pm.plant.name.trim().toLowerCase()
      if (n === '') continue
      nameCounts.set(n, (nameCounts.get(n) ?? 0) + 1)
    }
    const dupNames: Array<{ name: string; count: number }> = []
    for (const [name, count] of nameCounts) if (count > 1) dupNames.push({ name, count })
    return {
      bed,
      bedName,
      width,
      length,
      widthWritten: wRaw !== '' && width === null,
      lengthWritten: lRaw !== '' && length === null,
      area,
      plants,
      dupNames,
    }
  })

  // The pairings: every bed checked row against row, in manual order —
  // what sits beside what is the truth the beds hold.
  const pairs: PairFlag[] = []
  for (const bv of bedViews) {
    const ps = bv.plants
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i].plant.name.trim()
        const b = ps[j].plant.name.trim()
        const hit = lookupPair(a, b)
        if (hit) pairs.push({ bedName: bv.bedName, a: a.toLowerCase(), b: b.toLowerCase(), kind: hit.kind, reason: hit.reason })
      }
    }
  }

  const bedCounts = new Map<string, number>()
  for (const bv of bedViews) {
    const n = bv.bed.name.trim().toLowerCase()
    if (n === '') continue
    bedCounts.set(n, (bedCounts.get(n) ?? 0) + 1)
  }
  const dupBeds: Array<{ name: string; count: number }> = []
  for (const [name, count] of bedCounts) if (count > 1) dupBeds.push({ name, count })

  let writtenCount = 0
  for (const bv of bedViews) {
    if (bv.widthWritten) writtenCount += 1
    if (bv.lengthWritten) writtenCount += 1
    for (const pm of bv.plants) {
      if (pm.countWritten) writtenCount += 1
      if (pm.spacingWritten) writtenCount += 1
    }
  }

  return { beds: bedViews, dupBeds, pairs, writtenCount }
}

// ---------- the renderer: one renderer, every consumer ----------
// gbCss(), headerMarkup(), bedMarkup(), calendarMarkup(), companionMarkup(),
// pairingsMarkup(), docBodyMarkup() and buildGardenDocument() are the
// single source for what this sheet is — the live preview, the exported
// file and the print pages all render their output, so nothing about the
// garden is ever implemented twice and the file cannot drift from the
// flags and fits numbers the page shows.

function gbCss(root: string, prefix = ''): string {
  return [
    `${root}{box-sizing:border-box;margin:0;padding:2.4rem 1.9rem;background:${GB_BG};color:${GB_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.gb-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${GB_ACCENT}}`,
    `${prefix}.gb-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.gb-rule{width:4rem;height:3px;border-radius:999px;background:${GB_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.gb-stance{margin:.4rem 0 0;font-size:.85rem;color:${GB_MUTED};font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.gb-section-title{margin:1.6rem 0 .7rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${GB_EDGE};page-break-after:avoid}`,
    `${prefix}.gb-bed-name{margin:1.1rem 0 .2rem;font-size:1.05rem;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.gb-dims{margin:.1rem 0 .7rem;font-size:.9rem;color:${GB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.gb-table-wrap{overflow-x:auto}`,
    `${prefix}.gb-table{width:100%;min-width:30rem;border-collapse:collapse;font-size:.9rem;margin:0 0 1.1rem}`,
    `${prefix}.gb-table th{text-align:left;font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${GB_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.gb-table td{padding:.38rem .55rem;border-bottom:1px solid ${GB_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.gb-table th.num,.gb-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.gb-table tr{page-break-inside:avoid}`,
    `${prefix}.gb-muted{color:${GB_MUTED}}`,
    `${prefix}.gb-written{color:${AMBER};font-style:italic}`,
    `${prefix}.gb-flag{margin:.4rem 0 .9rem;padding:.55rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.gb-flag p{margin:.2rem 0}`,
    `${prefix}.gb-good{margin:.2rem 0;font-size:.88rem;color:${GB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.gb-note{margin:.5rem 0 .9rem;font-size:.82rem;color:rgba(36,28,17,.55);font-style:italic;overflow-wrap:anywhere}`,
    `${prefix}.gb-empty{margin:.6rem 0;font-size:.9rem;color:${GB_MUTED};font-style:italic}`,
    `${prefix}.gb-cal-wrap{overflow-x:auto;margin:0 0 .6rem}`,
    `${prefix}.gb-cal{border-collapse:collapse;font-size:.8rem;min-width:34rem}`,
    `${prefix}.gb-cal th,.gb-cal td{border:1px solid ${GB_EDGE};padding:.3rem .3rem;text-align:center}`,
    `${prefix}.gb-cal th{font-size:.66rem;font-weight:600;color:${GB_MUTED}}`,
    `${prefix}.gb-cal .gb-cal-name{text-align:left;min-width:10rem;background:${GB_BG};font-size:.8rem;font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.gb-cal .gb-cal-bed{display:block;font-size:.68rem;font-weight:400;color:${GB_MUTED}}`,
    `${prefix}.gb-cal tr{page-break-inside:avoid}`,
    `${prefix}.gb-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:999px;margin-right:.25rem;vertical-align:middle}`,
    `${prefix}.gb-cal-blank{color:${GB_MUTED}}`,
    `${prefix}.gb-legend{margin:.2rem 0 1.2rem;font-size:.82rem;color:${GB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.gb-pairs{width:100%;border-collapse:collapse;font-size:.88rem;margin:0 0 .9rem}`,
    `${prefix}.gb-pairs th{text-align:left;font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${GB_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.gb-pairs td{padding:.38rem .55rem;border-bottom:1px solid ${GB_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.gb-pairs tr{page-break-inside:avoid}`,
    `${prefix}.gb-contact{margin:0 0 1rem;font-size:.9rem;color:${GB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.gb-foot{margin:1.6rem 0 2.5rem;padding-top:1rem;border-top:1px solid ${GB_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${GB_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The cover: the title as typed (or the honest default), the counts, and
 *  the one sentence that says what this page is not. */
function headerMarkup(state: GardenStore, view: GardenView): string {
  const nBeds = view.beds.length
  const nPlants = view.beds.reduce((acc, bv) => acc + bv.plants.length, 0)
  const bits = [
    `${nBeds} ${nBeds === 1 ? 'bed' : 'beds'}`,
    `${nPlants} ${nPlants === 1 ? 'plant' : 'plants'}`,
    `${view.pairs.length} companion ${view.pairs.length === 1 ? 'pair' : 'pairs'} found`,
  ]
  if (view.writtenCount > 0) bits.push(`${view.writtenCount} number${view.writtenCount === 1 ? '' : 's'} as written`)
  return [
    '<header class="gb-cover">',
    `<p class="gb-kicker">Garden bed planner \u00B7 ${bits.join(' \u00B7 ')}</p>`,
    `<h1 class="gb-cover-title">${escapeHtml(state.title.trim() || 'The garden I am planning this season')}</h1>`,
    '<div class="gb-rule" aria-hidden="true"></div>',
    '<p class="gb-stance">Arithmetic over what was typed \u2014 never gardening advice; what to grow, where and when is the gardener&#8217;s call.</p>',
    '</header>',
  ].join('\n')
}

/** The bed's dimensions line, honestly: parsed sides print with units,
 *  blank sides print a dash, unparseable sides print as written — and the
 *  area is claimed only when both sides parse. */
function dimsLineText(bv: BedView): string {
  const wRaw = bv.bed.width.trim()
  const lRaw = bv.bed.length.trim()
  const wPart = wRaw === '' ? '\u2014' : bv.width !== null ? `${fmtNum(bv.width)} m` : `\u201C${wRaw}\u201D (as written)`
  const lPart = lRaw === '' ? '\u2014' : bv.length !== null ? `${fmtNum(bv.length)} m` : `\u201C${lRaw}\u201D (as written)`
  const written = bv.widthWritten || bv.lengthWritten
  if (bv.area !== null) return `${wPart} \u00D7 ${lPart} = ${fmtNum(bv.area)} m\u00B2`
  if (written) return `${wPart} \u00D7 ${lPart} = no area claimed \u2014 kept as written`
  return `${wPart} \u00D7 ${lPart} = no area claimed \u2014 blank stays unknown, never guessed`
}

/** The plant's months cell: "sow Mar, Apr · harvest Jul, Aug, Sep" — or a
 *  dash when neither chip list holds a month. */
function monthsCellHtml(plant: GardenPlant): string {
  const sow = monthListText(plant.sowMonths)
  const harvest = monthListText(plant.harvestMonths)
  if (sow === '' && harvest === '') return '<span class="gb-muted">\u2014</span>'
  const parts: string[] = []
  if (sow !== '') parts.push(`sow ${escapeHtml(sow)}`)
  if (harvest !== '') parts.push(`harvest ${escapeHtml(harvest)}`)
  return parts.join(' \u00B7 ')
}

/** One bed's section: name, dims line, the amber duplicates box when the
 *  bed holds them, and the plants table — count and spacing as typed, the
 *  fits number only where the arithmetic can honestly claim one. */
function bedMarkup(bv: BedView, index: number): string {
  const rows = bv.plants
    .map((pm) => {
      const label = pm.plant.name.trim() || 'unnamed'
      const countRaw = pm.plant.count.trim()
      const countCell =
        countRaw === ''
          ? '<span class="gb-muted">\u2014</span>'
          : `${escapeHtml(countRaw)}${pm.countWritten ? ' <span class="gb-written">(as written)</span>' : ''}`
      const spacingRaw = pm.plant.spacing.trim()
      const spacingCell =
        spacingRaw === ''
          ? '<span class="gb-muted">\u2014</span>'
          : pm.spacing !== null
            ? `${escapeHtml(spacingRaw)} cm`
            : `${escapeHtml(spacingRaw)} <span class="gb-written">(as written)</span>`
      const fitsCell = pm.fits === null ? '<span class="gb-muted">\u2014</span>' : `fits ~${pm.fits} by spacing`
      return `<tr><td>${escapeHtml(label)}</td><td class="num">${countCell}</td><td class="num">${spacingCell}</td><td class="num">${fitsCell}</td><td>${monthsCellHtml(pm.plant)}</td></tr>`
    })
    .join('')
  const dupFlag =
    bv.dupNames.length > 0
      ? `<div class="gb-flag">${bv.dupNames
          .map(
            (d) =>
              `<p>${d.count} plants in this bed share the name \u201C${escapeHtml(d.name)}\u201D \u2014 counted, never blocked.</p>`,
          )
          .join('')}</div>`
      : ''
  return [
    '<section class="gb-bed">',
    `<h3 class="gb-bed-name">${index + 1} \u00B7 ${escapeHtml(bv.bedName)}</h3>`,
    `<p class="gb-dims">${escapeHtml(dimsLineText(bv))} \u00B7 ${bv.plants.length} ${bv.plants.length === 1 ? 'plant' : 'plants'}</p>`,
    dupFlag,
    bv.plants.length > 0
      ? [
          '<div class="gb-table-wrap">',
          '<table class="gb-table"><thead><tr><th scope="col">Plant</th><th scope="col" class="num">Count</th><th scope="col" class="num">Spacing</th><th scope="col" class="num">Fits by spacing</th><th scope="col">Months</th></tr></thead>',
          `<tbody>${rows}</tbody>`,
          '</table></div>',
        ].join('\n')
      : '<p class="gb-empty">No plants in this bed yet.</p>',
    '</section>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The sowing calendar: one twelve-month strip per plant, every plant in
 *  manual order, sow months and harvest months as two distinct dot colors
 *  computed from the chips — a month can carry both. */
function calendarMarkup(view: GardenView): string {
  const all = view.beds.flatMap((bv) => bv.plants)
  if (all.length === 0) return '<p class="gb-empty">No plants yet \u2014 the sowing calendar starts with the first plant.</p>'
  const head = `<tr><th class="gb-cal-name" scope="col">Plant</th>${MONTHS.map((m) => `<th scope="col">${m.short}</th>`).join('')}</tr>`
  const rows = all
    .map((pm) => {
      const label = pm.plant.name.trim() || 'unnamed'
      const cells = MONTHS.map((_, mi) => {
        let inner = ''
        if (pm.plant.sowMonths.includes(mi)) inner += `<span class="gb-dot" style="background:${GB_SOW}" aria-hidden="true"></span>`
        if (pm.plant.harvestMonths.includes(mi)) inner += `<span class="gb-dot" style="background:${GB_HARVEST}" aria-hidden="true"></span>`
        return `<td>${inner === '' ? '<span class="gb-cal-blank">\u00B7</span>' : inner}</td>`
      }).join('')
      return `<tr><th class="gb-cal-name" scope="row">${escapeHtml(label)}<span class="gb-cal-bed">${escapeHtml(pm.bedName)}</span></th>${cells}</tr>`
    })
    .join('')
  return [
    `<div class="gb-cal-wrap"><table class="gb-cal"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`,
    `<p class="gb-legend">A green dot is a sow month, a rust dot is a harvest month \u2014 a month can carry both. The strip is read off the chips; nothing is guessed at the edges.</p>`,
  ].join('\n')
}

/** The companions the beds make: "avoid" pairs flagged amber with the
 *  reason, "good" pairs as small notes — both listed in manual order,
 *  never blocked. */
function companionMarkup(view: GardenView): string {
  const avoids = view.pairs.filter((p) => p.kind === 'avoid')
  const goods = view.pairs.filter((p) => p.kind === 'good')
  const pairLine = (p: PairFlag) => `\u201C${p.bedName}\u201D: ${p.a} + ${p.b} \u2014 ${p.reason}`
  if (view.pairs.length === 0) {
    return '<p class="gb-empty">No known pairings share a bed yet \u2014 nothing flagged, nothing noted.</p>'
  }
  return [
    avoids.length > 0 ? `<div class="gb-flag">${avoids.map((p) => `<p>${escapeHtml(pairLine(p))}</p>`).join('')}</div>` : '',
    goods.length > 0 ? goods.map((p) => `<p class="gb-good">companion note \u2014 ${escapeHtml(pairLine(p))}</p>`).join('\n') : '',
    '<p class="gb-note">Flags are arithmetic over the names as typed \u2014 a known pairing is flagged and listed in manual order, never blocked; renaming or moving a plant is how a pairing changes.</p>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The fixed table the page knows: the twelve pairs and the mint rule,
 *  printed so the flags carry their own evidence. */
function pairingsMarkup(): string {
  const rows = COMPANION_PAIRS.map(
    (p) =>
      `<tr><td>${escapeHtml(p.a)}</td><td>${escapeHtml(p.b)}</td><td>${p.kind === 'avoid' ? '<span class="gb-written">avoid</span>' : 'good'}</td><td>${escapeHtml(p.reason)}</td></tr>`,
  ).join('')
  return [
    '<div class="gb-table-wrap">',
    '<table class="gb-pairs"><thead><tr><th scope="col">One</th><th scope="col">Two</th><th scope="col">Verdict</th><th scope="col">The reason as known</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    '</table></div>',
    `<p class="gb-note">Pairs key off the exact names in the plant library, both orders \u2014 \u201Croma tomatoes\u201D does not pair with \u201Ctomato\u201D until it is renamed. The mint rule runs wider: mint is flagged against every plant sharing its bed. This table is folklore the page carries, not advice it gives.</p>`,
  ].join('\n')
}

function docBodyMarkup(state: GardenStore, view: GardenView): string {
  return [
    headerMarkup(state, view),
    '<h2 class="gb-section-title">The beds and what fits</h2>',
    view.beds.map((bv, i) => bedMarkup(bv, i)).join('\n'),
    '<p class="gb-note">Fits is floor(area \u00F7 spacing\u00B2): the arithmetic of a bed&#8217;s floor area at that spacing, never a recommendation. A blank width, length or spacing is a dash \u2014 never a guess; a number that does not parse prints as written.</p>',
    '<h2 class="gb-section-title">The sowing calendar</h2>',
    calendarMarkup(view),
    '<h2 class="gb-section-title">The companions the beds make</h2>',
    companionMarkup(view),
    '<h2 class="gb-section-title">The pairings this page knows</h2>',
    pairingsMarkup(),
    state.footer.trim() ? `<p class="gb-contact">${escapeHtml(state.footer.trim())}</p>` : '',
    '<footer class="gb-foot"><span>Built with ShareOnWeb&#8217;s Garden Bed Planner</span><span>This file carries no JavaScript.</span></footer>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the header, the
// beds, the calendar, the companions, the pairings table, the footer
// contact — and zero JavaScript, because a season plan's navigation is
// scrolling and paper, which is what pages do without script. The print
// block inside the file lays A4 landscape for anyone who prints the export
// directly: the twelve-month strips need the width.
function buildGardenDocument(state: GardenStore, view: GardenView): string {
  const docTitle = escapeHtml(state.title.trim() || 'The garden I am planning this season')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.gb-root{max-width:48rem;width:100%}',
    gbCss('.gb-root', '.gb-root '),
    '@media print{.gb-section-title{page-break-after:avoid}.gb-table-wrap,.gb-cal-wrap{overflow:visible}}',
    '@page{size:A4 landscape;margin:10mm 12mm}',
    '</style></head><body><main class="gb-root">',
    docBodyMarkup(state, view),
    '</main></body></html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, clamp the counts to their caps. A plant whose bed no
 *  longer exists is dropped — the garden stays whole or it stays out. (The
 *  JSON import is the strict door: it refuses by name.) */
function loadStored(): GardenStore | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const o = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')
    const seenIds = new Set<string>()
    const beds: GardenBed[] = (Array.isArray(o.beds) ? o.beds : [])
      .filter(isObj)
      .slice(0, MAX_BEDS)
      .map((rb, i) => {
        const rawId = typeof rb.id === 'string' && /^[\w-]+$/.test(rb.id) ? rb.id : ''
        const id = rawId !== '' && !seenIds.has(rawId) ? rawId : `${mkId()}-${i}`
        seenIds.add(id)
        return { id, name: str(rb.name, 60), width: str(rb.width, 24), length: str(rb.length, 24) }
      })
    const bedIds = new Set(beds.map((b) => b.id))
    const plants: GardenPlant[] = (Array.isArray(o.plants) ? o.plants : [])
      .filter(isObj)
      .slice(0, MAX_PLANTS)
      .map((rp, i) => {
        const rawId = typeof rp.id === 'string' && /^[\w-]+$/.test(rp.id) ? rp.id : ''
        const id = rawId !== '' && !seenIds.has(rawId) ? rawId : `${mkId()}-${i}`
        seenIds.add(id)
        const bedId = typeof rp.bedId === 'string' && bedIds.has(rp.bedId) ? rp.bedId : ''
        return {
          id,
          bedId,
          name: str(rp.name, 60),
          count: str(rp.count, 24),
          spacing: str(rp.spacing, 24),
          sowMonths: cleanMonths(rp.sowMonths),
          harvestMonths: cleanMonths(rp.harvestMonths),
        }
      })
      .filter((p) => p.bedId !== '')
    return {
      title: str(o.title, 120),
      footer: str(o.footer, 160),
      beds,
      plants,
    }
  } catch {
    return null
  }
}

// ---------- the strict door: JSON import ----------

type ImportResult = { ok: true; store: GardenStore } | { ok: false; defect: string }

/**
 * Validate the whole document before anything is applied: the header, every
 * bed, every plant, every month chip. The first defect refuses the file —
 * named precisely enough to fix ("import refused: bed 3 has no name") —
 * and nothing is ever half-applied.
 */
function validateImport(raw: unknown): ImportResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no garden at the top \u2014 it is not an object' }
  }
  const o = raw as Record<string, unknown>
  if (typeof o.title !== 'string') return { ok: false, defect: 'the title is missing or not text' }
  if (typeof o.footer !== 'string') return { ok: false, defect: 'the footer contact is missing or not text' }
  if (!Array.isArray(o.beds)) return { ok: false, defect: 'beds is missing or not a list' }
  if (o.beds.length > MAX_BEDS) return { ok: false, defect: `${o.beds.length} beds \u2014 the cap is ${MAX_BEDS}` }
  const seenIds = new Set<string>()
  const bedIds = new Set<string>()
  const beds: GardenBed[] = []
  for (let i = 0; i < o.beds.length; i++) {
    const rb = o.beds[i]
    if (typeof rb !== 'object' || rb === null || Array.isArray(rb)) return { ok: false, defect: `bed ${i + 1} is not an object` }
    const b = rb as Record<string, unknown>
    const id = typeof b.id === 'string' ? b.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `bed ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `id "${id}" appears twice` }
    if (typeof b.name !== 'string') return { ok: false, defect: `bed ${i + 1} has no name` }
    for (const f of ['width', 'length'] as const) {
      if (typeof b[f] !== 'string') return { ok: false, defect: `bed ${i + 1} has a ${f} that is not text` }
    }
    seenIds.add(id)
    bedIds.add(id)
    beds.push({ id, name: b.name.slice(0, 60), width: (b.width as string).slice(0, 24), length: (b.length as string).slice(0, 24) })
  }
  if (!Array.isArray(o.plants)) return { ok: false, defect: 'plants is missing or not a list' }
  if (o.plants.length > MAX_PLANTS) {
    return { ok: false, defect: `${o.plants.length} plants \u2014 the cap is ${MAX_PLANTS} across the whole garden` }
  }
  const plants: GardenPlant[] = []
  for (let i = 0; i < o.plants.length; i++) {
    const rp = o.plants[i]
    if (typeof rp !== 'object' || rp === null || Array.isArray(rp)) return { ok: false, defect: `plant ${i + 1} is not an object` }
    const p = rp as Record<string, unknown>
    const id = typeof p.id === 'string' ? p.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `plant ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `id "${id}" appears twice` }
    if (typeof p.bedId !== 'string' || !bedIds.has(p.bedId)) {
      return { ok: false, defect: `plant ${i + 1} belongs to bed ${JSON.stringify(p.bedId ?? null)}, which is not on the sheet` }
    }
    if (typeof p.name !== 'string') return { ok: false, defect: `plant ${i + 1} has no name` }
    for (const f of ['count', 'spacing'] as const) {
      if (typeof p[f] !== 'string') return { ok: false, defect: `plant ${i + 1} has a ${f} that is not text` }
    }
    for (const f of ['sowMonths', 'harvestMonths'] as const) {
      const list = p[f]
      const word = f === 'sowMonths' ? 'sow' : 'harvest'
      if (!Array.isArray(list)) return { ok: false, defect: `plant ${i + 1} has ${word} months that are not a list` }
      if (list.length > 12) return { ok: false, defect: `plant ${i + 1} has ${list.length} ${word} months \u2014 there are only twelve` }
      for (const m of list) {
        if (typeof m !== 'number' || !Number.isInteger(m) || m < 0 || m > 11) {
          return { ok: false, defect: `plant ${i + 1} names ${JSON.stringify(m ?? null)} among its ${word} months \u2014 months are 0..11 (0 is January)` }
        }
      }
    }
    seenIds.add(id)
    plants.push({
      id,
      bedId: p.bedId,
      name: p.name.slice(0, 60),
      count: (p.count as string).slice(0, 24),
      spacing: (p.spacing as string).slice(0, 24),
      sowMonths: cleanMonths(p.sowMonths),
      harvestMonths: cleanMonths(p.harvestMonths),
    })
  }
  return { ok: true, store: { title: o.title.slice(0, 120), footer: o.footer.slice(0, 160), beds, plants } }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  gbCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:42rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the whole sheet —
// the beds, the calendar, the companions — and the browser's own dialog
// turns that into the PDF. A4 LANDSCAPE on purpose: twelve-month strips
// across every plant need the width.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .gb-section-title{page-break-after:avoid}`,
  `#${PRINT_ROOT} .gb-table-wrap,#${PRINT_ROOT} .gb-cal-wrap{overflow:visible}`,
  `#${PRINT_ROOT} .gb-cover-title{font-size:18pt}`,
  `#${PRINT_ROOT} .gb-section-title{font-size:12pt}`,
  '}',
  '@page{size:A4 landscape;margin:10mm 12mm}',
  gbCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// Two beds and six plants, built to exercise the features in one look:
// Bed A parses (3 m × 1.2 m = 3.6 m²) and holds tomato + basil (a "good"
// pair) and tomato + potato (an "avoid" pair, flagged amber) — the fits
// numbers show themselves there. Bed B has no width and no length on
// purpose: its dims line prints dashes, its plants' fits column is dashes,
// and nothing is guessed. Carrot + onion in Bed B make a second "good"
// note. Every plant carries sow and harvest chips so the calendar reads
// like a season.
function sampleGarden(): GardenStore {
  return {
    title: 'The season’s beds, sketched before the seed order',
    footer: 'Seed order goes out end of February — questions to A. at the allotment stand on Saturdays.',
    beds: [
      { id: 'sample-bed-south', name: 'Bed A — south wall', width: '3', length: '1.2' },
      { id: 'sample-bed-shady', name: 'Bed B — shady corner by the fence', width: '', length: '' },
    ],
    plants: [
      { id: 'sample-plant-tomato', bedId: 'sample-bed-south', name: 'tomato', count: '4', spacing: '60', sowMonths: [2, 3], harvestMonths: [6, 7, 8] },
      { id: 'sample-plant-basil', bedId: 'sample-bed-south', name: 'basil', count: '6', spacing: '25', sowMonths: [3], harvestMonths: [5, 6, 7, 8] },
      { id: 'sample-plant-potato', bedId: 'sample-bed-south', name: 'potato', count: '4', spacing: '35', sowMonths: [1, 2], harvestMonths: [5, 6, 7] },
      { id: 'sample-plant-carrot', bedId: 'sample-bed-shady', name: 'carrot', count: '18', spacing: '8', sowMonths: [2, 3, 4], harvestMonths: [6, 7, 8, 9] },
      { id: 'sample-plant-onion', bedId: 'sample-bed-shady', name: 'onion', count: '24', spacing: '12', sowMonths: [1, 2], harvestMonths: [6, 7] },
      { id: 'sample-plant-radish', bedId: 'sample-bed-shady', name: 'radish', count: '30', spacing: '6', sowMonths: [2, 3, 4, 5], harvestMonths: [3, 4, 5, 6] },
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

/** One row of twelve month chips — sow or harvest — zero or more pressed.
 *  The chips are h-11: a season plan is built thumb-first. */
function MonthChipRow({ label, months, onToggle, plantLabel }: { label: string; months: number[]; onToggle: (m: number) => void; plantLabel: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-1 flex flex-wrap gap-1">
        {MONTHS.map((m, mi) => {
          const on = months.includes(mi)
          return (
            <button
              key={m.short}
              type="button"
              aria-pressed={on}
              aria-label={`${label.replace(/ months$/i, '')} ${m.full} for ${plantLabel}`}
              onClick={() => onToggle(mi)}
              className={cn(
                'h-11 min-w-11 rounded-lg border px-2 text-xs font-medium transition-colors',
                on ? 'border-foreground/30 bg-foreground text-primary-foreground' : 'border-input bg-background text-muted-foreground hover:bg-muted/60',
              )}
            >
              {m.short}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- the tool ----------

export function GardenBedTool() {
  // Empty everything on both server and client for the first render; the
  // stored garden arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the garden is never less than whole.
  const [state, setState] = useState<GardenStore>({ title: '', footer: '', beds: [], plants: [] })
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // The bed new plants go to — clamped to a bed that exists, because beds
  // can be deleted underneath it.
  const [bedTarget, setBedTarget] = useState('')
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty garden.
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
  // render keeps SSR and hydration identical, and a garden is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in (first visit only: nothing saved, nothing kept).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      setState(stored ?? sampleGarden())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // One view of the whole garden for every consumer — the live cards, the
  // preview, the export document and the print pages all read these numbers.
  const view = useMemo(() => computeGardenView(state), [state])

  const mathById = useMemo(() => {
    const m = new Map<string, PlantMath>()
    for (const bv of view.beds) for (const pm of bv.plants) m.set(pm.plant.id, pm)
    return m
  }, [view])

  const bedViewById = useMemo(() => {
    const m = new Map<string, BedView>()
    for (const bv of view.beds) m.set(bv.bed.id, bv)
    return m
  }, [view])

  const nBeds = state.beds.length
  const nPlants = state.plants.length
  const hasContent = nBeds > 0 || nPlants > 0 || state.title.trim() !== '' || state.footer.trim() !== ''

  // New plants go to the picked bed, or the first bed when the pick died.
  const effectiveTarget = state.beds.some((b) => b.id === bedTarget) ? bedTarget : (state.beds[0]?.id ?? '')

  const patchHeader = (patch: Partial<Pick<GardenStore, 'title' | 'footer'>>) => setState((s) => ({ ...s, ...patch }))

  const patchBed = (id: string, patch: Partial<Omit<GardenBed, 'id'>>) =>
    setState((s) => ({ ...s, beds: s.beds.map((b) => (b.id === id ? { ...b, ...patch } : b)) }))

  const patchPlant = (id: string, patch: Partial<Omit<GardenPlant, 'id'>>) =>
    setState((s) => ({ ...s, plants: s.plants.map((p) => (p.id === id ? { ...p, ...patch } : p)) }))

  const toggleMonth = (plantId: string, field: 'sowMonths' | 'harvestMonths', m: number) =>
    setState((s) => ({
      ...s,
      plants: s.plants.map((p) => {
        if (p.id !== plantId) return p
        const cur = field === 'sowMonths' ? p.sowMonths : p.harvestMonths
        const next = cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m].sort((a, b) => a - b)
        return field === 'sowMonths' ? { ...p, sowMonths: next } : { ...p, harvestMonths: next }
      }),
    }))

  const addBed = () => {
    if (nBeds >= MAX_BEDS) {
      toast.error(`The cap is ${MAX_BEDS} beds \u2014 a dozen beds is what one sheet holds`)
      return
    }
    setState((s) => ({ ...s, beds: [...s.beds, { id: mkId(), name: '', width: '', length: '' }] }))
  }

  // Two steps in the row itself; the toast says what the erase took.
  const eraseBed = (id: string) => {
    const gone = state.beds.find((b) => b.id === id)
    if (!gone) return
    const plantsGone = state.plants.filter((p) => p.bedId === id).length
    const name = gone.name.trim() !== '' ? `\u201C${gone.name.trim()}\u201D` : 'The unnamed bed'
    setState((s) => ({
      ...s,
      beds: s.beds.filter((b) => b.id !== id),
      plants: s.plants.filter((p) => p.bedId !== id),
    }))
    toast.success(`${name} erased \u2014 ${plantsGone === 0 ? 'no plants went with it' : `${plantsGone} ${plantsGone === 1 ? 'plant' : 'plants'} went with it`}`)
  }

  const ensureTargetBed = (): string | null => {
    if (nBeds === 0) {
      toast.error('Add a bed first \u2014 every plant lives in one')
      return null
    }
    return effectiveTarget
  }

  const addPlant = () => {
    if (nPlants >= MAX_PLANTS) {
      toast.error(`The cap is ${MAX_PLANTS} plants across the whole garden \u2014 clear a row to make room`)
      return
    }
    const bedId = ensureTargetBed()
    if (bedId === null) return
    setState((s) => ({ ...s, plants: [...s.plants, { id: mkId(), bedId, name: '', count: '', spacing: '', sowMonths: [], harvestMonths: [] }] }))
  }

  const insertFromLibrary = (lib: { name: string; spacing: number }) => {
    if (nPlants >= MAX_PLANTS) {
      toast.error(`The cap is ${MAX_PLANTS} plants across the whole garden \u2014 clear a row to make room`)
      return
    }
    const bedId = ensureTargetBed()
    if (bedId === null) return
    setState((s) => ({
      ...s,
      plants: [...s.plants, { id: mkId(), bedId, name: lib.name, count: '', spacing: String(lib.spacing), sowMonths: [], harvestMonths: [] }],
    }))
    toast.info(`\u201C${lib.name}\u201D added from the library \u2014 spacing preset to ${lib.spacing} cm, yours to overwrite`)
  }

  // One step, plainly said: what left, and how many plants the garden holds now.
  const removePlant = (id: string) => {
    const gone = state.plants.find((p) => p.id === id)
    if (!gone) return
    const bed = state.beds.find((b) => b.id === gone.bedId)
    const bedLabel = bed && bed.name.trim() !== '' ? `from \u201C${bed.name.trim()}\u201D` : 'from its bed'
    const label = gone.name.trim() !== '' ? `\u201C${gone.name.trim()}\u201D` : 'The unnamed plant'
    setState((s) => ({ ...s, plants: s.plants.filter((p) => p.id !== id) }))
    const left = nPlants - 1
    toast.info(`${label} deleted ${bedLabel} \u2014 ${left === 0 ? 'no plants left in the garden' : `${left} ${left === 1 ? 'plant' : 'plants'} left in the garden`}`)
  }

  const wipeAll = () => {
    const erasedBeds = nBeds
    const erasedPlants = nPlants
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setState({ title: '', footer: '', beds: [], plants: [] })
    setBedTarget('')
    toast.info(
      `Cleared \u2014 ${erasedBeds} ${erasedBeds === 1 ? 'bed' : 'beds'} and ${erasedPlants} ${erasedPlants === 1 ? 'plant' : 'plants'} erased from this browser`,
    )
  }

  const loadSample = () => {
    setState(sampleGarden())
    setBedTarget('')
    toast.info('The sample garden is on the page \u2014 it replaced whatever was here')
  }

  const importFile = async (file: File) => {
    let raw: string
    try {
      raw = await file.text()
    } catch {
      toast.error(`\u201C${file.name}\u201D could not be read \u2014 the browser refused the file`)
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      toast.error(`import refused: \u201C${file.name}\u201D is not valid JSON`)
      return
    }
    const r = validateImport(parsed)
    if (!r.ok) {
      toast.error(`import refused: ${r.defect}`)
      return
    }
    const nB = r.store.beds.length
    const nP = r.store.plants.length
    setState(r.store)
    setBedTarget('')
    toast.success(`Imported \u2014 ${nB} ${nB === 1 ? 'bed' : 'beds'}, ${nP} ${nP === 1 ? 'plant' : 'plants'} \u2014 it replaced what was here`)
  }

  const { pick, input: fileInput } = useFilePick('.json,application/json', false, false, (files) => {
    void importFile(files[0])
  })

  // One renderer, two consumers: the preview injects the same sheet the
  // export writes, and the export writes the very same functions' output
  // into the standalone document.
  const docBody = useMemo(() => (hasContent ? docBodyMarkup(state, view) : ''), [state, view, hasContent])
  const exportHtml = useMemo(() => (hasContent ? buildGardenDocument(state, view) : ''), [state, view, hasContent])

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'garden-bed-planner.html')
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
      downloadBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8' }), 'garden-bed-planner.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const plantWord = (n: number) => `${n} ${n === 1 ? 'plant' : 'plants'}`

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="garden-bed-sample">
            <Sprout className="size-4" aria-hidden="true" /> Load the sample garden
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {nBeds} {nBeds === 1 ? 'bed' : 'beds'} &middot; {plantWord(nPlants)} &middot; {view.pairs.length} companion{' '}
              {view.pairs.length === 1 ? 'pair' : 'pairs'} found
              {view.writtenCount > 0 && ` \u00B7 ${view.writtenCount} number${view.writtenCount === 1 ? '' : 's'} as written`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question={`Erase the garden \u2014 ${nBeds} ${nBeds === 1 ? 'bed' : 'beds'} and ${nPlants} ${nPlants === 1 ? 'plant' : 'plants'}?`}
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="garden-bed-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="garden-bed-header">
            <p className="text-xs font-medium text-muted-foreground">The header</p>
            <div className="mt-3 space-y-3">
              <TextField
                id="gb-f-title"
                label="Title (free text)"
                hint="The garden prints it as typed &mdash; no date picker, the season is yours to name."
                value={state.title}
                onChange={(v) => patchHeader({ title: v })}
                placeholder="the garden I am planning this season"
                max={120}
              />
              <TextField
                id="gb-f-footer"
                label="Footer contact (optional)"
                hint="Carried onto the export&rsquo;s footer."
                value={state.footer}
                onChange={(v) => patchHeader({ footer: v })}
                placeholder="Seed questions to A. at the allotment stand on Saturdays"
                max={160}
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="garden-bed-beds">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The beds</p>
              <p className="text-xs tabular-nums text-muted-foreground">{nBeds} of {MAX_BEDS}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Up to twelve beds. Names are free text; width and length are plain numbers in meters &mdash; blank stays unknown (a dash, never guessed),
              and text that does not parse is kept as written, flagged amber.
            </p>
            {state.beds.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No beds yet &mdash; add one, or load the sample garden.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {state.beds.map((bed, i) => {
                  const bv = bedViewById.get(bed.id)
                  const dupBed = bed.name.trim() !== '' && view.dupBeds.some((d) => d.name === bed.name.trim().toLowerCase())
                  const writtenBits: string[] = []
                  if (bv?.widthWritten) writtenBits.push(`\u201C${bed.width.trim()}\u201D`)
                  if (bv?.lengthWritten) writtenBits.push(`\u201C${bed.length.trim()}\u201D`)
                  return (
                    <div key={bed.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Input
                          value={bed.name}
                          onChange={(e) => patchBed(bed.id, { name: e.target.value.slice(0, 60) })}
                          placeholder={`Bed ${i + 1} \u2014 e.g. \u201CBed A \u2014 south wall\u201D`}
                          maxLength={60}
                          aria-label={`Name for bed ${i + 1}`}
                          className="min-w-0 flex-1 text-xs"
                        />
                        <TwoStepClear
                          question={`Erase ${bed.name.trim() !== '' ? `\u201C${bed.name.trim()}\u201D` : 'this unnamed bed'} and its ${(bv?.plants.length ?? 0)} ${(bv?.plants.length ?? 0) === 1 ? 'plant' : 'plants'}?`}
                          onErase={() => eraseBed(bed.id)}
                          testId={`garden-bed-erase-bed-${i + 1}`}
                          trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase</>}
                        />
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <Input
                          value={bed.width}
                          onChange={(e) => patchBed(bed.id, { width: e.target.value.slice(0, 24) })}
                          placeholder="width, m &mdash; blank if unknown"
                          inputMode="decimal"
                          maxLength={24}
                          aria-label={`Width in meters for bed ${i + 1}`}
                          className={cn('min-w-0 font-mono text-xs tabular-nums', bv?.widthWritten && 'border-amber-500/60')}
                        />
                        <Input
                          value={bed.length}
                          onChange={(e) => patchBed(bed.id, { length: e.target.value.slice(0, 24) })}
                          placeholder="length, m &mdash; blank if unknown"
                          inputMode="decimal"
                          maxLength={24}
                          aria-label={`Length in meters for bed ${i + 1}`}
                          className={cn('min-w-0 font-mono text-xs tabular-nums', bv?.lengthWritten && 'border-amber-500/60')}
                        />
                      </div>
                      {bv && <p className="mt-2 text-xs tabular-nums text-muted-foreground">{dimsLineText(bv)} &middot; {plantWord(bv.plants.length)} in it</p>}
                      {writtenBits.length > 0 && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          {writtenBits.join(' and ')} did not parse as a number &mdash; kept as written, no area claimed
                        </p>
                      )}
                      {dupBed && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{bed.name.trim()}&rdquo; is also another bed&rsquo;s name here &mdash; counted, never blocked.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-3 text-xs" onClick={addBed} aria-label="Add a bed">
                <Plus className="size-4" aria-hidden="true" /> Add a bed
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="garden-bed-plants">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The plants</p>
              <p className="text-xs tabular-nums text-muted-foreground">{nPlants} of {MAX_PLANTS} across all beds</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Each plant lives in one bed, with a count, a spacing in cm, and month chips &mdash; sow months and harvest months, each zero or more of the
              fixed twelve. Counts and spacings are plain numbers: what parses feeds the fits arithmetic; what doesn&rsquo;t stays as written.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <select
                aria-label="The bed new plants go to"
                value={effectiveTarget}
                disabled={nBeds === 0}
                onChange={(e) => setBedTarget(e.target.value)}
                className={cn(SELECT_CLS, 'h-11 max-w-[16rem]')}
              >
                {nBeds === 0 ? (
                  <option value="">No beds yet</option>
                ) : (
                  state.beds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name.trim() || 'Unnamed bed'}
                    </option>
                  ))
                )}
              </select>
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-3 text-xs" onClick={addPlant} aria-label="Add a blank plant">
                <Plus className="size-4" aria-hidden="true" /> Add a blank plant
              </Button>
            </div>
            <div className="mt-4 border-t pt-3" data-testid="garden-bed-library">
              <p className="text-xs font-medium text-muted-foreground">From the plant library</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Twenty-four plants with a typical spacing filled in &mdash; name and spacing are defaults, both yours to overwrite.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="The plant library">
                {PLANT_LIBRARY.map((lib) => (
                  <Button
                    key={lib.name}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 gap-1.5 px-3 text-xs"
                    onClick={() => insertFromLibrary(lib)}
                    aria-label={`Add ${lib.name} from the library \u2014 spacing preset to ${lib.spacing} centimeters`}
                  >
                    {lib.name}
                    <span className="tabular-nums opacity-60">{lib.spacing}</span>
                  </Button>
                ))}
              </div>
            </div>
            {nPlants === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No plants yet &mdash; add a bed above, then a plant here.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {state.plants.map((plant, i) => {
                  const pm = mathById.get(plant.id)
                  const bed = state.beds.find((b) => b.id === plant.bedId)
                  const bedLabel = bed && bed.name.trim() !== '' ? bed.name.trim() : 'Unnamed bed'
                  const plantLabel = plant.name.trim() || `plant ${i + 1}`
                  const dupInBed = plant.name.trim() !== '' && (bedViewById.get(plant.bedId)?.dupNames ?? []).some((d) => d.name === plant.name.trim().toLowerCase())
                  const countWritten = pm?.countWritten ?? false
                  const spacingWritten = pm?.spacingWritten ?? false
                  return (
                    <div key={plant.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={plant.bedId}
                          onChange={(e) => patchPlant(plant.id, { bedId: e.target.value })}
                          aria-label={`Bed for ${plantLabel}`}
                          className={cn(SELECT_CLS, 'max-w-[11rem] shrink-0')}
                        >
                          {state.beds.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name.trim() || 'Unnamed bed'}
                            </option>
                          ))}
                        </select>
                        <Input
                          value={plant.name}
                          onChange={(e) => patchPlant(plant.id, { name: e.target.value.slice(0, 60) })}
                          placeholder={`Plant ${i + 1} \u2014 e.g. \u201Ctomato\u201D`}
                          maxLength={60}
                          aria-label={`Name for plant ${i + 1}`}
                          className="min-w-0 flex-1 text-xs"
                        />
                        <IconAction label={`Delete plant ${i + 1} \u2014 ${plantLabel}`} onClick={() => removePlant(plant.id)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </IconAction>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-1.5">
                        <Input
                          value={plant.count}
                          onChange={(e) => patchPlant(plant.id, { count: e.target.value.slice(0, 24) })}
                          placeholder="count &mdash; how many you plan"
                          inputMode="numeric"
                          maxLength={24}
                          aria-label={`Count for ${plantLabel}`}
                          className={cn('min-w-0 font-mono text-xs tabular-nums', countWritten && 'border-amber-500/60')}
                        />
                        <Input
                          value={plant.spacing}
                          onChange={(e) => patchPlant(plant.id, { spacing: e.target.value.slice(0, 24) })}
                          placeholder="spacing, cm"
                          inputMode="numeric"
                          maxLength={24}
                          aria-label={`Spacing in centimeters for ${plantLabel}`}
                          className={cn('min-w-0 font-mono text-xs tabular-nums', spacingWritten && 'border-amber-500/60')}
                        />
                      </div>
                      <div className="mt-2">
                        <MonthChipRow label="Sow months" months={plant.sowMonths} onToggle={(m) => toggleMonth(plant.id, 'sowMonths', m)} plantLabel={plantLabel} />
                      </div>
                      <div className="mt-2">
                        <MonthChipRow label="Harvest months" months={plant.harvestMonths} onToggle={(m) => toggleMonth(plant.id, 'harvestMonths', m)} plantLabel={plantLabel} />
                      </div>
                      {pm && (
                        <p className="mt-2 text-xs tabular-nums text-muted-foreground">
                          In &ldquo;{bedLabel}&rdquo;:{' '}
                          {pm.fits !== null
                            ? `fits ~${pm.fits} by spacing (${fmtNum(bedViewById.get(plant.bedId)?.area ?? 0)} m\u00B2 at ${pm.spacing} cm)`
                            : 'no fits number \u2014 it needs the bed\u2019s width, length and a spacing that parse'}
                        </p>
                      )}
                      {dupInBed && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{plant.name.trim()}&rdquo; is also another plant&rsquo;s name in this bed &mdash; counted, never blocked.
                        </p>
                      )}
                      {countWritten && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{plant.count.trim()}&rdquo; kept as written &mdash; never counted in arithmetic
                        </p>
                      )}
                      {spacingWritten && (
                        <p className="mt-1 text-xs text-amber-600" aria-live="polite">
                          &ldquo;{plant.spacing.trim()}&rdquo; kept as written &mdash; no fits number is claimed from it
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
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The sheet preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="garden-bed-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} data-testid="garden-bed-sheet" dangerouslySetInnerHTML={{ __html: docBody }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Sprout className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No garden yet. Add a bed on the left, or load the sample garden.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes &mdash; the beds with their dims lines, every plant&rsquo;s row, the sowing calendar, the
              companion flags and the pairings table.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="garden-bed-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the garden
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, every bed&rsquo;s plants with the fits arithmetic, the sowing calendar, the companion
              flags, the pairings table, and a footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="garden-bed-json">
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
              The JSON is the full persisted shape &mdash; title, footer, beds, plants, month chips. Import validates the whole document first and refuses by
              name (&ldquo;import refused: bed 3 has no name&rdquo;) rather than half-apply.
            </p>
            {fileInput}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="garden-bed-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the garden
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The whole sheet on A4 landscape &mdash; the twelve-month strips need the width; the browser&rsquo;s own dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Meal Plan Studio plans the week&rsquo;s food after it is grown; Floor Plan Studio draws a room at real scale; Event Planner holds
        one event &mdash; nothing planned a season of growing, so this does. This page is arithmetic, never gardening advice: the fits numbers are floor
        arithmetic over what you typed, the pairings are a fixed folklore table, and what to plant, where and when is the gardener&rsquo;s call. Nothing
        here touches the network: the garden is built, counted, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the beds, the plants and their months are built, counted, exported and printed locally, and the only thing stored is the garden itself in this browser under one localStorage key." />

      {/* Print-only: the whole sheet, laid out from the same renderer output
          as the preview and the export — A4 landscape, twelve-month strips
          need the width. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent && <div dangerouslySetInnerHTML={{ __html: docBody }} />}
      </div>
    </div>
  )
}
