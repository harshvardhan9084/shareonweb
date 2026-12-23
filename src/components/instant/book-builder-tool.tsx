'use client'

// Book Builder — build a multi-chapter book in this tab, read it fullscreen,
// and export it as ONE standalone HTML file with zero JavaScript: the cover,
// a table of contents built from your own chapter titles, every chapter with
// prev/next anchor links at the foot. One renderer lays every chapter out in
// the book's real typography and feeds the consumers — the live preview, the
// read overlay, the export and the print pages all drink from the same well,
// so the book you look at is the book you get. Storage is this browser only,
// under one localStorage key; nothing uploads, nothing syncs. The neighbors
// are named: Markdown Studio owns the single document, Deck Builder owns the
// talk, Landing Page Builder owns the product one-pager, and the EPUB Reader
// reads files — this one builds yours.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Plus,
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

interface BookMeta {
  title: string
  author: string
  tagline: string
  dedication: string
}

/** One chapter: a title and a plain-text body where a blank line is the
 *  paragraph break. No formatting syntax — the book's look is the tool's. */
interface Chapter {
  id: string
  title: string
  body: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-book-v1'
const MAX_CHAPTERS = 60
const MAX_BODY = 20000
/** The reading estimate's pace: 220 words a minute, the common prose figure. */
const WORDS_PER_MINUTE = 220

// The book's fixed look: a warm paper ground, ink text, one brown accent,
// and a serif face for everything — not a theme panel on purpose; the brief
// is the file, not the skins.
const BOOK_BG = '#fbf7ee'
const BOOK_TEXT = '#211a12'
const BOOK_MUTED = '#6f6455'
const BOOK_ACCENT = '#8b5e2a'
const SERIF_STACK = 'ui-serif, Georgia, Cambria, "Times New Roman", serif'

const PREVIEW_ROOT = 'book-preview-scope'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const READ_SEL = '#book-read-stage'
const PRINT_ROOT = 'book-print-root'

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

function newChapter(): Chapter {
  return { id: mkId(), title: '', body: '' }
}

function wordCount(s: string): number {
  const t = s.trim()
  return t === '' ? 0 : t.split(/\s+/).length
}

/** The body's paragraphs: split on blank lines, hard line breaks inside a
 *  paragraph become real breaks. Everything escaped. */
function paragraphHtml(body: string): string {
  const paras = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p !== '')
  return paras.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('\n')
}

// A four-chapter sample whose content doubles as the tool's own
// documentation: the shape is visible before a word is typed.
function sampleBook(): { meta: BookMeta; chapters: Chapter[] } {
  const meta: BookMeta = {
    title: 'A Short Book About This Tool',
    author: 'Harsh',
    tagline: 'Chapters in, one file out',
    dedication: 'For everyone whose book is still forty notes in a phone.',
  }
  const chapters: Chapter[] = [
    {
      ...newChapter(),
      title: 'The chapter pile',
      body:
        'Every book starts as a pile. Notes app entries, text files named final_v2, a folder of chapters with numbers nobody re-checked. The pile is fine; the problem is that a pile cannot be handed to anyone.\n\nThis tool turns the pile into a book: chapters in order, a cover on the front, a table of contents built from your own titles, and one file at the end that opens anywhere.',
    },
    {
      ...newChapter(),
      title: 'A blank line is a paragraph',
      body:
        'There is no formatting syntax here, on purpose. You type plain text. When you want a new paragraph, you leave a blank line, and that is the whole system.\n\nThe reasoning is boring and firm: a book you can hand to someone should not require them to learn your markup first. The reader meets sentences, not asterisks.',
    },
    {
      ...newChapter(),
      title: 'What the export carries',
      body:
        'The export is one HTML file with no JavaScript in it. The cover, the contents page and the chapters are all plain markup with the styles inline, and the chapters link forward and back with ordinary anchors.\n\nThat means the file runs from disk, from a USB stick, from any static host, and from a phone browser, exactly the same. Nothing here needs a server, so nothing here can break when the server does.',
    },
    {
      ...newChapter(),
      title: 'Where the book lives',
      body:
        'The draft persists in this browser under one storage key, so closing the tab does not lose it. It does not sync, because sync would need an account, and an account would need a server.\n\nClear everything deletes the draft and the key together, with a confirm step in between, the way a delete should work. The book was always yours; the tool just formats it.',
    },
  ]
  return { meta, chapters }
}

