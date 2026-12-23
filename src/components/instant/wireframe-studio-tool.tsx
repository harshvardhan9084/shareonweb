'use client'

// Wireframe Studio — lo-fi UI wireframes from a stencil palette on a snapped
// 8 px grid: twelve grayscale stencils (browser frame, nav bar, heading and
// paragraph lines, buttons, inputs, image boxes, cards, list rows, avatar,
// footer bar, spacer) placed by click or drag, moved by drag, resized from the
// bottom-right corner, with duplicate, remove and a fifty-step undo. Up to
// eight frames live as tabs on one board, and both exports come from ONE
// geometry model: the live SVG view maps the same primitive list that
// primToSvg serializes and drawPrims rasterizes, so the screen cannot drift
// from the files. Grayscale is the discipline; a single accent marks the
// selection in the editor only. Storage is this browser only, under one
// localStorage key; nothing uploads. Derived, not duplicated: Flowchart Maker
// models logic shapes, the live Canvas room draws together, this one sketches
// the screens before the build.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Download, FileImage, MousePointer2, PenTool, Plus, Trash2, Undo2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

type Pt = { x: number; y: number }
type Rect = { x: number; y: number; w: number; h: number }

type StencilKind =
  | 'browser'
  | 'navbar'
  | 'heading'
  | 'paragraph'
  | 'input'
  | 'button'
  | 'image'
  | 'card'
  | 'listrow'
  | 'avatar'
  | 'footer'
  | 'spacer'

interface WShape {
  id: string
  kind: StencilKind
  /** Logical units on the 800 × 600 frame; placement snaps to the 8 px grid. */
  x: number
  y: number
  w: number
  h: number
}

interface WFrame {
  id: string
  name: string
  shapes: WShape[]
}

interface WBoard {
  frames: WFrame[]
}

/**
 * One geometry model, two serializers: stencilPrims turns a kind plus a rect
 * into this flat primitive list; the live view maps it to React elements,
 * primToSvg serializes it to SVG strings and drawPrims rasterizes it onto a
 * canvas for the PNG. Two export serializers over one model, so the exports
 * cannot drift from the screen, because there is nothing else to drift from.
 */
type Prim =
  | { op: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill?: string; stroke?: string; sw?: number; dash?: string }
  | { op: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; sw?: number; dash?: string }
  | { op: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number }
  | { op: 'text'; x: number; y: number; str: string; size?: number; weight?: number; anchor?: 'start' | 'middle' | 'end'; fill?: string }

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-wireframe-v1'
const BOARD_W = 800
const BOARD_H = 600
const GRID = 8
const MAX_FRAMES = 8
const MAX_UNDO = 50

// Grayscale on purpose: a wireframe should read as structure, not as a styled
// page. The single accent below marks the selection outline, the resize
// handle and the placement ghost in the EDITOR ONLY; it never reaches an
// export, which is grayscale ink all the way down.
const INK = {
  stroke: '#525252',
  soft: '#a3a3a3',
  mid: '#d4d4d4',
  light: '#e5e5e5',
  faint: '#f5f5f5',
  bar: '#737373',
  dark: '#404040',
  label: '#171717',
  accent: '#d97706',
} as const

const FONT_STACK = 'ui-sans-serif, system-ui, sans-serif'

/** Every stencil with its default size and its named minimum. */
const STENCILS: Record<StencilKind, { label: string; defW: number; defH: number; minW: number; minH: number }> = {
  browser: { label: 'Browser frame', defW: 480, defH: 360, minW: 120, minH: 96 },
  navbar: { label: 'Nav bar', defW: 320, defH: 40, minW: 64, minH: 24 },
  heading: { label: 'Heading lines', defW: 240, defH: 40, minW: 64, minH: 24 },
  paragraph: { label: 'Paragraph lines', defW: 240, defH: 64, minW: 64, minH: 32 },
  input: { label: 'Input field', defW: 176, defH: 32, minW: 48, minH: 24 },
  button: { label: 'Button', defW: 112, defH: 32, minW: 48, minH: 24 },
  image: { label: 'Image box', defW: 160, defH: 120, minW: 48, minH: 48 },
  card: { label: 'Card', defW: 176, defH: 144, minW: 80, minH: 80 },
  listrow: { label: 'List row', defW: 240, defH: 40, minW: 64, minH: 24 },
  avatar: { label: 'Avatar', defW: 48, defH: 48, minW: 24, minH: 24 },
  footer: { label: 'Footer bar', defW: 320, defH: 40, minW: 64, minH: 24 },
  spacer: { label: 'Spacer', defW: 160, defH: 24, minW: 16, minH: 8 },
}

const PALETTE_ORDER: readonly StencilKind[] = [
  'browser',
  'navbar',
  'heading',
  'paragraph',
  'input',
  'button',
  'image',
  'card',
  'listrow',
  'avatar',
  'footer',
  'spacer',
]

// Export sheet layout: every frame stacks vertically, its label printed above.
const EXPORT_MARGIN = 24
const EXPORT_LABEL_ZONE = 26
const EXPORT_FRAME_GAP = 44

// ---------- helpers ----------

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function snap(v: number): number {
  return Math.round(v / GRID) * GRID
}

function mkId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Where an armed stencil lands: centered on the pointer, snapped, clamped
 *  inside the frame. Both the click-to-place and the ghost preview use this,
 *  so what you aim at is what appears. */
function placeRect(kind: StencilKind, px: number, py: number): Rect {
  const st = STENCILS[kind]
  return {
    x: clamp(snap(px - st.defW / 2), 0, BOARD_W - st.defW),
    y: clamp(snap(py - st.defH / 2), 0, BOARD_H - st.defH),
    w: st.defW,
    h: st.defH,
  }
}

// ---------- the geometry model (stencil renderers) ----------

