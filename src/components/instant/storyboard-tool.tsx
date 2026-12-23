'use client'

// Storyboard Studio — plan the shots of a scene BEFORE the camera rolls: a
// board of up to 48 panels, each with an auto shot number, a title, a 16:9
// sketch drawn with the pointer, a shot size, a camera move, a duration and
// short audio and action notes. One renderer lays every panel out as a
// contact-sheet card and feeds every consumer — the live preview, the
// standalone HTML export and the print pages all drink from the same well,
// so the board you look at is the board you get. Sketches are stored as
// vector strokes with normalized coordinates, not raster data: they redraw
// at any size, the storage stays small, and the honest trade is that they
// are simple line drawings, not paintings. Storage is this browser only,
// under one localStorage key; nothing uploads, nothing syncs. The neighbors
// are named: Screenplay Studio owns the words of the script, Frame Grab
// pulls stills from real footage, Video Studio edits recorded footage, and
// Wireframe Studio plans UI screens — nothing plans the shot sequence
// before filming, so the job was unclaimed and this one takes it.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Copy,
  Download,
  Eraser,
  Pencil,
  Plus,
  Printer,
  Trash2,
  Undo2,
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

interface StoryboardMeta {
  title: string
  logline: string
}

/** One normalized sketch point: coordinates are 0–1 fractions of the frame,
 *  so a stroke redraws identically at canvas size, export size or print size. */
interface Point {
  x: number
  y: number
}

/** One vector stroke: a palette color, one of the three line widths, and a
 *  point list capped at MAX_POINTS_PER_STROKE. Never raster. */
interface Stroke {
  color: string
  width: number
  points: Point[]
}

/** One shot: the sketch plus everything a crew needs to film it. */
interface Panel {
  id: string
  title: string
  strokes: Stroke[]
  shotSize: ShotSizeCode
  cameraMove: CameraMove
  duration: number
  audio: string
  action: string
}

// ---------- constants ----------

const STORAGE_KEY = 'kontivo-storyboard-v1'
const MAX_PANELS = 48
/** Per-panel title cap. */
const MAX_TITLE = 120
/** Audio and action note caps, each. */
const MAX_NOTE = 240
/** A frame holds at most this many strokes; the cap is named when it binds. */
const MAX_STROKES_PER_PANEL = 200
/** A stroke stops recording points here; the cap is named when it binds. */
const MAX_POINTS_PER_STROKE = 400
const DURATION_MIN = 0.5
const DURATION_MAX = 120
const DURATION_STEP = 0.5
/** Eraser reach in canvas pixels; it lifts whole strokes, not pixels. */
const ERASER_TOLERANCE_PX = 10

// The three inks. Dark ink on warm paper — a board reads on paper and on
// screen, so nothing here is theme-dependent and nothing is blue.
const INK_CHARCOAL = '#211e19'
const INK_BRICK = '#a3402f'
const INK_PINE = '#2f6b57'
const INKS: ReadonlyArray<{ color: string; label: string }> = [
  { color: INK_CHARCOAL, label: 'Charcoal' },
  { color: INK_BRICK, label: 'Brick' },
  { color: INK_PINE, label: 'Pine' },
]
const INK_COLORS: readonly string[] = INKS.map((i) => i.color)
const STROKE_WIDTHS: readonly number[] = [2, 4, 6]

type ShotSizeCode = 'ECU' | 'CU' | 'MS' | 'WS' | 'EWS'
const SHOT_SIZES: ReadonlyArray<{ code: ShotSizeCode; label: string }> = [
  { code: 'ECU', label: 'Extreme close-up' },
  { code: 'CU', label: 'Close-up' },
  { code: 'MS', label: 'Medium shot' },
  { code: 'WS', label: 'Wide shot' },
  { code: 'EWS', label: 'Extreme wide shot' },
]

type CameraMove = 'Static' | 'Pan' | 'Tilt' | 'Dolly' | 'Handheld' | 'Crane'
const CAMERA_MOVES: readonly CameraMove[] = ['Static', 'Pan', 'Tilt', 'Dolly', 'Handheld', 'Crane']

// The contact sheet's fixed look: warm paper ground, ink text, one pine
// accent — not a theme panel on purpose; the brief is the board, not skins.
const SB_BG = '#f4f1e8'
const SB_CARD = '#fffdf8'
const SB_TEXT = '#241f18'
const SB_MUTED = '#6f6455'
const SB_ACCENT = '#315c4d'
const SB_LINE = 'rgba(36,31,24,.16)'
const FRAME_BG = '#fbf9f2'
const GRID_LINE = 'rgba(36,31,24,.08)'
const UI_STACK = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

// The export viewBox every sketch polyline is computed into — the same
// normalized points the canvas draws, scaled to a 16:9 box.
const SVG_W = 320
const SVG_H = 180

const PREVIEW_ROOT = 'storyboard-preview-scope'
const PREVIEW_SEL = `#${PREVIEW_ROOT}`
const PRINT_ROOT = 'storyboard-print-root'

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

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min
  return Math.min(max, Math.max(min, v))
}

function clamp01(v: number): number {
  return clamp(v, 0, 1)
}

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

function newPanel(): Panel {
  return { id: mkId(), title: '', strokes: [], shotSize: 'MS', cameraMove: 'Static', duration: 3, audio: '', action: '' }
}

function fmtSeconds(s: number): string {
  return `${round1(s)} s`
}

/** The board's runtime estimate: the durations summed, float dust rounded away. */
function totalRuntime(panels: Panel[]): number {
  return round1(panels.reduce((n, p) => n + p.duration, 0))
}

/** 24 → "24 s", 95 → "1 min 35 s" — a crew-readable estimate, not a stopwatch. */
function formatRuntime(total: number): string {
  if (total <= 0) return '0 s'
  const mins = Math.floor(total / 60)
  const secs = round1(total - mins * 60)
  if (mins === 0) return `${secs} s`
  return secs === 0 ? `${mins} min` : `${mins} min ${secs} s`
}

function isShotSize(v: unknown): v is ShotSizeCode {
  return typeof v === 'string' && SHOT_SIZES.some((s) => s.code === v)
}

function isCameraMove(v: unknown): v is CameraMove {
  return typeof v === 'string' && (CAMERA_MOVES as readonly string[]).includes(v)
}

/** Distance from a point to a segment — the eraser's hit test. */
function segDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1
  const dy = y2 - y1
  const lenSq = dx * dx + dy * dy
  const t = clamp01(lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq)
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

/** Does the pointer land on this stroke? The tolerance grows with the ink
 *  width so thin lines stay erasable without hunting. */
