'use client'

// Label Sheet Studio — many small labels laid out on printable A4 pages:
// a sheet title ("the pantry shelves"), an optional footer contact line
// carried onto the export, and up to 120 label rows, each with a big
// free-text line 1, an optional small line 2, and two per-label toggles
// (show line 2, show a code). Where the code toggle is on, that label
// carries one scannable code — QR or Code 128, encoding line 1 exactly as
// typed — generated lazily by the libraries shipped with the page and
// cached in component state keyed by label id, text and kind; the SVG
// strings are never stored or exported as images, they regenerate from
// your text. An empty line 1 with a code on is flagged amber ("nothing to
// encode") and prints an honest empty frame — never a placeholder graphic.
// Three fixed grids: small (8 × 5, 40 cells a page), medium (5 × 3, 15)
// and large (3 × 2, 6); the live preview draws page 1 of the chosen grid
// with a page count, and the export and printout spill onto as many pages
// as the labels need, in row order — empty cells print as empty frames.
// Bulk add takes one label per line, " | " splitting line 1 from line 2,
// and lines past the 120 cap are refused and counted in the toast.
// Deleting a label is one step and the toast says what went. One renderer
// builds the sheet as an HTML string that feeds both the zero-JavaScript
// standalone export and the print pages (A4 portrait, page breaks,
// break-inside avoided per cell), so the sheet you look at is the sheet
// you cut. Storage is this browser only, under one localStorage key
// (kontivo-label-sheet-v1); nothing uploads, nothing syncs. The page says
// plainly what it is not: labels print exactly what you wrote — no
// templates are fetched, no barcode registry is consulted. QR Studio
// makes one code at a time, Barcode Studio makes one barcode, Sticker
// Sheet composes image stickers — nothing put codes and captions onto
// print sheets; this one does.

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronUp, Copy, Download, LayoutGrid, Plus, Printer, QrCode, Repeat, Tags, Trash2, TriangleAlert, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

/** Which machine-readable code a label carries. Both encode line 1. */
type CodeKind = 'qr' | 'code128'

/** The three fixed grids. Cells per A4 page are the product, never guessed. */
type SheetLayout = 'small' | 'medium' | 'large'

/** One label row: the big line, the small line, and the two toggles. The
 *  code's SVG is NOT stored — it is derived state, regenerated from line 1
 *  whenever the sheet loads or the text changes. */
interface LabelRow {
  id: string
  /** The big line — and the exact payload a code encodes when shown. */
  line1: string
  /** The small line — printed only when showLine2 is on. */
  line2: string
  showLine2: boolean
  showCode: boolean
  codeKind: CodeKind
}

/** The whole persisted sheet under one localStorage key. Code SVGs are
 *  never in here — they are regenerated, never archived. */
interface LabelSheetStore {
  title: string
  footer: string
  layout: SheetLayout
  labels: LabelRow[]
}

/** One generated code in the in-memory cache, keyed "id::kind::text".
 *  A failure caches its honest reason so a broken code is never retried
 *  in a loop — the flag names it and an edit to the text tries again. */
type CodeEntry = { ok: true; svg: string } | { ok: false; reason: string }

/** One amber flag: which label, and what is wrong. Flags are counted,
 *  never blocking — the sheet still exports and prints. */
interface SheetFlag {
  labelIndex: number
  reason: string
}

