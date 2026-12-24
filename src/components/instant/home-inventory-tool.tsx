'use client'

// Home Inventory — the home itemized before the insurer ever asks, in this
// tab: a header for the home's facts, up to fourteen rooms, and up to 120
// items with a value as free text ("£1,250.50" parses; commas and currency
// symbols are stripped; words count "as written", never a made-up number),
// a serial, a bought line and a note. The math banner keeps the arithmetic
// live: the grand total, the per-room subtotals, and the count of items
// without a value — counted, never guessed. Deleting a room does not delete
// its items: they land in "no room yet" and the toast says so, the way an
// unseated guest stays in the tray. One renderer draws every section and
// feeds every consumer — the live preview, the standalone HTML export (zero
// JavaScript: the header, the per-room tables with their subtotals, the
// items that belong to no room, the grand total, and a footer that says the
// file carries no script) and the print pages all drink from the same well,
// so the inventory you look at is the inventory you get. Storage is this
// browser only, under one localStorage key; nothing uploads, nothing syncs.
// The neighbors are named: Inventory Manager tracks business stock on
// shelves, Expense Tracker scores money after it is spent, Receipt holds one
// document — nothing itemized a home, so this does.

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Download, House, Package, Plus, Printer, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

interface InventoryMeta {
  /** The home itself — free text: "Flat 2B, Alder Street". */
  home: string
  owner: string
  /** Free text on purpose: "prepared December, after the boiler swap". */
  prepared: string
  /** Optional contact line carried onto the export's footer. */
  footer: string
}

interface Room {
  id: string
  name: string
}

/** One item: a name, a room (or none — the hallway exists), a value as free
 *  text, a serial, a bought line and a note. */
