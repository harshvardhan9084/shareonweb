'use client'

// Collaborative whiteboard. Strokes sync live: while drawing, point batches
// are emitted every ~40ms; the relay appends them and mirrors to others.
// Shape tools (rectangle / ellipse / line / arrow) keep the same stroke
// format: their geometry is generated locally as a point batch and commits
// as ONE segment on release, so every peer renders it from points alone.
// A local presenter lock stops stray touches from drawing, and a symmetry
// toggle mirrors strokes around the board center — the mirror twin is just
// another normal stroke on the wire, so old receivers render it unchanged.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { RoomClient } from '@/lib/room-client'
import { getClientId } from '@/lib/room-client'
import { uid } from '@/components/platform/session-view'
import type { RoomSnapshot, Stroke } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import {
  ArrowUpRight,
  Circle,
  Download,
  Eraser,
  FileCode2,
  FlipHorizontal2,
  Keyboard,
  LayoutTemplate,
  Lock,
  LockOpen,
  Minus,
  Pencil,
  Redo2,
  Square,
  Trash2,
  Undo2,
  type LucideIcon,
} from 'lucide-react'
import { cn, humanError } from '@/lib/utils'

const COLORS = ['#18181b', '#059669', '#dc2626', '#d97706', '#7c3aed', '#0ea5e9']
const CANVAS_BG = '#ffffff'
const EMIT_INTERVAL_MS = 40
// Shape previews repaint on this clock instead of every pointermove — the
// preview is a full redraw, wasteful to run per-move on large boards.
const PREVIEW_INTERVAL_MS = 33
const MAX_STROKES = 4000 // the relay's cap — redraw() must not walk unbounded history
const MAX_STROKE_POINTS = 5000 // the relay's per-stroke trim cap — receivers stay in sync with it

// ---------------------------------------------------------------- wire hygiene
// Strokes are peer-controlled data: they are appended into local state and
// interpolated into SVG attributes on export, so every field is coerced on
// receipt with the same rules the relay applies to storage.
const STROKE_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/

/** Coerce one raw wire point into a finite [x, y] pair, or null to drop it. */
function coercePoint(raw: unknown): [number, number] | null {
  if (!Array.isArray(raw) || raw.length < 2) return null
  const x = Number(raw[0])
  const y = Number(raw[1])
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  return [x, y]
}

/**
 * Coerce a peer-supplied stroke (live segment or snapshot entry) into a
 * trusted Stroke: hex color (default ink otherwise), size clamped to the
 * slider's 2–24 range, mode whitelisted to draw/erase, and points validated
 * pair-by-pair, truncated at MAX_STROKE_POINTS like the relay trims storage.
 * Returns null when the entry cannot be attributed (missing strokeId).
 */
function coerceStrokePayload(payload: unknown): Stroke | null {
  if (typeof payload !== 'object' || payload === null) return null
  const raw = payload as Record<string, unknown>
  const strokeId = typeof raw.strokeId === 'string' && raw.strokeId ? raw.strokeId : ''
  if (!strokeId) return null
  const points: number[][] = []
  if (Array.isArray(raw.points)) {
    for (const p of raw.points) {
      if (points.length >= MAX_STROKE_POINTS) break
      const pair = coercePoint(p)
      if (pair) points.push(pair)
    }
  }
  return {
    strokeId,
    ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : '',
    color: typeof raw.color === 'string' && STROKE_COLOR_RE.test(raw.color) ? raw.color : COLORS[0],
    size: Math.min(24, Math.max(2, Number(raw.size) || 4)),
    mode: raw.mode === 'erase' ? 'erase' : 'draw',
    points,
  }
}

// ----------------------------------------------------------- symmetry mirror
// The mirror twin is a completely normal stroke: its points are the primary's
// reflected around the board's vertical center line, its id is the primary's
// id plus a '~m' suffix. uid() never emits '~' (UUID, or timestamp + base36),
// so the pairing is derivable in both directions with no registry, and
// receivers — old or new — render it through the unchanged coerce/draw path.
// Points are normalized [0, 1], so the reflection of x is 1 - x, the same
// reflection "width - x" describes in pixel space.
const MIRROR_SUFFIX = '~m'

function mirrorPoint(p: number[]): [number, number] {
  return [1 - p[0], p[1]]
}

/** Escape a string for safe use inside a double-quoted XML attribute — SVG
 * export interpolates peer-controlled values, so never trust them raw. */
function escapeXmlAttr(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    if (ch === '&') return '&amp;'
    if (ch === '<') return '&lt;'
    if (ch === '>') return '&gt;'
    if (ch === '"') return '&quot;'
    return '&#39;'
  })
}

type TemplateId = 'blank' | 'grid' | 'swimlane' | 'retro'

const TEMPLATES: Array<{ id: TemplateId; label: string; hint: string }> = [
  { id: 'blank', label: 'Blank', hint: 'No guide layer' },
  { id: 'grid', label: 'Grid', hint: 'Faint square guide lines' },
  { id: 'swimlane', label: 'Swimlane', hint: 'Three labeled column bands' },
  { id: 'retro', label: 'Retro board', hint: 'Went well / To improve / Ideas' },
]
const GUIDE_INK = 'rgba(24,24,27,0.08)'
const GUIDE_BAND_INK = 'rgba(24,24,27,0.045)'
const GUIDE_LABEL_INK = 'rgba(24,24,27,0.45)'
const GUIDE_FONT = 'ui-sans-serif, system-ui, sans-serif'

