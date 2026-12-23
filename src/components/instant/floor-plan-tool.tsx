'use client'

// Floor Plan Studio — draw ONE room at real scale and furnish it from a
// library of pieces carrying their real standard dimensions. The math is
// centimeters end to end; the unit toggle shows meters or honest ft-in
// labels (feet read back to the nearest inch, the math never leaves metric).
// One geometry model — footprints, centers, rotated overlap — feeds every
// consumer: the live SVG board, the to-scale SVG export with wall
// dimensions and a scale bar, the canvas PNG drawn at 2x, and the print
// pages, so the plan you look at is the plan you get. Storage is this
// browser only, under one localStorage key; nothing uploads, nothing syncs.
// The neighbors are named: Wireframe Studio draws UI screens (pixels, not
// meters), Schema Studio draws databases, Poster Studio draws print art,
// Overlap Check tests list overlaps — this one draws the room itself,
// in meters.

import { memo, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import { Check, Copy, Download, MousePointer2, Plus, Printer, RotateCw, Ruler, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, copyWithFeedback, downloadBlob } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

type Rotation = 0 | 90 | 180 | 270
type Unit = 'm' | 'ft'
type Category = 'bedroom' | 'living' | 'kitchen' | 'bath' | 'other'

/** A library entry: real standard dimensions in centimeters. `fixture`
 *  pieces (door, window) mount IN a wall — thin strips, exempt from the
 *  overlap warning the same way rugs are, for the reason the page states. */
interface FurnitureDef {
  id: string
  name: string
  /** Width across, in cm, at rotation 0. */
  w: number
  /** Depth, in cm, at rotation 0. */
  d: number
  cat: Category
  fixture?: boolean
}

/** One piece on the plan. x/y is the TOP-LEFT of the rotated footprint,
 *  measured from the room's top-left inner corner, in cm, on the 10 cm grid. */
interface PlanItem {
  id: string
  defId: string
  x: number
  y: number
  rotation: Rotation
}

interface RoomState {
  /** Width in cm. */
  w: number
  /** Depth in cm. */
  h: number
}

/** The computed shape of one piece, shared by every renderer: the live
 *  board, the SVG export and the canvas PNG all draw from this. */
interface ItemShape {
  id: string
  def: FurnitureDef
  x: number
  y: number
  rotation: Rotation
  /** Rotated footprint (AABB) size in cm. */
  fw: number
  fh: number
  /** Footprint center in room cm. */
  cx: number
  cy: number
  overlap: boolean
  label: string
  labelSize: number
  /** Extra text rotation in room coordinates (thin strips read along their length). */
  labelRot: number
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-floor-plan-v1'
const MAX_ITEMS = 60
/** The room cap: 30 m on a side. Named where it binds. */
const MAX_ROOM_CM = 3000
/** A room smaller than a wardrobe is a closet; 1 m is the floor. */
const MIN_ROOM_CM = 100
/** The snap and the grid share one step: 10 cm. */
const GRID_STEP = 10
const DEFAULT_ROOM: RoomState = { w: 550, h: 420 }
/** Margin around the room in the SVG/PNG exports, for wall dimensions. */
const EXPORT_MARGIN_CM = 60

// The plan's fixed look: white paper, ink walls, warm fills, one brown
// accent for selection and amber for overlaps. Literal colors, not theme
// tokens — the export files carry the same palette as the board.
const PLAN_INK = '#211a12'
const PLAN_FILL = '#f1ece2'
const PLAN_SELECT = '#8b5e2a'
const PLAN_SELECT_FILL = '#eadfca'
const PLAN_OVERLAP_FILL = '#f6e3bd'
const PLAN_OVERLAP_STROKE = '#b45309'
const PLAN_MUTED = 'rgba(33,26,18,0.55)'
const PLAN_GRID = 'rgba(33,26,18,0.09)'

const BOARD_ROOT = 'floor-plan-board-root'
const BOARD_SEL = `#${BOARD_ROOT}`
const PRINT_ROOT = 'floor-plan-print-root'

const CATEGORY_ORDER: ReadonlyArray<{ key: Category; label: string }> = [
  { key: 'bedroom', label: 'Bedroom' },
  { key: 'living', label: 'Living' },
  { key: 'kitchen', label: 'Kitchen' },
  { key: 'bath', label: 'Bath' },
  { key: 'other', label: 'Other' },
]

// The library: real standard dimensions in cm, the numbers furniture makers
// quote. Clicking an entry places it on the plan.
const LIBRARY: ReadonlyArray<FurnitureDef> = [
  { id: 'bed', name: 'Bed', w: 160, d: 200, cat: 'bedroom' }, { id: 'single-bed', name: 'Single bed', w: 90, d: 200, cat: 'bedroom' },
  { id: 'wardrobe', name: 'Wardrobe', w: 150, d: 60, cat: 'bedroom' },
  { id: 'sofa', name: 'Sofa', w: 220, d: 90, cat: 'living' }, { id: 'armchair', name: 'Armchair', w: 80, d: 80, cat: 'living' },
  { id: 'coffee-table', name: 'Coffee table', w: 110, d: 60, cat: 'living' }, { id: 'dining-table', name: 'Dining table', w: 160, d: 90, cat: 'living' },
  { id: 'chair', name: 'Chair', w: 45, d: 45, cat: 'living' }, { id: 'bookshelf', name: 'Bookshelf', w: 80, d: 30, cat: 'living' },
  { id: 'tv-unit', name: 'TV unit', w: 160, d: 45, cat: 'living' }, { id: 'rug', name: 'Rug', w: 200, d: 150, cat: 'living' },
  { id: 'fridge', name: 'Fridge', w: 70, d: 70, cat: 'kitchen' }, { id: 'stove', name: 'Stove', w: 60, d: 60, cat: 'kitchen' },
  { id: 'sink', name: 'Sink', w: 60, d: 50, cat: 'kitchen' }, { id: 'washing-machine', name: 'Washing machine', w: 60, d: 60, cat: 'kitchen' },
  { id: 'bathtub', name: 'Bathtub', w: 170, d: 75, cat: 'bath' }, { id: 'shower', name: 'Shower', w: 90, d: 90, cat: 'bath' },
  { id: 'toilet', name: 'Toilet', w: 40, d: 70, cat: 'bath' },
  { id: 'desk', name: 'Desk', w: 140, d: 70, cat: 'other' }, { id: 'office-chair', name: 'Office chair', w: 60, d: 60, cat: 'other' },
  { id: 'plant', name: 'Plant', w: 40, d: 40, cat: 'other' },
  { id: 'door', name: 'Door', w: 90, d: 10, cat: 'other', fixture: true }, { id: 'window', name: 'Window', w: 100, d: 10, cat: 'other', fixture: true },
]

const LIB_BY_ID: ReadonlyMap<string, FurnitureDef> = new Map(LIBRARY.map((d) => [d.id, d]))

// ---------- pure helpers ----------

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Escape a string for safe interpolation into SVG/XML text and attributes. */
function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

/** Number with up to two decimals, trailing zeros stripped. */
function trimNum(n: number): string {
  return String(Math.round(n * 100) / 100)
}

/** Round cm to two decimals for clean export files. */
function n2(n: number): number {
  return Math.round(n * 100) / 100
}

function cmToText(cm: number, unit: Unit): string {
  return unit === 'm' ? trimNum(cm / 100) : trimNum(cm / 30.48)
}

/** Feet and inches, honestly: to the nearest inch, carried when rounding
 *  pushes past 12. 185 cm reads 6′ 1″, never a bare decimal. */
function fmtFtIn(cm: number): string {
  const totalIn = Math.round(cm / 2.54)
  const ft = Math.floor(totalIn / 12)
  return `${ft}\u2032 ${totalIn - ft * 12}\u2033`
}

function fmtCm(cm: number, unit: Unit): string {
  return unit === 'm' ? `${trimNum(cm / 100)} m` : fmtFtIn(cm)
}

function fmtPair(w: number, d: number, unit: Unit): string {
  return unit === 'm' ? `${trimNum(w / 100)} \u00d7 ${trimNum(d / 100)} m` : `${fmtFtIn(w)} \u00d7 ${fmtFtIn(d)}`
}

function fmtArea(room: RoomState, unit: Unit): string {
  const m2 = (room.w * room.h) / 10000
  return unit === 'm' ? `${trimNum(m2)} m\u00b2` : `${trimNum(m2 * 10.7639)} ft\u00b2`
}

function fmtPerimeter(room: RoomState, unit: Unit): string {
  return fmtCm(2 * (room.w + room.h), unit)
}

/** The footprint after rotation: 90° and 270° swap width and depth. The
 *  stored x/y is this footprint's top-left, and the drawn rectangle rotates
 *  about the footprint's center, so a rotated piece never pokes outside
 *  the box its position claims. */
function footprintOf(def: FurnitureDef, rotation: Rotation): { fw: number; fh: number } {
  const swapped = rotation === 90 || rotation === 270
  return { fw: swapped ? def.d : def.w, fh: swapped ? def.w : def.d }
}

function snap10(v: number): number {
  return Math.round(v / GRID_STEP) * GRID_STEP
}

/** Clamp a footprint's top-left so it sits inside the room (or flush against
 *  the wall when the piece is bigger than the room — shrinking the room under
 *  a piece never deletes it). */
function clampPos(x: number, y: number, fw: number, fh: number, room: RoomState): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(Math.max(0, room.w - fw), x)),
    y: Math.max(0, Math.min(Math.max(0, room.h - fh), y)),
  }
}

