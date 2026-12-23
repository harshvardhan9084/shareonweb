'use client'

// Deck Builder — build a slide deck in this tab, present it fullscreen with
// the arrow keys, and export it as ONE standalone HTML file that runs from
// disk or any static host. Unlike the catalog's zero-JavaScript exports, that
// file carries a few named lines of inline JavaScript (arrow navigation, the
// two on-screen arrows and the slide counter), and the page says so where the
// download lives. One renderer draws every slide and feeds the consumers —
// the live 16:9 preview and the exported document are the two it is built
// around, with the present overlay and the print pages drinking from the same
// well — so the deck you look at is the deck you get. Storage is this browser
// only, under one localStorage key; nothing uploads, nothing syncs, and no
// room is opened: Present, the WebRTC tool, owns live showing, not this file.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Play,
  Plus,
  Presentation,
  Printer,
  Trash2,
  X,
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

type SlideType = 'title' | 'section' | 'bullets' | 'quote' | 'split' | 'note'

/** One slide holds every field the six types use; each type reads only its
 *  own, and blank fields are left out of the rendered slide. */
interface Slide {
  id: string
  type: SlideType
  /** title, section name, bullets heading, split heading */
  title: string
  /** title slide only */
  subtitle: string
  /** bullets, one per line as typed, up to MAX_BULLETS */
  items: string[]
  /** quote slide */
  quote: string
  attribution: string
  /** split columns, stored exactly as typed */
  left: string
  right: string
  /** note slide */
  statement: string
  footnote: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-deck-v1'
const MAX_SLIDES = 40
const MAX_BULLETS = 8

const SLIDE_TYPES: ReadonlyArray<{ key: SlideType; name: string; hint: string }> = [
  { key: 'title', name: 'Title', hint: 'A big title and a subtitle' },
  { key: 'section', name: 'Section', hint: 'One section name, printed very large' },
  { key: 'bullets', name: 'Bullets', hint: 'A heading and up to 8 points' },
  { key: 'quote', name: 'Quote', hint: 'A quotation and who said it' },
  { key: 'split', name: 'Split', hint: 'A heading and two short columns' },
  { key: 'note', name: 'Note', hint: 'A big statement and a small footnote' },
]

// The deck's fixed look: one warm dark ground, one amber accent, the system
// sans for structure and a serif face for quotations. Not a theme panel on
// purpose; the brief is the file, not the skins.
const DECK_BG = '#12100d'
const DECK_TEXT = '#f6f1e7'
const DECK_MUTED = '#a39e94'
const DECK_ACCENT = '#f59e0b'
const SANS_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
const SERIF_STACK = 'ui-serif, Georgia, Cambria, "Times New Roman", serif'

const PREVIEW_ROOT = 'deck-preview-scope'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRESENT_SEL = '#deck-present-stage'
const PRINT_ROOT = 'deck-print-root'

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

/** Escaped text where typed line breaks become real breaks. */
function escBr(s: string): string {
  return escapeHtml(s).replace(/\n/g, '<br>')
}

function rgba(hex: string, alpha: number): string {
  const n = hex.replace('#', '')
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function newSlide(type: SlideType): Slide {
  return {
    id: mkId(),
    type,
    title: '',
    subtitle: '',
    items: [],
    quote: '',
    attribution: '',
    left: '',
    right: '',
    statement: '',
    footnote: '',
  }
}

// A six-slide sample, one of each type, whose content doubles as the tool's
// own documentation: the shape is visible before a word is typed.
function sampleDeck(): Slide[] {
  return [
    { ...newSlide('title'), title: 'Deck Builder', subtitle: 'Six slide types, one file, nothing to install' },
    { ...newSlide('section'), title: 'How it works' },
    {
      ...newSlide('bullets'),
      title: 'What this tool does',
      items: [
        'Build slides in the editor on the left',
        'Watch the 16:9 preview as you type',
        'Present fullscreen with the arrow keys',
        'Export one HTML file that runs anywhere',
      ],
    },
    {
      ...newSlide('quote'),
      quote: 'A slide deck is a file you own, not an account you rent.',
      attribution: 'The rule this tool is built on',
    },
    {
      ...newSlide('split'),
      title: 'Two ways out of this tab',
      left:
        'Export deck.html and drop it on any static host, or open it straight from disk. The arrow keys keep working there.',
      right:
        'Print one slide per page and let the browser’s own dialog make the PDF. Landscape pages fit the 16:9 shape best.',
    },
    {
      ...newSlide('note'),
      statement: 'Everything happens in this tab.',
      footnote: 'The deck saves in this browser under kontivo-deck-v1. No account, no sync, no server.',
    },
  ]
}

/** What a slide list row prints as its summary line. */
function slideSummary(s: Slide): string {
  const firstBullet = s.items.map((i) => i.trim()).find((i) => i !== '')
  switch (s.type) {
    case 'title':
      return s.title.trim() || s.subtitle.trim() || 'Blank title slide'
    case 'section':
      return s.title.trim() || 'Blank section slide'
    case 'bullets':
      return s.title.trim() || firstBullet || 'Blank bullets slide'
    case 'quote':
      return s.quote.trim() || 'Blank quote slide'
    case 'split':
      return s.title.trim() || 'Blank split slide'
    case 'note':
      return s.statement.trim() || 'Blank note slide'
  }
}

// ---------- the renderer: one renderer, two consumers ----------
// slideMarkup() and deckCss() are the single source for what a slide is. The
// live 16:9 preview injects their output and buildDocument() writes the same
// output into the exported file — those are the two consumers the tool is
// built around. The present overlay and the print pages drink from the same
// well, so nothing about a slide is ever implemented twice and the panel
// cannot drift from the file.

function deckCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${DECK_BG};color:${DECK_TEXT};font-family:${SANS_STACK}}`,
    `${prefix}.dk-slide{position:relative;width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box;padding:7cqw 8cqw;background:${DECK_BG};print-color-adjust:exact;-webkit-print-color-adjust:exact}`,
    `${prefix}.dk-slide::before{content:"";position:absolute;top:0;left:0;width:100%;height:0.55cqw;min-height:2px;background:${DECK_ACCENT}}`,
    `${prefix}.dk-slide[hidden]{display:none!important}`,
    `${prefix}.dk-big{margin:0;font-weight:800;line-height:1.06;letter-spacing:-0.02em;overflow-wrap:anywhere}`,
    `${prefix}.dk-title-1{font-size:8.5cqw}`,
    `${prefix}.dk-section-1{font-size:12.5cqw;line-height:1.04}`,
    `${prefix}.dk-rule{width:11cqw;height:0.55cqw;min-height:2px;border-radius:999px;background:${DECK_ACCENT};margin-top:3.4cqw}`,
    `${prefix}.dk-sub{margin:2.6cqw 0 0;font-size:max(3.1cqw, 13px);font-weight:500;line-height:1.45;color:${DECK_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.dk-head{margin:0 0 4.4cqw;font-size:5.6cqw;font-weight:700;line-height:1.15;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.dk-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2.8cqw}`,
    `${prefix}.dk-list li{position:relative;padding-left:4.8cqw;font-size:max(3.4cqw, 13px);line-height:1.5;overflow-wrap:anywhere}`,
    `${prefix}.dk-list li::before{content:"";position:absolute;left:0;top:2cqw;width:2.4cqw;min-width:9px;height:0.5cqw;min-height:2px;border-radius:999px;background:${DECK_ACCENT}}`,
    `${prefix}.dk-quote-wrap{margin:0;border-left:0.6cqw solid ${DECK_ACCENT};padding-left:5cqw}`,
    `${prefix}.dk-quote{margin:0;font-family:${SERIF_STACK};font-style:italic;font-weight:500;font-size:max(6.6cqw, 18px);line-height:1.3;overflow-wrap:anywhere}`,
    `${prefix}.dk-attr{margin:3.2cqw 0 0;font-size:max(2.9cqw, 12px);color:${DECK_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.dk-cols{display:flex}`,
    `${prefix}.dk-col{flex:1 1 0;font-size:max(3.3cqw, 13px);line-height:1.55;overflow-wrap:anywhere}`,
    `${prefix}.dk-col-l{padding-right:5cqw}`,
    `${prefix}.dk-col-r{padding-left:5cqw;border-left:1px solid ${rgba(DECK_TEXT, 0.22)}}`,
    `${prefix}.dk-note{margin:0;font-size:8.8cqw;font-weight:800;line-height:1.14;letter-spacing:-0.02em;overflow-wrap:anywhere}`,
    `${prefix}.dk-foot{margin:3.8cqw 0 0;font-size:max(2.7cqw, 12px);line-height:1.5;color:${DECK_MUTED};overflow-wrap:anywhere}`,
    // The chrome exists only in the exported document: two arrows and a counter.
    `${prefix}.dk-chrome{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:2cqw;padding:2.2cqw 3.4cqw 2.6cqw}`,
    `${prefix}.dk-nav{appearance:none;border:1px solid ${rgba(DECK_TEXT, 0.28)};background:rgba(0, 0, 0, 0.4);color:${DECK_TEXT};width:max(7cqw, 38px);height:max(7cqw, 38px);border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:max(4cqw, 15px);line-height:1;cursor:pointer}`,
    `${prefix}.dk-nav:hover{border-color:${DECK_ACCENT};color:${DECK_ACCENT}}`,
    `${prefix}.dk-count{min-width:9cqw;text-align:center;font-size:max(3cqw, 13px);color:${DECK_MUTED};font-variant-numeric:tabular-nums}`,
  ].join('\n')
}

// The same stylesheet at three scopes. `prefix` roots every rule so none of
// them can leak onto the tool page; the export passes no prefix at all. The
// aspect ratio and size containment live here too, so every consumer gets a
// true 16:9 stage and the cqw-based type scales with the stage it sits in.
const PREVIEW_CSS = [
  deckCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{aspect-ratio:16 / 9;overflow:hidden;container-type:size}`,
].join('\n')

const PRESENT_CSS = [
  deckCss(PRESENT_SEL, `${PRESENT_SEL} `),
  `${PRESENT_SEL}{aspect-ratio:16 / 9;container-type:size}`,
].join('\n')

const PRINT_SCOPE_CSS = deckCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `)

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays one slide per page.
// The browser's own dialog does the PDF, and the button says so.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.dk-print-page{height:100vh;overflow:hidden;container-type:size}',
  '.dk-print-page:not(:last-child){page-break-after:always}',
  '}',
  '@page{size:landscape;margin:0}',
  PRINT_SCOPE_CSS,
].join('\n')

/** The markup for ONE slide. Both the preview panel and the exported document
 *  render this; blank fields are left out, so an untouched slide stays blank. */
function slideMarkup(slide: Slide, opts?: { index?: number; hidden?: boolean }): string {
  const parts: string[] = []
  const title = slide.title.trim()
  const subtitle = slide.subtitle.trim()
  const items = slide.items.map((i) => i.trim()).filter((i) => i !== '').slice(0, MAX_BULLETS)
  const quote = slide.quote.trim()
  const attribution = slide.attribution.trim()
  const left = slide.left.trim()
  const right = slide.right.trim()
  const statement = slide.statement.trim()
  const footnote = slide.footnote.trim()

  if (slide.type === 'title') {
    if (title) parts.push(`<h1 class="dk-big dk-title-1">${escapeHtml(title)}</h1>`)
    if (title) parts.push('<div class="dk-rule" aria-hidden="true"></div>')
    if (subtitle) parts.push(`<p class="dk-sub">${escapeHtml(subtitle)}</p>`)
  } else if (slide.type === 'section') {
    if (title) {
      parts.push(`<h1 class="dk-big dk-section-1">${escapeHtml(title)}</h1>`)
      parts.push('<div class="dk-rule" aria-hidden="true"></div>')
    }
  } else if (slide.type === 'bullets') {
    if (title) parts.push(`<h2 class="dk-head">${escapeHtml(title)}</h2>`)
    if (items.length > 0) {
      parts.push(`<ul class="dk-list">${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`)
    }
  } else if (slide.type === 'quote') {
    if (quote || attribution) {
      const inner = [
        quote ? `<blockquote class="dk-quote">${escapeHtml(quote)}</blockquote>` : '',
        attribution ? `<figcaption class="dk-attr">${escapeHtml(attribution)}</figcaption>` : '',
      ]
        .filter((s) => s !== '')
        .join('\n')
      parts.push(`<figure class="dk-quote-wrap">\n${inner}\n</figure>`)
    }
  } else if (slide.type === 'split') {
    if (title) parts.push(`<h2 class="dk-head">${escapeHtml(title)}</h2>`)
    if (left || right) {
      parts.push(
        `<div class="dk-cols"><div class="dk-col dk-col-l">${escBr(left)}</div><div class="dk-col dk-col-r">${escBr(right)}</div></div>`,
      )
    }
  } else {
    if (statement) parts.push(`<p class="dk-note">${escapeHtml(statement)}</p>`)
    if (footnote) parts.push(`<p class="dk-foot">${escapeHtml(footnote)}</p>`)
  }

  const idAttr = opts?.index !== undefined ? ` id="dk-s${opts.index}"` : ''
  const hiddenAttr = opts?.hidden ? ' hidden' : ''
  return `<section class="dk-slide"${idAttr}${hiddenAttr}>${parts.join('\n')}</section>`
}

/** The exported file's <title>: the first title slide's text, or a plain fallback. */
function exportTitle(slides: Slide[]): string {
  const first = slides.find((s) => s.type === 'title' && s.title.trim() !== '')
  return first ? first.title.trim() : 'Deck'
}

// The standalone document: doctype, inline stylesheet, every slide, the tiny
// chrome, and one small inline script — arrow-key navigation, the two
// on-screen arrows and the slide counter. That script is the whole of the
// file's JavaScript, and the footer comment inside the file says so, because
// every other export in this catalog carries zero JavaScript. Opened from
// disk it behaves exactly as it does from a host.
function buildDocument(slides: Slide[]): string {
  const n = slides.length
  const title = escapeHtml(exportTitle(slides))
  const sections = slides.map((s, i) => slideMarkup(s, { index: i, hidden: i > 0 })).join('\n')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    '<style>',
    'html,body{margin:0;height:100%}',
    'body{overflow:hidden;container-type:size}',
    deckCss('body'),
    '<\/style>',
    '</head>',
    '<body>',
    sections,
    '<div class="dk-chrome">',
    '<button class="dk-nav" id="dk-prev" type="button" aria-label="Previous slide">&#8249;</button>',
    `<div class="dk-count" id="dk-count">1 / ${n}</div>`,
    '<button class="dk-nav" id="dk-next" type="button" aria-label="Next slide">&#8250;</button>',
    '</div>',
    '<script>',
    '(function () {',
    `  var n = ${n}, c = 0`,
    '  var show = function (k) {',
    '    c = Math.max(0, Math.min(n - 1, k))',
    '    for (var j = 0; j < n; j++) { var s = document.getElementById("dk-s" + j); if (s) s.hidden = j !== c }',
    '    var t = document.getElementById("dk-count"); if (t) t.textContent = (c + 1) + " / " + n',
    '  }',
    '  var p = document.getElementById("dk-prev"), x = document.getElementById("dk-next")',
    '  if (p) p.addEventListener("click", function () { show(c - 1) })',
    '  if (x) x.addEventListener("click", function () { show(c + 1) })',
    '  document.addEventListener("keydown", function (e) {',
    '    if (e.key === "ArrowRight") show(c + 1)',
    '    else if (e.key === "ArrowLeft") show(c - 1)',
    '  })',
    '  show(0)',
    '})()',
    '<\/script>',
    '<!-- Built with ShareOnWeb’s Deck Builder. This file carries the few lines of inline JavaScript above — arrow-key navigation, the two on-screen arrows and the slide counter — and nothing else runs in it. Every other export in this catalog ships zero JavaScript; this one needs those few lines to present without a server, and it names the difference. -->',
    '</body>',
    '</html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to the sample — a corrupt or half-written key
 *  never becomes a broken page. */
function loadStored(): Slide[] | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.slides)) return null
    const typeKeys: readonly string[] = SLIDE_TYPES.map((t) => t.key)
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const slides: Slide[] = (e.slides as unknown[])
      .filter(isObj)
      .filter((r) => typeof r.type === 'string' && typeKeys.includes(r.type))
      .slice(0, MAX_SLIDES)
      .map((r) => {
        const items = Array.isArray(r.items)
          ? (r.items as unknown[]).filter((i): i is string => typeof i === 'string').slice(0, MAX_BULLETS)
          : []
        return {
          id: str(r.id) || mkId(),
          type: r.type as SlideType,
          title: str(r.title),
          subtitle: str(r.subtitle),
          items,
          quote: str(r.quote),
          attribution: str(r.attribution),
          left: str(r.left),
          right: str(r.right),
          statement: str(r.statement),
          footnote: str(r.footnote),
        }
      })
    return slides
  } catch {
    return null
  }
}

// ---------- the tool ----------

export function DeckBuilderTool() {
  // Defaults on both server and client for the first render; the stored deck
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [slides, setSlides] = useState<Slide[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [presenting, setPresenting] = useState(false)
  const [presentIdx, setPresentIdx] = useState(0)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty deck.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ slides }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [slides, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a deck is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setSlides(stored)
        setSelectedId(stored[0]?.id ?? null)
      } else {
        const sample = sampleDeck()
        setSlides(sample)
        setSelectedId(sample[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Present mode: plain React state, one keydown listener while the overlay
  // is up. Arrow keys move, Escape exits, nothing else runs.
  useEffect(() => {
    if (!presenting) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setPresentIdx((i) => Math.min(i + 1, slides.length - 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setPresentIdx((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Escape') {
        setPresenting(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [presenting, slides.length])

  useEffect(() => {
    if (!presenting) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [presenting])

  const currentIdx = Math.max(0, slides.findIndex((s) => s.id === selectedId))
  const current = slides[currentIdx] ?? null
  const presentSlide = presenting ? (slides[Math.min(presentIdx, slides.length - 1)] ?? null) : null

  const updateSlide = (id: string, patch: Partial<Omit<Slide, 'id'>>) =>
    setSlides((cur) => cur.map((s) => (s.id === id ? { ...s, ...patch } : s)))

  const moveSlide = (id: string, dir: -1 | 1) => {
    setSlides((cur) => {
      const idx = cur.findIndex((s) => s.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const duplicateSlide = (id: string) => {
    const idx = slides.findIndex((s) => s.id === id)
    if (idx < 0 || slides.length >= MAX_SLIDES) return
    const copy: Slide = { ...slides[idx], id: mkId() }
    const next = [...slides]
    next.splice(idx + 1, 0, copy)
    setSlides(next)
    setSelectedId(copy.id)
  }

  const removeSlide = (id: string) => {
    const idx = slides.findIndex((s) => s.id === id)
    if (idx < 0) return
    const next = slides.filter((s) => s.id !== id)
    setSlides(next)
    setSelectedId(next[Math.min(idx, next.length - 1)]?.id ?? null)
  }

  const addSlide = () => {
    if (slides.length >= MAX_SLIDES) return
    const slide = newSlide(current?.type ?? 'title')
    setSlides([...slides, slide])
    setSelectedId(slide.id)
  }

  const setBullets = (text: string) => {
    if (!current) return
    updateSlide(current.id, { items: text.split('\n').slice(0, MAX_BULLETS) })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setSlides([])
    setSelectedId(null)
  }

  const loadSample = () => {
    const sample = sampleDeck()
    setSlides(sample)
    setSelectedId(sample[0]?.id ?? null)
  }

  const openPresent = () => {
    if (slides.length === 0) return
    setPresentIdx(currentIdx)
    setPresenting(true)
  }
  const presentPrev = () => setPresentIdx((i) => Math.max(0, i - 1))
  const presentNext = () => setPresentIdx((i) => Math.min(slides.length - 1, i + 1))

  // One renderer, two consumers: the preview injects the same slide markup
  // the export writes, and the export writes the very same two functions'
  // output into the standalone document.
  const currentMarkup = useMemo(() => (current ? slideMarkup(current) : ''), [current])
  const exportHtml = useMemo(() => (slides.length > 0 ? buildDocument(slides) : ''), [slides])

  const hasDeck = slides.length > 0
  const atCap = slides.length >= MAX_SLIDES
  const typeName = (key: SlideType) => SLIDE_TYPES.find((t) => t.key === key)?.name ?? 'Slide'

  const downloadHtml = () => {
    if (!hasDeck) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'deck.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasDeck) return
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
      <style>{`
        .deck-scroll{scrollbar-width:thin;scrollbar-color:rgba(0,0,0,0.28) transparent}
        .deck-scroll::-webkit-scrollbar{width:6px}
        .deck-scroll::-webkit-scrollbar-thumb{background:rgba(0,0,0,0.28);border-radius:999px}
        .deck-scroll::-webkit-scrollbar-track{background:transparent}
      `}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
          <Presentation className="size-4" aria-hidden="true" /> Load the sample deck
        </Button>
        {hasDeck && (
          <TwoStepClear
            question="Delete every slide and the stored deck from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="deck-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Clear everything
              </>
            }
          />
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="deck-slide-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The slides</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {slides.length} of {MAX_SLIDES}
              </p>
            </div>
            {hasDeck ? (
              <div className="deck-scroll mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                {slides.map((s, i) => {
                  const selected = s.id === selectedId
                  return (
                    <div
                      key={s.id}
                      className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}
                    >
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(s.id)}
                          aria-current={selected ? 'true' : undefined}
                          aria-label={`Go to slide ${i + 1}: ${slideSummary(s)}`}
                          className="min-w-0 flex-1 rounded-md text-left"
                        >
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {i + 1} · {typeName(s.type)}
                          </span>
                          <span className="mt-0.5 block truncate text-sm">{slideSummary(s)}</span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Move slide ${i + 1} up`}
                            disabled={i === 0}
                            onClick={() => moveSlide(s.id, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Move slide ${i + 1} down`}
                            disabled={i === slides.length - 1}
                            onClick={() => moveSlide(s.id, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Duplicate slide ${i + 1}`}
                            disabled={atCap}
                            onClick={() => duplicateSlide(s.id)}
                          >
                            <Copy className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-muted-foreground"
                            aria-label={`Delete slide ${i + 1}`}
                            onClick={() => removeSlide(s.id)}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                No slides yet. Add one below, or load the sample deck to see the shape.
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addSlide} disabled={atCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a slide
              </Button>
            </div>
            {atCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_SLIDES} slides is the cap; a deck that long wants splitting anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_SLIDES} slides. Rows reorder, duplicate and delete; the selected slide edits below.
              </p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="deck-slide-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Slide {currentIdx + 1} of {slides.length}
                </p>
                <p className="text-xs text-muted-foreground">{typeName(current.type)}</p>
              </div>
              <div className="mt-3">
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Slide type</p>
                <div role="group" aria-label="Slide type" className="flex flex-wrap gap-1.5">
                  {SLIDE_TYPES.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      title={t.hint}
                      aria-pressed={current.type === t.key}
                      onClick={() => updateSlide(current.id, { type: t.key })}
                      className={cn(
                        'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                        current.type === t.key
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'bg-card text-foreground/80 hover:bg-muted/60',
                      )}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {SLIDE_TYPES.find((t) => t.key === current.type)?.hint}
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {current.type === 'title' && (
                  <>
                    <div>
                      <Label htmlFor="deck-f-title">Title</Label>
                      <Input
                        id="deck-f-title"
                        value={current.title}
                        onChange={(e) => updateSlide(current.id, { title: e.target.value })}
                        placeholder="The one thing this slide says"
                        maxLength={120}
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deck-f-subtitle">Subtitle</Label>
                      <Input
                        id="deck-f-subtitle"
                        value={current.subtitle}
                        onChange={(e) => updateSlide(current.id, { subtitle: e.target.value })}
                        placeholder="A supporting line, a date, a name"
                        maxLength={160}
                        className="mt-1.5"
                      />
                    </div>
                  </>
                )}
                {current.type === 'section' && (
                  <div>
                    <Label htmlFor="deck-f-section">Section name</Label>
                    <Input
                      id="deck-f-section"
                      value={current.title}
                      onChange={(e) => updateSlide(current.id, { title: e.target.value })}
                      placeholder="Part two"
                      maxLength={80}
                      className="mt-1.5"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">Prints very large; a few words carry it.</p>
                  </div>
                )}
                {current.type === 'bullets' && (
                  <>
                    <div>
                      <Label htmlFor="deck-f-head-b">Heading</Label>
                      <Input
                        id="deck-f-head-b"
                        value={current.title}
                        onChange={(e) => updateSlide(current.id, { title: e.target.value })}
                        placeholder="What this section covers"
                        maxLength={120}
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="deck-f-bullets">Bullet points</Label>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {current.items.length} of {MAX_BULLETS} lines
                        </span>
                      </div>
                      <Textarea
                        id="deck-f-bullets"
                        value={current.items.join('\n')}
                        onChange={(e) => setBullets(e.target.value)}
                        rows={6}
                        maxLength={2000}
                        placeholder={'One point per line\nUp to eight lines'}
                        className="mt-1.5"
                      />
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        One point per line, up to {MAX_BULLETS}; a ninth line will not stick, and empty lines are skipped on
                        the slide.
                      </p>
                    </div>
                  </>
                )}
                {current.type === 'quote' && (
                  <>
                    <div>
                      <Label htmlFor="deck-f-quote">Quotation</Label>
                      <Textarea
                        id="deck-f-quote"
                        value={current.quote}
                        onChange={(e) => updateSlide(current.id, { quote: e.target.value })}
                        rows={4}
                        maxLength={600}
                        placeholder="The words themselves"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deck-f-attr">Attribution</Label>
                      <Input
                        id="deck-f-attr"
                        value={current.attribution}
                        onChange={(e) => updateSlide(current.id, { attribution: e.target.value })}
                        placeholder="Who said it, or where"
                        maxLength={120}
                        className="mt-1.5"
                      />
                    </div>
                  </>
                )}
                {current.type === 'split' && (
                  <>
                    <div>
                      <Label htmlFor="deck-f-head-s">Heading</Label>
                      <Input
                        id="deck-f-head-s"
                        value={current.title}
                        onChange={(e) => updateSlide(current.id, { title: e.target.value })}
                        placeholder="The two sides of it"
                        maxLength={120}
                        className="mt-1.5"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="deck-f-left">Left column</Label>
                        <Textarea
                          id="deck-f-left"
                          value={current.left}
                          onChange={(e) => updateSlide(current.id, { left: e.target.value })}
                          rows={5}
                          maxLength={700}
                          className="mt-1.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="deck-f-right">Right column</Label>
                        <Textarea
                          id="deck-f-right"
                          value={current.right}
                          onChange={(e) => updateSlide(current.id, { right: e.target.value })}
                          rows={5}
                          maxLength={700}
                          className="mt-1.5"
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Short text works best; line breaks become the column’s paragraphs.
                    </p>
                  </>
                )}
                {current.type === 'note' && (
                  <>
                    <div>
                      <Label htmlFor="deck-f-statement">Statement</Label>
                      <Textarea
                        id="deck-f-statement"
                        value={current.statement}
                        onChange={(e) => updateSlide(current.id, { statement: e.target.value })}
                        rows={2}
                        maxLength={220}
                        placeholder="One sentence, printed huge"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="deck-f-footnote">Footnote</Label>
                      <Input
                        id="deck-f-footnote"
                        value={current.footnote}
                        onChange={(e) => updateSlide(current.id, { footnote: e.target.value })}
                        placeholder="The small print beneath it"
                        maxLength={240}
                        className="mt-1.5"
                      />
                    </div>
                  </>
                )}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Blank fields are left out of the slide; switching types keeps what you typed.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The 16:9 preview</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={openPresent}
                disabled={!hasDeck}
                aria-label="Present the deck fullscreen in this tab"
              >
                <Play className="size-4" aria-hidden="true" /> Present
              </Button>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="deck-preview">
              {current ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: currentMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Presentation className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No slides yet. Add one, or load the sample deck.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes, drawn at 16:9.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="deck-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasDeck}>
                <Download className="size-4" aria-hidden="true" /> Download deck.html
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasDeck} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file: inline styles plus a few lines of inline JavaScript for the arrow keys, the on-screen
              arrows and the slide counter. That script is the only JavaScript the file carries, and the file says so itself;
              the catalog’s other exports ship zero. It presents from disk or any static host, no server behind it.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="deck-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasDeck}>
                <Printer className="size-4" aria-hidden="true" /> Print the deck
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One slide per page; the browser’s own dialog does the PDF. Turn on background graphics there, and pick landscape
              for the 16:9 shape.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_SLIDES} slides is the cap and bullet slides take {MAX_BULLETS} points each; the export carries
        a few lines of inline JavaScript (arrow keys, on-screen arrows, slide counter) and that is the whole script, readable
        in the file; and the deck persists under kontivo-deck-v1 in this browser only, one browser, no account, no sync. For
        showing a screen live to other people there is Present, the WebRTC room tool; Deck Builder owns the deck file itself
        and never opens a room: nothing here touches the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the deck is built, presented and exported locally, and the only thing stored is the deck itself in this browser under one localStorage key." />

      {/* Print-only: one slide per page, laid out from the same renderer
          output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {slides.map((s) => (
          <div key={s.id} className="dk-print-page" dangerouslySetInnerHTML={{ __html: slideMarkup(s) }} />
        ))}
      </div>

      {presenting && presentSlide && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center gap-3 bg-black p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Present mode, fullscreen in this tab"
        >
          <style>{PRESENT_CSS}</style>
          <div className="flex w-full flex-1 min-h-0 items-center justify-center">
            <div
              id={PRESENT_SEL.slice(1)}
              className="overflow-hidden rounded-lg border border-white/10"
              style={{ width: 'min(100%, calc((100vh - 11rem) * 16 / 9))' }}
              dangerouslySetInnerHTML={{ __html: slideMarkup(presentSlide) }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 border-white/25 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white"
              onClick={presentPrev}
              disabled={presentIdx === 0}
              aria-label="Previous slide"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <p className="min-w-16 text-center text-sm tabular-nums text-white/70" aria-live="polite">
              {presentIdx + 1} / {slides.length}
            </p>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 border-white/25 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white"
              onClick={presentNext}
              disabled={presentIdx === slides.length - 1}
              aria-label="Next slide"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-3 text-white/70 hover:bg-white/15 hover:text-white"
              onClick={() => setPresenting(false)}
            >
              <X className="size-4" aria-hidden="true" /> Exit
            </Button>
          </div>
          <p className="text-xs text-white/40">Arrow keys move the slides; Escape exits. Nothing leaves this window.</p>
        </div>
      )}
    </div>
  )
}
