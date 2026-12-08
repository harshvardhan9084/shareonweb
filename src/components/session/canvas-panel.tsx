'use client'

// Collaborative whiteboard. Strokes sync live: while drawing, point batches
// are emitted every ~40ms; the relay appends them and mirrors to others.

import { useCallback, useEffect, useRef, useState } from 'react'
import type { RoomClient } from '@/lib/room-client'
import { getClientId } from '@/lib/room-client'
import { uid } from '@/components/platform/session-view'
import type { RoomSnapshot, Stroke } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Toggle } from '@/components/ui/toggle'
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
import { Download, Eraser, FileCode2, Keyboard, LayoutTemplate, Pencil, Trash2, Undo2 } from 'lucide-react'
import { cn, humanError } from '@/lib/utils'

const COLORS = ['#18181b', '#059669', '#dc2626', '#d97706', '#7c3aed', '#0ea5e9']
const CANVAS_BG = '#ffffff'
const EMIT_INTERVAL_MS = 40
const MAX_STROKES = 4000 // the relay's cap — redraw() must not walk unbounded history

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

// Cheat-sheet groups — lists only the shortcuts actually implemented in the
// key listener below. Clear-all is deliberately absent: it stays behind its
// confirmation dialog. This board draws freehand strokes only (no select,
// rectangle, ellipse, arrow, line or text shapes in the stroke format), so
// keys like V / R / O / A / T have no honest mapping and are not listed.
const SHORTCUT_GROUPS: Array<{ title: string; items: Array<[string, string]> }> = [
  {
    title: 'Tools',
    items: [
      ['P', 'Switch to the pen (leaves eraser mode)'],
      ['E', 'Toggle the eraser on or off'],
      ['1–6', 'Pick a brush color'],
      ['[ / ]', 'Brush size down / up'],
    ],
  },
  {
    title: 'Actions',
    items: [
      ['Esc', 'Cancel the stroke you are drawing'],
      ['Ctrl Z / ⌘ Z', 'Undo your last stroke'],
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
  const pendingRef = useRef<number[][]>([])
  const lastEmitRef = useRef(0)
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
  const [strokeCount, setStrokeCount] = useState(0)
  const [template, setTemplate] = useState<TemplateId>('blank')
  const [tplOpen, setTplOpen] = useState(false)
  const colorRef = useRef(color)
  const sizeRef = useRef(size)
  const eraseRef = useRef(erase)
  // Keep the pointer handlers in sync without re-subscribing anything.
  useEffect(() => {
    colorRef.current = color
    sizeRef.current = size
    eraseRef.current = erase
  }, [color, size, erase])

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
    strokesRef.current = initialStrokesRef.current.map((s) => ({ ...s, points: [...s.points] }))
    // Claim strokes this tab drew before a reload — the first snapshot can
    // arrive before this panel subscribes to 'state', so the mount prop is
    // the only chance to attribute them (stable clientId tagging).
    const mine = getClientId()
    myStrokeIdsRef.current = new Set(
      strokesRef.current.filter((s) => s.ownerId === mine).map((s) => s.strokeId),
    )
    setStrokeCount(strokesRef.current.length)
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
      strokesRef.current = snapStrokes.map((s) => ({ ...s, points: [...s.points] }))
      // An in-flight stroke may not be in the snapshot yet (its segments are
      // still flushing / were lost with a relay restart) — keep it alive; the
      // next flush re-creates it server-side under the same strokeId.
      if (current && !strokesRef.current.some((s) => s.strokeId === current.strokeId)) {
        strokesRef.current.push(current)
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
      setStrokeCount(strokesRef.current.length)
      redraw()
    },
    [redraw],
  )

  // Remote strokes from the relay.
  useEffect(() => {
    if (!client) return
    const off1 = client.on('drawsegment', (payload) => {
      const seg = payload as Stroke
      const stroke = strokesRef.current.find((s) => s.strokeId === seg.strokeId)
      if (stroke) {
        stroke.points.push(...seg.points)
      } else {
        strokesRef.current.push({ ...seg, points: [...seg.points] })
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
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    // Offline the board is view-only: strokes would be fire-and-forget into a
    // dead socket and silently vanish, so pointer drawing is blocked instead.
    if (!client || !connected) return
    // setPointerCapture can throw for synthetic/test pointers — drawing must
    // never depend on it succeeding.
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // ignore — pointermove events still fire while the pointer is over us
    }
    const p = normPoint(e)
    const stroke: Stroke = {
      strokeId: uid(),
      ownerId: getClientId(),
      color: colorRef.current,
      size: sizeRef.current,
      mode: eraseRef.current ? 'erase' : 'draw',
      points: [p],
    }
    currentRef.current = stroke
    strokesRef.current.push(stroke)
    if (strokesRef.current.length > MAX_STROKES) {
      strokesRef.current = strokesRef.current.slice(-MAX_STROKES)
    }
    myStrokeIdsRef.current.add(stroke.strokeId)
    pendingRef.current = [p]
    setStrokeCount(strokesRef.current.length)
    drawIncremental([p[0] - 0.001, p[1] - 0.001], p, stroke)
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const current = currentRef.current
    if (!current) return
    const p = normPoint(e)
    const last = current.points[current.points.length - 1]
    if (Math.abs(last[0] - p[0]) < 0.0015 && Math.abs(last[1] - p[1]) < 0.0015) return
    current.points.push(p)
    pendingRef.current.push(p)
    drawIncremental(last, p, current)
    const now = performance.now()
    if (now - lastEmitRef.current > EMIT_INTERVAL_MS) {
      lastEmitRef.current = now
      flushPending()
    }
  }

  function onPointerUp() {
    if (!currentRef.current) return
    flushPending()
    currentRef.current = null
  }

  // -------------------------------------------------------------- actions
  async function undo() {
    if (!client) return
    for (let i = strokesRef.current.length - 1; i >= 0; i--) {
      const s = strokesRef.current[i]
      if (!myStrokeIdsRef.current.has(s.strokeId)) continue
      try {
        await client.undoStroke(s.strokeId)
      } catch {
        toast.error('Could not undo, check the connection.')
        return
      }
      // Acked (removed or already gone server-side) — drop it locally too.
      strokesRef.current = strokesRef.current.filter((x) => x.strokeId !== s.strokeId)
      myStrokeIdsRef.current.delete(s.strokeId)
      setStrokeCount(strokesRef.current.length)
      redraw()
      return
    }
  }

  /**
   * Esc while a stroke is mid-draw: stop it locally and ask the relay to drop
   * any segments that already flushed. The relay acks undo for strokes it
   * never saw, so cancelling before the first flush is a no-op server-side.
   */
  function cancelStroke() {
    const current = currentRef.current
    if (!current) return
    currentRef.current = null
    pendingRef.current = []
    strokesRef.current = strokesRef.current.filter((s) => s.strokeId !== current.strokeId)
    myStrokeIdsRef.current.delete(current.strokeId)
    setStrokeCount(strokesRef.current.length)
    redraw()
    if (!client) return
    client.undoStroke(current.strokeId).catch(() => {
      toast.error('Could not cancel the stroke on the server — it may reappear.')
    })
  }

  // The window key listener below always calls the latest undo / cancel — the
  // functions are re-created every render, so keep the refs fresh after each one.
  const undoRef = useRef(undo)
  const cancelStrokeRef = useRef(cancelStroke)
  useEffect(() => {
    undoRef.current = undo
    cancelStrokeRef.current = cancelStroke
  })

  // Keyboard shortcuts for the toolbar's non-destructive tools. Same rules of
  // engagement as the platform keyboard layer: never while typing in a field,
  // never while a dialog is open; the undo chord works even inside a field.
  // Held keys never repeat a tool or mode switch (P / E / Esc); size and color
  // keys may repeat. Clear-all is button-only — it must keep its confirmation
  // dialog. There is no selection on this board, so Del/Backspace have no
  // honest target and are left to the browser.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target
      const inDialog =
        target instanceof HTMLElement && target.closest('[role="dialog"]') != null
      if (e.metaKey || e.ctrlKey) {
        if (!inDialog && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'z') {
          e.preventDefault()
          void undoRef.current()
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
        return `<path d="${d}" fill="none" stroke="${erase ? CANVAS_BG : s.color}" stroke-width="${s.size * (erase ? 4 : 1)}" stroke-linecap="round" stroke-linejoin="round"/>`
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
            {erase ? <Eraser className="size-4" /> : <Pencil className="size-4" />}
          </span>
          <div className="flex gap-1.5" role="radiogroup" aria-label="Brush color">
            {COLORS.map((c) => (
              <button
                key={c}
                role="radio"
                aria-checked={color === c && !erase}
                aria-label={`Color ${c}`}
                disabled={erase}
                onClick={() => setColor(c)}
                className={cn(
                  'size-9 -m-0.5 rounded-full border transition-transform focus-visible:outline-2 focus-visible:outline-ring',
                  color === c && !erase ? 'scale-110 border-foreground/60 ring-2 ring-ring' : 'hover:scale-105',
                  erase && 'opacity-40',
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <Toggle
            pressed={erase}
            onPressedChange={setErase}
            aria-label="Toggle eraser"
            className="size-9 gap-0"
          >
            <Eraser className="size-4" />
          </Toggle>
        </div>

        <div className="flex min-w-40 items-center gap-2.5">
          <span className="text-xs text-muted-foreground">Size</span>
          <Slider
            value={[size]}
            min={2}
            max={24}
            step={1}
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
          <Button variant="ghost" size="sm" className="h-9 gap-1.5" onClick={undo} disabled={!connected}>
            <Undo2 className="size-4" aria-hidden="true" /> Undo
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
            connected ? 'cursor-crosshair' : 'cursor-not-allowed',
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
          aria-label="Shared whiteboard. Draw with mouse, touch or stylus."
        />
        {!connected && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-x-0 top-0 z-10 border-b border-warning/40 bg-warning/15 px-3 py-1.5 text-center text-xs font-medium text-warning-foreground"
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