/** Everything the renderer needs, as one plain object. */
interface SheetArgs {
  title: string
  footer: string
  layout: SheetLayout
  labels: LabelRow[]
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-label-sheet-v1'
const MAX_LABELS = 120
const DEFAULT_LAYOUT: SheetLayout = 'medium'

const LAYOUTS: Record<SheetLayout, { name: string; detail: string; cols: number; rows: number }> = {
  small: { name: 'Small', detail: '8 \u00d7 5, 40 cells a page', cols: 8, rows: 5 },
  medium: { name: 'Medium', detail: '5 \u00d7 3, 15 cells a page', cols: 5, rows: 3 },
  large: { name: 'Large', detail: '3 \u00d7 2, 6 cells a page', cols: 3, rows: 2 },
}
const LAYOUT_ORDER: readonly SheetLayout[] = ['small', 'medium', 'large']

// The sheet's fixed look: ink on white paper, one green accent for the
// title rule, a dashed frame per cell as the cut guide. The export and
// the printout wear it; the live preview wears it too, scaled down.
const LS_TEXT = '#241c11'
const LS_MUTED = '#6f6455'
const LS_ACCENT = '#33604a'
const LS_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PRINT_ROOT = 'label-sheet-print-root'

const SELECT_CLS = 'min-h-11 sm:h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

// The live preview is smaller than print, so its type is smaller too —
// proportional to the layout chosen, never a fake of the print sizes.
const PREVIEW_CELL: Record<SheetLayout, { line1: string; line2: string; code: number }> = {
  small: { line1: 'font-bold text-[7px]', line2: 'text-[6px]', code: 16 },
  medium: { line1: 'font-bold text-[11px]', line2: 'text-[8px]', code: 26 },
  large: { line1: 'font-bold text-[17px]', line2: 'text-[11px]', code: 54 },
}

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes.
 *  Every user-typed string passes through this before it reaches the
 *  export document — no exceptions. (The code SVGs do not need it: the QR
 *  modules are geometry, and JsBarcode's value text is escaped by the DOM
 *  serializer when outerHTML is taken.) */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** The cache key for one label's code: id, kind and the exact text encoded.
 *  Ids are validated to hold no colons, so the first "::" split is safe. */
function codeKey(id: string, kind: CodeKind, text: string): string {
  return `${id}::${kind}::${text}`
}

/** Pages needed for a label count on a layout: at least one, because a
 *  sheet of empty frames is still a sheet. */
function pageCount(layout: SheetLayout, labelCount: number): number {
  const cells = LAYOUTS[layout].cols * LAYOUTS[layout].rows
  return Math.max(1, Math.ceil(labelCount / cells))
}

/** One pasted bulk line becomes one label: " | " splits the big line from
 *  the small one, once, at the first separator — the rest stays line 2. */
function labelFromLine(line: string): LabelRow {
  const sep = line.indexOf(' | ')
  const line1 = (sep >= 0 ? line.slice(0, sep) : line).trim().slice(0, 60)
  const line2 = (sep >= 0 ? line.slice(sep + 3) : '').trim().slice(0, 80)
  return { id: mkId(), line1, line2, showLine2: line2 !== '', showCode: false, codeKind: 'qr' }
}

// ---------- code generation: lazy, async, cached as inline SVG strings ----------

type JsBarcodeFn = (
  element: SVGSVGElement,
  text: string,
  options: Record<string, unknown>,
) => void

/** One QR code as an SVG STRING, from the installed `qrcode` package (its
 *  own chunk, loaded on first use). The string embeds straight into the
 *  sheet markup, so the export and the printout carry every code with no
 *  script and no canvas. */
async function renderQrSvg(text: string): Promise<string> {
  const { default: QRLib } = await import('qrcode')
  return QRLib.toString(text, { type: 'svg', margin: 2, width: 240, errorCorrectionLevel: 'M' })
}

/** One Code 128 barcode as an SVG STRING, from the installed `jsbarcode`
 *  package: render into a detached SVG element (it throws on text outside
 *  the alphabet — the caller catches), then take its outerHTML, which the
 *  DOM serializer has already escaped. */
async function renderCode128Svg(text: string): Promise<string> {
  const mod = await import('jsbarcode')
  const JsBarcode = mod.default as unknown as JsBarcodeFn
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  JsBarcode(svg, text, {
    format: 'CODE128',
    width: 2,
    height: 60,
    displayValue: true,
    fontSize: 14,
    fontOptions: 'monospace',
    margin: 8,
    lineColor: LS_TEXT,
    background: 'transparent',
  })
  return svg.outerHTML
}

// ---------- the renderer: one renderer, every consumer ----------
// lsCss(), cellMarkup(), sheetPages() and buildSheetDocument() are the
// single source for what this sheet is. The standalone export and the
// print pages both render their output, so the sheet cannot drift between
// the file you download and the pages you print. (The live preview is
// React — it must not inject a full document — but it drinks from the same
// label state and the same cache, cell for cell.)

function lsCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;color:${LS_TEXT};font-family:${SANS_STACK};line-height:1.4}`,
    `${prefix}.ls-page{box-sizing:border-box;width:190mm;height:277mm;background:#ffffff;display:flex;flex-direction:column;gap:2mm;margin:0 auto 8mm;border:1px solid ${LS_EDGE}}`,
    `${prefix}.ls-head{display:flex;align-items:baseline;justify-content:space-between;gap:4mm;border-bottom:2px solid ${LS_ACCENT};padding-bottom:2mm}`,
    `${prefix}.ls-title{margin:0;font-size:13pt;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.ls-page-note{margin:0;font-size:6.5pt;color:${LS_MUTED};text-align:right}`,
    `${prefix}.ls-grid{flex:1;min-height:0;display:grid;gap:3mm}`,
    `${prefix}.g-small{grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(5,minmax(0,1fr))}`,
    `${prefix}.g-medium{grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr))}`,
    `${prefix}.g-large{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))}`,
    `${prefix}.ls-cell{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1mm;text-align:center;border:1px dashed rgba(36,28,17,.3);border-radius:1.5mm;padding:1.5mm;overflow:hidden;break-inside:avoid;page-break-inside:avoid}`,
    `${prefix}.ls-line1{margin:0;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.g-small .ls-line1{font-size:7pt}`,
    `${prefix}.g-medium .ls-line1{font-size:11pt}`,
    `${prefix}.g-large .ls-line1{font-size:17pt}`,
    `${prefix}.ls-line2{margin:0;color:${LS_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.g-small .ls-line2{font-size:5.5pt}`,
    `${prefix}.g-medium .ls-line2{font-size:7.5pt}`,
    `${prefix}.g-large .ls-line2{font-size:11pt}`,
    `${prefix}.ls-code{min-width:0;display:flex;align-items:center;justify-content:center}`,
    `${prefix}.g-small .ls-code{height:9mm;flex:none}`,
    `${prefix}.g-medium .ls-code{height:15mm;flex:none}`,
    `${prefix}.g-large .ls-code{height:30mm;flex:none}`,
    `${prefix}.ls-code svg{max-width:100%;max-height:100%;display:block}`,
    `${prefix}.ls-foot{margin:0;border-top:1px solid ${LS_EDGE};padding-top:2mm;font-size:8pt;color:${LS_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.ls-doc-foot{margin-top:6mm;padding-top:4mm;border-top:1px solid ${LS_EDGE};display:flex;justify-content:space-between;gap:8mm;flex-wrap:wrap;font-size:8.5pt;color:${LS_MUTED}}`,
  ].join('\n')
}

/** One label cell as HTML. The dashed frame IS the honest cell: an empty
 *  label (or a code with nothing to encode, or a code still generating,
 *  or a code that failed) prints an empty frame — never a placeholder
 *  graphic, never invented content. */
