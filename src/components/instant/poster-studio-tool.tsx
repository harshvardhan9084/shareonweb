'use client'

// Poster Studio — print-grade posters drawn on ONE canvas with real
// millimetre math. The paper presets compute their pixel size at 300 DPI and
// print the sums where the choice is made; renderPoster is the single draw
// function and it feeds both the on-screen preview (through a scale
// transform) and the hidden export canvas (at the full pixel size), so the
// two cannot drift apart. The backdrop image is picked from this device and
// decoded into an in-memory bitmap only: nothing uploads and nothing stores,
// on purpose, because image work does not belong in localStorage. The PNG
// exports at full DPI through toBlob, and the print path hands the rendered
// sheet to the browser's own dialog, which does the PDF.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, ImagePlus, LayoutTemplate, Printer, RefreshCw, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  PrivacyStrip,
  downloadBlob,
  formatBytes,
  safeFilename,
  useFilePick,
} from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

// ---------- shape ----------

type PresetKey = 'a4' | 'a3' | 'letter' | 'tabloid' | 'square'
type Orientation = 'portrait' | 'landscape'
type AlignKey = 'left' | 'center' | 'right'
type VerticalKey = 'top' | 'center' | 'bottom'
type ColorRole = 'ground' | 'ink' | 'accent'

interface PosterDoc {
  preset: PresetKey
  orientation: Orientation
  headline: string
  subhead: string
  body1: string
  body2: string
  body3: string
  footer: string
  align: AlignKey
  /** Multiplier on the type stack's sizes; the footer strip keeps its own size. */
  sizeScale: number
  /** Letter-spacing toggle: headline and subhead draw per character with a fixed gap. */
  tracked: boolean
  vertical: VerticalKey
  ground: string
  ink: string
  accent: string
  /** Scrim opacity over the backdrop image, 0 to 0.9. */
  scrim: number
}

interface PosterBackdrop {
  name: string
  /** Thumbnail/display URL: an object URL, revoked when the image leaves. */
  url: string
  revokable: boolean
  source: CanvasImageSource
  width: number
  height: number
}

interface PosterAssets {
  image: CanvasImageSource | null
  imageW: number
  imageH: number
}

// ---------- constants ----------

const MAX_BACKDROP_MB = 8
const MAX_BACKDROP_BYTES = MAX_BACKDROP_MB * 1024 * 1024
const DPI = 300
const FEED_SIZE = 1080

/** Every engine has a canvas pixel ceiling (WebKit's is 16.7 MP, the 4096 x
 *  4096 area, the same number the collage tool prints). Presets past it are
 *  named in the UI rather than silently clamped: a clamp would break the
 *  300 DPI promise, so the honest move is to say which engines carry them. */
const MAX_CANVAS_PIXELS = 16_700_000

/** The visible preview paints at most this wide or this tall; the export
 *  canvas stays at the full 300 DPI pixel size, hidden but mounted. */
const PREVIEW_MAX_W = 640
const PREVIEW_MAX_H = 600

const PRINT_CLASS = 'kontivo-printing-poster'
const PRINT_ROOT_ID = 'kontivo-poster-print-root'

interface PaperPreset {
  key: PresetKey
  label: string
  /** Print presets carry their real paper dimensions; the square is a feed size. */
  mm?: { w: number; h: number }
  inch?: { w: number; h: number }
}

const PRESET_MAP: Record<PresetKey, PaperPreset> = {
  a4: { key: 'a4', label: 'A4', mm: { w: 210, h: 297 } },
  a3: { key: 'a3', label: 'A3', mm: { w: 297, h: 420 } },
  letter: { key: 'letter', label: 'Letter', inch: { w: 8.5, h: 11 } },
  tabloid: { key: 'tabloid', label: 'Tabloid', inch: { w: 11, h: 17 } },
  square: { key: 'square', label: '1080 square' },
}

const PRESET_ORDER: ReadonlyArray<PresetKey> = ['a4', 'a3', 'letter', 'tabloid', 'square']

const ORIENTATIONS: ReadonlyArray<{ key: Orientation; name: string }> = [
  { key: 'portrait', name: 'Portrait' },
  { key: 'landscape', name: 'Landscape' },
]

const ALIGNS: ReadonlyArray<{ key: AlignKey; name: string }> = [
  { key: 'left', name: 'Left' },
  { key: 'center', name: 'Center' },
  { key: 'right', name: 'Right' },
]

const VERTICALS: ReadonlyArray<{ key: VerticalKey; name: string }> = [
  { key: 'top', name: 'Top' },
  { key: 'center', name: 'Center' },
  { key: 'bottom', name: 'Bottom crowd' },
]

/** Six accents, amber the default; blue and indigo are left out on purpose,
 *  the same roster every catalog tool carries. All three color roles draw
 *  from this roster, and the hex field takes anything 6-digit beyond it. */