function strokeHit(s: Stroke, p: Point, cssW: number, cssH: number, tolerancePx: number): boolean {
  const tol = tolerancePx + s.width
  const pts = s.points
  if (pts.length === 0) return false
  const px = p.x * cssW
  const py = p.y * cssH
  if (pts.length === 1) return Math.hypot(px - pts[0].x * cssW, py - pts[0].y * cssH) <= tol
  for (let i = 1; i < pts.length; i++) {
    if (segDist(px, py, pts[i - 1].x * cssW, pts[i - 1].y * cssH, pts[i].x * cssW, pts[i].y * cssH) <= tol) return true
  }
  return false
}

// ---------- canvas drawing ----------

function drawThirds(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.strokeStyle = GRID_LINE
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(w / 3, 0)
  ctx.lineTo(w / 3, h)
  ctx.moveTo((w * 2) / 3, 0)
  ctx.lineTo((w * 2) / 3, h)
  ctx.moveTo(0, h / 3)
  ctx.lineTo(w, h / 3)
  ctx.moveTo(0, (h * 2) / 3)
  ctx.lineTo(w, (h * 2) / 3)
  ctx.stroke()
}

function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, w: number, h: number): void {
  const pts = s.points.slice(0, MAX_POINTS_PER_STROKE)
  if (pts.length === 0) return
  ctx.strokeStyle = s.color
  ctx.lineWidth = s.width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(pts[0].x * w, pts[0].y * h)
  if (pts.length === 1) {
    // A single point still lays a round dot.
    ctx.lineTo(pts[0].x * w + 0.01, pts[0].y * h)
  } else {
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x * w, pts[i].y * h)
  }
  ctx.stroke()
}

// ---------- the renderer: one renderer, every consumer ----------
// boardCss(), headMarkup(), panelMarkup() and frameSvg() are the single
// source for what this board is. The live preview, the exported document and
// the print pages all render their output — the sketch canvas draws the very
// same normalized points the SVG polylines draw — so nothing about a panel
// is ever implemented twice and the editor cannot drift from the sheet.

function boardCss(root: string, prefix = ''): string {
  return [
    `${root}{margin:0;background:${SB_BG};color:${SB_TEXT};font-family:${UI_STACK};line-height:1.55}`,
    `${prefix}.sb-sheet{padding:1.5rem}`,
    `${prefix}.sb-head{margin:0 0 1.1rem}`,
    `${prefix}.sb-kicker{margin:0 0 .35rem;font-size:.68rem;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:${SB_ACCENT}}`,
    `${prefix}.sb-head-title{margin:0;font-size:1.7rem;line-height:1.15;font-weight:700;overflow-wrap:anywhere}`,
    `${prefix}.sb-head-logline{margin:.35rem 0 0;font-size:.95rem;font-style:italic;color:${SB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.sb-head-meta{margin:.5rem 0 0;font-size:.8rem;color:${SB_MUTED};font-variant-numeric:tabular-nums}`,
    `${prefix}.sb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(14.5rem,1fr));gap:.9rem}`,
    `${prefix}.sb-panel{border:1px solid ${SB_LINE};border-radius:.65rem;background:${SB_CARD};overflow:hidden}`,
    `${prefix}.sb-panel-head{display:flex;align-items:baseline;gap:.55rem;padding:.5rem .65rem 0}`,
    `${prefix}.sb-shot-num{font-size:.68rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${SB_ACCENT};white-space:nowrap}`,
    `${prefix}.sb-panel-title{margin:0;font-size:.86rem;font-weight:600;overflow-wrap:anywhere}`,
    `${prefix}.sb-frame{margin:.45rem .65rem 0;border:1px solid ${SB_LINE};aspect-ratio:16/9;background:${FRAME_BG}}`,
    `${prefix}.sb-frame-svg{display:block;width:100%;height:100%}`,
    `${prefix}.sb-badges{display:flex;flex-wrap:wrap;gap:.3rem;padding:.45rem .65rem 0}`,
    `${prefix}.sb-badge{font-size:.62rem;font-weight:600;letter-spacing:.04em;padding:.14rem .45rem;border-radius:999px;border:1px solid ${SB_LINE};background:${SB_BG};color:${SB_TEXT};font-variant-numeric:tabular-nums}`,
    `${prefix}.sb-notes{padding:.15rem .65rem .6rem;display:flex;flex-direction:column;gap:.3rem}`,
    `${prefix}.sb-note{margin:0;font-size:.72rem;line-height:1.45;color:${SB_MUTED};overflow-wrap:anywhere}`,
    `${prefix}.sb-note-k{font-size:.62rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${SB_ACCENT};margin-right:.35rem}`,
    `${prefix}.sb-foot{display:flex;justify-content:space-between;gap:1rem;margin-top:1.2rem;padding-top:.8rem;border-top:1px solid ${SB_LINE};font-size:.78rem;color:${SB_MUTED}}`,
  ].join('\n')
}

/** The sketch as an inline SVG polyline set, computed from the SAME vector
 *  strokes the canvas draws — no JavaScript in the file, no raster data. */
function frameSvg(strokes: Stroke[]): string {
  const paths = strokes
    .slice(0, MAX_STROKES_PER_PANEL)
    .map((s) => {
      const pts = s.points.slice(0, MAX_POINTS_PER_STROKE)
      if (pts.length === 0) return ''
      const coords = pts.map((p) => `${round1(clamp01(p.x) * SVG_W)},${round1(clamp01(p.y) * SVG_H)}`).join(' ')
      return `<polyline points="${coords}" fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"/>`
    })
    .join('')
  const grid = [
    `<line x1="${round1(SVG_W / 3)}" y1="0" x2="${round1(SVG_W / 3)}" y2="${SVG_H}"/>`,
    `<line x1="${round1((SVG_W * 2) / 3)}" y1="0" x2="${round1((SVG_W * 2) / 3)}" y2="${SVG_H}"/>`,
    `<line x1="0" y1="${SVG_H / 3}" x2="${SVG_W}" y2="${SVG_H / 3}"/>`,
    `<line x1="0" y1="${(SVG_H * 2) / 3}" x2="${SVG_W}" y2="${(SVG_H * 2) / 3}"/>`,
  ].join('')
  return [
    `<svg class="sb-frame-svg" viewBox="0 0 ${SVG_W} ${SVG_H}" preserveAspectRatio="none" role="img" aria-label="Panel sketch">`,
    `<rect x="0" y="0" width="${SVG_W}" height="${SVG_H}" fill="${FRAME_BG}"/>`,
    `<g stroke="${GRID_LINE}" stroke-width="0.75">${grid}</g>`,
    paths,
    '</svg>',
  ].join('')
}

/** ONE panel card: shot number, title, frame, badges, duration, notes.
 *  The preview, the export and the print pages all render this. */