function cellMarkup(label: LabelRow, cache: Record<string, CodeEntry>): string {
  const parts: string[] = []
  const line1 = label.line1.trim()
  if (line1 !== '') parts.push(`<p class="ls-line1">${escapeHtml(line1)}</p>`)
  const line2 = label.line2.trim()
  if (label.showLine2 && line2 !== '') parts.push(`<p class="ls-line2">${escapeHtml(line2)}</p>`)
  if (label.showCode && line1 !== '') {
    const entry = cache[codeKey(label.id, label.codeKind, line1)]
    if (entry !== undefined && entry.ok) parts.push(`<div class="ls-code">${entry.svg}</div>`)
  }
  return `<div class="ls-cell">${parts.join('')}</div>`
}

/** The sheet as a list of A4 page divs, in row order: the title strip and
 *  the page count on page 1, the footer contact under the last page's
 *  grid, and enough empty frames to finish every grid. */
function sheetPages(args: SheetArgs, cache: Record<string, CodeEntry>): string[] {
  const L = LAYOUTS[args.layout]
  const cellsPerPage = L.cols * L.rows
  const pages = Math.max(1, Math.ceil(args.labels.length / cellsPerPage))
  const out: string[] = []
  for (let p = 0; p < pages; p++) {
    const slice = args.labels.slice(p * cellsPerPage, (p + 1) * cellsPerPage)
    const cells: string[] = []
    for (let i = 0; i < cellsPerPage; i++) {
      const label = slice[i]
      cells.push(label !== undefined ? cellMarkup(label, cache) : '<div class="ls-cell"></div>')
    }
    const head =
      p === 0 && args.title.trim() !== ''
        ? `<header class="ls-head"><h1 class="ls-title">${escapeHtml(args.title.trim())}</h1><p class="ls-page-note">page ${p + 1} of ${pages}</p></header>`
        : `<p class="ls-page-note">page ${p + 1} of ${pages}</p>`
    const foot =
      p === pages - 1 && args.footer.trim() !== ''
        ? `<p class="ls-foot">${escapeHtml(args.footer.trim())}</p>`
        : ''
    out.push(`<div class="ls-page">${head}<div class="ls-grid g-${args.layout}">${cells.join('')}</div>${foot}</div>`)
  }
  return out
}

// The standalone document: doctype, inline stylesheet, the pages, and zero
// JavaScript — every code rides inside as an inline SVG. Its own print
// block turns the browser's dialog into the same A4 pages the tool prints.
function buildSheetDocument(args: SheetArgs, cache: Record<string, CodeEntry>): string {
  const docTitle = escapeHtml(args.title.trim() || 'Label sheet')
  const pages = sheetPages(args, cache).join('\n')
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${docTitle}</title><style>`,
    'html{overflow-x:auto}',
    'body{margin:0;background:#efe9dc;display:flex;justify-content:center;padding:16px 8px}',
    '.ls-root{width:190mm}',
    lsCss('.ls-root', '.ls-root '),
    [
      '@media print{',
      'body{background:#ffffff;padding:0;display:block}',
      '.ls-root{width:auto}',
      '.ls-page{margin:0;border:none;width:auto;page-break-after:always;break-after:page}',
      // last-of-type, not last-child: the doc footer (a <footer>) follows the
      // pages, and a trailing break-after on the final page would print a
      // blank sheet.
      '.ls-page:last-of-type{page-break-after:auto}',
      '.ls-doc-foot{display:none}',
      '}',
      '@page{size:A4 portrait;margin:10mm}',
    ].join('\n'),
    '</style></head><body><div class="ls-root">',
    pages,
    '<footer class="ls-doc-foot"><span>Built with ShareOnWeb&#8217;s Label Sheet Studio</span><span>This file carries no JavaScript \u2014 every code is an inline SVG.</span></footer>',
    '</div></body></html>',
  ].join('\n')
}

// ---------- scoped styles ----------

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the same pages the
// export writes. A4 PORTRAIT on purpose: label sheets stack, they do not
// need landscape width.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.ls-print-page{page-break-after:always}',
  '.ls-print-page:last-child{page-break-after:auto}',
  `#${PRINT_ROOT} .ls-page{margin:0;border:none;width:auto}`,
  '}',
  '@page{size:A4 portrait;margin:10mm}',
  lsCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// The preview's code slots: the generated SVGs arrive with fixed pixel
// sizes, so one small rule keeps them inside whatever slot they sit in —
// preview and print root alike.
const PREVIEW_CSS = [
  '.ls-code{min-width:0}',
  '.ls-code svg{max-width:100%;max-height:100%;display:block;margin:0 auto}',
].join('\n')

const TOOL_CSS = `${PREVIEW_CSS}\n${PRINT_CSS}`

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, clamp the counts to their caps. A wrong shape keeps
 *  the defaults silently — a label whose fields are wrong types, whose id
 *  is unusable or duplicated is dropped, the rest of the sheet stays. */
function loadStored(): LabelSheetStore | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const layout = typeof e.layout === 'string' && (LAYOUT_ORDER as readonly string[]).includes(e.layout) ? (e.layout as SheetLayout) : DEFAULT_LAYOUT
    const seenIds = new Set<string>()
    const labels: LabelRow[] = (Array.isArray(e.labels) ? e.labels : [])
      .filter((l): l is Record<string, unknown> => typeof l === 'object' && l !== null && !Array.isArray(l))
      .slice(0, MAX_LABELS)
      .map((l, i) => {
        const rawId = typeof l.id === 'string' && /^[\w-]+$/.test(l.id) ? l.id : ''
        const id = rawId !== '' && !seenIds.has(rawId) ? rawId : `${mkId()}-${i}`
        seenIds.add(id)
        return {
          id,
          line1: str(l.line1).slice(0, 60),
          line2: str(l.line2).slice(0, 80),
          showLine2: l.showLine2 === true,
          showCode: l.showCode === true,
          codeKind: l.codeKind === 'code128' ? 'code128' : 'qr',
        }
      })
    return {
      title: str(e.title).slice(0, 80),
      footer: str(e.footer).slice(0, 160),
      layout,
      labels,
    }
  } catch {
    return null
  }
}