const ACCENTS: ReadonlyArray<{ key: string; label: string; hex: string }> = [
  { key: 'amber', label: 'Amber', hex: '#f59e0b' },
  { key: 'rose', label: 'Rose', hex: '#f43f5e' },
  { key: 'teal', label: 'Teal', hex: '#14b8a6' },
  { key: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { key: 'green', label: 'Green', hex: '#22c55e' },
  { key: 'orange', label: 'Orange', hex: '#f97316' },
]

const ROLES: ReadonlyArray<{ key: ColorRole; name: string }> = [
  { key: 'ground', name: 'Ground' },
  { key: 'ink', name: 'Text' },
  { key: 'accent', name: 'Accent' },
]

const EMPTY_DOC: PosterDoc = {
  preset: 'a4',
  orientation: 'portrait',
  headline: '',
  subhead: '',
  body1: '',
  body2: '',
  body3: '',
  footer: '',
  align: 'left',
  sizeScale: 1,
  tracked: false,
  vertical: 'center',
  ground: '#111113',
  ink: '#fafaf9',
  accent: '#f59e0b',
  scrim: 0.35,
}

const HEX_DEFAULTS: Record<ColorRole, string> = {
  ground: EMPTY_DOC.ground,
  ink: EMPTY_DOC.ink,
  accent: EMPTY_DOC.accent,
}

/** The sample is pure type on a bold ground: the whole flow runs before any
 *  typing, and no fabricated photo is needed to show it. */
function sampleDoc(): PosterDoc {
  return {
    ...EMPTY_DOC,
    headline: 'PRINT IS NOT DEAD',
    subhead: 'A small press fair, one afternoon, forty printers',
    body1: 'Saturday 14 June, 10:00 to 18:00',
    body2: 'The Old Print Works, 42 Foundry Lane',
    body3: 'Twelve presses inked and running; entry free',
    footer: 'presented by the foundry type collective · a poster-studio sample',
    align: 'left',
    vertical: 'center',
    tracked: true,
    ground: '#f59e0b',
    ink: '#1c1917',
    accent: '#fafaf9',
  }
}

// ---------- pure helpers (the render's engine) ----------

/** The pixel size a preset renders at: millimetres ÷ 25.4 × 300 rounded, or
 *  inches × 300 exact; landscape swaps the pair. The square is fixed. */
function presetPixels(key: PresetKey, o: Orientation): { w: number; h: number } {
  if (key === 'square') return { w: FEED_SIZE, h: FEED_SIZE }
  const p = PRESET_MAP[key]
  const pw = p.mm ? Math.round((p.mm.w / 25.4) * DPI) : Math.round((p.inch?.w ?? 0) * DPI)
  const ph = p.mm ? Math.round((p.mm.h / 25.4) * DPI) : Math.round((p.inch?.h ?? 0) * DPI)
  return o === 'landscape' ? { w: ph, h: pw } : { w: pw, h: ph }
}

/** The math, printed where the choice is made, so the pixel size is never a
 *  mystery number: the source dimensions, the arrow, the render size, the
 *  formula that connects them. */
function presetMathLine(key: PresetKey, o: Orientation): string {
  if (key === 'square') {
    return `${FEED_SIZE} × ${FEED_SIZE} px at screen resolution: a feed export for feeds and stories, not a print size, and no orientation applies`
  }
  const p = PRESET_MAP[key]
  const px = presetPixels(key, o)
  if (p.mm) {
    const src = o === 'landscape' ? `${p.mm.h} × ${p.mm.w} mm` : `${p.mm.w} × ${p.mm.h} mm`
    return `${src} → ${px.w} × ${px.h} px at 300 DPI (millimetres ÷ 25.4 × 300, rounded)`
  }
  const inch = p.inch ?? { w: 0, h: 0 }
  const src = o === 'landscape' ? `${inch.h} × ${inch.w} in` : `${inch.w} × ${inch.h} in`
  return `${src} → ${px.w} × ${px.h} px at 300 DPI (inches × 300)`
}

function hexToRgba(hex: string, alpha: number): string {
  const n = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(n)) return hex
  const r = parseInt(n.slice(0, 2), 16)
  const g = parseInt(n.slice(2, 4), 16)
  const b = parseInt(n.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const POSTER_STACK =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

function fontOf(weight: number, size: number): string {
  return `${weight} ${size}px ${POSTER_STACK}`
}

/** Width of a string under letter spacing: per-character measures summed,
 *  with the trailing gap taken back off the last character. At zero tracking
 *  the engine's own measure (kerning included) is the width. */
function trackedWidth(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
  if (tracking <= 0) return ctx.measureText(text).width
  const chars = Array.from(text)
  if (chars.length === 0) return 0
  let w = 0
  for (const ch of chars) w += ctx.measureText(ch).width + tracking
  return w - tracking
}

/** Draw one line with letter spacing by drawing each character at its
 *  measured advance: deterministic in every engine, and the same math the
 *  wrap and the width check use, so nothing drifts. Zero tracking falls back
 *  to the engine's own fillText, kerning and all. */
function fillTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: AlignKey,
): void {
  if (tracking <= 0) {
    ctx.textAlign = align
    ctx.fillText(text, x, y)
    return
  }
  const chars = Array.from(text)
  let total = 0
  for (const ch of chars) total += ctx.measureText(ch).width + tracking
  total -= tracking
  let cx = align === 'left' ? x : align === 'center' ? x - total / 2 : x - total
  ctx.textAlign = 'left'
  for (const ch of chars) {
    ctx.fillText(ch, cx, y)
    cx += ctx.measureText(ch).width + tracking
  }
}

/** Greedy word wrap measured with the same trackedWidth the draw uses. A
 *  single word wider than the box stays on its own line and overflows; the
 *  headline's shrink pass below is what actually catches that case. */
function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxW: number, tracking: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const lines: string[] = []
  let cur = ''
  for (const word of words) {
    const candidate = cur === '' ? word : `${cur} ${word}`
    if (cur === '' || trackedWidth(ctx, candidate, tracking) <= maxW) {
      cur = candidate
    } else {
      lines.push(cur)
      cur = word
    }
  }
  if (cur !== '') lines.push(cur)
  return lines
}