function rectsIntersect(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah
}

/** Whether a piece raises the overlap flag: rugs live under things and
 *  fixtures mount in walls, so neither counts — the page says so. */
function countsForOverlap(def: FurnitureDef): boolean {
  return !def.fixture && def.id !== 'rug'
}

/** Overlapping pairs among the warning-eligible pieces, from the ROTATED
 *  footprints. Touching edges do not count; a real intersection does. */
function overlapPairs(items: PlanItem[]): Array<[string, string]> {
  const eligible = items
    .map((it) => ({ it, def: LIB_BY_ID.get(it.defId) }))
    .filter((e): e is { it: PlanItem; def: FurnitureDef } => !!e.def && countsForOverlap(e.def))
  const pairs: Array<[string, string]> = []
  for (let i = 0; i < eligible.length; i++) {
    const a = eligible[i]
    const fa = footprintOf(a.def, a.it.rotation)
    for (let j = i + 1; j < eligible.length; j++) {
      const b = eligible[j]
      const fb = footprintOf(b.def, b.it.rotation)
      if (rectsIntersect(a.it.x, a.it.y, fa.fw, fa.fh, b.it.x, b.it.y, fb.fw, fb.fh)) pairs.push([a.it.id, b.it.id])
    }
  }
  return pairs
}

/** The first free 10 cm spot for a new piece, scanning from the top-left.
 *  Fixtures mount on the top wall at the corner; the person drags them
 *  along the wall after. Fallback is the corner, flagged if it clashes. */
function findSpot(def: FurnitureDef, room: RoomState, items: PlanItem[]): { x: number; y: number } {
  if (def.fixture) return { x: 0, y: 0 }
  const { fw, fh } = footprintOf(def, 0)
  for (let y = GRID_STEP; y + fh <= room.h; y += GRID_STEP) {
    for (let x = GRID_STEP; x + fw <= room.w; x += GRID_STEP) {
      let clash = false
      for (const it of items) {
        const other = LIB_BY_ID.get(it.defId)
        if (!other || !countsForOverlap(other)) continue
        const f2 = footprintOf(other, it.rotation)
        if (rectsIntersect(x, y, fw, fh, it.x, it.y, f2.fw, f2.fh)) {
          clash = true
          break
        }
      }
      if (!clash) return { x, y }
    }
  }
  return { x: GRID_STEP, y: GRID_STEP }
}

/** The label for one piece: furniture reads horizontally inside its box,
 *  truncated to fit; the thin wall strips read along their length. */
function labelFor(def: FurnitureDef, fw: number, fh: number, fontCm: number): { text: string; size: number; rot: number } {
  if (def.fixture) {
    const long = Math.max(fw, fh)
    return { text: def.name, size: Math.min(fontCm, Math.max(4, (long - 8) / (def.name.length * 0.62))), rot: fw < fh ? 90 : 0 }
  }
  if (Math.min(fw, fh) < fontCm * 0.8) return { text: '', size: fontCm, rot: 0 }
  const budget = Math.floor((fw - 6) / (fontCm * 0.62))
  if (budget < 2) return { text: '', size: fontCm, rot: 0 }
  return { text: def.name.length <= budget ? def.name : `${def.name.slice(0, Math.max(1, budget - 1))}\u2026`, size: fontCm, rot: 0 }
}

/** THE geometry pass: one function every renderer drinks from. */
function planShapes(room: RoomState, items: PlanItem[], overlapSet: Set<string>, fontCm: number): ItemShape[] {
  const shapes: ItemShape[] = []
  for (const item of items) {
    const def = LIB_BY_ID.get(item.defId)
    if (!def) continue
    const { fw, fh } = footprintOf(def, item.rotation)
    const lb = labelFor(def, fw, fh, fontCm)
    shapes.push({
      id: item.id, def, x: item.x, y: item.y, rotation: item.rotation, fw, fh,
      cx: item.x + fw / 2, cy: item.y + fh / 2,
      overlap: overlapSet.has(item.id),
      label: lb.text, labelSize: lb.size, labelRot: lb.rot,
    })
  }
  return shapes
}

