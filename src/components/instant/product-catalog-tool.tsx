'use client'

// Product Catalog Builder — lay out a whole product line on pages a buyer can
// flip through: a header band with the brand and tagline in the accent color,
// an index of categories with anchor links, and item cards in a responsive
// grid — image or honest empty frame, name, price with your currency symbol,
// category chip, description, spec lines. One renderer draws the catalog and
// feeds every consumer — the live preview, the standalone HTML export with
// zero JavaScript, and the print pages — so the catalog you look at is the
// catalog you get. Images are linked from public hosts, never uploaded, and
// must be https; items without one get an empty frame, never a placeholder
// photo. Storage is this browser only, under one localStorage key; nothing
// uploads, nothing syncs. The neighbors are named: Invoice, Quotation, Receipt
// and Purchase Order are single-paperwork documents, Landing Page Builder
// sells one product on one page, Inventory Manager tracks stock levels in
// tables, Poster Studio designs one image, and Newsletter Builder builds the
// email issue — this one lays out the whole line.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  LayoutGrid,
  Package,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface CatalogMeta {
  brandName: string
  tagline: string
  /** The symbol only — "$", "€", "₹", "US$" — never a code like USD. */
  currency: string
  accent: string
  footerContact: string
}

/** One spec line: a label and a value, the pair a buyer asks about. */
interface SpecLine {
  label: string
  value: string
}

/** One product: the card is built entirely from these fields. */
interface CatalogItem {
  id: string
  name: string
  /** Kept as typed; parsePrice() is the gate for every render and the total. */
  price: string
  category: string
  description: string
  imageUrl: string
  imageAlt: string
  specs: SpecLine[]
}

/** The accent and currency travel together through the renderer. */
interface CatalogTheme {
  accent: string
  currency: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-product-catalog-v1'
const MAX_ITEMS = 36
const MAX_NAME = 120
const MAX_DESC = 500
const MAX_SPECS = 6
const MAX_SPEC_LABEL = 60
const MAX_SPEC_VALUE = 120
const MAX_CATEGORY = 60
const MAX_PRICE_LEN = 16
const MAX_URL = 600
const MAX_ALT = 200
const MAX_BRAND = 80
const MAX_TAGLINE = 140
const MAX_CONTACT = 160
const MAX_CURRENCY = 4

// Six accents, the house warmth, plus a validated hex — blue is left out on
// purpose, the same call the newsletter page made.
const ACCENTS: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Amber', hex: '#b45309' },
  { name: 'Forest', hex: '#3f6212' },
  { name: 'Plum', hex: '#86198f' },
  { name: 'Crimson', hex: '#9f1239' },
  { name: 'Ink', hex: '#292524' },
  { name: 'Teal', hex: '#0f766e' },
]
const DEFAULT_ACCENT = ACCENTS[0].hex

// The catalog's fixed look: warm paper, ink text, one accent the seller
// chooses — the export is the same paper world, so what you look at is what
// a buyer gets.
const CATALOG_BG = '#fbf9f3'
const CATALOG_TEXT = '#211a12'
const CATALOG_SOFT = '#4a4237'
const CATALOG_MUTED = '#6f6455'
const CATALOG_RULE = 'rgba(33,26,18,.14)'
const SANS_STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

const PREVIEW_ROOT = 'catalog-preview-scope'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'catalog-print-root'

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

/** A validated https URL, or null. The page refuses anything else with the
 *  reason named where you type: http images break on modern hosts, and
 *  javascript: URLs are not images at all. */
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

/** Validated hex or null — six digits, with or without the leading hash. */
function hexColor(raw: string): string | null {
  const t = raw.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(t)) return t.toLowerCase()
  if (/^[0-9a-fA-F]{6}$/.test(t)) return `#${t.toLowerCase()}`
  return null
}