interface StackSeg {
  /** Empty text means a pure spacer: it only consumes its line height. */
  text: string
  font: string
  lh: number
  tracking: number
  alpha: number
}

/** THE one poster renderer. The preview canvas calls it through a scale
 *  transform; the export canvas calls it at the full 300 DPI pixel size.
 *  Everything inside is computed from W and H, so both drawings are the same
 *  picture at two scales and cannot disagree. */
function renderPoster(ctx: CanvasRenderingContext2D, W: number, H: number, doc: PosterDoc, assets: PosterAssets): void {
  ctx.save()
  ctx.clearRect(0, 0, W, H)

  // Ground first, then the optional backdrop image cover-fit (scale to fill,
  // centered, overflow clipped) behind the scrim the slider sets.
  ctx.fillStyle = doc.ground
  ctx.fillRect(0, 0, W, H)
  if (assets.image && assets.imageW > 0 && assets.imageH > 0) {
    const cover = Math.max(W / assets.imageW, H / assets.imageH)
    const dw = assets.imageW * cover
    const dh = assets.imageH * cover
    ctx.drawImage(assets.image, (W - dw) / 2, (H - dh) / 2, dw, dh)
    if (doc.scrim > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${doc.scrim.toFixed(3)})`
      ctx.fillRect(0, 0, W, H)
    }
  }

  const headline = doc.headline.trim()
  const subhead = doc.subhead.trim()
  const bodyParas = [doc.body1, doc.body2, doc.body3].map((s) => s.trim()).filter((s) => s !== '')
  const footer = doc.footer.trim()
  const hasStack = headline !== '' || subhead !== '' || bodyParas.length > 0

  const U = Math.min(W, H)
  const m = U * 0.075
  const cw = W - 2 * m
  const xAnchor = doc.align === 'left' ? m : doc.align === 'center' ? W / 2 : W - m
  ctx.textBaseline = 'top'

  // Footer strip: an accent rule with the line beneath it. The strip carries
  // its own light tracking as part of its design; the toggle below is the
  // type stack's, not the strip's. The strip is not scaled by the size dial.
  const fSize = U * 0.024
  const footerZone = footer === '' ? 0 : fSize * 3.5
  if (footer !== '') {
    const ruleY = H - m - fSize * 2.6
    ctx.fillStyle = doc.accent
    ctx.fillRect(m, ruleY, cw, Math.max(1, U * 0.0025))
    ctx.font = fontOf(500, fSize)
    ctx.fillStyle = hexToRgba(doc.ink, 0.92)
    fillTracked(ctx, footer, xAnchor, ruleY + fSize * 1.2, fSize * 0.12, doc.align)
  }

  if (!hasStack) {
    ctx.restore()
    return
  }

  // Headline size, with one shrink pass: after wrapping, if a line still
  // overflows the content width (one long word will), the size and its
  // tracking scale down once so the widest line fits. The rest of the stack
  // derives from the settled headline size, so the hierarchy keeps its ratios.
  let hSize = U * 0.115 * doc.sizeScale
  let hTracking = doc.tracked ? hSize * 0.06 : 0
  ctx.font = fontOf(700, hSize)
  let hLines = headline === '' ? [] : wrapWords(ctx, headline, cw, hTracking)
  let widest = 0
  for (const l of hLines) widest = Math.max(widest, trackedWidth(ctx, l, hTracking))
  if (widest > cw && widest > 0) {
    hSize *= cw / widest
    hTracking = doc.tracked ? hSize * 0.06 : 0
    ctx.font = fontOf(700, hSize)
    hLines = wrapWords(ctx, headline, cw, hTracking)
  }

  const sSize = hSize * 0.36
  const bSize = hSize * 0.22
  const sTracking = doc.tracked ? sSize * 0.05 : 0

  ctx.font = fontOf(500, sSize)
  const sLines = subhead === '' ? [] : wrapWords(ctx, subhead, cw, sTracking)
  ctx.font = fontOf(400, bSize)
  const bodyWrapped = bodyParas.map((p) => wrapWords(ctx, p, cw, 0))

  const hLh = hSize * 1.04
  const sLh = sSize * 1.35
  const bLh = bSize * 1.42
  const barW = U * 0.14
  const barH = U * 0.016
  const gapBarHead = hSize * 0.5
  const gapHeadSub = hSize * 0.34
  const gapSubBody = sSize * 0.9
  const gapPara = bSize * 0.65

  const segs: StackSeg[] = []
  for (const l of hLines) segs.push({ text: l, font: fontOf(700, hSize), lh: hLh, tracking: hTracking, alpha: 1 })
  if (hLines.length > 0 && sLines.length > 0) {
    segs.push({ text: '', font: '', lh: gapHeadSub, tracking: 0, alpha: 0 })
  }
  for (const l of sLines) segs.push({ text: l, font: fontOf(500, sSize), lh: sLh, tracking: sTracking, alpha: 1 })
  let bodyStarted = false
  for (const para of bodyWrapped) {
    if (para.length === 0) continue
    if (bodyStarted) {
      segs.push({ text: '', font: '', lh: gapPara, tracking: 0, alpha: 0 })
    } else if (segs.length > 0) {
      segs.push({ text: '', font: '', lh: gapSubBody, tracking: 0, alpha: 0 })
    }
    for (const l of para) segs.push({ text: l, font: fontOf(400, bSize), lh: bLh, tracking: 0, alpha: 0.88 })
    bodyStarted = true
  }

  let blockH = barH + gapBarHead
  for (const s of segs) blockH += s.lh

  // Vertical preference: top pins to the margin, center splits the space
  // between the margins and the footer zone, bottom crowds the block down
  // against the footer strip. An oversized block clamps to the top margin.
  const availTop = m
  const availBot = H - m - footerZone
  let top: number
  if (doc.vertical === 'top') top = availTop
  else if (doc.vertical === 'center') top = availTop + (availBot - availTop - blockH) / 2
  else top = availBot - blockH
  if (top < availTop) top = availTop

  const barX = doc.align === 'left' ? m : doc.align === 'center' ? W / 2 - barW / 2 : W - m - barW
  ctx.fillStyle = doc.accent
  ctx.fillRect(barX, top, barW, barH)

  let y = top + barH + gapBarHead
  for (const seg of segs) {
    if (seg.text !== '') {
      ctx.font = seg.font
      ctx.fillStyle = hexToRgba(doc.ink, seg.alpha)
      fillTracked(ctx, seg.text, xAnchor, y, seg.tracking, doc.align)
    }
    y += seg.lh
  }
  ctx.restore()
}

// ---------- print stylesheet ----------

// Print isolation, the resume tool's contract: a portal-mounted print root
// (direct child of <body>) is the only thing left visible when body carries
// the printing class. The class is added by the print button just before
// window.print() and removed on afterprint. @page margin 0 means the sheet
// prints full bleed: the dialog's paper choice does the rest, and the
// caption on the page says exactly that.
const PRINT_CSS = `
#${PRINT_ROOT_ID} { display: none; }
@media print {
  @page { margin: 0; }
  html, body { background: #ffffff !important; }
  body.${PRINT_CLASS} > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
  body.${PRINT_CLASS} #${PRINT_ROOT_ID} { display: block !important; }
  body.${PRINT_CLASS} #${PRINT_ROOT_ID} img {
    display: block !important;
    width: 100% !important;
    height: auto !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`

// ---------- small components ----------

/** The segmented choices, in the catalog's chip style: buttons with
 *  aria-pressed, not select dropdowns, so every state is visible at once. */
function ChipGroup<K extends string>({ label, options, value, onChange }: {
  label: string
  options: ReadonlyArray<{ key: K; name: string }>
  value: K
  onChange: (key: K) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={value === o.key}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              value === o.key ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
            )}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- decode ----------

/** Decode a picked image into a drawable source: createImageBitmap first
 *  (with EXIF orientation applied), an <img> on the same object URL when the
 *  engine lacks the API. The object URL doubles as the thumbnail and is
 *  revoked when the image leaves the panel. */
async function decodeBackdrop(file: File): Promise<PosterBackdrop | null> {
  const url = URL.createObjectURL(file)
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { name: file.name, url, revokable: true, source: bitmap, width: bitmap.width, height: bitmap.height }
  } catch {
    /* fall through to the <img> path */
  }
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('decode failed'))
      img.src = url
    })
    return { name: file.name, url, revokable: true, source: img, width: img.naturalWidth, height: img.naturalHeight }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

// ---------- the tool ----------

export function PosterStudioTool() {
  const [doc, setDoc] = useState<PosterDoc>(EMPTY_DOC)
  const [backdrop, setBackdrop] = useState<PosterBackdrop | null>(null)
  const [backdropError, setBackdropError] = useState<string | null>(null)
  const [hexDrafts, setHexDrafts] = useState<Record<ColorRole, string>>({ ...HEX_DEFAULTS })
  const [hexErrors, setHexErrors] = useState<Record<ColorRole, string>>({ ground: '', ink: '', accent: '' })
  const [busy, setBusy] = useState(false)
  const [printSrc, setPrintSrc] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  const backdropRef = useRef<PosterBackdrop | null>(null)
  const aliveRef = useRef(true)
  const renderTokenRef = useRef(0)
  const exportCanvasRef = useRef<HTMLCanvasElement>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)
  const printImgRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    aliveRef.current = true
    setMounted(true)
    return () => {
      aliveRef.current = false
      if (backdropRef.current?.revokable) URL.revokeObjectURL(backdropRef.current.url)
    }
  }, [])

  const patch = (p: Partial<PosterDoc>) => setDoc((d) => ({ ...d, ...p }))

  const activePreset = PRESET_MAP[doc.preset]
  const px = presetPixels(doc.preset, doc.orientation)
  const overCeiling = px.w * px.h > MAX_CANVAS_PIXELS
  const scale = Math.min(1, PREVIEW_MAX_W / px.w, PREVIEW_MAX_H / px.h)

  const assets = useMemo<PosterAssets>(
    () => ({ image: backdrop?.source ?? null, imageW: backdrop?.width ?? 0, imageH: backdrop?.height ?? 0 }),
    [backdrop],
  )

  // One render function, two consumers: the hidden export canvas at the full
  // 300 DPI pixel size, the preview through a scale transform. The draw runs
  // behind one animation-frame yield and a token (the collage's doctrine), so
  // a slider drag queues several renders and only the newest may paint.
  useEffect(() => {
    const token = ++renderTokenRef.current
    let alive = true
    const run = async () => {
      await new Promise<number>((resolve) => requestAnimationFrame(resolve))
      if (!alive || token !== renderTokenRef.current) return
      const exportCanvas = exportCanvasRef.current
      const previewCanvas = previewCanvasRef.current
      if (!exportCanvas || !previewCanvas) return
      const dims = presetPixels(doc.preset, doc.orientation)
      exportCanvas.width = dims.w
      exportCanvas.height = dims.h
      const ectx = exportCanvas.getContext('2d')
      if (ectx) renderPoster(ectx, dims.w, dims.h, doc, assets)
      const s = Math.min(1, PREVIEW_MAX_W / dims.w, PREVIEW_MAX_H / dims.h)
      previewCanvas.width = Math.max(1, Math.round(dims.w * s))
      previewCanvas.height = Math.max(1, Math.round(dims.h * s))
      const pctx = previewCanvas.getContext('2d')
      if (!pctx) return
      pctx.setTransform(s, 0, 0, s, 0, 0)
      renderPoster(pctx, dims.w, dims.h, doc, assets)
    }
    void run()
    return () => {
      alive = false
    }
  }, [doc, assets])

  // ---------- backdrop intake ----------

  const onBackdrop = useCallback((files: File[]) => {
    const picked = files[0]
    if (!picked) return
    setBackdropError(null)
    if (!picked.type.startsWith('image/')) {
      setBackdropError('That file is not an image: PNG, JPEG or WebP only.')
      return
    }
    if (picked.size > MAX_BACKDROP_BYTES) {
      setBackdropError(
        `That image is ${formatBytes(picked.size)}, over the ${MAX_BACKDROP_MB} MB cap. Nothing uploads, but this tab still has to decode the whole file into memory; use a smaller image.`,
      )
      return
    }
    void (async () => {
      const decoded = await decodeBackdrop(picked)
      if (!aliveRef.current) {
        if (decoded?.revokable) URL.revokeObjectURL(decoded.url)
        return
      }
      if (!decoded) {
        setBackdropError('This browser could not decode that image.')
        return
      }
      if (backdropRef.current?.revokable) URL.revokeObjectURL(backdropRef.current.url)
      backdropRef.current = decoded
      setBackdrop(decoded)
    })()
  }, [])
  const backdropPick = useFilePick('image/*', false, false, onBackdrop)

  const removeBackdrop = () => {
    if (backdropRef.current?.revokable) URL.revokeObjectURL(backdropRef.current.url)
    backdropRef.current = null
    setBackdrop(null)
    setBackdropError(null)
  }

  // ---------- colors ----------

  const setColor = (role: ColorRole, hex: string) => {
    setDoc((d) => (role === 'ground' ? { ...d, ground: hex } : role === 'ink' ? { ...d, ink: hex } : { ...d, accent: hex }))
    setHexDrafts((s) => ({ ...s, [role]: hex }))
    setHexErrors((s) => ({ ...s, [role]: '' }))
  }

  const applyHex = (role: ColorRole) => {
    const draft = hexDrafts[role].trim()
    const m = /^#?([0-9a-fA-F]{6})$/.exec(draft)
    if (m) {
      setColor(role, `#${m[1].toLowerCase()}`)
    } else {
      setHexErrors((s) => ({
        ...s,
        [role]: 'Not a 6-digit hex color, so the previous value stayed. Try #f59e0b.',
      }))
    }
  }

  // ---------- sample, reset, export, print ----------

  const fillSample = () => {
    const s = sampleDoc()
    setDoc(s)
    setHexDrafts({ ground: s.ground, ink: s.ink, accent: s.accent })
    setHexErrors({ ground: '', ink: '', accent: '' })
    setBackdropError(null)
  }

  // Storage: NONE, on purpose, so a reset clears fields and nothing else.
  const resetAll = () => {
    removeBackdrop()
    setDoc(EMPTY_DOC)
    setHexDrafts({ ...HEX_DEFAULTS })
    setHexErrors({ ground: '', ink: '', accent: '' })
  }

  const fileName = `${safeFilename(doc.headline.trim() || 'poster', 'poster')}-300dpi.png`

  const downloadPng = async () => {
    const canvas = exportCanvasRef.current
    if (!canvas || busy) return
    setBusy(true)
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) {
        toast.error('The PNG could not be encoded; this size may be past this engine’s canvas ceiling. A4, Letter or the square will encode.')
        return
      }
      downloadBlob(blob, fileName)
    } finally {
      setBusy(false)
    }
  }

  const handlePrint = () => {
    const canvas = exportCanvasRef.current
    if (!canvas) return
    try {
      setPrintSrc(canvas.toDataURL('image/png'))
    } catch {
      toast.error('Could not rasterize the poster for print; this size may be past this engine’s canvas ceiling.')
    }
  }

  // The print root's image needs to be decoded before the dialog snapshots
  // the DOM, so the print run waits one tick past load, adds the isolation
  // class, and lets afterprint clean up (the resume tool's contract).
  useEffect(() => {
    if (!printSrc) return
    let cancelled = false
    let timer = 0
    const go = () => {
      if (cancelled) return
      const cleanup = () => {
        document.body.classList.remove(PRINT_CLASS)
        setPrintSrc(null)
      }
      window.addEventListener('afterprint', cleanup, { once: true })
      document.body.classList.add(PRINT_CLASS)
      window.print()
    }
    const arm = () => {
      if (!cancelled) timer = window.setTimeout(go, 60)
    }
    const img = printImgRef.current
    if (!img) return
    if (img.complete && img.naturalWidth > 0) {
      arm()
    } else {
      img.addEventListener('load', arm, { once: true })
      img.addEventListener('error', arm, { once: true })
    }
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      img.removeEventListener('load', arm)
      img.removeEventListener('error', arm)
    }
  }, [printSrc])

  const touched = JSON.stringify(doc) !== JSON.stringify(EMPTY_DOC) || backdrop !== null
  const previewLabel =
    doc.preset === 'square'
      ? 'Poster preview: 1080 square feed export'
      : `Poster preview: ${activePreset.label}, ${doc.orientation}`

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={fillSample}>
          <RefreshCw className="size-4" aria-hidden="true" /> Load sample
        </Button>
        {touched && (
          <TwoStepClear
            question="Reset the panel: text, colors, paper and backdrop go back to defaults?"
            confirmLabel="Reset"
            keepLabel="Keep"
            onErase={resetAll}
            testId="poster-reset"
            trigger={
              <>
                <RotateCcw className="size-4" aria-hidden="true" /> Reset panel
              </>
            }
          />
        )}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-4">
          <section className="rounded-xl border bg-card p-4" data-testid="poster-paper" aria-labelledby="poster-paper-h">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="size-4 text-muted-foreground" aria-hidden="true" />
              <h2 id="poster-paper-h" className="text-xs font-medium text-muted-foreground">
                Paper
              </h2>
            </div>
            <div role="group" aria-label="Paper preset" className="mt-3 flex flex-wrap gap-1.5">
              {PRESET_ORDER.map((key) => {
                const p = PRESET_MAP[key]
                const chipPx = presetPixels(key, doc.orientation)
                const active = doc.preset === key
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => patch({ preset: key })}
                    title={presetMathLine(key, doc.orientation)}
                    className={cn(
                      'flex flex-col items-start rounded-lg border px-3 py-1.5 text-left transition-colors',
                      active ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
                    )}
                  >
                    <span className="text-xs font-medium">{p.label}</span>
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {key === 'square' ? 'feed export' : `${chipPx.w} × ${chipPx.h} px`}
                    </span>
                  </button>
                )
              })}
            </div>
            {doc.preset !== 'square' && (
              <div className="mt-3">
                <ChipGroup label="Orientation" options={ORIENTATIONS} value={doc.orientation} onChange={(key) => patch({ orientation: key })} />
              </div>
            )}
            <p className="mt-3 text-xs leading-relaxed tabular-nums text-muted-foreground">
              {presetMathLine(doc.preset, doc.orientation)}
            </p>
            {overCeiling && (
              <p className="mt-2 text-xs leading-relaxed text-amber-600">
                This size is {((px.w * px.h) / 1_000_000).toFixed(1)} megapixels, past the 16.7 MP canvas ceiling WebKit engines
                impose: Chrome and Firefox draw and encode it at full 300 DPI, Safari may come back blank or refuse the encode.
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              The preview draws scaled down; the export canvas renders at the full printed pixel size.
            </p>
          </section>

          <section className="rounded-xl border bg-card p-4" aria-labelledby="poster-text-h">
            <h2 id="poster-text-h" className="text-xs font-medium text-muted-foreground">
              The text
            </h2>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="poster-headline">Headline</Label>
                <Input
                  id="poster-headline"
                  value={doc.headline}
                  onChange={(e) => patch({ headline: e.target.value })}
                  placeholder="PRINT IS NOT DEAD"
                  maxLength={80}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="poster-subhead">Subhead</Label>
                <Input
                  id="poster-subhead"
                  value={doc.subhead}
                  onChange={(e) => patch({ subhead: e.target.value })}
                  placeholder="A small press fair, one afternoon"
                  maxLength={120}
                  className="mt-1.5"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor="poster-body1">Body line 1</Label>
                  <Input
                    id="poster-body1"
                    value={doc.body1}
                    onChange={(e) => patch({ body1: e.target.value })}
                    placeholder="Saturday 14 June, 10:00 to 18:00"
                    maxLength={120}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="poster-body2">Body line 2</Label>
                  <Input
                    id="poster-body2"
                    value={doc.body2}
                    onChange={(e) => patch({ body2: e.target.value })}
                    placeholder="The Old Print Works, Foundry Lane"
                    maxLength={120}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="poster-body3">Body line 3</Label>
                  <Input
                    id="poster-body3"
                    value={doc.body3}
                    onChange={(e) => patch({ body3: e.target.value })}
                    placeholder="Entry free; twelve presses running"
                    maxLength={120}
                    className="mt-1.5"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="poster-footer">Footer strip</Label>
                <Input
                  id="poster-footer"
                  value={doc.footer}
                  onChange={(e) => patch({ footer: e.target.value })}
                  placeholder="Date · venue · contact line"
                  maxLength={120}
                  className="mt-1.5"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <ChipGroup label="Alignment" options={ALIGNS} value={doc.align} onChange={(key) => patch({ align: key })} />
                <ChipGroup label="Vertical position" options={VERTICALS} value={doc.vertical} onChange={(key) => patch({ vertical: key })} />
              </div>
              <div>
                <Label htmlFor="poster-scale">Size scale: {doc.sizeScale.toFixed(2)}×</Label>
                <Slider
                  id="poster-scale"
                  aria-label="Text size scale"
                  min={0.6}
                  max={1.6}
                  step={0.05}
                  value={[doc.sizeScale]}
                  onValueChange={([v]) => patch({ sizeScale: v })}
                  className="mt-2"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Scales the headline, subhead and body together; the footer strip keeps its own size, it is furniture.
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Letter spacing</p>
                <div role="group" aria-label="Letter spacing" className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={doc.tracked}
                    onClick={() => patch({ tracked: true })}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      doc.tracked ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
                    )}
                  >
                    Tracked
                  </button>
                  <button
                    type="button"
                    aria-pressed={!doc.tracked}
                    onClick={() => patch({ tracked: false })}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                      !doc.tracked ? 'border-primary bg-primary/10 text-primary' : 'bg-card text-foreground/80 hover:bg-muted/60',
                    )}
                  >
                    Normal
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Tracked draws the headline and subhead character by character with a fixed gap; Normal keeps the engine’s own
                  kerning. The footer strip carries its own light tracking either way.
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Blank fields are left out of the drawing; the headline wraps and shrinks once to fit its width.
            </p>
          </section>

          <section className="rounded-xl border bg-card p-4" aria-labelledby="poster-backdrop-h">
            <h2 id="poster-backdrop-h" className="text-xs font-medium text-muted-foreground">
              Backdrop (optional)
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={backdropPick.pick}>
                <ImagePlus className="size-4" aria-hidden="true" /> Pick an image
              </Button>
              {backdrop && (
                <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={removeBackdrop}>
                  Remove
                </Button>
              )}
            </div>
            {backdrop && (
              <div className="mt-3 flex items-center gap-3">
                <img src={backdrop.url} alt={`Backdrop: ${backdrop.name}`} className="size-16 rounded-lg border object-cover" />
                <p className="min-w-0 text-xs text-muted-foreground">
                  {backdrop.name} · {backdrop.width} × {backdrop.height} px, drawn cover-fit behind the type.
                </p>
              </div>
            )}
            {backdropPick.input}
            {backdropError && (
              <p className="mt-3 text-xs text-destructive" aria-live="polite">
                {backdropError}
              </p>
            )}
            <div className="mt-3">
              <Label htmlFor="poster-scrim">Scrim: {Math.round(doc.scrim * 100)}%</Label>
              <Slider
                id="poster-scrim"
                aria-label="Scrim opacity over the backdrop"
                min={0}
                max={0.9}
                step={0.05}
                value={[doc.scrim]}
                onValueChange={([v]) => patch({ scrim: v })}
                className="mt-2"
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                A black veil over the image so the type stays legible; it applies when a backdrop is loaded.
              </p>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              PNG, JPEG or WebP, up to {MAX_BACKDROP_MB} MB. The image never uploads and never stores: it is decoded into an
              in-memory bitmap in this tab, and reload clears it.
            </p>
          </section>

          <section className="rounded-xl border bg-card p-4" aria-labelledby="poster-colors-h">
            <h2 id="poster-colors-h" className="text-xs font-medium text-muted-foreground">
              Colors
            </h2>
            <div className="mt-3 space-y-4">
              {ROLES.map((role) => (
                <div key={role.key}>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`poster-${role.key}-hex`}>{role.name}</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">{doc[role.key]}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {ACCENTS.map((a) => (
                      <button
                        key={a.hex}
                        type="button"
                        aria-label={`${role.name}: ${a.label}`}
                        aria-pressed={doc[role.key] === a.hex}
                        title={a.label}
                        onClick={() => setColor(role.key, a.hex)}
                        style={{ backgroundColor: a.hex }}
                        className={cn(
                          'size-7 rounded-full border border-foreground/20 transition-shadow',
                          doc[role.key] === a.hex
                            ? 'ring-2 ring-foreground/70 ring-offset-2 ring-offset-card'
                            : 'hover:ring-2 hover:ring-muted-foreground/40',
                        )}
                      />
                    ))}
                    <Input
                      id={`poster-${role.key}-hex`}
                      value={hexDrafts[role.key]}
                      onChange={(e) => setHexDrafts((s) => ({ ...s, [role.key]: e.target.value }))}
                      onBlur={() => applyHex(role.key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          applyHex(role.key)
                        }
                      }}
                      placeholder="#f59e0b"
                      aria-label={`${role.name} hex color`}
                      aria-invalid={hexErrors[role.key] ? true : undefined}
                      spellCheck={false}
                      maxLength={7}
                      className="w-28"
                    />
                  </div>
                  {hexErrors[role.key] && <p className="mt-1.5 text-xs text-destructive">{hexErrors[role.key]}</p>}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Six accents on the roster, no blue among them; the hex field takes any 6-digit value and refuses the rest by name,
              keeping the previous color.
            </p>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border bg-card p-4" data-testid="poster-preview">
            <p className="text-xs font-medium text-muted-foreground">Preview</p>
            <div className="mt-2 rounded-lg border bg-muted/40 p-3">
              <canvas
                ref={previewCanvasRef}
                role="img"
                aria-label={previewLabel}
                className="mx-auto block h-auto max-w-full"
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed tabular-nums text-muted-foreground">
              drawn at {Math.round(scale * 100)}% scale by the same render function that draws the export · {px.w} × {px.h} px
            </p>
            {/* The export canvas: hidden but mounted; this is the one that
                encodes the PNG and the print image, at full 300 DPI pixels. */}
            <canvas ref={exportCanvasRef} className="hidden" aria-hidden="true" tabIndex={-1} />
          </section>

          <section className="rounded-xl border bg-card p-4" data-testid="poster-export" aria-labelledby="poster-export-h">
            <p id="poster-export-h" className="text-xs font-medium text-muted-foreground">
              Export
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button type="button" onClick={() => void downloadPng()} disabled={busy}>
                <Download className="size-4" aria-hidden="true" /> Download PNG
              </Button>
              <Button type="button" variant="outline" onClick={handlePrint}>
                <Printer className="size-4" aria-hidden="true" /> Print
              </Button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              lands as <span className="tabular-nums">{fileName}</span>, the headline run through the house filename guard. The
              PNG encodes from the export canvas at the full 300 DPI pixel size.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Print sends the rendered sheet to your browser’s dialog with the page margins stripped in the print stylesheet; pick
              the matching paper size there and the dialog does the PDF.
            </p>
          </section>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honest limits, printed: the backdrop is capped at {MAX_BACKDROP_MB} MB because this tab decodes it into memory; the
        headline shrinks once to fit its width, and one word wider than the sheet would still be drawn as it is; the print path adds
        no margins of its own, the dialog’s paper choice does that work. There is no storage here on purpose: image work does not
        belong in localStorage, so there is no key, nothing to sync, and reload clears the tray. Reset panel clears the fields
        themselves; nothing was ever written anywhere.
      </p>

      <PrivacyStrip detail="Nothing leaves this tab: the poster renders on your own canvas, the PNG downloads locally, and nothing uploads, nothing stores." />

      {/* Print-only portal: the rendered sheet as an image, mounted as a
          direct child of <body>, shown exclusively by the print stylesheet. */}
      {mounted
        ? createPortal(
            <div id={PRINT_ROOT_ID} aria-hidden="true">
              {printSrc ? <img ref={printImgRef} src={printSrc} alt="" /> : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
