'use client'

// Seating Chart Studio — seat the guests at their tables in this tab: a
// header for the event's facts, a guest list with free-text groups and notes,
// tables of one to twenty-four seats, and a drag-and-drop board that puts
// names in chairs, with the honest arithmetic live beside it — guests,
// seats, the unseated, the over-capacity tables and the duplicate names,
// all counted and flagged in amber, never blocked. One renderer draws the
// board and feeds every consumer — the editor's canvas, the live preview,
// the SVG file, the standalone HTML export (zero JavaScript: the chart
// header, the board and a guest directory, and a footer that says the file
// carries no script) and the print pages all drink from the same well, so
// the chart you look at is the chart you get. Storage is this browser only,
// under one localStorage key; nothing uploads, nothing syncs. The neighbors
// are named: Event Planner holds the event's dashboard — RSVPs, budget,
// countdown; Floor Plan Studio draws the room itself at real scale with
// furniture; Form Builder collects the answers — nothing seated the guests
// at their tables, so this tool does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Armchair, Check, Copy, Download, Plus, Printer, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface ChartMeta {
  title: string
  /** The room or address as one line — "the courtyard at Palm House". */
  venue: string
  /** Free text on purpose: "Saturday the 14th, dinner at eight". */
  date: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

/** Two shapes the board knows how to draw and size by seat count. */
type TableShape = 'round' | 'rect'

/** One person on the list. Assignments are DERIVED, never stored twice: a
 *  guest's tableId points at one table or is null (unseated) — there is no
 *  second copy of a guest anywhere in the data. */
interface Guest {
  id: string
  name: string
  /** Free-text party/side label — "bride's side", "work". The dot color is
   *  hashed from the name, so the same word always gets the same dot. */
  group: string
  note: string
  tableId: string | null
}

/** One table on the board. x/y live in the fixed 1200×800 logical canvas
 *  and are stored as-is — the SVG scales the space, not the numbers. */
interface Table {
  id: string
  label: string
  shape: TableShape
  seats: number
  x: number
  y: number
}

/** The live math, computed from the data and never stored — it is always
 *  re-derived, so the banner cannot disagree with the chart. */
interface ChartStats {
  seatCount: number
  unseated: number
  over: Array<{ label: string; seated: number; seats: number }>
  dups: string[]
}

/** What one drag carries between pointer events — board coordinates, not
 *  screen ones, so the math is the same at any rendered width. */
interface DragState {
  tableId: string
  pointerId: number
  startClientX: number
  startClientY: number
  originX: number
  originY: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-seating-v1'
const MAX_GUESTS = 120
const MAX_TABLES = 20
const MIN_SEATS = 1
const MAX_SEATS = 24
const BOARD_W = 1200
const BOARD_H = 800
/** Tables snap to a 10px grid — close enough to tidy, loose enough to feel. */
const SNAP = 10

/** The dot palette for guest groups: eight fixed colors, hashed by the
 *  group's name, so "bride's side" is the same dot everywhere it appears —
 *  panel, board, export and print. No blues or indigos on purpose. */
const GROUP_PALETTE: ReadonlyArray<string> = ['#33604a', '#8b5e2a', '#b45309', '#86198f', '#3f6212', '#9f1239', '#0f766e', '#57534e']
/** The dot for a guest with no group — present, neutral, honest. */
const GROUP_EMPTY = '#a8a29e'

// The chart's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is the seating, not the
// skins. Same constants the itinerary tool prints under.
const PLAN_BG = '#fbf7ee'
const PLAN_TEXT = '#241c11'
const PLAN_MUTED = '#6f6455'
const PLAN_ACCENT = '#33604a'
const PLAN_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'seating-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const BOARD_ROOT = 'seating-board-root'
const PRINT_ROOT = 'seating-print-root'

/** The one seat card, everywhere: 84×18 board units, with the group dot at
 *  the left edge and the name truncated to what the card can hold. */
const CARD_W = 84
const CARD_H = 18
/** Seat cards sit just outside the shape, staggered onto two rings so
 *  adjacent names never share a ring and never collide. */
const RING_A = 26
const RING_B = 48
/** How far from the edge a table's center is kept while dragging — the outer
 *  ring plus half a card, so a dragged table never parks its guests off the
 *  canvas. */
const CARD_MARGIN = RING_B + CARD_H / 2 + 4

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

const SVG_DECL = '<?xml version="1.0" encoding="UTF-8"?>'

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into HTML text AND attributes —
 *  and into SVG text and attributes, which are the same escaping. */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Numbers into SVG attributes at a stable two decimals — 66.8, not
 *  66.80000000000001, in every file this tool writes. */
function fmt(n: number): string {
  return String(Math.round(n * 100) / 100)
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

/** The filename slug, house way: from the title, or a plain fallback. */
function slugOf(title: string): string {
  return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40)
}

/** What a seat card can hold — a name cut to the card, an ellipsis where it
 *  was cut, so the board never renders text wider than its card. */
function truncateName(s: string, max: number): string {
  const t = s.trim()
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}

function groupColor(group: string): string {
  const g = group.trim().toLowerCase()
  if (g === '') return GROUP_EMPTY
  let h = 0
  for (let i = 0; i < g.length; i++) h = (h * 31 + g.charCodeAt(i)) >>> 0
  return GROUP_PALETTE[h % GROUP_PALETTE.length]
}

/** Round tables size by seats: radius 46 + 2.6 per seat — an 8-top is a
 *  134-unit circle, a 24-top a 217-unit one, big enough for the names. */
function roundRadius(seats: number): number {
  return 46 + seats * 2.6
}

/** Rect tables size by seats too: width grows fast, height slow, both
 *  capped, so the perimeter can carry the seat dots without crowding. */
function rectSize(seats: number): { w: number; h: number } {
  return { w: Math.min(150 + seats * 7, 320), h: Math.min(90 + seats * 2.5, 160) }
}

/** One seat position: where the chair dot sits and which way is "outward"
 *  — the direction its guest card is offset. */
interface SeatSpot {
  x: number
  y: number
  nx: number
  ny: number
}

/** The seat positions around a table. Round: evenly spread clockwise from
 *  twelve o'clock, on the circle. Rect: spread along the four edges in
 *  proportion to their lengths, inset from the corners, clockwise from the
 *  top-left, each with its edge's outward normal. */
function seatSpots(t: Table): SeatSpot[] {
  if (t.shape === 'round') {
    const r = roundRadius(t.seats)
    return Array.from({ length: t.seats }, (_, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / t.seats
      return { x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) }
    })
  }
  const { w, h } = rectSize(t.seats)
  const perim = 2 * (w + h)
  const raw = [(w / perim) * t.seats, (h / perim) * t.seats, (w / perim) * t.seats, (h / perim) * t.seats]
  const counts = raw.map((v) => Math.floor(v))
  let rem = t.seats - counts[0] - counts[1] - counts[2] - counts[3]
  const order = [0, 1, 2, 3].sort((a, b) => (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])))
  for (let k = 0; rem > 0; k++, rem--) counts[order[k % 4]] += 1
  const spots: SeatSpot[] = []
  const x0 = t.x - w / 2
  const y0 = t.y - h / 2
  const edge = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number, c: number, len: number) => {
    if (c <= 0) return
    const inset = Math.min(14, len / 4)
    const span = len - inset * 2
    for (let j = 0; j < c; j++) {
      const d = c === 1 ? len / 2 : inset + (span * j) / (c - 1)
      spots.push({ x: ax + ((bx - ax) / len) * d, y: ay + ((by - ay) / len) * d, nx, ny })
    }
  }
  edge(x0, y0, x0 + w, y0, 0, -1, counts[0], w)
  edge(x0 + w, y0, x0 + w, y0 + h, 1, 0, counts[1], h)
  edge(x0 + w, y0 + h, x0, y0 + h, 0, 1, counts[2], w)
  edge(x0, y0 + h, x0, y0, -1, 0, counts[3], h)
  return spots
}