/** Wall thickness, in cm, clamped so a 1 m closet doesn't grow 12 cm walls. */
function wallCm(room: RoomState): number {
  return Math.max(2, Math.min(12, Math.round(Math.min(room.w, room.h) / 40)))
}

// ---------- the sample ----------
// A 5.5 × 4.2 m studio flat whose furnishing doubles as the tool's own
// documentation: the kitchen strip (fridge, sink, stove) and the wardrobe
// share the top wall; the door and window sit IN the walls as 10 cm strips;
// the bed reads sideways (rotation 90 swapped its footprint); and the rug
// deliberately sits under the coffee table and the sofa's edge to show why
// rugs don't raise the overlap flag. Everything sits on the 10 cm grid,
// inside the walls, with no overlap warnings on first load.

function samplePlan(): { room: RoomState; unit: Unit; items: PlanItem[] } {
  const placed: Array<[defId: string, x: number, y: number, rotation: Rotation]> = [
    // top wall, left to right: the door, then the kitchen strip, then the wardrobe
    ['door', 20, 0, 0], ['fridge', 130, 0, 0], ['sink', 210, 0, 0], ['stove', 280, 0, 0], ['wardrobe', 380, 0, 0],
    // the window sits IN the right wall; the bed reads sideways on the left
    ['window', 540, 110, 90], ['bed', 0, 100, 90],
    // the rug deliberately sits under the coffee table and the sofa's edge
    ['sofa', 10, 330, 0], ['coffee-table', 40, 270, 0], ['rug', 20, 230, 0],
    // the work corner, and a plant to keep it honest
    ['desk', 390, 350, 0], ['office-chair', 430, 280, 0], ['plant', 500, 70, 0],
  ]
  return {
    room: { w: 550, h: 420 },
    unit: 'm',
    items: placed.map(([defId, x, y, rotation]) => ({ id: mkId(), defId, x, y, rotation })),
  }
}

// ---------- storage ----------

interface StoredPlan {
  room: RoomState
  unit: Unit
  items: PlanItem[]
}

/** Read the key back, the house way: validate every field, drop what doesn't
 *  validate, clamp positions into the room on load — a corrupt or
 *  half-written key never becomes a broken plan. */
function loadStored(): StoredPlan | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : Number.NaN)
    const roomObj = isObj(e.room) ? e.room : {}
    const rw = num(roomObj.w)
    const rh = num(roomObj.h)
    const room: RoomState = {
      w: Number.isFinite(rw) ? Math.max(MIN_ROOM_CM, Math.min(MAX_ROOM_CM, Math.round(rw))) : DEFAULT_ROOM.w,
      h: Number.isFinite(rh) ? Math.max(MIN_ROOM_CM, Math.min(MAX_ROOM_CM, Math.round(rh))) : DEFAULT_ROOM.h,
    }
    const unit: Unit = e.unit === 'ft' ? 'ft' : 'm'
    const items: PlanItem[] = (Array.isArray(e.items) ? (e.items as unknown[]) : [])
      .filter(isObj)
      .slice(0, MAX_ITEMS)
      .map((r): PlanItem | null => {
        const def = typeof r.defId === 'string' ? LIB_BY_ID.get(r.defId) : undefined
        if (!def) return null
        const rotRaw = num(r.rotation)
        const rotation: Rotation = rotRaw === 90 || rotRaw === 180 || rotRaw === 270 ? rotRaw : 0
        const { fw, fh } = footprintOf(def, rotation)
        const rx = num(r.x)
        const ry = num(r.y)
        const pos = clampPos(snap10(Number.isFinite(rx) ? rx : 0), snap10(Number.isFinite(ry) ? ry : 0), fw, fh, room)
        return {
          id: typeof r.id === 'string' && r.id !== '' ? r.id : mkId(),
          defId: def.id, x: pos.x, y: pos.y, rotation,
        }
      })
      .filter((it): it is PlanItem => it !== null)
    return { room, unit, items }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const TOOL_CSS = [
  `${BOARD_SEL} svg{touch-action:none;user-select:none;-webkit-user-select:none}`,
  `${BOARD_SEL} svg text{pointer-events:none}`,
  `${BOARD_SEL} g[role='button']{cursor:grab}`,
  `${BOARD_SEL} g[role='button']:active{cursor:grabbing}`,
  `${BOARD_SEL} g[role='button']:focus{outline:none}`,
  `${BOARD_SEL} g[role='button']:focus-visible .fp-item-body{stroke:${PLAN_SELECT};stroke-width:2.6}`,
  '.fp-scroll{scrollbar-width:thin}',
  '.fp-scroll::-webkit-scrollbar{width:6px}',
  '.fp-scroll::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}',
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the to-scale drawing
// — the same SVG string the export writes — through the browser's dialog.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  `#${PRINT_ROOT} svg{width:100%;height:auto;max-height:86vh}`,
  '}',
  '@page{size:A4 landscape;margin:10mm}',
].join('\n')

// ---------- the grid layer ----------
// Memoized: the 10 cm grid redraws only when the room changes, never during
// a drag. Non-scaling strokes keep the lines hairline-thin at any zoom.

const PlanGrid = memo(function PlanGrid({ w, h }: { w: number; h: number }) {
  const lines: ReactElement[] = []
  for (let x = GRID_STEP; x < w; x += GRID_STEP) {
    lines.push(<line key={`v${x}`} x1={x} y1={0} x2={x} y2={h} stroke={PLAN_GRID} strokeWidth={1} vectorEffect="non-scaling-stroke" />)
  }
  for (let y = GRID_STEP; y < h; y += GRID_STEP) {
    lines.push(<line key={`h${y}`} x1={0} y1={y} x2={w} y2={y} stroke={PLAN_GRID} strokeWidth={1} vectorEffect="non-scaling-stroke" />)
  }
  return (
    <g aria-hidden="true" pointerEvents="none">
      {lines}
    </g>
  )
})

// ---------- the SVG export ----------
// Serialized from the same shapes the board draws: true to scale (one SVG
// unit = one centimeter), with wall dimensions, furniture labels, the door
// swing and window symbols, a scale bar in the corner, and a caption.

/** The six dimension-line segments: width across the top, depth down the left. */
function dimSegments(room: RoomState): Array<[number, number, number, number]> {
  return [
    [0, -30, room.w, -30],
    [0, -36, 0, -24],
    [room.w, -36, room.w, -24],
    [-30, 0, -30, room.h],
    [-36, 0, -24, 0],
    [-36, room.h, -24, room.h],
  ]
}