function panelMarkup(p: Panel, index: number): string {
  const num = index + 1
  const title = p.title.trim() || 'Untitled shot'
  const size = SHOT_SIZES.find((s) => s.code === p.shotSize) ?? SHOT_SIZES[2]
  const move = isCameraMove(p.cameraMove) ? p.cameraMove : 'Static'
  const audio = p.audio.trim()
  const action = p.action.trim()
  return [
    '<article class="sb-panel">',
    '<header class="sb-panel-head">',
    `<span class="sb-shot-num">Shot ${num}</span>`,
    `<h3 class="sb-panel-title">${escapeHtml(title)}</h3>`,
    '</header>',
    `<figure class="sb-frame">${frameSvg(p.strokes)}</figure>`,
    '<div class="sb-badges">',
    `<span class="sb-badge">${escapeHtml(size.code)} &middot; ${escapeHtml(size.label)}</span>`,
    `<span class="sb-badge">${escapeHtml(move)}</span>`,
    `<span class="sb-badge">${escapeHtml(fmtSeconds(p.duration))}</span>`,
    '</div>',
    audio || action ? '<div class="sb-notes">' : '',
    audio ? `<p class="sb-note"><span class="sb-note-k">Audio</span>${escapeHtml(audio)}</p>` : '',
    action ? `<p class="sb-note"><span class="sb-note-k">Action</span>${escapeHtml(action)}</p>` : '',
    audio || action ? '</div>' : '',
    '</article>',
  ]
    .filter((l) => l !== '')
    .join('\n')
}

/** The sheet header: scene name, the logline, panel count and total runtime. */
function headMarkup(meta: StoryboardMeta, panels: Panel[]): string {
  const title = meta.title.trim() || 'Untitled scene'
  const logline = meta.logline.trim()
  return [
    '<header class="sb-head">',
    '<p class="sb-kicker">Storyboard contact sheet</p>',
    `<h1 class="sb-head-title">${escapeHtml(title)}</h1>`,
    logline ? `<p class="sb-head-logline">${escapeHtml(logline)}</p>` : '',
    `<p class="sb-head-meta">${panels.length} ${panels.length === 1 ? 'panel' : 'panels'} &middot; total runtime ${escapeHtml(formatRuntime(totalRuntime(panels)))}</p>`,
    '</header>',
  ].join('\n')
}

function gridMarkup(panels: Panel[]): string {
  return `<div class="sb-grid">${panels.map((p, i) => panelMarkup(p, i)).join('\n')}</div>`
}

