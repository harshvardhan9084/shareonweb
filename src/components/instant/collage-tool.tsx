'use client'

// Collage Studio — tiles in, a layout picked, one canvas drawn and saved.
// The draw is plain math: every tile is center cover-cropped into its cell
// (scale = max(cell ÷ image), overflow clipped) so nothing distorts, and the
// corner radius is a real rounded-rect clip on the exported pixels — roundRect
// when the engine has it, an arcTo path when it does not. Nothing uploads and
// nothing persists: big photo blobs do not belong in localStorage, so a reload
// clears the sheet and this page says so instead of pretending. Twelve tiles
// is the cap; decode runs on the main thread and past it the tab feels it.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Download, Images, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

/** Hard cap on tiles: decode runs on the main thread, and the layout math
 *  below (grid 4 by 3, feature's two-column stack) is tuned to stay sensible
 *  up to here. */
const MAX_TILES = 12

/** Every engine has a canvas pixel ceiling (WebKit's is 16.7 MP — the 4096 ×
 *  4096 area). A plan that crosses it gets its height squeezed; cover-crop
 *  absorbs the shorter cells and the caption names the clamp. */
const MAX_CANVAS_PIXELS = 16_700_000

/** The visible preview paints at most this wide; the export canvas stays at
 *  the full chosen width, hidden but mounted. */
const PREVIEW_MAX_W = 640

const OUTPUT_WIDTHS = [1080, 1440, 2160]

type TileSource = ImageBitmap | HTMLImageElement | HTMLCanvasElement

interface Tile {
  id: string
  name: string
  /** Thumbnail/display URL: an object URL for picked files and sample blobs
   *  (revoked on removal or clear), a data URL only as the toBlob fallback. */
  url: string
  revokable: boolean
  sample: boolean
  source: TileSource
  width: number
  height: number
}

type LayoutId = 'grid' | 'filmstrip-h' | 'filmstrip-v' | 'feature' | 'centerpiece'

const LAYOUTS: Array<{ id: LayoutId; label: string; blurb: string }> = [
  { id: 'grid', label: 'Grid', blurb: 'even rows × columns of squares; any leftover width goes to the last row' },
  { id: 'filmstrip-h', label: 'Strip across', blurb: 'one equal row, every tile a square' },
  { id: 'filmstrip-v', label: 'Strip down', blurb: 'one column of full-width 16:9 tiles' },
  { id: 'feature', label: 'Feature', blurb: 'first image large on the left, the rest stacked on the right' },
  { id: 'centerpiece', label: 'Centerpiece', blurb: 'one image in the middle, four ringing it — needs exactly 5 images' },
]

const BG_SWATCHES: Array<{ hex: string; label: string }> = [
  { hex: '#ffffff', label: 'white' },
  { hex: '#f5f1e8', label: 'warm paper' },
  { hex: '#e5e1d8', label: 'stone' },
  { hex: '#d6c7a1', label: 'sand' },
  { hex: '#0f766e', label: 'teal' },
  { hex: '#1f3d2b', label: 'forest' },
  { hex: '#26262b', label: 'graphite' },
  { hex: '#111111', label: 'ink' },
]

/** The four demo tiles: gradients drawn here with big letters — placeholders,
 *  honestly labeled as samples in the strip. */
const SAMPLE_TILES: Array<{ letter: string; from: string; to: string }> = [
  { letter: 'A', from: '#0f766e', to: '#134e4a' },
  { letter: 'B', from: '#d97706', to: '#7c2d12' },
  { letter: 'C', from: '#e11d48', to: '#881337' },
  { letter: 'D', from: '#4d7c0f', to: '#1a2e05' },
]

interface CellRect {
  x: number
  y: number
  w: number
  h: number
}

interface LayoutPlan {
  cells: CellRect[]
  canvasW: number
  canvasH: number
  caption: string
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp|avif)$/i

function isImageFile(f: File): boolean {
  return f.type.startsWith('image/') || IMAGE_EXT.test(f.name)
}

/** Decode a picked image into a drawable source. createImageBitmap first
 *  (with EXIF orientation applied); an <img> on the same object URL reads the
 *  natural dimensions when the engine lacks the API. The object URL doubles
 *  as the thumbnail and is revoked when the tile leaves the sheet. */