/** The twelve stencils, each drawn from nothing but its rect, in grayscale.
 *  Every stencil renderer below feeds the screen, the SVG and the PNG alike. */
function stencilPrims(kind: StencilKind, r: Rect): Prim[] {
  const out: Prim[] = []
  const right = r.x + r.w
  const bottom = r.y + r.h
  switch (kind) {
    case 'browser': {
      const chrome = Math.min(24, Math.max(12, Math.round(r.h * 0.12)))
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: '#ffffff', stroke: INK.stroke })
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: chrome, fill: INK.light, stroke: INK.stroke, sw: 1 })
      for (let i = 0; i < 3; i++) {
        out.push({ op: 'circle', cx: r.x + 12 + i * 12, cy: r.y + chrome / 2, r: 3.5, fill: INK.mid, stroke: INK.soft, sw: 0.75 })
      }
      out.push({ op: 'line', x1: r.x, y1: r.y + chrome, x2: right, y2: r.y + chrome, stroke: INK.stroke, sw: 1 })
      break
    }
    case 'navbar': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: INK.faint, stroke: INK.stroke })
      const bw = Math.min(32, Math.round(r.w * 0.12))
      for (let i = 0; i < 3; i++) {
        const bx = r.x + 12 + i * (bw + 12)
        if (bw >= 8 && bx + bw < right - 48) {
          out.push({ op: 'rect', x: bx, y: Math.round(r.y + r.h / 2 - 3), w: bw, h: 6, fill: INK.soft })
        }
      }
      const pw = Math.min(56, Math.round(r.w * 0.18))
      const px = right - 12 - pw
      if (pw >= 12 && px > r.x + 48) {
        out.push({ op: 'rect', x: px, y: Math.round(r.y + r.h / 2 - 8), w: pw, h: 16, rx: 4, fill: '#ffffff', stroke: INK.soft, sw: 1 })
      }
      break
    }
    case 'heading': {
      const bh = Math.max(4, Math.round(r.h * 0.3))
      const gap = Math.max(4, Math.round(r.h * 0.15))
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: bh, fill: INK.dark })
      if (r.y + bh + gap + bh <= bottom) {
        out.push({ op: 'rect', x: r.x, y: r.y + bh + gap, w: Math.round(r.w * 0.6), h: bh, fill: INK.dark })
      }
      break
    }
    case 'paragraph': {
      const n = Math.max(2, Math.floor(r.h / 16))
      const pitch = r.h / n
      for (let i = 0; i < n; i++) {
        const lw = i === n - 1 ? Math.round(r.w * 0.65) : r.w
        out.push({ op: 'rect', x: r.x, y: Math.round(r.y + i * pitch), w: lw, h: 4, fill: INK.soft })
      }
      break
    }
    case 'input': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: '#ffffff', stroke: INK.stroke })
      out.push({ op: 'rect', x: r.x + 10, y: Math.round(r.y + r.h / 2 - 3), w: Math.min(56, Math.round(r.w * 0.4)), h: 6, fill: INK.mid })
      break
    }
    case 'button': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, rx: Math.min(6, r.h / 4), fill: '#ffffff', stroke: INK.stroke })
      out.push({ op: 'rect', x: Math.round(r.x + r.w * 0.25), y: Math.round(r.y + r.h / 2 - 3), w: Math.round(r.w * 0.5), h: 6, fill: INK.bar })
      break
    }
    case 'image': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: INK.faint, stroke: INK.stroke })
      out.push({ op: 'line', x1: r.x, y1: r.y, x2: right, y2: bottom, stroke: INK.soft, sw: 1 })
      out.push({ op: 'line', x1: right, y1: r.y, x2: r.x, y2: bottom, stroke: INK.soft, sw: 1 })
      break
    }
    case 'card': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: '#ffffff', stroke: INK.stroke })
      const pad = Math.min(10, Math.round(r.w * 0.08))
      const ih = Math.round(r.h * 0.45)
      if (ih >= 16 && r.w - pad * 2 >= 16) {
        const ix = r.x + pad
        const iy = r.y + pad
        const iw = r.w - pad * 2
        out.push({ op: 'rect', x: ix, y: iy, w: iw, h: ih, fill: INK.faint, stroke: INK.soft, sw: 1 })
        out.push({ op: 'line', x1: ix, y1: iy, x2: ix + iw, y2: iy + ih, stroke: INK.soft, sw: 1 })
        out.push({ op: 'line', x1: ix + iw, y1: iy, x2: ix, y2: iy + ih, stroke: INK.soft, sw: 1 })
        const l1y = iy + ih + Math.round(r.h * 0.12)
        if (l1y + 10 < bottom - pad) {
          out.push({ op: 'rect', x: ix, y: l1y, w: iw, h: 4, fill: INK.soft })
          const l2y = l1y + 9
          if (l2y + 4 < bottom - pad) {
            out.push({ op: 'rect', x: ix, y: l2y, w: Math.round(iw * 0.6), h: 4, fill: INK.mid })
          }
        }
      }
      break
    }
    case 'listrow': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: '#ffffff', stroke: INK.stroke })
      const cr = Math.max(4, Math.min(14, Math.round(r.h * 0.32)))
      out.push({ op: 'circle', cx: r.x + 8 + cr, cy: r.y + r.h / 2, r: cr, fill: INK.light, stroke: INK.soft, sw: 1 })
      const bx = r.x + 8 + cr * 2 + 8
      if (bx + 20 < right) {
        out.push({ op: 'rect', x: bx, y: Math.round(r.y + r.h / 2 - 8), w: Math.max(12, Math.min(140, r.w * 0.4, right - bx - 8)), h: 5, fill: INK.bar })
        out.push({ op: 'rect', x: bx, y: Math.round(r.y + r.h / 2 + 3), w: Math.max(8, Math.min(90, r.w * 0.25, right - bx - 8)), h: 4, fill: INK.soft })
      }
      break
    }
    case 'avatar': {
      out.push({ op: 'circle', cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: Math.min(r.w, r.h) / 2, fill: INK.light, stroke: INK.stroke })
      break
    }
    case 'footer': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, fill: INK.light, stroke: INK.stroke, sw: 1 })
      out.push({ op: 'rect', x: Math.round(r.x + r.w * 0.35), y: Math.round(r.y + r.h / 2 - 3), w: Math.max(16, Math.round(r.w * 0.3)), h: 6, fill: INK.soft })
      break
    }
    case 'spacer': {
      out.push({ op: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, stroke: INK.soft, dash: '6 4' })
      break
    }
  }
  return out
}