// The standalone document: doctype, inline stylesheet, the scene header and
// every panel — and zero JavaScript, because a contact sheet is pictures of
// shots, and pictures here are SVG, which is markup, not script.
function buildBoardDocument(meta: StoryboardMeta, panels: Panel[]): string {
  const title = escapeHtml(meta.title.trim() || 'Untitled scene')
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${title} — storyboard contact sheet</title>`,
    '<style>',
    'body{margin:0;display:flex;justify-content:center}',
    '.sb-root{max-width:64rem;width:100%}',
    boardCss('.sb-root', '.sb-root '),
    '</style>',
    '</head>',
    '<body>',
    '<main class="sb-root">',
    `<div class="sb-sheet">${headMarkup(meta, panels)}${gridMarkup(panels)}`,
    '<footer class="sb-foot"><span>Built with ShareOnWeb&#8217;s Storyboard Studio</span><span>This file carries no JavaScript.</span></footer>',
    '</div>',
    '</main>',
    '</body>',
    '</html>',
  ].join('\n')
}

// ---------- sample scene ----------
// A six-panel scene whose shot notes double as the tool's own
// documentation: the shape is visible before a line is drawn, and every
// sketch is a handful of strokes in the same three inks the editor offers.

/** A stroke from [x, y] tuples in normalized frame coordinates. */
function S(color: string, width: number, pts: ReadonlyArray<[number, number]>): Stroke {
  return { color, width, points: pts.map(([x, y]) => ({ x, y })) }
}

function sampleScene(): { meta: StoryboardMeta; panels: Panel[] } {
  const meta: StoryboardMeta = {
    title: 'Tea at Midnight',
    logline: 'A shared kitchen, a screaming kettle and two strangers — a six-panel sample that documents the tool while it tells a scene.',
  }
  const panels: Panel[] = [
    {
      ...newPanel(),
      title: 'Cold open on the kettle',
      shotSize: 'ECU', cameraMove: 'Static', duration: 3,
      audio: 'A kettle rising to the whistle — write what the scene hears in this note.',
      action: 'Static on the spout. The badges under each frame carry the shot size and the camera move into the contact sheet.',
      strokes: [
        S(INK_CHARCOAL, 4, [[0.4, 0.8], [0.4, 0.5], [0.45, 0.38], [0.56, 0.34], [0.65, 0.4], [0.66, 0.55], [0.63, 0.8], [0.4, 0.8]]),
        S(INK_CHARCOAL, 4, [[0.66, 0.52], [0.74, 0.45], [0.79, 0.47]]), S(INK_CHARCOAL, 4, [[0.5, 0.36], [0.52, 0.27], [0.59, 0.27], [0.61, 0.36]]),
        S(INK_PINE, 2, [[0.72, 0.4], [0.74, 0.33], [0.72, 0.27], [0.74, 0.2]]), S(INK_PINE, 2, [[0.78, 0.42], [0.8, 0.35], [0.78, 0.29], [0.8, 0.23]]),
        S(INK_CHARCOAL, 2, [[0.16, 0.28], [0.2, 0.21], [0.29, 0.21], [0.33, 0.28], [0.29, 0.35], [0.2, 0.35], [0.16, 0.28]]),
        S(INK_CHARCOAL, 2, [[0.245, 0.28], [0.245, 0.24]]), S(INK_CHARCOAL, 2, [[0.245, 0.28], [0.275, 0.28]]),
      ],
    },
    {
      ...newPanel(),
      title: 'Maya waits by the window',
      shotSize: 'CU', cameraMove: 'Dolly', duration: 4,
      audio: 'Rain on the glass; Maya hums a tune she will forget by morning.',
      action: 'Slow dolly in. Shot numbers renumber themselves when panels reorder.',
      strokes: [
        S(INK_CHARCOAL, 4, [[0.36, 0.34], [0.48, 0.26], [0.61, 0.33], [0.64, 0.5], [0.55, 0.68], [0.43, 0.68], [0.34, 0.5], [0.36, 0.34]]),
        S(INK_BRICK, 2, [[0.4, 0.36], [0.44, 0.3], [0.52, 0.28], [0.58, 0.32]]), S(INK_CHARCOAL, 2, [[0.45, 0.47], [0.48, 0.47]]),
        S(INK_CHARCOAL, 2, [[0.55, 0.47], [0.58, 0.47]]), S(INK_CHARCOAL, 2, [[0.48, 0.6], [0.53, 0.6]]),
        S(INK_CHARCOAL, 2, [[0.86, 0.08], [0.86, 0.92]]),
        S(INK_PINE, 2, [[0.9, 0.2], [0.87, 0.3]]), S(INK_PINE, 2, [[0.95, 0.35], [0.92, 0.45]]), S(INK_PINE, 2, [[0.89, 0.55], [0.86, 0.65]]),
      ],
    },
    {
      ...newPanel(),
      title: 'Two cups poured',
      shotSize: 'MS', cameraMove: 'Pan', duration: 3.5,
      audio: 'Tea hits the cups; the kettle clicks off.',
      action: 'Pan left to right. Durations step in halves — 3.5 is typed exactly — and sum into the runtime estimate.',
      strokes: [
        S(INK_CHARCOAL, 4, [[0.08, 0.78], [0.92, 0.78]]),
        S(INK_CHARCOAL, 4, [[0.34, 0.62], [0.34, 0.74], [0.44, 0.74], [0.44, 0.62]]), S(INK_CHARCOAL, 2, [[0.28, 0.64], [0.28, 0.7], [0.34, 0.68]]),
        S(INK_CHARCOAL, 4, [[0.56, 0.62], [0.56, 0.74], [0.66, 0.74], [0.66, 0.62]]), S(INK_CHARCOAL, 2, [[0.72, 0.64], [0.72, 0.7], [0.66, 0.68]]),
        S(INK_CHARCOAL, 4, [[0.74, 0.4], [0.74, 0.52], [0.7, 0.56]]),
        S(INK_PINE, 2, [[0.62, 0.52], [0.61, 0.62]]), S(INK_PINE, 2, [[0.39, 0.54], [0.38, 0.6]]),
      ],
    },
    {
      ...newPanel(),
      title: 'The window, rain',
      shotSize: 'WS', cameraMove: 'Tilt', duration: 5,
      audio: 'The street below; a bus hisses past.',
      action: 'Tilt down the glass. The eraser lifts whole strokes — sketches here are line drawings, not paintings.',
      strokes: [
        S(INK_CHARCOAL, 4, [[0.14, 0.12], [0.86, 0.12], [0.86, 0.82], [0.14, 0.82], [0.14, 0.12]]),
        S(INK_CHARCOAL, 2, [[0.5, 0.12], [0.5, 0.82]]), S(INK_CHARCOAL, 2, [[0.14, 0.46], [0.86, 0.46]]),
        S(INK_PINE, 2, [[0.25, 0.2], [0.21, 0.32]]), S(INK_PINE, 2, [[0.36, 0.25], [0.32, 0.37]]),
        S(INK_PINE, 2, [[0.62, 0.3], [0.58, 0.42]]), S(INK_PINE, 2, [[0.75, 0.22], [0.71, 0.34]]),
        S(INK_BRICK, 4, [[0.68, 0.82], [0.68, 0.62], [0.72, 0.56], [0.76, 0.62], [0.76, 0.82]]),
        S(INK_CHARCOAL, 2, [[0.3, 0.9], [0.7, 0.9]]),
      ],
    },
    {
      ...newPanel(),
      title: 'Hands meet on the table',
      shotSize: 'CU', cameraMove: 'Handheld', duration: 2.5,
      audio: 'Two cups set down, one after the other.',
      action: 'Handheld tremor. Undo takes back the last stroke; line widths are 2, 4 or 6, and three inks is the whole palette.',
      strokes: [
        S(INK_CHARCOAL, 4, [[0.06, 0.72], [0.94, 0.72]]),
        S(INK_CHARCOAL, 4, [[0.2, 0.72], [0.18, 0.6], [0.24, 0.52], [0.32, 0.52], [0.36, 0.58], [0.36, 0.72]]),
        S(INK_CHARCOAL, 2, [[0.24, 0.52], [0.24, 0.44], [0.3, 0.44], [0.3, 0.52]]), S(INK_BRICK, 4, [[0.64, 0.72], [0.66, 0.6], [0.72, 0.52], [0.8, 0.54], [0.82, 0.62], [0.8, 0.72]]),
        S(INK_CHARCOAL, 2, [[0.72, 0.52], [0.73, 0.44], [0.79, 0.45], [0.79, 0.53]]), S(INK_CHARCOAL, 4, [[0.43, 0.72], [0.43, 0.66], [0.51, 0.66], [0.51, 0.72]]),
        S(INK_PINE, 2, [[0.47, 0.62], [0.46, 0.55], [0.48, 0.5]]),
      ],
    },
    {
      ...newPanel(),
      title: 'Wide, the kitchen at midnight',
      shotSize: 'EWS', cameraMove: 'Crane', duration: 6,
      audio: 'Room tone, the fridge humming, nobody speaks.',
      action: 'Crane up and away. Download the contact sheet as one HTML file with zero JavaScript, or print it landscape.',
      strokes: [
        S(INK_CHARCOAL, 4, [[0.06, 0.86], [0.94, 0.86]]),
        S(INK_CHARCOAL, 4, [[0.1, 0.34], [0.42, 0.34], [0.42, 0.5], [0.1, 0.5], [0.1, 0.34]]),
        S(INK_CHARCOAL, 2, [[0.26, 0.34], [0.26, 0.5]]), S(INK_CHARCOAL, 2, [[0.1, 0.42], [0.42, 0.42]]),
        S(INK_BRICK, 4, [[0.6, 0.86], [0.6, 0.66], [0.64, 0.6], [0.68, 0.66], [0.68, 0.86]]),
        S(INK_CHARCOAL, 4, [[0.7, 0.44], [0.78, 0.44], [0.78, 0.62], [0.7, 0.62], [0.7, 0.44]]), S(INK_CHARCOAL, 2, [[0.74, 0.5], [0.74, 0.56]]),
        S(INK_PINE, 2, [[0.5, 0.12], [0.5, 0.2]]), S(INK_CHARCOAL, 2, [[0.44, 0.2], [0.56, 0.2], [0.5, 0.28], [0.44, 0.2]]),
      ],
    },
  ]
  return { meta, panels }
}

// ---------- storage ----------

/** Validate stored strokes field by field: colors must be one of the three
 *  inks, widths one of the three widths, points finite and clamped to the
 *  frame, everything sliced to the caps — a corrupt key never becomes a
 *  broken board. */
function validStrokes(v: unknown): Stroke[] {
  if (!Array.isArray(v)) return []
  const out: Stroke[] = []
  for (const raw of v) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) continue
    const s = raw as Record<string, unknown>
    if (!Array.isArray(s.points)) continue
    const color = typeof s.color === 'string' && INK_COLORS.includes(s.color) ? s.color : INK_COLORS[0]
    const width = STROKE_WIDTHS.includes(s.width as number) ? (s.width as number) : 4
    const points: Point[] = (s.points as unknown[])
      .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null && !Array.isArray(p))
      .map((p) => ({ x: clamp01(Number(p.x)), y: clamp01(Number(p.y)) }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
      .slice(0, MAX_POINTS_PER_STROKE)
    if (points.length === 0) continue
    out.push({ color, width, points })
    if (out.length >= MAX_STROKES_PER_PANEL) break
  }
  return out
}

/** Read the key back, the house way: validate every field, drop what
 *  doesn't validate, and fall back to the sample — a corrupt or
 *  half-written key never becomes a broken page. */
function loadStored(): { meta: StoryboardMeta; panels: Panel[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const e = parsed as Record<string, unknown>
    const isObj = (v: unknown): v is Record<string, unknown> =>
      typeof v === 'object' && v !== null && !Array.isArray(v)
    const str = (v: unknown): string => (typeof v === 'string' ? v : '')
    if (!Array.isArray(e.panels)) return null
    const m = isObj(e.meta) ? e.meta : {}
    const panels: Panel[] = (e.panels as unknown[])
      .filter(isObj)
      .slice(0, MAX_PANELS)
      .map((r) => ({
        id: str(r.id) || mkId(),
        title: str(r.title).slice(0, MAX_TITLE),
        strokes: validStrokes(r.strokes),
        shotSize: isShotSize(r.shotSize) ? r.shotSize : 'MS',
        cameraMove: isCameraMove(r.cameraMove) ? r.cameraMove : 'Static',
        duration:
          typeof r.duration === 'number' && Number.isFinite(r.duration)
            ? clamp(r.duration, DURATION_MIN, DURATION_MAX)
            : 3,
        audio: str(r.audio).slice(0, MAX_NOTE),
        action: str(r.action).slice(0, MAX_NOTE),
      }))
    return {
      meta: { title: str(m.title).slice(0, 160), logline: str(m.logline).slice(0, 220) },
      panels,
    }
  } catch {
    return null
  }
}

// ---------- scoped styles ----------

const PREVIEW_CSS = [
  boardCss(PREVIEW_SEL, `${PREVIEW_SEL} `),
  `${PREVIEW_SEL}{max-height:32rem;overflow-y:auto;border-radius:1rem}`,
  `${PREVIEW_SEL}::-webkit-scrollbar{width:6px}`,
  `${PREVIEW_SEL}::-webkit-scrollbar-thumb{background:rgba(0,0,0,.22);border-radius:999px}`,
].join('\n')

// The print path: the root stays off-screen in normal viewing; in print,
// everything else is made invisible and the root lays the contact sheet out
// on A4 landscape — panels never split across pages, which is what a
// contact sheet needs.
const PRINT_CSS = [
  `#${PRINT_ROOT}{display:none}`,
  '@media print{',
  'body *{visibility:hidden!important}',
  `#${PRINT_ROOT},#${PRINT_ROOT} *{visibility:visible!important}`,
  `#${PRINT_ROOT}{display:block!important;position:absolute;left:0;top:0;width:100%}`,
  '.sb-panel{page-break-inside:avoid;break-inside:avoid}',
  '.sb-head{page-break-after:avoid;break-after:avoid}',
  '}',
  '@page{size:A4 landscape;margin:12mm}',
  boardCss(`#${PRINT_ROOT}`, `#${PRINT_ROOT} `),
].join('\n')

