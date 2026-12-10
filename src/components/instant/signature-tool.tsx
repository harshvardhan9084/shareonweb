'use client'

// Signature Studio — draw or type a signature, export a trimmed transparent
// PNG at a chosen width. The canvas never leaves this tab: there is no upload
// code, no storage, no analytics on the strokes.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Eraser, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

type Mode = 'draw' | 'type'

const FONTS: Array<{ id: string; label: string; stack: string; slant: boolean }> = [
  { id: 'caveat', label: 'Casual pen', stack: '"Segoe Script", "Bradley Hand", "Comic Sans MS", cursive', slant: false },
  { id: 'script', label: 'Formal script', stack: '"Brush Script MT", "Snell Roundhand", "Apple Chancery", cursive', slant: false },
  { id: 'italic', label: 'Elegant italic', stack: 'Georgia, "Times New Roman", serif', slant: true },
  { id: 'round', label: 'Rounded hand', stack: '"Comic Sans MS", "Chalkboard SE", "Marker Felt", cursive', slant: false },
  { id: 'mono', label: 'Clean print', stack: '"Cascadia Code", Consolas, "Courier New", monospace', slant: false },
]

const PENS = [
  { id: 'ink', label: 'Ink black', color: '#1c1c1e' },
  { id: 'blue', label: 'Pen blue', color: '#1e3a8a' },
  { id: 'teal', label: 'Teal', color: '#0f766e' },
]

/** Pen and style settings that persist under sow-signature-settings-v1. The
 *  strokes on the pad and the typed name are NEVER persisted — a signature is
 *  a personal artifact, not a preference; only the pen lives in storage. */
interface SignatureSettings {
  mode: Mode
  penColor: string
  penWidth: number
  fontId: string
  fontSlant: boolean
  fontSize: number
  exportWidth: number
}

const DEFAULTS: SignatureSettings = {
  mode: 'draw',
  penColor: PENS[0].color,
  penWidth: 3,
  fontId: FONTS[0].id,
  fontSlant: false,
  fontSize: 64,
  exportWidth: 600,
}

interface Point { x: number; y: number; w: number }
interface Stroke { points: Point[]; color: string; width: number }

/** Draw one stroke onto a canvas context. */
function paintStroke(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const pts = stroke.points
  if (pts.length === 0) return
  ctx.strokeStyle = stroke.color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (pts.length === 1) {
    ctx.arc(pts[0].x, pts[0].y, Math.max(pts[0].w, 1) / 2, 0, Math.PI * 2)
    ctx.fillStyle = stroke.color
    ctx.fill()
    return
  }
  ctx.lineWidth = pts[0].w
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) {
    ctx.lineWidth = pts[i].w
    ctx.lineTo(pts[i].x, pts[i].y)
  }
  ctx.stroke()
}

/** Find the bounds of non-transparent pixels, or null for a blank canvas. */
function inkBounds(canvas: HTMLCanvasElement): { x: number; y: number; w: number; h: number } | null {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const { width, height } = canvas
  const data = ctx.getImageData(0, 0, width, height).data
  let minX = width, minY = height, maxX = -1, maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return null
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

const CSS_W = 640
const CSS_H = 240

/** Transparency checkerboard shared by the pad, the typed preview and the
 *  export preview — transparent PNG areas must never read as white. */
const CHECKER = {
  backgroundImage:
    'linear-gradient(45deg, oklch(0.93 0.008 173) 25%, transparent 25%), linear-gradient(-45deg, oklch(0.93 0.008 173) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, oklch(0.93 0.008 173) 75%), linear-gradient(-45deg, transparent 75%, oklch(0.93 0.008 173) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
} as const

/** Render committed strokes to a fresh offscreen canvas at the same size and
 *  transform as the live pad (same dpr backing, same paint order), so the
 *  export from this canvas is pixel-equivalent to exporting the pad itself.
 *  Pure: the live draw pad is never touched. */
function renderDrawCanvas(strokes: Stroke[], dpr: number): HTMLCanvasElement | null {
  if (strokes.length === 0) return null
  const canvas = document.createElement('canvas')
  canvas.width = CSS_W * dpr
  canvas.height = CSS_H * dpr
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  for (const s of strokes) paintStroke(ctx, s)
  return canvas
}

/** Trim a source canvas to its ink bounds, add padding, and rescale to the
 *  requested width. Pure: reads pixels, never mutates the source. Returns
 *  null when the source is missing or carries no ink. */
function buildExportCanvas(source: HTMLCanvasElement | null, width: number): HTMLCanvasElement | null {
  if (!source) return null
  const bounds = inkBounds(source)
  if (!bounds) return null
  const pad = Math.max(6, Math.round(bounds.w * 0.04))
  const out = document.createElement('canvas')
  const scale = width / bounds.w
  out.width = width
  out.height = Math.max(1, Math.round(bounds.h * scale) + pad * 2)
  const ctx = out.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    source,
    bounds.x, bounds.y, bounds.w, bounds.h,
    pad, pad, Math.round(bounds.w * scale), Math.round(bounds.h * scale),
  )
  return out
}

