'use client'

// Content Calendar Builder — plan a month of posts across platforms in this
// tab: a month header for the facts, a board that lays the days out as cells
// of chips, a status pipeline that reads idea → drafting → scheduled →
// published, and every post editable in place. One renderer draws the month
// and feeds every consumer — the live preview, the standalone HTML export
// (zero JavaScript: the header, the board, the platform index, every post
// card, the pipeline counts, and a footer that says the file carries no
// script) and the print pages all drink from the same well, so the month you
// look at is the month you get. The filters change the view, never the data.
// Storage is this browser only, under one localStorage key; nothing uploads,
// nothing syncs, nothing posts anywhere. The neighbors are named: Hashtag
// Generator makes tags for one post, OG Preview shows how one link unfurls
// when shared, Email Newsletter Builder builds the issue that survives the
// inbox, and Meta Tags writes one page's share markup — nothing planned the
// month across platforms, so this tool does.

import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, CalendarDays, Check, ChevronDown, Copy, Download, LayoutGrid, Plus, Printer, Trash2, Workflow } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface CalMeta {
  title: string
  /** Free text on purpose: "January" or "Spring term" — no picker. */
  month: string
  /** Where you post, one line: "@yourshop everywhere". */
  handles: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Eight ways a post ships. The dot color is constant per platform across
 *  the panel, the board, the preview, the export and the printout. */
type Platform = 'instagram' | 'youtube' | 'x' | 'linkedin' | 'facebook' | 'newsletter' | 'blog' | 'other'

/** Four stages a post moves through. Published is a status you set by hand —
 *  nothing here talks to any platform API or fetches a count. */
type Status = 'idea' | 'drafting' | 'scheduled' | 'published'

/** One post on one day. The link is kept as typed and re-validated at every
 *  read; the day is a plain number 1–31, clamped at every write. */
interface Post {
  id: string
  day: number
  platform: Platform
  status: Status
  title: string
  caption: string
  hashtags: string
  link: string
}

/** The add-form's buffer: the day stays a string while it is being typed. */
interface Draft {
  day: string
  platform: Platform
  status: Status
  title: string
  caption: string
  hashtags: string
  link: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-content-calendar-v1'
/** Two posts a day at a 31-day month. The cap is named again where it binds —
 *  in the add form, on the disabled button and in the honest-limits line. */
const MAX_POSTS = 62
const MAX_TITLE = 120
const MAX_CAPTION = 400
const MAX_HASHTAGS = 160
const MAX_LINK = 400

const DAY_COUNTS: ReadonlyArray<number> = [28, 29, 30, 31]
const DEFAULT_DAYS = 30

const PLATFORMS: ReadonlyArray<{ key: Platform; name: string; dot: string }> = [
  { key: 'instagram', name: 'Instagram', dot: '#bb3a6d' },
  { key: 'youtube', name: 'YouTube', dot: '#a13c1c' },
  { key: 'x', name: 'X', dot: '#241c11' },
  { key: 'linkedin', name: 'LinkedIn', dot: '#7d4b9c' },
  { key: 'facebook', name: 'Facebook', dot: '#2f6f6a' },
  { key: 'newsletter', name: 'Newsletter', dot: '#8b5e2a' },
  { key: 'blog', name: 'Blog', dot: '#3f6212' },
  { key: 'other', name: 'Other', dot: '#57534e' },
]

/** Fixed chip colors: idea gray, drafting amber, scheduled green, published
 *  deep green — the published chip is solid, because done is done. */
const STATUSES: ReadonlyArray<{ key: Status; name: string; dot: string; chipBg: string; chipInk: string }> = [
  { key: 'idea', name: 'Idea', dot: '#57534e', chipBg: 'rgba(87,83,78,.12)', chipInk: '#57534e' },
  { key: 'drafting', name: 'Drafting', dot: '#b45309', chipBg: 'rgba(180,83,9,.14)', chipInk: '#9a4a0c' },
  { key: 'scheduled', name: 'Scheduled', dot: '#4a7c59', chipBg: 'rgba(74,124,89,.16)', chipInk: '#33604a' },
  { key: 'published', name: 'Published', dot: '#1f3d2b', chipBg: '#1f3d2b', chipInk: '#f3efe6' },
]

const PLATFORM_MAP = Object.fromEntries(PLATFORMS.map((p) => [p.key, p] as const)) as Record<Platform, (typeof PLATFORMS)[number]>
const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.key, s] as const)) as Record<Status, (typeof STATUSES)[number]>

// The month's fixed look: the house paper ground, ink text, one green accent
// — not a theme panel on purpose; the brief is the month, not the skins.
const PLAN_BG = '#fbf7ee'
const PLAN_TEXT = '#241c11'
const PLAN_MUTED = '#6f6455'
const PLAN_ACCENT = '#33604a'
const PLAN_EDGE = 'rgba(36,28,17,.14)'
const PLAN_AMBER = '#9a4a0c'
const MONO_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const BOARD_ROOT = 'cc-board-root'
const BOARD_SEL = `#${BOARD_ROOT}`
const PREVIEW_ROOT = 'cc-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'cc-print-root'

/** Print pages carry four post cards each — sixty-two pages of one card each
 *  would be a ream of paper for a schedule. */
const POSTS_PER_PAGE = 4

const WEEKDAYS: ReadonlyArray<string> = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

const EMPTY_DRAFT: Draft = { day: '1', platform: 'instagram', status: 'idea', title: '', caption: '', hashtags: '', link: '' }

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

function isPlatform(v: unknown): v is Platform {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(PLATFORM_MAP, v)
}

function isStatus(v: unknown): v is Status {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATUS_MAP, v)
}

/** A validated https URL, or null. The renderer refuses anything else with
 *  the reason named where it is typed: javascript: URLs do not belong in a
 *  document, and http pages trip browser warnings. */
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

/** Split a hashtag line into individual tags: separators are spaces or
 *  commas, one leading # is tolerated, empties and duplicates drop. The
 *  160-character field is the cap — no artificial tag limit on top of it. */
function parseHashtags(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const piece of raw.split(/[\s,]+/)) {
    const tag = piece.replace(/^#+/, '').trim()
    if (tag === '') continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
  }
  return out
}