// ---------- JSON import: validate everything, then apply, or refuse by name ----------

type ImportResult = { ok: true; store: LabelSheetStore } | { ok: false; defect: string }

/**
 * The whole shape is checked before anything applies: title, footer,
 * layout, every label, every toggle. The first defect refuses the file —
 * the defect is named precisely enough to fix ("label 5 has no line 1
 * text"), and nothing is applied half-way.
 */
function validateImport(raw: unknown): ImportResult {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, defect: 'the file has no label sheet at the top \u2014 it is not an object' }
  }
  const e = raw as Record<string, unknown>
  if (typeof e.title !== 'string') return { ok: false, defect: 'title is missing or not text' }
  if (typeof e.footer !== 'string') return { ok: false, defect: 'footer is missing or not text' }
  if (typeof e.layout !== 'string' || !(LAYOUT_ORDER as readonly string[]).includes(e.layout)) {
    return { ok: false, defect: `layout ${JSON.stringify(e.layout ?? null)} is not one of small, medium, large` }
  }
  if (!Array.isArray(e.labels)) return { ok: false, defect: 'labels is missing or not a list' }
  if (e.labels.length > MAX_LABELS) {
    return { ok: false, defect: `${e.labels.length} labels \u2014 the cap is ${MAX_LABELS}` }
  }
  const seenIds = new Set<string>()
  const labels: LabelRow[] = []
  for (let i = 0; i < e.labels.length; i++) {
    const l = e.labels[i]
    if (typeof l !== 'object' || l === null || Array.isArray(l)) {
      return { ok: false, defect: `label ${i + 1} is not an object` }
    }
    const r = l as Record<string, unknown>
    const id = typeof r.id === 'string' ? r.id.trim() : ''
    if (!/^[\w-]+$/.test(id)) {
      return { ok: false, defect: `label ${i + 1} has no usable id (ids keep to letters, numbers, dashes and underscores)` }
    }
    if (seenIds.has(id)) return { ok: false, defect: `label id "${id}" appears twice` }
    if (typeof r.line1 !== 'string') return { ok: false, defect: `label ${i + 1} has no line 1 text` }
    if (typeof r.line2 !== 'string') return { ok: false, defect: `label ${i + 1} has no line 2 text` }
    if (typeof r.showLine2 !== 'boolean') return { ok: false, defect: `label ${i + 1}'s show-line-2 toggle is not on or off` }
    if (typeof r.showCode !== 'boolean') return { ok: false, defect: `label ${i + 1}'s show-code toggle is not on or off` }
    if (r.codeKind !== 'qr' && r.codeKind !== 'code128') {
      return { ok: false, defect: `label ${i + 1}'s code kind is neither "qr" nor "code128"` }
    }
    seenIds.add(id)
    labels.push({
      id,
      line1: r.line1.slice(0, 60),
      line2: r.line2.slice(0, 80),
      showLine2: r.showLine2,
      showCode: r.showCode,
      codeKind: r.codeKind,
    })
  }
  return {
    ok: true,
    store: {
      title: e.title.slice(0, 80),
      footer: e.footer.slice(0, 160),
      layout: e.layout as SheetLayout,
      labels,
    },
  }
}

// ---------- the sample ----------

