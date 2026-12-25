'use client'

// Passport photo tool: crop any face-on photo to a true-millimeter ID size
// (35 x 45, 51 x 51, 25 x 35 or custom mm), then print a cut-out sheet of
// copies on A4 or 10 x 15 paper. Honesty rules it keeps: the export canvas
// is exactly ceil(mm / 25.4 x dpi) pixels per side, so the dpi in the
// filename is a fact, not a hope, and the resolution check says plainly
// when a crop will print soft; the sheet math (5 mm margins, 2 mm gaps,
// hairline cut guides) is counted before anything prints. Everything runs
// in this tab; nothing uploads and nothing persists.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Download, ImagePlus, Printer, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'

// ------------------------------------------------------------------- types

interface MmSize {
  w: number
  h: number
}

/** A crop rectangle in SOURCE pixel coordinates. */
interface CropRect {
  x: number
  y: number
  w: number
  h: number
}

/** One decoded photo: ImageBitmap and the Image element fallback look alike. */
interface LoadedPhoto {
  source: CanvasImageSource
  width: number
  height: number
  release: () => void
}

type SizePresetId = '35x45' | '51x51' | '25x35' | 'custom'
type SheetId = 'a4-portrait' | 'a4-landscape' | '4x6'

/** In-progress pointer drag, in CSS stage px, captured at pointerdown. */
type DragState = { id: number; x0: number; y0: number; cx0: number; cy0: number; k: number }

/** The clamped crop plus the zoom bounds the slider and wheel live inside. */
type CropFrame = { rect: CropRect; maxH: number; minH: number; zoom: number; zoomMax: number }

// --------------------------------------------------------------- constants

const MM_PER_IN = 25.4
const GAP_MM = 2
const MARGIN_MM = 5
const STAGE_MAX_H = 420
const DARK_BG_LUMA = 120
const MAX_DECODE_PIXELS = 100 * 1_000_000
const MAX_SHEET_SIDE = 8192
const MAX_SHEET_AREA = 40 * 1_000_000
const PRINT_CLASS = 'sow-printing-passport-sheet'
const PRINT_ROOT_ID = 'sow-passport-print-root'
const PRINT_FALLBACK_MS = 120_000

const SIZE_PRESETS: Array<{ id: SizePresetId; label: string }> = [
  { id: '35x45', label: '35 x 45 mm (India, Schengen)' },
  { id: '51x51', label: '51 x 51 mm (US visa)' },
  { id: '25x35', label: '25 x 35 mm (stamp size)' },
  { id: 'custom', label: 'Custom mm' },
]

const PRESET_MM: Record<Exclude<SizePresetId, 'custom'>, MmSize> = {
  '35x45': { w: 35, h: 45 },
  '51x51': { w: 51, h: 51 },
  '25x35': { w: 25, h: 35 },
}

interface SheetDef {
  id: SheetId
  label: string
  mmW: number
  mmH: number
  /** The @page size declaration for this sheet. */
  page: string
  /** Filename fragment for the sheet download. */
  file: string
}

const SHEET_A4_PORTRAIT: SheetDef = {
  id: 'a4-portrait',
  label: 'A4 portrait',
  mmW: 210,
  mmH: 297,
  page: 'A4 portrait',
  file: 'a4-portrait',
}

const SHEETS: SheetDef[] = [
  SHEET_A4_PORTRAIT,
  { id: 'a4-landscape', label: 'A4 landscape', mmW: 297, mmH: 210, page: 'A4 landscape', file: 'a4-landscape' },
  { id: '4x6', label: '10 x 15 cm (4 x 6 in)', mmW: 101.6, mmH: 152.4, page: '101.6mm 152.4mm', file: '4x6' },
]

// Canvas strokes cannot read CSS tokens, so the canvas colours below are
// literals by necessity: a white-on-dark double stroke that stays visible
// over any photo, paper white for the sheet, one grey for the cut guides.

// ------------------------------------------------------------ pure helpers

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Millimeters to integer print pixels: ceil, never floor, so the printed
 *  size is never under the stated mm at the stated dpi. */
function neededPx(mm: number, dpi: number): number {
  return Math.ceil((mm / MM_PER_IN) * dpi)
}

/** A millimeter value from raw input; a string return is the refusal reason,
 *  named with the range so the fix is obvious (the parseHex pattern). */