/** "#rrggbb" → "r,g,b" for a rgba() tint. Only ever fed hexColor() output. */
function hexToRgb(hex: string): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex)
  if (!m) return '111,100,85'
  const n = parseInt(m[1], 16)
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`
}

/** A decimal of 0 or more, or null. Strictly digits and one optional dot —
 *  no negatives, no exponents, no hex; a blank or invalid price shows no
 *  price on the card and is skipped in the total. */
function parsePrice(raw: string): number | null {
  const t = raw.trim()
  if (t === '' || !/^\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null
}

/** Money as the card prints it: symbol, then the number — no decimals when
 *  whole, two when not; 'en-US' keeps the export and preview identical. */
function formatMoney(n: number, symbol: string): string {
  const decimals = Number.isInteger(n) ? 0 : 2
  const body = n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return `${symbol}${body}`
}

/** The total-catalog value: the sum of every valid price, in cents-safe math. */
function catalogTotal(items: CatalogItem[]): number {
  const sum = items.reduce((n, it) => n + (parsePrice(it.price) ?? 0), 0)
  return Math.round(sum * 100) / 100
}

function newCatalogItem(): CatalogItem {
  return { id: mkId(), name: '', price: '', category: '', description: '', imageUrl: '', imageAlt: '', specs: [] }
}

function newSpecLine(): SpecLine {
  return { label: '', value: '' }
}

interface CategoryGroup {
  label: string
  count: number
  firstIndex: number
}

/** Distinct category labels in first-appearance order, with counts and the
 *  index of the first item in each — the category index anchors to that. */
function distinctCategories(items: CatalogItem[]): CategoryGroup[] {
  const groups: CategoryGroup[] = []
  const byLabel = new Map<string, CategoryGroup>()
  items.forEach((it, i) => {
    const label = it.category.trim() === '' ? 'Uncategorised' : it.category.trim()
    const g = byLabel.get(label)
    if (g) g.count += 1
    else {
      const ng: CategoryGroup = { label, count: 1, firstIndex: i }
      byLabel.set(label, ng)
      groups.push(ng)
    }
  })
  return groups
}

// A four-product sample stationery catalog whose content doubles as the tool's own documentation.
function sampleCatalog(): { meta: CatalogMeta; items: CatalogItem[] } {
  const meta: CatalogMeta = {
    brandName: 'Ledger & Latte',
    tagline: 'Paper goods for people who still write things down',
    currency: '$',
    accent: '#b45309',
    footerContact: 'hello@ledgerandlatte.example · @ledgerandlatte',
  }
  const items: CatalogItem[] = [
    {
      ...newCatalogItem(),
      name: 'The Weekly Desk Pad',
      price: '18',
      category: 'Desk papers',
      description: 'The first page of a catalog should sell before the words do. Paste an https link to a hosted photo, write the alt text the card requires, and the picture renders everywhere the catalog goes — preview, export, print.',
      imageUrl: 'https://picsum.photos/seed/ledger-pad/800/600',
      imageAlt: 'A weekly desk pad with ruled columns lying on a wooden desk',
      specs: [{ label: 'Sheets', value: '50 tear-off pages' }, { label: 'Size', value: 'A5, 148 × 210 mm' }],
    },
    {
      ...newCatalogItem(),
      name: 'Graphite Scout Pencils, Set of 12',
      price: '9.50',
      category: 'Writing tools',
      description: 'Every item carries a name, a decimal price of 0 or more rendered with your currency symbol, a category chip, a short description and up to six spec lines — the label-and-value pairs buyers ask about. The total beside the meta sums every valid price.',
      imageUrl: 'https://picsum.photos/seed/graphite-scout/800/600',
      imageAlt: 'A dozen dark graphite pencils banded together in a paper sleeve',
      specs: [{ label: 'Lead', value: '2B graphite' }, { label: 'Barrel', value: 'Recycled cedar' }, { label: 'Pack', value: '12 pencils' }],
    },
    {
      ...newCatalogItem(),
      name: 'The Catalog Starter Box',
      price: '42',
      category: 'Kits',
      description: 'This item has no image on purpose, so the empty frame is visible: the tool never invents a placeholder photo. One renderer feeds the preview, the export and the print pages, so the catalog you look at is the catalog you get.',
      imageUrl: '',
      imageAlt: '',
      specs: [{ label: 'Contents', value: '1 pad, 12 pencils, 2 clips' }, { label: 'Box', value: 'Kraft, letterpress lid' }],
    },
    {
      ...newCatalogItem(),
      name: 'Brass Page Clip',
      price: '6',
      category: 'Desk papers',
      description: 'Items reorder, duplicate and delete from the list; the order you set is the order the export keeps. The export is one HTML file with zero JavaScript, categories indexed with anchor links at the top.',
      imageUrl: 'https://picsum.photos/seed/brass-clip/800/600',
      imageAlt: 'A small brass clip holding a stack of cream index cards',
      specs: [{ label: 'Material', value: 'Solid brass' }, { label: 'Width', value: '28 mm' }],
    },
  ]
  return { meta, items }
}

// ---------- the renderer: one renderer, every consumer ----------
// catalogCss(), headerMarkup(), categoryIndexMarkup(), itemMarkup(),
// gridMarkup() and contactMarkup() are the single source for what this
// catalog is: the preview, the export and the print pages all compose their
// output from these pieces, so nothing is implemented twice or drifts.

function catalogCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${CATALOG_BG};color:${CATALOG_TEXT};font-family:${SANS_STACK};line-height:1.55}`,
    `${prefix}.pc-page{box-sizing:border-box;padding:2rem 1.6rem;background:${CATALOG_BG}}`,
    `${prefix}.pc-head{border-top:4px solid ${CATALOG_MUTED};border-radius:.75rem;padding:1.5rem 1.3rem 1.3rem;margin:0 0 1.5rem}`,
    `${prefix}.pc-brand{margin:0;font-size:1.9rem;line-height:1.12;font-weight:800;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.pc-tagline{margin:.4rem 0 0;font-size:1rem;font-style:italic;opacity:.92;overflow-wrap:anywhere}`,
    `${prefix}.pc-count{margin:.75rem 0 0;font-size:.85rem;color:${CATALOG_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.pc-index{margin:0 0 1.5rem;padding:.9rem 1rem;border:1px solid ${CATALOG_RULE};border-radius:.75rem}`,
    `${prefix}.pc-index-title{margin:0 0 .55rem;font-size:.72rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${CATALOG_MUTED}}`,
    `${prefix}.pc-index-list{margin:0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:.45rem 1.4rem}`,
    `${prefix}.pc-index-list a{display:inline-flex;gap:.45rem;align-items:baseline;color:${CATALOG_TEXT};text-decoration:none;font-size:.9rem}`,
    `${prefix}.pc-index-list a:hover .pc-index-name{text-decoration:underline;text-underline-offset:3px}`,
    `${prefix}.pc-index-count{font-size:.72rem;color:${CATALOG_MUTED};font-variant-numeric:tabular-nums;border:1px solid ${CATALOG_RULE};border-radius:999px;padding:0 .45rem}`,
    `${prefix}.pc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:1rem}`,
    `${prefix}.pc-card{border:1px solid ${CATALOG_RULE};border-radius:.85rem;background:#fff;display:flex;flex-direction:column;overflow:hidden}`,
    `${prefix}.pc-card-img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}`,
    `${prefix}.pc-frame{aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;background:#f6f1e7;border-bottom:1px solid ${CATALOG_RULE}}`,
    `${prefix}.pc-frame span{font-size:.72rem;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:${CATALOG_MUTED};border:1.5px dashed rgba(33,26,18,.3);border-radius:.5rem;padding:.35rem .7rem}`,
    `${prefix}.pc-card-body{padding:.9rem .95rem 1rem;display:flex;flex-direction:column;gap:.45rem;flex:1}`,
    `${prefix}.pc-name{margin:0;font-size:1.02rem;font-weight:700;line-height:1.25;overflow-wrap:anywhere}`,
    `${prefix}.pc-price{margin:0;font-size:1.05rem;font-weight:700;font-variant-numeric:tabular-nums}`,
    `${prefix}.pc-chip{margin:.05rem 0 0}`,
    `${prefix}.pc-chip span{display:inline-block;font-size:.68rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${CATALOG_MUTED};border:1px solid ${CATALOG_RULE};border-radius:999px;padding:.15rem .55rem;overflow-wrap:anywhere}`,
    `${prefix}.pc-desc{margin:0;font-size:.85rem;color:${CATALOG_SOFT};line-height:1.5;overflow-wrap:anywhere}`,
    `${prefix}.pc-specs{margin:.35rem 0 0;padding:.6rem 0 0;border-top:1px dashed ${CATALOG_RULE};display:flex;flex-direction:column;gap:.3rem}`,
    `${prefix}.pc-spec{display:flex;gap:.6rem;justify-content:space-between;font-size:.78rem;line-height:1.4}`,
    `${prefix}.pc-spec dt{color:${CATALOG_MUTED};min-width:36%;overflow-wrap:anywhere}`,
    `${prefix}.pc-spec dd{margin:0;flex:1;text-align:right;color:${CATALOG_SOFT};overflow-wrap:anywhere}`,
    `${prefix}.pc-contact{margin:1.7rem 0 0;padding-top:1rem;border-top:1px solid ${CATALOG_RULE};font-size:.85rem;color:${CATALOG_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.pc-doc-foot{margin:2rem 0 2.5rem;padding-top:1rem;border-top:1px solid ${CATALOG_RULE};display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;font-size:.8rem;color:${CATALOG_MUTED}}`,
  ].join('\n')
}

