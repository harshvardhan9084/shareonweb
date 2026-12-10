'use client'

// Sticker Sheet — arrange up to 20 images on one print-ready sheet: pick the
// cell size, the column count, the gap, the margin, the background and
// whether cells get rounded corners and index labels. Every cell is one of
// your images, cover-cropped to fill its cell, so nothing is squashed. The
// live preview composes the exact sheet the export saves.
//
// Composition runs on this tab's own Canvas engine; nothing uploads. The
// sheet layout controls persist under sow-stickersheet-settings-v1; the
// images themselves never do (and the export is always PNG, so transparent
// backgrounds survive).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Loader2, Shapes, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  formatBytes,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

interface SheetImage {
  file: File
  bitmap: ImageBitmap
  /** True when the source was decoded above the work cap and downscaled. */
  downscaled: boolean
}

type SheetBg = 'transparent' | 'white' | 'custom'

interface ComposeOpts {
  cell: number
  columns: number
  gap: number
  margin: number
  bg: SheetBg
  bgColor: string
  rounded: boolean
  labels: boolean
}

const CHECKER = 'repeating-conic-gradient(#e7e5e4 0% 25%, #fafaf9 0% 50%) 0 0 / 16px 16px'

const CHIP_ON =
  'inline-flex min-h-11 items-center rounded-full border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground'
const CHIP_OFF =
  'inline-flex min-h-11 items-center rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'

// Ceilings: above 100 MP the decode spike itself is the hazard, so the file
// is refused; anything above 12 MP is downscaled once at intake — cells are
// at most 384 px, so more pixels per source are never used anyway.
const MAX_PIXELS = 100 * 1_000_000
const SHEET_WORK_PIXELS = 12 * 1_000_000
const MAX_SHEET_IMAGES = 20

const CELLS = [128, 256, 384]
const GAPS = [8, 16, 24]
const COLUMNS = [2, 3, 4, 5, 6]
const LABEL_STRIP = 24

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Decode with EXIF orientation applied when the browser supports it, falling
 *  back to a plain decode when the option is not honored. */
async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return await createImageBitmap(file)
  }
}

/** Decode + cap in one intake step: >100 MP is refused (the caller reports
 *  it honestly), anything above `workPixels` is downscaled once. */
async function intakeImage(file: File, workPixels: number): Promise<SheetImage> {
  const raw = await decodeImage(file)
  const area = raw.width * raw.height
  if (area > MAX_PIXELS) {
    raw.close()
    throw new Error(`too-large:${Math.round(area / 1_000_000)}`)
  }
  if (area <= workPixels) return { file, bitmap: raw, downscaled: false }
  const k = Math.sqrt(workPixels / area)
  const w = Math.max(1, Math.round(raw.width * k))
  const h = Math.max(1, Math.round(raw.height * k))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  if (!ctx) return { file, bitmap: raw, downscaled: false }
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(raw, 0, 0, w, h)
  const out = canvas.transferToImageBitmap()
  raw.close()
  return { file, bitmap: out, downscaled: true }
}

/** Rounded-rectangle path shared by the HTML and Offscreen canvas contexts. */
function roundRectPath(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.arcTo(x + w, y, x + w, y + rr, rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr)
  ctx.lineTo(x + rr, y + h)
  ctx.arcTo(x, y + h, x, y + h - rr, rr)
  ctx.lineTo(x, y + rr)
  ctx.arcTo(x, y, x + rr, y, rr)
  ctx.closePath()
}

/** Compose the whole sheet into `target` (the live preview canvas or an
 *  export OffscreenCanvas — both draw the same way, so what you see is what
 *  downloads). Returns the sheet dimensions, or null when there is nothing
 *  to compose. */
