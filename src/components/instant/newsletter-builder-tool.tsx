'use client'

// Email Newsletter Builder — build the issue that survives the inbox. The
// preview renders the email-client reality, not browser flattery: a
// 600-pixel table layout with every style inline, because mail clients
// strip <style> blocks and JavaScript does not exist there. One builder
// produces the markup for both consumers — the live preview and the exports
// — so the issue you look at is the issue your mail service gets: a copy
// action for exactly the table markup the service wants as the HTML part,
// and a full standalone file with zero JavaScript for viewing in a browser.
// No sending: this tool builds the HTML and says so. Storage is this browser
// only, under one localStorage key; nothing uploads, nothing syncs. The
// neighbors are named: Landing Page Builder owns the product web page, AI
// Email Assistant writes the words — this one builds the issue.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Mail,
  Plus,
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

type BlockType = 'heading' | 'paragraph' | 'bullets' | 'button' | 'image' | 'divider'

/** One block holds every field the six types use; each type reads only its
 *  own, and blank fields are left out of the rendered issue. */
interface Block {
  id: string
  type: BlockType
  /** heading */
  text: string
  /** paragraph */
  body: string
  /** bullets, one per line as typed */
  items: string[]
  /** button */
  label: string
  url: string
  /** image */
  src: string
  alt: string
}

interface Issue {
  preheader: string
  brand: string
  accent: string
  intro: string
  sender: string
  footerNote: string
  unsubscribe: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-newsletter-v1'
const MAX_BLOCKS = 40
const MAX_BULLETS = 10

const BLOCK_TYPES: ReadonlyArray<{ key: BlockType; name: string; hint: string }> = [
  { key: 'heading', name: 'Heading', hint: 'A section title inside the issue' },
  { key: 'paragraph', name: 'Paragraph', hint: 'The running text' },
  { key: 'bullets', name: 'Bullets', hint: 'Up to 10 points, one per line' },
  { key: 'button', name: 'Button', hint: 'A link that looks like a button — https only' },
  { key: 'image', name: 'Image', hint: 'A hosted image with required alt text' },
  { key: 'divider', name: 'Divider', hint: 'A rule between sections' },
]

// Six accents, the house warmth, plus a validated hex — blue is left out on
// purpose, the same call the bio page made.
const ACCENTS: ReadonlyArray<{ name: string; hex: string }> = [
  { name: 'Amber', hex: '#b45309' },
  { name: 'Forest', hex: '#3f6212' },
  { name: 'Plum', hex: '#86198f' },
  { name: 'Crimson', hex: '#9f1239' },
  { name: 'Ink', hex: '#292524' },
  { name: 'Teal', hex: '#0f766e' },
]

const EMAIL_FONT =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const INK = '#211a12'
const MUTED = '#6f6455'
const RULE = '#e5e0d8'

const PREVIEW_ROOT = 'nl-preview-scope'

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
 *  reason named: http pages on modern mail clients are a broken-image risk,
 *  and javascript: URLs do not even run in email. */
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

/** Validated hex or null. */
function hexColor(raw: string): string | null {
  const t = raw.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(t)) return t.toLowerCase()
  if (/^[0-9a-fA-F]{6}$/.test(t)) return `#${t.toLowerCase()}`
  return null
}

function newBlock(type: BlockType): Block {
  return { id: mkId(), type, text: '', body: '', items: [], label: '', url: '', src: '', alt: '' }
}

// A sample issue whose content doubles as the tool's own documentation.
function sampleIssue(): { issue: Issue; blocks: Block[] } {
  const issue: Issue = {
    preheader: 'The one about building HTML that survives the inbox',
    brand: 'The ShareOnWeb Letter',
    accent: '#b45309',
    intro:
      'Every mail client keeps a different rulebook, and the only format they all obey is the oldest one: tables, inline styles, and nothing clever. This issue was built that way, in a browser tab, with the export copied straight into the mail service.',
    sender: 'Harsh at ShareOnWeb',
    footerNote: 'You are reading this because a tool pointed you here.',
    unsubscribe: 'https://example.com/unsubscribe',
  }
  const blocks: Block[] = [
    { ...newBlock('heading'), text: 'Why tables, in this decade' },
    {
      ...newBlock('paragraph'),
      body:
        'A web page can take any CSS you throw at it. An email cannot: Gmail strips <style> blocks, Outlook freezes at grid layouts, and JavaScript simply does not run. The format that survives is a table with every style written inline on the element itself.',
    },
    { ...newBlock('divider') },
    { ...newBlock('heading'), text: 'What this builder does about it' },
    {
      ...newBlock('bullets'),
      items: [
        'Every block renders as table rows with the styles on the cells',
        'Links are validated https, because http images break and javascript links never worked',
        'Images demand alt text before they render, the way a broken image should be described',
        'The preview is 600 pixels wide, the width mail clients actually give you',
      ],
    },
    {
      ...newBlock('button'),
      label: 'Open Email Newsletter Builder',
      url: 'https://shareonweb.vercel.app/newsletter-builder',
    },
    {
      ...newBlock('paragraph'),
      body: 'Copy the HTML part, paste it into your mail service, and send. The builder does not send anything itself, which is one fewer promise to break.',
    },
  ]
  return { issue, blocks }
}