function parseMm(raw: string, lo: number, hi: number, label: string): number | string {
  const v = raw.trim()
  if (v === '') return `${label} wants a number from ${lo} to ${hi} mm`
  const n = Number(v)
  if (!Number.isFinite(n)) return `${label} wants a number from ${lo} to ${hi} mm; got "${v}"`
  if (n < lo || n > hi) return `${label} wants ${lo} to ${hi} mm; ${v} is outside the range`
  return n
}

/** 35 or 35.5, never "35.0" — mm and dpi belong in filenames as typed. */
function trimNum(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1)))
}

function fileTag(m: MmSize): string {
  return `${trimNum(m.w)}x${trimNum(m.h)}`
}

/** Resolve the crop state into a legal rect for the current image and
 *  aspect: the height clamps to what fits, the width follows the locked
 *  aspect, and the center clamps so the rect never leaves the photo. */
function resolveCrop(imgW: number, imgH: number, aspect: number, rectH: number, cx: number, cy: number): CropFrame {
  const maxH = Math.min(imgH, imgW / aspect)
  const minH = Math.min(maxH, Math.max(32, maxH * 0.12))
  const h = clampN(rectH > 0 ? rectH : maxH, minH, maxH)
  const w = h * aspect
  const x = clampN(cx, w / 2, imgW - w / 2)
  const y = clampN(cy, h / 2, imgH - h / 2)
  return { rect: { x: x - w / 2, y: y - h / 2, w, h }, maxH, minH, zoom: maxH / h, zoomMax: maxH / minH }
}

/** Fit a stage box for the image inside the measured container width and a
 *  max height; the stage aspect always equals the image aspect, so mapping
 *  pointer coordinates to source pixels is one ratio, no letterboxing. */
function fitStage(srcW: number, srcH: number, availW: number, maxH: number): { w: number; h: number } | null {
  if (srcW < 1 || srcH < 1 || availW < 1) return null
  const aspect = srcW / srcH
  const w = Math.min(availW, maxH * aspect)
  return { w, h: w / aspect }
}

/** Copies across a sheet with hard margins and gaps: floor((usable + gap) /
 *  (cell + gap)) per axis, the textbook tiling count. */
function fitCopies(
  sheetW: number,
  sheetH: number,
  photoW: number,
  photoH: number,
  gap: number,
  margin: number,
): { cols: number; rows: number; count: number } {
  const cols = Math.floor((sheetW - 2 * margin + gap) / (photoW + gap))
  const rows = Math.floor((sheetH - 2 * margin + gap) / (photoH + gap))
  const c = Math.max(0, cols)
  const r = Math.max(0, rows)
  return { cols: c, rows: r, count: c * r }
}

/** The sheet's raster size at dpi, capped at 8192 px per side and 40 MP:
 *  some engines refuse bigger canvases, and printer drivers resample the
 *  image to the device resolution anyway, so the cap costs nothing real. */
function sheetRasterPx(sheet: SheetDef, dpi: number): { w: number; h: number } {
  const u = dpi / MM_PER_IN
  const w = sheet.mmW * u
  const h = sheet.mmH * u
  const k = Math.min(1, MAX_SHEET_SIDE / w, MAX_SHEET_SIDE / h, Math.sqrt(MAX_SHEET_AREA / (w * h)))
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
}

/** The single-photo export: exactly outW x outH device pixels, white-backed
 *  so transparent sources print as agencies expect them. */
function buildPhotoCanvas(photo: LoadedPhoto, rect: CropRect, outW: number, outH: number): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, outW, outH)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo.source, rect.x, rect.y, rect.w, rect.h, 0, 0, outW, outH)
  return canvas
}

/** The print sheet: white paper, every copy drawn from the same crop rect at
 *  the sheet raster, hairline cut guides stroked around each cell. Copies
 *  start at the margin box and leftover space is split evenly so the grid
 *  centers on the paper. */