function composeSheet(
  target: HTMLCanvasElement | OffscreenCanvas,
  images: SheetImage[],
  opts: ComposeOpts,
): { width: number; height: number } | null {
  if (!images.length) return null
  const cols = Math.round(clampN(opts.columns, 2, 6))
  const cell = Math.round(opts.cell)
  const gap = Math.round(opts.gap)
  const margin = clampN(Math.round(opts.margin), 0, 96)
  const rows = Math.max(1, Math.ceil(images.length / cols))
  const labels = opts.labels ? LABEL_STRIP : 0
  const W = margin * 2 + cols * cell + (cols - 1) * gap
  const H = margin * 2 + rows * (cell + labels) + (rows - 1) * gap
  target.width = W
  target.height = H
  // Narrowed per branch: the union getContext call loses its overloads, but
  // instanceof gives each canvas its own typed 2d context.
  const ctx = target instanceof OffscreenCanvas ? target.getContext('2d') : target.getContext('2d')
  if (!ctx) return null
  if (opts.bg === 'white') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, W, H)
  } else if (opts.bg === 'custom') {
    ctx.fillStyle = /^#([0-9a-f]{6})$/i.test(opts.bgColor) ? opts.bgColor : '#ffffff'
    ctx.fillRect(0, 0, W, H)
  }
  images.forEach((item, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = margin + col * (cell + gap)
    const cy = margin + row * (cell + labels + gap)
    ctx.save()
    if (opts.rounded) {
      roundRectPath(ctx, cx, cy, cell, cell, Math.round(cell * 0.12))
      ctx.clip()
    }
    // Cover-crop: scale until the cell is filled, then center the visible
    // window — every cell is fully painted, nothing is stretched.
    const bm = item.bitmap
    const s = Math.max(cell / bm.width, cell / bm.height)
    const sw = cell / s
    const sh = cell / s
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(bm, (bm.width - sw) / 2, (bm.height - sh) / 2, sw, sh, cx, cy, cell, cell)
    ctx.restore()
    if (opts.labels) {
      ctx.font = '600 14px ui-sans-serif, system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
      ctx.fillStyle = '#57534e'
      const tx = cx + cell / 2
      const ty = cy + cell + LABEL_STRIP / 2
      ctx.strokeText(String(i + 1), tx, ty)
      ctx.fillText(String(i + 1), tx, ty)
    }
  })
  return { width: W, height: H }
}

/** A 900×600 scene drawn entirely on canvas — gradient sky, sun, ridges,
 *  tonal circles and a caption — returned as a PNG File so it flows through
 *  the same intake path as a dropped file. Nothing is fetched. Every click
 *  adds one more copy of the sample, so a grid fills up honestly. */
function buildSampleImage(): Promise<File> {
  const W = 900
  const H = 600
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('canvas-unavailable'))
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#2b4a6f')
  sky.addColorStop(0.6, '#7fa3c4')
  sky.addColorStop(1, '#d9e6ee')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#f2c14e'
  ctx.beginPath()
  ctx.arc(700, 150, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(242, 193, 78, 0.35)'
  ctx.beginPath()
  ctx.arc(700, 150, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#3c5a76'
  ctx.beginPath()
  ctx.moveTo(0, 380)
  ctx.lineTo(210, 230)
  ctx.lineTo(420, 380)
  ctx.lineTo(560, 270)
  ctx.lineTo(760, 380)
  ctx.lineTo(900, 330)
  ctx.lineTo(900, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#e8f0f4'
  ctx.fillRect(0, 430, W, H - 430)
  const tones = ['#1c1c1c', '#3f3f3f', '#636363', '#878787', '#ababab', '#cfcfcf', '#f3f3f3']
  tones.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(120 + i * 110, 510, 42, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Sample image — drawn in this tab', 28, 56)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'sample-image.png', { type: 'image/png' }))
      else reject(new Error('sample-encode-failed'))
    }, 'image/png')
  })
}

interface StickerSheetSettings {
  cell: number
  columns: number
  gap: number
  margin: number
  bg: SheetBg
  bgColor: string
  rounded: boolean
  labels: boolean
}

const DEFAULTS: StickerSheetSettings = {
  cell: 256,
  columns: 3,
  gap: 16,
  margin: 16,
  bg: 'transparent',
  bgColor: '#ffffff',
  rounded: false,
  labels: false,
}

const BGS: Array<{ key: SheetBg; label: string }> = [
  { key: 'transparent', label: 'Transparent' },
  { key: 'white', label: 'White' },
  { key: 'custom', label: 'Custom color' },
]

/** Fixed square thumbnail: the bitmap is letterboxed into 64×64 on its own
 *  canvas, so nothing is stretched and no object URLs are needed. */
function SheetThumb({ bitmap }: { bitmap: ImageBitmap }) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    canvas.width = 64
    canvas.height = 64
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const s = Math.min(64 / bitmap.width, 64 / bitmap.height)
    const dw = bitmap.width * s
    const dh = bitmap.height * s
    ctx.drawImage(bitmap, (64 - dw) / 2, (64 - dh) / 2, dw, dh)
  }, [bitmap])
  return (
    <canvas
      ref={ref}
      className="size-16 rounded-lg border"
      style={{ background: CHECKER }}
      aria-hidden="true"
    />
  )
}