function snap10(v: number): number {
  return Math.round(v / SNAP) * SNAP
}

/** Keep a dragged center where the whole table — shape, rings and cards —
 *  stays on the canvas. */
function clampTable(t: Table, x: number, y: number): [number, number] {
  const hw = (t.shape === 'round' ? roundRadius(t.seats) : rectSize(t.seats).w / 2) + CARD_MARGIN
  const hh = (t.shape === 'round' ? roundRadius(t.seats) : rectSize(t.seats).h / 2) + CARD_MARGIN
  return [Math.min(BOARD_W - hw, Math.max(hw, x)), Math.min(BOARD_H - hh, Math.max(hh, y))]
}

function tableLabel(t: Table, index: number): string {
  return t.label.trim() || `Table ${index + 1}`
}

/** Names appearing on the list more than once, keyed case-insensitively,
 *  carrying the first-seen spelling and the count — the raw material for
 *  the amber flag, which counts and never blocks. */
function duplicateCounts(guests: Guest[]): Map<string, { name: string; n: number }> {
  const counts = new Map<string, { name: string; n: number }>()
  for (const g of guests) {
    const k = g.name.trim().toLowerCase()
    if (k === '') continue
    const hit = counts.get(k)
    if (hit) hit.n += 1
    else counts.set(k, { name: g.name.trim(), n: 1 })
  }
  return counts
}

function duplicateNameSet(guests: Guest[]): Set<string> {
  const out = new Set<string>()
  for (const [k, c] of duplicateCounts(guests)) if (c.n > 1) out.add(k)
  return out
}

function statsFor(guests: Guest[], tables: Table[]): ChartStats {
  const seatCount = tables.reduce((n, t) => n + t.seats, 0)
  const unseated = guests.filter((g) => !g.tableId).length
  const over = tables
    .map((t, i) => ({ label: tableLabel(t, i), seated: guests.filter((g) => g.tableId === t.id).length, seats: t.seats }))
    .filter((r) => r.seated > r.seats)
  const dups = [...duplicateCounts(guests).values()].filter((c) => c.n > 1).map((c) => `${c.name} ×${c.n}`)
  return { seatCount, unseated, over, dups }
}

// ---------- the renderer: one renderer, every consumer ----------
// chartCss(), guestCardSvg(), tableSvg(), boardSvg(), headerMarkup() and
// directoryMarkup() are the single source for what this chart is. The
// editor's canvas, the live preview, the SVG file, the exported document
// and the print pages all render their output, so nothing about a table is
// ever implemented twice and the panel cannot drift from the file.