interface Item {
  id: string
  name: string
  roomId: string
  value: string
  serial: string
  bought: string
  note: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-home-inventory-v1'
const MAX_ROOMS = 14
const MAX_ITEMS = 120

// The inventory's fixed look: the house paper ground, ink text, one green
// accent — not a theme panel on purpose; the brief is the home, not skins.
const INV_BG = '#fbf7ee'
const INV_TEXT = '#241c11'
const INV_MUTED = '#6f6455'
const INV_ACCENT = '#33604a'
const INV_EDGE = 'rgba(36,28,17,.14)'
const SANS_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const PREVIEW_ROOT = 'inventory-preview-root'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'inventory-print-root'

const SELECT_CLS = 'h-9 rounded-md border border-input bg-transparent px-2 text-xs shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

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

/**
 * Parse a free-text value into a number, honestly. Currency symbols,
 * thousands commas and spaces are stripped, so "£1,250.50" and "1 250.50"
 * both parse. The European "1.250,50" does NOT parse — it counts as
 * written, verbatim, never a silently wrong number.
 */
function parseValue(raw: string): number | null {
  const t = raw.trim().replace(/[£$€¥,\s]/g, '')
  if (!t) return null
  const n = Number(t)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

function formatMoney(n: number): string {
  const rounded = Math.round(n * 100) / 100
  const whole = Math.floor(rounded)
  const cents = Math.round((rounded - whole) * 100)
  const wholeStr = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return cents > 0 ? `${wholeStr}.${String(cents).padStart(2, '0')}` : wholeStr
}

function roomName(rooms: Room[], id: string): string {
  const r = rooms.find((x) => x.id === id)
  return r?.name.trim() || ''
}

interface Totals {
  grand: number
  byRoom: Map<string, number>
  noValue: number
  asWritten: number
  valued: number
}

function totalsFor(rooms: Room[], items: Item[]): Totals {
  const grand = { n: 0 }
  const byRoom = new Map<string, number>()
  let noValue = 0
  let asWritten = 0
  let valued = 0
  for (const it of items) {
    const v = parseValue(it.value)
    if (v === null) {
      if (it.value.trim() === '') noValue += 1
      else asWritten += 1
      continue
    }
    valued += 1
    grand.n += v
    if (it.roomId && rooms.some((r) => r.id === it.roomId)) {
      byRoom.set(it.roomId, (byRoom.get(it.roomId) ?? 0) + v)
    }
  }
  return { grand: grand.n, byRoom, noValue, asWritten, valued }
}

function newItem(): Item {
  return { id: mkId(), name: '', roomId: '', value: '', serial: '', bought: '', note: '' }
}

function inventorySlug(home: string): string {
  return home.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'home-inventory'
}

// ---------- the renderer: one renderer, every consumer ----------
// inventoryCss(), headerMarkup(), roomsMarkup(), grandTotalMarkup(),
// inventoryPageList() and buildInventoryDocument() are the single source for
// what this inventory is. The live preview, the exported document and the
// print pages all render their output, so nothing about a room is ever
// implemented twice and the file cannot drift from the panel.

function inventoryCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${INV_BG};color:${INV_TEXT};font-family:${SANS_STACK};line-height:1.65}`,
    `${prefix}.in-page{box-sizing:border-box;padding:2.4rem 1.9rem;background:${INV_BG}}`,
    `${prefix}.in-kicker{margin:0 0 .5rem;font-size:.72rem;font-weight:600;letter-spacing:.18em;text-transform:uppercase;color:${INV_ACCENT}}`,
    `${prefix}.in-cover-title{margin:0;font-size:2.1rem;line-height:1.15;font-weight:700;letter-spacing:-0.01em;overflow-wrap:anywhere}`,
    `${prefix}.in-rule{width:4rem;height:3px;border-radius:999px;background:${INV_ACCENT};margin:.9rem 0 1rem}`,
    `${prefix}.in-meta-line{margin:0 0 .3rem;font-size:.95rem;color:${INV_MUTED};overflow-wrap:anywhere}${prefix}.in-meta-line strong{color:${INV_TEXT};font-weight:600}`,
    `${prefix}.in-section-title{margin:1.4rem 0 .9rem;font-size:1.3rem;font-weight:700;padding-top:1.2rem;border-top:1px solid ${INV_EDGE}}${prefix}.in-section-title .in-sub{font-size:.85rem;font-weight:400;color:${INV_MUTED};margin-left:.5rem;font-variant-numeric:tabular-nums}`,
    `${prefix}.in-table{width:100%;border-collapse:collapse;font-size:.93rem;margin:0 0 1.3rem}`,
    `${prefix}.in-table th{text-align:left;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${INV_MUTED};padding:.35rem .55rem;border-bottom:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.in-table td{padding:.38rem .55rem;border-bottom:1px solid ${INV_EDGE};overflow-wrap:anywhere;vertical-align:top}`,
    `${prefix}.in-table th.num,.in-table td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}`,
    `${prefix}.in-table tfoot td{font-weight:700;border-bottom:none;border-top:2px solid rgba(36,28,17,.25)}`,
    `${prefix}.in-item-note{display:block;margin-top:.15rem;font-size:.82rem;color:${INV_MUTED}}`,
    `${prefix}.in-flag{margin:.2rem 0 .8rem;padding:.45rem .7rem;border:1px solid rgba(180,83,9,.45);border-radius:.5rem;background:rgba(180,83,9,.08);font-size:.85rem;color:#7c2d12;overflow-wrap:anywhere}`,
    `${prefix}.in-total{margin:1.2rem 0 0;padding:.7rem 1rem;border:2px solid ${INV_ACCENT};border-radius:.6rem;display:flex;justify-content:space-between;gap:1rem;font-size:1.05rem;font-weight:700;flex-wrap:wrap}`,
    `${prefix}.in-contact{margin:0 0 1rem;font-size:.9rem;color:${INV_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.in-foot{margin-top:1.6rem;padding-top:1rem;border-top:1px solid ${INV_EDGE};display:flex;justify-content:space-between;gap:1rem;font-size:.85rem;color:${INV_MUTED};flex-wrap:wrap}`,
  ].join('\n')
}