function buildSheetCanvas(
  photo: LoadedPhoto,
  rect: CropRect,
  sheet: SheetDef,
  photoMm: MmSize,
  dpi: number,
): HTMLCanvasElement | null {
  const raster = sheetRasterPx(sheet, dpi)
  const W = raster.w
  const H = raster.h
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const fit = fitCopies(sheet.mmW, sheet.mmH, photoMm.w, photoMm.h, GAP_MM, MARGIN_MM)
  if (fit.count < 1) return null
  const u = W / sheet.mmW
  const gridW = fit.cols * photoMm.w + (fit.cols - 1) * GAP_MM
  const gridH = fit.rows * photoMm.h + (fit.rows - 1) * GAP_MM
  const offX = MARGIN_MM + Math.max(0, (sheet.mmW - 2 * MARGIN_MM - gridW) / 2)
  const offY = MARGIN_MM + Math.max(0, (sheet.mmH - 2 * MARGIN_MM - gridH) / 2)
  const cw = photoMm.w * u
  const ch = photoMm.h * u
  for (let r = 0; r < fit.rows; r++) {
    for (let c = 0; c < fit.cols; c++) {
      const dx = (offX + c * (photoMm.w + GAP_MM)) * u
      const dy = (offY + r * (photoMm.h + GAP_MM)) * u
      ctx.drawImage(photo.source, rect.x, rect.y, rect.w, rect.h, dx, dy, cw, ch)
    }
  }
  // Hairline cut guides around each copy, stroked over the photos so they
  // survive dark clothing at the cell edges; ~0.15 mm at print size.
  ctx.strokeStyle = 'rgb(154 154 154)'
  ctx.lineWidth = Math.max(1, u * 0.15)
  for (let r = 0; r < fit.rows; r++) {
    for (let c = 0; c < fit.cols; c++) {
      ctx.strokeRect((offX + c * (photoMm.w + GAP_MM)) * u, (offY + r * (photoMm.h + GAP_MM)) * u, cw, ch)
    }
  }
  return canvas
}

/** Average luma of the crop's four corner patches, composited over white so
 *  the number is what a print would see. One small scratch canvas; a null
 *  return means pixels were unreadable and the hint stays quiet. */
function cornerBrightness(photo: LoadedPhoto, rect: CropRect): number | null {
  const minSide = Math.min(rect.w, rect.h)
  if (minSide < 4) return null
  const patch = Math.max(2, Math.min(64, Math.floor(minSide * 0.08)))
  const canvas = document.createElement('canvas')
  canvas.width = patch * 2
  canvas.height = patch * 2
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, patch * 2, patch * 2)
  const corners: Array<[number, number]> = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]
  for (const [ix, iy] of corners) {
    ctx.drawImage(
      photo.source,
      Math.round(rect.x + ix * (rect.w - patch)),
      Math.round(rect.y + iy * (rect.h - patch)),
      patch,
      patch,
      ix * patch,
      iy * patch,
      patch,
      patch,
    )
  }
  try {
    const data = ctx.getImageData(0, 0, patch * 2, patch * 2).data
    let sum = 0
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    }
    return sum / (data.length / 4)
  } catch {
    return null
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

// --------------------------------------------------------------- decoding

const HEIC_REFUSAL =
  'Your browser could not decode it; convert to JPG first, the Image Converter on this site can'

/** Shared intake checks: measurable, decodable, and inside the decode
 *  ceiling. The release callback runs on every refusal path so no bitmap
 *  or object URL leaks. */
function finishPhoto(source: CanvasImageSource, width: number, height: number, release: () => void): LoadedPhoto {
  if (width < 1 || height < 1) {
    release()
    throw new Error(HEIC_REFUSAL)
  }
  if (width * height > MAX_DECODE_PIXELS) {
    release()
    const mp = Math.max(1, Math.round((width * height) / 1_000_000))
    throw new Error(`This image measures ${mp} MP; this tab decodes up to 100 MP, so downscale it first`)
  }
  return { source, width, height, release }
}

/** Image-element fallback for engines without createImageBitmap (and for
 *  files it rejects). The object URL is revoked once decoded; the decoded
 *  element keeps drawing afterwards. */
function decodeViaImageElement(file: File): Promise<LoadedPhoto> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      try {
        resolve(
          finishPhoto(img, img.naturalWidth, img.naturalHeight, () => {
            img.src = ''
          }),
        )
      } catch (e) {
        reject(e instanceof Error ? e : new Error(HEIC_REFUSAL))
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(HEIC_REFUSAL))
    }
    img.src = url
  })
}

/** Decode with EXIF orientation applied where supported, then plain
 *  createImageBitmap, then the Image element — the last refusal names the
 *  JPG conversion, not a stack trace. */
async function decodePhoto(file: File): Promise<LoadedPhoto> {
  const type = file.type
  if (type && !type.startsWith('image/')) {
    throw new Error(`That file is not an image we can decode: it carries the type ${type}`)
  }
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return finishPhoto(bmp, bmp.width, bmp.height, () => bmp.close())
    } catch {
      try {
        const bmp = await createImageBitmap(file)
        return finishPhoto(bmp, bmp.width, bmp.height, () => bmp.close())
      } catch {
        // The bitmap path failed; the Image element gets one more try.
      }
    }
  }
  return decodeViaImageElement(file)
}