// ---------- storage ----------

function isStencilKind(v: unknown): v is StencilKind {
  return (
    v === 'browser' ||
    v === 'navbar' ||
    v === 'heading' ||
    v === 'paragraph' ||
    v === 'input' ||
    v === 'button' ||
    v === 'image' ||
    v === 'card' ||
    v === 'listrow' ||
    v === 'avatar' ||
    v === 'footer' ||
    v === 'spacer'
  )
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/** Read one stored shape back; anything malformed is dropped, not crashed on. */
function normalizeShape(raw: unknown): WShape | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  if (!isStencilKind(o.kind)) return null
  const x = num(o.x)
  const y = num(o.y)
  const w = num(o.w)
  const h = num(o.h)
  if (x === null || y === null || w === null || h === null) return null
  const st = STENCILS[o.kind]
  const cw = clamp(w, st.minW, BOARD_W)
  const ch = clamp(h, st.minH, BOARD_H)
  return {
    id: typeof o.id === 'string' && o.id !== '' ? o.id : mkId(),
    kind: o.kind,
    w: cw,
    h: ch,
    x: clamp(x, 0, BOARD_W - cw),
    y: clamp(y, 0, BOARD_H - ch),
  }
}

function normalizeFrame(raw: unknown, index: number): WFrame | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  const name = typeof o.name === 'string' && o.name.trim() !== '' ? o.name.trim().slice(0, 40) : `Frame ${index + 1}`
  const shapes = (Array.isArray(o.shapes) ? o.shapes : []).map(normalizeShape).filter((s): s is WShape => s !== null)
  return { id: typeof o.id === 'string' && o.id !== '' ? o.id : mkId(), name, shapes }
}

/** The key's whole contents, validated; a corrupt or half-written key never
 *  becomes a broken board. */
function loadBoard(): WBoard | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const framesRaw = (parsed as Record<string, unknown>).frames
    if (!Array.isArray(framesRaw)) return null
    const frames = framesRaw
      .slice(0, MAX_FRAMES)
      .map(normalizeFrame)
      .filter((f): f is WFrame => f !== null)
    if (frames.length === 0) return null
    return { frames }
  } catch {
    return null
  }
}

// ---------- the sample board ----------

// A three-frame flow, laid out on the 8 px grid, that exercises most of the
// palette: the browser frames carry the nav bars, footers and content, the
// sign-in frame shows the input and button stencils, settings shows list rows.
function sampleBoard(): WBoard {
  return {
    frames: [
      {
        id: 'wf-f1',
        name: 'Home',
        shapes: [
          { id: 'wf-s1', kind: 'browser', x: 40, y: 48, w: 720, h: 520 },
          { id: 'wf-s2', kind: 'navbar', x: 40, y: 72, w: 720, h: 40 },
          { id: 'wf-s3', kind: 'heading', x: 72, y: 136, w: 320, h: 40 },
          { id: 'wf-s4', kind: 'paragraph', x: 72, y: 192, w: 360, h: 64 },
          { id: 'wf-s5', kind: 'image', x: 472, y: 136, w: 240, h: 168 },
          { id: 'wf-s6', kind: 'button', x: 72, y: 280, w: 112, h: 32 },
          { id: 'wf-s7', kind: 'card', x: 72, y: 344, w: 200, h: 152 },
          { id: 'wf-s8', kind: 'card', x: 296, y: 344, w: 200, h: 152 },
          { id: 'wf-s9', kind: 'card', x: 520, y: 344, w: 200, h: 152 },
          { id: 'wf-s10', kind: 'footer', x: 40, y: 520, w: 720, h: 40 },
        ],
      },
      {
        id: 'wf-f2',
        name: 'Sign in',
        shapes: [
          { id: 'wf-s11', kind: 'browser', x: 140, y: 48, w: 520, h: 504 },
          { id: 'wf-s12', kind: 'navbar', x: 140, y: 72, w: 520, h: 32 },
          { id: 'wf-s13', kind: 'heading', x: 216, y: 136, w: 208, h: 40 },
          { id: 'wf-s14', kind: 'input', x: 216, y: 208, w: 368, h: 40 },
          { id: 'wf-s15', kind: 'input', x: 216, y: 272, w: 368, h: 40 },
          { id: 'wf-s16', kind: 'button', x: 216, y: 344, w: 368, h: 40 },
          { id: 'wf-s17', kind: 'footer', x: 140, y: 488, w: 520, h: 32 },
        ],
      },
      {
        id: 'wf-f3',
        name: 'Settings',
        shapes: [
          { id: 'wf-s18', kind: 'browser', x: 80, y: 48, w: 640, h: 504 },
          { id: 'wf-s19', kind: 'navbar', x: 80, y: 72, w: 640, h: 32 },
          { id: 'wf-s20', kind: 'listrow', x: 112, y: 136, w: 560, h: 40 },
          { id: 'wf-s21', kind: 'listrow', x: 112, y: 184, w: 560, h: 40 },
          { id: 'wf-s22', kind: 'listrow', x: 112, y: 232, w: 560, h: 40 },
          { id: 'wf-s23', kind: 'listrow', x: 112, y: 280, w: 560, h: 40 },
          { id: 'wf-s24', kind: 'button', x: 112, y: 352, w: 112, h: 32 },
          { id: 'wf-s25', kind: 'footer', x: 80, y: 488, w: 640, h: 32 },
        ],
      },
    ],
  }
}