/** The header band: brand and tagline in the accent color, the accent rule
 *  on top, and the count line — items and total value — under it. */
function headerMarkup(meta: CatalogMeta, items: CatalogItem[], theme: CatalogTheme): string {
  const brand = meta.brandName.trim() || 'Untitled catalog'
  const tagline = meta.tagline.trim()
  const total = catalogTotal(items)
  const count = `${items.length} ${items.length === 1 ? 'item' : 'items'} · ${formatMoney(total, theme.currency)} catalog value`
  const accent = escapeHtml(theme.accent)
  return [
    `<header class="pc-head" style="color:${accent};border-top-color:${accent};background:rgba(${hexToRgb(theme.accent)},.07)">`,
    `<h1 class="pc-brand">${escapeHtml(brand)}</h1>`,
    tagline ? `<p class="pc-tagline">${escapeHtml(tagline)}</p>` : '',
    `<p class="pc-count">${escapeHtml(count)}</p>`,
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The index of categories with anchor links — the grouping a buyer flips
 *  through. Each entry jumps to the first card in that category. */
function categoryIndexMarkup(items: CatalogItem[]): string {
  if (items.length === 0) return ''
  const rows = distinctCategories(items)
    .map((g) => `<li><a href="#pc-item-${g.firstIndex + 1}"><span class="pc-index-name">${escapeHtml(g.label)}</span><span class="pc-index-count">${g.count}</span></a></li>`)
    .join('\n')
  return [
    '<nav class="pc-index" aria-label="Categories">',
    '<p class="pc-index-title">Categories</p>',
    `<ul class="pc-index-list">${rows}</ul>`,
    '</nav>',
  ].join('\n')
}

/** ONE item card: image or honest empty frame, name, price, category chip,
 *  description, spec list. The image renders only when the URL validates https
 *  AND alt text exists — alt is required, not decorative. */
function itemMarkup(item: CatalogItem, index: number, theme: CatalogTheme, opts?: { exportContext?: boolean }): string {
  const n = index + 1
  const name = item.name.trim() || `Item ${n}`
  const price = parsePrice(item.price)
  const category = item.category.trim()
  const desc = item.description.trim()
  const url = httpsUrl(item.imageUrl)
  const alt = item.imageAlt.trim()
  const img =
    url && alt !== ''
      ? `<img class="pc-card-img" src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"${opts?.exportContext ? ' loading="lazy"' : ''}>`
      : '<div class="pc-frame" role="img" aria-label="No image"><span>No image</span></div>'
  const specsHtml = item.specs
    .filter((s) => s.label.trim() !== '' || s.value.trim() !== '')
    .map((s) => `<div class="pc-spec"><dt>${escapeHtml(s.label.trim())}</dt><dd>${escapeHtml(s.value.trim())}</dd></div>`)
    .join('\n')
  return [
    `<article class="pc-card" id="pc-item-${n}">`,
    img,
    '<div class="pc-card-body">',
    `<h3 class="pc-name">${escapeHtml(name)}</h3>`,
    price !== null ? `<p class="pc-price" style="color:${escapeHtml(theme.accent)}">${escapeHtml(formatMoney(price, theme.currency))}</p>` : '',
    category !== '' ? `<p class="pc-chip"><span>${escapeHtml(category)}</span></p>` : '',
    desc !== '' ? `<p class="pc-desc">${escapeHtml(desc).replace(/\n/g, '<br>')}</p>` : '',
    specsHtml !== '' ? `<dl class="pc-specs">${specsHtml}</dl>` : '',
    '</div>',
    '</article>',
  ].filter((l) => l !== '').join('\n')
}

/** The responsive card grid, in list order — the order the seller set. */
function gridMarkup(items: CatalogItem[], theme: CatalogTheme, opts?: { exportContext?: boolean }): string {
  const cards = items.map((it, i) => itemMarkup(it, i, theme, opts)).join('\n')
  return `<div class="pc-grid">\n${cards}\n</div>`
}

/** The footer contact line, only when the seller wrote one. */
function contactMarkup(meta: CatalogMeta): string {
  const c = meta.footerContact.trim()
  return c === '' ? '' : `<footer class="pc-contact">${escapeHtml(c)}</footer>`
}

/** The whole catalog as the preview draws it: band, index, grid, contact. */
function catalogMarkup(meta: CatalogMeta, items: CatalogItem[], theme: CatalogTheme): string {
  return [
    '<div class="pc-page">',
    headerMarkup(meta, items, theme),
    categoryIndexMarkup(items),
    gridMarkup(items, theme),
    contactMarkup(meta),
    '</div>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the band, the
// category index with anchor links, every card, the footer contact — and
// zero JavaScript: a catalog's navigation is links, which is what anchors
// were for. The file says so where a buyer can read it.
function buildCatalogDocument(meta: CatalogMeta, items: CatalogItem[], theme: CatalogTheme): string {
  const title = escapeHtml(meta.brandName.trim() || 'Product catalog')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    '<style>',
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.pc-root{max-width:64rem;width:100%}',
    catalogCss('.pc-root', '.pc-root '),
    '</style>',
    '</head>',
    '<body>',
    '<main class="pc-root">',
    '<div class="pc-page">',
    headerMarkup(meta, items, theme),
    categoryIndexMarkup(items),
    gridMarkup(items, theme, { exportContext: true }),
    contactMarkup(meta),
    '</div>',
    '<footer class="pc-doc-foot"><span>Built with ShareOnWeb&#8217;s Product Catalog Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main>',
    '</body>',
    '</html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the lists to the caps, and fall back to the sample — a
 *  corrupt or half-written key never becomes a broken page. */
function loadStored(): { meta: CatalogMeta; items: CatalogItem[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.items)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const items: CatalogItem[] = (e.items as unknown[])
      .filter(isObj)
      .slice(0, MAX_ITEMS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        name: str(r.name).slice(0, MAX_NAME),
        price: str(r.price).slice(0, MAX_PRICE_LEN),
        category: str(r.category).slice(0, MAX_CATEGORY),
        description: str(r.description).slice(0, MAX_DESC),
        imageUrl: str(r.imageUrl).slice(0, MAX_URL),
        imageAlt: str(r.imageAlt).slice(0, MAX_ALT),
        specs: Array.isArray(r.specs)
          ? (r.specs as unknown[]).filter(isObj).slice(0, MAX_SPECS).map((s) => ({ label: str(s.label).slice(0, MAX_SPEC_LABEL), value: str(s.value).slice(0, MAX_SPEC_VALUE) }))
          : [],
      }))
    return {
      meta: {
        brandName: str(m.brandName).slice(0, MAX_BRAND), tagline: str(m.tagline).slice(0, MAX_TAGLINE),
        currency: str(m.currency).slice(0, MAX_CURRENCY), accent: hexColor(str(m.accent)) ?? DEFAULT_ACCENT,
        footerContact: str(m.footerContact).slice(0, MAX_CONTACT),
      },
      items,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  catalogCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:32rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}`,
  `${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header band on its
// own page, then the index and the card grid flowing across pages — cards
// never split, which is what a catalog's grid pages do.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.pc-print-page{page-break-after:always}',
  '.pc-print-page:last-child{page-break-after:auto}',
  '.pc-card{break-inside:avoid}',
  '}',
  '@page{size:A4 portrait;margin:12mm 12mm}',
  catalogCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the tool ----------

export function ProductCatalogTool() {
  // Defaults on both server and client for the first render; the stored catalog
  // arrives after mount, so the first paint is identical on both sides.
  const [meta, setMeta] = useState<CatalogMeta>({ brandName: '', tagline: '', currency: '', accent: DEFAULT_ACCENT, footerContact: '' })
  const [items, setItems] = useState<CatalogItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [customAccent, setCustomAccent] = useState('')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty catalog.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, items }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, items, loaded])

  // Load once after mount, via the house deferred probe: the empty first render
  // keeps SSR and hydration identical; storage wins when it holds one, else sample.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.items.length > 0) {
        setMeta(stored.meta)
        setItems(stored.items)
        setSelectedId(stored.items[0]?.id ?? null)
        if (!ACCENTS.some((a) => a.hex === stored.meta.accent)) setCustomAccent(stored.meta.accent)
      } else {
        const sample = sampleCatalog()
        setMeta(sample.meta)
        setItems(sample.items)
        setSelectedId(sample.items[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const updateMeta = (patch: Partial<CatalogMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updateItem = (id: string, patch: Partial<Omit<CatalogItem, 'id'>>) =>
    setItems((cur) => cur.map((it) => (it.id === id ? { ...it, ...patch } : it)))

  const moveItem = (id: string, dir: -1 | 1) => {
    setItems((cur) => {
      const idx = cur.findIndex((it) => it.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const duplicateItem = (id: string) => {
    const idx = items.findIndex((it) => it.id === id)
    if (idx < 0 || items.length >= MAX_ITEMS) return
    const copy: CatalogItem = { ...items[idx], id: mkId(), specs: items[idx].specs.map((s) => ({ ...s })) }
    const next = [...items]
    next.splice(idx + 1, 0, copy)
    setItems(next)
    setSelectedId(copy.id)
  }

  const removeItem = (id: string) => {
    const idx = items.findIndex((it) => it.id === id)
    if (idx < 0) return
    const next = items.filter((it) => it.id !== id)
    setItems(next)
    setSelectedId(next[Math.min(idx, next.length - 1)]?.id ?? null)
  }

  const addItem = () => {
    if (items.length >= MAX_ITEMS) return
    const it = newCatalogItem()
    setItems([...items, it])
    setSelectedId(it.id)
  }

  const addSpecLine = (itemId: string) =>
    setItems((cur) =>
      cur.map((it) => (it.id === itemId && it.specs.length < MAX_SPECS ? { ...it, specs: [...it.specs, newSpecLine()] } : it)),
    )

  const updateSpec = (itemId: string, idx: number, patch: Partial<SpecLine>) =>
    setItems((cur) =>
      cur.map((it) => (it.id === itemId ? { ...it, specs: it.specs.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } : it)),
    )

  const removeSpec = (itemId: string, idx: number) =>
    setItems((cur) => cur.map((it) => (it.id === itemId ? { ...it, specs: it.specs.filter((_, i) => i !== idx) } : it)))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ brandName: '', tagline: '', currency: '', accent: DEFAULT_ACCENT, footerContact: '' })
    setItems([])
    setSelectedId(null)
    setCustomAccent('')
  }

  const loadSample = () => {
    const sample = sampleCatalog()
    setMeta(sample.meta)
    setItems(sample.items)
    setSelectedId(sample.items[0]?.id ?? null)
    setCustomAccent('')
  }

  // The effective theme: a typed hex wins when it validates, a broken hex
  // falls back to the last valid one, and the preview shows which one won.
  const effAccent = customAccent ? (hexColor(customAccent) ?? meta.accent) : meta.accent
  const effCurrency = meta.currency.trim() || '$'
  const theme = useMemo<CatalogTheme>(() => ({ accent: effAccent, currency: effCurrency }), [effAccent, effCurrency])

  const selectedIdx = items.findIndex((it) => it.id === selectedId)
  const current = selectedIdx >= 0 ? items[selectedIdx] : null

  // One renderer, two consumers: the preview injects the same markup the export
  // writes; the print root composes the same pieces into pages.
  const previewMarkup = useMemo(() => (items.length > 0 ? catalogMarkup(meta, items, theme) : ''), [meta, items, theme])
  const exportHtml = useMemo(() => (items.length > 0 ? buildCatalogDocument(meta, items, theme) : ''), [meta, items, theme])

  const hasCatalog = items.length > 0
  const atCap = items.length >= MAX_ITEMS
  const totalValue = useMemo(() => catalogTotal(items), [items])
  const imgUrlOk = current ? httpsUrl(current.imageUrl) : null
  const altMissing = current ? current.imageAlt.trim() === '' : false
  const priceOk = current ? parsePrice(current.price) : null

  const downloadHtml = () => {
    if (!hasCatalog) return
    try {
      const name = meta.brandName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'catalog'
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}-catalog.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasCatalog) return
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
            <Package className="size-4" aria-hidden="true" /> Load the sample catalog
          </Button>
          {hasCatalog && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {items.length} of {MAX_ITEMS} items &middot; {formatMoney(totalValue, effCurrency)} catalog value
            </p>
          )}
        </div>
        {hasCatalog && (
          <TwoStepClear
            question="Delete every item and the stored catalog from this browser?"
            confirmLabel="Delete" keepLabel="Keep" onErase={wipeAll} testId="product-catalog-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="product-catalog-meta">
            <p className="text-xs font-medium text-muted-foreground">The catalog&rsquo;s front</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="pc-f-brand">Brand name</Label>
                <Input id="pc-f-brand" value={meta.brandName} onChange={(e) => updateMeta({ brandName: e.target.value })} placeholder="Who sells this line" maxLength={MAX_BRAND} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="pc-f-tagline">Tagline</Label>
                <Input id="pc-f-tagline" value={meta.tagline} onChange={(e) => updateMeta({ tagline: e.target.value })} placeholder="One line under the brand" maxLength={MAX_TAGLINE} className="mt-1.5" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="pc-f-currency">Currency symbol</Label>
                  <Input id="pc-f-currency" value={meta.currency} onChange={(e) => updateMeta({ currency: e.target.value.slice(0, MAX_CURRENCY) })} placeholder="$" maxLength={MAX_CURRENCY} className="mt-1.5" />
                </div>
                <div>
                  <Label htmlFor="pc-f-contact">Footer contact line</Label>
                  <Input id="pc-f-contact" value={meta.footerContact} onChange={(e) => updateMeta({ footerContact: e.target.value })} placeholder="hello@brand.example · @brand" maxLength={MAX_CONTACT} className="mt-1.5" />
                </div>
              </div>
              <div>
                <Label>Accent color</Label>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.hex}
                      type="button"
                      aria-label={`${a.name} accent`}
                      aria-pressed={effAccent === a.hex}
                      onClick={() => { updateMeta({ accent: a.hex }); setCustomAccent('') }}
                      className={cn('size-7 rounded-full border-2 transition-transform', effAccent === a.hex ? 'scale-110 border-foreground' : 'border-transparent')}
                      style={{ background: a.hex }}
                    />
                  ))}
                  <Input aria-label="Custom accent hex" value={customAccent} onChange={(e) => setCustomAccent(e.target.value)} placeholder="#b45309" maxLength={7} className="h-9 w-28" />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Six swatches or a hex; a broken hex falls back to the last valid one, and the preview shows which wins.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="product-catalog-items">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The items</p>
              <p className="text-xs tabular-nums text-muted-foreground">{items.length} of {MAX_ITEMS}</p>
            </div>
            {hasCatalog ? (
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {items.map((it, i) => {
                  const selected = it.id === selectedId
                  const price = parsePrice(it.price)
                  return (
                    <div key={it.id} className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <button type="button" onClick={() => setSelectedId(it.id)} aria-current={selected ? 'true' : undefined}
                          aria-label={`Go to item ${i + 1}: ${it.name.trim() || 'Untitled item'}`} className="min-w-0 flex-1 rounded-md text-left">
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{i + 1}</span>
                          <span className="mt-0.5 block truncate text-sm">
                            {it.name.trim() || 'Untitled item'}
                            {price !== null && <span className="text-muted-foreground"> &middot; {formatMoney(price, effCurrency)}</span>}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button type="button" variant="ghost" size="icon" className="size-7 text-muted-foreground" aria-label={`Move item ${i + 1} up`} disabled={i === 0} onClick={() => moveItem(it.id, -1)}>
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="size-7 text-muted-foreground" aria-label={`Move item ${i + 1} down`} disabled={i === items.length - 1} onClick={() => moveItem(it.id, 1)}>
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="size-7 text-muted-foreground" aria-label={`Duplicate item ${i + 1}`} disabled={atCap} onClick={() => duplicateItem(it.id)}>
                            <Copy className="size-4" aria-hidden="true" />
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={`Delete item ${i + 1}`} onClick={() => removeItem(it.id)}>
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No items yet. Add one below, or load the sample catalog to see the shape.</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addItem} disabled={atCap}>
                <Plus className="size-4" aria-hidden="true" /> Add an item
              </Button>
            </div>
            {atCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_ITEMS} items is the cap; a line that big wants a printed binder anyway.</p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_ITEMS} items. Rows reorder, duplicate and delete; the selected item edits below.</p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="product-catalog-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Item {selectedIdx + 1} of {items.length}</p>
                <p className="text-xs tabular-nums text-muted-foreground">{current.specs.length} of {MAX_SPECS} spec lines</p>
              </div>
              <div className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="pc-f-name">Item name</Label>
                  <Input id="pc-f-name" value={current.name} onChange={(e) => updateItem(current.id, { name: e.target.value.slice(0, MAX_NAME) })} placeholder="What the buyer reads first" maxLength={MAX_NAME} className="mt-1.5" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="pc-f-price">Price</Label>
                    <Input id="pc-f-price" value={current.price} onChange={(e) => updateItem(current.id, { price: e.target.value.slice(0, MAX_PRICE_LEN) })} placeholder="18 or 9.50" inputMode="decimal" maxLength={MAX_PRICE_LEN} className="mt-1.5" />
                    {current.price.trim() !== '' && priceOk === null && (
                      <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">Not a decimal of 0 or more — the card shows no price and the catalog total skips it.</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="pc-f-cat">Category</Label>
                    <Input id="pc-f-cat" value={current.category} onChange={(e) => updateItem(current.id, { category: e.target.value.slice(0, MAX_CATEGORY) })} placeholder="e.g. Desk papers" maxLength={MAX_CATEGORY} className="mt-1.5" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="pc-f-desc">Short description</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">{current.description.length.toLocaleString()} of {MAX_DESC.toLocaleString()} characters</span>
                  </div>
                  <Textarea id="pc-f-desc" value={current.description} onChange={(e) => updateItem(current.id, { description: e.target.value.slice(0, MAX_DESC) })} rows={4} placeholder="Two or three sentences a buyer reads before the specs." className="mt-1.5" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="pc-f-img">Image URL (https, public host)</Label>
                    <Input id="pc-f-img" value={current.imageUrl} onChange={(e) => updateItem(current.id, { imageUrl: e.target.value.slice(0, MAX_URL) })} placeholder="https://…" inputMode="url" maxLength={MAX_URL} className="mt-1.5" />
                    {current.imageUrl.trim() !== '' && !imgUrlOk && (
                      <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">Not an https URL — the image will not render. http links break on modern hosts, and javascript: URLs are not images at all.</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="pc-f-alt">Alt text (required with an image)</Label>
                    <Input id="pc-f-alt" value={current.imageAlt} onChange={(e) => updateItem(current.id, { imageAlt: e.target.value.slice(0, MAX_ALT) })} placeholder="What the picture shows" maxLength={MAX_ALT} className="mt-1.5" />
                    {imgUrlOk && altMissing && (
                      <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">Missing alt text — the frame stays empty until the image is described.</p>
                    )}
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">Images are linked from a public host, never uploaded. No link at all and the card shows an honest empty frame — the tool never invents a placeholder photo.</p>
                <div>
                  <div className="flex items-center justify-between">
                    <Label>Spec lines</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">{current.specs.length} of {MAX_SPECS}</span>
                  </div>
                  {current.specs.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {current.specs.map((s, si) => (
                        <div key={si} className="grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
                          <Input value={s.label} onChange={(e) => updateSpec(current.id, si, { label: e.target.value.slice(0, MAX_SPEC_LABEL) })} placeholder="Label" aria-label={`Spec ${si + 1} label`} maxLength={MAX_SPEC_LABEL} className="h-9" />
                          <Input value={s.value} onChange={(e) => updateSpec(current.id, si, { value: e.target.value.slice(0, MAX_SPEC_VALUE) })} placeholder="Value" aria-label={`Spec ${si + 1} value`} maxLength={MAX_SPEC_VALUE} className="h-9" />
                          <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground" aria-label={`Remove spec line ${si + 1}`} onClick={() => removeSpec(current.id, si)}>
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => addSpecLine(current.id)} disabled={current.specs.length >= MAX_SPECS}>
                      <Plus className="size-4" aria-hidden="true" /> Add a spec line
                    </Button>
                  </div>
                  {current.specs.length >= MAX_SPECS ? (
                    <p className="mt-2 text-xs text-amber-600" aria-live="polite">{MAX_SPECS} spec lines is the cap per item; a spec sheet wants a datasheet, not a card.</p>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_SPECS} label-and-value lines per item; blank lines are skipped in the card.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The catalog preview</p>
              <p className="text-xs tabular-nums text-muted-foreground">{items.length} {items.length === 1 ? 'item' : 'items'}</p>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="product-catalog-preview">
              {hasCatalog ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <LayoutGrid className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No items yet. Add one, or load the sample catalog.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes, header band to last spec line.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="product-catalog-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasCatalog}>
                <Download className="size-4" aria-hidden="true" /> Download the catalog
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasCatalog} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">One standalone file with zero JavaScript: the header band, an index of your categories with anchor links, every item card with lazy-loaded images, and the footer contact — plus a line saying the file carries no script. It opens from disk or any static host.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="product-catalog-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasCatalog}>
                <Printer className="size-4" aria-hidden="true" /> Print the catalog
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header band on its own page, then the category index and the card grid flowing across pages; cards never split. The browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_ITEMS} items is the cap, each name stops at {MAX_NAME} characters, each description at {MAX_DESC.toLocaleString()}, and each item carries at most {MAX_SPECS} spec lines; prices must be decimals of 0 or more, and blank or invalid ones are skipped in the total; images are linked from public hosts, never uploaded, and must be https — anything else is refused where you type, and an item without an image shows an empty frame, never a placeholder photo; and the catalog persists under {STORAGE_KEY} in this browser only, one browser, no account, no sync. The neighbors are named: Invoice, Quotation, Receipt and Purchase Order are single-paperwork documents, Landing Page Builder sells one product on one page, Inventory Manager tracks stock levels in tables, and Newsletter Builder builds the email issue — this one lays out the whole line.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the catalog is built, previewed and exported locally, and the only thing stored is the catalog itself in this browser under one localStorage key. The one exception is the images you link — your browser fetches those straight from the public hosts you point at; nothing is uploaded by this tool." />

      {/* Print-only: the band on one page, then the index and the grid — laid
          out from the same renderer pieces as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasCatalog && (
          <>
            <div className="pc-print-page" dangerouslySetInnerHTML={{ __html: headerMarkup(meta, items, theme) }} />
            <div
              className="pc-print-page"
              dangerouslySetInnerHTML={{ __html: [categoryIndexMarkup(items), gridMarkup(items, theme), contactMarkup(meta)].join('\n') }}
            />
          </>
        )}
      </div>
    </div>
  )
}