function chartCss(root: string, prefix = ''): string {
  const p = prefix
  return [
    `${root}{margin:0;background:${PLAN_BG};color:${PLAN_TEXT};font-family:${SANS_STACK};line-height:1.6}`,
    `${p}.sc-page{box-sizing:border-box;padding:2.2rem 1.8rem;background:${PLAN_BG}}`,
    `${p}.sc-cover{margin:0}${p}.sc-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${PLAN_ACCENT}}`,
    `${p}.sc-cover-title{margin:0;font-size:2rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${p}.sc-rule{width:4rem;height:3px;border-radius:999px;background:${PLAN_ACCENT};margin:.9rem 0 1rem}`,
    `${p}.sc-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${PLAN_MUTED};overflow-wrap:anywhere}${p}.sc-meta-line strong{color:${PLAN_TEXT};font-weight:600}`,
    `${p}.sc-board{margin:1.2rem 0 0;border:1px solid ${PLAN_EDGE};border-radius:.6rem;overflow:hidden;background:${PLAN_BG}}`,
    `${p}.sc-board svg,${p} > svg{display:block;width:100%;height:auto}`,
    `${p}.sc-boardbg{fill:${PLAN_BG}}`,
    `${p}.sc-shape{fill:#fffdf8;stroke:rgba(36,28,17,.4);stroke-width:1.6}${p}.sc-shape-sel{stroke:${PLAN_ACCENT};stroke-width:3}`,
    `${p}.sc-dot{fill:#fffdf8;stroke:rgba(36,28,17,.45);stroke-width:1.4}${p}.sc-dot-taken{fill:${PLAN_ACCENT};stroke:${PLAN_ACCENT}}`,
    `${p}.sc-tlabel{font-family:${SANS_STACK};font-size:12px;font-weight:700;fill:${PLAN_TEXT};text-anchor:middle}`,
    `${p}.sc-tcount{font-family:${SANS_STACK};font-size:9.5px;fill:${PLAN_MUTED};text-anchor:middle}${p}.sc-tcount-over{fill:#b45309;font-weight:700}`,
    `${p}.sc-gcard rect{fill:#fffdf8;stroke:rgba(36,28,17,.3);stroke-width:1}${p}.sc-gcard-over rect{fill:#fef3c7;stroke:#b45309;stroke-width:1.2}`,
    `${p}.sc-gname{font-family:${SANS_STACK};font-size:9.5px;fill:${PLAN_TEXT};text-anchor:start}`,
    `${p}.sc-unseat circle{fill:#fffdf8;stroke:rgba(36,28,17,.4);stroke-width:1.2}${p}.sc-unseat text{font-family:${SANS_STACK};font-size:10px;fill:${PLAN_MUTED};text-anchor:middle;pointer-events:none}`,
    `${p}.sc-empty-hint{font-family:${SANS_STACK};font-size:14px;fill:${PLAN_MUTED};text-anchor:middle}`,
    `${p}.sc-dir{margin:0;padding-top:1.2rem;border-top:1px solid ${PLAN_EDGE}}${p}.sc-dir-title{margin:0 0 .9rem;font-size:1.3rem;font-weight:700}`,
    `${p}.sc-dtable{width:100%;border-collapse:collapse;font-size:.92rem;margin:0 0 .8rem}`,
    `${p}.sc-dtable th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${PLAN_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${p}.sc-dtable td{padding:.38rem .55rem;border-bottom:1px solid ${PLAN_EDGE};vertical-align:top;overflow-wrap:anywhere}`,
    `${p}.sc-dup{color:#b45309;font-weight:600}${p}.sc-dir-note{margin:.2rem 0 0;font-size:.82rem;color:${PLAN_MUTED};font-style:italic}`,
    `${p}.sc-dir-empty{margin:0;font-size:.95rem;color:${PLAN_MUTED};font-style:italic}`,
    `${p}.sc-contact{margin:0 0 1rem;font-size:.9rem;color:${PLAN_MUTED};overflow-wrap:anywhere}`,
    `${p}.sc-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${PLAN_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${PLAN_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

/** The markup for ONE seat card: the group dot (only when the guest has a
 *  group) and the truncated name; over-capacity cards carry the amber fill. */
function guestCardSvg(guest: Guest, cx: number, cy: number, over: boolean): string {
  const group = guest.group.trim()
  const left = cx - CARD_W / 2
  const dot = group !== '' ? `<circle cx="${fmt(left + 10)}" cy="${fmt(cy)}" r="3.4" fill="${groupColor(group)}" aria-hidden="true"/>` : ''
  const cls = over ? 'sc-gcard sc-gcard-over' : 'sc-gcard'
  return [
    `<g class="${cls}">`,
    `<rect x="${fmt(left)}" y="${fmt(cy - CARD_H / 2)}" width="${CARD_W}" height="${CARD_H}" rx="5"/>`,
    dot,
    `<text class="sc-gname" x="${fmt(left + (group !== '' ? 18 : 9))}" y="${fmt(cy + 3.4)}">${escapeHtml(truncateName(guest.name, 12))}</text>`,
    '</g>',
  ].join('')
}

/** The unseat control on a seat card — only the editor's canvas carries it.
 *  The wrapper div delegates on data-unseat; the exports never render it. */
function unseatSvg(guestId: string, cx: number, cy: number): string {
  return `<g class="sc-unseat" data-unseat="${escapeHtml(guestId)}" role="button" aria-label="Unseat this guest"><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="7.5"/><text x="${fmt(cx)}" y="${fmt(cy + 3.5)}">×</text></g>`
}

/** The markup for ONE table: the shape sized by seats, the seat dots around
 *  it (filled up to the seated count), the label and the "5 / 8 seated"
 *  line inside (amber when over), one card per seated guest on the staggered
 *  rings, and any guests past the seats as amber cards stacked below. */
function tableSvg(t: Table, index: number, guests: Guest[], selected: boolean, interactive: boolean): string {
  const seated = guests.filter((g) => g.tableId === t.id)
  const over = seated.length > t.seats
  const isRound = t.shape === 'round'
  const r = roundRadius(t.seats)
  const { w, h } = rectSize(t.seats)
  const spots = seatSpots(t)
  const out: string[] = []
  out.push(`<g${interactive ? ` data-table-id="${escapeHtml(t.id)}"` : ''}>`)
  const shapeCls = selected ? 'sc-shape sc-shape-sel' : 'sc-shape'
  out.push(isRound ? `<circle class="${shapeCls}" cx="${fmt(t.x)}" cy="${fmt(t.y)}" r="${fmt(r)}"/>` : `<rect class="${shapeCls}" x="${fmt(t.x - w / 2)}" y="${fmt(t.y - h / 2)}" width="${fmt(w)}" height="${fmt(h)}" rx="16"/>`)
  spots.forEach((s, i) => {
    out.push(`<circle class="sc-dot${i < seated.length ? ' sc-dot-taken' : ''}" cx="${fmt(s.x)}" cy="${fmt(s.y)}" r="4.2"/>`)
  })
  out.push(`<text class="sc-tlabel" x="${fmt(t.x)}" y="${fmt(t.y - 2)}">${escapeHtml(truncateName(tableLabel(t, index), 14))}</text>`)
  out.push(`<text class="sc-tcount${over ? ' sc-tcount-over' : ''}" x="${fmt(t.x)}" y="${fmt(t.y + 13)}">${seated.length} / ${t.seats} seated</text>`)
  seated.forEach((guest, i) => {
    if (i >= spots.length) return
    const s = spots[i]
    const ring = RING_A + (i % 2) * (RING_B - RING_A)
    const cx = s.x + s.nx * ring
    const cy = s.y + s.ny * ring
    out.push(guestCardSvg(guest, cx, cy, false))
    if (interactive) out.push(unseatSvg(guest.id, cx + CARD_W / 2 - 1, cy - CARD_H / 2 + 1))
  })
  const bottomY = t.y + (isRound ? r : h / 2)
  seated.slice(t.seats).forEach((guest, i) => {
    const cy = bottomY + RING_B + CARD_H / 2 + 12 + i * (CARD_H + 4)
    out.push(guestCardSvg(guest, t.x, cy, true))
    if (interactive) out.push(unseatSvg(guest.id, t.x + CARD_W / 2 - 1, cy - CARD_H / 2 + 1))
  })
  out.push('</g>')
  return out.join('\n')
}

/** The whole board: the 1200×800 canvas, its dot grid, and every table.
 *  interactive=true adds the delegation attributes and the unseat controls
 *  (the editor's canvas only); the preview, the SVG file and the export get
 *  the clean rendering. gridId differs per consumer so the page can hold
 *  several copies of the board without clashing pattern ids. */
function boardSvg(guests: Guest[], tables: Table[], opts: { interactive: boolean; selectedId: string | null; gridId: string }): string {
  const { interactive, selectedId, gridId } = opts
  const parts: string[] = []
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BOARD_W} ${BOARD_H}" width="${BOARD_W}" height="${BOARD_H}" role="img" aria-label="Seating chart board — tables and their seated guests">`)
  parts.push(`<defs><pattern id="${gridId}" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="1.1" fill="rgba(36,28,17,.10)"/></pattern></defs>`)
  parts.push(`<rect class="sc-boardbg" width="${BOARD_W}" height="${BOARD_H}"/>`)
  parts.push(`<rect width="${BOARD_W}" height="${BOARD_H}" fill="url(#${gridId})"/>`)
  if (tables.length === 0) {
    const hint =
      guests.length === 0
        ? 'The board is empty — add a table and some guests, or load the sample chart.'
        : `No tables yet — ${plural(guests.length, 'guest')} wait${guests.length === 1 ? 's' : ''} to be seated.`
    parts.push(`<text class="sc-empty-hint" x="${BOARD_W / 2}" y="${BOARD_H / 2}">${escapeHtml(hint)}</text>`)
  }
  tables.forEach((t, i) => parts.push(tableSvg(t, i, guests, selectedId === t.id, interactive)))
  parts.push('</svg>')
  return parts.join('\n')
}

/** The chart header: the kicker line with the live counts, the title, and
 *  the venue and free-text date when they are typed. */