// A real pantry/storage session on the medium grid: twelve labels so page
// 1 visibly fills (three empty frames left over), five codes turned on —
// two Code 128 and three QR — so both kinds demonstrably render, and a
// footer contact line carried onto the export.
function sampleStore(): LabelSheetStore {
  const labels: LabelRow[] = [
    { id: 'ls-sample-01', line1: 'Basement', line2: 'winter boxes', showLine2: true, showCode: true, codeKind: 'code128' },
    { id: 'ls-sample-02', line1: 'Loft', line2: 'photos, glass first', showLine2: true, showCode: true, codeKind: 'qr' },
    { id: 'ls-sample-03', line1: 'Pantry', line2: 'grains and flour', showLine2: true, showCode: false, codeKind: 'qr' },
    { id: 'ls-sample-04', line1: 'Pantry', line2: 'jars, preserves', showLine2: true, showCode: true, codeKind: 'qr' },
    { id: 'ls-sample-05', line1: 'Coat closet', line2: 'winter gear', showLine2: true, showCode: false, codeKind: 'qr' },
    { id: 'ls-sample-06', line1: 'Utility', line2: 'tools and tape', showLine2: true, showCode: false, codeKind: 'qr' },
    { id: 'ls-sample-07', line1: 'Kitchen', line2: 'spare utensils', showLine2: true, showCode: true, codeKind: 'code128' },
    { id: 'ls-sample-08', line1: 'Office', line2: 'cables and chargers', showLine2: true, showCode: false, codeKind: 'qr' },
    { id: 'ls-sample-09', line1: 'Garage', line2: 'camping gear', showLine2: true, showCode: true, codeKind: 'qr' },
    { id: 'ls-sample-10', line1: 'Bedroom', line2: 'spare bedding', showLine2: true, showCode: false, codeKind: 'qr' },
    { id: 'ls-sample-11', line1: 'Bathroom', line2: 'supplies, refills', showLine2: true, showCode: false, codeKind: 'qr' },
    { id: 'ls-sample-12', line1: 'Hallway', line2: 'shoe boxes', showLine2: true, showCode: false, codeKind: 'qr' },
  ]
  return {
    title: 'the pantry shelves',
    footer: 'Moved a box? Say so: storage@example.com',
    layout: 'medium',
    labels,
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
      {hint ? <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function ToggleChip({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'h-11 shrink-0 gap-1.5 px-2.5 text-xs sm:h-8',
        active ? 'bg-primary text-primary-foreground hover:bg-primary' : 'text-muted-foreground',
      )}
    >
      {children}
    </Button>
  )
}

/** One cell of the live preview, cell for cell with cellMarkup(): same
 *  trims, same toggles, same cache lookups — only the framing is React. */
function PreviewCell({ label, layout, cache }: { label: LabelRow; layout: SheetLayout; cache: Record<string, CodeEntry> }) {
  const size = PREVIEW_CELL[layout]
  const line1 = label.line1.trim()
  const line2 = label.line2.trim()
  const entry = label.showCode && line1 !== '' ? cache[codeKey(label.id, label.codeKind, line1)] : undefined
  return (
    <div className="flex min-h-0 min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-sm border border-dashed border-[#241c11]/30 p-1 text-center">
      {line1 !== '' && <p className={cn('min-w-0 leading-tight', size.line1)}>{line1}</p>}
      {label.showLine2 && line2 !== '' && <p className={cn('min-w-0 leading-tight', size.line2)}>{line2}</p>}
      {entry?.ok && <div className="ls-code w-full" style={{ height: size.code }} dangerouslySetInnerHTML={{ __html: entry.svg }} />}
    </div>
  )
}

/** Page 1 of the chosen grid, drawn from the same label state the renderer
 *  consumes: title strip, the fixed grid with empty frames, footer line. */
function PreviewPage({ title, footer, layout, labels, cache }: { title: string; footer: string; layout: SheetLayout; labels: LabelRow[]; cache: Record<string, CodeEntry> }) {
  const L = LAYOUTS[layout]
  const cellsPerPage = L.cols * L.rows
  const shown = labels.slice(0, cellsPerPage)
  const cells: ReactNode[] = []
  for (let i = 0; i < cellsPerPage; i++) {
    const label = shown[i]
    cells.push(
      label !== undefined ? (
        <PreviewCell key={label.id} label={label} layout={layout} cache={cache} />
      ) : (
        <div key={`empty-${i}`} className="min-h-0 min-w-0 rounded-sm border border-dashed border-[#241c11]/30" />
      ),
    )
  }
  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col gap-1.5 rounded-md border bg-white p-3" style={{ aspectRatio: '210 / 297' }}>
      {title.trim() !== '' ? (
        <div className="flex items-baseline justify-between gap-2 border-b-2 pb-1" style={{ borderColor: LS_ACCENT }}>
          <p className="truncate text-[11px] font-bold leading-tight">{title.trim()}</p>
        </div>
      ) : null}
      <div className="grid min-h-0 flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${L.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${L.rows}, minmax(0, 1fr))` }}>
        {cells}
      </div>
      {footer.trim() !== '' && <p className="border-t pt-1 text-[7px] leading-tight text-[#6f6455]">{footer.trim()}</p>}
    </div>
  )
}

// ---------- the tool ----------