function blockSummary(b: Block): string {
  switch (b.type) {
    case 'heading':
      return b.text.trim() || 'Blank heading'
    case 'paragraph':
      return b.body.trim() ? b.body.trim().split('\n')[0].slice(0, 70) : 'Blank paragraph'
    case 'bullets':
      return b.items.map((i) => i.trim()).find((i) => i !== '') ?? 'Blank bullet list'
    case 'button':
      return b.label.trim() || 'Blank button'
    case 'image':
      return b.src.trim() || 'Blank image'
    case 'divider':
      return 'Divider'
  }
}

// ---------- the builder: one builder, every consumer ----------
// issueTable() is the single source for what an issue is: table rows with
// every style inline. The live preview injects its output and the two
// exports write it — the copy action ships the table markup alone (what a
// mail service wants as the HTML part) and the file download wraps the same
// markup in a viewable document with zero JavaScript.

function blockRows(b: Block, accent: string): string[] {
  switch (b.type) {
    case 'heading': {
      const t = b.text.trim()
      return t
        ? [
            `<tr><td style="padding:18px 32px 6px 32px;"><h2 style="margin:0;font-size:20px;line-height:1.3;color:${INK};font-family:${EMAIL_FONT};">${escapeHtml(t)}</h2></td></tr>`,
          ]
        : []
    }
    case 'paragraph': {
      const t = b.body.trim()
      return t
        ? [
            `<tr><td style="padding:6px 32px 14px 32px;"><p style="margin:0;font-size:15px;line-height:1.65;color:${INK};font-family:${EMAIL_FONT};">${escapeHtml(t).replace(/\n/g, '<br>')}</p></td></tr>`,
          ]
        : []
    }
    case 'bullets': {
      const items = b.items.map((i) => i.trim()).filter((i) => i !== '').slice(0, MAX_BULLETS)
      if (items.length === 0) return []
      return [
        `<tr><td style="padding:6px 32px 14px 52px;"><ul style="margin:0;padding-left:18px;font-size:15px;line-height:1.65;color:${INK};font-family:${EMAIL_FONT};">${items
          .map((i) => `<li style="margin-bottom:6px;">${escapeHtml(i)}</li>`)
          .join('')}</ul></td></tr>`,
      ]
    }
    case 'button': {
      const label = b.label.trim()
      const url = httpsUrl(b.url)
      if (!label || !url) return []
      return [
        `<tr><td style="padding:8px 32px 16px 32px;"><a href="${escapeHtml(url)}" style="display:inline-block;background:${accent};color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600;font-family:${EMAIL_FONT};">${escapeHtml(label)}</a></td></tr>`,
      ]
    }
    case 'image': {
      const url = httpsUrl(b.src)
      const alt = b.alt.trim()
      if (!url) return []
      return [
        `<tr><td style="padding:8px 32px 16px 32px;"><img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" width="536" style="width:100%;max-width:536px;height:auto;border-radius:8px;display:block;font-family:${EMAIL_FONT};"></td></tr>`,
      ]
    }
    case 'divider':
      return [
        `<tr><td style="padding:10px 32px;"><div style="border-top:1px solid ${RULE};line-height:1px;font-size:1px;">&nbsp;</div></td></tr>`,
      ]
  }
}