// ------------------------------------------------------- print isolation

// Print isolation, the resume tool's contract: a portal-mounted print root
// (direct child of <body>) is the only thing left visible when body carries
// the printing class. The class is added by the print button just before
// window.print() and removed on afterprint, with a fallback timer for
// engines that never fire it. The @page size is generated per sheet, so the
// style tag lives inside the print root and mounts only with it: a plain
// Ctrl+P with no built sheet prints the tool page as the browser normally
// would, never a blank page.
function printCss(sheet: SheetDef): string {
  return `
#${PRINT_ROOT_ID} { display: none; }
@media print {
  @page { size: ${sheet.page}; margin: 0; }
  html, body { background: #ffffff !important; }
  body.${PRINT_CLASS} > *:not(#${PRINT_ROOT_ID}) { display: none !important; }
  body.${PRINT_CLASS} #${PRINT_ROOT_ID} { display: block !important; }
  body.${PRINT_CLASS} #${PRINT_ROOT_ID} img {
    display: block !important;
    width: ${sheet.mmW}mm !important;
    height: ${sheet.mmH}mm !important;
  }
}
`
}

/** Stable no-op subscription backing the hydration check (resume tool). */
const subscribeNoop = () => () => {}

// ------------------------------------------------------------- component

export function PassportPhotoTool() {
  const [photo, setPhoto] = useState<LoadedPhoto | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preset, setPreset] = useState<SizePresetId>('35x45')
  const [customW, setCustomW] = useState('35')
  const [customH, setCustomH] = useState('45')
  const [dpi, setDpi] = useState<300 | 600>(300)
  const [sheetId, setSheetId] = useState<SheetId>('a4-portrait')
  // Crop state lives in SOURCE pixels: rect height plus center point. The
  // aspect is never stored, it is derived from the size preset, so switching
  // presets re-frames without losing the subject.
  const [rectH, setRectH] = useState(0)
  const [center, setCenter] = useState({ x: 0, y: 0 })
  const [brightness, setBrightness] = useState<number | null>(null)
  const [printSrc, setPrintSrc] = useState<string | null>(null)
  const [availW, setAvailW] = useState(0)
  // Last valid custom size: the crop keeps working while a half-typed value
  // is refused, and the refusal sentence stays under the inputs.
  const [lastCustom, setLastCustom] = useState<MmSize>({ w: 35, h: 45 })

  const stageWrapRef = useRef<HTMLDivElement>(null)
  const stageBoxRef = useRef<HTMLDivElement>(null)
  const photoCanvasRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const printImgRef = useRef<HTMLImageElement | null>(null)
  const replaceRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<DragState | null>(null)

  const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false)

  const parsedW = useMemo(() => parseMm(customW, 20, 60, 'Custom width'), [customW])
  const parsedH = useMemo(() => parseMm(customH, 20, 80, 'Custom height'), [customH])
  // Refusal only counts while Custom is the active preset: a half-typed value
  // must not block the presets, and switching away drops the stale refusal.
  const customRefusal =
    preset === 'custom'
      ? typeof parsedW === 'string'
        ? parsedW
        : typeof parsedH === 'string'
          ? parsedH
          : null
      : null

  // Commit valid custom sizes; invalid input keeps the last legal geometry.
  useEffect(() => {
    if (preset !== 'custom') return
    const w = parsedW
    const h = parsedH
    if (typeof w === 'number' && typeof h === 'number') setLastCustom({ w, h })
  }, [preset, parsedW, parsedH])

  const dims: MmSize = useMemo(() => {
    if (preset !== 'custom') return PRESET_MM[preset]
    const w = parsedW
    const h = parsedH
    if (typeof w === 'number' && typeof h === 'number') return { w, h }
    return lastCustom
  }, [preset, parsedW, parsedH, lastCustom])

  const activeSheet = SHEETS.find((s) => s.id === sheetId) ?? SHEET_A4_PORTRAIT

  const crop = useMemo(() => {
    if (!photo) return null
    return resolveCrop(photo.width, photo.height, dims.w / dims.h, rectH, center.x, center.y)
  }, [photo, dims, rectH, center])

  const stage = useMemo(
    () => (photo ? fitStage(photo.width, photo.height, availW, STAGE_MAX_H) : null),
    [photo, availW],
  )

  const needW = neededPx(dims.w, dpi)
  const needH = neededPx(dims.h, dpi)
  const cropPxW = crop ? Math.round(crop.rect.w) : 0
  const cropPxH = crop ? Math.round(crop.rect.h) : 0
  const soft = crop !== null && (cropPxW < needW || cropPxH < needH)

  const sheetFit = useMemo(
    () => fitCopies(activeSheet.mmW, activeSheet.mmH, dims.w, dims.h, GAP_MM, MARGIN_MM),
    [activeSheet, dims],
  )
  const raster = useMemo(() => sheetRasterPx(activeSheet, dpi), [activeSheet, dpi])

  const canExport = photo !== null && crop !== null && customRefusal === null && sheetFit.count > 0

  // ------------------------------------------------------------- effects

  // Measure the stage container; the stage is sized in an effect, never
  // during render (the resume tool's preview pattern).
  useEffect(() => {
    const el = stageWrapRef.current
    if (!el) return
    setAvailW(Math.max(0, Math.round(el.clientWidth)))
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0
      setAvailW(Math.max(0, Math.round(w)))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [photo])

  // Free the previous decode when a new one replaces it or on unmount.
  useEffect(() => {
    if (!photo) return
    return () => photo.release()
  }, [photo])

  // The fitted photo layer, device-pixel aware.
  useEffect(() => {
    const canvas = photoCanvasRef.current
    if (!canvas || !photo || !stage) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = Math.max(1, Math.round(stage.w * dpr))
    const H = Math.max(1, Math.round(stage.h * dpr))
    if (canvas.width !== W) canvas.width = W
    if (canvas.height !== H) canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, stage.w, stage.h)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(photo.source, 0, 0, photo.width, photo.height, 0, 0, stage.w, stage.h)
  }, [photo, stage])

  // The overlay: dimmed surroundings, the crop frame, the dashed head oval
  // (top of head near 10% below the frame top, chin near 75%) and a center
  // crosshair. Pure drawing, safe at pointer-move rate.
  useEffect(() => {
    const canvas = overlayRef.current
    if (!canvas || !photo || !stage || !crop) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = Math.max(1, Math.round(stage.w * dpr))
    const H = Math.max(1, Math.round(stage.h * dpr))
    if (canvas.width !== W) canvas.width = W
    if (canvas.height !== H) canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, stage.w, stage.h)
    const k = stage.w / photo.width
    const rx = crop.rect.x * k
    const ry = crop.rect.y * k
    const rw = crop.rect.w * k
    const rh = crop.rect.h * k
    ctx.fillStyle = 'rgba(10, 14, 13, 0.55)'
    ctx.beginPath()
    ctx.rect(0, 0, stage.w, stage.h)
    ctx.rect(rx, ry, rw, rh)
    ctx.fill('evenodd')
    ctx.strokeStyle = 'rgba(10, 14, 13, 0.6)'
    ctx.lineWidth = 2.5
    ctx.strokeRect(rx, ry, rw, rh)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.25
    ctx.strokeRect(rx, ry, rw, rh)
    const topY = ry + rh * 0.1
    const chinY = ry + rh * 0.75
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    ctx.ellipse(rx + rw / 2, (topY + chinY) / 2, rw * 0.3, (chinY - topY) / 2, 0, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(10, 14, 13, 0.5)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.setLineDash([])
    const cx = rx + rw / 2
    const cy = ry + rh / 2
    const arm = Math.min(10, Math.min(rw, rh) * 0.12)
    ctx.beginPath()
    ctx.moveTo(cx - arm, cy)
    ctx.lineTo(cx + arm, cy)
    ctx.moveTo(cx, cy - arm)
    ctx.lineTo(cx, cy + arm)
    ctx.strokeStyle = 'rgba(10, 14, 13, 0.55)'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.stroke()
  }, [photo, stage, crop])

  // Wheel zoom needs a non-passive listener to keep the page from scrolling.
  // The rect height simply multiplies; resolveCrop clamps it against the
  // current image and aspect.
  useEffect(() => {
    const el = overlayRef.current
    if (!el || !photo) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      setRectH((h) => (e.deltaY < 0 ? h / 1.12 : h * 1.12))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [photo, stage])

  // The background hint reads the crop corners on a short debounce, so it
  // never recomputes at pointer-move rate (the blur-region proof pattern).
  useEffect(() => {
    if (!photo || !crop) {
      setBrightness(null)
      return
    }
    const t = window.setTimeout(() => setBrightness(cornerBrightness(photo, crop.rect)), 250)
    return () => window.clearTimeout(t)
  }, [photo, crop])

  // The print run: the sheet raster lands in the detached print root, the
  // dialog opens one tick after the image has decoded, and cleanup follows
  // the resume tool's contract. afterprint removes the class and unmounts
  // the root; a two-minute fallback covers engines that never fire
  // afterprint (the main engines suspend timers while a modal dialog is
  // open, so the fallback only ever cleans up an abandoned run).
  useEffect(() => {
    if (!printSrc) return
    let cancelled = false
    let goTimer = 0
    let fallbackTimer = 0
    const cleanup = () => {
      window.clearTimeout(fallbackTimer)
      document.body.classList.remove(PRINT_CLASS)
      setPrintSrc(null)
    }
    const go = () => {
      if (cancelled) return
      window.addEventListener('afterprint', cleanup, { once: true })
      fallbackTimer = window.setTimeout(cleanup, PRINT_FALLBACK_MS)
      document.body.classList.add(PRINT_CLASS)
      window.print()
    }
    const arm = () => {
      if (cancelled) return
      goTimer = window.setTimeout(go, 60)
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
      window.clearTimeout(goTimer)
      img.removeEventListener('load', arm)
      img.removeEventListener('error', arm)
    }
  }, [printSrc])

  // Belt and braces: the printing class never outlives this component.
  useEffect(() => () => document.body.classList.remove(PRINT_CLASS), [])

  // ------------------------------------------------------------ handlers

  async function handleFiles(files: File[]) {
    const file = files[0]
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const p = await decodePhoto(file)
      const maxH = Math.min(p.height, p.width / (dims.w / dims.h))
      setPhoto(p)
      setRectH(maxH)
      setCenter({ x: p.width / 2, y: p.height / 2 })
      setBrightness(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That file could not be opened in this tab.')
    } finally {
      setBusy(false)
    }
  }

  function startOver() {
    setPhoto(null)
    setError(null)
    setBusy(false)
    setPreset('35x45')
    setCustomW('35')
    setCustomH('45')
    setDpi(300)
    setSheetId('a4-portrait')
    setRectH(0)
    setCenter({ x: 0, y: 0 })
    setBrightness(null)
    setPrintSrc(null)
  }

  function stagePoint(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null {
    const overlay = overlayRef.current
    if (!overlay) return null
    const box = overlay.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return null
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!photo || !stage || !crop || e.button !== 0) return
    const p = stagePoint(e)
    if (!p) return
    const k = photo.width / stage.w
    const sx = p.x * k
    const sy = p.y * k
    const r = crop.rect
    const slack = 12 * k
    if (sx < r.x - slack || sx > r.x + r.w + slack || sy < r.y - slack || sy > r.y + r.h + slack) return
    dragRef.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cx0: center.x, cy0: center.y, k }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // The pointer moved on before capture; the drag still works uncaught.
    }
    e.preventDefault()
    stageBoxRef.current?.focus({ preventScroll: true })
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    setCenter({ x: d.cx0 + (e.clientX - d.x0) * d.k, y: d.cy0 + (e.clientY - d.y0) * d.k })
  }

  function endDrag(e: React.PointerEvent<HTMLCanvasElement>) {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    dragRef.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  /** Keyboard alternative to dragging: arrows move the frame, plus and minus
   *  zoom. Everything clamps in resolveCrop. */
  function onStageKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!photo) return
    const step = Math.max(1, Math.round(Math.min(photo.width, photo.height) * 0.02))
    switch (e.key) {
      case 'ArrowLeft':
        setCenter((c) => ({ x: c.x - step, y: c.y }))
        break
      case 'ArrowRight':
        setCenter((c) => ({ x: c.x + step, y: c.y }))
        break
      case 'ArrowUp':
        setCenter((c) => ({ x: c.x, y: c.y - step }))
        break
      case 'ArrowDown':
        setCenter((c) => ({ x: c.x, y: c.y + step }))
        break
      case '+':
      case '=':
        setRectH((h) => h / 1.15)
        break
      case '-':
      case '_':
        setRectH((h) => h * 1.15)
        break
      default:
        return
    }
    e.preventDefault()
  }

  function onZoomChange(values: number[]) {
    if (!crop) return
    const z = values[0] ?? crop.zoom
    setRectH(crop.maxH / z)
  }

  async function downloadPhoto() {
    if (!photo || !crop) return
    const canvas = buildPhotoCanvas(photo, crop.rect, needW, needH)
    if (!canvas) {
      toast.error('This browser refused to create the export canvas.')
      return
    }
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92)
    if (!blob) {
      toast.error('The browser refused to encode the JPEG; try 300 dpi.')
      return
    }
    downloadBlob(blob, `passport-${fileTag(dims)}-${dpi}dpi.jpg`)
  }

  async function downloadSheet() {
    if (!photo || !crop) return
    const canvas = buildSheetCanvas(photo, crop.rect, activeSheet, dims, dpi)
    if (!canvas) {
      toast.error('This browser refused to build the sheet canvas; try 300 dpi.')
      return
    }
    const blob = await canvasToBlob(canvas, 'image/png')
    if (!blob) {
      toast.error('The browser refused to encode the sheet PNG; try 300 dpi.')
      return
    }
    downloadBlob(blob, `passport-${fileTag(dims)}-sheet-${activeSheet.file}.png`)
  }

  function printSheet() {
    if (!photo || !crop) return
    const canvas = buildSheetCanvas(photo, crop.rect, activeSheet, dims, dpi)
    if (!canvas) {
      toast.error('This browser refused to build the sheet canvas; try 300 dpi.')
      return
    }
    try {
      setPrintSrc(canvas.toDataURL('image/jpeg', 0.95))
    } catch {
      toast.error('The browser refused to rasterize the sheet; try 300 dpi.')
    }
  }

  // -------------------------------------------------------------- render

  return (
    <div className="space-y-4">
      {photo === null && (
        <DropZone
          onFiles={(files) => {
            void handleFiles(files)
          }}
          accept="image/*"
          multiple={false}
          title="Drop a photo to crop"
          hint="JPG, PNG or WebP; a face-on shot works best"
          chooseLabel="Choose a photo"
          promise="I decode and crop it right here in this tab; nothing uploads."
        />
      )}
      {busy && <p className="text-xs text-muted-foreground">Decoding…</p>}
      {error !== null && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive"
        >
          {error}
        </p>
      )}

      {photo !== null && (
        <>
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => replaceRef.current?.click()}>
              <ImagePlus className="size-3.5" aria-hidden="true" /> Replace photo
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={startOver}>
              <RotateCcw className="size-3.5" aria-hidden="true" /> Start over
            </Button>
            <input
              ref={replaceRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void handleFiles([f])
                e.target.value = ''
              }}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="pp-size">Photo size</Label>
              <Select value={preset} onValueChange={(v) => setPreset(v as SizePresetId)}>
                <SelectTrigger id="pp-size" className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SIZE_PRESETS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="pp-dpi">Print resolution</Label>
              <Select value={String(dpi)} onValueChange={(v) => setDpi(v === '600' ? 600 : 300)}>
                <SelectTrigger id="pp-dpi" className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="300">300 dpi</SelectItem>
                  <SelectItem value="600">600 dpi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {preset === 'custom' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="pp-custom-w">Width (mm)</Label>
                <Input
                  id="pp-custom-w"
                  type="number"
                  inputMode="decimal"
                  min={20}
                  max={60}
                  step="any"
                  value={customW}
                  onChange={(e) => setCustomW(e.target.value)}
                  aria-invalid={typeof parsedW === 'string'}
                  className="min-w-0"
                />
              </div>
              <div className="min-w-0 space-y-1.5">
                <Label htmlFor="pp-custom-h">Height (mm)</Label>
                <Input
                  id="pp-custom-h"
                  type="number"
                  inputMode="decimal"
                  min={20}
                  max={80}
                  step="any"
                  value={customH}
                  onChange={(e) => setCustomH(e.target.value)}
                  aria-invalid={typeof parsedH === 'string'}
                  className="min-w-0"
                />
              </div>
              {customRefusal !== null && (
                <p className="text-xs text-destructive sm:col-span-2">{customRefusal}</p>
              )}
            </div>
          )}

          <div className="min-w-0 space-y-2">
            <div ref={stageWrapRef} className="min-w-0 w-full">
              {stage !== null && crop !== null && (
                <div
                  ref={stageBoxRef}
                  data-testid="photo-crop-stage"
                  role="group"
                  aria-label="Photo crop frame"
                  aria-describedby="pp-stage-help"
                  tabIndex={0}
                  onKeyDown={onStageKeyDown}
                  className="relative mx-auto cursor-move touch-none overflow-hidden rounded-xl border bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  style={{ width: stage.w, height: stage.h }}
                >
                  <canvas ref={photoCanvasRef} className="block h-full w-full" aria-hidden="true" />
                  <canvas
                    ref={overlayRef}
                    className="absolute inset-0 block h-full w-full cursor-move touch-none"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>
            <p id="pp-stage-help" className="sr-only">
              Arrow keys move the crop frame; the plus key zooms in and the minus key zooms out.
            </p>
            {crop !== null && (
              <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 text-sm font-medium">Zoom</span>
                <Slider
                  aria-label="Zoom"
                  min={1}
                  max={crop.zoomMax}
                  step={0.05}
                  value={[Math.min(crop.zoom, crop.zoomMax)]}
                  onValueChange={onZoomChange}
                  className="min-w-0 flex-1"
                />
                <span className="w-14 shrink-0 text-right font-mono text-xs tabular-nums">
                  {crop.zoom.toFixed(2)}x
                </span>
              </div>
            )}
            <p className="text-xs leading-relaxed text-muted-foreground">
              Drag inside the frame to move it; the slider or the mouse wheel tightens it. The dashed
              oval marks where the head sits.
            </p>
          </div>

          {crop !== null && customRefusal === null && (
            <div className="space-y-2" aria-live="polite">
              <p
                className={
                  soft
                    ? 'rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed tabular-nums text-warning-foreground'
                    : 'rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed tabular-nums text-muted-foreground'
                }
              >
                {soft
                  ? `This crop is ${cropPxW} x ${cropPxH} px; printing at ${dpi}dpi wants ${needW} x ${needH}; the print will be soft.`
                  : `This crop is ${cropPxW} x ${cropPxH} px; printing at ${dpi}dpi wants ${needW} x ${needH}; it carries enough pixels.`}
              </p>
              {brightness !== null && (
                <p
                  className={
                    brightness < DARK_BG_LUMA
                      ? 'rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning-foreground'
                      : 'rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground'
                  }
                >
                  {brightness < DARK_BG_LUMA
                    ? 'The background reads dark; most agencies want a plain light background.'
                    : 'The background corners read bright; most agencies accept a backdrop like this.'}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Single photo</p>
              <Button
                type="button"
                className="mt-3 w-full sm:w-auto"
                onClick={() => void downloadPhoto()}
                disabled={!canExport || printSrc !== null}
              >
                <Download className="size-4" aria-hidden="true" /> Download photo
              </Button>
              <p className="mt-3 text-xs leading-relaxed tabular-nums text-muted-foreground">
                Exports at exactly {needW} x {needH} px, JPEG quality 0.92.
              </p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                passport-{fileTag(dims)}-{dpi}dpi.jpg
              </p>
            </div>
            <div className="min-w-0 rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Cut-out sheet</p>
              <div className="mt-3 space-y-1.5">
                <Label htmlFor="pp-sheet">Sheet</Label>
                <Select value={sheetId} onValueChange={(v) => setSheetId(v as SheetId)}>
                  <SelectTrigger id="pp-sheet" className="w-full min-w-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SHEETS.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p data-testid="photo-sheet-count" aria-live="polite" className="mt-3 text-sm tabular-nums">
                <span className="font-display text-xl font-semibold tracking-[-0.02em]">
                  {sheetFit.count}
                </span>{' '}
                {sheetFit.count === 1 ? 'copy fits' : 'copies fit'} on this sheet
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  data-testid="photo-print-button"
                  onClick={printSheet}
                  disabled={!canExport || printSrc !== null}
                >
                  <Printer className="size-4" aria-hidden="true" /> Print sheet
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void downloadSheet()}
                  disabled={!canExport || printSrc !== null}
                >
                  <Download className="size-4" aria-hidden="true" /> Download sheet PNG
                </Button>
              </div>
              <p className="mt-3 text-xs leading-relaxed tabular-nums text-muted-foreground">
                Copies sit 5 mm from the edges with 2 mm gaps and hairline cut guides; print at 100%
                scale. The sheet rasterizes at {raster.w} x {raster.h} px.
              </p>
            </div>
          </div>
        </>
      )}

      <PrivacyStrip detail="The photo is read, cropped and printed entirely in this tab: canvas math in the browser, no upload, no storage; closing the tab forgets the picture." />

      {hydrated && printSrc !== null
        ? createPortal(
            <div id={PRINT_ROOT_ID} aria-hidden="true">
              <img ref={printImgRef} src={printSrc} alt="" />
              <style dangerouslySetInnerHTML={{ __html: printCss(activeSheet) }} />
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