function headerMarkup(meta: ChartMeta, guests: Guest[], tables: Table[]): string {
  const title = meta.title.trim() || 'Seating chart'
  const venue = meta.venue.trim()
  const date = meta.date.trim()
  const seats = tables.reduce((n, t) => n + t.seats, 0)
  const unseated = guests.filter((g) => !g.tableId).length
  return [
    '<header class="sc-cover">',
    `<p class="sc-kicker">Seating chart · ${plural(guests.length, 'guest')} · ${plural(seats, 'seat')} · ${unseated} unseated</p>`,
    `<h1 class="sc-cover-title">${escapeHtml(title)}</h1>`,
    '<div class="sc-rule" aria-hidden="true"></div>',
    venue !== '' ? `<p class="sc-meta-line"><strong>Venue</strong> ${escapeHtml(venue)}</p>` : '',
    date !== '' ? `<p class="sc-meta-line"><strong>Date</strong> ${escapeHtml(date)}</p>` : '',
    '</header>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The guest directory: one row per guest — name (amber when duplicated),
 *  group, table or an em dash, note — exactly as the export and the print
 *  pages carry it. */
function directoryMarkup(guests: Guest[], tables: Table[]): string {
  if (guests.length === 0) return '<p class="sc-dir-empty">No guests yet.</p>'
  const dups = duplicateNameSet(guests)
  const labels = new Map(tables.map((t, i) => [t.id, tableLabel(t, i)]))
  const rows = guests
    .map((g) => {
      const name = g.name.trim()
      const dup = dups.has(name.toLowerCase())
      const group = g.group.trim()
      const table = g.tableId !== null ? (labels.get(g.tableId) ?? '—') : '—'
      const note = g.note.trim()
      return [
        '<tr>',
        `<td>${dup ? `<span class="sc-dup">${escapeHtml(name)}</span>` : escapeHtml(name || '—')}</td>`,
        `<td>${escapeHtml(group) || '—'}</td>`,
        `<td>${escapeHtml(table)}</td>`,
        `<td>${escapeHtml(note) || '—'}</td>`,
        '</tr>',
      ].join('')
    })
    .join('\n')
  return [
    '<section class="sc-dir" id="sc-directory">',
    '<h2 class="sc-dir-title">The guest directory</h2>',
    '<table class="sc-dtable"><thead><tr><th scope="col">Guest</th><th scope="col">Group</th><th scope="col">Table</th><th scope="col">Note</th></tr></thead>',
    `<tbody>${rows}</tbody></table>`,
    '<p class="sc-dir-note">Names in amber appear more than once on the list — flagged, never blocked. &ldquo;&mdash;&rdquo; is an empty field, and unseated guests have no table yet.</p>',
    '</section>',
  ].join('\n')
}

// The standalone document: doctype, inline stylesheet, the chart header, the
// board, the guest directory — and zero JavaScript, because a seating chart
// is read, not scripted. The footer says so, plainly.
function buildChartDocument(meta: ChartMeta, guests: Guest[], tables: Table[]): string {
  const title = escapeHtml(meta.title.trim() || 'Seating chart')
  const svg = boardSvg(guests, tables, { interactive: false, selectedId: null, gridId: 'sc-grid-export' })
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'body{margin:0;display:flex;justify-content:center}',
    '.sc-root{max-width:52rem;width:100%}',
    chartCss('.sc-root', '.sc-root '),
    '</style></head><body><main class="sc-root">',
    `<div class="sc-page">${headerMarkup(meta, guests, tables)}<div class="sc-board">${svg}</div></div>`,
    `<div class="sc-page">${directoryMarkup(guests, tables)}</div>`,
    contact !== '' ? `<p class="sc-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="sc-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Seating Chart Studio</span><span>This file carries zero JavaScript.</span></footer>',
    '</main></body></html>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the lists to their caps, point unknown tableIds at null
 *  (unseated, not lost), and fall back to the sample — a corrupt or
 *  half-written key never becomes a broken page. */
function loadStored(): { meta: ChartMeta; guests: Guest[]; tables: Table[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
    if (!Array.isArray(e.guests) || !Array.isArray(e.tables)) return null
    const defaultX = (i: number): number => 150 + (i % 5) * 230
    const defaultY = (i: number): number => 150 + Math.floor(i / 5) * 200
    const tables: Table[] = (e.tables as unknown[])
      .filter(isObj)
      .slice(0, MAX_TABLES)
      .map((r, i) => {
        const seats = Math.round(num(r.seats, 8))
        return {
          id: str(r.id) || mkId(),
          label: str(r.label).slice(0, 40),
          shape: r.shape === 'rect' ? 'rect' : 'round',
          seats: Math.min(MAX_SEATS, Math.max(MIN_SEATS, seats)),
          x: Math.min(BOARD_W, Math.max(0, num(r.x, defaultX(i)))),
          y: Math.min(BOARD_H, Math.max(0, num(r.y, defaultY(i)))),
        }
      })
    const tableIds = new Set(tables.map((t) => t.id))
    const guests: Guest[] = (e.guests as unknown[])
      .filter(isObj)
      .slice(0, MAX_GUESTS)
      .map((r) => {
        const tid = str(r.tableId)
        return {
          id: str(r.id) || mkId(),
          name: str(r.name).slice(0, 80),
          group: str(r.group).slice(0, 40),
          note: str(r.note).slice(0, 120),
          tableId: tid !== '' && tableIds.has(tid) ? tid : null,
        }
      })
    const m = isObj(e.meta) ? e.meta : {}
    return {
      meta: {
        title: str(m.title).slice(0, 160),
        venue: str(m.venue).slice(0, 120),
        date: str(m.date).slice(0, 120),
        footer: str(m.footer).slice(0, 160),
      },
      guests,
      tables,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  chartCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:44rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
  // The editor's canvas needs the same renderer styles scoped to itself, and
  // it needs its own interaction rules: the pointer handlers live on the
  // wrapper div and delegate onto the generated markup, so the table groups
  // get a move cursor and the unseat badges a pointer one. touch-action:none
  // keeps a finger-drag from scrolling the page instead of moving the table.
  chartCss(`#${BOARD_ROOT}`, `#${BOARD_ROOT} `),
  `#${BOARD_ROOT}{touch-action:none;-webkit-user-select:none;user-select:none;border-radius:.75rem}`,
  `#${BOARD_ROOT} [data-table-id]{cursor:move}`,
  `#${BOARD_ROOT} [data-unseat]{cursor:pointer}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header and the
// board on one page and the guest directory on the next — the browser's own
// dialog turns that into the PDF, landscape because a seating board is wide.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.sc-print-page{page-break-after:always}',
  '.sc-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 landscape;margin:12mm 14mm}',
  chartCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- sample ----------

// A reception sample whose content doubles as the tool's own documentation:
// every behavior — three shapes and sizes, groups with their dots, a table
// deliberately over capacity by one, two guests deliberately left in the
// tray, a duplicated name — is exercised before a word is typed.
function sampleChart(): { meta: ChartMeta; guests: Guest[]; tables: Table[] } {
  const meta: ChartMeta = {
    title: 'Meera & Arjun — the reception',
    venue: 'The courtyard at Palm House',
    date: 'Saturday the 14th, dinner at eight',
    footer: 'Seat questions go to Aditi (the bride\u2019s cousin) until Friday.',
  }
  const famId = mkId()
  const friendsId = mkId()
  const workId = mkId()
  const tables: Table[] = [
    { id: famId, label: 'family', shape: 'round', seats: 8, x: 230, y: 250 },
    { id: friendsId, label: 'friends', shape: 'round', seats: 10, x: 620, y: 280 },
    { id: workId, label: 'work', shape: 'rect', seats: 6, x: 950, y: 250 },
  ]
  const g = (name: string, group: string, note: string, tableId: string | null): Guest => ({ id: mkId(), name, group, note, tableId })
  const guests: Guest[] = [
    g('Meera Iyer', "bride's side", 'The bride. Her side fills the family table — drag any table to rearrange it.', famId),
    g('Arjun Nair', "groom's side", 'The groom, seated on her side. Groups only color the dots — seating is free.', famId),
    g('Lakshmi Iyer', "bride's side", 'The bride\u2019s mother. Names, groups and notes edit inline right in the list.', famId),
    g('Rajan Iyer', "bride's side", 'Seats fill in list order — first come, first seated, by the dot count on the rim.', famId),
    g('Sunita Nair', "groom's side", 'The groom\u2019s mother. Filled dots are taken chairs; hollow ones are still open.', famId),
    g('Mohan Nair', "groom's side", '', famId),
    g('Ananya Rao', "bride's side", 'The bride\u2019s cousin — and half of this sample\u2019s deliberate duplicate name.', famId),
    g('Devika Menon', "bride's side", '', famId),
    g('Karthik Iyer', "bride's side", 'The ninth guest at an eight-seat table — the amber card below the shape is the over-capacity flag, counted, never blocked.', famId),
    g('Rohan Nair', "groom's side", 'The friends table runs five of ten — five hollow dots, five open chairs.', friendsId),
    g('Ishita Nair', "groom's side", '', friendsId),
    g('Sam Thomas', 'work', '', friendsId),
    g('Priya Kulkarni', 'work', 'A free-text group — type any word and its dot color follows the name everywhere.', friendsId),
    g('Ananya Rao', "groom's side", 'The groom\u2019s cousin, same name as the bride\u2019s — the banner counts the duplicate and the directory shows us both in amber.', friendsId),
    g('Jonas Weber', 'work', '', workId),
    g('Farah Khan', 'work', 'The rectangular table seats six; two are here so far.', workId),
    g('Vikram Nair', "groom's side", 'Deliberately unseated: pick him in the tray, click a table on the board, press Assign.', null),
    g('Pooja Iyer', "bride's side", 'Also unseated — the banner counts her, and the tray waits.', null),
  ]
  return { meta, guests, tables }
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

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function SeatingChartTool() {
  // Defaults on both server and client for the first render; the stored chart
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [meta, setMeta] = useState<ChartMeta>({ title: '', venue: '', date: '', footer: '' })
  const [guests, setGuests] = useState<Guest[]>([])
  const [tables, setTables] = useState<Table[]>([])
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [newName, setNewName] = useState('')
  const [newGroup, setNewGroup] = useState('')
  const [newNote, setNewNote] = useState('')
  const [bulkText, setBulkText] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newShape, setNewShape] = useState<TableShape>('round')
  const [newSeats, setNewSeats] = useState('8')
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty chart.
  const skipSaveRef = useRef(false)
  // One drag in flight, in board coordinates.
  const dragRef = useRef<DragState | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, guests, tables }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, guests, tables, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a chart is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && (stored.guests.length > 0 || stored.tables.length > 0)) {
        setMeta(stored.meta)
        setGuests(stored.guests)
        setTables(stored.tables)
      } else {
        const sample = sampleChart()
        setMeta(sample.meta)
        setGuests(sample.guests)
        setTables(sample.tables)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const stats = useMemo(() => statsFor(guests, tables), [guests, tables])
  const dupSet = useMemo(() => duplicateNameSet(guests), [guests])
  const tableLabels = useMemo(() => new Map(tables.map((t, i) => [t.id, tableLabel(t, i)])), [tables])
  const unseatedGuests = useMemo(() => guests.filter((g) => !g.tableId), [guests])
  const selectedTableLabel = selectedTableId !== null ? (tableLabels.get(selectedTableId) ?? 'a table') : null

  // One renderer, three consumers: this exact string is the live preview,
  // the SVG file and the body of the HTML export.
  const chartSvgMarkup = useMemo(() => boardSvg(guests, tables, { interactive: false, selectedId: null, gridId: 'sc-grid-preview' }), [guests, tables])
  // The editor's canvas renders the same output with the delegation
  // attributes and the unseat controls added.
  const boardMarkup = useMemo(() => boardSvg(guests, tables, { interactive: true, selectedId: selectedTableId, gridId: 'sc-grid-board' }), [guests, tables, selectedTableId])
  // Print needs the clean rendering again under its own pattern id, because
  // the page already holds the preview's and the canvas's.
  const printSvgMarkup = useMemo(() => boardSvg(guests, tables, { interactive: false, selectedId: null, gridId: 'sc-grid-print' }), [guests, tables])

  const exportHtml = useMemo(() => buildChartDocument(meta, guests, tables), [meta, guests, tables])

  const hasAny = guests.length > 0 || tables.length > 0
  const atGuestCap = guests.length >= MAX_GUESTS
  const atTableCap = tables.length >= MAX_TABLES

  const updateMeta = (patch: Partial<ChartMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const updateGuest = (id: string, patch: Partial<Omit<Guest, 'id'>>) => setGuests((cur) => cur.map((g) => (g.id === id ? { ...g, ...patch } : g)))
  const updateTable = (id: string, patch: Partial<Omit<Table, 'id'>>) => setTables((cur) => cur.map((t) => (t.id === id ? { ...t, ...patch } : t)))

  const setTableSeats = (id: string, v: string) => {
    const n = Number.parseInt(v, 10)
    if (Number.isNaN(n)) return
    updateTable(id, { seats: Math.min(MAX_SEATS, Math.max(MIN_SEATS, n)) })
  }

  const addGuest = () => {
    const name = newName.trim()
    if (name === '') {
      toast.error('A guest needs a name — this chart seats people, not blanks')
      return
    }
    if (guests.length >= MAX_GUESTS) {
      toast.error(`${MAX_GUESTS} guests is the cap — the tray and the tables are only so big`)
      return
    }
    setGuests([...guests, { id: mkId(), name: name.slice(0, 80), group: newGroup.trim().slice(0, 40), note: newNote.trim().slice(0, 120), tableId: null }])
    setNewName('')
    setNewGroup('')
    setNewNote('')
  }

  // The bulk path: a pasted list of comma- or newline-separated names lands
  // many guests at once, up to the cap, and the toast names how many made it
  // and how many were refused — the honest arithmetic of a full room.
  const addBulk = () => {
    const names = bulkText.split(/[\n,]+/).map((s) => s.trim()).filter((s) => s !== '')
    if (names.length === 0) {
      toast.error('Nothing to add — paste names separated by commas or new lines')
      return
    }
    const room = MAX_GUESTS - guests.length
    if (room <= 0) {
      toast.error(`${MAX_GUESTS} guests is the cap — clear some first`)
      return
    }
    const landed = names.slice(0, room)
    const refused = names.length - landed.length
    setGuests((cur) => [...cur, ...landed.map((name) => ({ id: mkId(), name: name.slice(0, 80), group: '', note: '', tableId: null }))])
    setBulkText('')
    toast.success(`${plural(landed.length, 'guest')} added${refused > 0 ? ` · ${refused} refused — the ${MAX_GUESTS}-guest cap is full` : ''}`)
  }

  const removeGuest = (id: string) => {
    setGuests((cur) => cur.filter((g) => g.id !== id))
    if (selectedGuestId === id) setSelectedGuestId(null)
  }

  const unseatGuest = (id: string) => setGuests((cur) => cur.map((g) => (g.id === id ? { ...g, tableId: null } : g)))

  const assignSelected = () => {
    if (selectedGuestId === null || selectedTableId === null) return
    setGuests((cur) => cur.map((g) => (g.id === selectedGuestId ? { ...g, tableId: selectedTableId } : g)))
    setSelectedGuestId(null)
  }

  const defaultTableX = (i: number): number => 150 + (i % 5) * 230
  const defaultTableY = (i: number): number => 150 + Math.floor(i / 5) * 200

  const addTable = () => {
    if (tables.length >= MAX_TABLES) {
      toast.error(`${MAX_TABLES} tables is the cap — a hall that big wants two charts anyway`)
      return
    }
    const n = Number.parseInt(newSeats, 10)
    const seats = Number.isNaN(n) ? 8 : Math.min(MAX_SEATS, Math.max(MIN_SEATS, n))
    const t: Table = { id: mkId(), label: newLabel.trim().slice(0, 40), shape: newShape, seats, x: defaultTableX(tables.length), y: defaultTableY(tables.length) }
    setTables([...tables, t])
    setNewLabel('')
    setNewSeats('8')
    setSelectedTableId(t.id)
  }

  const removeTable = (id: string) => {
    const idx = tables.findIndex((t) => t.id === id)
    if (idx < 0) return
    const affected = guests.filter((g) => g.tableId === id).length
    setTables(tables.filter((t) => t.id !== id))
    if (affected > 0) setGuests((cur) => cur.map((g) => (g.tableId === id ? { ...g, tableId: null } : g)))
    if (selectedTableId === id) setSelectedTableId(null)
    toast.success(`${tableLabel(tables[idx], idx)} removed${affected > 0 ? ` — ${plural(affected, 'guest')} unseated, nobody deleted` : ''}`)
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', venue: '', date: '', footer: '' })
    setGuests([])
    setTables([])
    setSelectedTableId(null)
    setSelectedGuestId(null)
  }

  const loadSample = () => {
    const sample = sampleChart()
    setMeta(sample.meta)
    setGuests(sample.guests)
    setTables(sample.tables)
    setSelectedTableId(null)
    setSelectedGuestId(null)
  }

  // The board stays interactive without a second renderer: the markup is the
  // one renderer's output as a string, so the pointer handlers live on this
  // wrapper and delegate over the generated data-table-id / data-unseat
  // attributes. setPointerCapture keeps the drag alive when the pointer
  // outruns the re-rendered canvas, and the client-to-board conversion goes
  // through the wrapper's getBoundingClientRect — the SVG is its only
  // block child, so the box IS the SVG's — making the math the same at any
  // rendered width.
  const onBoardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as Element
    const unseatEl = target.closest('[data-unseat]')
    if (unseatEl) {
      const gid = unseatEl.getAttribute('data-unseat')
      if (gid !== null && gid !== '') unseatGuest(gid)
      return
    }
    const tableEl = target.closest('[data-table-id]')
    if (tableEl === null) {
      setSelectedTableId(null)
      return
    }
    const tid = tableEl.getAttribute('data-table-id')
    if (tid === null) return
    setSelectedTableId(tid)
    const table = tables.find((t) => t.id === tid)
    if (!table) return
    try {
      boardRef.current?.setPointerCapture(e.pointerId)
    } catch {
      /* capture is a convenience — the drag still works while the pointer
         stays over the board */
    }
    dragRef.current = { tableId: tid, pointerId: e.pointerId, startClientX: e.clientX, startClientY: e.clientY, originX: table.x, originY: table.y }
  }

  const onBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (d === null || e.pointerId !== d.pointerId) return
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return
    const scale = BOARD_W / rect.width
    const rawX = d.originX + (e.clientX - d.startClientX) * scale
    const rawY = d.originY + (e.clientY - d.startClientY) * scale
    const table = tables.find((t) => t.id === d.tableId)
    if (!table) {
      dragRef.current = null
      return
    }
    const [cx, cy] = clampTable(table, rawX, rawY)
    setTables((cur) => cur.map((t) => (t.id === d.tableId ? { ...t, x: snap10(cx), y: snap10(cy) } : t)))
  }

  const onBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (d === null || e.pointerId !== d.pointerId) return
    dragRef.current = null
    try {
      boardRef.current?.releasePointerCapture(e.pointerId)
    } catch {
      /* already released — nothing to do */
    }
  }

  const downloadSvgFile = () => {
    if (!hasAny) return
    try {
      const name = slugOf(meta.title) || 'seating-chart'
      downloadBlob(new Blob([`${SVG_DECL}\n${chartSvgMarkup}`], { type: 'image/svg+xml;charset=utf-8' }), `${name}.svg`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const downloadHtmlFile = () => {
    if (!hasAny) return
    try {
      const name = slugOf(meta.title) || 'seating-chart'
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasAny) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const overLine = stats.over.length > 0 ? `Over capacity: ${stats.over.map((r) => `${r.label} (${r.seated} in ${r.seats} seats)`).join(', ')} — flagged, never blocked.` : ''
  const dupLine = stats.dups.length > 0 ? `Duplicate names — counted, never blocked: ${stats.dups.join(', ')}.` : ''

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="seating-sample">
            <Armchair className="size-4" aria-hidden="true" /> Load the sample chart
          </Button>
        </div>
        {hasAny && (
          <TwoStepClear
            question="Delete every guest, table and the stored chart from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="seating-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      {/* The live math: computed from the data, never stored, never argued
          with — the guests, the seats, the tables, the unseated, and the two
          amber honesty lines when they have something to say. */}
      {hasAny && (
        <div className="rounded-lg border bg-muted/40 px-3 py-2" data-testid="seating-math">
          <p className="text-sm font-medium tabular-nums">
            {plural(guests.length, 'guest')} &middot; {plural(stats.seatCount, 'seat')} &middot; {plural(tables.length, 'table')} &middot; {stats.unseated} unseated
          </p>
          {overLine !== '' && (
            <p className="mt-1 text-xs text-amber-600" aria-live="polite">
              {overLine}
            </p>
          )}
          {dupLine !== '' && (
            <p className="mt-1 text-xs text-amber-600" aria-live="polite">
              {dupLine}
            </p>
          )}
        </div>
      )}

      {/* grid-cols-1 (minmax(0,1fr)), not a bare auto track: an implicit auto
          column sizes to the widest descendant's min-content, which blew the
          card past the viewport on phones. Both columns carry min-w-0. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="seating-meta">
            <p className="text-xs font-medium text-muted-foreground">The chart header</p>
            <div className="mt-3 space-y-3">
              <TextField id="sc-f-title" label="Title" value={meta.title} onChange={(v) => updateMeta({ title: v })} placeholder="Meera & Arjun — the reception" max={160} />
              <TextField id="sc-f-venue" label="Venue" value={meta.venue} onChange={(v) => updateMeta({ venue: v })} placeholder="The courtyard at Palm House" max={120} />
              <TextField id="sc-f-date" label="Date (free text)" hint="No calendar picker on purpose: you type exactly what you mean, and the chart prints it as typed." value={meta.date} onChange={(v) => updateMeta({ date: v })} placeholder="Saturday the 14th, dinner at eight" max={120} />
              <TextField id="sc-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Seat questions? Message Aditi" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="seating-guests">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The guests</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {guests.length} of {MAX_GUESTS} &middot; {stats.unseated} unseated
              </p>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 min-[560px]:grid-cols-[minmax(0,1fr),minmax(0,9rem),minmax(0,1fr),auto]">
              <Input
                id="sc-g-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addGuest()
                  }
                }}
                placeholder="Guest name"
                maxLength={80}
                aria-label="New guest name"
              />
              <Input id="sc-g-group" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} placeholder="Group (optional)" maxLength={40} aria-label="New guest group" />
              <Input id="sc-g-note" value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Note (optional)" maxLength={120} aria-label="New guest note" />
              <Button type="button" variant="outline" size="sm" className="h-9" onClick={addGuest} disabled={atGuestCap}>
                <Plus className="size-4" aria-hidden="true" /> Add
              </Button>
            </div>
            <div className="mt-3 border-t pt-3">
              <Label htmlFor="sc-g-bulk">Paste a list</Label>
              <Textarea
                id="sc-g-bulk"
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value.slice(0, 4000))}
                rows={2}
                placeholder="Meera Iyer, Arjun Nair, Sunita Nair…"
                className="mt-1.5 min-h-16 font-mono text-xs"
                aria-label="Paste guest names separated by commas or new lines"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={addBulk} disabled={atGuestCap || bulkText.trim() === ''}>
                  <Plus className="size-4" aria-hidden="true" /> Add the list
                </Button>
                <p className="text-xs text-muted-foreground">Commas or new lines split the names; the {MAX_GUESTS}-guest cap is enforced and the toast counts what landed.</p>
              </div>
            </div>
            {guests.length > 0 ? (
              <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {guests.map((g, i) => {
                  const seatedLabel = g.tableId !== null ? (tableLabels.get(g.tableId) ?? 'unseated') : 'unseated'
                  return (
                    <div key={g.id} className="flex flex-wrap items-center gap-1.5 rounded-lg border bg-background p-1.5">
                      <span className="ml-1 size-2.5 shrink-0 rounded-full" style={{ background: groupColor(g.group) }} aria-hidden="true" />
                      <Input value={g.name} onChange={(e) => updateGuest(g.id, { name: e.target.value })} placeholder="Name" maxLength={80} aria-label={`Name of guest ${i + 1}`} className="min-w-0 flex-[2_1_8rem] text-xs" />
                      <Input value={g.group} onChange={(e) => updateGuest(g.id, { group: e.target.value })} placeholder="group" maxLength={40} aria-label={`Group of guest ${i + 1}`} className="min-w-0 flex-[1_1_6rem] text-xs" />
                      <Input value={g.note} onChange={(e) => updateGuest(g.id, { note: e.target.value })} placeholder="note" maxLength={120} aria-label={`Note for guest ${i + 1}`} className="min-w-0 flex-[2_1_10rem] text-xs" />
                      <span className="mr-1 shrink-0 text-[10px] tabular-nums text-muted-foreground">{seatedLabel}</span>
                      <IconAction label={`Delete ${g.name.trim() || `guest ${i + 1}`}`} onClick={() => removeGuest(g.id)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                      </IconAction>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No guests yet. Add one above, paste a list, or load the sample chart to see the shape.</p>
            )}
            {atGuestCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_GUESTS} guests is the cap; the tray and the tables are only so big.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">Up to {MAX_GUESTS} guests, each a name, a free-text group (the dot follows the name) and a note. Deleting a guest leaves their chair open — the table never deletes anyone.</p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="seating-tables">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The tables</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {tables.length} of {MAX_TABLES}
              </p>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 min-[560px]:grid-cols-[minmax(0,1fr),auto,minmax(0,4.5rem),auto]">
              <Input id="sc-t-label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Table label — family, friends…" maxLength={40} aria-label="New table label" />
              <select value={newShape} onChange={(e) => setNewShape(e.target.value as TableShape)} aria-label="New table shape" className={SELECT_CLS}>
                <option value="round">Round</option>
                <option value="rect">Rectangular</option>
              </select>
              <Input id="sc-t-seats" value={newSeats} onChange={(e) => setNewSeats(e.target.value)} placeholder="8" maxLength={2} inputMode="numeric" aria-label="New table seat count" className="font-mono tabular-nums" />
              <Button type="button" variant="outline" size="sm" className="h-9" onClick={addTable} disabled={atTableCap}>
                <Plus className="size-4" aria-hidden="true" /> Add a table
              </Button>
            </div>
            {tables.length > 0 ? (
              <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {tables.map((t, i) => {
                  const seated = guests.filter((g) => g.tableId === t.id).length
                  const over = seated > t.seats
                  return (
                    <div key={t.id} className={cn('flex flex-wrap items-center gap-1.5 rounded-lg border p-1.5', over ? 'border-amber-500/60 bg-amber-500/10' : 'bg-background')}>
                      <Input value={t.label} onChange={(e) => updateTable(t.id, { label: e.target.value })} placeholder={`Table ${i + 1}`} maxLength={40} aria-label={`Label of table ${i + 1}`} className="min-w-0 flex-[2_1_8rem] text-xs" />
                      <select value={t.shape} onChange={(e) => updateTable(t.id, { shape: e.target.value as TableShape })} aria-label={`Shape of table ${i + 1}`} className={SELECT_CLS}>
                        <option value="round">Round</option>
                        <option value="rect">Rectangular</option>
                      </select>
                      <Input value={String(t.seats)} onChange={(e) => setTableSeats(t.id, e.target.value)} maxLength={2} inputMode="numeric" aria-label={`Seat count of table ${i + 1}`} className="w-12 shrink-0 font-mono text-xs tabular-nums" />
                      <span className={cn('shrink-0 text-xs tabular-nums', over ? 'font-semibold text-amber-700' : 'text-muted-foreground')}>
                        {seated} / {t.seats} seated{over ? ' — over capacity' : ''}
                      </span>
                      <IconAction label={`Delete table ${i + 1}`} onClick={() => removeTable(t.id)}>
                        <Trash2 className="size-4" aria-hidden="true" />
                      </IconAction>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No tables yet. Add one above — shape and seat count are yours, the board does the rest.</p>
            )}
            {atTableCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_TABLES} tables is the cap; a hall that big wants two charts anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_TABLES} tables of {MIN_SEATS}–{MAX_SEATS} seats each, sized by the count. A table holding more guests than chairs is flagged amber here and on the board — flagged, never blocked. Deleting a table unseats its guests — nobody is deleted.
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="seating-board">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The board</p>
              <p className="text-xs text-muted-foreground">drag to move &middot; click to select &middot; the &times; on a card unseats</p>
            </div>
            <div ref={boardRef} id={BOARD_ROOT} className="mt-3 select-none" onPointerDown={onBoardPointerDown} onPointerMove={onBoardPointerMove} onPointerUp={onBoardPointerUp} onPointerCancel={onBoardPointerUp} dangerouslySetInnerHTML={{ __html: boardMarkup }} />
            <div className="mt-3 rounded-lg border bg-background p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">Unseated guests</p>
                <p className="text-xs tabular-nums text-muted-foreground">{stats.unseated} waiting</p>
              </div>
              {unseatedGuests.length > 0 ? (
                <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                  {unseatedGuests.map((g) => {
                    const picked = g.id === selectedGuestId
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGuestId(picked ? null : g.id)}
                        aria-pressed={picked}
                        className={cn('flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors', picked ? 'border-primary/60 bg-primary/5' : 'bg-card hover:bg-muted/50')}
                      >
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: groupColor(g.group) }} aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate">{g.name.trim() || 'Unnamed guest'}</span>
                        {g.group.trim() !== '' && <span className="shrink-0 text-muted-foreground">{g.group.trim()}</span>}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">Everyone has a chair. Unseat one with the &times; on the board to fill the tray.</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="outline" onClick={assignSelected} disabled={selectedGuestId === null || selectedTableId === null}>
                  <Users className="size-4" aria-hidden="true" /> Assign to selected table
                </Button>
                <p className="text-xs text-muted-foreground">{selectedTableLabel !== null ? `Selected: ${selectedTableLabel}` : 'Pick a guest above, then click a table on the board.'}</p>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              The canvas is a fixed {BOARD_W}&times;{BOARD_H} space with a {SNAP}px snap; tables stay inside the frame, seat cards and all. Dragging is pointer-first — every other edit here has a keyboard path.
            </p>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4" data-testid="seating-preview">
            <p className="text-xs font-medium text-muted-foreground">The chart preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40">
              {hasAny ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: chartSvgMarkup }} />
              ) : (
                <div className="flex aspect-[3/2] w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Armchair className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">Nothing to chart yet. Add guests and tables, or load the sample.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Live preview: the exact SVG the download and the HTML export carry — hollow dots are open chairs, filled ones are taken, amber cards are the guests a table holds past its seats.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="seating-directory">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The guest directory</p>
              <p className="text-xs text-muted-foreground">mirrors the export</p>
            </div>
            {guests.length > 0 ? (
              <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {guests.map((g) => {
                  const dup = dupSet.has(g.name.trim().toLowerCase())
                  return (
                    <div key={g.id} className="rounded-lg border bg-background px-2.5 py-1.5">
                      <div className="flex items-center gap-2">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: groupColor(g.group) }} aria-hidden="true" />
                        <span className={cn('min-w-0 flex-1 truncate text-xs font-medium', dup && 'text-amber-700')}>{g.name.trim() || 'Unnamed guest'}</span>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{g.tableId !== null ? (tableLabels.get(g.tableId) ?? '—') : 'unseated'}</span>
                      </div>
                      {(g.group.trim() !== '' || g.note.trim() !== '') && <p className="mt-0.5 truncate text-xs text-muted-foreground">{[g.group.trim(), g.note.trim()].filter((s) => s !== '').join(' · ')}</p>}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No guests yet — the directory fills as the list does.</p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">Names in amber appear more than once on the list — counted, never blocked.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="seating-export">
            <p className="text-xs font-medium text-muted-foreground">The exports</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadSvgFile} disabled={!hasAny}>
                <Download className="size-4" aria-hidden="true" /> Download the SVG
              </Button>
              <Button type="button" variant="outline" onClick={downloadHtmlFile} disabled={!hasAny}>
                <Download className="size-4" aria-hidden="true" /> Download the HTML
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasAny} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The SVG is the board alone — it drops into anything that takes an image. The HTML is one standalone file with zero JavaScript: the chart header, the board and the guest directory (name, group, table, note), every string escaped, and a footer that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="seating-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasAny}>
                <Printer className="size-4" aria-hidden="true" /> Print the chart
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">A4 landscape: the header and the board on one page, the guest directory on the next; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_GUESTS} guests, {MAX_TABLES} tables and {MAX_SEATS} seats per table are the caps, each named where it binds; assignments are one table or unseated, and a guest is never stored twice; over-capacity tables and duplicate names are counted and flagged in amber, never
        blocked, because a seating decision is yours to make; the board is a fixed {BOARD_W}&times;{BOARD_H} canvas with a {SNAP}px snap, not a measured room, and dragging is pointer-first. The neighbors are named: Event Planner holds the event&rsquo;s dashboard &mdash; RSVPs, budget, countdown;
        Floor Plan Studio draws the room itself at real scale with furniture; Form Builder collects the answers; nothing seated the guests at their tables &mdash; this one does. Nothing here touches the network: seating is planned, exported and printed locally, and the chart persists under{' '}
        {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: guests are added, seated, exported and printed locally, and the only thing stored is the chart itself in this browser under one localStorage key." />

      {/* Print-only: the header and the board, then the guest directory —
          laid out from the same renderer output as the preview and the
          exports, page-break between the two pages. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasAny && (
          <>
            <div className="sc-print-page" dangerouslySetInnerHTML={{ __html: `${headerMarkup(meta, guests, tables)}<div class="sc-board">${printSvgMarkup}</div>` }} />
            <div className="sc-print-page" dangerouslySetInnerHTML={{ __html: directoryMarkup(guests, tables) }} />
          </>
        )}
      </div>
    </div>
  )
}
