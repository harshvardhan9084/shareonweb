'use client'

// Landing Page Builder — the product one-pager: a hero with a call to action,
// three to six feature cards, a proof quote band and a footer, exported as ONE
// self-contained HTML file. The output carries zero JavaScript and makes no
// external requests, so it works from GitHub Pages, Netlify, or straight off
// disk; every user string is escaped into the markup (a script tag in a
// headline arrives as text, not markup) and every link is a real anchor with
// target="_blank" rel="noopener". buildPageHtml is the one builder with two
// consumers: the browser-frame preview injects the exact markup and stylesheet
// the export writes, so the frame cannot drift from the file. Storage is this
// browser only, under one localStorage key; nothing uploads.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Download, Globe, Monitor, Plus, RotateCcw, Smartphone, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

type AccentKey = 'amber' | 'rose' | 'teal' | 'violet' | 'green' | 'orange'
type ModeKey = 'dark' | 'light'
type CornerKey = 'sharp' | 'rounded' | 'pill'
type FontKey = 'sans' | 'mono' | 'serif'
type FrameKey = 'desktop' | 'phone'

interface FeatureItem {
  id: string
  title: string
  /** The one-liner under the title. */
  blurb: string
}

interface LandingData {
  eyebrow: string
  headline: string
  subhead: string
  ctaLabel: string
  /** Stored exactly as typed; the https:// is added at export time, visibly. mailto: is allowed. */
  ctaHref: string
  features: FeatureItem[]
  quote: string
  attribution: string
  footerText: string
  footerLabel: string
  /** Same scheme rule as the CTA. */
  footerUrl: string
}

interface LandingTheme {
  accent: AccentKey
  mode: ModeKey
  corner: CornerKey
  font: FontKey
}