function buildPlanSvg(room: RoomState, shapes: ItemShape[], unit: Unit, title: string): string {
  const M = EXPORT_MARGIN_CM
  const fontCm = Math.max(room.w, room.h) / 45
  const p: string[] = []
  p.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${trimNum((room.w + 2 * M) / 100)}m" height="${trimNum((room.h + 2 * M) / 100)}m" viewBox="${-M} ${-M} ${room.w + 2 * M} ${room.h + 2 * M}" font-family="ui-sans-serif, system-ui, 'Segoe UI', sans-serif" role="img">`,
  )
  p.push(`<title>${escapeXml(title)}</title>`)
  p.push(`<rect x="${-M}" y="${-M}" width="${room.w + 2 * M}" height="${room.h + 2 * M}" fill="#ffffff"/>`)
  // The 10 cm grid, inside the walls only.
  p.push('<g aria-hidden="true">')
  for (let x = GRID_STEP; x < room.w; x += GRID_STEP) {
    p.push(`<line x1="${x}" y1="0" x2="${x}" y2="${room.h}" stroke="${PLAN_GRID}" stroke-width="1" vector-effect="non-scaling-stroke"/>`)
  }
  for (let y = GRID_STEP; y < room.h; y += GRID_STEP) {
    p.push(`<line x1="0" y1="${y}" x2="${room.w}" y2="${y}" stroke="${PLAN_GRID}" stroke-width="1" vector-effect="non-scaling-stroke"/>`)
  }
  p.push('</g>')
  // Pieces: rotated about their footprint center, exactly as the board draws.
  for (const sh of shapes) {
    const def = sh.def
    p.push(`<g transform="translate(${n2(sh.cx)} ${n2(sh.cy)}) rotate(${sh.rotation})">`)
    p.push(
      `<rect class="fp-item-body" x="${-def.w / 2}" y="${-def.d / 2}" width="${def.w}" height="${def.d}" rx="${n2(Math.min(6, def.d / 4))}" fill="${sh.overlap ? PLAN_OVERLAP_FILL : PLAN_FILL}" stroke="${sh.overlap ? PLAN_OVERLAP_STROKE : PLAN_INK}" stroke-width="1"/>`,
    )
    if (def.id === 'door') {
      p.push(`<line x1="${-def.w / 2}" y1="${def.d / 2}" x2="${-def.w / 2}" y2="${def.d / 2 + def.w}" stroke="${PLAN_MUTED}" stroke-width="1"/>`)
      p.push(`<path d="M ${-def.w / 2} ${def.d / 2 + def.w} A ${def.w} ${def.w} 0 0 0 ${def.w / 2} ${def.d / 2}" fill="none" stroke="${PLAN_MUTED}" stroke-width="1"/>`)
    } else if (def.id === 'window') {
      p.push(`<line x1="${-def.w / 2}" y1="0" x2="${def.w / 2}" y2="0" stroke="${PLAN_INK}" stroke-width="1"/>`)
    }
    if (sh.label) {
      p.push(
        `<text transform="rotate(${sh.labelRot - sh.rotation})" text-anchor="middle" dominant-baseline="central" font-size="${n2(sh.labelSize)}" fill="${def.fixture ? PLAN_MUTED : PLAN_INK}">${escapeXml(sh.label)}</text>`,
      )
    }
    p.push('</g>')
  }
  // Walls last, so they read over the pieces.
  p.push(`<rect x="0" y="0" width="${room.w}" height="${room.h}" fill="none" stroke="${PLAN_INK}" stroke-width="${wallCm(room)}"/>`)
  // Wall dimensions.
  p.push(
    `<g stroke="${PLAN_MUTED}" stroke-width="1">${dimSegments(room)
      .map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`)
      .join('')}</g>`,
  )
  p.push(`<text x="${n2(room.w / 2)}" y="-38" text-anchor="middle" font-size="${n2(fontCm)}" fill="${PLAN_MUTED}">${escapeXml(fmtCm(room.w, unit))}</text>`)
  p.push(`<text transform="translate(-38 ${n2(room.h / 2)}) rotate(-90)" text-anchor="middle" font-size="${n2(fontCm)}" fill="${PLAN_MUTED}">${escapeXml(fmtCm(room.h, unit))}</text>`)
  // The scale bar, drawn in the corner: 1 m with ticks at 0 / 50 / 100 cm.
  const barY = room.h + 30
  const tick = (t: number) => `<line x1="${t}" y1="${t === 50 ? barY : barY - 4}" x2="${t}" y2="${barY + 10}"/>`
  p.push(`<g stroke="${PLAN_INK}" stroke-width="1"><rect x="0" y="${barY}" width="100" height="6" fill="none"/>${[0, 50, 100].map(tick).join('')}</g>`)
  p.push(`<text x="112" y="${barY + 3}" dominant-baseline="central" font-size="${n2(fontCm)}" fill="${PLAN_MUTED}">1 m (10 cm grid)</text>`)
  p.push(`<text x="0" y="${room.h + 52}" font-size="${n2(fontCm)}" fill="${PLAN_MUTED}">${escapeXml(title)}</text>`)
  p.push('</svg>')
  return p.join('\n')
}

// ---------- the PNG path ----------
// The same shapes drawn with the 2d context at 2x the fit, so labels stay
// crisp. One geometry model, no html2canvas — rects, labels, the scale bar
// and the wall dimensions are drawn directly in centimeter coordinates and
// the canvas transform does the scaling.

function drawPlanCanvas(canvas: HTMLCanvasElement, room: RoomState, shapes: ItemShape[], unit: Unit, title: string): boolean {
  const M = EXPORT_MARGIN_CM
  const s = 2 * Math.min(760 / (room.w + 2 * M), 560 / (room.h + 2 * M))
  canvas.width = Math.max(1, Math.ceil((room.w + 2 * M) * s))
  canvas.height = Math.max(1, Math.ceil((room.h + 2 * M) * s))
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  const fontCm = Math.max(room.w, room.h) / 45
  const sans = 'ui-sans-serif, system-ui, sans-serif'
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.save()
  ctx.translate(M * s, M * s)
  ctx.scale(s, s)
  ctx.lineJoin = 'round'
  // Grid: 1-screen-px lines via the transform, matching the SVG's non-scaling strokes.
  ctx.strokeStyle = PLAN_GRID
  ctx.lineWidth = 1 / s
  ctx.beginPath()
  for (let x = GRID_STEP; x < room.w; x += GRID_STEP) { ctx.moveTo(x, 0); ctx.lineTo(x, room.h) }
  for (let y = GRID_STEP; y < room.h; y += GRID_STEP) { ctx.moveTo(0, y); ctx.lineTo(room.w, y) }
  ctx.stroke()
  // Pieces, rotated about their footprint center exactly like the board.
  for (const sh of shapes) {
    const def = sh.def
    ctx.save()
    ctx.translate(sh.cx, sh.cy)
    ctx.rotate((sh.rotation * Math.PI) / 180)
    ctx.fillStyle = sh.overlap ? PLAN_OVERLAP_FILL : PLAN_FILL
    ctx.strokeStyle = sh.overlap ? PLAN_OVERLAP_STROKE : PLAN_INK
    ctx.lineWidth = 1
    ctx.beginPath()
    if (typeof ctx.roundRect === 'function') ctx.roundRect(-def.w / 2, -def.d / 2, def.w, def.d, Math.min(6, def.d / 4))
    else ctx.rect(-def.w / 2, -def.d / 2, def.w, def.d)
    ctx.fill()
    ctx.stroke()
    if (def.id === 'door') {
      ctx.strokeStyle = PLAN_MUTED
      ctx.beginPath(); ctx.moveTo(-def.w / 2, def.d / 2); ctx.lineTo(-def.w / 2, def.d / 2 + def.w); ctx.stroke()
      ctx.beginPath(); ctx.arc(-def.w / 2, def.d / 2, def.w, Math.PI / 2, 0, true); ctx.stroke()
    } else if (def.id === 'window') {
      ctx.strokeStyle = PLAN_INK
      ctx.beginPath(); ctx.moveTo(-def.w / 2, 0); ctx.lineTo(def.w / 2, 0); ctx.stroke()
    }
    ctx.restore()
    if (sh.label) {
      ctx.save()
      ctx.translate(sh.cx, sh.cy)
      ctx.rotate(((sh.labelRot - sh.rotation) * Math.PI) / 180)
      ctx.fillStyle = def.fixture ? PLAN_MUTED : PLAN_INK
      ctx.font = `${sh.labelSize}px ${sans}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(sh.label, 0, 0)
      ctx.restore()
    }
  }
  // Walls.
  ctx.strokeStyle = PLAN_INK
  ctx.lineWidth = wallCm(room)
  ctx.strokeRect(0, 0, room.w, room.h)
  // Wall dimensions.
  ctx.strokeStyle = PLAN_MUTED
  ctx.fillStyle = PLAN_MUTED
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const [x1, y1, x2, y2] of dimSegments(room)) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2) }
  ctx.stroke()
  ctx.font = `${fontCm}px ${sans}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(fmtCm(room.w, unit), room.w / 2, -38)
  ctx.save()
  ctx.translate(-38, room.h / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.fillText(fmtCm(room.h, unit), 0, 0)
  ctx.restore()
  // The scale bar in the corner.
  const barY = room.h + 30
  ctx.strokeStyle = PLAN_INK
  ctx.lineWidth = 1
  ctx.strokeRect(0, barY, 100, 6)
  ctx.beginPath()
  for (const t of [0, 50, 100]) { ctx.moveTo(t, t === 50 ? barY : barY - 4); ctx.lineTo(t, barY + 10) }
  ctx.stroke()
  ctx.fillStyle = PLAN_MUTED
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('1 m (10 cm grid)', 112, barY + 3)
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(title, 0, room.h + 52)
  ctx.restore()
  return true
}

// ---------- the tool ----------

/** The quiet icon button every row and readout uses. */
function IconBtn({ label, icon, onClick, disabled }: { label: string; icon: ReactElement; onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {icon}
    </Button>
  )
}

export function FloorPlanTool() {
  // Defaults on both server and client for the first render; the stored plan
  // arrives after mount. Reading storage in the state initializer would
  // render a different first paint on each side, so it doesn't happen here.
  const [room, setRoom] = useState<RoomState>(DEFAULT_ROOM)
  const [unit, setUnit] = useState<Unit>('m')
  const [items, setItems] = useState<PlanItem[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [wText, setWText] = useState(() => cmToText(DEFAULT_ROOM.w, 'm'))
  const [hText, setHText] = useState(() => cmToText(DEFAULT_ROOM.h, 'm'))
  const [copied, setCopied] = useState(false)
  const [loaded, setLoaded] = useState(false)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty plan.
  const skipSaveRef = useRef(false)
  const dragRef = useRef<{ id: string; dx: number; dy: number; fw: number; fh: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [avail, setAvail] = useState({ w: 620, h: 420 })

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ room, unit, items }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [room, unit, items, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a plan is only seeded from
  // storage when the key actually holds one — otherwise the sample fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored) {
        setRoom(stored.room); setUnit(stored.unit); setItems(stored.items)
        setWText(cmToText(stored.room.w, stored.unit)); setHText(cmToText(stored.room.h, stored.unit))
        setSelectedId(stored.items[0]?.id ?? null)
      } else {
        const sample = samplePlan()
        setRoom(sample.room)
        setUnit(sample.unit)
        setItems(sample.items)
        setSelectedId(sample.items[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  // The board fits the room to the available box; measured, not guessed,
  // so the pointer math and the drawing share one scale.
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect
      if (r && r.width > 0) setAvail({ w: r.width, h: Math.max(120, r.height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const scale = Math.min(avail.w / room.w, avail.h / room.h)
  const dispW = Math.max(80, Math.round(scale * room.w))
  const dispH = Math.max(80, Math.round(scale * room.h))
  const liveFontCm = 13 / scale

  const pairs = useMemo(() => overlapPairs(items), [items])
  const overlapSet = useMemo(() => new Set(pairs.flat()), [pairs])
  const shapes = useMemo(() => planShapes(room, items, overlapSet, liveFontCm), [room, items, overlapSet, liveFontCm])

  const exportFontCm = Math.max(room.w, room.h) / 45
  const exportTitle = useMemo(
    () => `Floor plan \u00b7 ${fmtCm(room.w, unit)} \u00d7 ${fmtCm(room.h, unit)} \u00b7 ${fmtArea(room, unit)}`,
    [room, unit],
  )
  const exportShapes = useMemo(() => planShapes(room, items, overlapSet, exportFontCm), [room, items, overlapSet, exportFontCm])
  const exportSvg = useMemo(() => buildPlanSvg(room, exportShapes, unit, exportTitle), [room, exportShapes, unit, exportTitle])

  const selected = items.find((it) => it.id === selectedId) ?? null
  const selectedDef = selected ? LIB_BY_ID.get(selected.defId) ?? null : null
  const selectedFoot = selected && selectedDef ? footprintOf(selectedDef, selected.rotation) : null

  // ----- pointer drag: coordinates converted through the scale factor -----
  const pointToCm = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const svg = svgRef.current
    if (!svg) return null
    const r = svg.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return null
    const s = r.width / room.w
    return { x: (clientX - r.left) / s, y: (clientY - r.top) / s }
  }

  const onItemPointerDown = (e: ReactPointerEvent, sh: ItemShape) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.stopPropagation()
    const p = pointToCm(e.clientX, e.clientY)
    if (!p) return
    dragRef.current = { id: sh.id, dx: p.x - sh.x, dy: p.y - sh.y, fw: sh.fw, fh: sh.fh }
    setSelectedId(sh.id)
    try {
      ;(e.target as Element).setPointerCapture(e.pointerId)
    } catch {
      /* pointer already gone — the drag still works while it stays inside */
    }
  }

  const onBoardPointerMove = (e: ReactPointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const p = pointToCm(e.clientX, e.clientY)
    if (!p) return
    setItems((cur) =>
      cur.map((it) => {
        if (it.id !== d.id) return it
        return { ...it, ...clampPos(snap10(p.x - d.dx), snap10(p.y - d.dy), d.fw, d.fh, room) }
      }),
    )
  }

  const onBoardPointerUp = () => {
    dragRef.current = null
  }

  const onBoardPointerDown = (e: ReactPointerEvent) => {
    if ((e.target as Element).getAttribute('data-bg') === '1') setSelectedId(null)
  }

  // ----- keyboard: arrows nudge, R rotates, Delete removes, Escape leaves -----
  const onItemKeyDown = (e: ReactKeyboardEvent, sh: ItemShape) => {
    const step = e.shiftKey ? 1 : GRID_STEP
    const key = e.key
    if (key === 'Escape') {
      setSelectedId(null)
      return
    }
    if (key === 'r' || key === 'R') {
      e.preventDefault()
      rotateItem(sh.id)
      return
    }
    if (key === 'Delete' || key === 'Backspace') {
      e.preventDefault()
      removeItem(sh.id)
      return
    }
    const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0
    const dy = key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0
    if (dx === 0 && dy === 0) return
    e.preventDefault()
    setItems((cur) =>
      cur.map((it) => {
        if (it.id !== sh.id) return it
        const rawX = it.x + dx
        const rawY = it.y + dy
        return { ...it, ...clampPos(e.shiftKey ? rawX : snap10(rawX), e.shiftKey ? rawY : snap10(rawY), sh.fw, sh.fh, room) }
      }),
    )
  }

  // ----- pieces: add, rotate, duplicate, delete -----
  const capToast = () => toast.error(`The ${MAX_ITEMS}-piece cap is full — remove something first`)

  const addItem = (def: FurnitureDef) => {
    if (items.length >= MAX_ITEMS) {
      capToast()
      return
    }
    const spot = findSpot(def, room, items)
    const item: PlanItem = { id: mkId(), defId: def.id, x: spot.x, y: spot.y, rotation: 0 }
    setItems((cur) => [...cur, item])
    setSelectedId(item.id)
  }

  const rotateItem = (id: string) => {
    setItems((cur) =>
      cur.map((it) => {
        if (it.id !== id) return it
        const def = LIB_BY_ID.get(it.defId)
        if (!def) return it
        const rotation = ((it.rotation + 90) % 360) as Rotation
        const before = footprintOf(def, it.rotation)
        const after = footprintOf(def, rotation)
        const pos = clampPos(snap10(it.x + before.fw / 2 - after.fw / 2), snap10(it.y + before.fh / 2 - after.fh / 2), after.fw, after.fh, room)
        return { ...it, rotation, ...pos }
      }),
    )
  }

  const duplicateItem = (id: string) => {
    if (items.length >= MAX_ITEMS) {
      capToast()
      return
    }
    const idx = items.findIndex((it) => it.id === id)
    const src = items[idx]
    const def = src ? LIB_BY_ID.get(src.defId) : undefined
    if (!src || !def) return
    const { fw, fh } = footprintOf(def, src.rotation)
    const copy: PlanItem = {
      id: mkId(),
      defId: src.defId,
      ...clampPos(snap10(src.x + 20), snap10(src.y + 20), fw, fh, room),
      rotation: src.rotation,
    }
    const next = [...items]
    next.splice(idx + 1, 0, copy)
    setItems(next)
    setSelectedId(copy.id)
  }

  const removeItem = (id: string) => {
    setItems((cur) => cur.filter((it) => it.id !== id))
    setSelectedId((cur) => (cur === id ? null : cur))
  }

  // ----- room inputs: the text is local, the truth is centimeters -----
  const applyRoom = (which: 'w' | 'h', text: string) => {
    if (which === 'w') setWText(text)
    else setHText(text)
    const n = Number(text)
    if (text.trim() === '' || !Number.isFinite(n) || n <= 0) return
    const cm = Math.max(MIN_ROOM_CM, Math.min(MAX_ROOM_CM, Math.round(unit === 'm' ? n * 100 : n * 30.48)))
    setRoom((r) => (which === 'w' ? { ...r, w: cm } : { ...r, h: cm }))
  }

  const blurRoom = (which: 'w' | 'h') => {
    if (which === 'w') setWText(cmToText(room.w, unit)); else setHText(cmToText(room.h, unit))
  }

  const switchUnit = (u: Unit) => {
    setUnit(u)
    setWText(cmToText(room.w, u))
    setHText(cmToText(room.h, u))
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setRoom(DEFAULT_ROOM)
    setItems([])
    setSelectedId(null)
    setWText(cmToText(DEFAULT_ROOM.w, unit)); setHText(cmToText(DEFAULT_ROOM.h, unit))
  }

  const loadSample = () => {
    const sample = samplePlan()
    setRoom(sample.room)
    setUnit(sample.unit)
    setItems(sample.items)
    setSelectedId(sample.items[0]?.id ?? null)
    setWText(cmToText(sample.room.w, sample.unit)); setHText(cmToText(sample.room.h, sample.unit))
  }

  // ----- exports: the same geometry the board drinks from -----
  const downloadSvg = () => {
    try {
      downloadBlob(new Blob([exportSvg], { type: 'image/svg+xml;charset=utf-8' }), 'floor-plan.svg')
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const downloadPng = () => {
    try {
      const canvas = document.createElement('canvas')
      if (!drawPlanCanvas(canvas, room, exportShapes, unit, exportTitle)) {
        toast.error('This browser blocked the canvas — try the SVG export')
        return
      }
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, 'floor-plan.png')
        else toast.error('Could not build the PNG: try the SVG export')
      }, 'image/png')
    } catch {
      toast.error('Could not build the PNG: try the SVG export')
    }
  }

  const copySvg = async () => {
    const ok = await copyWithFeedback(exportSvg)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const atCap = items.length >= MAX_ITEMS
  const overlapCount = pairs.length

  return (
    <div className="space-y-4">
      <style>{TOOL_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
            <Ruler className="size-4" aria-hidden="true" /> Load the sample studio
          </Button>
          {loaded && (
            <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
              {items.length} of {MAX_ITEMS} pieces &middot; {fmtArea(room, unit)}
            </p>
          )}
        </div>
        {loaded && items.length > 0 && (
          <TwoStepClear
            question="Delete every piece and the stored plan from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="floor-plan-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Clear everything
              </>
            }
          />
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          {/* The room */}
          <div className="rounded-xl border bg-card p-4" data-testid="floor-plan-room">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The room</p>
              <div className="flex overflow-hidden rounded-md border" role="group" aria-label="Measurement unit">
                {(['m', 'ft'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={unit === u}
                    aria-label={u === 'm' ? 'Show meters' : 'Show feet and inches'}
                    onClick={() => switchUnit(u)}
                    className={cn('min-h-11 px-3 text-xs sm:min-h-9', unit === u ? 'bg-primary text-primary-foreground' : 'bg-background text-muted-foreground hover:bg-muted')}
                  >
                    {u === 'm' ? 'meters' : 'feet'}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="fp-w">Width ({unit === 'm' ? 'm' : 'ft'})</Label>
                <Input
                  id="fp-w" inputMode="decimal" value={wText} className="mt-1.5 font-mono"
                  aria-describedby="fp-unit-note"
                  onChange={(e) => applyRoom('w', e.target.value)} onBlur={() => blurRoom('w')}
                />
              </div>
              <div>
                <Label htmlFor="fp-h">Depth ({unit === 'm' ? 'm' : 'ft'})</Label>
                <Input
                  id="fp-h" inputMode="decimal" value={hText} className="mt-1.5 font-mono"
                  aria-describedby="fp-unit-note"
                  onChange={(e) => applyRoom('h', e.target.value)} onBlur={() => blurRoom('h')}
                />
              </div>
            </div>
            <p id="fp-unit-note" className="mt-2 text-xs text-muted-foreground">
              {unit === 'ft'
                ? 'Feet take decimals; every label reads back in ft-in, and the math stays centimeters underneath.'
                : 'The grid is 10 cm and the room caps at 30 \u00d7 30 m.'}
            </p>
            <p className="mt-1 text-xs tabular-nums text-muted-foreground">
              Area {fmtArea(room, unit)} &middot; Perimeter {fmtPerimeter(room, unit)}
            </p>
          </div>

          {/* The board */}
          <div className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The plan</p>
              <p className={cn('text-xs tabular-nums', overlapCount > 0 ? 'font-medium text-amber-600' : 'text-muted-foreground')} aria-live="polite">
                {overlapCount > 0 ? `${overlapCount} overlapping ${overlapCount === 1 ? 'pair' : 'pairs'}` : 'No overlaps'}
              </p>
            </div>
            <div ref={wrapRef} id={BOARD_ROOT} className="mt-3 flex h-[24rem] items-center justify-center overflow-hidden rounded-xl bg-muted/40 p-3 sm:h-[30rem]">
              <svg
                ref={svgRef} viewBox={`0 0 ${room.w} ${room.h}`} width={dispW} height={dispH}
                role="group" data-testid="floor-plan-board"
                aria-label={`Floor plan board, ${fmtCm(room.w, unit)} wide by ${fmtCm(room.h, unit)} deep`}
                onPointerDown={onBoardPointerDown} onPointerMove={onBoardPointerMove}
                onPointerUp={onBoardPointerUp} onPointerCancel={onBoardPointerUp}
                onKeyDown={(e) => { if (e.key === 'Escape') setSelectedId(null) }}
                className="block rounded-md"
                style={{ background: '#ffffff', boxShadow: '0 1px 2px rgba(33,26,18,0.08)' }}
              >
                <rect data-bg="1" x={0} y={0} width={room.w} height={room.h} fill="#ffffff" />
                <PlanGrid w={room.w} h={room.h} />
                {shapes.map((sh) => {
                  const isSel = sh.id === selectedId
                  return (
                    <g
                      key={sh.id} role="button" tabIndex={0} data-testid={`floor-plan-item-${sh.id}`}
                      aria-label={`${sh.def.name}, ${fmtPair(sh.fw, sh.fh, unit)} footprint, x ${fmtCm(sh.x, unit)}, y ${fmtCm(sh.y, unit)}, rotated ${sh.rotation} degrees`}
                      transform={`translate(${n2(sh.cx)} ${n2(sh.cy)}) rotate(${sh.rotation})`}
                      onPointerDown={(e) => onItemPointerDown(e, sh)} onKeyDown={(e) => onItemKeyDown(e, sh)}
                    >
                      <title>{`${sh.def.name} \u00b7 ${sh.def.w} \u00d7 ${sh.def.d} cm`}</title>
                      <rect
                        className="fp-item-body" x={-sh.def.w / 2} y={-sh.def.d / 2} width={sh.def.w} height={sh.def.d}
                        rx={Math.min(6, sh.def.d / 4)} strokeWidth={isSel ? 2.4 / scale : 1.2 / scale}
                        fill={sh.overlap ? PLAN_OVERLAP_FILL : isSel ? PLAN_SELECT_FILL : PLAN_FILL}
                        stroke={sh.overlap ? PLAN_OVERLAP_STROKE : isSel ? PLAN_SELECT : PLAN_INK}
                      />
                      {sh.def.id === 'door' && (
                        <>
                          <line x1={-sh.def.w / 2} y1={sh.def.d / 2} x2={-sh.def.w / 2} y2={sh.def.d / 2 + sh.def.w} stroke={PLAN_MUTED} strokeWidth={1 / scale} />
                          <path d={`M ${-sh.def.w / 2} ${sh.def.d / 2 + sh.def.w} A ${sh.def.w} ${sh.def.w} 0 0 0 ${sh.def.w / 2} ${sh.def.d / 2}`} fill="none" stroke={PLAN_MUTED} strokeWidth={1 / scale} />
                        </>
                      )}
                      {sh.def.id === 'window' && (
                        <line x1={-sh.def.w / 2} y1={0} x2={sh.def.w / 2} y2={0} stroke={PLAN_INK} strokeWidth={1 / scale} />
                      )}
                      {sh.label && (
                        <text
                          transform={`rotate(${sh.labelRot - sh.rotation})`} textAnchor="middle" dominantBaseline="central"
                          fontSize={n2(sh.labelSize)} fill={sh.def.fixture ? PLAN_MUTED : PLAN_INK}
                        >
                          {sh.label}
                        </text>
                      )}
                    </g>
                  )
                })}
                <rect x={0} y={0} width={room.w} height={room.h} fill="none" stroke={PLAN_INK} strokeWidth={wallCm(room)} pointerEvents="none" />
              </svg>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MousePointer2 className="size-3.5 shrink-0" aria-hidden="true" />
              Drag a piece to move it on the 10 cm grid; arrows nudge (Shift for 1 cm), R rotates, Delete removes.
            </p>
            {selected && selectedDef && selectedFoot ? (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                <span className="font-medium">{selectedDef.name}</span>
                <span className="tabular-nums">
                  {fmtPair(selectedFoot.fw, selectedFoot.fh, unit)}
                  {selected.rotation !== 0 ? ' (rotated)' : ''}
                </span>
                <span className="tabular-nums">x {fmtCm(selected.x, unit)} &middot; y {fmtCm(selected.y, unit)}</span>
                <span className="tabular-nums">rot {selected.rotation}&deg;</span>
                {(selectedFoot.fw > room.w || selectedFoot.fh > room.h) && (
                  <span className="font-medium text-amber-600">Bigger than the room</span>
                )}
                <span className="ml-auto flex items-center gap-0.5">
                  <IconBtn label={`Rotate ${selectedDef.name} 90 degrees`} icon={<RotateCw className="size-4" aria-hidden="true" />} onClick={() => rotateItem(selected.id)} />
                  <IconBtn label={`Duplicate ${selectedDef.name}`} icon={<Copy className="size-4" aria-hidden="true" />} disabled={atCap} onClick={() => duplicateItem(selected.id)} />
                  <IconBtn label={`Delete ${selectedDef.name}`} icon={<Trash2 className="size-4" aria-hidden="true" />} onClick={() => removeItem(selected.id)} />
                  <IconBtn label="Deselect" icon={<X className="size-4" aria-hidden="true" />} onClick={() => setSelectedId(null)} />
                </span>
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                Select a piece on the board for its live readout, or add one from the library.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {/* The library */}
          <div className="rounded-xl border bg-card p-4" data-testid="floor-plan-library">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The library</p>
              <p className="text-xs tabular-nums text-muted-foreground">{items.length} of {MAX_ITEMS}</p>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Plus className="size-3.5 shrink-0" aria-hidden="true" />
              Click a piece to add it at the first free 10 cm spot; drag it anywhere after. Real standard dimensions, in cm.
            </p>
            <div className="fp-scroll mt-3 max-h-96 space-y-3 overflow-y-auto pr-1">
              {CATEGORY_ORDER.map((cat) => (
                <div key={cat.key}>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{cat.label}</p>
                  <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                    {LIBRARY.filter((d) => d.cat === cat.key).map((def) => (
                      <button
                        key={def.id} type="button" onClick={() => addItem(def)} disabled={atCap}
                        aria-label={`Add ${def.name}, ${def.w} by ${def.d} centimeters`}
                        className="flex min-h-11 items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-2 text-left text-xs hover:border-primary/60 hover:bg-primary/5 disabled:opacity-50 sm:min-h-9"
                      >
                        <span className="truncate font-medium">{def.name}</span>
                        <span className="shrink-0 font-mono tabular-nums text-muted-foreground">{def.w} &times; {def.d}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {atCap && (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_ITEMS} pieces is the cap; a plan that full wants a bigger room anyway.
              </p>
            )}
          </div>

          {/* On the plan */}
          <div className="rounded-xl border bg-card p-4" data-testid="floor-plan-items">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">On the plan</p>
              <p className="text-xs tabular-nums text-muted-foreground">{items.length} of {MAX_ITEMS}</p>
            </div>
            {items.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Nothing placed yet. Add a piece from the library, or load the sample studio to see the shape.
              </p>
            ) : (
              <div className="fp-scroll mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {items.map((it, i) => {
                  const def = LIB_BY_ID.get(it.defId)
                  if (!def) return null
                  const sel = it.id === selectedId
                  return (
                    <div key={it.id} className={cn('flex items-center gap-1.5 rounded-lg border p-2', sel ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <button
                        type="button" className="min-w-0 flex-1 rounded-md text-left"
                        onClick={() => setSelectedId(it.id)} aria-current={sel ? 'true' : undefined}
                        aria-label={`Select ${def.name}, piece ${i + 1}`}
                      >
                        <span className="block truncate text-sm">{def.name}</span>
                        <span className="block text-[10px] tabular-nums text-muted-foreground">
                          x {fmtCm(it.x, unit)} &middot; y {fmtCm(it.y, unit)} &middot; {it.rotation}&deg;
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <IconBtn label={`Rotate ${def.name} 90 degrees`} icon={<RotateCw className="size-4" aria-hidden="true" />} onClick={() => rotateItem(it.id)} />
                        <IconBtn label={`Duplicate ${def.name}`} icon={<Copy className="size-4" aria-hidden="true" />} disabled={atCap} onClick={() => duplicateItem(it.id)} />
                        <IconBtn label={`Delete ${def.name}`} icon={<Trash2 className="size-4" aria-hidden="true" />} onClick={() => removeItem(it.id)} />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* The export */}
          <div className="rounded-xl border bg-card p-4" data-testid="floor-plan-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadSvg}>
                <Download className="size-4" aria-hidden="true" /> Download SVG
              </Button>
              <Button type="button" variant="outline" onClick={downloadPng}>
                <Download className="size-4" aria-hidden="true" /> Download PNG
              </Button>
              <Button type="button" variant="outline" onClick={copySvg} aria-label="Copy the SVG markup">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy SVG'}
              </Button>
              <Button type="button" variant="outline" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One geometry, three files: the SVG is true to scale (1 unit = 1 cm) with wall dimensions, furniture labels and
              a scale bar in the corner; the PNG draws the same shapes with the canvas at 2x; and print lays the same
              drawing through the browser&rsquo;s own dialog for the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_ITEMS} pieces on a plan, a room capped at 30 &times; 30 m with a 10 cm snap, and feet
        converted to the nearest inch for labels while the math stays centimeters. Shrinking the room under a piece leaves
        it sticking out rather than deleting your furniture; door and window strips mount in walls and rugs live under
        things, so neither raises the overlap flag. The plan persists under {STORAGE_KEY} in this browser only &mdash; one
        browser, no account, no sync &mdash; and the exports are planning drawings, not construction documents. The
        neighbors are named: Wireframe Studio draws UI screens, Schema Studio draws databases, Poster Studio draws print
        art, and Overlap Check tests list overlaps &mdash; this one draws the room, in meters.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the plan is drawn, measured and exported locally, and the only thing stored is the plan itself in this browser under one localStorage key." />

      {/* Print-only: the same to-scale drawing the SVG export writes. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        <div dangerouslySetInnerHTML={{ __html: exportSvg }} />
      </div>
    </div>
  )
}