// ---------- the tool ----------

/** The one icon button every panel row carries: move, duplicate, delete. */
function RowButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="size-7 shrink-0 text-muted-foreground" aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </Button>
  )
}

export function StoryboardTool() {
  // Defaults on both server and client for the first render; the stored
  // board arrives after mount. Reading storage in the state initializer
  // would render a different first paint on each side, so it doesn't happen
  // here.
  const [meta, setMeta] = useState<StoryboardMeta>({ title: '', logline: '' })
  const [panels, setPanels] = useState<Panel[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [copied, setCopied] = useState(false)
  // The sketch tools: pencil or eraser, one of three inks, one of three
  // widths. The inks and widths apply to the pencil only.
  const [tool, setTool] = useState<'pencil' | 'eraser'>('pencil')
  const [ink, setInk] = useState<string>(INK_COLORS[0])
  const [inkWidth, setInkWidth] = useState<number>(4)
  // The duration field keeps a per-panel draft so "0." can be typed without
  // the clamp snapping the field under the user's fingers; it dies at blur
  // and never matches a panel it wasn't drafted for.
  const [durationDraft, setDurationDraft] = useState<{ id: string; text: string } | null>(null)
  // Set by Clear everything: the save effect skips one round so the wiped
  // key stays dead instead of being immediately rewritten with an empty board.
  const skipSaveRef = useRef(false)

  useEffect(() => {
    if (!loaded) return
    if (skipSaveRef.current) {
      skipSaveRef.current = false
      return
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ meta, panels }))
    } catch {
      /* storage full or blocked — the tab still works, it just won't persist */
    }
  }, [meta, panels, loaded])

  // Load once after mount, via the house deferred probe: the empty first
  // render keeps SSR and hydration identical, and a board is only seeded
  // from storage when the key actually holds one — otherwise the sample
  // scene fills in.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const stored = loadStored()
      if (stored && stored.panels.length > 0) {
        setMeta(stored.meta)
        setPanels(stored.panels)
        setSelectedId(stored.panels[0]?.id ?? null)
      } else {
        const sample = sampleScene()
        setMeta(sample.meta)
        setPanels(sample.panels)
        setSelectedId(sample.panels[0]?.id ?? null)
      }
      setLoaded(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const selectedIdx = Math.max(0, panels.findIndex((p) => p.id === selectedId))
  const selected = panels[selectedIdx] ?? null

  // ---------- sketch canvas ----------
  // The canvas draws the selected panel's strokes at whatever size it is
  // now; strokes live in refs so the pointer loop never touches stale state,
  // and the live stroke joins the panel's data only at pointerup.

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const canvasWrapRef = useRef<HTMLDivElement | null>(null)
  const liveStrokeRef = useRef<Stroke | null>(null)
  const drawingRef = useRef(false)
  const strokesRef = useRef<Stroke[]>([])

  const drawFrame = useCallback((strokes: Stroke[]) => {
    const canvas = canvasRef.current
    const wrap = canvasWrapRef.current
    if (!canvas || !wrap) return
    const cssW = wrap.clientWidth
    const cssH = wrap.clientHeight
    if (cssW === 0 || cssH === 0) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const pw = Math.round(cssW * dpr)
    const ph = Math.round(cssH * dpr)
    if (canvas.width !== pw) canvas.width = pw
    if (canvas.height !== ph) canvas.height = ph
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssW, cssH)
    drawThirds(ctx, cssW, cssH)
    for (const s of strokes.slice(0, MAX_STROKES_PER_PANEL)) drawStroke(ctx, s, cssW, cssH)
  }, [])

  // Mirror the selected panel's strokes into the ref and redraw whenever
  // they change — commit, undo, clear, selection switch, all of it.
  useEffect(() => {
    strokesRef.current = selected ? selected.strokes : []
    drawFrame(strokesRef.current)
  }, [selected, drawFrame])

  // Redraw all strokes on resize: the normalized points rescale for free,
  // which is the whole point of storing vectors.
  const editorMounted = selected !== null
  useEffect(() => {
    if (!editorMounted) return
    const wrap = canvasWrapRef.current
    if (!wrap || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      const live = liveStrokeRef.current
      drawFrame(live ? [...strokesRef.current, live] : strokesRef.current)
    })
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [editorMounted, drawFrame])

  const canvasNorm = (e: React.PointerEvent<HTMLCanvasElement>): Point | null => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return {
      x: clamp01((e.clientX - rect.left) / rect.width),
      y: clamp01((e.clientY - rect.top) / rect.height),
    }
  }

  const eraseAt = (p: Point) => {
    const canvas = canvasRef.current
    if (!canvas || !selected) return
    const rect = canvas.getBoundingClientRect()
    const targetId = selected.id
    setPanels((cur) => {
      const idx = cur.findIndex((x) => x.id === targetId)
      if (idx < 0) return cur
      const target = cur[idx]
      const hit = target.strokes.find((s) => strokeHit(s, p, rect.width, rect.height, ERASER_TOLERANCE_PX))
      if (!hit) return cur
      const next = [...cur]
      next[idx] = { ...target, strokes: target.strokes.filter((s) => s !== hit) }
      return next
    })
  }

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!selected) return
    const p = canvasNorm(e)
    if (!p) return
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* pointer already gone — drawing still works */ }
    if (tool === 'eraser') {
      eraseAt(p)
      return
    }
    drawingRef.current = true
    liveStrokeRef.current = { color: ink, width: inkWidth, points: [p] }
    drawFrame([...strokesRef.current, liveStrokeRef.current])
  }

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!selected) return
    const p = canvasNorm(e)
    if (!p) return
    if (tool === 'eraser') {
      if (e.buttons > 0) eraseAt(p)
      return
    }
    if (!drawingRef.current || !liveStrokeRef.current) return
    const live = liveStrokeRef.current
    if (live.points.length < MAX_POINTS_PER_STROKE) live.points.push(p)
    drawFrame([...strokesRef.current, live])
  }

  // Commit on release: the live stroke joins the panel's data and the
  // strokes-change effect redraws the clean frame.
  const commitLive = () => {
    const live = liveStrokeRef.current
    liveStrokeRef.current = null
    drawingRef.current = false
    if (!live || !selected) return
    if (selected.strokes.length >= MAX_STROKES_PER_PANEL) {
      toast.error(`One frame holds at most ${MAX_STROKES_PER_PANEL} strokes — this stroke was dropped`)
      drawFrame(strokesRef.current)
      return
    }
    const targetId = selected.id
    setPanels((cur) => cur.map((p) => (p.id === targetId ? { ...p, strokes: [...p.strokes, live] } : p)))
  }

  // ---------- panel management ----------

  const updatePanel = (id: string, patch: Partial<Omit<Panel, 'id'>>) =>
    setPanels((cur) => cur.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const movePanel = (id: string, dir: -1 | 1) => {
    setPanels((cur) => {
      const idx = cur.findIndex((p) => p.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= cur.length) return cur
      const next = [...cur]
      ;[next[idx], next[to]] = [next[to], next[idx]]
      return next
    })
  }

  const duplicatePanel = (id: string) => {
    const idx = panels.findIndex((p) => p.id === id)
    if (idx < 0 || panels.length >= MAX_PANELS) return
    const copy: Panel = { ...panels[idx], id: mkId() }
    const next = [...panels]
    next.splice(idx + 1, 0, copy)
    setPanels(next)
    setSelectedId(copy.id)
  }

  const removePanel = (id: string) => {
    const idx = panels.findIndex((p) => p.id === id)
    if (idx < 0) return
    const next = panels.filter((p) => p.id !== id)
    setPanels(next)
    setSelectedId(next[Math.min(idx, next.length - 1)]?.id ?? null)
  }

  const addPanel = () => {
    if (panels.length >= MAX_PANELS) return
    const p = newPanel()
    setPanels([...panels, p])
    setSelectedId(p.id)
  }

  /** One stroke-mutation helper for undo, clear frame and the cap guard. */
  const mutateStrokes = (fn: (strokes: Stroke[]) => Stroke[]) => {
    if (!selected) return
    const targetId = selected.id
    setPanels((cur) => cur.map((p) => (p.id === targetId ? { ...p, strokes: fn(p.strokes) } : p)))
  }

  const undoStroke = () => mutateStrokes((st) => st.slice(0, -1))
  const clearFrame = () => mutateStrokes(() => [])

  const wipeAll = () => {
    skipSaveRef.current = true
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* blocked — the state still clears */
    }
    setMeta({ title: '', logline: '' })
    setPanels([])
    setSelectedId(null)
    setDurationDraft(null)
    setTool('pencil')
  }

  const loadSample = () => {
    const sample = sampleScene()
    setMeta(sample.meta)
    setPanels(sample.panels)
    setSelectedId(sample.panels[0]?.id ?? null)
  }

  // ---------- one renderer, three consumers ----------
  // The preview injects the same sheet markup the export writes, and the
  // export writes the very same functions' output into the standalone
  // document; the print root renders it a third time.
  const previewMarkup = useMemo(
    () => (panels.length > 0 ? `${headMarkup(meta, panels)}\n${gridMarkup(panels)}` : ''),
    [meta, panels],
  )
  const exportHtml = useMemo(
    () => (panels.length > 0 ? buildBoardDocument(meta, panels) : ''),
    [meta, panels],
  )

  const hasBoard = panels.length > 0
  const atCap = panels.length >= MAX_PANELS
  const runtime = totalRuntime(panels)

  const downloadHtml = () => {
    if (!hasBoard) return
    try {
      const name =
        `${(meta.title.trim() || 'storyboard').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'storyboard'}-contact-sheet`
      downloadBlob(new Blob([exportHtml], { type: 'text/html;charset=utf-8' }), `${name}.html`)
    } catch {
      toast.error('Could not build the download: try again')
    }
  }

  const copyHtml = async () => {
    if (!hasBoard) return
    const ok = await copyWithFeedback(exportHtml)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  const durationText =
    selected && durationDraft && durationDraft.id === selected.id ? durationDraft.text : selected ? String(selected.duration) : ''

  const onDurationChange = (raw: string) => {
    if (!selected) return
    setDurationDraft({ id: selected.id, text: raw })
    const trimmed = raw.trim()
    if (trimmed === '' || trimmed.endsWith('.')) return
    const v = Number(trimmed)
    if (!Number.isFinite(v)) return
    updatePanel(selected.id, { duration: clamp(v, DURATION_MIN, DURATION_MAX) })
  }

  const onDurationBlur = () => setDurationDraft(null)

  return (
    <div className="space-y-4">
      <style>{PREVIEW_CSS}</style>
      <style>{PRINT_CSS}</style>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={loadSample}><Clapperboard className="size-4" aria-hidden="true" /> Load the sample scene</Button>
          {hasBoard && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {panels.length} of {MAX_PANELS} {panels.length === 1 ? 'panel' : 'panels'} &middot; total runtime {formatRuntime(runtime)}
            </p>
          )}
        </div>
        {hasBoard && (
          <TwoStepClear
            question="Delete every panel and the stored board from this browser?"
            confirmLabel="Delete"
            keepLabel="Keep"
            onErase={wipeAll}
            testId="storyboard-clear"
            trigger={<><Trash2 className="size-4" aria-hidden="true" /> Clear everything</>}
          />
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The scene</p>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="storyboard-f-title">Scene title</Label>
                <Input id="storyboard-f-title" value={meta.title} onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))} placeholder="What the scene is called" maxLength={160} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="storyboard-f-logline">Logline</Label>
                <Input id="storyboard-f-logline" value={meta.logline} onChange={(e) => setMeta((m) => ({ ...m, logline: e.target.value }))} placeholder="One line under the title on the contact sheet" maxLength={220} className="mt-1.5" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="storyboard-panels">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">The panels</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {panels.length} of {MAX_PANELS}
              </p>
            </div>
            {hasBoard ? (
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {panels.map((p, i) => {
                  const isSelected = p.id === selectedId
                  const size = SHOT_SIZES.find((s) => s.code === p.shotSize) ?? SHOT_SIZES[2]
                  return (
                    <div key={p.id} className={cn('rounded-lg border p-2.5', isSelected ? 'border-primary/60 bg-primary/5' : 'bg-background')}>
                      <div className="flex items-start gap-1.5">
                        <button type="button" onClick={() => setSelectedId(p.id)} aria-current={isSelected ? 'true' : undefined} aria-label={`Edit shot ${i + 1}: ${p.title.trim() || 'Untitled shot'}`} className="min-w-0 flex-1 rounded-md text-left">
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Shot {i + 1}</span>
                          <span className="mt-0.5 block truncate text-sm">{p.title.trim() || 'Untitled shot'}</span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {size.code} &middot; {p.cameraMove} &middot; {fmtSeconds(p.duration)} &middot; {p.strokes.length} {p.strokes.length === 1 ? 'stroke' : 'strokes'}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <RowButton label={`Move shot ${i + 1} up`} disabled={i === 0} onClick={() => movePanel(p.id, -1)}><ArrowUp className="size-4" aria-hidden="true" /></RowButton>
                          <RowButton label={`Move shot ${i + 1} down`} disabled={i === panels.length - 1} onClick={() => movePanel(p.id, 1)}><ArrowDown className="size-4" aria-hidden="true" /></RowButton>
                          <RowButton label={`Duplicate shot ${i + 1}`} disabled={atCap} onClick={() => duplicatePanel(p.id)}><Copy className="size-4" aria-hidden="true" /></RowButton>
                          <RowButton label={`Delete shot ${i + 1}`} onClick={() => removePanel(p.id)}><Trash2 className="size-4" aria-hidden="true" /></RowButton>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                No panels yet. Add one below, or load the sample scene to see the shape.
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={addPanel} disabled={atCap}><Plus className="size-4" aria-hidden="true" /> Add a panel</Button>
            </div>
            {atCap ? (
              <p className="mt-2 text-xs text-amber-600" aria-live="polite">
                {MAX_PANELS} panels is the cap; a scene that long wants a second board anyway.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">
                Up to {MAX_PANELS} panels. Shot numbers renumber themselves when rows reorder; the selected panel edits below.
              </p>
            )}
          </div>

          {selected && (
            <div className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Shot {selectedIdx + 1} of {panels.length}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {selected.strokes.length} of {MAX_STROKES_PER_PANEL} strokes
                </p>
              </div>
              <div className="mt-3 space-y-3">
                <div>
                  <Label htmlFor="storyboard-f-panel-title">Shot title</Label>
                  <Input id="storyboard-f-panel-title" value={selected.title} onChange={(e) => updatePanel(selected.id, { title: e.target.value.slice(0, MAX_TITLE) })} placeholder="What this shot is called" maxLength={MAX_TITLE} className="mt-1.5" />
                </div>

                <div className="rounded-lg border bg-background p-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button type="button" variant={tool === 'pencil' ? 'default' : 'outline'} size="sm" className="h-11 sm:h-8" aria-pressed={tool === 'pencil'} onClick={() => setTool('pencil')}><Pencil className="size-4" aria-hidden="true" /> Pencil</Button>
                    <Button type="button" variant={tool === 'eraser' ? 'default' : 'outline'} size="sm" className="h-11 sm:h-8" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')}><Eraser className="size-4" aria-hidden="true" /> Eraser</Button>
                    <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                    {INKS.map((i) => (
                      <button
                        key={i.color}
                        type="button"
                        aria-label={`Ink: ${i.label}`}
                        aria-pressed={tool === 'pencil' && ink === i.color}
                        disabled={tool === 'eraser'}
                        onClick={() => { setInk(i.color); setTool('pencil') }}
                        className={cn('size-7 shrink-0 rounded-full border-2 disabled:opacity-40', tool === 'pencil' && ink === i.color ? 'border-foreground ring-2 ring-primary/40' : 'border-transparent')}
                        style={{ backgroundColor: i.color }}
                      />
                    ))}
                    <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                    {STROKE_WIDTHS.map((w) => (
                      <Button
                        key={w}
                        type="button"
                        variant={tool === 'pencil' && inkWidth === w ? 'default' : 'outline'}
                        size="sm"
                        className="h-11 px-2.5 sm:h-8"
                        aria-pressed={tool === 'pencil' && inkWidth === w}
                        aria-label={`Line width ${w}`}
                        disabled={tool === 'eraser'}
                        onClick={() => { setInkWidth(w); setTool('pencil') }}
                      >
                        {w}
                      </Button>
                    ))}
                    <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                    <Button type="button" variant="outline" size="sm" className="h-11 sm:h-8" onClick={undoStroke} disabled={selected.strokes.length === 0}><Undo2 className="size-4" aria-hidden="true" /> Undo</Button>
                    <Button type="button" variant="ghost" size="sm" className="h-11 text-muted-foreground sm:h-8" onClick={clearFrame} disabled={selected.strokes.length === 0}><X className="size-4" aria-hidden="true" /> Clear frame</Button>
                  </div>
                  <div ref={canvasWrapRef} className="relative mt-3 aspect-video w-full overflow-hidden rounded-lg border" style={{ backgroundColor: FRAME_BG }}>
                    <canvas
                      ref={canvasRef}
                      data-testid="storyboard-sketch"
                      className="absolute inset-0 size-full cursor-crosshair touch-none"
                      aria-label={`Sketch canvas for shot ${selectedIdx + 1} — draw with the pointer`}
                      onPointerDown={onCanvasPointerDown}
                      onPointerMove={onCanvasPointerMove}
                      onPointerUp={commitLive}
                      onPointerCancel={commitLive}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    Draw with the pointer. The eraser lifts whole strokes, not pixels; a frame holds {MAX_STROKES_PER_PANEL} strokes and a
                    stroke stops recording at {MAX_POINTS_PER_STROKE} points — sketches are simple line drawings, not paintings.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="storyboard-f-shot-size">Shot size</Label>
                    <select id="storyboard-f-shot-size" className="mt-1.5 h-9 w-full rounded-md border bg-background px-2 text-sm" value={selected.shotSize} onChange={(e) => updatePanel(selected.id, { shotSize: e.target.value as ShotSizeCode })}>
                      {SHOT_SIZES.map((s) => (<option key={s.code} value={s.code}>{s.code} &middot; {s.label}</option>))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="storyboard-f-camera-move">Camera move</Label>
                    <select id="storyboard-f-camera-move" className="mt-1.5 h-9 w-full rounded-md border bg-background px-2 text-sm" value={selected.cameraMove} onChange={(e) => updatePanel(selected.id, { cameraMove: e.target.value as CameraMove })}>
                      {CAMERA_MOVES.map((m) => (<option key={m} value={m}>{m}</option>))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="storyboard-f-duration">Duration</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {DURATION_MIN}&ndash;{DURATION_MAX} s, step {DURATION_STEP}
                    </span>
                  </div>
                  <Input id="storyboard-f-duration" type="number" inputMode="decimal" min={DURATION_MIN} max={DURATION_MAX} step={DURATION_STEP} value={durationText} onChange={(e) => onDurationChange(e.target.value)} onBlur={onDurationBlur} className="mt-1.5" />
                </div>

                <div>
                  <Label htmlFor="storyboard-f-audio">Audio / dialogue note</Label>
                  <Input id="storyboard-f-audio" value={selected.audio} onChange={(e) => updatePanel(selected.id, { audio: e.target.value.slice(0, MAX_NOTE) })} placeholder="What the scene hears" maxLength={MAX_NOTE} className="mt-1.5" />
                </div>

                <div>
                  <Label htmlFor="storyboard-f-action">Action note</Label>
                  <Textarea id="storyboard-f-action" value={selected.action} onChange={(e) => updatePanel(selected.id, { action: e.target.value.slice(0, MAX_NOTE) })} rows={2} placeholder="What happens in the frame" maxLength={MAX_NOTE} className="mt-1.5" />
                  <p className="mt-1.5 text-xs text-muted-foreground">Audio and action notes stop at {MAX_NOTE} characters each.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The contact sheet</p>
            <div className="mt-3 overflow-hidden rounded-2xl border bg-muted/40" data-testid="storyboard-preview">
              {hasBoard ? (
                <div id={PREVIEW_ROOT} dangerouslySetInnerHTML={{ __html: previewMarkup }} />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 p-6 text-center">
                  <Clapperboard className="size-5 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">No panels yet. Add one, or load the sample scene.</p>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Live preview: the same renderer output the export writes, scene header to last panel.</p>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="storyboard-export">
            <p className="text-xs font-medium text-muted-foreground">The export</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={downloadHtml} disabled={!hasBoard}><Download className="size-4" aria-hidden="true" /> Download the sheet</Button>
              <Button type="button" variant="outline" onClick={copyHtml} disabled={!hasBoard} aria-label="Copy the HTML">
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy the HTML'}
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              One standalone file with zero JavaScript: inline styles, a title header with the scene name, the panel count and the total
              runtime, and every sketch redrawn as an inline SVG polyline from the same vector strokes. It opens from disk or any static
              host, and the file says it carries no script.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The print path</p>
            <div className="mt-3">
              <Button type="button" variant="outline" onClick={() => window.print()} disabled={!hasBoard}><Printer className="size-4" aria-hidden="true" /> Print the sheet</Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              The contact sheet in a page-break-friendly grid on A4 landscape; a panel never splits across pages. The browser&rsquo;s own
              dialog does the PDF.
            </p>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits: {MAX_PANELS} panels is the cap, a frame holds at most {MAX_STROKES_PER_PANEL} strokes of {MAX_POINTS_PER_STROKE}{' '}
        points each (a stroke stops recording there), durations run {DURATION_MIN}&ndash;{DURATION_MAX} seconds in {DURATION_STEP} steps, shot
        titles stop at {MAX_TITLE} characters and the notes at {MAX_NOTE}. Sketches are simple line drawings — vector strokes with three inks
        and no fills, no shading, no images, not paintings — and they are the only picture a panel carries. The board persists under{' '}
        {STORAGE_KEY} in this browser only, one browser, no account, no sync. The neighbors are named: Screenplay Studio owns the words of the
        script, Frame Grab pulls stills from real footage, Video Studio edits recorded footage, and Wireframe Studio plans UI screens &mdash;
        this one plans the shots before filming, and nothing here touches the network.
      </p>

      <PrivacyStrip detail="Everything happens in this tab: the board is drawn, planned and exported locally, and the only thing stored is the board itself in this browser under one localStorage key." />

      {/* Print-only: the contact sheet, laid out from the same renderer
          output as the preview and the export. */}
      <div id={PRINT_ROOT} aria-hidden="true">
        {hasBoard && (
          <div className="sb-sheet">
            <div dangerouslySetInnerHTML={{ __html: headMarkup(meta, panels) }} />
            <div dangerouslySetInnerHTML={{ __html: gridMarkup(panels) }} />
          </div>
        )}
      </div>
    </div>
  )
}