export function StickerSheetTool() {
  const [sheet, setSheet] = useState<SheetImage[]>([])
  const [error, setError] = useState<string | null>(null)
  const [exportBusy, setExportBusy] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawRunRef = useRef(0)
  const drawTimerRef = useRef<number | null>(null)
  const drawFnRef = useRef<() => void>(() => {})

  const [settings, setSettings] = useToolSettings<StickerSheetSettings>('stickersheet', DEFAULTS)

  const handleFiles = useCallback(
    async (files: File[]) => {
      setError(null)
      const list = files.filter(isImage)
      if (!list.length) {
        setError('None of those files is an image this tool can read — drop PNG, JPEG, WebP, GIF or BMP files.')
        return
      }
      const room = MAX_SHEET_IMAGES - sheet.length
      if (room <= 0) {
        setError(`The sheet holds up to ${MAX_SHEET_IMAGES} images — remove one to add another.`)
        return
      }
      const take = list.slice(0, room)
      const overflow = list.length - take.length
      const accepted: SheetImage[] = []
      let oversized = 0
      let undecodable = 0
      for (const f of take) {
        try {
          accepted.push(await intakeImage(f, SHEET_WORK_PIXELS))
        } catch (e) {
          if (e instanceof Error && e.message.startsWith('too-large:')) oversized++
          else undecodable++
        }
      }
      const notes: string[] = []
      if (overflow > 0) notes.push(`${overflow} file${overflow === 1 ? '' : 's'} skipped — the sheet holds up to ${MAX_SHEET_IMAGES} images.`)
      if (oversized > 0) notes.push(`${oversized} image${oversized === 1 ? '' : 's'} over 100 MP refused — decoding happens in this tab's memory.`)
      if (undecodable > 0) notes.push(`${undecodable} image${undecodable === 1 ? '' : 's'} could not be decoded by this browser.`)
      if (accepted.length > 0) setSheet([...sheet, ...accepted])
      if (notes.length > 0) setError(notes.join(' '))
    },
    [sheet],
  )

  function removeImage(idx: number) {
    setError(null)
    setSheet((prev) => {
      const item = prev[idx]
      if (item) item.bitmap.close()
      return prev.filter((_, i) => i !== idx)
    })
  }

  function reset() {
    for (const item of sheet) item.bitmap.close()
    setSheet([])
    setError(null)
  }

  function makeSample() {
    setError(null)
    buildSampleImage()
      .then((f) => void handleFiles([f]))
      .catch(() => setError('Could not generate the sample image on this device.'))
  }

  function optsFromSettings(): ComposeOpts {
    return {
      cell: CELLS.includes(settings.cell) ? settings.cell : 256,
      columns: Math.round(clampN(settings.columns, 2, 6)),
      gap: GAPS.includes(settings.gap) ? settings.gap : 16,
      margin: clampN(Math.round(settings.margin), 0, 96),
      bg: settings.bg,
      bgColor: settings.bgColor,
      rounded: settings.rounded,
      labels: settings.labels,
    }
  }

  // Keeps the ref pointed at the latest render's drawSheet so the debounced
  // effect below can fire it without re-running on every render.
  useEffect(() => {
    drawFnRef.current = drawSheet
  })

  const bumpDrawRun = useCallback(() => {
    drawRunRef.current++
  }, [])

  // Live sheet: 250 ms after the last change to the image set or any layout
  // control, recompose the preview canvas. Cleanup cancels the pending draw
  // and bumps the run id, discarding a draw superseded before it started.
  useEffect(() => {
    if (drawTimerRef.current != null) window.clearTimeout(drawTimerRef.current)
    drawTimerRef.current = window.setTimeout(() => {
      void drawFnRef.current()
    }, 250)
    return () => {
      if (drawTimerRef.current != null) window.clearTimeout(drawTimerRef.current)
      bumpDrawRun()
    }
  }, [sheet, settings, bumpDrawRun])

  function drawSheet() {
    const canvas = canvasRef.current
    if (!canvas || !sheet.length) return
    const myRun = ++drawRunRef.current
    if (myRun !== drawRunRef.current) return
    composeSheet(canvas, sheet, optsFromSettings())
  }

  async function exportSheet() {
    if (!sheet.length) return
    setExportBusy(true)
    try {
      const canvas = new OffscreenCanvas(1, 1)
      const dims = composeSheet(canvas, sheet, optsFromSettings())
      if (!dims) throw new Error('compose-failed')
      const blob = await canvas.convertToBlob({ type: 'image/png' })
      downloadBlob(blob, `sticker-sheet-${dims.width}x${dims.height}.png`)
    } catch {
      toast.error('Could not build the sheet PNG on this device.')
    } finally {
      setExportBusy(false)
    }
  }

  // The dimensions the preview (and the export) will use — derived from the
  // same formulas composeSheet applies.
  const cols = Math.round(clampN(settings.columns, 2, 6))
  const cellSafe = CELLS.includes(settings.cell) ? settings.cell : 256
  const gapSafe = GAPS.includes(settings.gap) ? settings.gap : 16
  const marginSafe = clampN(Math.round(settings.margin), 0, 96)
  const rows = Math.max(1, Math.ceil(sheet.length / cols))
  const labelStrip = settings.labels ? LABEL_STRIP : 0
  const sheetW = marginSafe * 2 + cols * cellSafe + (cols - 1) * gapSafe
  const sheetH = marginSafe * 2 + rows * (cellSafe + labelStrip) + (rows - 1) * gapSafe
  const downscaledCount = sheet.filter((s) => s.downscaled).length

  return (
    <div>
      <DropZone
        onFiles={(f) => void handleFiles(f)}
        accept="image/*"
        multiple={true}
        title={
          sheet.length === 0
            ? 'Drop images for the sheet (1 to 20)'
            : `Add more images — ${sheet.length} of ${MAX_SHEET_IMAGES} used`
        }
        hint="PNG, JPEG, WebP, GIF or BMP — processed on this device. Images over 100 MP are refused; anything over 12 MP is downscaled before use."
      />
      {sheet.length === 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button variant="secondary" className="min-h-11" onClick={makeSample} data-testid="sticker-sheet-sample">
            Try a sample image
          </Button>
          <p className="text-xs text-muted-foreground">
            Every click adds one more copy of the sample — handy for filling a grid.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
                <Shapes className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {sheet.length} image{sheet.length === 1 ? '' : 's'} · {formatBytes(sheet.reduce((s, i) => s + i.file.size, 0))}
              </p>
              <TwoStepClear
                question={`Remove all ${sheet.length} images from the sheet?`}
                onErase={reset}
                testId="sticker-sheet-clear"
                trigger={
                  <>
                    <X className="size-4" aria-hidden="true" /> Start over
                  </>
                }
              />
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {sheet.map((item, idx) => (
                <li key={`${item.file.name}-${idx}`} className="relative" data-testid={`sticker-sheet-item-${idx}`}>
                  <SheetThumb bitmap={item.bitmap} />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    aria-label={`Remove ${item.file.name} from the sheet`}
                    className="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground hover:text-foreground"
                    data-testid={`sticker-sheet-remove-${idx}`}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            {downscaledCount > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                {downscaledCount === 1 ? 'One image was' : `${downscaledCount} images were`} downscaled from the
                source to fit the work cap — cells never use more pixels than that anyway.
              </p>
            )}
          </div>

          <div className="mt-4 rounded-xl border bg-card p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Cell size</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Cell size in pixels">
                  {CELLS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={cellSafe === c}
                      onClick={() => setSettings({ cell: c })}
                      className={cellSafe === c ? CHIP_ON : CHIP_OFF}
                      data-testid={`sticker-sheet-cell-${c}`}
                    >
                      {c} px
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label>Columns</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Sheet columns">
                  {COLUMNS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={cols === c}
                      onClick={() => setSettings({ columns: c })}
                      className={cols === c ? CHIP_ON : CHIP_OFF}
                      data-testid={`sticker-sheet-columns-${c}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <Label>Gap between cells</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Gap between cells in pixels">
                  {GAPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={gapSafe === g}
                      onClick={() => setSettings({ gap: g })}
                      className={gapSafe === g ? CHIP_ON : CHIP_OFF}
                      data-testid={`sticker-sheet-gap-${g}`}
                    >
                      {g} px
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="sticker-sheet-margin">Sheet margin (px)</Label>
                <Input
                  id="sticker-sheet-margin"
                  type="number"
                  min={0}
                  max={96}
                  value={settings.margin}
                  onChange={(e) => {
                    const n = Number(e.target.value)
                    if (e.target.value !== '' && Number.isFinite(n)) setSettings({ margin: n })
                  }}
                  onBlur={() => setSettings({ margin: clampN(Math.round(settings.margin), 0, 96) })}
                  className="mt-2"
                  data-testid="sticker-sheet-margin"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Sheet background</Label>
                <div className="mt-2 flex flex-wrap gap-1.5 rounded-2xl border bg-muted/40 p-1" role="group" aria-label="Sheet background">
                  {BGS.map((b) => (
                    <button
                      key={b.key}
                      type="button"
                      aria-pressed={settings.bg === b.key}
                      onClick={() => setSettings({ bg: b.key })}
                      className={settings.bg === b.key ? CHIP_ON : CHIP_OFF}
                      data-testid={`sticker-sheet-bg-${b.key}`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
                {settings.bg === 'custom' && (
                  <div className="mt-2">
                    <Label htmlFor="sticker-sheet-bgcolor">Background color</Label>
                    <input
                      id="sticker-sheet-bgcolor"
                      type="color"
                      value={settings.bgColor}
                      onChange={(e) => setSettings({ bgColor: e.target.value })}
                      className="mt-2 h-11 w-full cursor-pointer rounded-md border bg-background p-1"
                      data-testid="sticker-sheet-bgcolor"
                    />
                  </div>
                )}
                {settings.bg === 'transparent' && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Transparent survives because the export is always PNG.
                  </p>
                )}
              </div>
              <div className="flex items-start gap-2">
                <Switch
                  id="sticker-sheet-rounded"
                  checked={settings.rounded}
                  onCheckedChange={(v) => setSettings({ rounded: v })}
                />
                <div>
                  <Label htmlFor="sticker-sheet-rounded" className="leading-snug">
                    Rounded corners on cells
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">Corner radius is 12% of the cell size.</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Switch
                  id="sticker-sheet-labels"
                  checked={settings.labels}
                  onCheckedChange={(v) => setSettings({ labels: v })}
                />
                <div>
                  <Label htmlFor="sticker-sheet-labels" className="leading-snug">
                    Index labels under each cell
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Small numbers (1, 2, 3…) in a strip under every cell — useful for cutting prints in order.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl border bg-card p-4" data-testid="sticker-sheet-preview">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Live sheet preview</p>
              <p aria-live="polite" data-testid="sticker-sheet-dims" className="text-xs text-muted-foreground">
                {sheetW}×{sheetH} px · {sheet.length} cell{sheet.length === 1 ? '' : 's'} · {cols} column{cols === 1 ? '' : 's'}
              </p>
            </div>
            <div
              className="relative mx-auto mt-3"
              style={{
                aspectRatio: `${sheetW} / ${sheetH}`,
                width: `min(100%, calc(480px * ${sheetW / sheetH}))`,
                maxHeight: 480,
              }}
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full rounded-lg border"
                style={{ background: CHECKER }}
                aria-label="Sticker sheet preview — each cell is one of your images cropped to fill the cell"
                data-testid="sticker-sheet-canvas"
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              A print-ready sheet — every cell is one of your images, cropped to fill its cell. The export
              matches this preview pixel for pixel.
            </p>
          </div>

          <div className="mt-4 rounded-xl border bg-card p-4" role="status" data-testid="sticker-sheet-result">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">Sheet — ready to save</p>
                <p aria-live="polite" data-testid="sticker-sheet-result-meta" className="mt-0.5 text-xs text-muted-foreground">
                  {sheetW}×{sheetH} px · PNG · cells {cellSafe} px · gap {gapSafe} px · margin {marginSafe} px
                </p>
              </div>
              <Button
                className="min-h-[44px]"
                onClick={() => void exportSheet()}
                disabled={exportBusy}
                data-testid="sticker-sheet-download"
              >
                {exportBusy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="size-4" aria-hidden="true" />
                )}
                {exportBusy ? 'Composing…' : 'Download PNG sheet'}
              </Button>
            </div>
          </div>
        </>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="The sheet is composed entirely in this browser's Canvas engine — your images never upload and everything runs on this device. Your layout settings stay in this browser (sow-stickersheet-settings-v1); your images never do." />
    </div>
  )
}
