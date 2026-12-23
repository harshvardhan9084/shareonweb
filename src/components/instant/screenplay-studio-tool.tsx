'use client'

// Screenplay Studio — write a screenplay in this tab and print it in the
// layout the industry ships: Courier at twelve points, the margins the trade
// expects, character cues and dialogue blocks indented as readers are used
// to reading them, page breaks estimated at fifty-five lines. One renderer
// lays every block out and feeds the consumers — the live preview, the
// export and the print pages all drink from the same well, so the script you
// look at is the script you get. Two exports leave this tab: one standalone
// HTML file with zero JavaScript and the print stylesheet built in, and a
// Fountain plain-text file for apps that speak it. Storage is this browser
// only, under one localStorage key; nothing uploads, nothing syncs. The
// neighbor is named: Markdown Studio owns writing that treats text as text;
// this one knows what a screenplay is.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Copy,
  Download,
  FileText,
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

type BlockType = 'scene' | 'action' | 'dialogue' | 'transition'

/** One block holds every field the four types use; each type reads only its
 *  own, and blank fields are left out of the rendered page. */
interface Block {
  id: string
  type: BlockType
  /** scene: the heading, INT. EXT. and friends */
  heading: string
  /** action */
  text: string
  /** dialogue: the cue, the parenthetical and the words */
  character: string
  parenthetical: string
  dialogue: string
  /** transition: CUT TO:, FADE OUT. and friends */
  transition: string
}