function newPost(): Post {
  return { id: mkId(), day: 1, platform: 'instagram', status: 'idea', title: '', caption: '', hashtags: '', link: '' }
}

/** Posts in day order; the sort is stable, so same-day posts keep the order
 *  they were added in. Reordering is not a feature — days sort. */
function byDay(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => a.day - b.day)
}

function countByStatus(posts: Post[]): Record<Status, number> {
  const counts: Record<Status, number> = { idea: 0, drafting: 0, scheduled: 0, published: 0 }
  for (const p of posts) counts[p.status] += 1
  return counts
}

function countByPlatform(posts: Post[]): Record<Platform, number> {
  const counts: Record<Platform, number> = { instagram: 0, youtube: 0, x: 0, linkedin: 0, facebook: 0, newsletter: 0, blog: 0, other: 0 }
  for (const p of posts) counts[p.platform] += 1
  return counts
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

// ---------- the renderer: one renderer, every consumer ----------
// ccCss(), monthHeaderMarkup(), boardMarkup(), statusChipMarkup(),
// platformIndexMarkup(), postCardMarkup(), pipelineMarkup() and
// monthPagesMarkup() are the single source for what this month is. The live
// preview, the exported document and the print pages all render their
// output, so nothing about the month is ever implemented twice and the
// panel cannot drift from the file.

function ccCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${PLAN_BG};color:${PLAN_TEXT};font-family:${SANS_STACK};line-height:1.6}`,
    `${prefix}.cc-page{box-sizing:border-box;padding:2.2rem 1.8rem;background:${PLAN_BG}}`,
    `${prefix}.cc-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${PLAN_ACCENT}}${prefix}.cc-cover-title{margin:0;font-size:2rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}${prefix}.cc-rule{width:4rem;height:3px;border-radius:999px;background:${PLAN_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.cc-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.cc-meta-line strong{color:${PLAN_TEXT};font-weight:600}`,
    `${prefix}.cc-board-title,.cc-pipe-title,.cc-idx-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;overflow-wrap:anywhere}${prefix}.cc-board-title{margin-top:0}`,
    `${prefix}.cc-week,.cc-row{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:.4rem}${prefix}.cc-week{margin:0 0 .4rem}${prefix}.cc-row{margin:0 0 .4rem;break-inside:avoid}`,
    `${prefix}.cc-weekday{margin:0;font-size:.62rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED}}`,
    `${prefix}.cc-cell{min-width:0;min-height:3.4rem;overflow:hidden;display:flex;flex-direction:column;gap:.25rem;border:1px solid ${PLAN_EDGE};border-radius:.6rem;padding:.4rem .45rem;background:rgba(255,255,255,.32)}${prefix}.cc-dead{border-color:transparent;background:transparent}`,
    `${prefix}.cc-daynum{margin:0;font-size:.66rem;font-weight:700;color:${PLAN_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.cc-chip{display:flex;align-items:center;gap:.3rem;max-width:100%;min-width:0;padding:.1rem .3rem;border-left:3px solid ${PLAN_EDGE};border-radius:.35rem;background:rgba(36,28,17,.05)}`,
    `${prefix}.cc-chip-dot{flex:0 0 auto;width:.5rem;height:.5rem;border-radius:999px}`,
    `${prefix}.cc-chip-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.72rem}`,
    `${prefix}.cc-empty{margin:auto 0 0;font-size:.68rem;font-style:italic;color:${PLAN_MUTED}}`,
    `${prefix}.cc-st{display:inline-flex;align-items:center;padding:.06rem .45rem;border-radius:999px;font-size:.66rem;font-weight:600;letter-spacing:.02em;border:1px solid ${PLAN_EDGE};white-space:nowrap}`,
    `${prefix}.cc-note{margin:.8rem 0 0;font-size:.8rem;font-style:italic;color:${PLAN_MUTED};overflow-wrap:anywhere}${prefix}.cc-beyond-note{margin:.5rem 0 0;font-size:.82rem;color:${PLAN_AMBER}}`,
    `${prefix}.cc-pipe{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}${prefix}.cc-pipe-step{display:inline-flex;align-items:center;gap:.4rem}${prefix}.cc-pipe-count{font-size:.92rem;font-variant-numeric:tabular-nums;color:${PLAN_MUTED}}${prefix}.cc-pipe-sep{font-size:.8rem;color:${PLAN_MUTED}}`,
    `${prefix}.cc-total{margin:.9rem 0 0;font-size:.95rem;color:${PLAN_MUTED}}`,
    `${prefix}.cc-idx{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr));gap:.4rem .9rem}${prefix}.cc-idx li{display:flex;align-items:center;gap:.5rem;min-width:0;font-size:.9rem}${prefix}.cc-idx-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${prefix}.cc-idx-count{margin-left:auto;flex:0 0 auto;font-variant-numeric:tabular-nums;color:${PLAN_MUTED}}${prefix}.cc-idx-dot{flex:0 0 auto;width:.65rem;height:.65rem;border-radius:999px}`,
    `${prefix}.cc-post{break-inside:avoid;margin:0 0 1rem;padding:1rem 1.1rem;border:1px solid ${PLAN_EDGE};border-radius:.8rem;background:rgba(255,255,255,.32)}`,
    `${prefix}.cc-post-head{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}`,
    `${prefix}.cc-post-day{margin:0;font-size:.7rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_ACCENT};font-variant-numeric:tabular-nums}`,
    `${prefix}.cc-post-dot{flex:0 0 auto;width:.65rem;height:.65rem;border-radius:999px}${prefix}.cc-post-plat{font-size:.82rem;color:${PLAN_MUTED}}${prefix}.cc-post-st{margin-left:auto}`,
    `${prefix}.cc-post-title{margin:.5rem 0 0;font-size:1.05rem;font-weight:700;overflow-wrap:anywhere}${prefix}.cc-post-cap{margin:.4rem 0 0;font-size:.92rem;white-space:pre-wrap;overflow-wrap:anywhere}`,
    `${prefix}.cc-tags{margin:.5rem 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:.25rem .5rem}${prefix}.cc-tag{font-family:${MONO_STACK};font-size:.78rem;color:${PLAN_ACCENT}}`,
    `${prefix}.cc-post-link{margin:.45rem 0 0;font-size:.85rem;overflow-wrap:anywhere}${prefix}.cc-post-link a{color:${PLAN_ACCENT};text-decoration:none}${prefix}.cc-post-link a:hover{text-decoration:underline;text-underline-offset:3px}`,
    `${prefix}.cc-flag{margin:.45rem 0 0;font-size:.8rem;font-style:italic;color:${PLAN_AMBER};overflow-wrap:anywhere}`,
    `${prefix}.cc-contact{margin:1.6rem 0 0;font-size:.9rem;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.cc-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${PLAN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${PLAN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function dotMarkup(dot: string, cls: string): string {
  return `<span class="${cls}" style="background:${dot}" aria-hidden="true"></span>`
}

function statusChipMarkup(key: Status): string {
  const st = STATUS_MAP[key]
  return `<span class="cc-st" style="background:${st.chipBg};color:${st.chipInk};border-color:${st.dot}">${st.name}</span>`
}

/** The markup for the month header: the title, the month as typed, and the
 *  handles line — every line optional except the title itself. */
function monthHeaderMarkup(meta: CalMeta, dayCount: number): string {
  const title = meta.title.trim() || 'Untitled month'
  const month = meta.month.trim()
  const handles = meta.handles.trim()
  return [
    '<header class="cc-cover">',
    `<p class="cc-kicker">Content calendar · ${dayCount} days on the board</p>`,
    `<h1 class="cc-cover-title">${escapeHtml(title)}</h1>`,
    '<div class="cc-rule" aria-hidden="true"></div>',
    month ? `<p class="cc-meta-line"><strong>Month</strong> ${escapeHtml(month)}</p>` : '',
    handles ? `<p class="cc-meta-line"><strong>Handles</strong> ${escapeHtml(handles)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** One board chip: the platform dot, the status as the chip's colored left
 *  edge, and the title truncated — a cell fits two posts a day without
 *  spilling, because the grid tracks are minmax(0,1fr) and the text clips. */
function chipMarkup(post: Post): string {
  const plat = PLATFORM_MAP[post.platform]
  const st = STATUS_MAP[post.status]
  const name = post.title.trim() || 'Untitled post'
  return `<span class="cc-chip" style="border-left-color:${st.dot}">${dotMarkup(plat.dot, 'cc-chip-dot')}<span class="cc-chip-name">${escapeHtml(name)}</span></span>`
}

/** The markup for the month grid: a weekday header, then ceil(dayCount/7)
 *  rows of day cells, day 1 starting Monday by design. dataPosts answers
 *  "does this day hold anything at all" so a cell whose posts are all
 *  filtered out can say "hidden by filter" honestly; viewPosts renders the
 *  chips. Beyond-the-month days have no cell — the grid is the month as
 *  chosen, and those posts are flagged in the lists instead. */
function boardMarkup(dataPosts: Post[], viewPosts: Post[], dayCount: number): string {
  const rows = Math.ceil(dayCount / 7)
  const dataByDay = new Map<number, number>()
  for (const p of dataPosts) {
    if (p.day < 1 || p.day > dayCount) continue
    dataByDay.set(p.day, (dataByDay.get(p.day) ?? 0) + 1)
  }
  const viewByDay = new Map<number, Post[]>()
  for (const p of byDay(viewPosts)) {
    if (p.day < 1 || p.day > dayCount) continue
    const list = viewByDay.get(p.day) ?? []
    list.push(p)
    viewByDay.set(p.day, list)
  }
  const weekdayRow = `<div class="cc-week">${WEEKDAYS.map((w) => `<p class="cc-weekday">${w}</p>`).join('')}</div>`
  const rowMarkup: string[] = []
  for (let r = 0; r < rows; r++) {
    const cells: string[] = []
    for (let c = 0; c < 7; c++) {
      const day = r * 7 + c + 1
      if (day > dayCount) {
        cells.push('<div class="cc-cell cc-dead"></div>')
        continue
      }
      const list = viewByDay.get(day) ?? []
      const chips = list.map((p) => chipMarkup(p)).join('\n')
      const empty =
        list.length === 0
          ? (dataByDay.get(day) ?? 0) > 0
            ? '<p class="cc-empty">hidden by filter</p>'
            : '<p class="cc-empty">nothing planned</p>'
          : ''
      cells.push([`<div class="cc-cell">`, `<p class="cc-daynum">${day}</p>`, chips, empty, '</div>'].filter((l) => l !== '').join('\n'))
    }
    rowMarkup.push(`<div class="cc-row">${cells.join('\n')}</div>`)
  }
  return [weekdayRow, ...rowMarkup].join('\n')
}

function beyondNoteMarkup(beyond: number, dayCount: number): string {
  return `<p class="cc-beyond-note">${beyond} ${beyond === 1 ? 'post sits' : 'posts sit'} on days past ${dayCount} — kept in the post list below, flagged, never dropped.</p>`
}

/** The markup for ONE post card: the day, the platform dot and name, the
 *  status chip, the title, the caption (line breaks preserved), the hashtags
 *  as individual #tags, the link only when https-valid, and the
 *  beyond-the-month flag when the day sits past the chosen count. */
function postCardMarkup(post: Post, n: number, total: number, dayCount: number): string {
  const plat = PLATFORM_MAP[post.platform]
  const st = STATUS_MAP[post.status]
  const link = httpsUrl(post.link)
  const tags = parseHashtags(post.hashtags)
  const title = post.title.trim() || 'Untitled post'
  const caption = post.caption.trim()
  const beyond = post.day > dayCount
  const tagsMarkup = tags.length > 0 ? `<ul class="cc-tags">${tags.map((t) => `<li class="cc-tag">#${escapeHtml(t)}</li>`).join('')}</ul>` : ''
  return [
    '<article class="cc-post">',
    `<div class="cc-post-head"><p class="cc-post-day">Day ${post.day} · post ${n} of ${total}</p>${dotMarkup(plat.dot, 'cc-post-dot')}<span class="cc-post-plat">${plat.name}</span><span class="cc-post-st">${statusChipMarkup(post.status)}</span></div>`,
    `<h3 class="cc-post-title">${escapeHtml(title)}</h3>`,
    caption ? `<p class="cc-post-cap">${escapeHtml(caption)}</p>` : '',
    tagsMarkup,
    link ? `<p class="cc-post-link"><a href="${escapeHtml(link)}" rel="noopener noreferrer" target="_blank">${escapeHtml(link)}</a></p>` : '',
    beyond ? `<p class="cc-flag">Day ${post.day} sits beyond this month&#39;s ${dayCount} days — kept and flagged here, never dropped.</p>` : '',
    '</article>',
  ].filter((l) => l !== '').join('\n')
}

function platformIndexMarkup(counts: Record<Platform, number>): string {
  const rows = PLATFORMS.map(
    (p) => `<li>${dotMarkup(p.dot, 'cc-idx-dot')}<span class="cc-idx-name">${p.name}</span><span class="cc-idx-count">${counts[p.key] > 0 ? counts[p.key] : '—'}</span></li>`,
  ).join('\n')
  return ['<section class="cc-index">', '<h2 class="cc-idx-title">Platforms</h2>', `<ul class="cc-idx">${rows}</ul>`, '</section>'].join('\n')
}

function pipelineMarkup(statusCounts: Record<Status, number>, total: number): string {
  const steps = STATUSES.map(
    (s) => `<span class="cc-pipe-step">${statusChipMarkup(s.key)}<span class="cc-pipe-count">${statusCounts[s.key]}</span></span>`,
  ).join('<span class="cc-pipe-sep" aria-hidden="true">→</span>')
  return [`<div class="cc-pipe">${steps}</div>`, `<p class="cc-total">${total} ${total === 1 ? 'post' : 'posts'} planned — published is a status you set by hand.</p>`].join('\n')
}

/** The month laid out as pages: header and board, pipeline and platform
 *  index, then the post cards four to a page. viewPosts only ever differs
 *  from dataPosts for the live preview's board; the export and the print
 *  path pass the same array twice, so no "hidden by filter" can leak into
 *  a file. */
function monthPagesMarkup(meta: CalMeta, dataPosts: Post[], viewPosts: Post[], dayCount: number): string {
  const sorted = byDay(dataPosts)
  const beyond = dataPosts.reduce((n, p) => (p.day > dayCount ? n + 1 : n), 0)
  const cards = sorted.map((p, i) => postCardMarkup(p, i + 1, sorted.length, dayCount))
  const postPages = chunk(cards, POSTS_PER_PAGE).map(
    (group, pi) => `<div class="cc-page">${pi === 0 ? '<h2 class="cc-idx-title">Every post</h2>' : ''}${group.join('\n')}</div>`,
  )
  return [
    `<div class="cc-page">${monthHeaderMarkup(meta, dayCount)}<h2 class="cc-board-title">The month board</h2>${boardMarkup(dataPosts, viewPosts, dayCount)}${beyond > 0 ? beyondNoteMarkup(beyond, dayCount) : ''}<p class="cc-note">Every week starts on a Monday, by design — the grid is laid out as chosen, and a day with nothing planned says so.</p></div>`,
    `<div class="cc-page"><h2 class="cc-pipe-title">The pipeline</h2>${pipelineMarkup(countByStatus(dataPosts), dataPosts.length)}${platformIndexMarkup(countByPlatform(dataPosts))}</div>`,
    ...postPages,
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the month header, the
// board, the pipeline, the platform index, every post card — and zero
// JavaScript, because a calendar's navigation is eyes, which is what ink was
// for. The footer says so, plainly.
function buildMonthDocument(meta: CalMeta, posts: Post[], dayCount: number): string {
  const title = escapeHtml(meta.title.trim() || 'Content calendar')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.cc-root{max-width:52rem;width:100%}',
    ccCss('.cc-root', '.cc-root '),
    '</style></head><body><main class="cc-root">',
    monthPagesMarkup(meta, posts, posts, dayCount),
    contact ? `<p class="cc-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="cc-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Content Calendar Builder</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the list to its cap and the days to 1–31, default the
 *  enums safely, and keep the link as a string — it is re-validated at every
 *  render. A corrupt or half-written key never becomes a broken page. */
function loadStored(): { meta: CalMeta; posts: Post[]; dayCount: number } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.posts)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const posts: Post[] = (e.posts as unknown[])
      .filter(isObj)
      .slice(0, MAX_POSTS)
      .map((r) => {
        const n = Number(r.day)
        return {
          id: str(r.id) || mkId(),
          day: Number.isFinite(n) ? Math.min(31, Math.max(1, Math.round(n))) : 1,
          platform: isPlatform(r.platform) ? r.platform : 'other',
          status: isStatus(r.status) ? r.status : 'idea',
          title: str(r.title).slice(0, MAX_TITLE),
          caption: str(r.caption).slice(0, MAX_CAPTION),
          hashtags: str(r.hashtags).slice(0, MAX_HASHTAGS),
          link: str(r.link).slice(0, MAX_LINK),
        }
      })
    const dc = Number(e.dayCount)
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        month: str(m.month).slice(0, 80),
        handles: str(m.handles).slice(0, 120),
        footer: str(m.footer).slice(0, 160),
      },
      posts,
      dayCount: DAY_COUNTS.includes(dc) ? dc : DEFAULT_DAYS,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const BOARD_CSS = [
  ccCss(BOARD_SEL, `${BOARD_SEL} `),
  `${BOARD_SEL}{padding:1rem 1rem 1.2rem;border-radius:1rem}`,
].join('\n')

const PREVIEW_CSS = [
  ccCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays out the month — header
// and board, pipeline and platform index, the posts four to a page — and the
// browser's own dialog turns that into the PDF. Landscape: a calendar is
// wider than it is tall, and the paper should agree.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} .cc-page{page-break-after:always}`,
  `#${PRINT_ROOT} .cc-page:last-child{page-break-after:auto}`,
  '}',
  '@page{size:A4 landscape;margin:12mm 14mm}',
  ccCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- sample ----------
// A 31-day January sample whose content doubles as the tool's own
// documentation: fourteen posts across seven platforms, all four statuses
// exercised, one hashtag line with several tags, captions of varying
// lengths — and one post deliberately carrying an http link so the amber
// refusal is visible before a word is typed.

function sampleMonth(): { meta: CalMeta; posts: Post[]; dayCount: number } {
  const meta: CalMeta = {
    title: 'January — the workshop launch',
    month: 'January',
    handles: '@clayandkiln everywhere',
    footer: 'Questions about a class? hello@clayandkiln.example',
  }
  const posts: Post[] = [
    {
      ...newPost(),
      day: 1,
      platform: 'instagram',
      status: 'idea',
      title: 'Teaser: hands on clay',
      caption: 'Close-up of the wheel spinning, no text yet — the film is just hands and clay. Hold this for the first Monday and change nothing about the crop.',
      hashtags: '#workshop #ceramics #comingsoon',
      link: '',
    },
    {
      ...newPost(),
      day: 2,
      platform: 'blog',
      status: 'drafting',
      title: 'Why we built the studio blog',
      caption: 'A short origin post so the announcement lands somewhere that can be linked to. The draft ends with the class dates as plain text until the classes page exists.',
      hashtags: '#studio #behindthescenes',
      link: 'https://clayandkiln.example/blog/why-we-built-this',
    },
    {
      ...newPost(),
      day: 3,
      platform: 'x',
      status: 'published',
      title: 'Studio opens February 3',
      caption: 'The counters are built, the kiln is wired, and the first wheel class is February 3. The longer thread runs Monday.',
      hashtags: '#smallbusiness',
      link: 'https://clayandkiln.example',
    },
    {
      ...newPost(),
      day: 6,
      platform: 'newsletter',
      status: 'scheduled',
      title: 'Issue 1: the launch note',
      caption: 'One email: the story, the dates, the price, one photo of the kiln. The subject line is still being argued over.',
      hashtags: '',
      link: 'https://clayandkiln.example/newsletter',
    },
    {
      ...newPost(),
      day: 8,
      platform: 'instagram',
      status: 'drafting',
      title: 'Kiln opening reel',
      caption: 'Fifteen seconds: the door opens, the glow, cut to the shelves. Text overlay names the date three times — nobody reads it once.',
      hashtags: '#reels #pottery #kiln',
      link: '',
    },
    {
      ...newPost(),
      day: 10,
      platform: 'youtube',
      status: 'idea',
      title: 'Studio tour walkthrough',
      caption: 'A longer walk-through — the room, the wheels, the glaze wall. The script is one bullet list right now.',
      hashtags: '#studiotour #pottery',
      link: '',
    },
    {
      ...newPost(),
      day: 12,
      platform: 'linkedin',
      status: 'scheduled',
      title: 'We are hiring a Saturday technician',
      caption: 'Announce the part-time kiln-tech role. Plain and warm, no jargon — this one is for the neighbourhood, not the algorithm.',
      hashtags: '#hiring',
      link: 'https://clayandkiln.example/jobs',
    },
    {
      ...newPost(),
      day: 14,
      platform: 'instagram',
      status: 'published',
      title: 'First batch out of the kiln',
      caption: 'Photo dump of the test fire. The caption under each photo names the glaze; comments answered until noon.',
      hashtags: '#firstfire #ceramics',
      link: '',
    },
    {
      ...newPost(),
      day: 15,
      platform: 'x',
      status: 'idea',
      title: 'Poll: which class first?',
      caption: 'Wheel-throwing Saturday or hand-building Thursday? A one-tap poll costs nothing and steers the timetable.',
      hashtags: '',
      link: '',
    },
    {
      ...newPost(),
      day: 18,
      platform: 'blog',
      status: 'scheduled',
      title: 'The full class calendar post',
      caption: 'The long post every other link points at: dates, prices, what to wear, what to bring. This is the URL that goes in every bio from here on.',
      hashtags: '#classes #pottery',
      link: 'https://clayandkiln.example/classes',
    },
    {
      ...newPost(),
      day: 20,
      platform: 'facebook',
      status: 'drafting',
      title: 'Event: the launch afternoon',
      caption: 'The event page for the launch afternoon — paste the classes link, invite the page followers, keep the description under one screen. The flyer link below is still http, on purpose: watch the amber flag and fix it.',
      hashtags: '',
      link: 'http://clayandkiln.example/flyer',
    },
    {
      ...newPost(),
      day: 22,
      platform: 'newsletter',
      status: 'idea',
      title: 'Issue 2 draft notes',
      caption: 'Bullet list only: what fired, who taught, what is next. No subject line yet — the launch issue has to go out first.',
      hashtags: '',
      link: '',
    },
    {
      ...newPost(),
      day: 24,
      platform: 'instagram',
      status: 'scheduled',
      title: 'Behind the wheel carousel',
      caption: 'Five slides, one per class, the price on the last slide. Same wording as the classes post so nothing drifts.',
      hashtags: '#wheel #classes #january #workshop #pottery',
      link: 'https://clayandkiln.example/classes',
    },
    {
      ...newPost(),
      day: 27,
      platform: 'youtube',
      status: 'published',
      title: 'The tour video is live',
      caption: 'The walk-through went up with chapters and the class dates in the description. The end screen points at the blog.',
      hashtags: '#studio #tour',
      link: 'https://clayandkiln.example/watch/tour',
    },
  ]
  return { meta, posts, dayCount: 31 }
}

// ---------- small JSX economy helpers ----------
// The labeled fields and the quiet icon actions repeat a lot; these keep the
// file inside its house line budget without hiding any behavior.

function TextField({ id, label, hint, value, onChange, placeholder, max }: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder: string; max: number }) {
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

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function ContentCalendarTool() {
  // Defaults on both server and client for the first render; the stored month
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<CalMeta>({ title: '', month: '', handles: '', footer: '' })
  const [posts, setPosts] = useState<Post[]>([])
  const [dayCount, setDayCount] = useState<number>(DEFAULT_DAYS)
  // The two filters are view state — never stored, never mixed into the data.
  const [filterPlatform, setFilterPlatform] = useState<'all' | Platform>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | Status>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty month.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, posts, dayCount }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, posts, dayCount, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a month is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setPosts(stored.posts)
        setDayCount(stored.dayCount)
      } else {
        const sample = sampleMonth()
        setMeta(sample.meta)
        setPosts(sample.posts)
        setDayCount(sample.dayCount)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const statusCounts = useMemo(() => countByStatus(posts), [posts])
  const platformCounts = useMemo(() => countByPlatform(posts), [posts])
  const sortedPosts = useMemo(() => byDay(posts), [posts])
  const viewPosts = useMemo(
    () => posts.filter((p) => (filterPlatform === 'all' || p.platform === filterPlatform) && (filterStatus === 'all' || p.status === filterStatus)),
    [posts, filterPlatform, filterStatus],
  )
  const beyondCount = useMemo(() => posts.reduce((n, p) => (p.day > dayCount ? n + 1 : n), 0), [posts, dayCount])

  const updateMeta = (patch: Partial<CalMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updatePost = (id: string, patch: Partial<Omit<Post, 'id'>>) => setPosts((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  // Days clamp on every write: a number input can still be typed into, and
  // 0 or 45 never becomes a day. An empty field keeps the last valid day.
  const setPostDay = (id: string, raw: string) => {
    const n = Math.round(Number(raw))
    if (raw.trim() === '' || !Number.isFinite(n)) return
    updatePost(id, { day: Math.min(31, Math.max(1, n)) })
  }

  const removePost = (id: string) => {
    setPosts((cur) => cur.filter((p) => p.id !== id))
    if (openId === id) setOpenId(null)
  }

  const draftDayParsed = Math.round(Number(draft.day))
  const draftDayOk = draft.day.trim() !== '' && Number.isInteger(draftDayParsed) && draftDayParsed >= 1 && draftDayParsed <= 31
  const draftLinkOk = httpsUrl(draft.link) !== null

  const addPost = () => {
    if (posts.length >= MAX_POSTS) {
      toast.error(`${MAX_POSTS} posts is the cap — two per day at a 31-day month; a month that full wants an edit, not an add`)
      return
    }
    if (!draftDayOk) {
      toast.error('The day must be a whole number from 1 to 31')
      return
    }
    const post: Post = {
      id: mkId(),
      day: draftDayParsed,
      platform: draft.platform,
      status: draft.status,
      title: draft.title,
      caption: draft.caption,
      hashtags: draft.hashtags,
      link: draft.link,
    }
    setPosts((cur) => [...cur, post])
    // Text fields reset; day, platform and status stay — the next post is
    // usually for another day on the same channel.
    setDraft((d) => ({ ...d, title: '', caption: '', hashtags: '', link: '' }))
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', month: '', handles: '', footer: '' })
    setPosts([])
    setDayCount(DEFAULT_DAYS)
    setFilterPlatform('all')
    setFilterStatus('all')
    setOpenId(null)
    setDraft(EMPTY_DRAFT)
  }

  const loadSample = () => {
    const sample = sampleMonth()
    setMeta(sample.meta)
    setPosts(sample.posts)
    setDayCount(sample.dayCount)
    setFilterPlatform('all')
    setFilterStatus('all')
    setOpenId(null)
  }

  // One renderer, three consumers: the board card and the preview inject the
  // same markup the export writes, and the export writes the very same
  // functions' output into the standalone document.
  const boardView = useMemo(() => (posts.length === 0 ? '' : boardMarkup(posts, viewPosts, dayCount)), [posts, viewPosts, dayCount])
  const previewMarkup = useMemo(() => (posts.length === 0 ? '' : monthPagesMarkup(meta, posts, viewPosts, dayCount)), [meta, posts, viewPosts, dayCount])
  const exportHtml = useMemo(() => (posts.length === 0 ? '' : buildMonthDocument(meta, posts, dayCount)), [meta, posts, dayCount])
  const printMarkup = useMemo(() => (posts.length === 0 ? '' : monthPagesMarkup(meta, posts, posts, dayCount)), [meta, posts, dayCount])

  const hasPosts = posts.length > 0
  const atPostCap = posts.length >= MAX_POSTS

  const downloadHtml = () => {
    if (!hasPosts) return
    try {
      const name = meta.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'content-calendar'
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasPosts) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <style>{BOARD_CSS}</style>
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="contentcalendar-sample">
            <CalendarDays className="size-4" aria-hidden="true" /> Load the sample month
          </Button>
          {hasPosts && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {posts.length} of {MAX_POSTS} posts
              {beyondCount > 0 ? ` · ${beyondCount} beyond the month` : ` · ${posts.length - beyondCount} on the board`}
            </p>
          )}
        </div>
        {hasPosts && (
          <TwoStepClear
            question="Delete every post, filter state and the stored month from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="contentcalendar-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. Both children carry min-w-0. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="contentcalendar-meta">
            <p className="text-xs font-medium text-muted-foreground">The month header</p>
            <div className="mt-3 space-y-3">
              <TextField id="cc-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="January — the workshop launch" max={160} />
              <TextField
                id="cc-f-month"
                label="Month (free text)"
                hint="No picker on purpose: you type exactly what you mean, and every export prints it as typed."
                value={meta.month}
                onChange={(v) => updateMeta({ month: v })}
                placeholder="January, or Spring term"
                max={80}
              />
              <TextField id="cc-f-handles" label="Handles line" hint="Where you post — printed under the title." value={meta.handles} onChange={(v) => updateMeta({ handles: v })} placeholder="@yourshop everywhere" max={120} />
              {/* One column below 480px: two side-by-side inputs have an
                  intrinsic min width the card cannot shrink below on a phone. */}
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <div className="min-w-0">
                  <Label htmlFor="cc-f-days">Days on the board</Label>
                  <select id="cc-f-days" value={dayCount} onChange={(e) => setDayCount(Number(e.target.value))} className={cn(SELECT_CLS, 'mt-1.5 w-full')}>
                    {DAY_COUNTS.map((n) => (
                      <option key={n} value={n}>
                        {n} days
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-muted-foreground">Resizes the grid only.</p>
                </div>
                <TextField id="cc-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Questions? hello@yourshop.example" max={160} />
              </div>
              <p className="text-xs text-muted-foreground">Posts on days past the chosen count stay in the data — flagged beyond the month in the list, the board note and the export, never dropped.</p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="contentcalendar-editor">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The posts</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {posts.length} of {MAX_POSTS}
              </p>
            </div>

            <div className="mt-3 rounded-lg border bg-background p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Add a post</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Input
                  value={draft.day}
                  onChange={(e) => setDraft((d) => ({ ...d, day: e.target.value }))}
                  placeholder="Day"
                  maxLength={2}
                  inputMode="numeric"
                  aria-label="Day of month, 1 to 31"
                  className="w-20 shrink-0 font-mono text-xs tabular-nums"
                />
                <select value={draft.platform} onChange={(e) => setDraft((d) => ({ ...d, platform: e.target.value as Platform }))} aria-label="Platform for the new post" className={cn(SELECT_CLS, 'min-w-36 flex-1')}>
                  {PLATFORMS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value as Status }))} aria-label="Status for the new post" className={cn(SELECT_CLS, 'min-w-32 flex-1')}>
                  {STATUSES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <Input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="Post title — what you&rsquo;d actually publish" maxLength={MAX_TITLE} aria-label="Title for the new post" className="mt-2" />
              <Textarea value={draft.caption} onChange={(e) => setDraft((d) => ({ ...d, caption: e.target.value }))} rows={3} maxLength={MAX_CAPTION} placeholder="Caption — what goes under it" aria-label="Caption for the new post" className="mt-2 min-h-20" />
              <div className="mt-2 grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
                <Input value={draft.hashtags} onChange={(e) => setDraft((d) => ({ ...d, hashtags: e.target.value }))} placeholder="#tags — spaces or commas separate" maxLength={MAX_HASHTAGS} aria-label="Hashtags for the new post" className="font-mono text-xs" />
                <Input value={draft.link} onChange={(e) => setDraft((d) => ({ ...d, link: e.target.value }))} placeholder="https://… (optional)" maxLength={MAX_LINK} aria-label="Link for the new post" className="font-mono text-xs" />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={addPost} disabled={atPostCap}>
                  <Plus className="size-4" aria-hidden="true" /> Add post
                </Button>
                {draft.day.trim() !== '' && !draftDayOk && (
                  <p className="text-xs text-amber-600" aria-live="polite">
                    Day must be a whole number from 1 to 31.
                  </p>
                )}
              </div>
              {draft.link.trim() !== '' && !draftLinkOk && (
                <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                  Not an https link — the post will carry none. javascript: URLs do not belong in a document, and http pages trip browser warnings.
                </p>
              )}
            </div>

            {sortedPosts.length > 0 ? (
              <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {sortedPosts.map((p) => {
                  const plat = PLATFORM_MAP[p.platform]
                  const st = STATUS_MAP[p.status]
                  const open = openId === p.id
                  const linkOk = httpsUrl(p.link) !== null
                  return (
                    <div key={p.id} className={cn('rounded-lg border p-2.5', open ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : p.id)}
                          aria-expanded={open}
                          aria-label={`Edit the day ${p.day} post: ${p.title.trim() || 'Untitled post'}`}
                          className="min-w-0 flex-1 rounded-md text-left"
                        >
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Day {p.day}</span>
                            <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: plat.dot }} aria-hidden="true" />
                            <span className="text-xs text-muted-foreground">{plat.name}</span>
                            <span className="inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold" style={{ background: st.chipBg, color: st.chipInk, borderColor: st.dot }}>
                              {st.name}
                            </span>
                            {p.day > dayCount && <span className="text-[10px] font-medium text-amber-600">beyond the month</span>}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1 text-sm">
                            <ChevronDown className={cn('size-3.5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
                            <span className="min-w-0 truncate">{p.title.trim() || 'Untitled post'}</span>
                          </span>
                        </button>
                        <IconAction label={`Delete the day ${p.day} post`} onClick={() => removePost(p.id)}>
                          <Trash2 className="size-4" aria-hidden="true" />
                        </IconAction>
                      </div>
                      {open && (
                        <div className="mt-2 border-t pt-2">
                          <Input value={p.title} onChange={(e) => updatePost(p.id, { title: e.target.value })} placeholder="Post title" maxLength={MAX_TITLE} aria-label={`Title for the day ${p.day} post`} className="text-sm" />
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Input type="number" min={1} max={31} value={p.day} onChange={(e) => setPostDay(p.id, e.target.value)} inputMode="numeric" aria-label={`Day of month for the day ${p.day} post`} className="w-20 shrink-0 font-mono text-xs tabular-nums" />
                            <select value={p.platform} onChange={(e) => updatePost(p.id, { platform: e.target.value as Platform })} aria-label={`Platform for the day ${p.day} post`} className={cn(SELECT_CLS, 'min-w-32 flex-1')}>
                              {PLATFORMS.map((pl) => (
                                <option key={pl.key} value={pl.key}>
                                  {pl.name}
                                </option>
                              ))}
                            </select>
                            <select value={p.status} onChange={(e) => updatePost(p.id, { status: e.target.value as Status })} aria-label={`Status for the day ${p.day} post`} className={cn(SELECT_CLS, 'min-w-32 flex-1')}>
                              {STATUSES.map((s) => (
                                <option key={s.key} value={s.key}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <Textarea value={p.caption} onChange={(e) => updatePost(p.id, { caption: e.target.value })} rows={3} maxLength={MAX_CAPTION} placeholder="Caption" aria-label={`Caption for the day ${p.day} post`} className="mt-2 min-h-20" />
                          <div className="mt-2 grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
                            <Input value={p.hashtags} onChange={(e) => updatePost(p.id, { hashtags: e.target.value })} placeholder="#tags" maxLength={MAX_HASHTAGS} aria-label={`Hashtags for the day ${p.day} post`} className="font-mono text-xs" />
                            <Input value={p.link} onChange={(e) => updatePost(p.id, { link: e.target.value })} placeholder="https://… (optional)" maxLength={MAX_LINK} aria-label={`Link for the day ${p.day} post`} className="font-mono text-xs" />
                          </div>
                          {p.day > dayCount && (
                            <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                              Day {p.day} is beyond this month&rsquo;s {dayCount} days — kept in the data, flagged on the board note and in the export, never dropped.
                            </p>
                          )}
                          {p.link.trim() !== '' && !linkOk && (
                            <p className="mt-1.5 text-xs text-amber-600" aria-live="polite">
                              Not an https link — the post will carry none. javascript: URLs do not belong in a document, and http pages trip browser warnings.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No posts yet. Add one above, or load the sample month to see the shape.</p>
            )}
            {atPostCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_POSTS} posts is the cap — two per day at a 31-day month; a month that full wants an edit, not an add.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_POSTS} posts — two per day at a 31-day month, the cap named here where it binds. Rows sort by day; expand one to edit it.</p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="contentcalendar-board">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <LayoutGrid className="size-3.5" aria-hidden="true" /> The month board
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter the board by platform"
                  value={filterPlatform}
                  onChange={(e) => setFilterPlatform(e.target.value === 'all' ? 'all' : (e.target.value as Platform))}
                  className={cn(SELECT_CLS, 'max-w-44')}
                >
                  <option value="all">All platforms</option>
                  {PLATFORMS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter the board by status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value === 'all' ? 'all' : (e.target.value as Status))}
                  className={cn(SELECT_CLS, 'max-w-40')}
                >
                  <option value="all">All statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {hasPosts ? (
              <div className="mt-3 max-h-[30rem] overflow-y-auto rounded-2xl border bg-muted/40 [scrollbar-width:thin]">
                <div id={BOARD_ROOT} dangerouslySetInnerHTML={{ __html: boardView }} />
              </div>
            ) : (
              <div className="mt-3 flex aspect-[2/1] w-full flex-col items-center justify-center gap-2 rounded-2xl border bg-muted/40 p-6 text-center">
                <LayoutGrid className="size-5 text-muted-foreground" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">No posts yet. Add one, or load the sample month.</p>
              </div>
            )}
            {beyondCount > 0 && (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {beyondCount} of {posts.length} posts sit on days past {dayCount} — the grid shows {dayCount} days; the posts stay in the data, flagged in the list and the export, never dropped.
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              The two selects filter the view only — the data is untouched, and a day whose posts are all hidden says &ldquo;hidden by filter&rdquo; instead of pretending to be empty. Day 1 starts Monday for simplicity; a cell with nothing planned says so.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="contentcalendar-pipeline">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Workflow className="size-3.5" aria-hidden="true" /> The pipeline
              </p>
              <p className="text-xs text-muted-foreground">computed live from the data, never stored</p>
            </div>
            {hasPosts ? (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {STATUSES.map((s, i) => (
                    <Fragment key={s.key}>
                      {i > 0 && <ArrowRight className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />}
                      <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5" style={{ background: s.chipBg, color: s.chipInk, borderColor: s.dot }}>
                        <span className="text-[11px] font-semibold">{s.name}</span>
                        <span className="text-[11px] tabular-nums">{statusCounts[s.key]}</span>
                      </span>
                    </Fragment>
                  ))}
                </div>
                <div className="mt-4 space-y-1 border-t pt-3">
                  {PLATFORMS.map((p) => (
                    <p key={p.key} className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="flex min-w-0 items-baseline gap-1.5">
                        <span className="inline-block size-2 shrink-0 rounded-full" style={{ background: p.dot }} aria-hidden="true" />
                        <span className="min-w-0 truncate text-muted-foreground">{p.name}</span>
                      </span>
                      <span className="tabular-nums">{platformCounts[p.key] > 0 ? platformCounts[p.key] : '—'}</span>
                    </p>
                  ))}
                </div>
                <p className="mt-3 text-sm tabular-nums">
                  {posts.length} of {MAX_POSTS} posts
                  {beyondCount > 0 ? ` · ${beyondCount} beyond the month` : ` · ${posts.length - beyondCount} on the board`}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No posts yet — the pipeline counts appear the moment one is added.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Counts are derived from the posts on every render — the panel cannot disagree with the board. Published is a status you set by hand; nothing here talks to a platform API.</p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The month preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="contentcalendar-preview">
              {hasPosts ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <CalendarDays className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No posts yet. Add one, or load the sample month.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the same renderer output the export writes — month header, board, pipeline, platform index, every post card. The board cells answer the filters; the post list always shows everything; the data itself never changes.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="contentcalendar-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasPosts}>
                <Download className="size-4" aria-hidden="true" /> Download the month
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasPosts} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the month header with the handles line, the board with its day cells and chips, the platform index, every post as a card with its tags and its https link, and the pipeline counts — a footer says the file carries no script. It opens from disk or any static host, named from the title&rsquo;s slug.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="contentcalendar-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasPosts}>
                <Printer className="size-4" aria-hidden="true" /> Print the month
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">A4 landscape: the header and the board on one page, the pipeline and platform index on the next, then the posts four to a page; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: up to {MAX_POSTS} posts — two per day at a 31-day month, the cap named where it binds; the day-count select resizes the view, and posts on days past the
        count are flagged, never dropped; links render only when they validate as https, because javascript: URLs do not belong in a document.{' '}
        Hashtag Generator makes tags for one post; OG Preview shows how one link unfurls when shared; Email Newsletter Builder builds the issue that survives the inbox; Meta Tags
        writes one page&rsquo;s share markup &mdash; nothing planned the month across platforms, so this does. The calendar stores what you type; it does not post anywhere,
        schedule with any platform API, or fetch counts &mdash; published is a status you set by hand. Nothing here touches the network, and the month persists under{' '}
        {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the month is planned, filtered and exported locally, and the only thing stored is the calendar itself in this browser under one localStorage key." />

      {/* Print-only: the whole month, laid out from the same renderer output
          as the preview and the export; the visibility trick hides the page
          around it while printing. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasPosts && <div dangerouslySetInnerHTML={{ __html: printMarkup }} />}
      </div>
    </div>
  )
}