interface StoredPage {
  data: LandingData
  theme: LandingTheme
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-landing-v1'
const MIN_FEATURES = 3
const MAX_FEATURES = 6

// Six curated accents; no blue, no indigo — the catalog's own defaults stay
// out of the exported page's face. Amber is the tool's default accent.
const ACCENTS: ReadonlyArray<{ key: AccentKey; label: string; hex: string }> = [
  { key: 'amber', label: 'Amber', hex: '#f59e0b' },
  { key: 'rose', label: 'Rose', hex: '#f43f5e' },
  { key: 'teal', label: 'Teal', hex: '#14b8a6' },
  { key: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { key: 'green', label: 'Green', hex: '#22c55e' },
  { key: 'orange', label: 'Orange', hex: '#f97316' },
]

const ACCENT_HEX: Record<AccentKey, string> = {
  amber: '#f59e0b',
  rose: '#f43f5e',
  teal: '#14b8a6',
  violet: '#8b5cf6',
  green: '#22c55e',
  orange: '#f97316',
}

const MODES: ReadonlyArray<{ key: ModeKey; name: string }> = [
  { key: 'dark', name: 'Dark' },
  { key: 'light', name: 'Light' },
]

const CORNERS: ReadonlyArray<{ key: CornerKey; name: string }> = [
  { key: 'sharp', name: 'Sharp' },
  { key: 'rounded', name: 'Rounded' },
  { key: 'pill', name: 'Pill' },
]

const FONTS: ReadonlyArray<{ key: FontKey; name: string }> = [
  { key: 'sans', name: 'Sans' },
  { key: 'mono', name: 'Mono' },
  { key: 'serif', name: 'Serif' },
]

const RADIUS: Record<CornerKey, string> = { sharp: '0px', rounded: '14px', pill: '999px' }

// The floor of three is structural: the editor always shows three to six
// feature rows, the buttons stop at both ends, and a row left blank simply
// never reaches the export.
const EMPTY_PAGE: StoredPage = {
  data: {
    eyebrow: '',
    headline: '',
    subhead: '',
    ctaLabel: '',
    ctaHref: '',
    features: [
      { id: 'f-1', title: '', blurb: '' },
      { id: 'f-2', title: '', blurb: '' },
      { id: 'f-3', title: '', blurb: '' },
    ],
    quote: '',
    attribution: '',
    footerText: '',
    footerLabel: '',
    footerUrl: '',
  },
  theme: { accent: 'amber', mode: 'light', corner: 'rounded', font: 'sans' },
}

// The preview's style scope: the same generated CSS, but rooted at an id so
// none of its rules can leak onto the tool page around the browser frame.
const PREVIEW_ROOT = 'landing-preview-scope'

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

// A fictional invoicing tool's one-pager, and the CTA is stored WITHOUT a
// scheme on purpose — it demonstrates the https:// hint in the editor, the
// same way the bio page's sample link does.
function samplePage(): StoredPage {
  return {
    data: {
      eyebrow: 'Now in public beta',
      headline: 'Invoices that write themselves',
      subhead:
        'Ledgerline turns a timesheet into a numbered, PDF-ready invoice in one pass. No account to make, nothing to learn.',
      ctaLabel: 'See a sample invoice',
      ctaHref: 'ledgerline.example.com/sample',
      features: [
        {
          id: mkId(),
          title: 'Timesheet in, invoice out',
          blurb: 'Drop in the hours and the line items, totals and tax math assemble themselves.',
        },
        {
          id: mkId(),
          title: 'Numbers that stay honest',
          blurb: 'Rounding, tax and discounts are applied in the open, with the arithmetic printed on the page.',
        },
        {
          id: mkId(),
          title: 'PDF without a printer driver',
          blurb: 'One click renders the invoice to a file any client can open.',
        },
        {
          id: mkId(),
          title: 'Your template, kept',
          blurb: 'Logo, terms and payment details persist in this browser and ride into every export.',
        },
      ],
      quote:
        'The first tool that made invoicing feel like finishing instead of filing. We sent our first Ledgerline invoice four minutes after signing up.',
      attribution: 'Priya N., freelance illustrator',
      footerText: 'Ledgerline is built by two people in Porto. Write to',
      footerLabel: 'hello@ledgerline.example',
      footerUrl: 'mailto:hello@ledgerline.example',
    },
    theme: { accent: 'amber', mode: 'light', corner: 'rounded', font: 'sans' },
  }
}

// ---------- pure helpers (the export's engine) ----------

/** Escape a string for safe interpolation into HTML text AND attributes. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** The URL as it will export: a bare domain gets https:// prepended, so an
 *  anchor never turns into a relative link that only works by accident. A
 *  scheme typed in full (https:, mailto:, tel:) ships as typed. */
function normalizeUrl(raw: string): { url: string; applied: boolean } {
  const trimmed = raw.trim()
  if (!trimmed) return { url: '', applied: false }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return { url: trimmed, applied: false }
  return { url: `https://${trimmed}`, applied: true }
}

function rgba(hex: string, alpha: number): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function fontStack(font: FontKey): string {
  if (font === 'mono') return 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
  if (font === 'serif') return 'ui-serif, Georgia, Cambria, "Times New Roman", serif'
  return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
}

interface Palette {
  bg: string
  card: string
  text: string
  muted: string
}

function palette(mode: ModeKey): Palette {
  return mode === 'light'
    ? { bg: '#fafaf9', card: '#ffffff', text: '#1c1917', muted: '#78716c' }
    : { bg: '#111113', card: '#191a1d', text: '#f4f4f5', muted: '#a1a1aa' }
}

/** The page's stylesheet. `root` is the selector that plays the role of
 *  <body> — 'body' in the export, the preview scope's id here — and
 *  `allPrefix` scopes the universal rules so the preview's CSS cannot reach
 *  the tool page around the frame. The phone rules run in a @container query,
 *  not a media query: the exported page sizes itself by its own width (the
 *  root is the container), and the preview frame is a container too, so the
 *  phone toggle exercises exactly the styles a visitor on a phone gets. */
function buildCss(theme: LandingTheme, root: string, allPrefix = ''): string {
  const pal = palette(theme.mode)
  const accent = ACCENT_HEX[theme.accent]
  const r = RADIUS[theme.corner]
  const stack = fontStack(theme.font)
  const phoneRules = [
    '.lp-hero{padding:48px 20px 40px}',
    '.lp-headline{font-size:30px}',
    '.lp-subhead{font-size:15px}',
    '.lp-features{padding:0 20px 40px;grid-template-columns:1fr}',
    '.lp-proof{padding:40px 20px}',
    '.lp-quote{font-size:17px}',
  ]
    .map((rule) => `${allPrefix}${rule}`)
    .join('\n')
  return [
    `${allPrefix}*{box-sizing:border-box}`,
    `${allPrefix}h1,${allPrefix}h2,${allPrefix}p,${allPrefix}figure,${allPrefix}blockquote,${allPrefix}figcaption{margin:0}`,
    `${root}{margin:0;padding:0;background:${pal.bg};color:${pal.text};font-family:${stack};container-type:inline-size;-webkit-font-smoothing:antialiased}`,
    '.lp-hero{padding:72px 24px 56px;text-align:center}',
    `.lp-eyebrow{display:inline-block;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${accent};background:${rgba(accent, 0.12)};padding:6px 14px;border-radius:${r}}`,
    '.lp-headline{font-size:42px;line-height:1.15;font-weight:700;letter-spacing:-0.02em;margin:18px 0 0;overflow-wrap:anywhere}',
    `.lp-subhead{font-size:17px;line-height:1.65;color:${pal.muted};max-width:54ch;margin:16px auto 0;overflow-wrap:anywhere}`,
    `.lp-cta{display:inline-block;margin-top:28px;padding:13px 28px;background:${accent};color:#ffffff;font-size:15px;font-weight:600;line-height:1;text-decoration:none;border-radius:${r};transition:filter 0.15s ease}`,
    '.lp-cta:hover{filter:brightness(0.92)}',
    `.lp-cta:focus-visible{outline:2px solid ${accent};outline-offset:2px}`,
    '.lp-features{max-width:880px;margin:0 auto;padding:8px 24px 56px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}',
    `.lp-feature{padding:20px;border:1px solid ${rgba(accent, 0.35)};border-radius:${r};background:${pal.card}}`,
    '.lp-feature-title{font-size:16px;font-weight:600;overflow-wrap:anywhere}',
    `.lp-feature-blurb{font-size:14px;line-height:1.6;color:${pal.muted};margin-top:8px;overflow-wrap:anywhere}`,
    `.lp-proof{padding:52px 24px;background:${rgba(accent, 0.08)};text-align:center}`,
    '.lp-quote{font-size:19px;line-height:1.6;font-style:italic;max-width:52ch;margin:0 auto;overflow-wrap:anywhere}',
    `.lp-attribution{margin-top:14px;font-size:13px;color:${pal.muted};overflow-wrap:anywhere}`,
    `.lp-footer{padding:36px 24px 44px;text-align:center;font-size:13px;color:${pal.muted}}`,
    '.lp-footer-text{overflow-wrap:anywhere}',
    `.lp-footer-link{color:${accent};text-decoration:underline;text-underline-offset:2px}`,
    '.lp-footer-link:hover{opacity:0.8}',
    `.lp-built{margin-top:12px;font-size:11px;color:${pal.muted}}`,
    `.lp-built a{color:${pal.muted};text-decoration:underline;text-underline-offset:2px}`,
    `.lp-built a:hover{color:${accent}}`,
    `@container (max-width:480px){\n${phoneRules}\n}`,
  ].join('\n')
}

/** The body markup — the single source both the preview and the export
 *  render, so they cannot drift apart. Blank fields are left out; a CTA or
 *  footer link without a usable address never becomes a dead anchor, and a
 *  feature card with nothing in it never becomes an empty box. */
function buildBody(data: LandingData): string {
  const parts: string[] = []

  const eyebrow = data.eyebrow.trim()
  const headline = data.headline.trim()
  const subhead = data.subhead.trim()
  const ctaLabel = data.ctaLabel.trim()
  const ctaHref = normalizeUrl(data.ctaHref).url
  const heroBits: string[] = []
  if (eyebrow) heroBits.push(`<p class="lp-eyebrow">${escapeHtml(eyebrow)}</p>`)
  if (headline) heroBits.push(`<h1 class="lp-headline">${escapeHtml(headline)}</h1>`)
  if (subhead) heroBits.push(`<p class="lp-subhead">${escapeHtml(subhead).replace(/\n/g, '<br>')}</p>`)
  if (ctaLabel && ctaHref) {
    heroBits.push(
      `<a class="lp-cta" href="${escapeHtml(ctaHref)}" target="_blank" rel="noopener">${escapeHtml(ctaLabel)}</a>`,
    )
  }
  if (heroBits.length > 0) parts.push(`<header class="lp-hero">${heroBits.join('\n')}</header>`)

  const cards = data.features
    .map((f) => ({ title: f.title.trim(), blurb: f.blurb.trim() }))
    .filter((f) => f.title !== '' || f.blurb !== '')
  if (cards.length > 0) {
    parts.push(
      '<section class="lp-features" aria-label="Features">' +
        cards
          .map((c) => {
            const title = c.title ? `<h2 class="lp-feature-title">${escapeHtml(c.title)}</h2>` : ''
            const blurb = c.blurb ? `<p class="lp-feature-blurb">${escapeHtml(c.blurb)}</p>` : ''
            return `<article class="lp-feature">${title}${blurb}</article>`
          })
          .join('') +
        '</section>',
    )
  }

  const quote = data.quote.trim()
  const attribution = data.attribution.trim()
  const proofBits: string[] = []
  if (quote) proofBits.push(`<blockquote class="lp-quote">${escapeHtml(quote)}</blockquote>`)
  if (attribution) proofBits.push(`<figcaption class="lp-attribution">${escapeHtml(attribution)}</figcaption>`)
  if (proofBits.length > 0) parts.push(`<figure class="lp-proof">${proofBits.join('\n')}</figure>`)

  const footerText = data.footerText.trim()
  const footerLabel = data.footerLabel.trim()
  const footerHref = normalizeUrl(data.footerUrl).url
  const footerBits: string[] = []
  if (footerText || (footerLabel && footerHref)) {
    let line = ''
    if (footerText) line += escapeHtml(footerText)
    if (footerLabel && footerHref) {
      line += `${footerText ? ' ' : ''}<a class="lp-footer-link" href="${escapeHtml(footerHref)}" target="_blank" rel="noopener">${escapeHtml(footerLabel)}</a>`
    }
    footerBits.push(`<p class="lp-footer-text">${line}</p>`)
  }
  footerBits.push('<p class="lp-built">Built with <a href="https://shareonweb.vercel.app">ShareOnWeb</a></p>')
  parts.push(`<footer class="lp-footer">${footerBits.join('\n')}</footer>`)

  return parts.join('\n')
}

/** THE one builder, with two consumers: the export wraps what this returns
 *  into a standalone document, and the preview injects the very same html
 *  and css into the frame (scoped to an id, so no rule leaks onto the tool
 *  page). Pass a scope for the preview; the default body root is the
 *  export's. */
function buildPageHtml(page: StoredPage, scope?: { root: string; allPrefix: string }): { html: string; css: string } {
  const root = scope?.root ?? 'body'
  const allPrefix = scope?.allPrefix ?? ''
  return { html: buildBody(page.data), css: buildCss(page.theme, root, allPrefix) }
}

/** The full standalone document: doctype, inline style, the headline as the
 *  title, zero JavaScript, no external requests. Opened from disk it behaves
 *  exactly as it does from a host. */
function buildDocument(page: StoredPage): string {
  const built = buildPageHtml(page)
  const title = escapeHtml(page.data.headline.trim() || 'Landing page')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    '<style>',
    built.css,
    '</style>',
    '</head>',
    '<body>',
    built.html,
    '</body>',
    '</html>',
  ].join('\n')
}

/** Read the key back, the bio page's way: validate every field, drop what
 *  doesn't validate, pad or trim the feature rows back into the three-to-six
 *  band — a corrupt or half-written key never becomes a broken page. */
function loadStored(): StoredPage | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const d = (typeof e.data === 'object' && e.data !== null && !Array.isArray(e.data) ? e.data : {}) as Record<string, unknown>
    const t = (typeof e.theme === 'object' && e.theme !== null && !Array.isArray(e.theme) ? e.theme : {}) as Record<string, unknown>
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const isAccent = (v: unknown): v is AccentKey =>
      v === 'amber' || v === 'rose' || v === 'teal' || v === 'violet' || v === 'green' || v === 'orange'
    const features: FeatureItem[] = (Array.isArray(d.features) ? d.features : [])
      .filter((f): f is Record<string, unknown> => typeof f === 'object' && f !== null)
      .slice(0, MAX_FEATURES)
      .map((f) => ({ id: str(f.id) || mkId(), title: str(f.title), blurb: str(f.blurb) }))
    while (features.length < MIN_FEATURES) features.push({ id: mkId(), title: '', blurb: '' })
    return {
      data: {
        eyebrow: str(d.eyebrow),
        headline: str(d.headline),
        subhead: str(d.subhead),
        ctaLabel: str(d.ctaLabel),
        ctaHref: str(d.ctaHref),
        features,
        quote: str(d.quote),
        attribution: str(d.attribution),
        footerText: str(d.footerText),
        footerLabel: str(d.footerLabel),
        footerUrl: str(d.footerUrl),
      },
      theme: {
        accent: isAccent(t.accent) ? t.accent : 'amber',
        mode: t.mode === 'dark' ? 'dark' : 'light',
        corner: t.corner === 'sharp' || t.corner === 'pill' ? t.corner : 'rounded',
        font: t.font === 'mono' || t.font === 'serif' ? t.font : 'sans',
      },
    }
  } catch {
    return null
  }
}