interface TitlePage {
  title: string
  author: string
  contact: string
  draftDate: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-screenplay-v1'
const MAX_BLOCKS = 400

const BLOCK_TYPES: ReadonlyArray<{ key: BlockType; name: string; hint: string }> = [
  { key: 'scene', name: 'Scene heading', hint: 'INT. WRITERS ROOM - NIGHT' },
  { key: 'action', name: 'Action', hint: 'What happens, in present tense' },
  { key: 'dialogue', name: 'Dialogue', hint: 'A character cue, a parenthetical, the words' },
  { key: 'transition', name: 'Transition', hint: 'CUT TO:, FADE OUT.' },
]

// The screenplay's fixed look: white paper, black ink, Courier — not a theme
// panel on purpose; the trade reads Courier and the page ships in it.
const PAPER_BG = '#ffffff'
const PAPER_TEXT = '#111111'
const MUTED_INK = '#555555'
const MONO_STACK = '"Courier Prime", "Courier New", Courier, monospace'

const PREVIEW_ROOT = 'sp-preview-scope'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'sp-print-root'

// ---------- page geometry, in one place ----------
// US Letter, the trade's geometry, expressed as fractions of the page width
// (8.5 in) so one set of numbers feeds preview, export and print. Page
// margins: 1.5 in left, 1 in right; a text line wraps at 60 Courier
// characters (10 per inch over the 6 in text width); 55 lines to a page.

const CPI = 10 // Courier characters per inch at 12 pt
const TEXT_WIDTH_IN = 6 // 8.5 - 1.5 - 1
const CHARS_PER_LINE = TEXT_WIDTH_IN * CPI // 60
const DIALOGUE_WIDTH_IN = 3.3
const DIALOGUE_CHARS = Math.floor(DIALOGUE_WIDTH_IN * CPI) // 33
const LINES_PER_PAGE = 55

const GEOM_CSS = [
  `.sp-page{background:${PAPER_BG};color:${PAPER_TEXT};font-family:${MONO_STACK};font-size:1.96cqw;line-height:1.34}`,
  `.sp-page-inner{padding:11.2cqw 11.8cqw 11.2cqw 17.6cqw}`,
  `.sp-h{margin:0;font-weight:400}`,
  `.sp-scene{margin:3.4em 0 1.7em;text-transform:uppercase}`,
  `.sp-action{margin:0 0 1.7em;white-space:pre-wrap}`,
  `.sp-cue{margin:1.7em 0 0 25.9cqw;text-transform:uppercase}`,
  `.sp-paren{margin:0 0 0 18.8cqw}`,
  `.sp-dial{margin:0 0 1.7em 11.8cqw;max-width:38.8cqw;white-space:pre-wrap}`,
  `.sp-trans{margin:0 0 1.7em auto;text-align:right;text-transform:uppercase}`,
].join('\n')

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

function newBlock(type: BlockType): Block {
  return { id: mkId(), type, heading: '', text: '', character: '', parenthetical: '', dialogue: '', transition: '' }
}

// A two-scene sample whose content doubles as the tool's own documentation.
function sampleScript(): { titlePage: TitlePage; blocks: Block[] } {
  const titlePage: TitlePage = {
    title: 'THE EXPORT',
    author: 'Written by Harsh',
    contact: 'harsh@example.com',
    draftDate: 'First draft',
  }
  const blocks: Block[] = [
    { ...newBlock('scene'), heading: 'INT. WRITERS ROOM - NIGHT' },
    {
      ...newBlock('action'),
      text: 'A laptop glows in a dark room. HARSH, a builder, stares at a screenplay formatted in a word processor: indents fought by hand, Courier faked with a font menu.',
    },
    {
      ...newBlock('dialogue'),
      character: 'Harsh',
      parenthetical: 'to no one',
      dialogue: 'The format was settled decades ago. Why is the tooling still a fight?',
    },
    { ...newBlock('scene'), heading: 'INT. BROWSER TAB - CONTINUOUS' },
    {
      ...newBlock('action'),
      text: 'The same writer opens a different tab. Blocks of four kinds: scene, action, dialogue, transition. The page formats itself as he types.',
    },
    {
      ...newBlock('dialogue'),
      character: 'Harsh',
      dialogue: 'Scene headings uppercase. Dialogue indented. Fifty-five lines to a page. That is the whole religion.',
    },
    { ...newBlock('transition'), transition: 'CUT TO:' },
    {
      ...newBlock('action'),
      text: 'He presses print. The browser dialog asks where the PDF should go. The script goes there.',
    },
    { ...newBlock('transition'), transition: 'FADE OUT.' },
  ]
  return { titlePage, blocks }
}

function blockSummary(b: Block): string {
  switch (b.type) {
    case 'scene':
      return b.heading.trim() || 'Blank scene heading'
    case 'action':
      return b.text.trim() ? b.text.trim().split('\n')[0].slice(0, 70) : 'Blank action block'
    case 'dialogue':
      return b.character.trim() ? `${b.character.trim()}: ${b.dialogue.trim().slice(0, 50)}` : b.dialogue.trim() || 'Blank dialogue block'
    case 'transition':
      return b.transition.trim() || 'Blank transition'
  }
}

/** The page-estimate line count for one block, the trade's arithmetic: wrap
 *  at the widths Courier gives, count the blank lines between blocks. */
function blockLines(b: Block): number {
  const lines = (text: string, width: number): number =>
    text
      .split('\n')
      .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / width)), 0)
  switch (b.type) {
    case 'scene':
      return b.heading.trim() ? lines(b.heading, CHARS_PER_LINE) + 3 : 0 // 2 before, 1 after
    case 'action':
      return b.text.trim() ? lines(b.text, CHARS_PER_LINE) + 1 : 0
    case 'dialogue':
      if (!b.dialogue.trim() && !b.character.trim()) return 0
      return 1 + (b.parenthetical.trim() ? lines(b.parenthetical, DIALOGUE_CHARS) + 0 : 0) + lines(b.dialogue, DIALOGUE_CHARS) + 1
    case 'transition':
      return b.transition.trim() ? 2 : 0
  }
}

function pageEstimate(blocks: Block[]): number {
  const total = blocks.reduce((n, b) => n + blockLines(b), 0)
  return Math.max(1, Math.ceil(total / LINES_PER_PAGE))
}

// ---------- the renderer: one renderer, every consumer ----------
// blockMarkup(), titlePageMarkup() and scriptCss() are the single source for
// what a page is. The live preview, the exported document and the print
// pages all render their output, so nothing about a page is ever
// implemented twice and the panel cannot drift from the file.

function scriptCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${PAPER_BG};color:${PAPER_TEXT}}`,
    GEOM_CSS,
    `${prefix}.sp-titlepage{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:60vh;gap:.8em;text-align:center}`,
    `${prefix}.sp-tp-title{margin:0;font-size:1.35em;text-transform:uppercase;letter-spacing:.04em}`,
    `${prefix}.sp-tp-author{margin:0}`,
    `${prefix}.sp-tp-meta{margin:2.4em 0 0;font-size:.92em;color:${MUTED_INK}}`,
  ].join('\n')
}

/** The markup for ONE block. Blank fields are left out; an untouched block
 *  stays off the page. */
function blockMarkup(b: Block): string {
  switch (b.type) {
    case 'scene': {
      const h = b.heading.trim()
      return h ? `<p class="sp-scene sp-h">${escapeHtml(h)}</p>` : ''
    }
    case 'action': {
      const t = b.text.trim()
      return t ? `<p class="sp-action sp-h">${escapeHtml(t)}</p>` : ''
    }
    case 'dialogue': {
      const c = b.character.trim()
      const p = b.parenthetical.trim()
      const d = b.dialogue.trim()
      if (!c && !d) return ''
      return [
        c ? `<p class="sp-cue sp-h">${escapeHtml(c)}</p>` : '',
        p ? `<p class="sp-paren sp-h">(${escapeHtml(p)})</p>` : '',
        d ? `<p class="sp-dial sp-h">${escapeHtml(d)}</p>` : '',
      ]
        .filter((l) => l !== '')
        .join('\n')
    }
    case 'transition': {
      const t = b.transition.trim()
      return t ? `<p class="sp-trans sp-h">${escapeHtml(t)}</p>` : ''
    }
  }
}

function titlePageMarkup(tp: TitlePage): string {
  const title = tp.title.trim()
  const author = tp.author.trim()
  const contact = tp.contact.trim()
  const draft = tp.draftDate.trim()
  return [
    '<div class="sp-titlepage">',
    title ? `<h1 class="sp-tp-title sp-h">${escapeHtml(title)}</h1>` : '',
    author ? `<p class="sp-tp-author sp-h">${escapeHtml(author)}</p>` : '',
    `<p class="sp-tp-meta sp-h">${[escapeHtml(draft), escapeHtml(contact)].filter((s) => s !== '').join('<br>')}</p>`,
    '</div>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the title page, the
// blocks — zero JavaScript, with the print stylesheet built in so the
// browser's own dialog produces the trade's layout on US Letter.
function buildScreenplayDocument(tp: TitlePage, blocks: Block[]): string {
  const title = escapeHtml(tp.title.trim() || 'Untitled screenplay')
  const inner = blocks.map((b) => blockMarkup(b)).filter((h) => h !== '').join('\n')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    '<style>',
    'body{margin:0;background:#e8e4da;display:flex;justify-content:center}',
    '.sp-root{max-width:8.5in;width:100%;background:#fff;container-type:inline-size;margin:1rem auto}',
    '@media print{body{background:#fff}.sp-root{max-width:none;margin:0}}',
    scriptCss('.sp-root', '.sp-root '),
    '@media print{',
    '.sp-print-page{page-break-after:always}',
    '.sp-print-page:last-child{page-break-after:auto}',
    '}',
    '@page{size:letter portrait;margin:1in 1in 1in 1.5in}',
    '</style>',
    '</head>',
    '<body>',
    '<main class="sp-root">',
    '<div class="sp-page sp-print-page"><div class="sp-page-inner">',
    titlePageMarkup(tp),
    '</div></div>',
    `<div class="sp-page sp-print-page"><div class="sp-page-inner">${inner}</div></div>`,
    '<p style="font-family:monospace;font-size:10px;color:#999;text-align:center;margin:0;padding:.8rem 0 1.2rem">Built with ShareOnWeb&#8217;s Screenplay Studio. This file carries no JavaScript.</p>',
    '</main>',
    '</body>',
    '</html>',
  ].join('\n')
}

/** The Fountain text export: the title page as key-value header, then the
 *  blocks in Fountain's own conventions (forced transitions, uppercase
 *  cues). Plain text that apps which speak Fountain can open. */
function buildFountain(tp: TitlePage, blocks: Block[]): string {
  const out: string[] = []
  out.push(`Title: ${tp.title.trim() || 'Untitled screenplay'}`)
  out.push(`Author: ${tp.author.trim() || 'Anonymous'}`)
  if (tp.draftDate.trim()) out.push(`Draft date: ${tp.draftDate.trim()}`)
  if (tp.contact.trim()) out.push(`Contact: ${tp.contact.trim()}`)
  out.push('')
  out.push('====')
  out.push('')
  for (const b of blocks) {
    switch (b.type) {
      case 'scene': {
        const h = b.heading.trim()
        if (h) out.push(h.toUpperCase())
        break
      }
      case 'action': {
        const t = b.text.trim()
        if (t) out.push(t)
        break
      }
      case 'dialogue': {
        const c = b.character.trim()
        const p = b.parenthetical.trim()
        const d = b.dialogue.trim()
        if (c) out.push(c.toUpperCase())
        if (p) out.push(`(${p})`)
        if (d) out.push(d)
        break
      }
      case 'transition': {
        const t = b.transition.trim()
        if (t) out.push(`> ${t.toUpperCase()}`)
        break
      }
    }
    out.push('')
  }
  return out.join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to the sample — a corrupt or half-written key
 *  never becomes a broken page. */
function loadStored(): { titlePage: TitlePage; blocks: Block[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    if (!Array.isArray(e.blocks)) return null
    const typeKeys: readonly string[] = BLOCK_TYPES.map((t) => t.key)
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const tp = isObj(e.titlePage) ? e.titlePage : {}
    const blocks: Block[] = (e.blocks as unknown[])
      .filter(isObj)
      .filter((r) => typeof r.type === 'string' && typeKeys.includes(r.type))
      .slice(0, MAX_BLOCKS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        type: r.type as BlockType,
        heading: str(r.heading),
        text: str(r.text),
        character: str(r.character),
        parenthetical: str(r.parenthetical),
        dialogue: str(r.dialogue),
        transition: str(r.transition),
      }))
    return {
      titlePage: {
        title: str(tp.title).slice(0, 160),
        author: str(tp.author).slice(0, 120),
        contact: str(tp.contact).slice(0, 160),
        draftDate: str(tp.draftDate).slice(0, 60),
      },
      blocks,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  scriptCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:32rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}`,
  `${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the title page, then
// the script, through the browser's own dialog.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%;container-type:inline-size}`,
  '.sp-print-page{page-break-after:always}',
  '.sp-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:letter portrait;margin:1in 1in 1in 1.5in}',
  scriptCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the tool ----------