async function decodeFile(file: File, id: string): Promise<Tile | null> {
  const url = URL.createObjectURL(file)
  try {
    let source: TileSource
    let w: number
    let h: number
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
      source = bitmap
      w = bitmap.width
      h = bitmap.height
    } catch {
      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('decode failed'))
        img.src = url
      })
      source = img
      w = img.naturalWidth
      h = img.naturalHeight
    }
    return { id, name: file.name, url, revokable: true, sample: false, source, width: w, height: h }
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

/** Lay one row of `count` cells into `cols` column slots: each cell takes
 *  floor(cols/count) slots and the first (cols % count) cells take one more,
 *  so the row always fills the full width and no slot sits empty. */
function spanRow(count: number, cols: number, cellW: number, cellH: number, g: number, x0: number, y: number): CellRect[] {
  const base = Math.floor(cols / count)
  const extra = cols - base * count
  const cells: CellRect[] = []
  let x = x0
  for (let i = 0; i < count; i++) {
    const span = base + (i < extra ? 1 : 0)
    const w = span * cellW + (span - 1) * g
    cells.push({ x, y, w, h: cellH })
    x += w + g
  }
  return cells
}

function planGrid(n: number, g: number, cw: number): { cells: CellRect[]; contentH: number; caption: string } {
  const cols = Math.ceil(Math.sqrt(n))
  const rows = Math.ceil(n / cols)
  const cellW = (cw - (cols - 1) * g) / cols
  const full = Math.floor(n / cols)
  const cells: CellRect[] = []
  for (let r = 0; r < rows; r++) {
    const inRow = r < full ? cols : n - full * cols
    cells.push(...spanRow(inRow, cols, cellW, cellW, g, 0, r * (cellW + g)))
  }
  const contentH = rows * cellW + (rows - 1) * g
  const lastRow = n - full * cols
  let caption = n === 1 ? 'one image fills the frame as a square' : `${n} images land ${cols} by ${rows} — square tiles`
  if (lastRow > 0 && lastRow < cols && !(Math.floor(cols / lastRow) === 1 && cols % lastRow === 0)) {
    caption += `; the last row's ${lastRow} share the leftover width`
  }
  return { cells, contentH, caption }
}

function planStripH(n: number, g: number, cw: number): { cells: CellRect[]; contentH: number; caption: string } {
  const cellW = (cw - (n - 1) * g) / n
  const cells: CellRect[] = []
  for (let i = 0; i < n; i++) cells.push({ x: i * (cellW + g), y: 0, w: cellW, h: cellW })
  return {
    cells,
    contentH: cellW,
    caption: n === 1 ? 'one image, one square' : `${n} images in one equal row — each tile is 1/${n} of the width, square`,
  }
}

function planStripV(n: number, g: number, cw: number): { cells: CellRect[]; contentH: number; caption: string } {
  const cellH = (cw * 9) / 16
  const cells: CellRect[] = []
  for (let i = 0; i < n; i++) cells.push({ x: 0, y: i * (cellH + g), w: cw, h: cellH })
  return {
    cells,
    contentH: n * cellH + (n - 1) * g,
    caption: n === 1 ? 'one image, 16:9' : `${n} images in one column — full-width 16:9 tiles`,
  }
}

function planFeature(n: number, g: number, cw: number): { cells: CellRect[]; contentH: number; caption: string } {
  if (n === 1) {
    const h = (cw * 3) / 4
    return { cells: [{ x: 0, y: 0, w: cw, h }], contentH: h, caption: 'one image fills the frame (4:3)' }
  }
  const m = n - 1
  const rightCols = m <= 5 ? 1 : 2
  const rightRows = Math.ceil(m / rightCols)
  const contentH = (cw * 3) / 4
  const leftW = cw * 0.6 - g / 2
  const rightW = cw * 0.4 - g / 2
  const rightCellH = (contentH - (rightRows - 1) * g) / rightRows
  const cells: CellRect[] = [{ x: 0, y: 0, w: leftW, h: contentH }]
  const full = Math.floor(m / rightCols)
  for (let r = 0; r < rightRows; r++) {
    const inRow = r < full ? rightCols : m - full * rightCols
    cells.push(...spanRow(inRow, rightCols, rightW, rightCellH, g, leftW + g, r * (rightCellH + g)))
  }
  const stack = rightCols === 1 ? 'one column' : 'two columns'
  const caption =
    n === 2
      ? 'the first image takes the left 60%, the second fills the right'
      : `the first image takes the left 60%; the other ${m} stack in ${stack} on the right`
  return { cells, contentH, caption }
}