function headerMarkup(meta: InventoryMeta, rooms: number, items: number, totals: Totals): string {
  const title = meta.home.trim() || 'Untitled home'
  const owner = meta.owner.trim()
  const prepared = meta.prepared.trim()
  return [
    `<header class="in-cover"><p class="in-kicker">Home inventory \u00B7 ${rooms} ${rooms === 1 ? 'room' : 'rooms'} \u00B7 ${items} ${items === 1 ? 'item' : 'items'} \u00B7 total ${formatMoney(totals.grand)}${totals.noValue > 0 ? ` \u00B7 ${totals.noValue} without a value` : ''}${totals.asWritten > 0 ? ` \u00B7 ${totals.asWritten} as written` : ''}</p><h1 class="in-cover-title">${escapeHtml(title)}</h1><div class="in-rule" aria-hidden="true"></div>`,
    owner ? `<p class="in-meta-line"><strong>Owner</strong> ${escapeHtml(owner)}</p>` : '',
    prepared ? `<p class="in-meta-line"><strong>Prepared</strong> ${escapeHtml(prepared)}</p>` : '',
    '</header>',
  ].filter((l) => l !== '').join('\n')
}

/** The value cell, honestly: the parsed number, a dash for blank, or the
 *  text verbatim with "(as written)" beside it. */
function valueCell(raw: string): string {
  const v = parseValue(raw)
  if (v !== null) return formatMoney(v)
  if (raw.trim() === '') return '\u2014'
  return `${escapeHtml(raw.trim())} <span style="color:${INV_MUTED}">(as written)</span>`
}

function itemRow(it: Item, rooms: Room[]): string {
  const name = it.name.trim() || 'Unnamed item'
  const room = it.roomId ? roomName(rooms, it.roomId) : ''
  const serial = it.serial.trim()
  const bought = it.bought.trim()
  const note = it.note.trim()
  const noteBits = [serial ? `serial ${serial}` : '', bought ? `bought ${bought}` : '', note].filter((b) => b !== '')
  return `<tr><td>${escapeHtml(name)}${noteBits.length > 0 ? `<span class="in-item-note">${escapeHtml(noteBits.join(' \u00B7 '))}</span>` : ''}</td><td>${room ? escapeHtml(room) : '\u2014 no room \u2014'}</td><td class="num">${valueCell(it.value)}</td></tr>`
}

function roomSection(room: Room, items: Item[]): string {
  const roomItems = items.filter((it) => it.roomId === room.id)
  const subtotal = roomItems.reduce((acc, it) => acc + (parseValue(it.value) ?? 0), 0)
  const rows = roomItems.map((it) => itemRow(it, [room])).join('\n')
  return [
    `<h2 class="in-section-title">${escapeHtml(room.name.trim() || 'Unnamed room')}<span class="in-sub">${roomItems.length} ${roomItems.length === 1 ? 'item' : 'items'} \u00B7 ${formatMoney(subtotal)}</span></h2>`,
    roomItems.length > 0
      ? `<table class="in-table"><thead><tr><th scope="col">Item</th><th scope="col">Room</th><th scope="col" class="num">Value</th></tr></thead><tbody>${rows}</tbody></table>`
      : `<p style="margin:.2rem 0 1.1rem;font-size:.92rem;color:${INV_MUTED};font-style:italic">Empty for now \u2014 the room exists and the list says so honestly.</p>`,
  ].join('\n')
}

function noRoomSection(items: Item[]): string {
  const loose = items.filter((it) => !it.roomId)
  if (loose.length === 0) return ''
  const subtotal = loose.reduce((acc, it) => acc + (parseValue(it.value) ?? 0), 0)
  const rows = loose.map((it) => itemRow(it, [])).join('\n')
  return [
    `<h2 class="in-section-title">No room yet<span class="in-sub">${loose.length} ${loose.length === 1 ? 'item' : 'items'} \u00B7 ${formatMoney(subtotal)}</span></h2>`,
    `<p style="margin:.2rem 0 .8rem;font-size:.9rem;color:${INV_MUTED}">These belong to no room in the list \u2014 the hallway bike, the thing in the shed. They count in the grand total either way.</p>`,
    `<table class="in-table"><thead><tr><th scope="col">Item</th><th scope="col">Room</th><th scope="col" class="num">Value</th></tr></thead><tbody>${rows}</tbody></table>`,
  ].join('\n')
}

function grandTotalMarkup(items: Item[], totals: Totals): string {
  return [
    `<p class="in-total"><span>Documented total, ${items.length} ${items.length === 1 ? 'item' : 'items'}</span><span>${formatMoney(totals.grand)}</span></p>`,
    totals.noValue + totals.asWritten > 0
      ? `<p class="in-flag">${escapeHtml(`${totals.noValue + totals.asWritten} ${totals.noValue + totals.asWritten === 1 ? 'item carries' : 'items carry'} no number: ${totals.noValue} blank, ${totals.asWritten} as written \u2014 counted in the totals, never guessed.`)}</p>`
      : '',
  ].filter((l) => l !== '').join('\n')
}