/** The complete table markup of the issue — the export's HTML part. */
function issueTable(issue: Issue, blocks: Block[]): string {
  const accent = hexColor(issue.accent) ?? ACCENTS[0].hex
  const rows = blocks.flatMap((b) => blockRows(b, accent)).join('\n')
  const preheader = issue.preheader.trim()
  const brand = issue.brand.trim() || 'Newsletter'
  const intro = issue.intro.trim()
  const sender = issue.sender.trim() || 'The sender'
  const note = issue.footerNote.trim()
  const unsub = httpsUrl(issue.unsubscribe)
  return [
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2efe9;margin:0;padding:24px 0;">',
    '<tr><td align="center" style="padding:24px 12px;">',
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;background:#ffffff;border-radius:12px;">',
    preheader
      ? `<tr><td style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#ffffff;">${escapeHtml(preheader)}</td></tr>`
      : '',
    `<tr><td style="background:${accent};padding:28px 32px;border-radius:12px 12px 0 0;"><h1 style="margin:0;font-size:24px;line-height:1.25;color:#ffffff;font-family:${EMAIL_FONT};">${escapeHtml(brand)}</h1></td></tr>`,
    intro
      ? `<tr><td style="padding:24px 32px 10px 32px;"><p style="margin:0;font-size:16px;line-height:1.65;color:${INK};font-family:${EMAIL_FONT};">${escapeHtml(intro)}</p></td></tr>`
      : '',
    rows,
    `<tr><td style="padding:22px 32px;border-top:1px solid ${RULE};"><p style="margin:0 0 6px 0;font-size:12px;line-height:1.6;color:${MUTED};font-family:${EMAIL_FONT};">${escapeHtml(sender)}${note ? ` &middot; ${escapeHtml(note)}` : ''}</p>${
      unsub
        ? `<p style="margin:0;font-size:12px;line-height:1.6;font-family:${EMAIL_FONT};"><a href="${escapeHtml(unsub)}" style="color:${accent};">Unsubscribe</a></p>`
        : ''
    }</td></tr>`,
    '</table>',
    '</td></tr>',
    '</table>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The copy export: exactly the table markup, nothing wrapped around it. */
function buildCopyHtml(issue: Issue, blocks: Block[]): string {
  return issueTable(issue, blocks)
}

/** The file export: the same markup in a viewable standalone document, zero
 *  JavaScript, with a comment that names the HTML part's boundaries. */
function buildFileHtml(issue: Issue, blocks: Block[]): string {
  const title = escapeHtml(issue.brand.trim() || 'Newsletter')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title}</title>`,
    '</head>',
    '<body style="margin:0;">',
    '<!-- Everything between the two BUILD markers below is the markup a mail service wants as the HTML part; copy it from the tool instead if pasting is easier. -->',
    '<!-- BUILD: HTML PART START -->',
    issueTable(issue, blocks),
    '<!-- BUILD: HTML PART END -->',
    '<!-- Built with ShareOnWeb&#8217;s Email Newsletter Builder. This file carries no JavaScript, and neither does the email it came from: mail clients strip style blocks and run no script, which is why every style above is inline and the layout is tables. -->',
    '</body>',
    '</html>',
  ].join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, and fall back to the sample — a corrupt or half-written key
 *  never becomes a broken page. */
function loadStored(): { issue: Issue; blocks: Block[] } | null {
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
    const iss = isObj(e.issue) ? e.issue : {}
    const blocks: Block[] = (e.blocks as unknown[])
      .filter(isObj)
      .filter((r) => typeof r.type === 'string' && typeKeys.includes(r.type))
      .slice(0, MAX_BLOCKS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        type: r.type as BlockType,
        text: str(r.text),
        body: str(r.body),
        items: Array.isArray(r.items)
          ? (r.items as unknown[]).filter((i): i is string => typeof i === 'string').slice(0, MAX_BULLETS)
          : [],
        label: str(r.label),
        url: str(r.url),
        src: str(r.src),
        alt: str(r.alt),
      }))
    return {
      issue: {
        preheader: str(iss.preheader).slice(0, 160),
        brand: str(iss.brand).slice(0, 120),
        accent: str(iss.accent).slice(0, 7),
        intro: str(iss.intro).slice(0, 1000),
        sender: str(iss.sender).slice(0, 120),
        footerNote: str(iss.footerNote).slice(0, 220),
        unsubscribe: str(iss.unsubscribe).slice(0, 300),
      },
      blocks,
    }
  } catch {
    return null
  }
}

// ---------- the tool ----------

export function NewsletterBuilderTool() {
  // Defaults on both server and client for the first render; the stored
  // draft arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here.
  const [issue, setIssue] = useState<Issue>({
    preheader: '',
    brand: '',
    accent: ACCENTS[0].hex,
    intro: '',
    sender: '',
    footerNote: '',
    unsubscribe: '',
  })
  const [blocks, setBlocks] = useState<Block[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [customAccent, setCustomAccent] = useState('')
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty
  // draft.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ issue, blocks }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [issue, blocks, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a draft is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.blocks.length > 0) {
        setIssue(stored.issue)
        setBlocks(stored.blocks)
        setSelectedId(stored.blocks[0]?.id ?? null)
        const hex = hexColor(stored.issue.accent)
        if (hex && !ACCENTS.some((a) => a.hex === hex)) setCustomAccent(hex)
      } else {
        const sample = sampleIssue()
        setIssue(sample.issue)
        setBlocks(sample.blocks)
        setSelectedId(sample.blocks[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const accent = customAccent ? (hexColor(customAccent) ?? ACCENTS[0].hex) : issue.accent
  const currentIdx = Math.max(0, blocks.findIndex((b) => b.id === selectedId))
  const current = blocks[currentIdx] ?? null

  const updateIssue = (patch: Partial<Issue>) => setIssue((i) => ({ ...i, ...patch }))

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

  const addOfType = (type: BlockType) => {
    if (blocks.length >= MAX_BLOCKS) return
    const block = newBlock(type)
    setBlocks([...blocks, block])
    setSelectedId(block.id)
  }

  const setBullets = (text: string) => {
    if (!current) return
    updateBlock(current.id, { items: text.split('\n').slice(0, MAX_BULLETS) })
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setIssue({ preheader: '', brand: '', accent: ACCENTS[0].hex, intro: '', sender: '', footerNote: '', unsubscribe: '' })
    setBlocks([])
    setSelectedId(null)
    setCustomAccent('')
  }

  const loadSample = () => {
    const sample = sampleIssue()
    setIssue(sample.issue)
    setBlocks(sample.blocks)
    setSelectedId(sample.blocks[0]?.id ?? null)
    setCustomAccent('')
  }

  // One builder, two consumers: the preview injects the same table markup
  // the exports write.
  const previewHtml = useMemo(
    () => (blocks.length > 0 || issue.intro.trim() !== '' ? issueTable(issue, blocks) : ''),
    [issue, blocks],
  )
  const copyHtml = useMemo(() => buildCopyHtml(issue, blocks), [issue, blocks])
  const fileHtml = useMemo(() => buildFileHtml(issue, blocks), [issue, blocks])

  const hasDraft = blocks.length > 0 || issue.intro.trim() !== '' || issue.brand.trim() !== ''
  const atCap = blocks.length >= MAX_BLOCKS
  const typeName = (key: BlockType) => BLOCK_TYPES.find((t) => t.key === key)?.name ?? 'Block'

  // The link checks, reported honestly where they are edited.
  const buttonUrlOk = current?.type === 'button' ? httpsUrl(current.url) : null
  const imageSrcOk = current?.type === 'image' ? httpsUrl(current.src) : null
  const imageAltMissing = current?.type === 'image' ? current.alt.trim() === '' : false
  const unsubOk = httpsUrl(issue.unsubscribe)

  const doCopy = async () => {
    if (!hasDraft) return
    const ok = await copyWithFeedback(copyHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const downloadFile = () => {
    if (!hasDraft) return
    try {
      downloadBlob(new Blob([fileHtml], { type: 'text/html;charset=utf-8' }), 'newsletter.html')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
          <Mail className="size-4" aria-hidden="true" /> Load the sample issue
        </Button>
        {hasDraft && (
          <TwoStepClear
            question="Delete the whole draft and the stored copy from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="newsletter-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="newsletter-fixed-parts">
            <p className="text-xs font-medium text-muted-foreground">The fixed parts</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="nl-f-preheader">Preheader (the inbox snippet)</Label>
                <Input
                  id="nl-f-preheader"
                  value={issue.preheader}
                  onChange={(e) => updateIssue({ preheader: e.target.value })}
                  placeholder="One line the inbox preview reads"
                  maxLength={160}
                  className="mt-1.5"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Rendered hidden inside the issue: the snippet mail clients show under the subject.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="nl-f-brand">Header band title</Label>
                  <Input
                    id="nl-f-brand"
                    value={issue.brand}
                    onChange={(e) => updateIssue({ brand: e.target.value })}
                    placeholder="The newsletter's name"
                    maxLength={120}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="nl-f-sender">Sender line</Label>
                  <Input
                    id="nl-f-sender"
                    value={issue.sender}
                    onChange={(e) => updateIssue({ sender: e.target.value })}
                    placeholder="Who sends it"
                    maxLength={120}
                    className="mt-1.5"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="nl-f-intro">Intro paragraph</Label>
                <Textarea
                  id="nl-f-intro"
                  value={issue.intro}
                  onChange={(e) => updateIssue({ intro: e.target.value })}
                  rows={3}
                  maxLength={1000}
                  placeholder="The opening of the issue"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Accent</Label>
                <div role="group" aria-label="Accent color" className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.hex}
                      type="button"
                      aria-pressed={accent === a.hex}
                      title={a.name}
                      onClick={() => {
                        updateIssue({ accent: a.hex })
                        setCustomAccent('')
                      }}
                      className={cn(
                        'size-7 rounded-full border-2 transition-transform',
                        accent === a.hex ? 'border-foreground scale-110' : 'border-transparent',
                      )}
                      style={{ background: a.hex }}
                    >
                      <span className="sr-only">{a.name}</span>
                    </button>
                  ))}
                  <Input
                    value={customAccent}
                    onChange={(e) => setCustomAccent(e.target.value)}
                    placeholder="#a855f7"
                    aria-label="Custom accent hex"
                    className="h-8 w-24 font-mono text-xs"
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Six swatches or a hex; a broken hex falls back to amber, and the preview shows which one wins.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="nl-f-note">Footer note</Label>
                  <Input
                    id="nl-f-note"
                    value={issue.footerNote}
                    onChange={(e) => updateIssue({ footerNote: e.target.value })}
                    placeholder="The small line at the foot"
                    maxLength={220}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="nl-f-unsub">Unsubscribe link (https)</Label>
                  <Input
                    id="nl-f-unsub"
                    value={issue.unsubscribe}
                    onChange={(e) => updateIssue({ unsubscribe: e.target.value })}
                    placeholder="https://…"
                    maxLength={300}
                    className="mt-1.5 font-mono text-xs"
                  />
                  {issue.unsubscribe.trim() !== '' && !unsubOk && (
                    <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                      Not an https URL — the footer link will not render.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="newsletter-block-list">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The content stack</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {blocks.length} of {MAX_BLOCKS}
              </p>
            </div>
            {blocks.length > 0 ? (
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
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
                No blocks yet. Add one below, or load the sample issue to see the shape.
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
                {MAX_BLOCKS} blocks is the cap; an issue that long wants a series anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_BLOCKS} blocks. Rows reorder, duplicate and delete; the selected block edits below.
              </p>
            )}
          </div>

          {current && (
            <div className="rounded-xl border bg-card p-4" data-testid="newsletter-block-editor">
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
              </div>

              <div className="mt-4 space-y-3">
                {current.type === 'heading' && (
                  <div>
                    <Label htmlFor="nl-f-h">Heading text</Label>
                    <Input
                      id="nl-f-h"
                      value={current.text}
                      onChange={(e) => updateBlock(current.id, { text: e.target.value })}
                      placeholder="The section's title"
                      maxLength={120}
                      className="mt-1.5"
                    />
                  </div>
                )}
                {current.type === 'paragraph' && (
                  <div>
                    <Label htmlFor="nl-f-p">Paragraph</Label>
                    <Textarea
                      id="nl-f-p"
                      value={current.body}
                      onChange={(e) => updateBlock(current.id, { body: e.target.value })}
                      rows={5}
                      maxLength={2000}
                      placeholder="The running text"
                      className="mt-1.5"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">Line breaks become real breaks in the mail.</p>
                  </div>
                )}
                {current.type === 'bullets' && (
                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="nl-f-b">Bullet points</Label>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {current.items.length} of {MAX_BULLETS} lines
                      </span>
                    </div>
                    <Textarea
                      id="nl-f-b"
                      value={current.items.join('\n')}
                      onChange={(e) => setBullets(e.target.value)}
                      rows={5}
                      maxLength={2000}
                      placeholder={'One point per line\nUp to ten lines'}
                      className="mt-1.5"
                    />
                  </div>
                )}
                {current.type === 'button' && (
                  <>
                    <div>
                      <Label htmlFor="nl-f-bl">Button label</Label>
                      <Input
                        id="nl-f-bl"
                        value={current.label}
                        onChange={(e) => updateBlock(current.id, { label: e.target.value })}
                        placeholder="Read the whole thing"
                        maxLength={80}
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="nl-f-bu">Button link (https)</Label>
                      <Input
                        id="nl-f-bu"
                        value={current.url}
                        onChange={(e) => updateBlock(current.id, { url: e.target.value })}
                        placeholder="https://…"
                        maxLength={300}
                        className="mt-1.5 font-mono text-xs"
                      />
                      {current.url.trim() !== '' && !buttonUrlOk && (
                        <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                          Not an https URL — the button will not render. http images break on modern clients and
                          javascript: links never worked in mail.
                        </p>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      A fake button, honestly: an anchor with padding, the way email buttons are built, because real form
                      controls do not survive mail clients.
                    </p>
                  </>
                )}
                {current.type === 'image' && (
                  <>
                    <div>
                      <Label htmlFor="nl-f-is">Image URL (https, hosted somewhere public)</Label>
                      <Input
                        id="nl-f-is"
                        value={current.src}
                        onChange={(e) => updateBlock(current.id, { src: e.target.value })}
                        placeholder="https://…"
                        maxLength={300}
                        className="mt-1.5 font-mono text-xs"
                      />
                      {current.src.trim() !== '' && !imageSrcOk && (
                        <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                          Not an https URL — the image will not render.
                        </p>
                      )}
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Email images must live on a public host; there is no upload here, and this tool never claims one.
                      </p>
                    </div>
                    <div>
                      <Label htmlFor="nl-f-ia">Alt text (required)</Label>
                      <Input
                        id="nl-f-ia"
                        value={current.alt}
                        onChange={(e) => updateBlock(current.id, { alt: e.target.value })}
                        placeholder="What the image shows"
                        maxLength={160}
                        className="mt-1.5"
                      />
                      {imageAltMissing && (
                        <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                          Missing alt text — the block renders anyway, but the image-markup carries an empty description,
                          and that is on you, not the mail client.
                        </p>
                      )}
                    </div>
                  </>
                )}
                {current.type === 'divider' && (
                  <p className="text-xs text-muted-foreground">A rule between sections; nothing to edit here.</p>
                )}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Blank fields are left out of the issue; switching types keeps what you typed.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The inbox preview</p>
              <p className="text-xs tabular-nums text-muted-foreground">600 px &middot; tables &middot; inline styles</p>
            </div>
            <div className="mt-3 overflow-x-auto rounded-2xl border bg-muted/40" data-testid="newsletter-preview">
              {hasDraft ? (
                <div id={PREVIEW_ROOT} style={{ width: 624, maxWidth: '100%' }} dangerouslySetInnerHTML={{ __html: previewHtml }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Mail className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No issue yet. Add a block, or load the sample issue.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              This is the email-client reality, not browser flattery: the same table markup the export writes, at the width
              mail clients actually give, with every style inline because mail clients strip style blocks and run no
              JavaScript.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="newsletter-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={doCopy} disabled={!hasDraft}>
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML part'}
              </Button>
              <Button type="button" variant="outline" onClick={downloadFile} disabled={!hasDraft}>
                <Download className="size-4" aria-hidden="true" /> Download the file
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The copy action puts exactly the table markup a mail service wants as the HTML part on your clipboard &mdash;
              paste it into the service&rsquo;s own HTML editor. The file is the same markup in a standalone document with
              zero JavaScript, with the part boundaries named in comments inside.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">What this tool does not do</p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              It does not send. Sending needs an account with a mail service, and building the HTML is the part a browser
              can do honestly. Build here, paste there, send from the service that owns the list.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_BLOCKS} blocks is the cap and bullet lists take {MAX_BULLETS} lines; links and images must be
        https or they refuse to render, with the refusal named where you type; and the draft persists under {STORAGE_KEY} in
        this browser only, one browser, no account, no sync. The neighbors are named: Landing Page Builder owns the product
        web page and AI Email Assistant writes the words &mdash; this one builds the issue, and nothing here touches the
        network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the issue is built, previewed and exported locally, and the only thing stored is the draft itself in this browser under one localStorage key." />
    </div>
  )
}