const EMPTY_BOARD: WBoard = {
  frames: [{ id: 'wf-frame-1', name: 'Frame 1', shapes: [] }],
}

// ---------- export serializers ----------

/**
 * The whole board as flat primitives: each frame stacked vertically, its
 * label printed above it. This is the one function both serializers consume,
 * so the SVG and the PNG draw the exact same geometry.
 */
function buildBoardPrims(board: WBoard): { prims: Prim[]; width: number; height: number } {
  const prims: Prim[] = []
  let y = EXPORT_MARGIN
  for (const f of board.frames) {
    prims.push({ op: 'text', x: EXPORT_MARGIN, y: y + 14, str: f.name, size: 15, weight: 700, anchor: 'start', fill: INK.label })
    const top = y + EXPORT_LABEL_ZONE
    prims.push({ op: 'rect', x: EXPORT_MARGIN, y: top, w: BOARD_W, h: BOARD_H, fill: '#ffffff', stroke: INK.mid, sw: 1, dash: '8 6' })
    for (const s of f.shapes) {
      for (const p of stencilPrims(s.kind, { x: s.x + EXPORT_MARGIN, y: s.y + top, w: s.w, h: s.h })) prims.push(p)
    }
    y = top + BOARD_H + EXPORT_FRAME_GAP
  }
  return { prims, width: EXPORT_MARGIN * 2 + BOARD_W, height: y - EXPORT_FRAME_GAP + EXPORT_MARGIN }
}

function numStr(v: number): string {
  return String(Math.round(v * 100) / 100)
}

/** Serializer one: primitives to an SVG string (rect, line, circle, text). */
function primToSvg(p: Prim): string {
  switch (p.op) {
    case 'rect': {
      let s = `<rect x="${numStr(p.x)}" y="${numStr(p.y)}" width="${numStr(p.w)}" height="${numStr(p.h)}"`
      if (p.rx) s += ` rx="${numStr(p.rx)}"`
      s += p.fill ? ` fill="${p.fill}"` : ' fill="none"'
      if (p.stroke) s += ` stroke="${p.stroke}" stroke-width="${numStr(p.sw ?? 1.5)}"`
      if (p.dash) s += ` stroke-dasharray="${p.dash}"`
      return s + '/>'
    }
    case 'line': {
      let s = `<line x1="${numStr(p.x1)}" y1="${numStr(p.y1)}" x2="${numStr(p.x2)}" y2="${numStr(p.y2)}"`
      s += ` stroke="${p.stroke}" stroke-width="${numStr(p.sw ?? 1.5)}"`
      if (p.dash) s += ` stroke-dasharray="${p.dash}"`
      return s + '/>'
    }
    case 'circle': {
      let s = `<circle cx="${numStr(p.cx)}" cy="${numStr(p.cy)}" r="${numStr(p.r)}"`
      s += p.fill ? ` fill="${p.fill}"` : ' fill="none"'
      if (p.stroke) s += ` stroke="${p.stroke}" stroke-width="${numStr(p.sw ?? 1.5)}"`
      return s + '/>'
    }
    case 'text': {
      const anchor = p.anchor ?? 'start'
      return (
        `<text x="${numStr(p.x)}" y="${numStr(p.y)}" font-size="${p.size ?? 13}" font-weight="${p.weight ?? 400}"` +
        ` text-anchor="${anchor}" fill="${p.fill ?? INK.stroke}" font-family="${FONT_STACK}">${escapeXml(p.str)}</text>`
      )
    }
  }
}

function traceRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rx: number): void {
  const r = Math.min(rx, w / 2, h / 2)
  ctx.beginPath()
  if (r > 0) {
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  } else {
    ctx.rect(x, y, w, h)
  }
}

/** Serializer two: the SAME primitive list rasterized onto a canvas, at
 *  whatever scale the export wants (2x). */
function drawPrims(ctx: CanvasRenderingContext2D, prims: Prim[]): void {
  for (const p of prims) {
    // Only rect and line carry a dash in this model.
    const dash = p.op === 'rect' || p.op === 'line' ? p.dash : undefined
    ctx.setLineDash(dash ? dash.split(' ').map(Number) : [])
    switch (p.op) {
      case 'rect': {
        traceRectPath(ctx, p.x, p.y, p.w, p.h, p.rx ?? 0)
        if (p.fill) {
          ctx.fillStyle = p.fill
          ctx.fill()
        }
        if (p.stroke) {
          ctx.strokeStyle = p.stroke
          ctx.lineWidth = p.sw ?? 1.5
          ctx.stroke()
        }
        break
      }
      case 'line': {
        ctx.beginPath()
        ctx.moveTo(p.x1, p.y1)
        ctx.lineTo(p.x2, p.y2)
        ctx.strokeStyle = p.stroke
        ctx.lineWidth = p.sw ?? 1.5
        ctx.stroke()
        break
      }
      case 'circle': {
        ctx.beginPath()
        ctx.arc(p.cx, p.cy, Math.max(0, p.r), 0, Math.PI * 2)
        if (p.fill) {
          ctx.fillStyle = p.fill
          ctx.fill()
        }
        if (p.stroke) {
          ctx.strokeStyle = p.stroke
          ctx.lineWidth = p.sw ?? 1.5
          ctx.stroke()
        }
        break
      }
      case 'text': {
        ctx.fillStyle = p.fill ?? INK.stroke
        ctx.font = `${p.weight ?? 400} ${p.size ?? 13}px ${FONT_STACK}`
        ctx.textAlign = p.anchor === 'middle' ? 'center' : p.anchor === 'end' ? 'right' : 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(p.str, p.x, p.y)
        break
      }
    }
  }
  ctx.setLineDash([])
}