/** Paint the selected template's guide layer (background under the strokes). */
function drawGuides(ctx: CanvasRenderingContext2D, w: number, h: number, template: TemplateId) {
  if (template === 'blank') return
  ctx.save()
  if (template === 'grid') {
    ctx.strokeStyle = GUIDE_INK
    ctx.lineWidth = 1
    const cols = 16
    const rows = 10
    for (let i = 1; i < cols; i++) {
      const x = Math.round((i / cols) * w) + 0.5
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let j = 1; j < rows; j++) {
      const y = Math.round((j / rows) * h) + 0.5
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
  } else {
    const labels = template === 'swimlane' ? ['To do', 'Doing', 'Done'] : ['Went well', 'To improve', 'Ideas']
    const bandW = w / 3
    if (template === 'swimlane') {
      for (let i = 1; i < 3; i++) {
        const x = Math.round(i * bandW) + 0.5
        ctx.strokeStyle = GUIDE_INK
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      const headerH = Math.min(30, h * 0.09)
      ctx.fillStyle = GUIDE_BAND_INK
      for (let i = 0; i < 3; i++) ctx.fillRect(i * bandW + 1, 1, bandW - 2, headerH)
    } else {
      ctx.fillStyle = GUIDE_BAND_INK
      for (let i = 0; i < 3; i++) ctx.fillRect(i * bandW + 6, 6, bandW - 12, h - 12)
    }
    ctx.fillStyle = GUIDE_LABEL_INK
    ctx.font = `600 12px ${GUIDE_FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const labelY = template === 'swimlane' ? Math.min(30, h * 0.09) / 2 + 1 : 20
    for (let i = 0; i < 3; i++) ctx.fillText(labels[i], i * bandW + bandW / 2, labelY)
  }
  ctx.restore()
}

/** The same guide layer as SVG elements, so SVG export matches the PNG. */
function svgGuides(w: number, h: number, template: TemplateId): string {
  if (template === 'blank') return ''
  const el: string[] = []
  const text = (x: number, y: number, label: string) =>
    `<text x="${x}" y="${y}" font-family="${GUIDE_FONT}" font-size="12" font-weight="600" fill="${GUIDE_LABEL_INK}" text-anchor="middle" dominant-baseline="central">${label}</text>`
  if (template === 'grid') {
    const cols = 16
    const rows = 10
    for (let i = 1; i < cols; i++)
      el.push(`<line x1="${i / cols * w}" y1="0" x2="${i / cols * w}" y2="${h}" stroke="${GUIDE_INK}" stroke-width="1"/>`)
    for (let j = 1; j < rows; j++)
      el.push(`<line x1="0" y1="${j / rows * h}" x2="${w}" y2="${j / rows * h}" stroke="${GUIDE_INK}" stroke-width="1"/>`)
    return el.join('')
  }
  const labels = template === 'swimlane' ? ['To do', 'Doing', 'Done'] : ['Went well', 'To improve', 'Ideas']
  const bandW = w / 3
  if (template === 'swimlane') {
    const headerH = Math.min(30, h * 0.09)
    for (let i = 0; i < 3; i++)
      el.push(`<rect x="${i * bandW + 1}" y="1" width="${bandW - 2}" height="${headerH}" fill="${GUIDE_BAND_INK}"/>`)
    for (let i = 1; i < 3; i++)
      el.push(`<line x1="${i * bandW}" y1="0" x2="${i * bandW}" y2="${h}" stroke="${GUIDE_INK}" stroke-width="1"/>`)
  } else {
    for (let i = 0; i < 3; i++)
      el.push(`<rect x="${i * bandW + 6}" y="6" width="${bandW - 12}" height="${h - 12}" fill="${GUIDE_BAND_INK}"/>`)
  }
  const labelY = template === 'swimlane' ? Math.min(30, h * 0.09) / 2 + 1 : 20
  labels.forEach((label, i) => el.push(text(i * bandW + bandW / 2, labelY, label)))
  return el.join('')
}

// ------------------------------------------------------------ shape tools
// Shapes ship as PLAIN POINT BATCHES — the stroke format is untouched. Each
// generator below is pure geometry in the board's normalized [0, 1] space,
// so every peer renders the identical shape from points alone; the whole
// shape commits as ONE draw:segment under ONE stroke id on release.

type ShapeToolId = 'rect' | 'ellipse' | 'line' | 'arrow'
type ToolId = 'pen' | 'eraser' | ShapeToolId

const ELLIPSE_SAMPLES = 72

/** Toolbar tool switcher — a role="group" of aria-pressed buttons. */
const TOOLS: Array<{ id: ToolId; label: string; key: string; icon: LucideIcon }> = [
  { id: 'pen', label: 'Pen tool', key: 'P', icon: Pencil },
  { id: 'eraser', label: 'Eraser tool', key: 'E', icon: Eraser },
  { id: 'rect', label: 'Rectangle tool', key: 'R', icon: Square },
  { id: 'ellipse', label: 'Ellipse tool', key: 'O', icon: Circle },
  { id: 'line', label: 'Line tool', key: 'L', icon: Minus },
  { id: 'arrow', label: 'Arrow tool', key: 'A', icon: ArrowUpRight },
]

/** Rectangle: the four corners as a closed 5-point polyline. */
function rectPoints(a: [number, number], b: [number, number]): Array<[number, number]> {
  return [
    [a[0], a[1]],
    [b[0], a[1]],
    [b[0], b[1]],
    [a[0], b[1]],
    [a[0], a[1]],
  ]
}

/** Ellipse: 72 samples around the drag's bounding box, closed with a repeat
 * of the first point (the renderer draws open polylines). */
function ellipsePoints(a: [number, number], b: [number, number]): Array<[number, number]> {
  const cx = (a[0] + b[0]) / 2
  const cy = (a[1] + b[1]) / 2
  const rx = Math.abs(b[0] - a[0]) / 2
  const ry = Math.abs(b[1] - a[1]) / 2
  const pts: Array<[number, number]> = []
  for (let i = 0; i < ELLIPSE_SAMPLES; i++) {
    const t = (i / ELLIPSE_SAMPLES) * Math.PI * 2
    pts.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)])
  }
  pts.push([pts[0][0], pts[0][1]])
  return pts
}

/** Arrow: 2-point shaft plus two head wings in the SAME stroke, encoded as
 * [origin, tip, wing1, tip, wing2] — the tip is retraced between the wings
 * so the polyline draws two separate wing segments, not a chord across the
 * head. */
function arrowPoints(
  a: [number, number],
  b: [number, number],
  strokeWidth: number,
  w: number,
  h: number,
): Array<[number, number]> {
  const pts: Array<[number, number]> = [
    [a[0], a[1]],
    [b[0], b[1]],
  ]
  // The head is computed in screen pixels — 12–16 px scaled by stroke width
  // at a ~26° spread — so it looks right on THIS canvas, then stored
  // normalized; peers render the same points through the same mapping.
  const dx = (b[0] - a[0]) * w
  const dy = (b[1] - a[1]) * h
  if (Math.hypot(dx, dy) < 1) return pts
  const headLen = Math.max(12, Math.min(16, strokeWidth * 3))
  const spread = Math.PI / 7
  const angle = Math.atan2(dy, dx)
  for (const sign of [1, -1]) {
    const t = angle + Math.PI + sign * spread
    pts.push([b[0] + (Math.cos(t) * headLen) / w, b[1] + (Math.sin(t) * headLen) / h])
  }
  return [pts[0], pts[1], pts[2], pts[1], pts[3]]
}

/** Dispatch a shape drag to its generator (all points mode 'draw'). */
function buildShapePoints(
  kind: ShapeToolId,
  origin: [number, number],
  end: [number, number],
  strokeWidth: number,
  w: number,
  h: number,
): Array<[number, number]> {
  if (kind === 'rect') return rectPoints(origin, end)
  if (kind === 'ellipse') return ellipsePoints(origin, end)
  if (kind === 'line') return [[origin[0], origin[1]], [end[0], end[1]]]
  return arrowPoints(origin, end, strokeWidth, w, h)
}

// Cheat-sheet groups — lists only the shortcuts actually implemented in the
// key listener below. Clear-all is deliberately absent: it stays behind its
// confirmation dialog. Shape tools ship as point batches (see the shape
// generators above) — no new stroke format, so every key listed here maps
// to something that really ships.
const SHORTCUT_GROUPS: Array<{ title: string; items: Array<[string, string]> }> = [
  {
    title: 'Tools',
    items: [
      ['P', 'Switch to the pen (leaves eraser mode)'],
      ['E', 'Toggle the eraser on or off'],
      ['R', 'Rectangle tool'],
      ['O', 'Ellipse tool'],
      ['L', 'Line tool'],
      ['A', 'Arrow tool'],
      ['1–6', 'Pick a brush color'],
      ['[ / ]', 'Brush size down / up'],
    ],
  },
  {
    title: 'Actions',
    items: [
      ['Esc', 'Cancel the stroke you are drawing'],
      ['Ctrl Z / ⌘ Z', 'Undo your last stroke'],
      ['Ctrl ⇧ Z / Ctrl Y', 'Redo your last undo'],
    ],
  },
]

/** Same rule the platform keyboard layer uses: fields keep their keystrokes. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

interface CanvasPanelProps {
  client: RoomClient | null
  initialStrokes: Stroke[]
  connected: boolean
}

export function CanvasPanel({ client, initialStrokes, connected }: CanvasPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const strokesRef = useRef<Stroke[]>([])
  const currentRef = useRef<Stroke | null>(null)
  // The pointer that owns the active stroke — a second finger's moves and
  // ups must never mutate or commit a stroke they did not start.
  const activePointerIdRef = useRef<number | null>(null)
  const pendingRef = useRef<number[][]>([])
  const lastEmitRef = useRef(0)
  // In-flight SHAPE drag: the frozen tool kind plus the two anchor points.
  // While it is set, pointer moves rebuild the shape preview locally and
  // NOTHING is emitted — draw:segment is append-only, so streaming
  // intermediate shape snapshots would bake every abandoned corner into the
  // peers' polyline. The whole shape commits as one segment on release.
  const shapeDragRef = useRef<{ kind: ShapeToolId; origin: [number, number]; last: [number, number] } | null>(null)
  // The active gesture's mirror twin (symmetry on): created on pointerdown,
  // grown on every move, emitted on every flush, dropped on up/cancel. Null
  // for gestures drawn while symmetry is off.
  const mirrorStrokeRef = useRef<Stroke | null>(null)
  // Redo stack — full copies of own strokes this tab undid, newest last.
  // Each entry is one undo press: a symmetry gesture rides as a
  // [primary, twin] pair so a single redo restores both halves. Cleared on
  // any new stroke and whenever a snapshot rewrites the board.
  const redoStackRef = useRef<Stroke[][]>([])
  const lastPreviewRef = useRef(0)
  // Selected starter template — a purely local guide layer drawn under the
  // strokes; it never enters the draw:* protocol.
  const templateRef = useRef<TemplateId>('blank')
  // strokeIds this tab drew — survives reconnects and reloads (stable
  // clientId on the relay side), so Undo keeps working after either.
  const myStrokeIdsRef = useRef<Set<string>>(new Set())
  // The mount effect seeds the board from the mount-time snapshot by design —
  // later parent renders pass fresh array identities that must not re-seed it.
  const initialStrokesRef = useRef(initialStrokes)

  const [color, setColor] = useState(COLORS[0])
  const [size, setSize] = useState(4)
  const [erase, setErase] = useState(false)
  // Base tool in use while the eraser is off ('pen' = freehand).
  const [tool, setTool] = useState<'pen' | ShapeToolId>('pen')
  const [strokeCount, setStrokeCount] = useState(0)
  // Reactive mirrors for the undo/redo buttons' disabled states — the
  // underlying refs are not reactive.
  const [ownStrokeCount, setOwnStrokeCount] = useState(0)
  const [redoDepth, setRedoDepth] = useState(0)
  const [template, setTemplate] = useState<TemplateId>('blank')
  const [tplOpen, setTplOpen] = useState(false)
  // Presenter guard, strictly local/presentational: when locked, THIS device
  // ignores drawing entirely. Deliberately not shared state — other devices
  // keep drawing; it guards a live board against stray touches, nothing more.
  const [locked, setLocked] = useState(false)
  // Symmetry: while on, every gesture emits twice — the second batch is the
  // mirror twin under its own derived stroke id (see MIRROR_SUFFIX). Local to
  // this device, like the template guide layer.
  const [mirror, setMirror] = useState(false)
  const colorRef = useRef(color)
  const sizeRef = useRef(size)
  const eraseRef = useRef(erase)
  const toolRef = useRef(tool)
  const lockedRef = useRef(locked)
  const mirrorRef = useRef(mirror)
  // Keep the pointer handlers in sync without re-subscribing anything.
  useEffect(() => {
    colorRef.current = color
    sizeRef.current = size
    eraseRef.current = erase
    toolRef.current = tool
    lockedRef.current = locked
    mirrorRef.current = mirror
  }, [color, size, erase, tool, locked, mirror])
  // Active toolbar tool — the eraser overlays whatever base tool is picked.
  const activeTool: ToolId = erase ? 'eraser' : tool
  const ActiveIcon = TOOLS.find((t) => t.id === activeTool)?.icon ?? Pencil

  // ------------------------------------------------------------- rendering
  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const w = canvas.width / (window.devicePixelRatio || 1)
    const h = canvas.height / (window.devicePixelRatio || 1)
    ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0)
    ctx.fillStyle = CANVAS_BG
    ctx.fillRect(0, 0, w, h)
    drawGuides(ctx, w, h, templateRef.current)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const stroke of strokesRef.current) {
      if (stroke.points.length === 0) continue
      ctx.strokeStyle = stroke.mode === 'erase' ? CANVAS_BG : stroke.color
      ctx.lineWidth = stroke.size * (stroke.mode === 'erase' ? 4 : 1)
      ctx.beginPath()
      const [x0, y0] = stroke.points[0]
      ctx.moveTo(x0 * w, y0 * h)
      if (stroke.points.length === 1) {
        ctx.lineTo(x0 * w + 0.01, y0 * h + 0.01)
      } else {
        for (let i = 1; i < stroke.points.length; i++) {
          const [x, y] = stroke.points[i]
          ctx.lineTo(x * w, y * h)
        }
      }
      ctx.stroke()
    }
  }, [])

  // Template switch — repaint the guide layer under the existing strokes.
  useEffect(() => {
    templateRef.current = template
    redraw()
  }, [template, redraw])

  // Canvas sizing (DPR aware) + initial strokes.
  useEffect(() => {
    strokesRef.current = initialStrokesRef.current
      .map((s) => coerceStrokePayload(s))
      .filter((s): s is Stroke => s !== null)
    // Claim strokes this tab drew before a reload — the first snapshot can
    // arrive before this panel subscribes to 'state', so the mount prop is
    // the only chance to attribute them (stable clientId tagging).
    const mine = getClientId()
    myStrokeIdsRef.current = new Set(
      strokesRef.current.filter((s) => s.ownerId === mine).map((s) => s.strokeId),
    )
    setStrokeCount(strokesRef.current.length)
    setOwnStrokeCount(myStrokeIdsRef.current.size)
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = wrap.getBoundingClientRect()
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.width * 0.62 * dpr)
      canvas.style.height = `${Math.round(rect.width * 0.62)}px`
      redraw()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [redraw])

  /** Adopt the server's board as the single source of truth. */
  const reconcile = useCallback(
    (snapStrokes: Stroke[]) => {
      const current = currentRef.current
      strokesRef.current = snapStrokes
        .map((s) => coerceStrokePayload(s))
        .filter((s): s is Stroke => s !== null)
      // An in-flight stroke may not be in the snapshot yet (its segments are
      // still flushing / were lost with a relay restart) — keep it alive; the
      // next flush re-creates it server-side under the same strokeId.
      if (current && !strokesRef.current.some((s) => s.strokeId === current.strokeId)) {
        strokesRef.current.push(current)
      }
      // Same grace for the symmetry twin mid-gesture: its flushed batches
      // must keep appending to a living stroke after a resync.
      const twin = mirrorStrokeRef.current
      if (twin && !strokesRef.current.some((s) => s.strokeId === twin.strokeId)) {
        strokesRef.current.push(twin)
      }
      if (strokesRef.current.length > MAX_STROKES) {
        strokesRef.current = strokesRef.current.slice(-MAX_STROKES)
      }
      const present = new Set(strokesRef.current.map((s) => s.strokeId))
      myStrokeIdsRef.current = new Set(
        [...myStrokeIdsRef.current].filter((id) => present.has(id)),
      )
      // Re-claim strokes this tab drew in a previous connection/reload —
      // the relay now tags them with the stable clientId.
      const mine = getClientId()
      for (const s of strokesRef.current) {
        if (s.ownerId === mine) myStrokeIdsRef.current.add(s.strokeId)
      }
      // The server's board is the new ground truth — a stored redo describes
      // the pre-resync history, which may no longer match what the relay
      // holds. Drop the stack rather than risk replaying ghosts.
      redoStackRef.current = []
      setRedoDepth(0)
      setOwnStrokeCount(myStrokeIdsRef.current.size)
      setStrokeCount(strokesRef.current.length)
      redraw()
    },
    [redraw],
  )

  // Remote strokes from the relay.
  useEffect(() => {
    if (!client) return
    const off1 = client.on('drawsegment', (payload) => {
      // Never trust the wire: coerce before the segment touches the board —
      // a malformed or hostile payload is dropped or truncated, never
      // spread into the stroke arrays (a spread of a huge array throws).
      const seg = coerceStrokePayload(payload)
      if (!seg) return
      const stroke = strokesRef.current.find((s) => s.strokeId === seg.strokeId)
      if (stroke) {
        for (const p of seg.points) {
          if (stroke.points.length >= MAX_STROKE_POINTS) break
          stroke.points.push(p)
        }
      } else {
        strokesRef.current.push(seg)
        if (strokesRef.current.length > MAX_STROKES) {
          strokesRef.current = strokesRef.current.slice(-MAX_STROKES)
        }
        setStrokeCount(strokesRef.current.length)
      }
      redraw()
    })
    const off2 = client.on('drawundo', (payload) => {
      const { strokeId } = payload as { strokeId: string }
      strokesRef.current = strokesRef.current.filter((s) => s.strokeId !== strokeId)
      setStrokeCount(strokesRef.current.length)
      redraw()
    })
    const off3 = client.on('drawcleared', () => {
      strokesRef.current = []
      redoStackRef.current = [] // the board is gone server-side — redo would resurrect ghosts
      setRedoDepth(0)
      setStrokeCount(0)
      redraw()
    })
    // Mid-session resync: every (re)join answers with an authoritative
    // snapshot. Without this, strokes drawn by others during an outage never
    // appear, and after a relay restart this board keeps ghost strokes that
    // no longer exist server-side while new joiners see an empty board.
    const off4 = client.on('state', (payload) => {
      const snap = payload as RoomSnapshot
      reconcile(Array.isArray(snap.strokes) ? snap.strokes : [])
    })
    return () => {
      off1()
      off2()
      off3()
      off4()
    }
  }, [client, redraw, reconcile])

  // -------------------------------------------------------------- drawing
  function normPoint(e: React.PointerEvent<HTMLCanvasElement>): [number, number] {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
    return [x, y]
  }

  function drawIncremental(from: number[], to: number[], stroke: Stroke) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.width / dpr
    const h = canvas.height / dpr
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = stroke.mode === 'erase' ? CANVAS_BG : stroke.color
    ctx.lineWidth = stroke.size * (stroke.mode === 'erase' ? 4 : 1)
    ctx.beginPath()
    ctx.moveTo(from[0] * w, from[1] * h)
    ctx.lineTo(to[0] * w, to[1] * h)
    ctx.stroke()
  }

  function flushPending() {
    const current = currentRef.current
    if (!current || !client || pendingRef.current.length === 0) return
    const points = pendingRef.current
    pendingRef.current = []
    client.sendDrawSegment({ strokeId: current.strokeId, ownerId: '', color: current.color, size: current.size, mode: current.mode, points })
    // Symmetry: the twin rides along as its own normal batch under its own
    // id — receivers render it unchanged, exactly like the primary.
    const twin = mirrorStrokeRef.current
    if (twin) {
      client.sendDrawSegment({
        strokeId: twin.strokeId,
        ownerId: '',
        color: twin.color,
        size: twin.size,
        mode: twin.mode,
        points: points.map(mirrorPoint),
      })
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    // Presenter lock, local to this device: the board ignores drawing so a
    // stray palm or passer-by touch cannot emit a stroke everyone receives.
    if (lockedRef.current) return
    // Offline the board is view-only: strokes would be fire-and-forget into a
    // dead socket and silently vanish, so pointer drawing is blocked instead.
    if (!client || !connected) return
    // Single-stroke-at-a-time (palm rejection): a second finger's down is
    // ignored while a stroke is active — interleaving two pointers over one
    // shared current/pending pair would emit stroke A's points under stroke
    // B's id and commit the wrong stroke on release.
    if (currentRef.current) return
    // setPointerCapture can throw for synthetic/test pointers — drawing must
    // never depend on it succeeding.
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // ignore — pointermove events still fire while the pointer is over us
    }
    const p = normPoint(e)
    const strokeId = uid()
    const stroke: Stroke = {
      strokeId,
      ownerId: getClientId(),
      color: colorRef.current,
      size: sizeRef.current,
      mode: eraseRef.current ? 'erase' : 'draw',
      points: [p],
    }
    currentRef.current = stroke
    activePointerIdRef.current = e.pointerId
    // Symmetry twin: a normal stroke under a derived fresh id, pushed BEFORE
    // the primary so the primary stays the gesture's last stroke — undo()
    // walks the array from the end and meets the primary first.
    if (mirrorRef.current) {
      mirrorStrokeRef.current = {
        strokeId: strokeId + MIRROR_SUFFIX,
        ownerId: getClientId(),
        color: colorRef.current,
        size: sizeRef.current,
        mode: eraseRef.current ? 'erase' : 'draw',
        points: [mirrorPoint(p)],
      }
      strokesRef.current.push(mirrorStrokeRef.current)
      myStrokeIdsRef.current.add(mirrorStrokeRef.current.strokeId)
    }
    strokesRef.current.push(stroke)
    if (strokesRef.current.length > MAX_STROKES) {
      strokesRef.current = strokesRef.current.slice(-MAX_STROKES)
    }
    myStrokeIdsRef.current.add(stroke.strokeId)
    // Shapes stream nothing while dragging: the preview is local-only until
    // pointerup commits the final geometry as one segment (see onPointerUp).
    const baseTool = toolRef.current
    const kind: ShapeToolId | null = !eraseRef.current && baseTool !== 'pen' ? baseTool : null
    shapeDragRef.current = kind ? { kind, origin: p, last: p } : null
    pendingRef.current = kind ? [] : [p]
    setStrokeCount(strokesRef.current.length)
    setOwnStrokeCount(myStrokeIdsRef.current.size)
    // A fresh stroke invalidates redo — standard editor semantics.
    redoStackRef.current = []
    setRedoDepth(0)
    drawIncremental([p[0] - 0.001, p[1] - 0.001], p, stroke)
    const twin = mirrorStrokeRef.current
    if (twin) {
      const mp = mirrorPoint(p)
      drawIncremental([mp[0] - 0.001, mp[1] - 0.001], mp, twin)
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const current = currentRef.current
    if (!current) return
    // Only the pointer that started the stroke may move it — a resting palm
    // or second finger must not mutate the active geometry.
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return
    const p = normPoint(e)
    const drag = shapeDragRef.current
    if (drag) {
      drag.last = p
      const last = current.points[current.points.length - 1]
      if (Math.abs(last[0] - p[0]) < 0.0015 && Math.abs(last[1] - p[1]) < 0.0015) return
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      // Rebuild the whole shape from the two anchors and swap it in — the
      // preview renders through the normal stroke pipeline via redraw().
      current.points = buildShapePoints(
        drag.kind,
        drag.origin,
        p,
        current.size,
        canvas.width / dpr,
        canvas.height / dpr,
      )
      // The twin previews mirrored through the same stroke pipeline.
      const twin = mirrorStrokeRef.current
      if (twin) twin.points = current.points.map(mirrorPoint)
      const now = performance.now()
      if (now - lastPreviewRef.current > PREVIEW_INTERVAL_MS) {
        lastPreviewRef.current = now
        redraw()
      }
      return
    }
    const last = current.points[current.points.length - 1]
    if (Math.abs(last[0] - p[0]) < 0.0015 && Math.abs(last[1] - p[1]) < 0.0015) return
    current.points.push(p)
    pendingRef.current.push(p)
    drawIncremental(last, p, current)
    // The symmetry twin grows in lockstep, mirrored around the center line.
    const twin = mirrorStrokeRef.current
    if (twin) {
      const mp = mirrorPoint(p)
      const mlast = twin.points[twin.points.length - 1]
      twin.points.push(mp)
      drawIncremental(mlast, mp, twin)
    }
    const now = performance.now()
    if (now - lastEmitRef.current > EMIT_INTERVAL_MS) {
      lastEmitRef.current = now
      flushPending()
    }
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    // A stray pointer (second finger lifting, palm leaving the glass) must
    // not commit the stroke owned by another pointerId.
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) return
    if (activePointerIdRef.current === e.pointerId) activePointerIdRef.current = null
    const current = currentRef.current
    if (!current) return
    const drag = shapeDragRef.current
    if (drag) {
      shapeDragRef.current = null
      // A click without a drag would emit a zero-length polyline, which no
      // renderer paints — collapse it to a single dot point instead.
      if (
        Math.abs(drag.last[0] - drag.origin[0]) < 0.002 &&
        Math.abs(drag.last[1] - drag.origin[1]) < 0.002
      ) {
        current.points = [drag.origin]
        const twin = mirrorStrokeRef.current
        if (twin) twin.points = [mirrorPoint(drag.origin)]
      }
      // One final batch: the whole shape rides as ONE segment under its ONE
      // stroke id, so peers receive the exact final geometry in a single
      // append and undo removes the shape as a whole. The twin's mirrored
      // batch rides along inside flushPending().
      pendingRef.current = [...current.points]
      flushPending()
      currentRef.current = null
      mirrorStrokeRef.current = null
      redraw()
      return
    }
    flushPending()
    currentRef.current = null
    mirrorStrokeRef.current = null
  }

  // -------------------------------------------------------------- actions
  async function undo() {
    if (!client) return
    for (let i = strokesRef.current.length - 1; i >= 0; i--) {
      const s = strokesRef.current[i]
      if (!myStrokeIdsRef.current.has(s.strokeId)) continue
      let removed = false
      try {
        removed = await client.undoStroke(s.strokeId)
      } catch {
        toast.error('Could not undo, check the connection.')
        return
      }
      // Symmetry pairs leave together: the twin id derives from the primary's
      // (or vice versa), so whichever half undo meets first takes the other
      // with it. A twin the relay never saw simply acks as already gone.
      const sIsTwin = s.strokeId.endsWith(MIRROR_SUFFIX)
      const twinId = sIsTwin
        ? s.strokeId.slice(0, -MIRROR_SUFFIX.length)
        : s.strokeId + MIRROR_SUFFIX
      const twin = strokesRef.current.find((x) => x.strokeId === twinId)
      let twinCopy: Stroke | null = null
      if (twin && myStrokeIdsRef.current.has(twinId)) {
        try {
          const twinRemoved = await client.undoStroke(twinId)
          if (twinRemoved) twinCopy = { ...twin, points: [...twin.points] }
          // Acked (removed or already gone server-side) — drop it locally too.
          strokesRef.current = strokesRef.current.filter((x) => x.strokeId !== twinId)
          myStrokeIdsRef.current.delete(twinId)
        } catch {
          // The twin is still live server-side — leave it on the board; the
          // next undo removes it as a plain stroke of its own.
          toast.error('Could not undo the mirrored twin — it may reappear.')
        }
      }
      // Only a stroke the relay actually removed is redoable — if it was
      // already gone (relay restart, someone's clear), re-emitting it later
      // would resurrect a ghost the board no longer holds.
      const sCopy = removed ? { ...s, points: [...s.points] } : null
      // Redo entries keep the primary first so redo() can re-derive the
      // twin's id from the fresh primary id it generates.
      const primaryCopy = sIsTwin ? twinCopy : sCopy
      const mirrorCopy = sIsTwin ? sCopy : twinCopy
      const redoEntry: Stroke[] = []
      if (primaryCopy) redoEntry.push(primaryCopy)
      if (mirrorCopy) redoEntry.push(mirrorCopy)
      if (redoEntry.length > 0) {
        redoStackRef.current = [...redoStackRef.current, redoEntry]
        setRedoDepth(redoStackRef.current.length)
      }
      // Acked (removed or already gone server-side) — drop it locally too.
      strokesRef.current = strokesRef.current.filter((x) => x.strokeId !== s.strokeId)
      myStrokeIdsRef.current.delete(s.strokeId)
      setStrokeCount(strokesRef.current.length)
      setOwnStrokeCount(myStrokeIdsRef.current.size)
      redraw()
      return
    }
  }

  /**
   * Redo the last gesture this tab undid. Re-emitted with a FRESH stroke
   * id on purpose: the relay does not dedupe ids — draw:segment APPENDS
   * points to any stroke still living under the id it receives, so reusing
   * the undone id could double the geometry wherever the undo event was
   * missed (flaky peer, resync race). A fresh id makes redo an
   * unconditional create; undo rights survive via the stable clientId
   * ownership, exactly like any other stroke. Symmetry pairs re-enter
   * together: the first stroke takes the fresh primary id and the twin
   * (stored id ends with the mirror suffix) derives its id from it, so the
   * pair stays linked for the next undo.
   */
  function redo() {
    // Fire-and-forget emit like any stroke commit — offline it would strand
    // a local-only ghost, so redo (unlike undo) stays a connected action.
    if (!client || !connected) return
    const entry = redoStackRef.current[redoStackRef.current.length - 1]
    if (!entry || entry.length === 0) return
    redoStackRef.current = redoStackRef.current.slice(0, -1)
    setRedoDepth(redoStackRef.current.length)
    const primaryId = uid()
    entry.forEach((saved, index) => {
      const strokeId =
        index === 0
          ? primaryId
          : saved.strokeId.endsWith(MIRROR_SUFFIX)
            ? primaryId + MIRROR_SUFFIX
            : uid()
      const stroke: Stroke = {
        strokeId,
        ownerId: getClientId(),
        color: saved.color,
        size: saved.size,
        mode: saved.mode,
        points: saved.points.map((p) => [p[0], p[1]]),
      }
      strokesRef.current.push(stroke)
      if (strokesRef.current.length > MAX_STROKES) {
        strokesRef.current = strokesRef.current.slice(-MAX_STROKES)
      }
      myStrokeIdsRef.current.add(stroke.strokeId)
      client.sendDrawSegment({
        strokeId: stroke.strokeId,
        ownerId: '',
        color: stroke.color,
        size: stroke.size,
        mode: stroke.mode,
        points: stroke.points,
      })
    })
    setStrokeCount(strokesRef.current.length)
    setOwnStrokeCount(myStrokeIdsRef.current.size)
    redraw()
  }

  /**
   * Esc while a stroke is mid-draw: stop it locally and ask the relay to drop
   * any segments that already flushed. The relay acks undo for strokes it
   * never saw, so cancelling before the first flush is a no-op server-side.
   */
  function cancelStroke() {
    const current = currentRef.current
    if (!current) return
    shapeDragRef.current = null
    currentRef.current = null
    activePointerIdRef.current = null
    pendingRef.current = []
    const twin = mirrorStrokeRef.current
    mirrorStrokeRef.current = null
    const doomed = twin ? [current.strokeId, twin.strokeId] : [current.strokeId]
    strokesRef.current = strokesRef.current.filter((s) => !doomed.includes(s.strokeId))
    for (const id of doomed) myStrokeIdsRef.current.delete(id)
    setStrokeCount(strokesRef.current.length)
    setOwnStrokeCount(myStrokeIdsRef.current.size)
    redraw()
    if (!client) return
    client.undoStroke(current.strokeId).catch(() => {
      toast.error('Could not cancel the stroke on the server — it may reappear.')
    })
    if (twin) {
      client.undoStroke(twin.strokeId).catch(() => {
        toast.error('Could not cancel the mirrored twin on the server — it may reappear.')
      })
    }
  }

  // The window key listener below always calls the latest undo / cancel — the
  // functions are re-created every render, so keep the refs fresh after each one.
  const undoRef = useRef(undo)
  const cancelStrokeRef = useRef(cancelStroke)
  const redoRef = useRef(redo)
  useEffect(() => {
    undoRef.current = undo
    cancelStrokeRef.current = cancelStroke
    redoRef.current = redo
  })

  // Keyboard shortcuts for the toolbar's non-destructive tools. Same rules of
  // engagement as the platform keyboard layer: never while typing in a field
  // (the undo/redo chords included, so native text undo keeps working inside
  // inputs), never while a dialog is open.
  // Held keys never repeat a tool or mode switch (P / E / R / O / L / A / Esc); size and color
  // keys may repeat. Clear-all is button-only — it must keep its confirmation
  // dialog. There is no selection on this board, so Del/Backspace have no
  // honest target and are left to the browser.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target
      const inDialog =
        target instanceof HTMLElement && target.closest('[role="dialog"]') != null
      if (e.metaKey || e.ctrlKey) {
        const key = e.key.toLowerCase()
        // Undo/redo chords obey the same typing-target rule as the plain
        // keys: inside a field the browser's native text undo must survive.
        if (!inDialog && !e.altKey && !isTypingTarget(target)) {
          if (key === 'z') {
            e.preventDefault()
            if (e.shiftKey) void redoRef.current()
            else void undoRef.current()
          } else if (key === 'y') {
            e.preventDefault()
            void redoRef.current()
          }
        }
        return
      }
      if (e.altKey || inDialog || isTypingTarget(target)) return
      if (e.key === 'e' || e.key === 'E') {
        if (e.repeat) return
        setErase((prev) => !prev)
      } else if (e.key === 'p' || e.key === 'P') {
        if (e.repeat) return
        setErase(false)
        setTool('pen')
      } else if (e.key === 'r' || e.key === 'R') {
        if (e.repeat) return
        setErase(false)
        setTool('rect')
      } else if (e.key === 'o' || e.key === 'O') {
        if (e.repeat) return
        setErase(false)
        setTool('ellipse')
      } else if (e.key === 'l' || e.key === 'L') {
        if (e.repeat) return
        setErase(false)
        setTool('line')
      } else if (e.key === 'a' || e.key === 'A') {
        if (e.repeat) return
        setErase(false)
        setTool('arrow')
      } else if (e.key === 'Escape') {
        if (e.repeat) return
        cancelStrokeRef.current()
      } else if (e.key === '[') {
        setSize((prev) => Math.max(2, prev - 1))
      } else if (e.key === ']') {
        setSize((prev) => Math.min(24, prev + 1))
      } else if (e.key >= '1' && e.key <= '6') {
        const c = COLORS[Number(e.key) - 1]
        if (c) {
          setErase(false)
          setColor(c)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  async function clearAll() {
    if (!client) return
    try {
      await client.clearDrawing()
      strokesRef.current = []
      myStrokeIdsRef.current.clear()
      redoStackRef.current = [] // wiped on purpose — nothing left to re-emit
      setRedoDepth(0)
      setOwnStrokeCount(0)
      setStrokeCount(0)
      redraw()
      toast.success('Board cleared for everyone.')
    } catch (err) {
      toast.error(humanError(err, 'Could not clear the board.'))
    }
  }

  function exportPng() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not encode the image — try again.')
        return
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `shareonweb-canvas-${Date.now()}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
    }, 'image/png')
  }

  // SVG export: same scene as the PNG — white board, the template guide layer
  // (when one is selected) and every stroke as a path, same viewBox.
  function exportSvg() {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = Math.round(canvas.width / dpr)
    const h = Math.round(canvas.height / dpr)
    const px = (n: number) => Number(n.toFixed(2))
    const paths = strokesRef.current
      .filter((s) => s.points.length > 0)
      .map((s) => {
        const [x0, y0] = s.points[0]
        const d =
          s.points.length === 1
            ? `M ${px(x0 * w)},${px(y0 * h)} L ${px(x0 * w + 0.01)},${px(y0 * h + 0.01)}`
            : `M ${s.points.map(([x, y]) => `${px(x * w)},${px(y * h)}`).join(' L ')}`
        const erase = s.mode === 'erase'
        // Peer-controlled color goes through the attribute escaper even
        // though ingest already whitelists it — defense in depth for the
        // downloaded file.
        const ink = escapeXmlAttr(erase ? CANVAS_BG : s.color)
        return `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${s.size * (erase ? 4 : 1)}" stroke-linecap="round" stroke-linejoin="round"/>`
      })
      .join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${CANVAS_BG}"/>${svgGuides(w, h, templateRef.current)}${paths}</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shareonweb-canvas-${Date.now()}.svg`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  // Tool switcher: the eraser overlays the picked tool; picking a real tool
  // leaves eraser mode (same as the P key).
  function selectTool(id: ToolId) {
    if (id === 'eraser') {
      setErase((prev) => !prev)
      return
    }
    setTool(id)
    setErase(false)
  }

  return (
    <div className="space-y-3">
      {/* starter templates — visible at the empty board, or via the Templates button later */}
      {(strokeCount === 0 || tplOpen) && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-3 py-2.5"
          role="group"
          aria-label="Canvas starter templates"
        >
          <span className="text-xs font-medium text-muted-foreground">Start from:</span>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`tpl-${t.id}`}
              aria-pressed={template === t.id}
              title={t.hint}
              onClick={() => setTemplate(t.id)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                template === t.id
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-muted/50 text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
              )}
            >
              {t.label}
            </button>
          ))}
          <span className="text-[11px] text-muted-foreground">
            Templates lay a faint guide layer under your strokes — local to this device, the live sync is untouched.
          </span>
        </div>
      )}

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 rounded-xl border bg-card p-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-lg border',
              erase ? 'bg-muted text-muted-foreground' : 'bg-primary/10 text-primary',
            )}
            aria-hidden="true"
          >
            <ActiveIcon className="size-4" />
          </span>
          <div className="flex gap-1.5" role="radiogroup" aria-label="Brush color">
            {COLORS.map((c) => (
              <button
                key={c}
                role="radio"
                aria-checked={color === c && !erase}
                aria-label={`Color ${c}`}
                disabled={erase || locked}
                onClick={() => setColor(c)}
                className={cn(
                  'size-9 -m-0.5 rounded-full border transition-transform focus-visible:outline-2 focus-visible:outline-ring',
                  color === c && !erase ? 'scale-110 border-foreground/60 ring-2 ring-ring' : 'hover:scale-105',
                  (erase || locked) && 'opacity-40',
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Drawing tool">
            {TOOLS.map((t) => {
              const active = activeTool === t.id
              const ToolIcon = t.icon
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`canvas-tool-${t.id}`}
                  aria-pressed={active}
                  aria-label={t.label}
                  title={`${t.label} (${t.key})`}
                  disabled={locked}
                  onClick={() => selectTool(t.id)}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                    active
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-border bg-muted/50 text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
                    locked && 'opacity-40',
                  )}
                >
                  <ToolIcon className="size-4" aria-hidden="true" />
                </button>
              )
            })}
          </div>
          {/* presenter guard + symmetry — both toggles live and die with this device */}
          <div className="flex gap-1.5" role="group" aria-label="Board lock and symmetry">
            <button
              type="button"
              data-testid="canvas-lock"
              aria-pressed={locked}
              aria-label="Lock the board so stray touches cannot draw"
              title={
                locked
                  ? 'Drawing is locked on this device only — click to unlock'
                  : 'Lock the board so stray touches cannot draw (locks this device only)'
              }
              onClick={() => setLocked((v) => !v)}
              className={cn(
                'flex size-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                locked
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-muted/50 text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
              )}
            >
              {locked ? (
                <Lock className="size-4" aria-hidden="true" />
              ) : (
                <LockOpen className="size-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              data-testid="canvas-symmetry"
              aria-pressed={mirror}
              aria-label="Mirror every stroke around the board center"
              title="Symmetry: each stroke is duplicated, mirrored around the board's vertical center line (this device only)"
              onClick={() => setMirror((v) => !v)}
              className={cn(
                'flex size-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                mirror
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-muted/50 text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
              )}
            >
              <FlipHorizontal2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex min-w-40 items-center gap-2.5">
          <span className="text-xs text-muted-foreground">Size</span>
          <Slider
            value={[size]}
            min={2}
            max={24}
            step={1}
            disabled={locked}
            onValueChange={(v) => setSize(v[0] ?? 4)}
            className="w-28"
            aria-label="Brush size"
          />
          <span className="w-6 text-center font-mono text-xs">{size}</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {strokeCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-full"
              onClick={() => setTplOpen((v) => !v)}
              aria-expanded={tplOpen}
              aria-label="Show template picker"
              data-testid="canvas-templates-toggle"
            >
              <LayoutTemplate className="size-4" aria-hidden="true" /> Templates
            </Button>
          )}
          <Dialog>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 rounded-full"
                data-testid="canvas-shortcuts"
                aria-label="Whiteboard keyboard shortcuts"
              >
                <Keyboard className="size-4" aria-hidden="true" /> Shortcuts
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-display">Whiteboard shortcuts</DialogTitle>
                <DialogDescription>
                  Only the tools this panel already has, mapped to keys. Single keys never
                  fire while you are typing in a field, and clearing the board always asks
                  first.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {SHORTCUT_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {group.title}
                    </p>
                    <ul className="divide-y overflow-hidden rounded-lg border">
                      {group.items.map(([keys, what]) => (
                        <li key={keys} className="flex items-center gap-3 px-3 py-2 text-sm">
                          <kbd className="min-w-16 shrink-0 rounded border bg-muted px-1.5 py-0.5 text-center font-mono text-xs">
                            {keys}
                          </kbd>
                          <span className="text-muted-foreground">{what}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5"
            onClick={undo}
            disabled={!connected || ownStrokeCount === 0}
            aria-label="Undo your last stroke"
            data-testid="canvas-undo"
          >
            <Undo2 className="size-4" aria-hidden="true" /> Undo
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5"
            onClick={redo}
            disabled={!connected || redoDepth === 0}
            aria-label="Redo your last undone stroke"
            data-testid="canvas-redo"
          >
            <Redo2 className="size-4" aria-hidden="true" /> Redo
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5"
            onClick={exportPng}
            aria-label="Export the board as a PNG image"
            data-testid="canvas-export-png"
          >
            <Download className="size-4" aria-hidden="true" /> PNG
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 gap-1.5"
            onClick={exportSvg}
            aria-label="Export the board as an SVG image"
            data-testid="canvas-export-svg"
          >
            <FileCode2 className="size-4" aria-hidden="true" /> SVG
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-9 gap-1.5 text-destructive hover:text-destructive"
                disabled={strokeCount === 0}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Clear
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear the board for everyone?</AlertDialogTitle>
                <AlertDialogDescription>
                  All strokes disappear on every device in this session. This cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={clearAll}>Clear board</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* board */}
      <div ref={wrapRef} className="relative overflow-hidden rounded-xl border shadow-sm">
        <canvas
          ref={canvasRef}
          className={cn(
            'block w-full touch-none bg-white',
            locked || !connected ? 'cursor-not-allowed' : 'cursor-crosshair',
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
          aria-label="Shared whiteboard. Draw with mouse, touch or stylus."
        />
        {!connected && (
          // stage is always dark — bright shade, not the theme-dependent token
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-x-0 top-0 z-10 border-b border-warning/40 bg-warning/15 px-3 py-1.5 text-center text-xs font-medium text-amber-300"
          >
            The board is offline — strokes won't reach others. Undo still works.
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Every stroke appears live on all devices in the session. Works with finger, stylus, trackpad or mouse.
      </p>
    </div>
  )
}