/** One half-width image in the middle, four ringing it top / right / bottom /
 *  left, the four corners left to the background. Only valid at exactly 5. */
function planCenterpiece(g: number, cw: number): { cells: CellRect[]; contentH: number; caption: string } {
  const q = cw / 4
  const half = cw / 2
  const cells: CellRect[] = [
    { x: q + g / 2, y: q + g / 2, w: half - g, h: half - g }, // center — tile 1
    { x: q + g / 2, y: 0, w: half - g, h: q - g / 2 }, // top
    { x: cw * 0.75 + g / 2, y: q + g / 2, w: q - g / 2, h: half - g }, // right
    { x: q + g / 2, y: cw * 0.75 + g / 2, w: half - g, h: q - g / 2 }, // bottom
    { x: 0, y: q + g / 2, w: q - g / 2, h: half - g }, // left
  ]
  return {
    cells,
    contentH: cw,
    caption: 'the first image sits half-width in the middle; the other four ring it top, right, bottom, left — the corners stay background',
  }
}

function planLayout(layout: LayoutId, count: number, gap: number, outputW: number, pad: number): LayoutPlan | null {
  if (count < 1) return null
  const cw = outputW - pad * 2
  if (cw <= 0) return null
  // Centerpiece is a 5-image layout by definition; anything else falls back
  // to grid and says so.
  const use: LayoutId = layout === 'centerpiece' && count !== 5 ? 'grid' : layout
  let core: { cells: CellRect[]; contentH: number; caption: string }
  switch (use) {
    case 'filmstrip-h':
      core = planStripH(count, gap, cw)
      break
    case 'filmstrip-v':
      core = planStripV(count, gap, cw)
      break
    case 'feature':
      core = planFeature(count, gap, cw)
      break
    case 'centerpiece':
      core = planCenterpiece(gap, cw)
      break
    default:
      core = planGrid(count, gap, cw)
  }
  let caption = core.caption
  if (layout === 'centerpiece' && count !== 5) {
    caption = 'centerpiece needs exactly 5 images (1 center + 4 ring) — grid took over until the count matches'
  }
  const canvasH = Math.round(core.contentH + pad * 2)
  const maxTotalH = Math.floor(MAX_CANVAS_PIXELS / outputW)
  if (canvasH > maxTotalH) {
    // Squeeze height only, keep every cell's width — cover-crop absorbs the
    // shorter cells, and the caption carries the clamp so the math stays honest.
    const k = (maxTotalH - pad * 2) / core.contentH
    for (const c of core.cells) {
      c.y *= k
      c.h *= k
    }
    caption += ` — clamped to ${maxTotalH} px tall so every browser can still rasterize it`
    return { cells: core.cells, canvasW: outputW, canvasH: maxTotalH, caption }
  }
  return { cells: core.cells, canvasW: outputW, canvasH, caption }
}

/** Rounded-rect path for the cell clip: roundRect where the engine has it,
 *  a manual arcTo path where it does not. */
function roundedPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad)
    return
  }
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

/** Paint the plan: background fill, then each tile center cover-cropped into
 *  its cell — scale = max(cell ÷ image), the overflow clipped away, so nothing
 *  distorts. Works at any canvas scale; the preview passes a transform. */
function drawCollage(
  ctx: CanvasRenderingContext2D,
  plan: LayoutPlan,
  tiles: Tile[],
  opts: { pad: number; bg: string; radius: number },
): void {
  ctx.clearRect(0, 0, plan.canvasW, plan.canvasH)
  ctx.fillStyle = opts.bg
  ctx.fillRect(0, 0, plan.canvasW, plan.canvasH)
  for (let i = 0; i < plan.cells.length; i++) {
    const tile = tiles[i]
    if (!tile) break
    const c = plan.cells[i]
    ctx.save()
    roundedPath(ctx, opts.pad + c.x, opts.pad + c.y, c.w, c.h, opts.radius)
    ctx.clip()
    const s = Math.max(c.w / tile.width, c.h / tile.height)
    const sw = c.w / s
    const sh = c.h / s
    ctx.drawImage(
      tile.source,
      (tile.width - sw) / 2,
      (tile.height - sh) / 2,
      sw,
      sh,
      opts.pad + c.x,
      opts.pad + c.y,
      c.w,
      c.h,
    )
    ctx.restore()
  }
}