// ---------- small components ----------

/** One primitive as a live SVG element; the editor's third consumer of the
 *  geometry model (the palette chips use it too). */
function PrimView({ p }: { p: Prim }) {
  switch (p.op) {
    case 'rect':
      return (
        <rect
          x={p.x}
          y={p.y}
          width={p.w}
          height={p.h}
          rx={p.rx}
          fill={p.fill ?? 'none'}
          stroke={p.stroke}
          strokeWidth={p.sw ?? 1.5}
          strokeDasharray={p.dash}
        />
      )
    case 'line':
      return (
        <line
          x1={p.x1}
          y1={p.y1}
          x2={p.x2}
          y2={p.y2}
          stroke={p.stroke}
          strokeWidth={p.sw ?? 1.5}
          strokeDasharray={p.dash}
        />
      )
    case 'circle':
      return <circle cx={p.cx} cy={p.cy} r={p.r} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.sw ?? 1.5} />
    case 'text':
      return (
        <text
          x={p.x}
          y={p.y}
          fontSize={p.size ?? 13}
          fontWeight={p.weight ?? 400}
          textAnchor={p.anchor ?? 'start'}
          fill={p.fill ?? INK.stroke}
          fontFamily={FONT_STACK}
        >
          {p.str}
        </text>
      )
  }
}

// ---------- the tool ----------