export function LabelSheetTool() {
  // Empty everything on both server and client for the first render; the
  // stored sheet arrives after mount. Reading storage in the state
  // initializer would render a different first paint on each side, so it
  // doesn't happen here — and the sheet is never less than whole.
  const [title, setTitle] = useState('')
  const [footer, setFooter] = useState('')
  const [layout, setLayout] = useState<SheetLayout>(DEFAULT_LAYOUT)
  const [labels, setLabels] = useState<LabelRow[]>([])
  // The code cache: SVG strings keyed "id::kind::text", generated lazily
  // and never persisted — the store holds only text and toggles.
  const [codeCache, setCodeCache] = useState<Record<string, CodeEntry>>({})
  const generatingRef = useRef<Set<string>>(new Set())
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')
  // Set by Erase everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty sheet.
  const skipSaveRef = useRef(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ title, footer, layout, labels }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [title, footer, layout, labels, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a sheet is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // sheet fills in, and a corrupt key keeps the defaults silently.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setTitle(stored.title)
        setFooter(stored.footer)
        setLayout(stored.layout)
        setLabels(stored.labels)
      } else {
        const sample = sampleStore()
        setTitle(sample.title)
        setFooter(sample.footer)
        setLayout(sample.layout)
        setLabels(sample.labels)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Lazy code generation: for every label with a code on and a line 1 to
  // encode whose SVG is not cached yet, generate from the installed libs
  // and cache by "id::kind::text". A failed generation caches its reason,
  // so nothing retries in a loop — editing the text makes a new key. All
  // keys are claimed up front (before the awaits) so a re-run while one
  // generation is in flight never doubles the work.
  useEffect(() => {
    const pending: Array<{ key: string; kind: CodeKind; text: string }> = []
    for (const l of labels) {
      if (!l.showCode) continue
      const text = l.line1.trim()
      if (text === '') continue
      const key = codeKey(l.id, l.codeKind, text)
      if (codeCache[key] !== undefined || generatingRef.current.has(key)) continue
      pending.push({ key, kind: l.codeKind, text })
      generatingRef.current.add(key)
    }
    if (pending.length === 0) return
    void (async () => {
      for (const job of pending) {
        try {
          const svg = job.kind === 'qr' ? await renderQrSvg(job.text) : await renderCode128Svg(job.text)
          setCodeCache((prev) => ({ ...prev, [job.key]: { ok: true, svg } }))
        } catch {
          setCodeCache((prev) => ({
            ...prev,
            [job.key]: {
              ok: false,
              reason: job.kind === 'qr' ? 'the text is too long for one QR code' : 'the text holds characters outside the Code 128 alphabet (ASCII 0\u2013127)',
            },
          }))
        } finally {
          generatingRef.current.delete(job.key)
        }
      }
    })()
  }, [labels, codeCache])

  // Cache housekeeping: drop entries whose label no longer exists (a
  // deleted label, an imported sheet, an erased sheet). A no-op when
  // nothing left — returning prev keeps the effect from re-rendering.
  useEffect(() => {
    setCodeCache((prev) => {
      const ids = new Set(labels.map((l) => l.id))
      const next: Record<string, CodeEntry> = {}
      for (const [k, v] of Object.entries(prev)) {
        if (ids.has(k.split('::')[0])) next[k] = v
      }
      return Object.keys(next).length === Object.keys(prev).length ? prev : next
    })
  }, [labels])

  const pages = pageCount(layout, labels.length)
  const codesOn = labels.reduce((n, l) => (n + (l.showCode ? 1 : 0)), 0)

  // Amber flags, counted, never blocking: a code with nothing to encode,
  // and a code whose text the chosen symbology cannot carry.
  const flags = useMemo<SheetFlag[]>(() => {
    const out: SheetFlag[] = []
    labels.forEach((l, i) => {
      if (!l.showCode) return
      const text = l.line1.trim()
      if (text === '') {
        out.push({ labelIndex: i, reason: 'code is on, but line 1 is empty \u2014 nothing to encode' })
        return
      }
      const entry = codeCache[codeKey(l.id, l.codeKind, text)]
      if (entry !== undefined && !entry.ok) out.push({ labelIndex: i, reason: entry.reason })
    })
    return out
  }, [labels, codeCache])

  const bulkLines = useMemo(() => bulkText.split(/\r?\n/).filter((l) => l.trim() !== '').length, [bulkText])

  const updateLabel = (id: string, patch: Partial<LabelRow>) => setLabels((cur) => cur.map((l) => (l.id === id ? { ...l, ...patch } : l)))

  const addLabel = () => {
    if (labels.length >= MAX_LABELS) {
      toast.error(`${MAX_LABELS} labels is the cap for one sheet \u2014 clear a row to make room`)
      return
    }
    setLabels((cur) => [...cur, { id: mkId(), line1: '', line2: '', showLine2: false, showCode: false, codeKind: 'qr' }])
  }

  // Deleting is one step; the toast says what went.
  const removeLabel = (id: string) => {
    const idx = labels.findIndex((l) => l.id === id)
    if (idx < 0) return
    const label = labels[idx]
    const name = label.line1.trim() !== '' ? `\u201C${label.line1.trim()}\u201D` : `the empty label ${idx + 1}`
    const remaining = labels.length - 1
    setLabels((cur) => cur.filter((l) => l.id !== id))
    toast.info(`${name} removed \u2014 ${remaining} ${remaining === 1 ? 'label' : 'labels'} left on the sheet`)
  }

  const addBulk = () => {
    const lines = bulkText.split(/\r?\n/).map((s) => s.trim()).filter((s) => s !== '')
    if (lines.length === 0) {
      toast.error('Nothing to add \u2014 one label per line')
      return
    }
    const room = Math.max(0, MAX_LABELS - labels.length)
    const take = lines.slice(0, room)
    const refused = lines.length - take.length
    if (take.length > 0) setLabels((cur) => [...cur, ...take.map(labelFromLine)])
    setBulkText('')
    if (refused > 0) {
      toast.error(`${take.length} added, ${refused} refused \u2014 the sheet holds ${MAX_LABELS}`)
    } else {
      toast.success(`${take.length} ${take.length === 1 ? 'label' : 'labels'} added to the sheet`)
    }
  }

  const onLayoutChange = (next: string) => {
    if (next === layout) return
    const key = next as SheetLayout
    setLayout(key)
    const cells = LAYOUTS[key].cols * LAYOUTS[key].rows
    const count = pageCount(key, labels.length)
    toast.info(`The sheet is on the ${LAYOUTS[key].name.toLowerCase()} grid \u2014 ${cells} cells a page, ${count} ${count === 1 ? 'page' : 'pages'} for ${labels.length} ${labels.length === 1 ? 'label' : 'labels'}`)
  }

  const wipeAll = () => {
    const erased = labels.length
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitle('')
    setFooter('')
    setLayout(DEFAULT_LAYOUT)
    setLabels([])
    setCodeCache({})
    generatingRef.current.clear()
    toast.info(`Cleared \u2014 ${erased} ${erased === 1 ? 'label' : 'labels'} erased from this browser`)
  }

  const loadSample = () => {
    const sample = sampleStore()
    setTitle(sample.title)
    setFooter(sample.footer)
    setLayout(sample.layout)
    setLabels(sample.labels)
    setCodeCache({})
    generatingRef.current.clear()
    toast.info('The sample sheet is on the page \u2014 it replaced whatever was here')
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
      toast.error(`import refused: ${res.defect}`)
      return
    }
    setTitle(res.store.title)
    setFooter(res.store.footer)
    setLayout(res.store.layout)
    setLabels(res.store.labels)
    setCodeCache({})
    generatingRef.current.clear()
    toast.success(`Imported \u2014 ${res.store.labels.length} ${res.store.labels.length === 1 ? 'label' : 'labels'} on the ${LAYOUTS[res.store.layout].name.toLowerCase()} grid`)
  }

  // One renderer, two consumers: the print root injects the same pages the
  // export writes, and the export writes the very same functions' output
  // into the standalone document.
  const printPages = useMemo(() => sheetPages({ title, footer, layout, labels }, codeCache), [title, footer, layout, labels, codeCache])
  const exportHtml = useMemo(() => buildSheetDocument({ title, footer, layout, labels }, codeCache), [title, footer, layout, labels, codeCache])

  const downloadHtml = () => {
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'label-sheet.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const downloadJson = () => {
    try {
      const payload: LabelSheetStore = { title, footer, layout, labels }
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), 'label-sheet.json')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  return (
    <div className="space-y-4">
      <style>{TOOL_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-9" onClick={loadSample} data-testid="label-sheet-sample">
            <Repeat className="size-4" aria-hidden="true" /> Load the sample sheet
          </Button>
          <p className="text-xs tabular-nums text-muted-foreground">
            {labels.length} of {MAX_LABELS} labels &middot; {pages} {pages === 1 ? 'page' : 'pages'}
            {codesOn > 0 ? <> &middot; {codesOn} with {codesOn === 1 ? 'a code' : 'codes'}</> : null}
          </p>
        </div>
        {labels.length > 0 && (
          <TwoStepClear
            question={`Erase the label sheet \u2014 ${labels.length} ${labels.length === 1 ? 'label' : 'labels'}?`}
            confirmLabel="Erase"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="label-sheet-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Erase everything</>}
          />
        )}
      </div>

      {/* The live preview — the tool's hero, full width: page 1 of the chosen
          grid, drawn from the same label state and code cache the renderer
          consumes, at preview scale. */}
      <div className="rounded-xl border bg-card p-4" data-testid="label-sheet-preview">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <LayoutGrid className="size-3.5" aria-hidden="true" /> The sheet preview &mdash; page 1 of {pages}
          </p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {LAYOUTS[layout].name} grid &mdash; {LAYOUTS[layout].cols * LAYOUTS[layout].rows} cells a page
          </p>
        </div>
        <div className="mt-3">
          <PreviewPage title={title} footer={footer} layout={layout} labels={labels} cache={codeCache} />
        </div>
        {flags.length > 0 && (
          <div className="mt-3 rounded-lg border border-[#b45309]/40 bg-[#b45309]/5 px-3 py-2 text-xs leading-relaxed text-[#b45309]" aria-live="polite" data-testid="label-sheet-flags">
            <p className="flex items-center gap-1.5 font-semibold">
              <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" /> {flags.length} {flags.length === 1 ? 'flag' : 'flags'} &mdash; counted, never blocking; the sheet still exports and prints.
            </p>
            {flags.map((f) => (
              <p key={`${f.labelIndex}-${f.reason}`}>Label {f.labelIndex + 1} &mdash; {f.reason}.</p>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The preview draws page 1; the export and the printout spill onto as many pages as the labels need, in row order. Empty cells print as empty frames &mdash; honest emptiness, never a placeholder.
        </p>
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. min-w-0 on the columns keeps the
          inputs honest inside the tracks. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="label-sheet-meta">
            <p className="text-xs font-medium text-muted-foreground">The sheet header</p>
            <div className="mt-3 space-y-3">
              <TextField id="ls-f-title" label="Title" value={title} onChange={setTitle} placeholder="the pantry shelves" max={80} />
              <div className="min-w-0">
                <Label htmlFor="ls-f-layout">The grid</Label>
                <select
                  id="ls-f-layout"
                  value={layout}
                  disabled={!loaded}
                  onChange={(e) => onLayoutChange(e.target.value)}
                  aria-label="The grid layout of the sheet"
                  className={cn(SELECT_CLS, 'mt-1.5 w-full')}
                >
                  {LAYOUT_ORDER.map((k) => (
                    <option key={k} value={k}>{LAYOUTS[k].name} &mdash; {LAYOUTS[k].detail}</option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  The grid sets how many cells each A4 page holds: small fits 40, medium 15, large 6. The preview redraws and the page count updates; the export and the printout spill onto as many pages as needed.
                </p>
              </div>
              <TextField id="ls-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s last page." value={footer} onChange={setFooter} placeholder="Moved a box? Say so: storage@example.com" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="label-sheet-labels">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Tags className="size-3.5" aria-hidden="true" /> The labels
              </p>
              <p className="text-xs tabular-nums text-muted-foreground">{labels.length} of {MAX_LABELS}</p>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Line 1 is the big line &mdash; and the exact payload a code encodes, as typed. Line 2 is the small line, toggled per label. A code is QR or Code 128, generated here from line 1 &mdash; nothing is fetched.
            </p>
            {labels.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No labels yet &mdash; add one, add many at once, or load the sample sheet.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {labels.map((l, i) => (
                  <div key={l.id} className="rounded-lg border bg-background p-2" data-testid="label-sheet-row">
                    <div className="flex items-center gap-1.5">
                      <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">{i + 1}</span>
                      <Input
                        value={l.line1}
                        onChange={(e) => updateLabel(l.id, { line1: e.target.value.slice(0, 60) })}
                        placeholder={`Label ${i + 1} \u2014 the big line`}
                        maxLength={60}
                        aria-label={`Line 1 for label ${i + 1}`}
                        className="h-11 min-w-0 flex-1 text-sm sm:h-9"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 text-muted-foreground sm:size-8"
                        aria-label={`Delete label ${i + 1}${l.line1.trim() !== '' ? ` \u2014 ${l.line1.trim()}` : ''}`}
                        onClick={() => removeLabel(l.id)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-7">
                      <Input
                        value={l.line2}
                        onChange={(e) => updateLabel(l.id, { line2: e.target.value.slice(0, 80) })}
                        placeholder="The small line (optional)"
                        maxLength={80}
                        aria-label={`Line 2 for label ${i + 1}`}
                        className="h-11 min-w-0 flex-1 text-xs sm:h-9"
                      />
                      <ToggleChip active={l.showLine2} label={`${l.showLine2 ? 'Hide' : 'Show'} line 2 on label ${i + 1}`} onClick={() => updateLabel(l.id, { showLine2: !l.showLine2 })}>
                        line 2
                      </ToggleChip>
                      <ToggleChip active={l.showCode} label={`${l.showCode ? 'Hide' : 'Show'} the code on label ${i + 1}`} onClick={() => updateLabel(l.id, { showCode: !l.showCode })}>
                        <QrCode className="size-3.5" aria-hidden="true" /> code
                      </ToggleChip>
                      {l.showCode && (
                        <select
                          value={l.codeKind}
                          onChange={(e) => updateLabel(l.id, { codeKind: e.target.value as CodeKind })}
                          aria-label={`Code kind for label ${i + 1}`}
                          className={cn(SELECT_CLS, 'shrink-0')}
                        >
                          <option value="qr">QR</option>
                          <option value="code128">Code 128</option>
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" className="h-11 gap-1.5 px-2.5 text-xs sm:h-8" onClick={addLabel} aria-label="Add a label" data-testid="label-sheet-add">
                <Plus className="size-4" aria-hidden="true" /> Add a label
              </Button>
            </div>
            <div className="mt-3 border-t pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 gap-1.5 px-2.5 text-xs sm:h-8"
                onClick={() => setBulkOpen((o) => !o)}
                aria-expanded={bulkOpen}
                data-testid="label-sheet-bulk-toggle"
              >
                {bulkOpen ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />} Add many at once
              </Button>
              {bulkOpen && (
                <div className="mt-2 space-y-2">
                  <Label htmlFor="ls-bulk">One label per line &mdash; &ldquo; | &rdquo; splits the big line from the small one</Label>
                  <Textarea
                    id="ls-bulk"
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value.slice(0, 4000))}
                    placeholder={'Basement | winter boxes\nLoft | photos, glass first\nKitchen | spare utensils'}
                    aria-label="Bulk labels, one label per line"
                    className="min-h-24 text-xs"
                    data-testid="label-sheet-bulk-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 gap-1.5 px-2.5 text-xs sm:h-8"
                    onClick={addBulk}
                    disabled={bulkText.trim() === ''}
                    data-testid="label-sheet-bulk-add"
                  >
                    <Plus className="size-4" aria-hidden="true" /> Add {bulkLines} {bulkLines === 1 ? 'line' : 'lines'} as labels
                  </Button>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Lines beyond the {MAX_LABELS}-label cap are refused and counted in the toast.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="label-sheet-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml}>
                <Download className="size-4" aria-hidden="true" /> Download the sheet
              </Button>
              <Button type="button" variant="outline" onClick={() => void copyHtml()} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the title strip, every A4 page of the grid, the footer contact &mdash; and every code embedded as an inline SVG, so the file carries no script and still scans, opened straight from disk.
            </p>
            <div className="mt-4 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">The whole sheet as JSON</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={downloadJson}>
                  <Download className="size-4" aria-hidden="true" /> Download the JSON
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="size-4" aria-hidden="true" /> Import a JSON
                </Button>
                <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" aria-label="Import a label sheet JSON file" onChange={(e) => void onImportFile(e)} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                The JSON carries the title, the footer, the grid and the labels &mdash; no code images; they regenerate from line 1. Import validates the whole shape first &mdash; a defect refuses the file by name, and nothing is applied half-way.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="label-sheet-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print the sheet
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The same pages, straight to the browser&rsquo;s own dialog: A4 portrait, the grid spilling onto as many pages as the labels need in row order, each cell kept whole across page breaks.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: labels print exactly what you wrote &mdash; no templates are fetched, no barcode registry is consulted, and a code is built only from the line 1 you typed, here, with the libraries shipped in the page. QR Studio makes one code at a time; Barcode Studio makes one barcode; Sticker Sheet composes image stickers &mdash; nothing put codes and captions onto print sheets, so this does. Nothing here touches the network: the sheet is built, exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything stays in this browser: the title, the footer, the grid and every label are built, exported and printed locally, and the only thing stored is the sheet itself under one localStorage key here. The code images are never stored — they regenerate from your text." />

      {/* Print-only: the sheet pages, laid out from the same renderer output
          as the export — A4 portrait, one page div per printed page. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {printPages.map((page, i) => (
          <div key={i} className="ls-print-page" dangerouslySetInnerHTML={{ __html: page }} />
        ))}
      </div>
    </div>
  )
}