export function ScreenplayStudioTool() {
  // Defaults on both server and client for the first render; the stored
  // script arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here.
  const [titlePage, setTitlePage] = useState<TitlePage>({ title: '', author: '', contact: '', draftDate: '' })
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty
  // script.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ titlePage, blocks }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [titlePage, blocks, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a script is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.blocks.length > 0) {
        setTitlePage(stored.titlePage)
        setBlocks(stored.blocks)
        setSelectedId(stored.blocks[0]?.id ?? null)
      } else {
        const sample = sampleScript()
        setTitlePage(sample.titlePage)
        setBlocks(sample.blocks)
        setSelectedId(sample.blocks[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const currentIdx = Math.max(0, blocks.findIndex((b) => b.id === selectedId))
  const current = blocks[currentIdx] ?? null

  const updateBlock = (id: string, patch: Partial<Omit<Block, 'id'>>) =>
    setBlocks((cur) => cur.map((b) => (b.id === id ? { ...b, ...patch } : b)))

  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((cur) => {
      const idx = cur.findIndex((b) => b.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const duplicateBlock = (id: string) => {
    const idx = blocks.findIndex((b) => b.id === id)
    if (idx < 0 || blocks.length >= MAX_BLOCKS) return
    const copy: Block = { ...blocks[idx], id: mkId() }
    const next = [...blocks]
    next.splice(idx + 1, 0, copy)
    setBlocks(next)
    setSelectedId(copy.id)
  }

  const removeBlock = (id: string) => {
    const idx = blocks.findIndex((b) => b.id === id)
    if (idx < 0) return
    const next = blocks.filter((b) => b.id !== id)
    setBlocks(next)
    setSelectedId(next[Math.min(idx, next.length - 1)]?.id ?? null)
  }

  const addBlock = () => {
    if (blocks.length >= MAX_BLOCKS) return
    const block = newBlock(current?.type === 'scene' ? 'action' : (current?.type ?? 'scene'))
    setBlocks([...blocks, block])
    setSelectedId(block.id)
  }

  const addOfType = (type: BlockType) => {
    if (blocks.length >= MAX_BLOCKS) return
    const block = newBlock(type)
    setBlocks([...blocks, block])
    setSelectedId(block.id)
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setTitlePage({ title: '', author: '', contact: '', draftDate: '' })
    setBlocks([])
    setSelectedId(null)
  }

  const loadSample = () => {
    const sample = sampleScript()
    setTitlePage(sample.titlePage)
    setBlocks(sample.blocks)
    setSelectedId(sample.blocks[0]?.id ?? null)
  }

  // One renderer, two consumers: the preview injects the same title page and
  // block markup the export writes, and the export writes the very same
  // functions' output into the standalone document.
  const previewMarkup = useMemo(
    () =>
      blocks.length > 0
        ? [titlePageMarkup(titlePage), ...blocks.map((b) => blockMarkup(b))].filter((h) => h !== '').join('\n')
        : '',
    [titlePage, blocks],
  )
  const exportHtml = useMemo(() => (blocks.length > 0 ? buildScreenplayDocument(titlePage, blocks) : ''), [titlePage, blocks])
  const fountainText = useMemo(() => (blocks.length > 0 ? buildFountain(titlePage, blocks) : ''), [titlePage, blocks])

  const hasScript = blocks.length > 0
  const atCap = blocks.length >= MAX_BLOCKS
  const typeName = (key: BlockType) => BLOCK_TYPES.find((t) => t.key === key)?.name ?? 'Block'
  const pages = pageEstimate(blocks)

  const downloadHtml = () => {
    if (!hasScript) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), 'screenplay.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const downloadFountain = () => {
    if (!hasScript) return
    try {
      downloadBlob(new Blob([fountainText], { type: 'text/plain;charset=utf-8' }), 'screenplay.fountain')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyFountain = async () => {
    if (!hasScript) return
    const ok = await copyWithFeedback(fountainText)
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
            <Clapperboard className="size-4" aria-hidden="true" /> Load the sample script
          </Button>
          {hasScript && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {blocks.length} blocks &middot; about {pages} {pages === 1 ? 'page' : 'pages'} at {LINES_PER_PAGE} lines
            </p>
          )}
        </div>
        {hasScript && (
          <TwoStepClear
            question="Delete every block and the stored script from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="screenplay-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="screenplay-titlepage">
            <p className="text-xs font-medium text-muted-foreground">The title page</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="sp-f-title">Title</Label>
                <Input
                  id="sp-f-title"
                  value={titlePage.title}
                  onChange={(e) => setTitlePage({ ...titlePage, title: e.target.value })}
                  placeholder="THE EXPORT"
                  maxLength={160}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="sp-f-author">Written by</Label>
                <Input
                  id="sp-f-author"
                  value={titlePage.author}
                  onChange={(e) => setTitlePage({ ...titlePage, author: e.target.value })}
                  placeholder="Your name"
                  maxLength={120}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="sp-f-contact">Contact</Label>
                <Input
                  id="sp-f-contact"
                  value={titlePage.contact}
                  onChange={(e) => setTitlePage({ ...titlePage, contact: e.target.value })}
                  placeholder="Email or agent line"
                  maxLength={160}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="sp-f-draft">Draft date</Label>
                <Input
                  id="sp-f-draft"
                  value={titlePage.draftDate}
                  onChange={(e) => setTitlePage({ ...titlePage, draftDate: e.target.value })}
                  placeholder="First draft"
                  maxLength={60}
                  className="mt-1.5"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="screenplay-block-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The blocks</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {blocks.length} of {MAX_BLOCKS}
              </p>
            </div>
            {hasScript ? (
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {blocks.map((b, i) => {
                  const selected = b.id === selectedId
                  return (
                    <div
                      key={b.id}
                      className={cn('rounded-lg border p-2.5', selected ? 'border-primary/60 bg-primary/5' : 'bg-background')}
                    >
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(b.id)}
                          aria-current={selected ? 'true' : undefined}
                          aria-label={`Go to block ${i + 1}: ${blockSummary(b)}`}
                          className="min-w-0 flex-1 rounded-md text-left"
                        >
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {i + 1} &middot; {typeName(b.type)}
                          </span>
                          <span className="mt-0.5 block truncate text-sm">{blockSummary(b)}</span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Move block ${i + 1} up`}
                            disabled={i === 0}
                            onClick={() => moveBlock(b.id, -1)}
                          >
                            <ArrowUp className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Move block ${i + 1} down`}
                            disabled={i === blocks.length - 1}
                            onClick={() => moveBlock(b.id, 1)}
                          >
                            <ArrowDown className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground"
                            aria-label={`Duplicate block ${i + 1}`}
                            disabled={atCap}
                            onClick={() => duplicateBlock(b.id)}
                          >
                            <Copy className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-muted-foreground"
                            aria-label={`Delete block ${i + 1}`}
                            onClick={() => removeBlock(b.id)}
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
                No blocks yet. Add one below, or load the sample script to see the shape.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {BLOCK_TYPES.map((t) => (
                <Button key={t.key} type="button" variant="outline" size="sm" onClick={() => addOfType(t.key)} disabled={atCap} title={t.hint}>
                  <Plus className="size-4" aria-hidden="true" /> {t.name}
                </Button>
              ))}
            </div>
            {atCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_BLOCKS} blocks is the cap; a feature script wants splitting into scenes files anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_BLOCKS} blocks. Rows reorder, duplicate and delete; the selected block edits below.
              </p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="screenplay-block-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Block {currentIdx + 1} of {blocks.length}
                </p>
                <p className="text-xs text-muted-foreground">{typeName(current.type)}</p>
              </div>
              <div className="mt-3">
                <div role="group" aria-label="Block type" className="flex flex-wrap gap-1.5">
                  {BLOCK_TYPES.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      title={t.hint}
                      aria-pressed={current.type === t.key}
                      onClick={() => updateBlock(current.id, { type: t.key })}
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
                <p className="mt-1.5 text-xs text-muted-foreground">{BLOCK_TYPES.find((t) => t.key === current.type)?.hint}</p>
              </div>

              <div className="mt-4 space-y-3">
                {current.type === 'scene' && (
                  <div>
                    <Label htmlFor="sp-f-heading">Scene heading</Label>
                    <Input
                      id="sp-f-heading"
                      value={current.heading}
                      onChange={(e) => updateBlock(current.id, { heading: e.target.value })}
                      placeholder="INT. LOCATION - TIME"
                      maxLength={120}
                      className="mt-1.5 uppercase"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Printed uppercase with two blank lines above and one below, the way scenes separate on a real page.
                    </p>
                  </div>
                )}
                {current.type === 'action' && (
                  <div>
                    <Label htmlFor="sp-f-text">Action</Label>
                    <Textarea
                      id="sp-f-text"
                      value={current.text}
                      onChange={(e) => updateBlock(current.id, { text: e.target.value })}
                      rows={5}
                      maxLength={2000}
                      placeholder="Present tense. What the camera sees."
                      className="mt-1.5"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">Full width, wrapped at the sixty characters Courier gives.</p>
                  </div>
                )}
                {current.type === 'dialogue' && (
                  <>
                    <div>
                      <Label htmlFor="sp-f-character">Character</Label>
                      <Input
                        id="sp-f-character"
                        value={current.character}
                        onChange={(e) => updateBlock(current.id, { character: e.target.value })}
                        placeholder="WHO SPEAKS"
                        maxLength={80}
                        className="mt-1.5 uppercase"
                      />
                    </div>
                    <div>
                      <Label htmlFor="sp-f-paren">Parenthetical (optional)</Label>
                      <Input
                        id="sp-f-paren"
                        value={current.parenthetical}
                        onChange={(e) => updateBlock(current.id, { parenthetical: e.target.value })}
                        placeholder="quietly"
                        maxLength={80}
                        className="mt-1.5"
                      />
                      <p className="mt-1.5 text-xs text-muted-foreground">Printed in parentheses on its own line, the trade&rsquo;s indent.</p>
                    </div>
                    <div>
                      <Label htmlFor="sp-f-dialogue">Dialogue</Label>
                      <Textarea
                        id="sp-f-dialogue"
                        value={current.dialogue}
                        onChange={(e) => updateBlock(current.id, { dialogue: e.target.value })}
                        rows={5}
                        maxLength={2000}
                        placeholder="The words themselves."
                        className="mt-1.5"
                      />
                    </div>
                  </>
                )}
                {current.type === 'transition' && (
                  <div>
                    <Label htmlFor="sp-f-trans">Transition</Label>
                    <Input
                      id="sp-f-trans"
                      value={current.transition}
                      onChange={(e) => updateBlock(current.id, { transition: e.target.value })}
                      placeholder="CUT TO:"
                      maxLength={60}
                      className="mt-1.5 uppercase"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">Right-aligned, uppercase, its own line.</p>
                  </div>
                )}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Blank fields are left out of the page; switching types keeps what you typed.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The page preview</p>
              <p className="text-xs tabular-nums text-muted-foreground">Courier 12 &middot; US Letter</p>
            </div>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="screenplay-preview">
              {hasScript ? (
                <div id={PREVIEW_ROOT} className="sp-page" dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Clapperboard className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No blocks yet. Add one, or load the sample script.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes, drawn in the trade&rsquo;s proportions.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="screenplay-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasScript}>
                <Download className="size-4" aria-hidden="true" /> Download the HTML
              </Button>
              <Button type="button" variant="outline" onClick={downloadFountain} disabled={!hasScript}>
                <FileText className="size-4" aria-hidden="true" /> Fountain file
              </Button>
              <Button type="button" variant="outline" onClick={copyFountain} disabled={!hasScript} aria-label="Copy the Fountain text">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the Fountain'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Two files leave this tab. The HTML carries the print stylesheet, so the browser&rsquo;s own dialog produces the
              industry layout on US Letter &mdash; and it carries zero JavaScript, and says so. The Fountain file is the
              plain-text interchange apps like Fountain-aware editors open, with the title page as its key-value header.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="screenplay-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasScript}>
                <Printer className="size-4" aria-hidden="true" /> Print the script
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Title page, then the script, through the browser&rsquo;s own dialog at US Letter with the trade margins. The PDF
              option there does the rest.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_BLOCKS} blocks is the cap; the page estimate is arithmetic on Courier widths at{' '}
        {LINES_PER_PAGE} lines a page, not a promise from a typesetting engine; and the script persists under {STORAGE_KEY} in
        this browser only, one browser, no account, no sync. The neighbor is named: Markdown Studio owns writing that treats
        text as text &mdash; this one knows what a screenplay is, and nothing here touches the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the script is written, formatted and exported locally, and the only thing stored is the script itself in this browser under one localStorage key." />

      {/* Print-only: the title page, then the script, laid out from the same
          renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasScript && (
          <>
            <div className="sp-print-page" dangerouslySetInnerHTML={{ __html: titlePageMarkup(titlePage) }} />
            <div
              className="sp-print-page"
              dangerouslySetInnerHTML={{ __html: blocks.map((b) => blockMarkup(b)).filter((h) => h !== '').join('\n') }}
            />
          </>
        )}
      </div>
    </div>
  )
}