// ---------- small components ----------

/** The theme's segmented choices, in the catalog's chip style — buttons with
 *  aria-pressed, not select dropdowns, so every state is visible at once. */
function ChoiceRow<K extends string>({ label, options, value, onChange }: {
  label: string
  options: ReadonlyArray<{ key: K; name: string }>
  value: K
  onChange: (key: K) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={value === o.key}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              value === o.key ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
            )}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- the tool ----------

export function LandingPageTool() {
  // Defaults on both server and client for the first render; the stored page
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [page, setPage] = useState<StoredPage>(EMPTY_PAGE)
  const [frame, setFrame] = useState<FrameKey>('desktop')
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty page.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(page))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [page, loaded])

  // Load once after mount, via the house deferred probe (the project
  // planner's pattern): the empty first render is what keeps SSR and
  // hydration identical, and the setState moves into a timeout so it is
  // never synchronous inside the effect body. An empty storage is a first
  // visit, and a first visit loads the sample landing.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) setPage(stored)
      else setPage(samplePage())
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const setData = (patch: Partial<LandingData>) =>
    setPage((cur) => ({ ...cur, data: { ...cur.data, ...patch } }))

  const setTheme = (patch: Partial<LandingTheme>) =>
    setPage((cur) => ({ ...cur, theme: { ...cur.theme, ...patch } }))

  const updateFeature = (id: string, patch: Partial<Omit<FeatureItem, 'id'>>) =>
    setData({ features: page.data.features.map((f) => (f.id === id ? { ...f, ...patch } : f)) })

  const removeFeature = (id: string) => {
    if (page.data.features.length <= MIN_FEATURES) return
    setData({ features: page.data.features.filter((f) => f.id !== id) })
  }

  const addFeature = () => {
    if (page.data.features.length >= MAX_FEATURES) return
    setData({ features: [...page.data.features, { id: mkId(), title: '', blurb: '' }] })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setPage(EMPTY_PAGE)
  }

  // One builder, two consumers: the frame below injects the exact markup and
  // stylesheet that buildDocument wraps into the file, only rooted at the
  // preview scope's id so no rule can leak onto this tool page.
  const exportHtml = useMemo(() => buildDocument(page), [page])
  const previewHtml = useMemo(() => {
    const built = buildPageHtml(page, { root: `#${PREVIEW_ROOT}`, allPrefix: `#${PREVIEW_ROOT} ` })
    return `<style>${built.css}</style>${built.html}`
  }, [page])

  const data = page.data
  const features = data.features
  const atMin = features.length <= MIN_FEATURES
  const atMax = features.length >= MAX_FEATURES
  const ctaNorm = normalizeUrl(data.ctaHref)
  const footerNorm = normalizeUrl(data.footerUrl)
  const hasContent =
    data.eyebrow.trim() !== '' ||
    data.headline.trim() !== '' ||
    data.subhead.trim() !== '' ||
    data.ctaLabel.trim() !== '' ||
    data.ctaHref.trim() !== '' ||
    features.some((f) => f.title.trim() !== '' || f.blurb.trim() !== '') ||
    data.quote.trim() !== '' ||
    data.attribution.trim() !== '' ||
    data.footerText.trim() !== '' ||
    data.footerLabel.trim() !== '' ||
    data.footerUrl.trim() !== ''
  const themeTouched =
    page.theme.accent !== EMPTY_PAGE.theme.accent ||
    page.theme.mode !== EMPTY_PAGE.theme.mode ||
    page.theme.corner !== EMPTY_PAGE.theme.corner ||
    page.theme.font !== EMPTY_PAGE.theme.font

  const downloadHtml = () => {
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'landing-page.html')
    } catch {
      toast.error('Could not build the download, try again')
    }
  }

  const copyHtml = async () => {
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setPage(samplePage())}
        >
          <RotateCcw className="size-4" aria-hidden="true" /> Fill a sample
        </Button>
        {(hasContent || themeTouched) && (
          <TwoStepClear
            question="Delete the draft, its theme and the stored build from this browser?"
            confirmLabel="Clear"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="landing-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Clear everything
              </>
            }
          />
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_540px]">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="landing-hero-form">
            <p className="text-xs font-medium text-muted-foreground">The hero</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="lp-eyebrow">Eyebrow line (optional)</Label>
                <Input
                  id="lp-eyebrow"
                  value={data.eyebrow}
                  onChange={(e) => setData({ eyebrow: e.target.value })}
                  placeholder="Now in public beta"
                  maxLength={40}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="lp-headline">Headline</Label>
                <Input
                  id="lp-headline"
                  value={data.headline}
                  onChange={(e) => setData({ headline: e.target.value })}
                  placeholder="Invoices that write themselves"
                  maxLength={90}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="lp-subhead">Subhead</Label>
                <Textarea
                  id="lp-subhead"
                  value={data.subhead}
                  onChange={(e) => setData({ subhead: e.target.value })}
                  placeholder="One or two sentences on what it does and for whom."
                  rows={3}
                  maxLength={240}
                  className="mt-1.5"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="lp-cta-label">CTA label</Label>
                  <Input
                    id="lp-cta-label"
                    value={data.ctaLabel}
                    onChange={(e) => setData({ ctaLabel: e.target.value })}
                    placeholder="See a sample invoice"
                    maxLength={40}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="lp-cta-href">CTA address</Label>
                  <Input
                    id="lp-cta-href"
                    value={data.ctaHref}
                    onChange={(e) => setData({ ctaHref: e.target.value })}
                    placeholder="Where the button goes (https://…)"
                    className="mt-1.5"
                  />
                </div>
              </div>
              {ctaNorm.applied && (
                <p className="text-xs text-muted-foreground">
                  No scheme typed, so https:// is added on export: {ctaNorm.url}
                </p>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              mailto: is allowed for the CTA; a CTA with a label but no address is left out of the export. Blank fields are
              left out too, including the page&apos;s &lt;title&gt;, which takes the headline.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="landing-features-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The feature cards</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {features.length} of {MIN_FEATURES} to {MAX_FEATURES}
              </p>
            </div>
            <div className="mt-3 space-y-3">
              {features.map((f, i) => {
                const name = f.title.trim() || `card ${i + 1}`
                return (
                  <div key={f.id} className="rounded-lg border bg-background p-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1 space-y-2">
                        <Input
                          value={f.title}
                          onChange={(e) => updateFeature(f.id, { title: e.target.value })}
                          placeholder="What the card says"
                          aria-label={`Title of ${name}`}
                          maxLength={70}
                          className="h-9 text-sm"
                        />
                        <Textarea
                          value={f.blurb}
                          onChange={(e) => updateFeature(f.id, { blurb: e.target.value })}
                          placeholder="One line under the title."
                          aria-label={`Text of ${name}`}
                          rows={2}
                          maxLength={160}
                          className="text-sm"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-muted-foreground"
                        aria-label={`Remove ${name}`}
                        disabled={atMin}
                        onClick={() => removeFeature(f.id)}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addFeature} disabled={atMax}>
                <Plus className="size-4" aria-hidden="true" /> Add a card
              </Button>
            </div>
            {atMax ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_FEATURES} cards is the cap: three to six is the shape of a one-pager.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Three to six cards: the buttons stop at both ends, and a card with nothing in it is left out of the export.
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="landing-proof-form">
            <p className="text-xs font-medium text-muted-foreground">The proof band</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="lp-quote">The quote</Label>
                <Textarea
                  id="lp-quote"
                  value={data.quote}
                  onChange={(e) => setData({ quote: e.target.value })}
                  placeholder="What a customer said, in their words."
                  rows={3}
                  maxLength={280}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="lp-attribution">Attribution</Label>
                <Input
                  id="lp-attribution"
                  value={data.attribution}
                  onChange={(e) => setData({ attribution: e.target.value })}
                  placeholder="Priya N., freelance illustrator"
                  maxLength={80}
                  className="mt-1.5"
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              The quote shows as typed on a full-width tinted band; the attribution shows under it. Blank fields are left out.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="landing-footer-form">
            <p className="text-xs font-medium text-muted-foreground">The footer</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="lp-footer-text">Contact line</Label>
                <Input
                  id="lp-footer-text"
                  value={data.footerText}
                  onChange={(e) => setData({ footerText: e.target.value })}
                  placeholder="Built by two people in Porto. Write to"
                  maxLength={120}
                  className="mt-1.5"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="lp-footer-label">Link text</Label>
                  <Input
                    id="lp-footer-label"
                    value={data.footerLabel}
                    onChange={(e) => setData({ footerLabel: e.target.value })}
                    placeholder="hello@yourdomain.example"
                    maxLength={60}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="lp-footer-url">Link address</Label>
                  <Input
                    id="lp-footer-url"
                    value={data.footerUrl}
                    onChange={(e) => setData({ footerUrl: e.target.value })}
                    placeholder="mailto:hello@yourdomain.example"
                    className="mt-1.5"
                  />
                </div>
              </div>
              {footerNorm.applied && (
                <p className="text-xs text-muted-foreground">
                  No scheme typed, so https:// is added on export: {footerNorm.url}
                </p>
              )}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              The link follows the same scheme rule: a bare domain gets https:// added on export, and a scheme typed in full
              (mailto:, https:) ships as typed. A small Built with ShareOnWeb line joins it at the foot.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The theme</p>
            <div className="mt-3 space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Accent</p>
                <div role="group" aria-label="Accent color" className="flex flex-wrap gap-2">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => setTheme({ accent: a.key })}
                      aria-pressed={page.theme.accent === a.key}
                      aria-label={`${a.label} accent`}
                      title={`${a.label} accent`}
                      style={{ backgroundColor: a.hex }}
                      className={cn(
                        'size-7 rounded-full border border-foreground/20 transition-shadow',
                        page.theme.accent === a.key && 'ring-2 ring-foreground/70 ring-offset-2 ring-offset-card',
                      )}
                    />
                  ))}
                </div>
              </div>
              <ChoiceRow label="Background" options={MODES} value={page.theme.mode} onChange={(key) => setTheme({ mode: key })} />
              <ChoiceRow label="Corners" options={CORNERS} value={page.theme.corner} onChange={(key) => setTheme({ corner: key })} />
              <ChoiceRow label="Typeface" options={FONTS} value={page.theme.font} onChange={(key) => setTheme({ font: key })} />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Four fixed choices, not a CSS playground: the export writes exactly these values into its stylesheet.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <p className="text-xs font-medium text-muted-foreground">The preview</p>
              <div role="group" aria-label="Preview width" className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setFrame('desktop')}
                  aria-pressed={frame === 'desktop'}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    frame === 'desktop' ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
                  )}
                >
                  <Monitor className="size-3.5" aria-hidden="true" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setFrame('phone')}
                  aria-pressed={frame === 'phone'}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                    frame === 'phone' ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
                  )}
                >
                  <Smartphone className="size-3.5" aria-hidden="true" /> Phone
                </button>
              </div>
            </div>
            <div className={cn('mx-auto w-full', frame === 'phone' && 'max-w-[390px]')}>
              <div data-testid="landing-preview" className="overflow-hidden rounded-2xl border bg-muted/40">
                <div className="flex items-center gap-2 border-b bg-card px-3 py-2">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                    <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                    <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                  </span>
                  <span className="ml-1 inline-flex min-w-0 items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground">
                    <Globe className="size-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">landing-page.html</span>
                  </span>
                </div>
                <div id={PREVIEW_ROOT} style={{ minHeight: 560 }} dangerouslySetInnerHTML={{ __html: previewHtml }} />
              </div>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Live preview: the same markup and stylesheet the export writes, at {frame === 'phone' ? 'phone' : 'desktop'} width.
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="landing-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml}>
                <Download className="size-4" aria-hidden="true" /> Download the HTML
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} aria-label="Copy the HTML">
                <Copy className="size-4" aria-hidden="true" />
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              landing-page.html: one self-contained file, zero JavaScript, no external requests. Drop it on GitHub Pages,
              Netlify or any static host and it works; opened straight from disk too.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: three to six feature cards is the whole range, the page ships text, color and spacing only (no
        images), and this tool hosts nothing; you download a file and drop it on a host yourself. The preview and the export
        share one builder, so the page you look at is the page you get; its links open in a new tab with
        rel=&quot;noopener&quot;, and the draft persists under kontivo-landing-v1 in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the page is built and exported locally, and the only thing stored is the draft itself in this browser under one localStorage key." />
    </div>
  )
}