export function WireframeStudioTool() {
  const [board, setBoard] = useState<WBoard>(EMPTY_BOARD)
  const [activeFrameId, setActiveFrameId] = useState<string>(EMPTY_BOARD.frames[0].id)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  /** Armed placement: a kind plus (while the pointer is over the board) the
   *  ghost rect it would land at. */
  const [placing, setPlacing] = useState<{ kind: StencilKind; pos: Rect | null } | null>(null)
  const [frameNameDraft, setFrameNameDraft] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [undoLen, setUndoLen] = useState(0)

  const svgRef = useRef<SVGSVGElement | null>(null)
  const undoStackRef = useRef<WBoard[]>([])
  // Set at drag start, pushed to the undo stack on pointer-up only if the
  // drag actually moved something (one undo step per gesture, not per frame).
  const preDragRef = useRef<WBoard | null>(null)
  const moveRef = useRef<{ id: string; startPt: Pt; orig: { x: number; y: number } } | null>(null)
  const resizeRef = useRef<{ id: string; startPt: Pt; orig: { w: number; h: number } } | null>(null)
  const chipDragRef = useRef<StencilKind | null>(null)
  const suppressClickRef = useRef(false)
  // The wipe's skip-one-round pattern (the bio page's): after Clear everything
  // the key stays dead until the next real change.
  const skipSaveRef = useRef(false)

  const boardRef = useRef(board)
  const selectedRef = useRef(selectedId)
  const loadedRef = useRef(false)

  useEffect(() => {
    boardRef.current = board
  }, [board])
  useEffect(() => {
    selectedRef.current = selectedId
  }, [selectedId])

  // Save on change (the shape list, serialized). Drag frames save too: the
  // payload is small and correctness beats pointer-move micro-optimization.
  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ frames: board.frames }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [board, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical. An empty key loads the sample.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadBoard()
      const b = stored ?? sampleBoard()
      setBoard(b)
      setActiveFrameId(b.frames[0].id)
      loadedRef.current = true
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const pushUndo = useCallback((snapshot: WBoard) => {
    undoStackRef.current = [...undoStackRef.current.slice(-(MAX_UNDO - 1)), snapshot]
    setUndoLen(undoStackRef.current.length)
  }, [])

  const undo = useCallback(() => {
    const last = undoStackRef.current.pop()
    setUndoLen(undoStackRef.current.length)
    if (!last) return
    setBoard(last)
    setSelectedId(null)
    setPlacing(null)
  }, [])

  const deleteSelected = useCallback(() => {
    const sel = selectedRef.current
    if (!sel || !loadedRef.current) return
    const b = boardRef.current
    if (!b.frames.some((f) => f.shapes.some((s) => s.id === sel))) return
    pushUndo(b)
    setBoard({ frames: b.frames.map((f) => ({ ...f, shapes: f.shapes.filter((s) => s.id !== sel) })) })
    setSelectedId(null)
  }, [pushUndo])

  // Document-level keys: Escape, Delete/Backspace and Ctrl+Z / Cmd+Z. The
  // Delete and undo paths refuse to fire while the focus is in a field (the
  // guard reads event.target), so typing is never eaten by the board.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target
      const typing = t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
        if (typing) return
        e.preventDefault()
        undo()
        return
      }
      if (e.key === 'Escape') {
        setPlacing(null)
        setSelectedId(null)
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !typing) deleteSelected()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [undo, deleteSelected])

  // ---------- derived ----------

  const activeFrame = board.frames.find((f) => f.id === activeFrameId) ?? board.frames[0]
  const selShape = activeFrame.shapes.find((s) => s.id === selectedId) ?? null
  const atFrameCap = board.frames.length >= MAX_FRAMES
  const hasShapes = board.frames.some((f) => f.shapes.length > 0)

  // The active frame's shapes as primitives, one group per shape so each
  // stays individually grabbable.
  const shapePrimList = useMemo(
    () => activeFrame.shapes.map((s) => ({ s, prims: stencilPrims(s.kind, { x: s.x, y: s.y, w: s.w, h: s.h }) })),
    [activeFrame],
  )

  // The frame-name draft follows the active frame. React's recommended
  // render-time adjustment: when the id changes, reset the draft during
  // render instead of reaching for setState inside an effect.
  const [prevFrameId, setPrevFrameId] = useState(activeFrameId)
  if (prevFrameId !== activeFrameId) {
    setPrevFrameId(activeFrameId)
    setFrameNameDraft(activeFrame.name)
  }

  // ---------- pointer machinery ----------

  /** Client point to logical board units; the SVG's own CTM absorbs whatever
   *  scale the container currently renders at. */
  const localPoint = (e: React.PointerEvent): Pt | null => {
    const svg = svgRef.current
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(ctm.inverse())
    return { x: p.x, y: p.y }
  }

  const overBoard = (lp: Pt | null): boolean => !!lp && lp.x >= 0 && lp.x <= BOARD_W && lp.y >= 0 && lp.y <= BOARD_H

  const placeAt = (kind: StencilKind, px: number, py: number) => {
    const shape: WShape = { id: mkId(), kind, ...placeRect(kind, px, py) }
    pushUndo(board)
    setBoard({
      frames: board.frames.map((f) => (f.id === activeFrame.id ? { ...f, shapes: [...f.shapes, shape] } : f)),
    })
    setSelectedId(shape.id)
  }

  const onShapePointerDown = (e: React.PointerEvent, shape: WShape) => {
    // While a stencil is armed the click belongs to placement, not selection:
    // let it bubble so the board drops the stencil right here.
    if (placing) return
    const lp = localPoint(e)
    if (!lp) return
    e.stopPropagation()
    preDragRef.current = board
    moveRef.current = { id: shape.id, startPt: lp, orig: { x: shape.x, y: shape.y } }
    setSelectedId(shape.id)
    svgRef.current?.setPointerCapture(e.pointerId)
  }

  const onHandlePointerDown = (e: React.PointerEvent, shape: WShape) => {
    // Armed placement wins over resize for the same reason as selection.
    if (placing) return
    const lp = localPoint(e)
    if (!lp) return
    e.stopPropagation()
    preDragRef.current = board
    resizeRef.current = { id: shape.id, startPt: lp, orig: { w: shape.w, h: shape.h } }
    setSelectedId(shape.id)
    svgRef.current?.setPointerCapture(e.pointerId)
  }

  const onBoardPointerDown = (e: React.PointerEvent) => {
    if (moveRef.current || resizeRef.current) return
    const lp = localPoint(e)
    if (!lp) return
    if (placing) {
      placeAt(placing.kind, lp.x, lp.y)
      setPlacing(null)
      return
    }
    setSelectedId(null)
  }

  const onBoardPointerMove = (e: React.PointerEvent) => {
    if (moveRef.current) {
      const m = moveRef.current
      const lp = localPoint(e)
      if (!lp) return
      setBoard((b) => ({
        frames: b.frames.map((f) =>
          f.id === activeFrame.id
            ? {
                ...f,
                shapes: f.shapes.map((s) => {
                  if (s.id !== m.id) return s
                  return {
                    ...s,
                    x: clamp(snap(m.orig.x + (lp.x - m.startPt.x)), 0, BOARD_W - s.w),
                    y: clamp(snap(m.orig.y + (lp.y - m.startPt.y)), 0, BOARD_H - s.h),
                  }
                }),
              }
            : f,
        ),
      }))
      return
    }
    if (resizeRef.current) {
      const rz = resizeRef.current
      const lp = localPoint(e)
      if (!lp) return
      setBoard((b) => ({
        frames: b.frames.map((f) =>
          f.id === activeFrame.id
            ? {
                ...f,
                shapes: f.shapes.map((s) => {
                  if (s.id !== rz.id) return s
                  const st = STENCILS[s.kind]
                  return {
                    ...s,
                    w: clamp(snap(rz.orig.w + (lp.x - rz.startPt.x)), st.minW, BOARD_W - s.x),
                    h: clamp(snap(rz.orig.h + (lp.y - rz.startPt.y)), st.minH, BOARD_H - s.y),
                  }
                }),
              }
            : f,
        ),
      }))
      return
    }
    // Idle hover with a stencil armed: the ghost follows the pointer.
    if (placing) {
      const lp = localPoint(e)
      setPlacing((cur) => {
        if (!cur) return cur
        return { ...cur, pos: overBoard(lp) && lp ? placeRect(cur.kind, lp.x, lp.y) : null }
      })
    }
  }

  const finishDrag = () => {
    const pre = preDragRef.current
    const mv = moveRef.current
    const rz = resizeRef.current
    moveRef.current = null
    resizeRef.current = null
    preDragRef.current = null
    if (!pre) return
    const before = pre.frames.flatMap((f) => f.shapes).find((s) => s.id === (mv?.id ?? rz?.id))
    const after = boardRef.current.frames.flatMap((f) => f.shapes).find((s) => s.id === (mv?.id ?? rz?.id))
    if (!before || !after) return
    const changed =
      mv ? before.x !== after.x || before.y !== after.y : before.w !== after.w || before.h !== after.h
    if (changed) pushUndo(pre)
  }

  const onBoardPointerUp = () => {
    finishDrag()
  }

  // The pointer left the board: drop the hover ghost so it never freezes at
  // the last on-board position while the cursor is up on the palette.
  const onBoardPointerLeave = () => {
    if (chipDragRef.current) return
    setPlacing((cur) => (cur && cur.pos ? { ...cur, pos: null } : cur))
  }

  // ---------- palette interactions ----------

  // Pointer down on a chip starts a potential drag; if the pointer is released
  // over the board the stencil drops there, otherwise the click that follows
  // arms the stencil for click-then-click placement instead.
  const onChipPointerDown = (e: React.PointerEvent<HTMLButtonElement>, kind: StencilKind) => {
    chipDragRef.current = kind
    suppressClickRef.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onChipPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const kind = chipDragRef.current
    if (!kind || e.buttons === 0) return
    const lp = localPoint(e)
    if (overBoard(lp) && lp) {
      setPlacing({ kind, pos: placeRect(kind, lp.x, lp.y) })
    } else {
      setPlacing((cur) => (cur && cur.kind === kind && cur.pos ? { ...cur, pos: null } : cur))
    }
  }

  const onChipPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const kind = chipDragRef.current
    chipDragRef.current = null
    if (!kind) return
    const lp = localPoint(e)
    if (overBoard(lp) && lp) {
      placeAt(kind, lp.x, lp.y)
      setPlacing(null)
      suppressClickRef.current = true
    }
  }

  const onChipClick = (kind: StencilKind) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    setPlacing((cur) => (cur && cur.kind === kind && !cur.pos ? null : { kind, pos: null }))
  }

  // ---------- board actions ----------

  const duplicateSelected = () => {
    if (!selShape) return
    const copy: WShape = {
      ...selShape,
      id: mkId(),
      x: clamp(selShape.x + 16, 0, BOARD_W - selShape.w),
      y: clamp(selShape.y + 16, 0, BOARD_H - selShape.h),
    }
    pushUndo(board)
    setBoard({
      frames: board.frames.map((f) => (f.id === activeFrame.id ? { ...f, shapes: [...f.shapes, copy] } : f)),
    })
    setSelectedId(copy.id)
  }

  const addFrame = () => {
    if (atFrameCap) return
    const frame: WFrame = { id: mkId(), name: `Frame ${board.frames.length + 1}`, shapes: [] }
    pushUndo(board)
    setBoard({ frames: [...board.frames, frame] })
    setActiveFrameId(frame.id)
    setSelectedId(null)
  }

  const deleteFrame = () => {
    if (board.frames.length <= 1) return
    const rest = board.frames.filter((f) => f.id !== activeFrame.id)
    pushUndo(board)
    setBoard({ frames: rest })
    setActiveFrameId(rest[0].id)
    setSelectedId(null)
  }

  const commitFrameName = () => {
    const name = frameNameDraft.trim().slice(0, 40)
    if (!name || name === activeFrame.name) {
      setFrameNameDraft(activeFrame.name)
      return
    }
    pushUndo(board)
    setBoard({ frames: board.frames.map((f) => (f.id === activeFrame.id ? { ...f, name } : f)) })
  }

  const loadSample = () => {
    const b = sampleBoard()
    pushUndo(board)
    setBoard(b)
    setActiveFrameId(b.frames[0].id)
    setSelectedId(null)
    setPlacing(null)
  }

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    undoStackRef.current = []
    setUndoLen(0)
    setBoard(EMPTY_BOARD)
    setActiveFrameId(EMPTY_BOARD.frames[0].id)
    setSelectedId(null)
    setPlacing(null)
  }

  // ---------- exports ----------

  const exportSvg = () => {
    try {
      const { prims, width, height } = buildBoardPrims(board)
      const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">` +
        `<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff"/>` +
        prims.map(primToSvg).join('') +
        '</svg>'
      downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'wireframe-studio.svg')
    } catch {
      toast.error('Could not build the SVG; try again.')
    }
  }

  const exportPng = () => {
    try {
      const { prims, width, height } = buildBoardPrims(board)
      const scale = 2
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        toast.error('This browser refused to give the export a canvas; PNG is unavailable.')
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.scale(scale, scale)
      drawPrims(ctx, prims)
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, 'wireframe-studio.png')
        else toast.error('Could not encode the PNG; try again.')
      }, 'image/png')
    } catch {
      toast.error('Could not build the PNG; try again.')
    }
  }

  // ---------- render ----------

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
          <PenTool className="size-4" aria-hidden="true" /> Load the sample board
        </Button>
        {hasShapes && (
          <TwoStepClear
            question="Clear the whole board: every frame and every shape, from this browser?"
            confirmLabel="Clear"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="wireframe-clear"
            trigger={
              <>
                <Trash2 className="size-4" aria-hidden="true" /> Clear everything
              </>
            }
          />
        )}
      </div>

      {/* --------------------------------------------------- palette */}
      <section className="rounded-xl border bg-card p-4" aria-label="Stencil palette">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Stencils</p>
          <p className="text-xs text-muted-foreground">12 stencils · 8 px grid · mins on the chip titles</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {PALETTE_ORDER.map((kind) => {
            const st = STENCILS[kind]
            const armed = placing?.kind === kind
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={armed}
                title={`${st.label}, min ${st.minW} × ${st.minH}`}
                onPointerDown={(e) => onChipPointerDown(e, kind)}
                onPointerMove={onChipPointerMove}
                onPointerUp={onChipPointerUp}
                onClick={() => onChipClick(kind)}
                className={cn(
                  'flex touch-none flex-col items-center gap-1 rounded-lg border p-2 transition-colors',
                  armed ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
                )}
              >
                <svg viewBox="0 0 64 44" className="h-9 w-14" aria-hidden="true" focusable="false">
                  {stencilPrims(kind, { x: 2, y: 2, w: 60, h: 40 }).map((p, i) => (
                    <PrimView key={i} p={p} />
                  ))}
                </svg>
                <span className="text-[11px] leading-none">{st.label}</span>
              </button>
            )
          })}
        </div>
        {placing && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-primary" role="status">
            <MousePointer2 className="size-3.5 shrink-0" aria-hidden="true" />
            Placing: {STENCILS[placing.kind].label}. Click the board to drop it, or press Escape to cancel.
          </p>
        )}
      </section>

      {/* --------------------------------------------------- frames */}
      <section className="rounded-xl border bg-card p-4" aria-label="Frames">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted-foreground">Frames</p>
          <p className="text-xs tabular-nums text-muted-foreground">
            {board.frames.length} of {MAX_FRAMES}
          </p>
        </div>
        <div role="group" aria-label="Frame tabs" className="mt-3 flex flex-wrap items-center gap-1.5">
          {board.frames.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setActiveFrameId(f.id)
                setSelectedId(null)
              }}
              aria-pressed={f.id === activeFrame.id}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                f.id === activeFrame.id
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'bg-card text-foreground/80 hover:bg-muted/60',
              )}
            >
              {f.name}
            </button>
          ))}
          <Button type="button" variant="outline" size="sm" className="h-8" onClick={addFrame} disabled={atFrameCap}>
            <Plus className="size-4" aria-hidden="true" /> Add frame
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <Label htmlFor="wf-frame-name">Frame name (printed above the frame in the export)</Label>
            <Input
              id="wf-frame-name"
              value={frameNameDraft}
              onChange={(e) => setFrameNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitFrameName()
              }}
              onBlur={commitFrameName}
              maxLength={40}
              className="mt-1.5"
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-9 text-destructive hover:text-destructive"
            onClick={deleteFrame}
            disabled={board.frames.length <= 1}
          >
            <Trash2 className="size-4" aria-hidden="true" /> Delete frame
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Up to {MAX_FRAMES} frames per board; each keeps its own shapes. {activeFrame.shapes.length} shapes on this one.
        </p>
      </section>

      {/* --------------------------------------------------- board */}
      <div className="overflow-auto rounded-xl border bg-muted/30 p-2 sm:p-3" data-testid="wireframe-board">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
          className="h-auto w-full min-w-[560px] touch-none select-none"
          role="group"
          aria-label="Wireframe board, 800 by 600 units, snapped to an 8 px grid"
          onPointerDown={onBoardPointerDown}
          onPointerMove={onBoardPointerMove}
          onPointerUp={onBoardPointerUp}
          onPointerCancel={onBoardPointerUp}
          onPointerLeave={onBoardPointerLeave}
        >
          <defs>
            <pattern id="wf-grid-dots" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
              <path d="M1 1H0V0H1Z" fill={INK.mid} />
            </pattern>
          </defs>
          <rect width={BOARD_W} height={BOARD_H} fill="#ffffff" />
          <rect width={BOARD_W} height={BOARD_H} fill="url(#wf-grid-dots)" />
          {shapePrimList.map(({ s, prims }) => (
            <g key={s.id} onPointerDown={(e) => onShapePointerDown(e, s)} style={{ cursor: placing ? 'crosshair' : 'move' }}>
              {prims.map((p, i) => (
                <PrimView key={i} p={p} />
              ))}
            </g>
          ))}
          {placing?.pos && (
            <rect
              x={placing.pos.x}
              y={placing.pos.y}
              width={placing.pos.w}
              height={placing.pos.h}
              fill="none"
              stroke={INK.accent}
              strokeWidth={2}
              strokeDasharray="8 6"
              style={{ pointerEvents: 'none' }}
            />
          )}
          {selShape && (
            <>
              <rect
                x={selShape.x - 3}
                y={selShape.y - 3}
                width={selShape.w + 6}
                height={selShape.h + 6}
                fill="none"
                stroke={INK.accent}
                strokeWidth={2}
                style={{ pointerEvents: 'none' }}
              />
              <g onPointerDown={(e) => onHandlePointerDown(e, selShape)} style={{ cursor: 'nwse-resize' }}>
                <title>{`Resize ${STENCILS[selShape.kind].label.toLowerCase()}, min ${STENCILS[selShape.kind].minW} × ${STENCILS[selShape.kind].minH}`}</title>
                <rect x={selShape.x + selShape.w - 14} y={selShape.y + selShape.h - 14} width={28} height={28} fill="transparent" />
                <rect
                  x={selShape.x + selShape.w - 6}
                  y={selShape.y + selShape.h - 6}
                  width={12}
                  height={12}
                  fill="#ffffff"
                  stroke={INK.accent}
                  strokeWidth={2}
                  style={{ pointerEvents: 'none' }}
                />
              </g>
            </>
          )}
        </svg>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Click a stencil, then click the board to place it, or drag one straight in from the palette. Drag shapes to move,
        pull the bottom-right handle to resize, click empty space to deselect.
      </p>

      {/* --------------------------------------------------- actions + exports */}
      <section className="rounded-xl border bg-card p-4" aria-label="Board actions and exports">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={undo}
            disabled={undoLen === 0}
            title={`Undo, keeps the last ${MAX_UNDO} steps (${undoLen} available)`}
          >
            <Undo2 className="size-4" aria-hidden="true" /> Undo
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={duplicateSelected} disabled={!selShape}>
            <Copy className="size-4" aria-hidden="true" /> Duplicate
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={deleteSelected}
            disabled={!selShape}
          >
            <Trash2 className="size-4" aria-hidden="true" /> Remove
          </Button>
          <span className="ml-auto flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={exportSvg}>
              <Download className="size-4" aria-hidden="true" /> Export SVG
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={exportPng}>
              <FileImage className="size-4" aria-hidden="true" /> Export PNG 2x
            </Button>
          </span>
        </div>
        {selShape && (
          <p className="mt-3 text-xs text-muted-foreground">
            Selected: <span className="font-medium text-foreground">{STENCILS[selShape.kind].label}</span> ·{' '}
            {selShape.w} × {selShape.h} at {selShape.x}, {selShape.y}
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          The export carries the whole board: every frame stacked in order, its label printed above it. The SVG is real
          vector and the PNG rasterizes the same geometry at 2x, both built here from one primitive list.
        </p>
      </section>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: eight frames is the cap, the undo stack holds fifty steps, every stencil has its own minimum
        size (on the chip titles), and shapes stay clamped inside the 800 × 600 frame. The grid dots, the selection
        outline and the resize handle are editor-only and never reach a file. Keyboard: Escape cancels placement and
        deselects, Delete (or Backspace) removes the selected shape, Ctrl+Z undoes, and none of them fire while
        you’re typing in a field. Derived, not duplicated: Flowchart Maker models the logic shapes, the live Canvas
        room is for drawing together, and this one sketches the screens before the build.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the board is built, exported and stored locally under one key, and nothing uploads anywhere." />
    </div>
  )
}