export function CollageTool() {
  const [tiles, setTiles] = useState<Tile[]>([])
  const [layout, setLayout] = useState<LayoutId>('grid')
  const [gap, setGap] = useState(8)
  const [pad, setPad] = useState(24)
  const [radius, setRadius] = useState(12)
  const [bg, setBg] = useState('#ffffff')
  const [hexDraft, setHexDraft] = useState('#ffffff')
  const [hexError, setHexError] = useState('')
  const [width, setWidth] = useState(1440)
  const [quality, setQuality] = useState(0.9)
  const [notice, setNotice] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  // Ref mirror of `tiles` — async intake and the clear path read the real
  // current sheet at commit time, not a render closure a slow decode leaves
  // behind (the watermark tool's commitImages doctrine).
  const tilesRef = useRef<Tile[]>([])
  const idRef = useRef(0)
  const mountedRef = useRef(false)
  const exportCanvasRef = useRef<HTMLCanvasElement>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)
  // Newer renders bump this token; a stale async render loses on check.
  const renderTokenRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      for (const t of tilesRef.current) if (t.revokable) URL.revokeObjectURL(t.url)
    }
  }, [])

  const commit = (next: Tile[]) => {
    tilesRef.current = next
    setTiles(next)
  }

  const plan = useMemo(
    () => planLayout(layout, tiles.length, gap, width, pad),
    [layout, tiles.length, gap, width, pad],
  )

  // Re-render on any state change. The draw itself is synchronous (sources are
  // pre-decoded), but it runs behind one animation-frame yield and a token:
  // a slider drag queues several renders and only the newest may paint, so a
  // render that lands after a tile was removed quietly loses.
  useEffect(() => {
    if (tiles.length === 0 || !plan) return
    const token = ++renderTokenRef.current
    let alive = true
    const render = async () => {
      await new Promise<number>((resolve) => requestAnimationFrame(resolve))
      if (!alive || token !== renderTokenRef.current) return
      const exportCanvas = exportCanvasRef.current
      const previewCanvas = previewCanvasRef.current
      if (!exportCanvas || !previewCanvas) return
      const opts = { pad, bg, radius }
      exportCanvas.width = plan.canvasW
      exportCanvas.height = plan.canvasH
      const ectx = exportCanvas.getContext('2d')
      if (ectx) drawCollage(ectx, plan, tiles, opts)
      const scale = Math.min(1, PREVIEW_MAX_W / plan.canvasW)
      previewCanvas.width = Math.max(1, Math.round(plan.canvasW * scale))
      previewCanvas.height = Math.max(1, Math.round(plan.canvasH * scale))
      const pctx = previewCanvas.getContext('2d')
      if (!pctx) return
      pctx.setTransform(scale, 0, 0, scale, 0, 0)
      drawCollage(pctx, plan, tiles, opts)
    }
    void render()
    return () => {
      alive = false
    }
  }, [tiles, plan, pad, bg, radius])

  const intake = async (files: File[]) => {
    const accepted: Tile[] = []
    const rejected: string[] = []
    let leftOut = 0
    for (const file of files) {
      if (!isImageFile(file)) {
        rejected.push(`${file.name} — rejected: not an image (${file.type || 'no type declared'})`)
        continue
      }
      if (tilesRef.current.length + accepted.length >= MAX_TILES) {
        leftOut++
        continue
      }
      const tile = await decodeFile(file, `tile-${++idRef.current}`)
      if (tile) accepted.push(tile)
      else rejected.push(`${file.name} — rejected: this browser could not decode it`)
    }
    if (!mountedRef.current) {
      for (const t of accepted) if (t.revokable) URL.revokeObjectURL(t.url)
      return
    }
    // Commit against the sheet as it exists NOW (a removal during decode is
    // already reflected in the ref), and take only what fits under the cap.
    const base = tilesRef.current
    const fit = accepted.slice(0, Math.max(0, MAX_TILES - base.length))
    for (const t of accepted.slice(fit.length)) if (t.revokable) URL.revokeObjectURL(t.url)
    if (fit.length > 0) commit([...base, ...fit])
    const overflow = leftOut + accepted.length - fit.length
    const lines = [...rejected]
    if (overflow > 0) {
      lines.push(`the cap is ${MAX_TILES} images — ${overflow} file${overflow === 1 ? ' was' : 's were'} left out`)
    }
    setNotice(lines)
  }

  const removeTile = (id: string) => {
    const t = tilesRef.current.find((x) => x.id === id)
    if (!t) return
    if (t.revokable) URL.revokeObjectURL(t.url)
    commit(tilesRef.current.filter((x) => x.id !== id))
  }

  const clearAll = () => {
    for (const t of tilesRef.current) if (t.revokable) URL.revokeObjectURL(t.url)
    commit([])
    setNotice([])
  }

  /** Four gradient tiles drawn on offscreen canvases with big letters —
   *  usable inputs so the whole flow demos without the visitor's files. */
  const fillSamples = () => {
    const room = MAX_TILES - tilesRef.current.length
    if (room <= 0) {
      setNotice([`the cap is ${MAX_TILES} images — the sheet is full; remove a tile or clear to make room`])
      return
    }
    void (async () => {
      const built: Tile[] = []
      for (const s of SAMPLE_TILES.slice(0, room)) {
        const canvas = document.createElement('canvas')
        canvas.width = 900
        canvas.height = 1200
        const ctx = canvas.getContext('2d')
        if (ctx) {
          const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
          grad.addColorStop(0, s.from)
          grad.addColorStop(1, s.to)
          ctx.fillStyle = grad
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.font = '700 340px "Hanken Grotesk", system-ui, sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillStyle = 'rgba(255, 255, 255, 0.82)'
          ctx.fillText(s.letter, canvas.width / 2, canvas.height / 2 + 14)
        }
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        built.push({
          id: `tile-${++idRef.current}`,
          name: `Sample tile ${s.letter} — drawn in this tab`,
          url: blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png'),
          revokable: blob !== null,
          sample: true,
          source: canvas,
          width: canvas.width,
          height: canvas.height,
        })
      }
      if (!mountedRef.current) {
        for (const t of built) if (t.revokable) URL.revokeObjectURL(t.url)
        return
      }
      const base = tilesRef.current
      const fit = built.slice(0, Math.max(0, MAX_TILES - base.length))
      for (const t of built.slice(fit.length)) if (t.revokable) URL.revokeObjectURL(t.url)
      if (fit.length > 0) commit([...base, ...fit])
      setNotice(
        fit.length < SAMPLE_TILES.length
          ? [`the cap is ${MAX_TILES} images — ${fit.length} of the ${SAMPLE_TILES.length} sample tiles fit`]
          : [],
      )
    })()
  }

  const applyHex = () => {
    const m = /^#?([0-9a-fA-F]{6})$/.exec(hexDraft.trim())
    if (m) {
      const hex = `#${m[1].toLowerCase()}`
      setBg(hex)
      setHexDraft(hex)
      setHexError('')
    } else {
      setHexError('not a 6-digit hex color — try #f5f1e8')
    }
  }

  const download = async (kind: 'png' | 'jpg') => {
    const canvas = exportCanvasRef.current
    if (!canvas || !plan || tiles.length === 0) return
    setBusy(true)
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, kind === 'png' ? 'image/png' : 'image/jpeg', kind === 'jpg' ? quality : undefined),
      )
      if (!blob) {
        toast.error('Could not encode the collage — try again.')
        return
      }
      downloadBlob(blob, `collage-${Date.now()}.${kind}`)
    } finally {
      setBusy(false)
    }
  }

  // Display state for the chips: centerpiece selected but the count drifted
  // off 5 reads as grid, because that is what the plan actually draws.
  const activeLayout: LayoutId = layout === 'centerpiece' && tiles.length !== 5 ? 'grid' : layout

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={fillSamples}>
          <Images className="size-4" aria-hidden="true" /> Fill sample tiles
        </Button>
        {tiles.length > 0 && (
          <TwoStepClear question="Clear the sheet and every tile in it?" onErase={clearAll} confirmLabel="Clear" />
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Intake, tiles, layout, style */}
        <div className="space-y-4">
          <div data-testid="collage-drop">
            <DropZone
              onFiles={(files) => void intake(files)}
              accept="image/*"
              multiple
              title="Drop images for the collage"
              hint={`JPEG · PNG · WebP · GIF · AVIF — up to ${MAX_TILES} images; the cap is the decode budget, not a suggestion`}
              chooseLabel={`Choose images (${tiles.length}/${MAX_TILES})`}
              promise="They are decoded and drawn onto a canvas in this tab — nothing uploads, and nothing is stored."
            />
          </div>

          {notice.length > 0 && (
            <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground" aria-live="polite">
              <ul className="list-inside list-disc space-y-0.5">
                {notice.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          {tiles.length > 0 && (
            <div className="rounded-xl border bg-card p-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                {tiles.length} of {MAX_TILES} tiles, in arrival order — the × removes one
              </p>
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {tiles.map((t, i) => (
                  <li key={t.id} className="relative overflow-hidden rounded-lg border bg-muted/40">
                    <img src={t.url} alt={`Tile ${i + 1}: ${t.name}`} className="aspect-[4/3] w-full object-cover" />
                    <span className="absolute left-1 top-1 rounded bg-background/85 px-1 text-[10px] font-medium tabular-nums text-muted-foreground">
                      {i + 1}
                    </span>
                    {t.sample && (
                      <span className="absolute bottom-1 left-1 rounded bg-background/85 px-1 text-[10px] text-muted-foreground">
                        sample
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeTile(t.id)}
                      aria-label={`Remove tile ${i + 1}: ${t.name}`}
                      className="absolute right-1 top-1 rounded-full bg-background/85 p-1 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-4 rounded-xl border bg-card p-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Layout</p>
              <div
                data-testid="collage-layout"
                role="group"
                aria-label="Collage layout"
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {LAYOUTS.map((l) => {
                  const disabled = l.id === 'centerpiece' && tiles.length !== 5
                  return (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={activeLayout === l.id}
                      disabled={disabled}
                      title={disabled ? 'needs exactly 5 images — 1 center + 4 ring' : l.blurb}
                      onClick={() => setLayout(l.id)}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                        activeLayout === l.id
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'bg-background hover:bg-muted',
                      )}
                    >
                      {l.label}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {plan ? plan.caption : (LAYOUTS.find((l) => l.id === layout)?.blurb ?? '')}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="collage-gap">Gap: {gap} px</Label>
                <Slider
                  id="collage-gap"
                  aria-label="Gap between tiles"
                  min={0}
                  max={40}
                  step={1}
                  value={[gap]}
                  onValueChange={([v]) => setGap(v)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="collage-pad">Outer padding: {pad} px</Label>
                <Slider
                  id="collage-pad"
                  aria-label="Outer padding around the collage"
                  min={0}
                  max={80}
                  step={1}
                  value={[pad]}
                  onValueChange={([v]) => setPad(v)}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="collage-radius">Corner radius: {radius} px</Label>
                <Slider
                  id="collage-radius"
                  aria-label="Corner radius of the exported tiles"
                  min={0}
                  max={40}
                  step={1}
                  value={[radius]}
                  onValueChange={([v]) => setRadius(v)}
                  className="mt-2"
                />
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              The radius is a real rounded-rect clip on the exported pixels (roundRect, or an arcTo path where the
              engine lacks it) — not a CSS effect on the preview.
            </p>

            <div className="space-y-2">
              <Label htmlFor="collage-bg-hex">Background</Label>
              <div className="flex flex-wrap items-center gap-2">
                {BG_SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    aria-label={`Background: ${s.label}`}
                    aria-pressed={bg === s.hex}
                    title={s.label}
                    onClick={() => {
                      setBg(s.hex)
                      setHexDraft(s.hex)
                      setHexError('')
                    }}
                    style={{ backgroundColor: s.hex }}
                    className={cn(
                      'size-7 rounded-full border border-black/10 transition-shadow',
                      bg === s.hex ? 'ring-2 ring-primary ring-offset-2 ring-offset-card' : 'hover:ring-2 hover:ring-muted-foreground/40',
                    )}
                  />
                ))}
                <Input
                  id="collage-bg-hex"
                  value={hexDraft}
                  onChange={(e) => setHexDraft(e.target.value)}
                  onBlur={applyHex}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      applyHex()
                    }
                  }}
                  placeholder="#f5f1e8"
                  aria-label="Background hex color"
                  aria-invalid={hexError ? true : undefined}
                  spellCheck={false}
                  maxLength={7}
                  className="w-28"
                />
                <span className="text-xs tabular-nums text-muted-foreground">{bg}</span>
              </div>
              {hexError && <p className="text-xs text-destructive">{hexError}</p>}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Output width</p>
              <div role="group" aria-label="Output width" className="flex flex-wrap gap-1.5">
                {OUTPUT_WIDTHS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    aria-pressed={width === w}
                    onClick={() => setWidth(w)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-medium tabular-nums transition-colors',
                      width === w ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                    )}
                  >
                    {w} px
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">the canvas renders at this width; height follows the cells&apos; aspect</p>
            </div>
          </div>
        </div>

        {/* Preview + export */}
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">Preview</p>
            <div data-testid="collage-canvas" className="mt-2">
              {tiles.length === 0 || !plan ? (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/40 px-6 text-center">
                  <Images className="size-6 text-muted-foreground" aria-hidden="true" />
                  <p className="max-w-[38ch] text-xs leading-relaxed text-muted-foreground">
                    the collage draws here — drop up to {MAX_TILES} images, or fill the sample tiles to see the whole
                    flow without your own files
                  </p>
                </div>
              ) : (
                <canvas
                  ref={previewCanvasRef}
                  role="img"
                  aria-label={`Collage preview: ${tiles.length} tiles, ${LAYOUTS.find((l) => l.id === activeLayout)?.label ?? 'grid'} layout`}
                  className="block h-auto max-w-full"
                />
              )}
              {plan && tiles.length > 0 && (
                <p className="mt-2 text-xs leading-relaxed tabular-nums text-muted-foreground">
                  {plan.caption} · exports at {plan.canvasW} × {plan.canvasH} px
                </p>
              )}
            </div>
            {/* The export canvas — hidden but mounted; this is the one that
                encodes the download, at the full chosen width. */}
            <canvas ref={exportCanvasRef} className="hidden" aria-hidden="true" tabIndex={-1} />
          </div>

          <div className="space-y-4 rounded-xl border bg-card p-4" data-testid="collage-export">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">Export</p>
              <span className="text-xs text-muted-foreground">
                lands as <span className="tabular-nums">{'collage-<timestamp>'}</span>.png / .jpg — written from this
                tab
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="collage-quality">JPG quality: {Math.round(quality * 100)}%</Label>
              </div>
              <Slider
                id="collage-quality"
                aria-label="JPG export quality"
                min={0.5}
                max={1}
                step={0.01}
                value={[quality]}
                onValueChange={([v]) => setQuality(v)}
              />
              <p className="text-xs text-muted-foreground">the PNG button ignores this — PNG has no quality dial</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void download('png')} disabled={busy || tiles.length === 0 || !plan}>
                <Download className="size-4" aria-hidden="true" /> Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void download('jpg')}
                disabled={busy || tiles.length === 0 || !plan}
              >
                <Download className="size-4" aria-hidden="true" /> Download JPG
              </Button>
            </div>
          </div>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: every tile is center cover-cropped into its cell (nothing squashes), the
        layout captions state the exact cell math — including the height clamp that keeps the canvas under every
        browser&apos;s pixel ceiling — and the sample tiles are gradients drawn here with letters on them, marked
        &ldquo;sample&rdquo; in the strip. Nothing is stored anywhere: reload the tab and the sheet is gone, which for
        photos is the honest default.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: the images are decoded in this tab, drawn onto a canvas here, and the download is written straight from it — no upload, no server. No localStorage key exists either, so a reload clears every tile; for photos that is the honest default." />
    </div>
  )
}