export function SignatureTool() {
  // Settings memory (sow-signature-settings-v1): pen and type style only.
  // The drawn strokes (`strokes`) and the typed name (`typed`) are the
  // signature itself — a personal artifact — so they stay in useState and
  // never touch storage.
  const [settings, set] = useToolSettings<SignatureSettings>('signature', DEFAULTS)
  const { mode, penColor, penWidth, fontId, fontSlant, fontSize, exportWidth } = settings
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [typed, setTyped] = useState('Alex Morgan')
  const [exportPreview, setExportPreview] = useState<string | null>(null)
  const hasInk = mode === 'draw' ? strokes.length > 0 : typed.trim() !== ''

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const current = useRef<Stroke | null>(null)

  const font = FONTS.find((f) => f.id === fontId) ?? FONTS[0]

  /** Repaint everything currently committed (used after undo / clear / resize). */
  const repaint = useCallback((strokesIn: Stroke[]) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = CSS_W * dpr
    canvas.height = CSS_H * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, CSS_W, CSS_H)
    for (const s of strokesIn) paintStroke(ctx, s)
  }, [])

  useEffect(() => {
    if (mode === 'draw') repaint(strokes)
  }, [mode, strokes, repaint])

  /** Render the typed signature onto a standalone canvas (for export). */
  const renderTyped = useCallback((scale: number): HTMLCanvasElement | null => {
    if (!typed.trim()) return null
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const px = fontSize * scale
    ctx.font = `${fontSlant ? 'italic ' : ''}${px}px ${font.stack}`
    const metrics = ctx.measureText(typed)
    const pad = Math.ceil(px * 0.25)
    canvas.width = Math.ceil(metrics.width) + pad * 2
    canvas.height = Math.ceil(px * 1.6) + pad * 2
    const ctx2 = canvas.getContext('2d')!
    ctx2.font = `${fontSlant ? 'italic ' : ''}${px}px ${font.stack}`
    ctx2.fillStyle = penColor
    ctx2.textBaseline = 'middle'
    ctx2.fillText(typed, pad, canvas.height / 2)
    return canvas
  }, [typed, font, fontSlant, fontSize, penColor])

  // Live export preview: the exact trim-to-ink + rescale transform the
  // download applies, re-rendered debounced (~200ms) so every committed
  // stroke, typed change and width change shows its real export result.
  useEffect(() => {
    if (!hasInk) {
      const t = window.setTimeout(() => setExportPreview(null), 0)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => {
      const source = mode === 'draw' ? renderDrawCanvas(strokes, window.devicePixelRatio || 1) : renderTyped(1)
      const out = buildExportCanvas(source, exportWidth)
      setExportPreview(out ? out.toDataURL('image/png') : null)
    }, 200)
    return () => window.clearTimeout(t)
  }, [hasInk, mode, strokes, renderTyped, exportWidth])

  // Pointer handlers (mouse, touch, pen — unified by Pointer Events).
  const posFrom = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect()
    // The backing canvas is CSS_W × CSS_H logical pixels, but the element
    // renders at 100% of its container (narrower on phones). Without mapping
    // CSS → canvas space, ink squashes toward the left/top: a touch at the
    // horizontal middle of a 340px-wide element would paint at x=170 on a
    // 640-wide canvas instead of ≈320.
    const scaleX = rect.width > 0 ? CSS_W / rect.width : 1
    const scaleY = rect.height > 0 ? CSS_H / rect.height : 1
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 1
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      w: Math.max(1, penWidth * (0.55 + 0.65 * pressure)),
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'draw') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    current.current = { points: [posFrom(e)], color: penColor, width: penWidth }
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (ctx && current.current) paintStroke(ctx, current.current)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !current.current) return
    current.current.points.push(posFrom(e))
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) paintStroke(ctx, current.current)
  }
  const onPointerUp = () => {
    if (!drawing.current) return
    drawing.current = false
    if (current.current && current.current.points.length > 0) {
      setStrokes((s) => [...s, current.current!])
    }
    current.current = null
  }

  const undo = () => setStrokes((s) => s.slice(0, -1))
  const clear = () => setStrokes([])

  /** Build the trimmed export canvas at the requested width from the given
   *  strokes (draw mode) or the typed signature. Pure: the draw pad is never
   *  mutated, so downloading never disturbs what is on screen. */
  const buildExport = (strokesIn: Stroke[], width: number): HTMLCanvasElement | null => {
    const source = mode === 'draw' ? renderDrawCanvas(strokesIn, window.devicePixelRatio || 1) : renderTyped(1)
    return buildExportCanvas(source, width)
  }

  const download = () => {
    const out = buildExport(strokes, exportWidth)
    if (!out) return
    out.toBlob((blob) => {
      if (blob) downloadBlob(blob, mode === 'draw' ? 'signature-drawn.png' : 'signature-typed.png')
      else toast.error('Could not encode the image — try again.')
    }, 'image/png')
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Signature mode">
          {(['draw', 'type'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => set({ mode: m })}
              className={cn(
                'inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                mode === m ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {m === 'draw' ? 'Draw' : 'Type'}
            </button>
          ))}
        </div>

        {mode === 'draw' ? (
          <div className="mt-4">
            {/* checkerboard makes transparency honest */}
            <div
              className="relative w-full overflow-hidden rounded-lg border"
              style={{
                aspectRatio: `${CSS_W} / ${CSS_H}`,
                ...CHECKER,
              }}
            >
              <canvas
                ref={canvasRef}
                className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
                style={{ width: '100%', height: '100%' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                aria-label="Signature drawing canvas"
              />
              {/* baseline guide — screen only, never exported (export reads
                  the canvas pixels, not this overlay) */}
              <div className="pointer-events-none absolute inset-x-8 bottom-12 border-b border-dashed border-muted-foreground/40" aria-hidden="true" />
              {!hasInk && (
                <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
                  Sign here with your mouse, finger or stylus
                </p>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sig-pen">Pen</Label>
                <div className="flex gap-1.5" role="radiogroup" aria-label="Pen color">
                  {PENS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={penColor === p.color}
                      aria-label={p.label}
                      onClick={() => set({ penColor: p.color })}
                      className={cn(
                        'size-11 -m-0.5 rounded-full border-2 transition-transform',
                        penColor === p.color ? 'border-foreground scale-110' : 'border-transparent',
                      )}
                      style={{ backgroundColor: p.color }}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sig-width">Pen width</Label>
                <Input
                  id="sig-width"
                  type="number"
                  min={1}
                  max={14}
                  value={penWidth}
                  onChange={(e) => set({ penWidth: Math.min(14, Math.max(1, Number(e.target.value) || 1)) })}
                  className="w-20 font-mono"
                />
              </div>
              <div className="flex gap-2 pb-0.5">
                <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={undo} disabled={!strokes.length}>
                  <RotateCcw className="size-4" aria-hidden="true" /> Undo
                </Button>
                <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={clear} disabled={!strokes.length}>
                  <Eraser className="size-4" aria-hidden="true" /> Clear
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="sig-text">Your name</Label>
                <Input id="sig-text" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sig-font">Style</Label>
                <select
                  id="sig-font"
                  value={fontId}
                  onChange={(e) => set({ fontId: e.target.value })}
                  className="min-h-11 w-full rounded-md border bg-background px-3 text-base sm:min-h-9 sm:text-sm"
                >
                  {FONTS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sig-size">Font size</Label>
                <Input
                  id="sig-size"
                  type="number"
                  min={20}
                  max={140}
                  value={fontSize}
                  onChange={(e) => set({ fontSize: Math.min(140, Math.max(20, Number(e.target.value) || 20)) })}
                  className="font-mono"
                />
              </div>
              <label className="flex items-center gap-2.5 pt-5 text-sm">
                <input
                  type="checkbox"
                  checked={fontSlant}
                  onChange={(e) => set({ fontSlant: e.target.checked })}
                  className="size-4 accent-[var(--primary)]"
                  aria-label="Slant the signature"
                />
                <span>Slant (italic)</span>
              </label>
            </div>
            {/* typed preview */}
            <div
              className="flex min-h-28 items-center justify-center overflow-hidden rounded-lg border p-4"
              style={{ ...CHECKER }}
            >
              <span
                className="truncate"
                style={{ fontFamily: font.stack, fontStyle: fontSlant ? 'italic' : 'normal', fontSize: Math.min(fontSize, 72), color: penColor }}
              >
                {typed.trim() ? typed : 'Your name appears here'}
              </span>
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sig-export">Export width</Label>
            <select
              id="sig-export"
              value={exportWidth}
              onChange={(e) => set({ exportWidth: Number(e.target.value) })}
              className="min-h-11 rounded-md border bg-background px-3 text-sm font-mono"
            >
              <option value={400}>400 px</option>
              <option value={600}>600 px</option>
              <option value={800}>800 px</option>
            </select>
          </div>
          <Button type="button" onClick={download} disabled={!hasInk}>
            <Download className="size-4" aria-hidden="true" /> Download PNG
          </Button>
        </div>

        {exportPreview ? (
          <figure className="mt-3 flex flex-wrap items-center gap-4 rounded-lg border p-3" data-testid="sig-export-preview">
            <div className="shrink-0 rounded-md border p-1.5" style={{ ...CHECKER }}>
              <img
                src={exportPreview}
                alt="Export preview: trimmed to the ink and rescaled"
                className="block max-h-20 w-auto max-w-[280px]"
              />
            </div>
            <figcaption className="min-w-0 text-xs leading-relaxed text-muted-foreground">
              Export preview — {exportWidth}px wide, trimmed to the ink. The download applies exactly this transform.
            </figcaption>
          </figure>
        ) : (
          <p className="mt-3 text-xs text-muted-foreground">The trimmed export preview appears here once the signature has ink.</p>
        )}

        <PrivacyStrip detail="The signature is drawn and rendered on a canvas inside this tab and handed straight to your downloads. It is never uploaded, stored or analyzed — there is no server code on this page to send it to. Only your pen and style choices persist (sow-signature-settings-v1); the signature itself never leaves the tab, in any form." />
      </div>

      <div className="rounded-xl border bg-card p-4 text-sm text-muted-foreground sm:p-5">
        <p className="font-medium text-foreground">About the export</p>
        <p className="mt-2 leading-relaxed">
          The PNG carries a transparent background, so it sits on any document color without a white
          box. It is trimmed to the ink bounds with a little padding, scaled to your chosen width with
          high-quality resampling, and named for the mode you used. The dashed baseline on the drawing
          pad is a screen aid only — it never reaches the file.
        </p>
      </div>
    </div>
  )
}