function chapterSummary(c: Chapter): string {
  const firstPara = c.body.split(/\n{2,}/).map((p) => p.trim()).find((p) => p !== '')
  return c.title.trim() || (firstPara ? firstPara.slice(0, 60) : 'Blank chapter')
}

// ---------- the renderer: one renderer, every consumer ----------
// bookCss(), chapterMarkup(), coverMarkup() and tocMarkup() are the single
// source for what this book is. The live preview, the read overlay, the
// exported document and the print pages all render their output, so nothing
// about a page is ever implemented twice and the panel cannot drift from
// the file.

function bookCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${BOOK_BG};color:${BOOK_TEXT};font-family:${SERIF_STACK};line-height:1.72}`,
    `${prefix}.bk-page{box-sizing:border-box;padding:2.6rem 1.9rem;background:${BOOK_BG}}`,
    `${prefix}.bk-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${BOOK_ACCENT}}`,
    `${prefix}.bk-cover{min-height:70vh;display:flex;flex-direction:column;justify-content:center;text-align:center;gap:.4rem}`,
    `${prefix}.bk-cover-title{margin:0;font-size:2.5rem;line-height:1.12;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.bk-rule{width:4.5rem;height:3px;border-radius:999px;background:${BOOK_ACCENT};margin:.9rem auto}`,
    `${prefix}.bk-cover-author{margin:0;font-size:1.15rem;color:${BOOK_MUTED}}`,
    `${prefix}.bk-cover-tagline{margin:.8rem 0 0;font-size:.95rem;font-style:italic;color:${BOOK_MUTED}}`,
    `${prefix}.bk-dedication{margin:0 0 2.4rem;text-align:center;font-style:italic;color:${BOOK_MUTED};font-size:.95rem}`,
    `${prefix}.bk-toc-title{margin:0 0 1.2rem;font-size:1.5rem;font-weight:700}`,
    `${prefix}.bk-toc{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.55rem}`,
    `${prefix}.bk-toc a{display:flex;gap:.8rem;align-items:baseline;color:${BOOK_TEXT};text-decoration:none;font-size:1.02rem}`,
    `${prefix}.bk-toc a:hover .bk-toc-name{text-decoration:underline;text-underline-offset:3px}`,
    `${prefix}.bk-toc-num{color:${BOOK_ACCENT};font-variant-numeric:tabular-nums;min-width:2.2rem;font-size:.85rem}`,
    `${prefix}.bk-toc-name{overflow-wrap:anywhere}`,
    `${prefix}.bk-chapter{margin:0 0 3rem}`,
    `${prefix}.bk-ch-num{margin:0 0 .3rem;font-size:.75rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${BOOK_ACCENT}}`,
    `${prefix}.bk-ch-title{margin:0 0 1.4rem;font-size:1.7rem;line-height:1.2;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.bk-body p{margin:0 0 1.05rem;overflow-wrap:anywhere}`,
    `${prefix}.bk-body > p:first-of-type::first-letter{float:left;font-size:3.1em;line-height:.82;padding:.08em .12em 0 0;font-weight:700;color:${BOOK_ACCENT}}`,
    `${prefix}.bk-foot{margin-top:2.2rem;padding-top:1rem;border-top:1px solid rgba(33,26,18,.14);display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${BOOK_MUTED}}`,
    `${prefix}.bk-foot a{color:${BOOK_ACCENT};text-decoration:none}`,
    `${prefix}.bk-foot a:hover{text-decoration:underline;text-underline-offset:3px}`,
  ].join('\n')
}

/** The markup for ONE chapter: number, title, drop-capped body, and the
 *  prev/next anchor links when an export context asks for them. */
function chapterMarkup(
  ch: Chapter,
  index: number,
  total: number,
  opts?: { exportContext?: boolean },
): string {
  const num = index + 1
  const prev = opts?.exportContext && index > 0 ? `<a href="#bk-ch-${num - 1}">&#8249; Previous chapter</a>` : '<span></span>'
  const next =
    opts?.exportContext && index < total - 1 ? `<a href="#bk-ch-${num + 1}">Next chapter &#8250;</a>` : '<span></span>'
  return [
    `<section class="bk-chapter" id="bk-ch-${num}">`,
    `<p class="bk-ch-num">Chapter ${num} of ${total}</p>`,
    `<h2 class="bk-ch-title">${escapeHtml(ch.title.trim() || `Chapter ${num}`)}</h2>`,
    `<div class="bk-body">${paragraphHtml(ch.body)}</div>`,
    `<div class="bk-foot">${prev}${next}</div>`,
    '</section>',
  ].join('\n')
}

function coverMarkup(meta: BookMeta, total: number): string {
  const title = meta.title.trim() || 'Untitled book'
  const author = meta.author.trim() || 'Anonymous'
  const tagline = meta.tagline.trim()
  const dedication = meta.dedication.trim()
  return [
    '<header class="bk-cover">',
    `<p class="bk-kicker">${total} ${total === 1 ? 'chapter' : 'chapters'}</p>`,
    `<h1 class="bk-cover-title">${escapeHtml(title)}</h1>`,
    '<div class="bk-rule" aria-hidden="true"></div>',
    `<p class="bk-cover-author">${escapeHtml(author)}</p>`,
    tagline ? `<p class="bk-cover-tagline">${escapeHtml(tagline)}</p>` : '',
    '</header>',
    dedication ? `<p class="bk-dedication">${escapeHtml(dedication)}</p>` : '',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

function tocMarkup(chapters: Chapter[]): string {
  const rows = chapters
    .map(
      (c, i) =>
        `<li><a href="#bk-ch-${i + 1}"><span class="bk-toc-num">${i + 1}</span><span class="bk-toc-name">${escapeHtml(c.title.trim() || `Chapter ${i + 1}`)}</span></a></li>`,
    )
    .join('\n')
  return [
    '<nav class="bk-page" aria-label="Table of contents">',
    '<h2 class="bk-toc-title">Contents</h2>',
    `<ul class="bk-toc">${rows}</ul>`,
    '</nav>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the cover, the
// contents, every chapter with prev/next anchors — and zero JavaScript,
// because a book's navigation is links, which is what anchors were for.
function buildBookDocument(meta: BookMeta, chapters: Chapter[]): string {
  const title = escapeHtml(meta.title.trim() || 'Untitled book')
  const pages = [
    `<div class="bk-page">${coverMarkup(meta, chapters.length)}</div>`,
    tocMarkup(chapters),
    ...chapters.map((c, i) => `<div class="bk-page">${chapterMarkup(c, i, chapters.length, { exportContext: true })}</div>`),
  ].join('\n')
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
    `.bk-root{max-width:42rem;width:100%}`,
    bookCss('.bk-root', '.bk-root '),
    '</style>',
    '</head>',
    '<body>',
    '<main class="bk-root">',
    pages,
    '<footer class="bk-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Book Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main>',
    '</body>',
    '</html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to the sample — a corrupt or half-written key
 *  never becomes a broken page. */
function loadStored(): { meta: BookMeta; chapters: Chapter[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.chapters)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const chapters: Chapter[] = (e.chapters as unknown[])
      .filter(isObj)
      .slice(0, MAX_CHAPTERS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        title: str(r.title).slice(0, 160),
        body: str(r.body).slice(0, MAX_BODY),
      }))
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        author: str(m.author).slice(0, 120),
        tagline: str(m.tagline).slice(0, 160),
        dedication: str(m.dedication).slice(0, 220),
      },
      chapters,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  bookCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:30rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}`,
  `${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

const READ_CSS = [
  bookCss(READ_SEL, `${READ_SEL} `),
  `${READ_SEL}{max-height:calc(100vh - 9.5rem);overflow-y:auto;max-width:42rem;width:100%;border-radius:.75rem}`,
  `${READ_SEL}::-webkit-scrollbar{width:6px}`,
  `${READ_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the cover, the
// contents and one chapter per page — long chapters flow across pages
// naturally, which is what books do.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.bk-print-page{page-break-after:always}',
  '.bk-print-page:last-child{page-break-after:auto}',
  '.bk-print-cover{min-height:88vh;display:flex;flex-direction:column;justify-content:center}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  bookCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the tool ----------

export function BookBuilderTool() {
  // Defaults on both server and client for the first render; the stored book
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<BookMeta>({ title: '', author: '', tagline: '', dedication: '' })
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [readIdx, setReadIdx] = useState(0)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty book.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, chapters }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, chapters, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a book is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.chapters.length > 0) {
        setMeta(stored.meta)
        setChapters(stored.chapters)
        setSelectedId(stored.chapters[0]?.id ?? null)
      } else {
        const sample = sampleBook()
        setMeta(sample.meta)
        setChapters(sample.chapters)
        setSelectedId(sample.chapters[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // Read mode: plain React state, one keydown listener while the overlay
  // is up. Arrow keys move, Escape exits, nothing else runs.
  useEffect(() => {
    if (!reading) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setReadIdx((i) => Math.min(i + 1, chapters.length - 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setReadIdx((i) => Math.max(i - 1, 0))
      } else if (e.key === 'Escape') {
        setReading(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [reading, chapters.length])

  useEffect(() => {
    if (!reading) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [reading])

  const currentIdx = Math.max(0, chapters.findIndex((c) => c.id === selectedId))
  const current = chapters[currentIdx] ?? null
  const readChapter = reading ? (chapters[Math.min(readIdx, chapters.length - 1)] ?? null) : null

  const updateMeta = (patch: Partial<BookMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const updateChapter = (id: string, patch: Partial<Omit<Chapter, 'id'>>) =>
    setChapters((cur) => cur.map((c) => (c.id === id ? { ...c, ...patch } : c)))

  const moveChapter = (id: string, dir: -1 | 1) => {
    setChapters((cur) => {
      const idx = cur.findIndex((c) => c.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const duplicateChapter = (id: string) => {
    const idx = chapters.findIndex((c) => c.id === id)
    if (idx < 0 || chapters.length >= MAX_CHAPTERS) return
    const copy: Chapter = { ...chapters[idx], id: mkId() }
    const next = [...chapters]
    next.splice(idx + 1, 0, copy)
    setChapters(next)
    setSelectedId(copy.id)
  }

  const removeChapter = (id: string) => {
    const idx = chapters.findIndex((c) => c.id === id)
    if (idx < 0) return
    const next = chapters.filter((c) => c.id !== id)
    setChapters(next)
    setSelectedId(next[Math.min(idx, next.length - 1)]?.id ?? null)
  }

  const addChapter = () => {
    if (chapters.length >= MAX_CHAPTERS) return
    const ch = newChapter()
    setChapters([...chapters, ch])
    setSelectedId(ch.id)
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', author: '', tagline: '', dedication: '' })
    setChapters([])
    setSelectedId(null)
  }

  const loadSample = () => {
    const sample = sampleBook()
    setMeta(sample.meta)
    setChapters(sample.chapters)
    setSelectedId(sample.chapters[0]?.id ?? null)
  }

  const openRead = () => {
    if (chapters.length === 0) return
    setReadIdx(currentIdx)
    setReading(true)
  }
  const readPrev = () => setReadIdx((i) => Math.max(0, i - 1))
  const readNext = () => setReadIdx((i) => Math.min(chapters.length - 1, i + 1))

  // One renderer, two consumers: the preview injects the same chapter and
  // cover markup the export writes, and the export writes the very same
  // functions' output into the standalone document.
  const previewMarkup = useMemo(
    () =>
      chapters.length > 0
        ? [
            `<div class="bk-page">${coverMarkup(meta, chapters.length)}</div>`,
            tocMarkup(chapters),
            ...chapters.map((c, i) => chapterMarkup(c, i, chapters.length)),
          ].join('\n')
        : '',
    [meta, chapters],
  )
  const exportHtml = useMemo(
    () => (chapters.length > 0 ? buildBookDocument(meta, chapters) : ''),
    [meta, chapters],
  )

  const hasBook = chapters.length > 0
  const atCap = chapters.length >= MAX_CHAPTERS
  const totalWords = chapters.reduce((n, c) => n + wordCount(c.body), 0)
  const readMinutes = totalWords === 0 ? 0 : Math.max(1, Math.round(totalWords / WORDS_PER_MINUTE))

  const downloadHtml = () => {
    if (!hasBook) return
    try {
      const name = (meta.title.trim() || 'book').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'book'
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasBook) return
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
            <BookOpen className="size-4" aria-hidden="true" /> Load the sample book
          </Button>
          {hasBook && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'} &middot; {totalWords.toLocaleString()} words
              &middot; about {readMinutes} min read
            </p>
          )}
        </div>
        {hasBook && (
          <TwoStepClear
            question="Delete every chapter and the stored book from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="book-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="book-meta">
            <p className="text-xs font-medium text-muted-foreground">The cover</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="book-f-title">Title</Label>
                <Input
                  id="book-f-title"
                  value={meta.title}
                  onChange={(e) => updateMeta({ title: e.target.value })}
                  placeholder="The book's name"
                  maxLength={160}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="book-f-author">Author</Label>
                <Input
                  id="book-f-author"
                  value={meta.author}
                  onChange={(e) => updateMeta({ author: e.target.value })}
                  placeholder="Who wrote it"
                  maxLength={120}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="book-f-tagline">Tagline</Label>
                <Input
                  id="book-f-tagline"
                  value={meta.tagline}
                  onChange={(e) => updateMeta({ tagline: e.target.value })}
                  placeholder="One line under the title"
                  maxLength={160}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="book-f-dedication">Dedication (optional)</Label>
                <Input
                  id="book-f-dedication"
                  value={meta.dedication}
                  onChange={(e) => updateMeta({ dedication: e.target.value })}
                  placeholder="For…"
                  maxLength={220}
                  className="mt-1.5"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="book-chapter-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The chapters</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {chapters.length} of {MAX_CHAPTERS}
              </p>
            </div>
            {hasBook ? (
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {chapters.map((c, i) => {
                  const selected = c.id === selectedId
                  return (
                    <div
                      key={c.id}
                      className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}
                    >
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(c.id)}
                          aria-current={selected ? 'true' : undefined}
                          aria-label={`Go to chapter ${i + 1}: ${chapterSummary(c)}`}
                          className="min-w-0 flex-1 rounded-md text-left"
                        >
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {i + 1}
                          </span>
                          <span className="mt-0.5 block truncate text-sm">{chapterSummary(c)}</span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Move chapter ${i + 1} up`}
                            disabled={i === 0}
                            onClick={() => moveChapter(c.id, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Move chapter ${i + 1} down`}
                            disabled={i === chapters.length - 1}
                            onClick={() => moveChapter(c.id, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Duplicate chapter ${i + 1}`}
                            disabled={atCap}
                            onClick={() => duplicateChapter(c.id)}
                          >
                            <Copy className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-muted-foreground"
                            aria-label={`Delete chapter ${i + 1}`}
                            onClick={() => removeChapter(c.id)}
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
                No chapters yet. Add one below, or load the sample book to see the shape.
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addChapter} disabled={atCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a chapter
              </Button>
            </div>
            {atCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_CHAPTERS} chapters is the cap; a book that long wants volumes anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_CHAPTERS} chapters. Rows reorder, duplicate and delete; the selected chapter edits below.
              </p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="book-chapter-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Chapter {currentIdx + 1} of {chapters.length}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {wordCount(current.body).toLocaleString()} words
                </p>
              </div>
              <div className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="book-f-ch-title">Chapter title</Label>
                  <Input
                    id="book-f-ch-title"
                    value={current.title}
                    onChange={(e) => updateChapter(current.id, { title: e.target.value })}
                    placeholder="What this chapter is called"
                    maxLength={160}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="book-f-ch-body">Body</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {current.body.length.toLocaleString()} of {MAX_BODY.toLocaleString()} characters
                    </span>
                  </div>
                  <Textarea
                    id="book-f-ch-body"
                    value={current.body}
                    onChange={(e) => updateChapter(current.id, { body: e.target.value.slice(0, MAX_BODY) })}
                    rows={12}
                    placeholder={'Plain text. A blank line starts a new paragraph; single line breaks stay inside it.'}
                    className="mt-1.5 min-h-48"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    No markup to learn: a blank line is the paragraph break, and the book&rsquo;s own typography does the rest.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The book preview</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={openRead}
                disabled={!hasBook}
                aria-label="Read the book fullscreen in this tab"
              >
                <BookOpen className="size-4" aria-hidden="true" /> Read
              </Button>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="book-preview">
              {hasBook ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <BookOpen className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No chapters yet. Add one, or load the sample book.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes, cover to last chapter.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="book-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasBook}>
                <Download className="size-4" aria-hidden="true" /> Download the book
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasBook} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: inline styles, the cover, a table of contents built from your own
              chapter titles, and prev/next links that are plain anchors. It opens from disk or any static host, and the file
              says it carries no script.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="book-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasBook}>
                <Printer className="size-4" aria-hidden="true" /> Print the book
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The cover, the contents and one chapter per page; long chapters flow the way books do. The browser&rsquo;s own
              dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_CHAPTERS} chapters is the cap and each body stops at {MAX_BODY.toLocaleString()} characters;
        the reading estimate runs at {WORDS_PER_MINUTE} words a minute; and the book persists under {STORAGE_KEY} in this
        browser only, one browser, no account, no sync. The neighbors are named: Markdown Studio owns the single document,
        Deck Builder owns the talk, and the EPUB Reader reads files &mdash; this one builds yours, and nothing here touches
        the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the book is written, read and exported locally, and the only thing stored is the book itself in this browser under one localStorage key." />

      {/* Print-only: cover, contents and one chapter per page, laid out from
          the same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasBook && (
          <>
            <div className="bk-print-page" dangerouslySetInnerHTML={{ __html: coverMarkup(meta, chapters.length) }} />
            <div className="bk-print-page" dangerouslySetInnerHTML={{ __html: tocMarkup(chapters) }} />
            {chapters.map((c, i) => (
              <div key={c.id} className="bk-print-page" dangerouslySetInnerHTML={{ __html: chapterMarkup(c, i, chapters.length) }} />
            ))}
          </>
        )}
      </div>

      {reading && readChapter && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center gap-3 bg-[#181410] p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Read mode, fullscreen in this tab"
        >
          <style>{READ_CSS}</style>
          <div className="flex w-full flex-1 min-h-0 items-center justify-center">
            <div
              id={READ_SEL.slice(1)}
              dangerouslySetInnerHTML={{ __html: chapterMarkup(readChapter, readIdx, chapters.length) }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 border-white/25 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white"
              onClick={readPrev}
              disabled={readIdx === 0}
              aria-label="Previous chapter"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </Button>
            <p className="min-w-16 text-center text-sm tabular-nums text-white/70" aria-live="polite">
              {readIdx + 1} / {chapters.length}
            </p>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 border-white/25 bg-white/5 text-white/80 hover:bg-white/15 hover:text-white"
              onClick={readNext}
              disabled={readIdx === chapters.length - 1}
              aria-label="Next chapter"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-3 text-white/70 hover:bg-white/15 hover:text-white"
              onClick={() => setReading(false)}
            >
              <X className="size-4" aria-hidden="true" /> Exit
            </Button>
          </div>
          <p className="text-xs text-white/40">Arrow keys move the chapters; Escape exits. Nothing leaves this window.</p>
        </div>
      )}
    </div>
  )
}