function inventoryPageList(meta: InventoryMeta, rooms: Room[], items: Item[], totals: Totals): string[] {
  const pages: string[] = []
  pages.push(`<div class="in-page">${headerMarkup(meta, rooms.length, items.length, totals)}</div>`)
  for (const room of rooms) {
    const roomItems = items.filter((it) => it.roomId === room.id)
    if (roomItems.length > 0) pages.push(`<div class="in-page">${roomSection(room, items)}</div>`)
  }
  if (items.some((it) => !it.roomId)) pages.push(`<div class="in-page">${noRoomSection(items)}</div>`)
  if (items.length > 0) pages.push(`<div class="in-page">${grandTotalMarkup(items, totals)}</div>`)
  return pages
}

// The standalone document: doctype, inline stylesheet, the header, the
// per-room tables, the no-room items, the grand total — and zero JavaScript,
// because an inventory's navigation is scrolling, which is what pages do
// without script. The footer says so, plainly.
function buildInventoryDocument(meta: InventoryMeta, rooms: Room[], items: Item[], totals: Totals): string {
  const title = escapeHtml(meta.home.trim() || 'Home inventory')
  const pages = inventoryPageList(meta, rooms, items, totals).join('\n')
  const contact = meta.footer.trim()
  return [
    '<!doctype html>',
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>`,
    'html{scroll-behavior:smooth}',
    'body{margin:0;display:flex;justify-content:center}',
    '.in-root{max-width:46rem;width:100%}',
    inventoryCss('.in-root', '.in-root '),
    '</style></head><body><main class="in-root">',
    pages,
    contact ? `<p class="in-contact">${escapeHtml(contact)}</p>` : '',
    '<footer class="in-foot" style="margin-bottom:2.5rem"><span>Built with ShareOnWeb&#8217;s Home Inventory</span><span>This file carries no JavaScript.</span></footer>',
    '</main></body></html>',
  ].filter((l) => l !== '').join('\n')
}

// ---------- storage ----------

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp the counts to their caps. Items pointing at a room that
 *  no longer exists keep the reference — they render under "no room yet"
 *  rather than vanishing. */
function loadStored(): { meta: InventoryMeta; rooms: Room[]; items: Item[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    const m = isObj(e.meta) ? e.meta : {}
    const list = (v: unknown, cap: number): Record<string, unknown>[] => (Array.isArray(v) ? (v as unknown[]).filter(isObj).slice(0, cap) : [])
    const rooms: Room[] = list(e.rooms, MAX_ROOMS).map((r) => ({
      id: str(r.id) || mkId(),
      name: str(r.name).slice(0, 60),
    }))
    const items: Item[] = list(e.items, MAX_ITEMS).map((it) => ({
      id: str(it.id) || mkId(),
      name: str(it.name).slice(0, 120),
      roomId: str(it.roomId),
      value: str(it.value).slice(0, 24),
      serial: str(it.serial).slice(0, 80),
      bought: str(it.bought).slice(0, 60),
      note: str(it.note).slice(0, 160),
    }))
    return {
      meta: {
        home: str(m.home).slice(0, 160),
        owner: str(m.owner).slice(0, 80),
        prepared: str(m.prepared).slice(0, 80),
        footer: str(m.footer).slice(0, 160),
      },
      rooms,
      items,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  inventoryCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:36rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the header, the
// per-room tables and the grand total — the browser's own dialog turns that
// into the PDF.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.in-print-page{page-break-after:always}',
  '.in-print-page:last-child{page-break-after:auto}',
  '}',
  '@page{size:A4 portrait;margin:14mm 16mm}',
  inventoryCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the sample ----------

// A one-bed flat's inventory whose content doubles as the tool's own
// documentation: every field — a value with a currency symbol and a thousands
// comma, a serial, a bought line, one item deliberately left without a
// value, and one item that belongs to no room in the list — is exercised
// before a word is typed.
type RoomSeed = Partial<Omit<Room, 'id'>> & { name: string }
type ItemSeed = Partial<Omit<Item, 'id'>> & { name: string }

function sampleInventory(): { meta: InventoryMeta; rooms: Room[]; items: Item[] } {
  const meta: InventoryMeta = {
    home: 'Flat 2B, Alder Street',
    owner: 'H.',
    prepared: 'Prepared December, after the boiler swap',
    footer: 'Photographs live in the insurer\u2019s own portal; this is the list they ask about.',
  }
  const rooms: Room[] = [
    { name: 'Living room' },
    { name: 'Kitchen' },
    { name: 'Bedroom' },
    { name: 'Study corner' },
    { name: 'Bathroom' },
  ].map((r) => ({ ...r, id: mkId() }))
  const idOf = (name: string): string => rooms.find((r) => r.name === name)?.id ?? ''
  const items: Item[] = [
    { name: 'Sofa, three-seat', roomId: idOf('Living room'), value: '£680', bought: 'March, second-hand', note: 'The green one; cushion covers wash at 30.' },
    { name: 'Bookshelf, five shelf', roomId: idOf('Living room'), value: '145.50', note: 'Wall-mounted \u2014 the brackets stay when we go.' },
    { name: 'Record player', roomId: idOf('Living room'), value: '210', serial: 'RP-77210', note: 'The needle is new; spare in the drawer.' },
    { name: 'Rug, wool', roomId: idOf('Living room'), value: '90' },
    { name: 'Kettle', roomId: idOf('Kitchen'), value: '34.99' },
    { name: 'Kitchen table', roomId: idOf('Kitchen'), value: '240', bought: 'The flea market, years ago', note: 'Four chairs included; they wobble, honestly.' },
    { name: 'Bed frame', roomId: idOf('Bedroom'), value: '450' },
    { name: 'Mattress', roomId: idOf('Bedroom'), value: '320', bought: 'January this year' },
    { name: 'Wardrobe', roomId: idOf('Bedroom'), value: '380', note: 'Flat-packed once; never again.' },
    { name: 'Desk', roomId: idOf('Study corner'), value: '199' },
    { name: 'Desk chair', roomId: idOf('Study corner'), value: '129.99' },
    { name: 'Monitor, 27-inch', roomId: idOf('Study corner'), value: '179', serial: 'MT-27-19483' },
    { name: 'Printer', roomId: idOf('Study corner'), value: '85', note: 'Refuses to print when it rains. Include it anyway.' },
    { name: 'Mirror, full height', roomId: idOf('Bathroom'), value: '25' },
    { name: 'Bicycle', roomId: '', value: '540', serial: 'FR-9021-D', note: 'Lives in the hallway \u2014 no room in the list covers the hallway, and the item says so.' },
    { name: 'Grandmother\u2019s ring', roomId: idOf('Bedroom'), value: '', note: 'Value left blank on purpose \u2014 some things the list can\u2019t price; the count says so.' },
  ].map((it) => ({ ...newItem(), ...it }))
  return { meta, rooms, items }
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
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

// ---------- the tool ----------

export function HomeInventoryTool() {
  // Empty lists on both server and client for the first render; the stored
  // inventory arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here — and the inventory is never less than whole.
  const [meta, setMeta] = useState<InventoryMeta>({ home: '', owner: '', prepared: '', footer: '' })
  const [rooms, setRooms] = useState<Room[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty home.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, rooms, items }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, rooms, items, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and an inventory is only
  // seeded from storage when the key actually holds one — otherwise the
  // sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setMeta(stored.meta)
        setRooms(stored.rooms)
        setItems(stored.items)
      } else {
        const sample = sampleInventory()
        setMeta(sample.meta)
        setRooms(sample.rooms)
        setItems(sample.items)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const totals = useMemo(() => totalsFor(rooms, items), [rooms, items])
  const looseCount = useMemo(() => items.filter((it) => !it.roomId || !rooms.some((r) => r.id === it.roomId)).length, [items, rooms])
  const hasContent = rooms.length + items.length > 0 || meta.home.trim() !== ''

  const updateMeta = (patch: Partial<InventoryMeta>) => setMeta((m) => ({ ...m, ...patch }))

  const addRoom = () => {
    if (rooms.length >= MAX_ROOMS) {
      toast.error(`${MAX_ROOMS} rooms is the cap — a house that big needs a second list anyway`)
      return
    }
    setRooms((cur) => [...cur, { id: mkId(), name: '' }])
  }

  const updateRoom = (id: string, name: string) => setRooms((cur) => cur.map((r) => (r.id === id ? { ...r, name: name.slice(0, 60) } : r)))

  const moveRoom = (id: string, dir: -1 | 1) => {
    setRooms((cur) => {
      const idx = cur.findIndex((r) => r.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  // Deleting a room does not delete its items — they land in "no room yet"
  // and the toast says so, the way an unseated guest stays in the tray.
  const removeRoom = (id: string) => {
    const name = roomName(rooms, id) || 'the room'
    const touched = items.filter((it) => it.roomId === id).length
    setRooms((cur) => cur.filter((r) => r.id !== id))
    if (touched > 0) toast.message(`Removed ${name}; ${touched} ${touched === 1 ? 'item goes' : 'items go'} to \u201Cno room yet\u201D, not away`)
  }

  const addItem = () => {
    if (items.length >= MAX_ITEMS) {
      toast.error(`${MAX_ITEMS} items is the cap for one list`)
      return
    }
    setItems((cur) => [...cur, newItem()])
  }

  const updateItem = (id: string, patch: Partial<Omit<Item, 'id'>>) =>
    setItems((cur) => cur.map((it) => (it.id === id ? { ...it, ...patch } : it)))

  const removeItem = (id: string) => setItems((cur) => cur.filter((it) => it.id !== id))

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ home: '', owner: '', prepared: '', footer: '' })
    setRooms([])
    setItems([])
  }

  const loadSample = () => {
    const sample = sampleInventory()
    setMeta(sample.meta)
    setRooms(sample.rooms)
    setItems(sample.items)
  }

  // One renderer, two consumers: the preview injects the same header, room
  // sections and grand total the export writes, and the export writes the
  // very same functions' output into the standalone document.
  const inventoryPages = useMemo(
    () => inventoryPageList(meta, rooms, items, totals),
    [meta, rooms, items, totals],
  )
  const exportHtml = useMemo(
    () => (hasContent ? buildInventoryDocument(meta, rooms, items, totals) : ''),
    [meta, rooms, items, totals, hasContent],
  )

  const downloadHtml = () => {
    if (!hasContent) return
    try {
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${inventorySlug(meta.home)}.html`)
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

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample} data-testid="home-inventory-sample">
            <House className="size-4" aria-hidden="true" /> Load the sample flat
          </Button>
          {hasContent && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {rooms.length} {rooms.length === 1 ? 'room' : 'rooms'} &middot; {items.length} {items.length === 1 ? 'item' : 'items'} &middot; total{' '}
              {formatMoney(totals.grand)}
              {totals.noValue > 0 && ` \u00B7 ${totals.noValue} without a value`}
              {totals.asWritten > 0 && ` \u00B7 ${totals.asWritten} as written`}
            </p>
          )}
        </div>
        {hasContent && (
          <TwoStepClear
            question="Delete every room, item and the stored inventory from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="home-inventory-clear"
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
          <div className="rounded-xl border bg-card p-4" data-testid="home-inventory-meta">
            <p className="text-xs font-medium text-muted-foreground">The home header</p>
            <div className="mt-3 space-y-3">
              <TextField id="in-f-home" label="The home" value={meta.home} onChange={(v) => updateMeta({ home: v })} placeholder="Flat 2B, Alder Street" max={160} />
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2">
                <TextField id="in-f-owner" label="Owner" value={meta.owner} onChange={(v) => updateMeta({ owner: v })} placeholder="A name or a household" max={80} />
                <TextField id="in-f-prepared" label="Prepared (free text)" hint="&ldquo;December, after the boiler swap&rdquo; — printed exactly as typed." value={meta.prepared} onChange={(v) => updateMeta({ prepared: v })} placeholder="Prepared December" max={80} />
              </div>
              <TextField id="in-f-footer" label="Footer contact (optional)" hint="Carried onto the export&rsquo;s footer." value={meta.footer} onChange={(v) => updateMeta({ footer: v })} placeholder="Photographs live in the insurer's portal" max={160} />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="home-inventory-rooms">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The rooms</p>
              <p className="text-xs tabular-nums text-muted-foreground">{rooms.length} of {MAX_ROOMS}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              A room deleted doesn&rsquo;t take its items with it &mdash; they land in &ldquo;no room yet&rdquo;, and the toast says so.
            </p>
            {rooms.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No rooms yet — add one below or load the sample flat.</p>
            ) : (
              <div className="mt-3 max-h-40 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {rooms.map((r, i) => (
                  <div key={r.id} className="flex items-center gap-1.5 rounded-lg border bg-background p-2">
                    <Input value={r.name} onChange={(e) => updateRoom(r.id, e.target.value)} placeholder={`Room ${i + 1} — kitchen, study corner`} maxLength={60} aria-label={`Name for room ${i + 1}`} className="min-w-0 flex-1 text-sm" />
                    <IconAction label={`Move room ${i + 1} up`} disabled={i === 0} onClick={() => moveRoom(r.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></IconAction>
                    <IconAction label={`Move room ${i + 1} down`} disabled={i === rooms.length - 1} onClick={() => moveRoom(r.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></IconAction>
                    <IconAction label={`Delete room ${i + 1} — its items go to "no room yet", not away`} onClick={() => removeRoom(r.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={addRoom} disabled={rooms.length >= MAX_ROOMS}>
                <Plus className="size-4" aria-hidden="true" /> Add room
              </Button>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="home-inventory-items">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The items</p>
              <p className="text-xs tabular-nums text-muted-foreground">{items.length} of {MAX_ITEMS}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Values are free text: &ldquo;£1,250.50&rdquo; parses (commas and currency symbols stripped), words count as written. A blank value stays blank in
              the counts &mdash; never a guess.
            </p>
            {items.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No items yet — add one below or load the sample flat.</p>
            ) : (
              <div className="mt-3 max-h-[34rem] space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {items.map((it, i) => {
                  const parsed = parseValue(it.value)
                  const written = parsed === null && it.value.trim() !== ''
                  return (
                    <div key={it.id} className="rounded-lg border bg-background p-2.5">
                      <div className="flex items-start gap-1.5">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem]">
                            <Input value={it.name} onChange={(e) => updateItem(it.id, { name: e.target.value.slice(0, 120) })} placeholder="Sofa, three-seat" maxLength={120} aria-label={`Name for item ${i + 1}`} className="min-w-0 text-sm" />
                            <select
                              value={it.roomId}
                              onChange={(e) => updateItem(it.id, { roomId: e.target.value })}
                              aria-label={`Room for item ${i + 1}`}
                              className={cn(SELECT_CLS, 'min-w-0')}
                            >
                              <option value="">— no room yet —</option>
                              {rooms.map((r) => (<option key={r.id} value={r.id}>{r.name.trim() || `Room ${rooms.findIndex((x) => x.id === r.id) + 1}`}</option>))}
                            </select>
                            <Input value={it.value} onChange={(e) => updateItem(it.id, { value: e.target.value.slice(0, 24) })} placeholder="£680" maxLength={24} inputMode="decimal" aria-label={`Value for item ${i + 1}`} className={cn('min-w-0 font-mono text-xs tabular-nums', written && 'border-amber-500/60')} />
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 min-[480px]:grid-cols-2">
                            <Input value={it.serial} onChange={(e) => updateItem(it.id, { serial: e.target.value.slice(0, 80) })} placeholder="Serial (optional)" maxLength={80} aria-label={`Serial for item ${i + 1}`} className="min-w-0 font-mono text-xs" />
                            <Input value={it.bought} onChange={(e) => updateItem(it.id, { bought: e.target.value.slice(0, 60) })} placeholder="Bought — March, second-hand" maxLength={60} aria-label={`Bought line for item ${i + 1}`} className="min-w-0 text-xs" />
                          </div>
                          <Input value={it.note} onChange={(e) => updateItem(it.id, { note: e.target.value.slice(0, 160) })} placeholder="Note — what the insurer would ask about" maxLength={160} aria-label={`Note for item ${i + 1}`} className="text-xs" />
                          {written && (
                            <p className="text-xs text-amber-600" aria-live="polite">
                              &ldquo;{it.value.trim()}&rdquo; did not parse &mdash; counted as written, not as a number
                            </p>
                          )}
                        </div>
                        <IconAction label={`Delete item ${i + 1}`} onClick={() => removeItem(it.id)}><Trash2 className="size-4" aria-hidden="true" /></IconAction>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addItem} disabled={items.length >= MAX_ITEMS}>
                <Plus className="size-4" aria-hidden="true" /> Add item
              </Button>
              {looseCount > 0 && (
                <p className="text-xs tabular-nums text-muted-foreground">{looseCount} belong to no room in the list — they count in the total either way.</p>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The inventory preview</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="home-inventory-preview">
              {hasContent ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: inventoryPages.join('\n') }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <House className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">Nothing itemized yet. Add a room, add an item, or load the sample flat.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes — header, room tables, grand total.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="home-inventory-math">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Package className="size-3.5" aria-hidden="true" /> The totals, counted</p>
              <p className="text-xs text-muted-foreground">arithmetic, never a guess</p>
            </div>
            {hasContent ? (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-4">
                  <div><p className="text-xs text-muted-foreground">Rooms</p><p className="text-2xl font-bold tabular-nums">{rooms.length}</p></div>
                  <div><p className="text-xs text-muted-foreground">Items</p><p className="text-2xl font-bold tabular-nums">{items.length}</p></div>
                  <div><p className="text-xs text-muted-foreground">Documented total</p><p className="text-2xl font-bold tabular-nums">{formatMoney(totals.grand)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Without a number</p><p className="text-2xl font-bold tabular-nums">{totals.noValue + totals.asWritten}</p></div>
                </div>
                {rooms.length > 0 && (
                  <div className="mt-3 max-h-44 space-y-1 overflow-y-auto border-t pt-3 pr-1 [scrollbar-width:thin]">
                    {rooms.map((r) => (
                      <p key={r.id} className="flex items-baseline justify-between gap-3 py-0.5 text-xs">
                        <span className="truncate text-muted-foreground">{r.name.trim() || `Room ${rooms.findIndex((x) => x.id === r.id) + 1}`}</span>
                        <span className="shrink-0 tabular-nums">{formatMoney(totals.byRoom.get(r.id) ?? 0)}</span>
                      </p>
                    ))}
                  </div>
                )}
                {totals.noValue + totals.asWritten > 0 && (
                  <p className="mt-3 text-xs text-amber-600" aria-live="polite">
                    {totals.noValue} blank, {totals.asWritten} as written &mdash; named, never priced for you.
                  </p>
                )}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Nothing to count yet — the totals appear as the list fills.</p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The totals are arithmetic over what the list holds &mdash; the currency is whatever you typed, and this page converts nothing. What your things
              are worth is your call; the list just adds honestly.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="home-inventory-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasContent}>
                <Download className="size-4" aria-hidden="true" /> Download the inventory
              </Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasContent} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: the header, the per-room tables with their subtotals, the no-room items, the grand total, and a footer
              that says it carries no script. It opens from disk or any static host.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="home-inventory-print">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasContent}>
                <Printer className="size-4" aria-hidden="true" /> Print the inventory
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">The header, one room per page, then the grand total on A4 portrait; the browser&rsquo;s own dialog does the PDF.</p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: Inventory Manager tracks business stock on shelves; Expense Tracker scores money after it is spent; Receipt holds one document
        &mdash; nothing itemized a home, so this does. The values parse as plain numbers &mdash; currency symbols and thousands commas are stripped, and the
        European &ldquo;1.250,50&rdquo; refuses politely rather than reading as 1.25. Nothing here touches the network: the inventory is built, counted,
        exported and printed locally, and persists under {STORAGE_KEY} in this browser only.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the inventory is built, counted, exported and printed locally, and the only thing stored is the inventory itself in this browser under one localStorage key." />

      {/* Print-only: the header, one room per page and the grand total, laid
          out from the same renderer output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasContent &&
          inventoryPages.map((page, i) => (
            <div key={i} className="in-print-page" dangerouslySetInnerHTML={{ __html: page }} />
          ))}
      </div>
    </div>
  )
}
