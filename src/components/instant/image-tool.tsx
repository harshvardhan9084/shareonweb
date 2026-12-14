'use client'

// Image Toolkit — compress, convert, resize (pixel presets with fit-within, or
// percentage), adjust (brightness, contrast, saturation, warmth, sharpen), crop
// with a live interactive crop box (ratio locks, rule-of-thirds grid, keyboard
// control), rotate by quarter turns or fine degrees, flip, pixelate and turn
// images black & white — entirely on this device using the Canvas API and the
// browser's own encoders. Nothing is uploaded. Every control on every mode
// persists in this browser (sow-image-settings-v1), so the next output never
// needs the panel re-entered.

import { clearContinueFile, setContinueFile } from '@/lib/continue-file'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Contrast, Copy, Download, Grid2x2, Image as ImageIcon, Link2, Link2Off, Loader2, RefreshCcw, SlidersHorizontal, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { peekIncoming, subscribeIncoming, takeIncoming } from '@/lib/incoming-file'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  DownloadAllButton,
  DropZone,
  copyWithFeedback,
  downloadBlob,
  formatBytes,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { spaAnchorProps } from '@/components/platform/spa-anchor'
import { navigateView } from '@/lib/store'

type Mode = 'compress' | 'convert' | 'resize' | 'crop' | 'rotate' | 'flip' | 'pixelate' | 'bw' | 'adjust'
type Target = 'image/png' | 'image/jpeg' | 'image/webp'
type CropHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 'e' | 's' | 'w'

interface InputImage {
  file: File
  bitmap: ImageBitmap
}

interface OutputImage {
  name: string
  blob: Blob
  url: string
  srcUrl: string
  originalSize: number
  width: number
  height: number
}

const MIME_EXT: Record<Target, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

/** One-line honest blurb per convert target — what each format trades, said
 *  where the choice is made (the cloudconvert format-caption pattern). */
const CONVERT_NOTES: Record<Target, string> = {
  'image/png': 'PNG keeps transparency and exact pixels — bigger files.',
  'image/jpeg': 'JPEG suits photos — smallest at a quality cost.',
  'image/webp': 'WebP usually beats both in size, broadly supported in modern browsers.',
}

/** Resize-mode presets arm a popover with two fill actions (fit within / exact
 *  size) — they only set the width/height fields and flags; the "Process now"
 *  flow applies them, a preset never triggers processing. */
interface PresetSize {
  label: string
  w: number
  h: number
}

const PRESET_SIZES: PresetSize[] = [
  { label: 'Instagram', w: 1080, h: 1080 },
  { label: 'Story/Reel', w: 1080, h: 1920 },
  { label: 'HD', w: 1280, h: 720 },
  { label: 'Full HD', w: 1920, h: 1080 },
  { label: '4K', w: 3840, h: 2160 },
  { label: 'Avatar', w: 400, h: 400 },
]

/** Crop-box ratio locks. 'orig' resolves against the first image at use time. */
const CROP_RATIO_DEFS: Array<{ key: string; label: string; v: number | null }> = [
  { key: 'free', label: 'Free', v: null },
  { key: 'orig', label: 'Original', v: null },
  { key: '1:1', label: '1:1', v: 1 },
  { key: '4:3', label: '4:3', v: 4 / 3 },
  { key: '16:9', label: '16:9', v: 16 / 9 },
  { key: '3:2', label: '3:2', v: 3 / 2 },
  { key: '5:4', label: '5:4', v: 5 / 4 },
  { key: 'golden', label: 'Golden', v: 1.618 },
  { key: 'a4', label: 'A4', v: 1 / 1.4142 },
  { key: 'story', label: 'Story', v: 9 / 16 },
]

const HANDLES: CropHandle[] = ['nw', 'ne', 'sw', 'se', 'n', 'e', 's', 'w']

const HANDLE_POS: Record<CropHandle, string> = {
  nw: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize',
  ne: 'right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize',
  sw: 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize',
  se: 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize',
  n: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize',
  s: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize',
  e: 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
  w: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize',
}

const MODE_LABELS: Record<Mode, string> = {
  compress: 'Compress',
  convert: 'Convert',
  resize: 'Resize',
  crop: 'Crop',
  rotate: 'Rotate',
  flip: 'Flip',
  pixelate: 'Pixelate',
  bw: 'B&W',
  adjust: 'Adjust',
}

/** The settings that persist across visits under sow-image-settings-v1: every
 *  control on every mode. Files, decoded bitmaps, results and view state
 *  (compare position) stay in useState — nothing image-shaped is stored. */
interface ImageSettings {
  mode: Mode
  // compress
  quality: number
  targetKB: number | null
  // convert
  target: Target
  // resize
  resizeMode: 'pixels' | 'pct'
  pct: number
  widthPx: number | ''
  heightPx: number | ''
  lockAspect: boolean
  fitWithin: boolean
  // crop / pixelate-region (absolute pixels, clamped at run time)
  cropX: number | ''
  cropY: number | ''
  cropW: number | ''
  cropH: number | ''
  cropRatioKey: string
  ratioSwapped: boolean
  gridOn: boolean
  // rotate / flip
  angle: number
  rotateExpand: boolean
  flipH: boolean
  flipV: boolean
  // pixelate
  pixelBlock: number
  pixelRegion: boolean
  // black & white
  bwMode: 'gray' | 'threshold'
  bwThreshold: number
  // adjust (color + enhance, one mode)
  adjustBrightness: number
  adjustContrast: number
  adjustSaturation: number
  adjustWarmth: number
  adjustSharpen: number
}

const DEFAULTS: ImageSettings = {
  mode: 'compress',
  quality: 75,
  targetKB: null,
  target: 'image/webp',
  resizeMode: 'pixels',
  pct: 50,
  widthPx: '',
  heightPx: '',
  lockAspect: true,
  fitWithin: false,
  cropX: 0,
  cropY: 0,
  cropW: '',
  cropH: '',
  cropRatioKey: 'free',
  ratioSwapped: false,
  gridOn: false,
  angle: 90,
  rotateExpand: false,
  flipH: true,
  flipV: false,
  pixelBlock: 10,
  pixelRegion: false,
  bwMode: 'gray',
  bwThreshold: 128,
  adjustBrightness: 100,
  adjustContrast: 100,
  adjustSaturation: 100,
  adjustWarmth: 0,
  adjustSharpen: 0,
}

/** One click from the results to the sibling tools that share this input.
 *  Curation per the owner's doctrine: rare ops stay separate tools — the row
 *  is quiet, and the handoff always starts from the saved file, not from this
 *  tab's in-memory state (which a navigation away releases). */
const HANDOFFS: Array<{ href: string; label: string; note: string }> = [
  { href: '/upscaler', label: 'Image Upscaler', note: 'Enlarge the saved result 2–4× with stepped resampling.' },
  { href: '/bg-remove', label: 'Background Remover', note: 'Cut the subject out of the saved result.' },
  { href: '/watermark', label: 'Watermark Studio', note: 'Stamp text or a logo over the saved result.' },
  { href: '/ocr-studio', label: 'OCR Studio', note: 'Read the text off the saved result.' },
]

const MODE_ON =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
const MODE_OFF =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
const CHIP_ON =
  'inline-flex min-h-11 items-center rounded-full border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground'
const CHIP_OFF =
  'inline-flex min-h-11 items-center rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'
const LOCK_ON =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/60 bg-primary/10 px-4 text-sm font-medium text-primary'
const LOCK_OFF =
  'inline-flex min-h-11 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

// File-discard notice, one flag per tool slug: loaded images live in
// component state and are destroyed on in-app navigation. Leaving with a
// batch loaded flags it, so the next visit says what happened instead of
// showing a bare dropzone that pretends nothing happened. The images
// themselves are never persisted — the flag is one string.
const DISCARD_FLAG = 'sow.fileDiscarded.image'

// Proof/preview pane surface (tool-page audit): a token-derived checkerboard
// that adapts to the theme — the muted surface with 6% ink tiles — so
// transparency reads as transparency and a light image still separates from
// the pane in dark mode. 16px tiles; the panes themselves carry a 1px ink
// outline (stronger than the border token, which vanished on dark paper).
const CHECKER: React.CSSProperties = {
  backgroundColor: 'var(--muted)',
  backgroundImage:
    'repeating-conic-gradient(color-mix(in oklch, var(--foreground) 6%, transparent) 0% 25%, transparent 0% 50%)',
  backgroundSize: '16px 16px',
}
const PANE_OUTLINE = 'border-foreground/20 dark:border-foreground/30'

// Pixel ceilings, consistent with the sibling tools (bg-remove works at a
// 1600 px edge, the upscaler refuses past 80 MP): anything above 100 MP is
// refused outright — decoding it is the memory spike — and anything above
// 25 MP is downscaled to ≤25 MP before canvas work so a batch of large
// photos cannot freeze or OOM the tab.
const MAX_MP = 100
const MAX_PIXELS = MAX_MP * 1_000_000
const WORK_PIXELS = 25 * 1_000_000

/** The bitmap all canvas work runs on: the source itself while it fits the
 *  25 MP work cap, otherwise a one-shot downscaled copy (the OCR tool caps
 *  its longest edge for the same reason). Callers must close() a returned
 *  copy — only the source bitmap outlives the encode. */
function workBitmap(src: ImageBitmap): ImageBitmap {
  const area = src.width * src.height
  if (area <= WORK_PIXELS) return src
  const k = Math.sqrt(WORK_PIXELS / area)
  const w = Math.max(1, Math.round(src.width * k))
  const h = Math.max(1, Math.round(src.height * k))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  if (!ctx) return src
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(src, 0, 0, w, h)
  return canvas.transferToImageBitmap()
}

function mimeLabel(t: string): string {
  if (t === 'image/png') return 'PNG'
  if (t === 'image/jpeg') return 'JPEG'
  if (t === 'image/webp') return 'WebP'
  if (t === 'image/gif') return 'GIF'
  if (t === 'image/bmp') return 'BMP'
  return t || 'unknown'
}

/** One-decimal byte formatter for the live-proof rows: formatBytes shows KB
 *  with one decimal but MB with two — the Original/Result rows want the same
 *  one-decimal treatment at both magnitudes. */
function formatBytes1(n: number): string {
  if (n < 1e3) return `${n} B`
  if (n < 1e6) return `${(n / 1e3).toFixed(1)} KB`
  return `${(n / 1e6).toFixed(1)} MB`
}

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Reconcile a rectangle to the ratio r. The primary dimension anchors; the
 *  other is derived and clamped, then the primary settles against it. Two
 *  passes converge inside the clamps (lo silently drops to max for
 *  degenerate tiny images). */
function ratioPair(
  w: number,
  h: number,
  r: number,
  minW: number,
  minH: number,
  maxW: number,
  maxH: number,
  primary: 'w' | 'h',
): { w: number; h: number } {
  const loW = Math.min(minW, maxW)
  const loH = Math.min(minH, maxH)
  let nw = clampN(w, loW, maxW)
  let nh = clampN(h, loH, maxH)
  for (let i = 0; i < 2; i++) {
    if (primary === 'h' && i === 0) {
      nw = clampN(Math.round(nh * r), loW, maxW)
    } else {
      nh = clampN(Math.round(nw / r), loH, maxH)
    }
    nw = clampN(Math.round(nh * r), loW, maxW)
  }
  return { w: nw, h: nh }
}

/** Pointer-drag snapshot for the interactive crop box. */
interface CropDragState {
  kind: CropHandle | 'move'
  s: number
  px0: number
  py0: number
  rx0: number
  ry0: number
  rw0: number
  rh0: number
  srcW: number
  srcH: number
  minW: number
  minH: number
  ratioVal: number | null
  origRatio: number
}

/** New crop rectangle for a drag delta. `ratio` is the effective ratio for
 *  this event (null = free; Shift inverts the locked/free state at the call
 *  site). All results are in natural pixels and clamped to bounds. */
function cropDragRect(
  d: CropDragState,
  dx: number,
  dy: number,
  ratio: number | null,
): { x: number; y: number; w: number; h: number } {
  const { rx0, ry0, rw0, rh0, srcW: W, srcH: H, minW, minH, kind } = d
  if (kind === 'move') {
    return {
      x: Math.round(clampN(rx0 + dx, 0, Math.max(0, W - rw0))),
      y: Math.round(clampN(ry0 + dy, 0, Math.max(0, H - rh0))),
      w: rw0,
      h: rh0,
    }
  }
  if (kind === 'n' || kind === 's' || kind === 'e' || kind === 'w') {
    let x = rx0
    let y = ry0
    let w = rw0
    let h = rh0
    if (kind === 'e') {
      w = Math.round(clampN(rw0 + dx, minW, Math.max(minW, W - rx0)))
      if (ratio !== null) ({ w, h } = ratioPair(w, h, ratio, minW, minH, Math.max(minW, W - rx0), Math.max(minH, H - ry0), 'w'))
    } else if (kind === 'w') {
      w = Math.round(clampN(rw0 - dx, minW, Math.max(minW, rx0 + rw0)))
      if (ratio !== null) ({ w, h } = ratioPair(w, h, ratio, minW, minH, Math.max(minW, rx0 + rw0), Math.max(minH, H - ry0), 'w'))
      x = rx0 + rw0 - w
    } else if (kind === 's') {
      h = Math.round(clampN(rh0 + dy, minH, Math.max(minH, H - ry0)))
      if (ratio !== null) ({ w, h } = ratioPair(w, h, ratio, minW, minH, Math.max(minW, W - rx0), Math.max(minH, H - ry0), 'h'))
    } else {
      h = Math.round(clampN(rh0 - dy, minH, Math.max(minH, ry0 + rh0)))
      if (ratio !== null) ({ w, h } = ratioPair(w, h, ratio, minW, minH, Math.max(minW, W - rx0), Math.max(minH, ry0 + rh0), 'h'))
      y = ry0 + rh0 - h
    }
    return { x, y, w, h }
  }
  // corner — the opposite corner stays anchored
  const west = kind === 'nw' || kind === 'sw'
  const north = kind === 'nw' || kind === 'ne'
  const ax = west ? rx0 + rw0 : rx0
  const ay = north ? ry0 + rh0 : ry0
  const maxW = Math.max(minW, west ? ax : W - ax)
  const maxH = Math.max(minH, north ? ay : H - ay)
  const rawW = west ? ax - (rx0 + dx) : rx0 + rw0 + dx - ax
  const rawH = north ? ay - (ry0 + dy) : ry0 + rh0 + dy - ay
  let w = clampN(rawW, minW, maxW)
  let h = clampN(rawH, minH, maxH)
  if (ratio !== null) {
    const primary = Math.abs(rawW - rw0) >= Math.abs(rawH - rh0) ? 'w' : 'h'
    ;({ w, h } = ratioPair(w, h, ratio, minW, minH, maxW, maxH, primary))
  }
  return {
    x: Math.round(west ? ax - w : ax),
    y: Math.round(north ? ay - h : ay),
    w: Math.round(w),
    h: Math.round(h),
  }
}

/** Otsu's threshold from a luma histogram, sampled on a small offscreen copy
 *  of the bitmap so big images stay cheap. Fully transparent pixels are
 *  skipped — cutouts often store opaque black RGB under alpha 0, which would
 *  otherwise drag the auto threshold onto the empty region. Returns null
 *  when pixels cannot be read on this device, 128 when nothing is visible. */
function otsuThreshold(bm: ImageBitmap): number | null {
  try {
    const k = Math.min(1, 512 / Math.max(bm.width, bm.height))
    const w = Math.max(1, Math.round(bm.width * k))
    const h = Math.max(1, Math.round(bm.height * k))
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(bm, 0, 0, w, h)
    const data = ctx.getImageData(0, 0, w, h).data
    const hist = new Array<number>(256).fill(0)
    let total = 0
    for (let i = 0; i < data.length; i += 4) {
      // Alpha 0 carries no visible luma — binning it would let the empty
      // region of a cutout decide the threshold.
      if (data[i + 3] === 0) continue
      const l = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2])
      hist[l]++
      total++
    }
    // Nothing visible to analyse (an empty frame): keep the neutral default
    // instead of letting an all-zero histogram decide.
    if (total === 0) return 128
    let sum = 0
    for (let i = 0; i < 256; i++) sum += i * hist[i]
    let sumB = 0
    let wB = 0
    let best = 0
    let thr = 128
    for (let i = 0; i < 256; i++) {
      wB += hist[i]
      if (wB === 0) continue
      const wF = total - wB
      if (wF === 0) break
      sumB += i * hist[i]
      const mB = sumB / wB
      const mF = (sum - sumB) / wF
      const between = wB * wF * (mB - mF) * (mB - mF)
      if (between > best) {
        best = between
        thr = i
      }
    }
    return thr
  } catch {
    return null
  }
}

/** A 1185×667 scene drawn entirely on canvas — sky gradient, sun, two
 *  mountain ridges, a red balloon on a string, a small house and a caption
 *  line — returned as a PNG File so it flows through the exact same intake
 *  path as a dropped file. Nothing is fetched; every pixel is drawn here. */
function buildSampleFile(): Promise<File> {
  const W = 1185
  const H = 667
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('canvas-unavailable'))
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#8ec9f0')
  sky.addColorStop(0.7, '#cfe6f5')
  sky.addColorStop(1, '#e8f2f7')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = 'rgba(255, 221, 130, 0.4)'
  ctx.beginPath()
  ctx.arc(948, 160, 111, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f4b942'
  ctx.beginPath()
  ctx.arc(948, 160, 64, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#9db9cf'
  ctx.beginPath()
  ctx.moveTo(0, 427)
  ctx.lineTo(178, 280)
  ctx.lineTo(318, 400)
  ctx.lineTo(474, 253)
  ctx.lineTo(637, 414)
  ctx.lineTo(799, 300)
  ctx.lineTo(962, 427)
  ctx.lineTo(1185, 370)
  ctx.lineTo(1185, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#6f92ad'
  ctx.beginPath()
  ctx.moveTo(0, 520)
  ctx.lineTo(237, 373)
  ctx.lineTo(414, 507)
  ctx.lineTo(666, 347)
  ctx.lineTo(873, 507)
  ctx.lineTo(1051, 400)
  ctx.lineTo(1185, 480)
  ctx.lineTo(1185, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#7fae6f'
  ctx.fillRect(0, 573, W, H - 573)
  ctx.strokeStyle = '#4a3b2a'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(400, 314)
  ctx.quadraticCurveTo(444, 414, 415, 533)
  ctx.stroke()
  ctx.fillStyle = '#d64541'
  ctx.beginPath()
  ctx.ellipse(400, 227, 81, 93, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(400, 319)
  ctx.lineTo(389, 337)
  ctx.lineTo(411, 337)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.beginPath()
  ctx.ellipse(370, 190, 25, 33, -0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#8a6642'
  ctx.fillRect(396, 531, 39, 28)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Sample photo — drawn in this tab', 28, 640)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'sample-photo.png', { type: 'image/png' }))
      else reject(new Error('sample-encode-failed'))
    }, 'image/png')
  })
}

export function ImageTool() {
  const [images, setImages] = useState<InputImage[]>([])
  const [outputs, setOutputs] = useState<OutputImage[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // File-discard notice (see DISCARD_FLAG): shown once when the tool mounts
  // and the previous visit left images behind.
  const [discardNotice, setDiscardNotice] = useState(false)
  // Batch loading notes: non-images skipped by a mixed drop, and the honest
  // line when a new batch retires existing results.
  const [skippedNote, setSkippedNote] = useState<string | null>(null)
  const [batchNotice, setBatchNotice] = useState<string | null>(null)
  // Compare view: one processed file at a time, original under the result.
  const [compareIdx, setCompareIdx] = useState(0)
  const [comparePos, setComparePos] = useState(50)
  // Which result's data URI was just copied (convert mode's copy affordance).
  const [copiedUri, setCopiedUri] = useState<number | null>(null)
  // Advanced-options disclosure (progressive-disclosure audit): ONE shared
  // open state for the tool — at most one mode's advanced section exists in
  // the DOM at a time, and keeping the state lifted means switching modes
  // never collapses what the user already expanded. Settings inside live in
  // useToolSettings and persist through every toggle.
  const [advOpen, setAdvOpen] = useState(false)
  const outUrlsRef = useRef<string[]>([])
  // Epoch for the batch loop: bumped on unmount so a run that outlives the
  // component aborts and releases the URLs it already minted, instead of
  // adopting object URLs nothing will ever revoke.
  const batchEpochRef = useRef(0)
  // Mirror of the images array, kept in step at every commit (handleFiles,
  // reset), so the crop fields can be seeded from the post-commit first
  // image synchronously — even when two drops race through the decode loop.
  const imagesRef = useRef<InputImage[]>([])
  // Results anchor (result-below-the-fold audit): a fresh batch scrolls its
  // verdict row into view — smooth by default, 'auto' under reduced motion.
  const resultsRef = useRef<HTMLDivElement | null>(null)
  const scrolledForBatch = useRef(false)

  // Live proof preview: the first image re-encoded through the same encode()
  // path "Process now" uses, refreshed a beat after any control changes —
  // visible proof of every setting before anything is committed.
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [proofInfo, setProofInfo] = useState<{ width: number; height: number; bytes: number } | null>(null)
  const [proofBusy, setProofBusy] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)
  const proofUrlRef = useRef<string | null>(null)
  const proofRunRef = useRef(0)
  const proofTimerRef = useRef<number | null>(null)
  // Holds the latest render's runProof so the debounced effect can fire it
  // without listing the function — and re-running — on every render.
  const proofFnRef = useRef<() => void>(() => {})

  // Settings memory (sow-image-settings-v1): every control on every mode
  // restores from this one object, so producing another output never needs
  // the panel re-entered. The partial-merge restore means a stored draft
  // written before a control existed falls back to that control's default.
  const [settings, setSettings] = useToolSettings<ImageSettings>('image', DEFAULTS)
  const {
    mode,
    quality,
    targetKB,
    target,
    resizeMode,
    pct,
    widthPx,
    heightPx,
    lockAspect,
    fitWithin,
    cropX,
    cropY,
    cropW,
    cropH,
    cropRatioKey,
    ratioSwapped,
    gridOn,
    angle,
    rotateExpand,
    flipH,
    flipV,
    pixelBlock,
    pixelRegion,
    bwMode,
    bwThreshold,
    adjustBrightness,
    adjustContrast,
    adjustSaturation,
    adjustWarmth,
    adjustSharpen,
  } = settings

  // Live preview for the interactive crop box: object URL of the first file.
  // Minted in a deferred timeout (never synchronously inside the effect body)
  // so the stale URL keeps rendering until the new one replaces it; the old
  // URL is revoked only after the swap, and everything is revoked on unmount.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const mintedForRef = useRef<File | null>(null)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  // The interactive crop box: focused after a drag from the box or from a
  // handle, so arrow-key nudging keeps working either way.
  const cropBoxRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<CropDragState | null>(null)

  const originalSize = useMemo(() => images.reduce((s, i) => s + i.file.size, 0), [images])
  const outputSize = useMemo(() => outputs.reduce((s, o) => s + o.blob.size, 0), [outputs])

  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = images[0]?.file ?? null
      if (f && mintedForRef.current === f && previewUrlRef.current) return
      const old = previewUrlRef.current
      if (f) {
        const url = URL.createObjectURL(f)
        previewUrlRef.current = url
        mintedForRef.current = f
        setPreviewUrl(url)
      } else {
        previewUrlRef.current = null
        mintedForRef.current = null
        setPreviewUrl(null)
      }
      if (old) URL.revokeObjectURL(old)
      // A proof belongs to the first image it was rendered from — drop it the
      // moment that image changes, so a previous batch's result is never
      // shown for the new one. (Appending files that keep the same first
      // image takes the early return above and keeps the proof.)
      const oldProof = proofUrlRef.current
      proofUrlRef.current = null
      setProofUrl(null)
      setProofInfo(null)
      setProofError(null)
      if (oldProof) URL.revokeObjectURL(oldProof)
    }, 0)
    return () => window.clearTimeout(t)
  }, [images])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      if (proofUrlRef.current) URL.revokeObjectURL(proofUrlRef.current)
    }
  }, [])

  // runProof is a component-scope function (it closes over the current
  // controls exactly like run() does); this keeps the ref pointed at the
  // latest render's copy so the debounced effect below can fire it while
  // its dependency list stays exactly the inputs the encode reads.
  useEffect(() => {
    proofFnRef.current = runProof
  })

  // Bumping the run id from a stable callback: the lint rule forbids touching
  // a ref's .current inside a cleanup body, and the bump must use the live
  // value (a value copied at effect-setup time could collide with an in-flight
  // run's id), so the mutation lives here where both hold.
  const bumpProofRun = useCallback(() => {
    proofRunRef.current++
  }, [])

  // Same pattern as bumpProofRun, for the batch epoch: the lint forbids
  // ref mutation inside a cleanup body, so the unmount bump lives in a
  // stable callback.
  const bumpBatchEpoch = useCallback(() => {
    batchEpochRef.current++
  }, [])

  // Live proof: 400ms after the last change to anything the first image's
  // encode reads, re-encode just that image. Dragging the crop box updates
  // state at pointer-move rate, so the debounce means the encode starts only
  // once the pointer rests. Cleanup cancels the pending encode and bumps the
  // run id, discarding a result whose settings have since been superseded.
  useEffect(() => {
    if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
    proofTimerRef.current = window.setTimeout(() => {
      void proofFnRef.current()
    }, 400)
    return () => {
      if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
      bumpProofRun()
    }
  }, [images, mode, quality, targetKB, target, resizeMode, pct, widthPx, heightPx, lockAspect, fitWithin, cropX, cropY, cropW, cropH, angle, rotateExpand, flipH, flipV, pixelBlock, pixelRegion, bwMode, bwThreshold, adjustBrightness, adjustContrast, adjustSaturation, adjustWarmth, adjustSharpen, bumpProofRun])

  const clearOutputs = useCallback(() => {
    for (const u of outUrlsRef.current) URL.revokeObjectURL(u)
    outUrlsRef.current = []
    setOutputs([])
  }, [])

  // A fresh batch of results arrives below the fold — bring the verdict row
  // into view once per run; clearing resets the flag for the next run.
  useEffect(() => {
    if (outputs.length === 0) {
      scrolledForBatch.current = false
      return
    }
    if (scrolledForBatch.current || !resultsRef.current) return
    scrolledForBatch.current = true
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultsRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' })
  }, [outputs])

  useEffect(() => {
    return () => {
      for (const u of outUrlsRef.current) URL.revokeObjectURL(u)
      bumpBatchEpoch()
      // Leaving with images loaded destroys them silently — flag it so the
      // next visit to this tool says so instead of offering a bare dropzone.
      if (imagesRef.current.length > 0) {
        try {
          window.sessionStorage.setItem(DISCARD_FLAG, '1')
        } catch {
          // Storage refused; the honest notice is best-effort by design.
        }
      }
    }
  }, [bumpBatchEpoch])

  // A flag left by the previous visit means the batch the user loaded then is
  // gone now — say so above the dropzone, once.
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISCARD_FLAG) === '1') setDiscardNotice(true)
    } catch {
      // Storage refused — no notice, nothing else changes.
    }
  }, [])

  // Reference aspect for the linked width/height fields: the first image in
  // the batch. Encoding itself already derives each file's own height from
  // its own aspect while the ratio is locked, so this only keeps the two
  // fields consistent with each other.
  const refAspect = images[0] ? images[0].bitmap.width / images[0].bitmap.height : 1

  function setWidthField(v: number | '') {
    const patch: Partial<ImageSettings> = { widthPx: v, fitWithin: false }
    if (lockAspect) patch.heightPx = v === '' || v <= 0 ? '' : Math.max(1, Math.round(v / refAspect))
    setSettings(patch)
  }

  function setHeightField(v: number | '') {
    const patch: Partial<ImageSettings> = { heightPx: v, fitWithin: false }
    if (lockAspect) patch.widthPx = v === '' || v <= 0 ? '' : Math.max(1, Math.round(v * refAspect))
    setSettings(patch)
  }

  function toggleLock() {
    const next = !lockAspect
    const patch: Partial<ImageSettings> = { lockAspect: next }
    if (!next) {
      setSettings(patch)
      return
    }
    // locking reconciles the fields, so what is shown is what gets encoded
    if (widthPx !== '' && widthPx > 0) patch.heightPx = Math.max(1, Math.round(widthPx / refAspect))
    else if (heightPx !== '' && heightPx > 0) patch.widthPx = Math.max(1, Math.round(heightPx * refAspect))
    setSettings(patch)
  }

  function applyPresetFit(p: PresetSize) {
    // fit inherently preserves the ratio — the lock opens and stays open
    setSettings({ lockAspect: false, widthPx: p.w, heightPx: p.h, fitWithin: true })
  }

  function applyPresetExact(p: PresetSize) {
    setSettings({ lockAspect: false, widthPx: p.w, heightPx: p.h, fitWithin: false })
  }

  // Q3 cross-device continue: the first loaded image is what
  // "Continue on your phone" offers to send through a Drop room; the slot
  // clears when the tool unmounts or the batch empties.
  useEffect(() => {
    if (images[0]) setContinueFile(images[0].file)
    else clearContinueFile()
  }, [images])
  useEffect(() => () => clearContinueFile(), [])
  const dismissDiscard = () => {
    setDiscardNotice(false)
    try {
      window.sessionStorage.removeItem(DISCARD_FLAG)
    } catch {
      // Storage refused — the in-memory dismissal still applies.
    }
  }

  const handleFiles = useCallback(async (files: File[]) => {
    setError(null)
    setSkippedNote(null)
    // Whatever a new batch does, the previous outputs are retired — the
    // clear itself is honest when there was something to clear.
    const hadOutputs = outUrlsRef.current.length > 0
    clearOutputs()
    if (hadOutputs) setBatchNotice('New batch loaded — previous results were cleared.')
    // Settings persist across batches on purpose (the no-re-entry rule): the
    // quality, target format, resize fields and every other control chosen
    // for the previous batch stay armed for this one. The one exception is
    // the crop rectangle below — absolute pixels are geometry of the
    // specific first image, so it is re-seeded from that image's frame.
    const imgs = files.filter(isImage)
    const skipped = files.filter((f) => !isImage(f)).map((f) => f.name)
    if (!imgs.length) {
      setError('None of those files are images. Drop PNG, JPEG, WebP, GIF or BMP files.')
      return
    }
    // The MP ceiling needs the decoded dimensions, so each file is decoded
    // first and released (bitmap.close()) when it is over the cap — the
    // refusal still avoids the spike because the bitmap never enters state.
    const accepted: InputImage[] = []
    const refused: string[] = []
    let undecodable = 0
    for (const file of imgs) {
      let bitmap: ImageBitmap
      try {
        bitmap = await createImageBitmap(file)
      } catch {
        undecodable++
        continue
      }
      const mp = (bitmap.width * bitmap.height) / 1_000_000
      if (bitmap.width * bitmap.height > MAX_PIXELS) {
        bitmap.close()
        refused.push(`${file.name} is ${Math.round(mp)} MP — the cap is ${MAX_MP} MP`)
        continue
      }
      accepted.push({ file, bitmap })
    }
    if (accepted.length > 0) {
      // A successful drop also retires the discarded-file notice: the user
      // is visibly continuing where they left off.
      setDiscardNotice(false)
      try {
        window.sessionStorage.removeItem(DISCARD_FLAG)
      } catch {
        // Storage refused — the in-memory dismissal still applies.
      }
      const next = [...imagesRef.current, ...accepted]
      imagesRef.current = next
      setImages(next)
      // The crop box, live preview and proof all target images[0] — the
      // FIRST image — so the fields are seeded from that image's bounds.
      // On an append that is the already-loaded first image, not the file
      // that just arrived.
      const b0 = next[0].bitmap
      setSettings({ cropX: 0, cropY: 0, cropW: b0.width, cropH: b0.height })
    }
    const notes: string[] = []
    if (refused.length > 0) {
      notes.push(`Refused: ${refused.join('; ')} — decoding and canvas work happen in this tab’s memory.`)
    }
    if (undecodable === 1) {
      notes.push('One of the images could not be decoded by this browser.')
    } else if (undecodable > 1) {
      notes.push(`${undecodable} of the images could not be decoded by this browser.`)
    }
    if (notes.length > 0) setError(notes.join(' '))
    // Mixed batches: non-images were silently dropped before — name them.
    if (skipped.length > 0) {
      setSkippedNote(
        skipped.length === 1
          ? `Skipped ${skipped[0]} — not an image.`
          : skipped.length <= 3
            ? `Skipped ${skipped.join(', ')} — not images.`
            : `Skipped ${skipped.slice(0, 3).join(', ')} and ${skipped.length - 3} more — not images.`,
      )
    }
  }, [clearOutputs, setSettings])

  // Q3 share/launch adoption: files that arrived from outside the app
  // (OS share target, PWA "Open with") are adopted on mount and on every
  // mailbox change, through the SAME handleFiles path the dropzone uses —
  // every guard inside applies unchanged.
  useEffect(() => {
    const adopt = () => {
      const incoming = peekIncoming()
      if (!incoming?.files?.length) return
      const shared = takeIncoming()?.files ?? []
      if (!shared.length) return
      queueMicrotask(() => {
        void handleFiles(shared)
        toast.info(shared.length === 1 ? '1 file opened from your share' : `${shared.length} files opened from your share`)
      })
    }
    adopt()
    return subscribeIncoming(adopt)
  }, [handleFiles])

  // Clears the loaded images and their results. Settings persist — that is
  // exactly what makes the next batch a no-re-entry affair.
  function reset() {
    imagesRef.current = []
    setImages([])
    clearOutputs()
    setError(null)
    setSkippedNote(null)
    setBatchNotice(null)
  }

  /** Encode a bitmap to a blob with the current options. Object URLs are
    minted in run() (one owner, revoked on replace/clear) — encode returns
    the bare result. Sources above the 25 MP work cap are downscaled first
    (workBitmap) and the temporary bitmap is released when the encode
    ends, on success or failure. */
  async function encode(img: InputImage): Promise<Omit<OutputImage, 'url' | 'srcUrl'>> {
    const work = workBitmap(img.bitmap)
    try {
      return await encodeWith(img, work)
    } finally {
      if (work !== img.bitmap) work.close()
    }
  }

  async function encodeWith(img: InputImage, work: ImageBitmap): Promise<Omit<OutputImage, 'url' | 'srcUrl'>> {
    const w0 = work.width
    const h0 = work.height
    let w = w0
    let h = h0
    // crop geometry is resolved per image: absolute box clamped to bounds,
    // so one batch setting produces a valid rect for every image
    let sx = 0
    let sy = 0
    let sw = 0
    let sh = 0
    if (mode === 'crop') {
      const reqW = cropW === '' ? 0 : Math.round(cropW)
      const reqH = cropH === '' ? 0 : Math.round(cropH)
      if (reqW < 1 || reqH < 1) throw new Error('crop-size')
      sx = Math.min(Math.max(0, Math.round(cropX === '' ? 0 : cropX)), w0 - 1)
      sy = Math.min(Math.max(0, Math.round(cropY === '' ? 0 : cropY)), h0 - 1)
      w = Math.min(reqW, w0 - sx)
      h = Math.min(reqH, h0 - sy)
    } else if (mode === 'resize') {
      if (resizeMode === 'pct') {
        const p = Math.min(400, Math.max(5, Math.round(pct)))
        w = Math.max(1, Math.round((w0 * p) / 100))
        h = Math.max(1, Math.round((h0 * p) / 100))
      } else if (fitWithin && widthPx !== '' && widthPx > 0 && heightPx !== '' && heightPx > 0) {
        const k = Math.min(widthPx / w0, heightPx / h0)
        w = Math.max(1, Math.round(w0 * k))
        h = Math.max(1, Math.round(h0 * k))
      } else if (widthPx !== '' && widthPx > 0) {
        w = Math.round(widthPx)
        h = lockAspect ? Math.round((h0 * w) / w0) : heightPx !== '' && heightPx > 0 ? Math.round(heightPx) : h0
      } else if (heightPx !== '' && heightPx > 0 && !lockAspect) {
        h = Math.round(heightPx)
      }
      // nothing requested: the frame keeps its size
    } else if (mode === 'rotate') {
      const rad = (angle * Math.PI) / 180
      const cos = Math.abs(Math.cos(rad))
      const sin = Math.abs(Math.sin(rad))
      if (rotateExpand) {
        w = Math.max(1, Math.round(w0 * cos + h0 * sin))
        h = Math.max(1, Math.round(w0 * sin + h0 * cos))
      } else {
        const norm = ((angle % 360) + 360) % 360
        if (norm === 90 || norm === 270) {
          w = h0
          h = w0
        }
        // fine angles keep the source size; the corners get clipped
      }
    } else if (mode === 'pixelate' && pixelRegion) {
      const reqW = cropW === '' ? 0 : Math.round(cropW)
      const reqH = cropH === '' ? 0 : Math.round(cropH)
      if (reqW < 1 || reqH < 1) throw new Error('crop-size')
      sx = Math.min(Math.max(0, Math.round(cropX === '' ? 0 : cropX)), w0 - 1)
      sy = Math.min(Math.max(0, Math.round(cropY === '' ? 0 : cropY)), h0 - 1)
      sw = Math.min(reqW, w0 - sx)
      sh = Math.min(reqH, h0 - sy)
      if (sw < 1 || sh < 1) throw new Error('crop-size')
    }
    const passthrough: Target = img.file.type === 'image/png' ? 'image/png' : 'image/jpeg'
    const mime: Target = mode === 'convert' ? target : mode === 'compress' ? 'image/webp' : passthrough
    const q = mode === 'compress' ? quality / 100 : mode === 'convert' && mime === 'image/png' ? undefined : 0.9

    // Target-size mode: binary-search the quality (WebP/JPEG only).
    let blob: Blob | null = null
    let usedQ = q
    if (mode === 'compress' && targetKB && mime !== 'image/png') {
      let lo = 0.05
      let hi = 0.95
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2
        const canvas = new OffscreenCanvas(w, h)
        canvas.getContext('2d')!.drawImage(work, 0, 0, w, h)
        const b = await canvas.convertToBlob({ type: mime, quality: mid })
        if (b.size / 1024 > targetKB) hi = mid
        else {
          lo = mid
          blob = b
          usedQ = mid
        }
      }
      if (!blob) {
        const canvas = new OffscreenCanvas(w, h)
        canvas.getContext('2d')!.drawImage(work, 0, 0, w, h)
        blob = await canvas.convertToBlob({ type: mime, quality: lo })
      }
      void usedQ
    } else {
      const canvas = new OffscreenCanvas(w, h)
      const ctx = canvas.getContext('2d')!
      // Flatten transparency onto white for JPEG so it does not turn black.
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
      }
      if (mode === 'crop') {
        ctx.drawImage(work, sx, sy, w, h, 0, 0, w, h)
      } else if (mode === 'rotate') {
        const rad = (angle * Math.PI) / 180
        ctx.translate(w / 2, h / 2)
        ctx.rotate(rad)
        ctx.drawImage(work, -w0 / 2, -h0 / 2)
      } else if (mode === 'flip') {
        if (flipH) {
          ctx.translate(w, 0)
          ctx.scale(-1, 1)
        }
        if (flipV) {
          ctx.translate(0, h)
          ctx.scale(1, -1)
        }
        ctx.drawImage(work, 0, 0)
      } else if (mode === 'pixelate') {
        const block = Math.min(100, Math.max(2, Math.round(pixelBlock)))
        if (pixelRegion) {
          const gw = Math.max(1, Math.ceil(sw / block))
          const gh = Math.max(1, Math.ceil(sh / block))
          const small = new OffscreenCanvas(gw, gh)
          small.getContext('2d')!.drawImage(work, sx, sy, sw, sh, 0, 0, gw, gh)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(small, 0, 0, gw, gh, sx, sy, sw, sh)
        } else {
          const gw = Math.max(1, Math.ceil(w0 / block))
          const gh = Math.max(1, Math.ceil(h0 / block))
          const small = new OffscreenCanvas(gw, gh)
          small.getContext('2d')!.drawImage(work, 0, 0, w0, h0, 0, 0, gw, gh)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(small, 0, 0, gw, gh, 0, 0, w, h)
        }
      } else if (mode === 'bw') {
        // Paint the frame first — unlike crop/rotate/flip/pixelate, this
        // branch drew nothing, so every B&W export encoded a blank canvas.
        // The loop below only touches RGB, so transparency survives.
        ctx.drawImage(work, 0, 0, w, h)
        const frame = ctx.getImageData(0, 0, w, h)
        const px = frame.data
        const th = Math.min(255, Math.max(0, Math.round(bwThreshold)))
        for (let i = 0; i < px.length; i += 4) {
          const luma = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]
          if (bwMode === 'gray') {
            const g = Math.round(luma)
            px[i] = g
            px[i + 1] = g
            px[i + 2] = g
          } else {
            const v = luma >= th ? 255 : 0
            px[i] = v
            px[i + 1] = v
            px[i + 2] = v
          }
        }
        ctx.putImageData(frame, 0, 0)
      } else if (mode === 'adjust') {
        // Color + enhance in one pass. Tone (brightness/contrast/saturation/
        // warmth) is plain per-pixel math rather than ctx.filter, so the
        // preview and the download read identically in every browser; alpha
        // is never written, so cutouts keep their transparency.
        ctx.drawImage(work, 0, 0, w, h)
        const frame = ctx.getImageData(0, 0, w, h)
        const px = frame.data
        const bF = adjustBrightness / 100
        const cF = adjustContrast / 100
        const sF = adjustSaturation / 100
        const wF = (adjustWarmth / 100) * 0.3
        if (bF !== 1 || cF !== 1 || sF !== 1 || adjustWarmth !== 0) {
          for (let i = 0; i < px.length; i += 4) {
            let r = px[i] * bF
            let g = px[i + 1] * bF
            let b = px[i + 2] * bF
            r = (r - 128) * cF + 128
            g = (g - 128) * cF + 128
            b = (b - 128) * cF + 128
            const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
            r = luma + (r - luma) * sF
            g = luma + (g - luma) * sF
            b = luma + (b - luma) * sF
            r *= 1 + wF
            b *= 1 - wF
            px[i] = r
            px[i + 1] = g
            px[i + 2] = b
          }
          ctx.putImageData(frame, 0, 0)
        }
        if (adjustSharpen > 0) {
          // 3×3 unsharp from a snapshot of the toned pixels: out = c + a *
          // (neighbor sum − 4c). Edge pixels keep the toned values; the alpha
          // byte is never touched.
          const a = adjustSharpen / 100
          const src = new Uint8ClampedArray(frame.data)
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = (y * w + x) * 4
              for (let ch = 0; ch < 3; ch++) {
                const c0 = src[i + ch]
                const lap = src[i - 4 + ch] + src[i + 4 + ch] + src[i - w * 4 + ch] + src[i + w * 4 + ch] - 4 * c0
                px[i + ch] = c0 + a * lap
              }
            }
          }
          ctx.putImageData(frame, 0, 0)
        }
      } else {
        ctx.drawImage(work, 0, 0, w, h)
      }
      blob = await canvas.convertToBlob({ type: mime, quality: q })
    }

    const base = img.file.name.replace(/\.[^.]+$/, '')
    return {
      name: `${base}.${MIME_EXT[mime]}`,
      blob,
      originalSize: img.file.size,
      width: w,
      height: h,
    }
  }

  /** Live proof for the first image: the same encode() path "Process now"
    runs, without the batch loop or URL minting (run() owns those). Fired
    from the debounced effect's timer; the run id discards a result whose
    settings were superseded mid-encode, and a failure keeps the previous
    proof on screen, changing only the message. */
  async function runProof() {
    const img = images[0]
    if (!img) return
    const myRun = ++proofRunRef.current
    setProofBusy(true)
    try {
      const o = await encode(img)
      if (myRun !== proofRunRef.current) return
      const url = URL.createObjectURL(o.blob)
      const old = proofUrlRef.current
      proofUrlRef.current = url
      setProofUrl(url)
      setProofInfo({ width: o.width, height: o.height, bytes: o.blob.size })
      setProofError(null)
      if (old) URL.revokeObjectURL(old)
    } catch (e) {
      if (myRun !== proofRunRef.current) return
      setProofError(
        e instanceof Error && e.message === 'crop-size'
          ? 'The rectangle needs a width and a height of at least 1 pixel each.'
          : 'Live preview could not render these settings.',
      )
    } finally {
      if (myRun === proofRunRef.current) setProofBusy(false)
    }
  }

  async function run() {
    setBusy(true)
    setError(null)
    setBatchNotice(null)
    const myEpoch = batchEpochRef.current
    const out: OutputImage[] = []
    // URLs minted by an aborted or failed run have no owner — release them.
    const discardRun = () => {
      for (const o of out) {
        URL.revokeObjectURL(o.url)
        URL.revokeObjectURL(o.srcUrl)
      }
    }
    try {
      for (const img of images) {
        const o = await encode(img)
        // After every await: a run that outlived its component must not
        // adopt URLs nothing revokes — abort and release what it minted.
        if (myEpoch !== batchEpochRef.current) {
          discardRun()
          return
        }
        out.push({ ...o, url: URL.createObjectURL(o.blob), srcUrl: URL.createObjectURL(img.file) })
      }
      for (const u of outUrlsRef.current) URL.revokeObjectURL(u)
      outUrlsRef.current = out.flatMap((o) => [o.url, o.srcUrl])
      setOutputs(out)
      setCompareIdx(0)
      setComparePos(50)
    } catch (e) {
      discardRun()
      setError(
        e instanceof Error && e.message === 'crop-size'
          ? 'The rectangle needs a width and a height of at least 1 pixel each.'
          : 'Processing failed — the images may be too large for this device\u2019s memory.',
      )
    } finally {
      setBusy(false)
    }
  }

  /** Convert mode's second affordance beside the download: the encoded result
    as a data: URI on the clipboard — for pasting straight into HTML/CSS.
    The URI is built with FileReader only when asked; a copy that the browser
    refuses is reported honestly, never faked as copied. */
  function copyDataUri(idx: number, blob: Blob) {
    const reader = new FileReader()
    reader.onload = () => {
      void copyWithFeedback(String(reader.result), { silent: true }).then((ok) => {
        if (ok) {
          setCopiedUri(idx)
          window.setTimeout(() => setCopiedUri((cur) => (cur === idx ? null : cur)), 1600)
        } else {
          toast.error('Copy failed — the data URI may be too large for the clipboard. Save the file instead.')
        }
      })
    }
    reader.onerror = () => toast.error('Could not read the result back for copying.')
    reader.readAsDataURL(blob)
  }

  const first = images[0] ?? null
  const srcW = first ? first.bitmap.width : 0
  const srcH = first ? first.bitmap.height : 0

  // The rectangle the box renders: the fields, clamped for display. It reads
  // the exact same state the numeric fields write, so the two stay in sync.
  const dispX = Math.round(clampN(cropX === '' ? 0 : cropX, 0, Math.max(0, srcW - 1)))
  const dispY = Math.round(clampN(cropY === '' ? 0 : cropY, 0, Math.max(0, srcH - 1)))
  const dispW = Math.round(clampN(cropW === '' ? Math.max(1, srcW - dispX) : cropW, 1, Math.max(1, srcW - dispX)))
  const dispH = Math.round(clampN(cropH === '' ? Math.max(1, srcH - dispY) : cropH, 1, Math.max(1, srcH - dispY)))

  const cropRatioDef = CROP_RATIO_DEFS.find((r) => r.key === cropRatioKey) ?? CROP_RATIO_DEFS[0]
  const cropBaseRatio = cropRatioDef.key === 'orig' && srcH > 0 ? srcW / srcH : cropRatioDef.v
  const activeRatioV =
    cropRatioDef.key !== 'free' && cropBaseRatio !== null ? (ratioSwapped ? 1 / cropBaseRatio : cropBaseRatio) : null

  // Projected output for the first image in resize mode, for the enlarge warning.
  let projW = 0
  let projH = 0
  if (mode === 'resize' && first) {
    if (resizeMode === 'pct') {
      const p = Math.min(400, Math.max(5, Math.round(pct)))
      projW = Math.max(1, Math.round((srcW * p) / 100))
      projH = Math.max(1, Math.round((srcH * p) / 100))
    } else if (fitWithin && widthPx !== '' && widthPx > 0 && heightPx !== '' && heightPx > 0) {
      const k = Math.min(widthPx / srcW, heightPx / srcH)
      projW = Math.max(1, Math.round(srcW * k))
      projH = Math.max(1, Math.round(srcH * k))
    } else if (widthPx !== '' && widthPx > 0) {
      projW = Math.round(widthPx)
      projH = lockAspect
        ? Math.max(1, Math.round((srcH * projW) / srcW))
        : heightPx !== '' && heightPx > 0
          ? Math.round(heightPx)
          : srcH
    } else if (heightPx !== '' && heightPx > 0 && !lockAspect) {
      projW = srcW
      projH = Math.round(heightPx)
    } else {
      projW = srcW
      projH = srcH
    }
  }
  const enlarges = mode === 'resize' && first !== null && (projW > srcW || projH > srcH)

  const blockSafe = Math.min(100, Math.max(2, Math.round(pixelBlock)))
  const thSafe = Math.min(255, Math.max(0, Math.round(bwThreshold)))

  function applyRatioToRect(v: number) {
    if (!first || srcW < 1 || srcH < 1) return
    const f = ratioPair(dispW, dispH, v, 1, 1, Math.max(1, srcW - dispX), Math.max(1, srcH - dispY), 'w')
    setSettings({ cropX: dispX, cropY: dispY, cropW: f.w, cropH: f.h })
  }

  function onRatioChip(key: string) {
    const patch: Partial<ImageSettings> = { cropRatioKey: key }
    if (key === 'free') {
      patch.gridOn = false
      patch.ratioSwapped = false
      setSettings(patch)
      return
    }
    patch.gridOn = true
    setSettings(patch)
    const def = CROP_RATIO_DEFS.find((r) => r.key === key)
    if (!def) return
    const base = def.key === 'orig' && srcH > 0 ? srcW / srcH : def.v
    if (base === null) return
    applyRatioToRect(ratioSwapped ? 1 / base : base)
  }

  function onSwapRatio() {
    const next = !ratioSwapped
    setSettings({ ratioSwapped: next })
    if (cropRatioDef.key === 'free' || cropBaseRatio === null) return
    applyRatioToRect(next ? 1 / cropBaseRatio : cropBaseRatio)
  }

  function beginCropDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!first || e.button !== 0) return
    const el = wrapRef.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const s = box.width / srcW
    if (!Number.isFinite(s) || s <= 0) return
    const handle = (e.target as HTMLElement).closest('[data-handle]')
    const kind = handle ? (handle.getAttribute('data-handle') as CropHandle) : 'move'
    dragRef.current = {
      kind,
      s,
      px0: e.clientX,
      py0: e.clientY,
      rx0: dispX,
      ry0: dispY,
      rw0: dispW,
      rh0: dispH,
      srcW,
      srcH,
      minW: Math.max(1, Math.round(20 / s)),
      minH: Math.max(1, Math.round(20 / s)),
      ratioVal: activeRatioV,
      origRatio: srcH > 0 ? srcW / srcH : 1,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    // Focus the box itself — a handle span is not focusable, and the box
    // now lives outside the handles' layer — so arrow keys keep working
    // after a drag from either surface.
    cropBoxRef.current?.focus()
    e.preventDefault()
  }

  function moveCropDrag(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current
    if (!d) return
    // Shift inverts the ratio state for this drag: locked becomes free, and
    // in Free mode Shift temporarily locks to the first image's own ratio.
    const ratio = e.shiftKey ? (d.ratioVal === null ? d.origRatio : null) : d.ratioVal
    const r = cropDragRect(d, (e.clientX - d.px0) / d.s, (e.clientY - d.py0) / d.s, ratio)
    setSettings({ cropX: r.x, cropY: r.y, cropW: r.w, cropH: r.h })
    e.preventDefault()
  }

  function endCropDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }

  function onCropKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!first) return
    const key = e.key
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown') return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    if (e.altKey) {
      // resize from the bottom-right corner
      const maxW = Math.max(1, srcW - dispX)
      const maxH = Math.max(1, srcH - dispY)
      const wantW = dispW + (key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0)
      const wantH = dispH + (key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0)
      const f =
        activeRatioV !== null
          ? ratioPair(wantW, wantH, activeRatioV, 1, 1, maxW, maxH, key === 'ArrowUp' || key === 'ArrowDown' ? 'h' : 'w')
          : null
      setSettings({
        cropX: dispX,
        cropY: dispY,
        cropW: f ? f.w : Math.round(clampN(wantW, 1, maxW)),
        cropH: f ? f.h : Math.round(clampN(wantH, 1, maxH)),
      })
    } else {
      setSettings({
        cropX: Math.round(clampN(dispX + (key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0), 0, Math.max(0, srcW - dispW))),
        cropY: Math.round(clampN(dispY + (key === 'ArrowDown' ? step : key === 'ArrowUp' ? -step : 0), 0, Math.max(0, srcH - dispH))),
      })
    }
  }

  function onAutoOtsu() {
    const bm = images[0]?.bitmap
    if (!bm) return
    const t = otsuThreshold(bm)
    if (t === null) setError('Could not read the first image to compute an automatic threshold.')
    else setSettings({ bwThreshold: t })
  }

  function resetAdjust() {
    setSettings({ adjustBrightness: 100, adjustContrast: 100, adjustSaturation: 100, adjustWarmth: 0, adjustSharpen: 0 })
  }

  function makeSample() {
    buildSampleFile()
      .then((f) => handleFiles([f]))
      .catch(() => setError('Could not generate the sample image on this device.'))
  }

  // The four absolute-pixel fields, shared by Crop and by Pixelate's
  // region-only switch (never rendered twice at the same time).
  const cropFieldsBlock = (
    <>
      <div>
        <Label htmlFor="img-crop-x">Left X (px)</Label>
        <Input id="img-crop-x" type="number" min={0} value={cropX} onChange={(e) => setSettings({ cropX: e.target.value === '' ? '' : Number(e.target.value) })} className="mt-2" />
      </div>
      <div>
        <Label htmlFor="img-crop-y">Top Y (px)</Label>
        <Input id="img-crop-y" type="number" min={0} value={cropY} onChange={(e) => setSettings({ cropY: e.target.value === '' ? '' : Number(e.target.value) })} className="mt-2" />
      </div>
      <div>
        <Label htmlFor="img-crop-w">Width (px)</Label>
        <Input id="img-crop-w" type="number" min={1} placeholder="e.g. 300" value={cropW} onChange={(e) => setSettings({ cropW: e.target.value === '' ? '' : Number(e.target.value) })} className="mt-2" />
      </div>
      <div>
        <Label htmlFor="img-crop-h">Height (px)</Label>
        <Input id="img-crop-h" type="number" min={1} placeholder="e.g. 200" value={cropH} onChange={(e) => setSettings({ cropH: e.target.value === '' ? '' : Number(e.target.value) })} className="mt-2" />
      </div>
    </>
  )

  // The verdict's ONE focal number (visual-hierarchy audit): the signed
  // percent across the batch — a shrink reads green, growth reads amber and
  // is named, never hidden. When the percent rounds away but the bytes
  // moved, the byte delta becomes the headline instead.
  const resultDelta = originalSize > 0 && outputSize > 0 ? outputSize - originalSize : 0
  const resultPct = originalSize > 0 && outputSize > 0 ? Math.round((resultDelta / originalSize) * 100) : 0
  const verdictFocal =
    resultDelta !== 0 && resultPct !== 0
      ? `${resultDelta < 0 ? '−' : '+'}${Math.abs(resultPct)}%`
      : resultDelta !== 0
        ? `${resultDelta < 0 ? '−' : '+'}${formatBytes1(Math.abs(resultDelta))}`
        : null
  const cmpIdx = Math.min(compareIdx, Math.max(0, outputs.length - 1))
  const cmp = outputs[cmpIdx]

  // Byte delta for the live-proof Result pane (tool-page audit: the delta was
  // buried in the per-row meta below the fold). Compared against the FIRST
  // image — the same file the preview renders. Green for a decrease, neutral
  // for an increase (an increase is a fact here, not an error).
  const proofDelta = proofInfo && images[0] ? proofInfo.bytes - images[0].file.size : null
  const proofDeltaPct =
    proofDelta !== null && images[0] && images[0].file.size > 0
      ? Math.round((proofDelta / images[0].file.size) * 100)
      : 0

  return (
    <div>
      {!images.length ? (
        <div>
          {/* Left-and-come-back honesty: the batch loaded last visit is gone. */}
          {discardNotice && (
            <div
              className="mb-3 flex items-start justify-between gap-3 rounded-xl border bg-card p-3"
              role="status"
              data-testid="img-discard-notice"
            >
              <p className="text-sm text-muted-foreground">
                The file you loaded earlier was discarded when you left this page — drop it again to continue.
              </p>
              <button
                type="button"
                onClick={dismissDiscard}
                className="shrink-0 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
              >
                Dismiss
              </button>
            </div>
          )}
          <DropZone
            onFiles={(f) => void handleFiles(f)}
            accept="image/*"
            title="Drop one or many images"
            hint="PNG, JPEG, WebP, GIF, BMP — processed locally, in batches. Images over 100 MP are refused; anything over 25 MP is downscaled before work to protect the tab’s memory."
            promise="I'll decode them in this tab and keep a live preview of the first one updating as you tune the settings — nothing runs until you press Process now."
            choosePrimary
          />
          {/* Intentional hierarchy (tool-page audit): the dropzone's "Choose
              files" is the primary CTA; the rehearsal affordance sits centered
              beneath the composition as the secondary, not beside it. */}
          <div className="mt-3 flex flex-col items-center gap-2 text-center">
            <Button variant="ghost" className="h-10 rounded-full px-4 text-muted-foreground" onClick={() => void makeSample()}>
              Try a sample photo
            </Button>
            <p className="text-xs text-muted-foreground">New to it? Try a sample photo — generated here, nothing fetched.</p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium tabular-nums">
              <ImageIcon className="size-4 text-primary" aria-hidden="true" />
              {images.length} image{images.length === 1 ? '' : 's'} · {formatBytes(originalSize)}
            </p>
            <div className="flex gap-2">
              <TwoStepClear
                question={`Clear all ${images.length} loaded image${images.length === 1 ? '' : 's'} and their results?`}
                onErase={reset}
                testId="img-clear-all"
                trigger={
                  <>
                    <Trash2 className="size-4" aria-hidden="true" /> Start over
                  </>
                }
              />
              <Button className="h-11 px-5" onClick={run} disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <SlidersHorizontal className="size-4" aria-hidden="true" />}
                {busy ? 'Processing…' : 'Process now'}
              </Button>
            </div>
          </div>

          <p className="mt-3 text-xs tabular-nums text-muted-foreground">
            {images.length === 1
              ? `${srcW}×${srcH} · ${formatBytes(images[0].file.size)} · ${mimeLabel(images[0].file.type)}`
              : `${images.length} images · total ${formatBytes(originalSize)} — first: ${srcW}×${srcH} · ${mimeLabel(images[0].file.type)}`}
          </p>

          {/* mode switch */}
          <div className="mt-4 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Image operations">
            {(['compress', 'convert', 'resize', 'crop', 'rotate', 'flip', 'pixelate', 'bw', 'adjust'] as Mode[]).map((m) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => { setSettings({ mode: m }); clearOutputs() }}
                className={mode === m ? MODE_ON : MODE_OFF}
              >
                {m === 'pixelate' && <Grid2x2 className="size-4" aria-hidden="true" />}
                {m === 'bw' && <Contrast className="size-4" aria-hidden="true" />}
                {m === 'adjust' && <Sparkles className="size-4" aria-hidden="true" />}
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>

          {/* options */}
          <div className="mt-4 grid gap-x-4 gap-y-5 sm:grid-cols-2">
            {mode === 'compress' && (
              <>
                <div>
                  <Label htmlFor="img-quality">Quality: {quality}%</Label>
                  <Slider id="img-quality" min={5} max={100} step={1} value={[quality]} onValueChange={([v]) => setSettings({ quality: v })} className="mt-2" />
                </div>
                {/* Advanced options (progressive-disclosure audit): the quality
                    slider is the essential; target-size mode is the long-tail.
                    ONE collapsible per visible mode, plainly labeled,
                    default-collapsed; the setting persists through toggling. */}
                <Collapsible open={advOpen} onOpenChange={setAdvOpen} className="sm:col-span-2">
                  <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                    Advanced options
                    <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="pt-4">
                      <div>
                        <Label htmlFor="img-target">Target size per image (KB, optional)</Label>
                        {/* min-width keeps the “e.g. 200” placeholder whole at 390px —
                            the field can no longer shrink under it. */}
                        <Input
                          id="img-target"
                          type="number"
                          min={10}
                          placeholder="e.g. 200"
                          value={targetKB ?? ''}
                          onChange={(e) => setSettings({ targetKB: e.target.value ? Number(e.target.value) : null })}
                          className="mt-2 min-w-28"
                        />
                        <p className="mt-2 text-xs text-muted-foreground">
                          On: each run searches the quality knob for the best file at or under the target, per image (WebP and JPEG only — PNG has no quality knob).
                        </p>
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </>
            )}
            {mode === 'convert' && (
              <div className="sm:col-span-2">
                <Label>Convert to</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Target format">
                  {(['image/webp', 'image/jpeg', 'image/png'] as Target[]).map((t) => (
                    <button
                      key={t}
                      aria-pressed={target === t}
                      onClick={() => setSettings({ target: t })}
                      className={
                        target === t
                          ? 'inline-flex min-h-11 items-center rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                          : 'inline-flex min-h-11 items-center rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                      }
                    >
                      {MIME_EXT[t].toUpperCase()}
                    </button>
                  ))}
                </div>
                {/* Format education: one honest line per selected target, so
                    the trade being made is visible before the run. */}
                <p data-testid="img-convert-note" aria-live="polite" className="mt-2 text-xs text-muted-foreground">
                  {CONVERT_NOTES[target]}
                </p>
              </div>
            )}
            {mode === 'crop' && (
              <>
                {first !== null && srcW > 0 && srcH > 0 && (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">
                      Drag the box or its handles to set the crop rectangle. Hold Shift while dragging to free
                      the ratio — or, in Free mode, to lock it to the image&rsquo;s own proportions. Arrow keys
                      move the box, Shift+Arrow moves faster, Alt+Arrow resizes from the bottom-right corner.
                      {images.length > 1
                        ? ' The box edits the rectangle for the first image — every file gets the same absolute rectangle, clamped to its own bounds at run time.'
                        : ''}
                    </p>
                    <div
                      className="relative mx-auto mt-3"
                      style={{
                        aspectRatio: `${srcW} / ${srcH}`,
                        width: `min(100%, calc(420px * ${srcW / srcH}))`,
                        maxHeight: 420,
                      }}
                    >
                      {/* Clipping frame: the dimming shadow must not spill
                          past the image, so the picture and the crop box are
                          clipped here while the handles overhang freely. */}
                      <div ref={wrapRef} className="absolute inset-0 overflow-hidden rounded-lg border bg-background">
                        {previewUrl && (
                          <img
                            src={previewUrl}
                            alt="First image with the crop rectangle overlay"
                            className="block h-full w-full"
                            draggable={false}
                          />
                        )}
                        <div
                          ref={cropBoxRef}
                          role="group"
                          tabIndex={0}
                          aria-label="Crop selection — arrow keys move, Shift+Arrow moves faster, Alt+Arrow resizes from the bottom-right corner"
                          className="absolute cursor-move touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          style={{
                            left: `${(dispX / srcW) * 100}%`,
                            top: `${(dispY / srcH) * 100}%`,
                            width: `${(dispW / srcW) * 100}%`,
                            height: `${(dispH / srcH) * 100}%`,
                            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
                            border: '1.5px solid rgba(255, 255, 255, 0.95)',
                          }}
                          onPointerDown={beginCropDrag}
                          onPointerMove={moveCropDrag}
                          onPointerUp={endCropDrag}
                          onPointerCancel={endCropDrag}
                          onKeyDown={onCropKeyDown}
                        >
                          {gridOn && (
                            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                              <div className="absolute inset-y-0 left-1/3 w-px bg-white/70" />
                              <div className="absolute inset-y-0 left-2/3 w-px bg-white/70" />
                              <div className="absolute inset-x-0 top-1/3 h-px bg-white/70" />
                              <div className="absolute inset-x-0 top-2/3 h-px bg-white/70" />
                            </div>
                          )}
                        </div>
                      </div>
                      {/* Handle layer: outside the clipping frame, so edge
                          grips overhang instead of being cut. The layer
                          ignores pointers; each grip re-enables them and
                          centers a visible handle in a 44 px hit area. */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute"
                        style={{
                          left: `${(dispX / srcW) * 100}%`,
                          top: `${(dispY / srcH) * 100}%`,
                          width: `${(dispW / srcW) * 100}%`,
                          height: `${(dispH / srcH) * 100}%`,
                        }}
                      >
                        {HANDLES.map((h) => (
                          <span
                            key={h}
                            data-handle={h}
                            className={`pointer-events-auto absolute flex size-11 touch-none items-center justify-center ${HANDLE_POS[h]}`}
                            onPointerDown={beginCropDrag}
                            onPointerMove={moveCropDrag}
                            onPointerUp={endCropDrag}
                            onPointerCancel={endCropDrag}
                          >
                            <span className="block size-6 rounded-[3px] border border-stone-400/70 bg-white shadow-sm" />
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Crop aspect ratio">
                      {CROP_RATIO_DEFS.map((r) => {
                        const active = cropRatioKey === r.key
                        return (
                          <button
                            key={r.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onRatioChip(r.key)}
                            title={r.key === 'free' ? 'No ratio lock' : r.key === 'orig' ? 'First image proportions' : `Ratio ${r.label}`}
                            className={active ? CHIP_ON : CHIP_OFF}
                          >
                            {r.label}
                          </button>
                        )
                      })}
                      {cropRatioKey !== 'free' && (
                        <button
                          type="button"
                          onClick={onSwapRatio}
                          aria-label="Swap ratio orientation"
                          title="Swap ratio orientation"
                          className="inline-flex size-11 items-center justify-center rounded-full border bg-background text-muted-foreground hover:text-foreground"
                        >
                          <RefreshCcw className="size-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Switch id="img-crop-grid" checked={gridOn} onCheckedChange={(v) => setSettings({ gridOn: v })} />
                      <Label htmlFor="img-crop-grid">Display grid (rule of thirds)</Label>
                    </div>
                  </div>
                )}
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Crop boxes are absolute pixels, applied to every image in the batch and clamped to each
                  image&rsquo;s own bounds, so one setting always yields a valid rectangle per file.
                  {first !== null ? ' The interactive box above writes these same fields.' : ''}
                </p>
                {cropFieldsBlock}
              </>
            )}
            {mode === 'rotate' && (
              <div className="sm:col-span-2">
                <Label>Quarter turns</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Quarter turn rotation">
                  {([90, 180, 270] as const).map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      aria-pressed={angle === deg}
                      onClick={() => setSettings({ angle: deg })}
                      className={angle === deg ? MODE_ON : MODE_OFF}
                    >
                      {String(deg)}°
                    </button>
                  ))}
                </div>
                <div className="mt-4">
                  <Label htmlFor="img-angle">Fine angle: {angle}°</Label>
                  <Slider id="img-angle" min={-180} max={180} step={1} value={[angle]} onValueChange={([v]) => setSettings({ angle: v })} className="mt-2" />
                </div>
                {/* Advanced options: the enlarge-background flag and the fine
                    print. ONE collapsible per visible mode, default-collapsed. */}
                <Collapsible open={advOpen} onOpenChange={setAdvOpen} className="mt-4">
                  <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                    Advanced options
                    <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-2 pt-3">
                      <div className="flex items-center gap-2">
                        <Switch id="img-rot-expand" checked={rotateExpand} onCheckedChange={(v) => setSettings({ rotateExpand: v })} />
                        <Label htmlFor="img-rot-expand">Enlarge background</Label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Quarter turns (90°, 180°, 270°) resample nothing; 90° and 270° swap the width and height.
                        Any other fine angle resamples the image, which can soften detail slightly; 0° re-encodes
                        the frame unchanged. With “Enlarge background” on, the canvas grows to the rotated
                        bounding box and the corners become transparent (PNG/WebP output) or white (JPEG); with it
                        off, the output keeps the source size and the corners are clipped.
                      </p>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}
            {mode === 'flip' && (
              <div className="flex flex-wrap gap-6 sm:col-span-2">
                <div className="flex items-center gap-2">
                  <Switch id="img-flip-h" checked={flipH} onCheckedChange={(v) => setSettings({ flipH: v })} />
                  <Label htmlFor="img-flip-h">Mirror horizontally</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="img-flip-v" checked={flipV} onCheckedChange={(v) => setSettings({ flipV: v })} />
                  <Label htmlFor="img-flip-v">Mirror vertically</Label>
                </div>
                <p className="w-full text-xs text-muted-foreground">
                  Both on at once is the same as a 180° rotation, which is fine — pick whichever
                  reads better for the job at hand.
                </p>
              </div>
            )}
            {mode === 'resize' && (
              <>
                <div className="sm:col-span-2">
                  <div role="group" aria-label="Resize unit" className="inline-flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1">
                    <button
                      type="button"
                      aria-pressed={resizeMode === 'pixels'}
                      onClick={() => setSettings({ resizeMode: 'pixels' })}
                      className={resizeMode === 'pixels' ? MODE_ON : MODE_OFF}
                    >
                      Pixels
                    </button>
                    <button
                      type="button"
                      aria-pressed={resizeMode === 'pct'}
                      onClick={() => setSettings({ resizeMode: 'pct' })}
                      className={resizeMode === 'pct' ? MODE_ON : MODE_OFF}
                    >
                      Percentage
                    </button>
                  </div>
                </div>
                {enlarges && (
                  <p
                    aria-live="polite"
                    className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 sm:col-span-2 dark:text-amber-400"
                  >
                    This enlarges the image — new pixels are interpolated, detail may soften.
                  </p>
                )}
                {resizeMode === 'pct' ? (
                  <div className="sm:col-span-2">
                    <Label htmlFor="img-pct">Scale: {pct}%</Label>
                    <Input
                      id="img-pct"
                      type="number"
                      min={5}
                      max={400}
                      value={pct}
                      onChange={(e) => {
                        const n = Number(e.target.value)
                        if (e.target.value !== '' && Number.isFinite(n)) setSettings({ pct: n })
                      }}
                      onBlur={() => setSettings({ pct: Math.min(400, Math.max(5, Math.round(pct))) })}
                      className="mt-2"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Percentage of the current size — 5 to 400; 100% keeps the size.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="sm:col-span-2">
                      <Label>Preset sizes</Label>
                      <div role="group" aria-label="Preset sizes" className="mt-2 flex flex-wrap gap-2">
                        {PRESET_SIZES.map((p) => {
                          const active = !lockAspect && widthPx === p.w && heightPx === p.h
                          return (
                            <Popover key={p.label}>
                              <PopoverTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`${p.label} preset — ${p.w} by ${p.h} pixels`}
                                  title={`${p.label}: ${p.w} × ${p.h}`}
                                  className={active ? CHIP_ON : CHIP_OFF}
                                >
                                  {p.label}
                                </button>
                              </PopoverTrigger>
                              <PopoverContent className="w-64 p-3" align="start">
                                <p className="text-sm font-medium">
                                  {p.label} — {p.w} × {p.h} px
                                </p>
                                <div className="mt-3 grid gap-2">
                                  <Button size="sm" variant="outline" className="min-h-11" onClick={() => applyPresetFit(p)}>
                                    Fit within (no distortion)
                                  </Button>
                                  <Button size="sm" variant="outline" className="min-h-11" onClick={() => applyPresetExact(p)}>
                                    Exact size (may distort)
                                  </Button>
                                </div>
                              </PopoverContent>
                            </Popover>
                          )
                        })}
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="img-width">Width (px)</Label>
                      <Input id="img-width" type="number" min={1} placeholder="e.g. 1280" value={widthPx} onChange={(e) => setWidthField(e.target.value ? Number(e.target.value) : '')} className="mt-2" />
                    </div>
                    <div>
                      <Label htmlFor="img-height">Height (px)</Label>
                      <Input id="img-height" type="number" min={1} placeholder="e.g. 720" value={heightPx} onChange={(e) => setHeightField(e.target.value ? Number(e.target.value) : '')} className="mt-2" />
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                      <button
                        type="button"
                        onClick={toggleLock}
                        disabled={fitWithin}
                        aria-pressed={lockAspect}
                        aria-label="Lock aspect ratio"
                        title={fitWithin ? 'Fit within always keeps the ratio — the lock is off' : undefined}
                        className={lockAspect && !fitWithin ? LOCK_ON : `${LOCK_OFF}${fitWithin ? ' cursor-not-allowed opacity-50' : ''}`}
                      >
                        {lockAspect && !fitWithin ? <Link2 className="size-4" aria-hidden="true" /> : <Link2Off className="size-4" aria-hidden="true" />}
                        {lockAspect && !fitWithin ? 'Aspect locked' : 'Aspect free'}
                      </button>
                    </div>
                    {fitWithin && (
                      <p className="text-xs text-muted-foreground sm:col-span-2">
                        Scales the image so it fits inside the width and height without distortion — the
                        smaller scale factor wins, so nothing is stretched or cropped. The aspect lock is
                        off while fit is active.
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground sm:col-span-2">
                      Presets fill both fields and unlock the ratio; with the ratio locked, editing one
                      dimension updates the other to the first image&rsquo;s proportions. Leave both fields
                      empty to keep the current size. Nothing runs until you press &ldquo;Process now&rdquo;.
                    </p>
                  </>
                )}
              </>
            )}
            {mode === 'pixelate' && (
              <>
                <div>
                  <Label htmlFor="img-pixel-block">Block size: {blockSafe}px</Label>
                  <Slider id="img-pixel-block" min={2} max={100} step={1} value={[blockSafe]} onValueChange={([v]) => setSettings({ pixelBlock: v })} className="mt-2" />
                  <Input
                    id="img-pixel-block-num"
                    aria-label="Pixelate block size in pixels"
                    type="number"
                    min={2}
                    max={100}
                    value={pixelBlock}
                    onChange={(e) => {
                      const n = Number(e.target.value)
                      if (e.target.value !== '' && Number.isFinite(n)) setSettings({ pixelBlock: n })
                    }}
                    onBlur={() => setSettings({ pixelBlock: Math.min(100, Math.max(2, Math.round(pixelBlock))) })}
                    className="mt-2"
                  />
                </div>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Every block of pixels collapses to one colour — blocks of 2 to 100 px. Output keeps the
                  source size and format.
                </p>
                {/* Advanced options: region-only pixelation and its rectangle
                    fields. ONE collapsible per visible mode, default-collapsed. */}
                <Collapsible open={advOpen} onOpenChange={setAdvOpen} className="sm:col-span-2">
                  <CollapsibleTrigger className="group flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                    Advanced options
                    <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-4 pt-4">
                      <div className="flex items-start gap-2">
                        <Switch id="img-pixel-region" checked={pixelRegion} onCheckedChange={(v) => setSettings({ pixelRegion: v })} />
                        <Label htmlFor="img-pixel-region" className="leading-snug">Pixelate selection only</Label>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Only the rectangle below is pixelated — the same fields as Crop, clamped to each
                        image&rsquo;s own bounds at run time.
                      </p>
                      {pixelRegion && (
                        <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{cropFieldsBlock}</div>
                      )}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </>
            )}
            {mode === 'bw' && (
              <>
                <div className="sm:col-span-2" role="group" aria-label="Black and white style">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={bwMode === 'gray'}
                      onClick={() => setSettings({ bwMode: 'gray' })}
                      className={bwMode === 'gray' ? CHIP_ON : CHIP_OFF}
                    >
                      Shades of gray
                    </button>
                    <button
                      type="button"
                      aria-pressed={bwMode === 'threshold'}
                      onClick={() => setSettings({ bwMode: 'threshold' })}
                      className={bwMode === 'threshold' ? CHIP_ON : CHIP_OFF}
                    >
                      Black & white only
                    </button>
                  </div>
                </div>
                {bwMode === 'threshold' && (
                  <div className="sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label htmlFor="img-bw-threshold">Threshold: {thSafe}</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        onClick={onAutoOtsu}
                        aria-label="Set the threshold automatically with Otsu's method from the first image"
                      >
                        Auto (Otsu)
                      </Button>
                    </div>
                    <Slider id="img-bw-threshold" min={0} max={255} step={1} value={[thSafe]} onValueChange={([v]) => setSettings({ bwThreshold: v })} className="mt-2" />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Pixels at or above the threshold become white, the rest black. Auto (Otsu) picks a
                      threshold from the first image&rsquo;s brightness histogram.
                    </p>
                  </div>
                )}
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Shades of gray keeps the relative brightness of every pixel (BT.709 luma weights); black
                  & white only reduces the image to pure black and pure white.
                </p>
              </>
            )}
            {mode === 'adjust' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                  <Label>Color and enhance — one pass over the pixels</Label>
                  <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={resetAdjust}>
                    Reset sliders
                  </Button>
                </div>
                <div>
                  <Label htmlFor="img-adj-brightness">Brightness: {adjustBrightness}%</Label>
                  <Slider id="img-adj-brightness" min={0} max={200} step={1} value={[adjustBrightness]} onValueChange={([v]) => setSettings({ adjustBrightness: v })} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-adj-contrast">Contrast: {adjustContrast}%</Label>
                  <Slider id="img-adj-contrast" min={0} max={200} step={1} value={[adjustContrast]} onValueChange={([v]) => setSettings({ adjustContrast: v })} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-adj-saturation">Saturation: {adjustSaturation}%</Label>
                  <Slider id="img-adj-saturation" min={0} max={200} step={1} value={[adjustSaturation]} onValueChange={([v]) => setSettings({ adjustSaturation: v })} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-adj-warmth">Warmth: {adjustWarmth > 0 ? `+${adjustWarmth}` : adjustWarmth}</Label>
                  <Slider id="img-adj-warmth" min={-100} max={100} step={1} value={[adjustWarmth]} onValueChange={([v]) => setSettings({ adjustWarmth: v })} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-adj-sharpen">Sharpen: {adjustSharpen}</Label>
                  <Slider id="img-adj-sharpen" min={0} max={100} step={1} value={[adjustSharpen]} onValueChange={([v]) => setSettings({ adjustSharpen: v })} className="mt-2" />
                </div>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Brightness, contrast and saturation are per-pixel rewrites around each color&rsquo;s own luma;
                  warmth shifts the red and blue channels in opposite directions (negative cools); sharpen is a
                  3&times;3 unsharp mask over edges — high values halo. All five keep transparency intact, and
                  the live preview applies them in the same order the download will.
                </p>
              </>
            )}
          </div>

          {/* live proof — the first image re-encoded with the current settings */}
          <div className="mt-5 rounded-xl border bg-muted/30 p-4" data-testid="img-proof">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Live preview</p>
              {/* Current-vs-Original rows (resizepixel pattern): the batch's
                  first file beside its live re-encode. The aria-live wrapper
                  keeps the live region — its text carries BOTH rows' numbers,
                  so a change announces original and result together. */}
              <div
                aria-live="polite"
                data-testid="img-proof-lines"
                className="text-right text-xs tabular-nums leading-relaxed text-muted-foreground"
              >
                <p>
                  Original {srcW}×{srcH} · {formatBytes1(images[0].file.size)}
                  {images.length > 1 ? ` · first of ${images.length}` : ''}
                </p>
                <p>
                  {proofBusy ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      Result · updating…
                    </span>
                  ) : proofInfo ? (
                    <span>
                      Result {proofInfo.width}×{proofInfo.height} · {formatBytes1(proofInfo.bytes)}
                    </span>
                  ) : (
                    <span>Result · rendering…</span>
                  )}
                </p>
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <div
                  className={`flex min-h-32 items-center justify-center overflow-hidden rounded-lg border p-2 ${PANE_OUTLINE}`}
                  style={CHECKER}
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt={`Original first image — ${srcW}×${srcH} pixels`}
                      className="block max-h-56 w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">Loading the original…</span>
                  )}
                </div>
                <p className="mt-3 text-[13px] tabular-nums text-muted-foreground">
                  Original · {srcW}×{srcH} · {formatBytes1(images[0].file.size)}
                </p>
              </div>
              <div>
                <div
                  className={`flex min-h-32 items-center justify-center overflow-hidden rounded-lg border p-2 ${PANE_OUTLINE}`}
                  style={CHECKER}
                >
                  {proofUrl ? (
                    <img
                      src={proofUrl}
                      alt={proofInfo ? `Live result — ${proofInfo.width}×${proofInfo.height} pixels` : 'Live result'}
                      className="block max-h-56 w-full object-contain"
                    />
                  ) : (
                    <span className="px-3 text-center text-xs text-muted-foreground">
                      Rendering the first image with your current settings…
                    </span>
                  )}
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-2 text-[13px] tabular-nums text-muted-foreground">
                  <span>
                    {proofInfo
                      ? `Result · ${proofInfo.width}×${proofInfo.height} · ${formatBytes1(proofInfo.bytes)}`
                      : 'Result · rendering…'}
                  </span>
                  {proofInfo && proofDelta !== null && proofDelta !== 0 && (
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[15px] font-semibold tabular-nums ${
                        proofDelta < 0 ? 'bg-primary/10 text-primary' : 'bg-muted text-foreground'
                      }`}
                      data-testid="img-proof-delta"
                    >
                      {proofDelta < 0 ? '−' : '+'}
                      {formatBytes1(Math.abs(proofDelta))} ({proofDelta < 0 ? '' : '+'}
                      {proofDeltaPct}%)
                    </span>
                  )}
                </p>
              </div>
            </div>
            {proofError && (
              <p role="status" className="mt-2 text-xs text-destructive">
                {proofError}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Every tweak re-renders the first image as it will be saved. &ldquo;Process now&rdquo; applies the same
              settings to all {images.length} image{images.length === 1 ? '' : 's'}.
            </p>
          </div>
        </div>
      )}

      {/* Batch-loading notes: skipped non-images (dismissible) and the
          retired-results line, sitting beside the decode/refusal notes. */}
      {skippedNote && (
        <div
          className="mt-3 flex items-start justify-between gap-3 rounded-xl border bg-card px-3 py-2"
          role="status"
          data-testid="img-skipped-note"
        >
          <p className="text-sm text-muted-foreground">{skippedNote}</p>
          <button
            type="button"
            onClick={() => setSkippedNote(null)}
            className="shrink-0 text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}

      {batchNotice && (
        <p role="status" data-testid="img-batch-notice" className="mt-3 rounded-xl border bg-card px-3 py-2 text-sm text-muted-foreground">
          {batchNotice}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {/* Skeleton audit: while a batch's FIRST run is in flight the results'
          layout is already known — a verdict card plus one row per image.
          Reserve that shape so the real rows replace the skeleton without a
          jump. A re-run keeps the previous results on screen instead: the
          run button's own spinner carries the wait there. */}
      {busy && outputs.length === 0 && images.length > 0 && (
        <div className="mt-4" aria-hidden="true" data-testid="img-results-skeleton">
          <div className="rounded-xl border bg-card p-4">
            <Skeleton className="h-8 w-32 rounded-md" />
            <Skeleton className="mt-3 h-3.5 w-64 max-w-full rounded-md" />
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {images.slice(0, 2).map((img, i) => (
              <li key={`${img.file.name}-${i}`} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                <Skeleton className="size-14 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-3/4 rounded-md" />
                  <Skeleton className="h-3 w-1/2 rounded-md" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {outputs.length > 0 && (
        <div ref={resultsRef} className="mt-4" role="status">
          {/* The verdict row: compact on mobile so verdict + download read as
              one line on 390px — a single result gets its inline Download
              here (mobile only), since the row below sits under the fold. */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border bg-card p-4">
            {/* ONE focal number for the batch (visual-hierarchy audit): the
                signed percent is biggest and boldest; the count and the
                before → after byte totals are demoted to the quiet tabular
                line beneath, tight to the number (mt-1), away from actions. */}
            <div className="min-w-0 flex-1">
              {verdictFocal && (
                <p className="flex items-baseline gap-2">
                  <span
                    className={
                      resultDelta < 0
                        ? 'text-3xl font-semibold leading-none tracking-tight tabular-nums text-primary'
                        : 'text-3xl font-semibold leading-none tracking-tight tabular-nums text-warning-foreground'
                    }
                    data-testid="img-verdict-delta"
                  >
                    {verdictFocal}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {resultDelta < 0 ? 'smaller' : 'larger'}
                  </span>
                </p>
              )}
              <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                {outputs.length} result{outputs.length === 1 ? '' : 's'} · {formatBytes(originalSize)} → {formatBytes(outputSize)}
              </p>
            </div>
            {outputs.length === 1 && (
              <Button size="sm" variant="outline" className="h-11 shrink-0 sm:hidden" onClick={() => downloadBlob(outputs[0].blob, outputs[0].name)} data-testid="img-inline-download">
                <Download className="size-4" aria-hidden="true" /> Download
              </Button>
            )}
            <DownloadAllButton
              className="h-11"
              files={outputs.map((o) => ({ name: o.name, blob: o.blob }))}
              archiveName="images.zip"
            />
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {outputs.map((o, i) => (
              <li key={`${i}-${o.name}`} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                <img
                  src={o.url}
                  alt={`Processed result ${o.name}`}
                  className="size-14 rounded-lg border object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{o.name}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">
                    {o.width}×{o.height} · {formatBytes(o.originalSize)} → {formatBytes(o.blob.size)}
                    {o.blob.size < o.originalSize && (
                      <span> ({Math.round((1 - o.blob.size / o.originalSize) * 100)}% smaller)</span>
                    )}
                  </p>
                </div>
                {(mode === 'convert' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => copyDataUri(i, o.blob)}
                    aria-label={`Copy ${o.name} as a data URI`}
                    data-testid="img-copy-data-uri"
                  >
                    {copiedUri === i ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    {copiedUri === i ? 'Copied' : 'Data URI'}
                  </Button>
                ) : null)}
                <Button size="sm" variant="outline" className="h-11 px-4" onClick={() => downloadBlob(o.blob, o.name)}>
                  Save
                </Button>
              </li>
            ))}
          </ul>

          {cmp && (
            <div className="mt-3 rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="img-compare-file">Compare original vs result</Label>
                {outputs.length > 1 && (
                  <select
                    id="img-compare-file"
                    value={cmpIdx}
                    onChange={(e) => { setCompareIdx(Number(e.target.value)); setComparePos(50) }}
                    aria-label="Processed file to compare against its original"
                    className="h-11 rounded-md border bg-background px-2 text-sm sm:h-9"
                    data-testid="img-compare-file"
                  >
                    {outputs.map((o, i) => (
                      <option key={`${o.name}-${i}`} value={i}>{o.name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className={`relative mt-2 overflow-hidden rounded-lg border ${PANE_OUTLINE}`} data-testid="img-compare">
                <img src={cmp.srcUrl} alt={`Original of ${cmp.name}`} className="block w-full" />
                <img
                  src={cmp.url}
                  alt={`Processed result of ${cmp.name}`}
                  className="absolute inset-0 h-full w-full object-contain"
                  style={{ ...CHECKER, clipPath: `inset(0 0 0 ${comparePos}%)` }}
                />
              </div>
              <input
                id="img-compare-slider"
                type="range"
                min={0}
                max={100}
                value={comparePos}
                onChange={(e) => setComparePos(Number(e.target.value))}
                aria-label="Compare position — left of the divider shows the original, right shows the processed result"
                className="mt-2 w-full cursor-pointer accent-[var(--primary)]"
                data-testid="img-compare-slider"
              />
              <p className="mt-3 text-[13px] text-muted-foreground">
                Drag the slider: original on the left, processed result on the right.
                {mode === 'crop' || mode === 'rotate'
                  ? ' Crop and rotation can change the frame, so the result is letterboxed inside the original\u2019s outline.'
                  : ''}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Quiet handoffs: the tools that share this input, one click after the
          results. The saved file travels with the user — these tools read it
          from the device, not from this tab's memory. */}
      {outputs.length > 0 && (
        <div className="mt-4 rounded-xl border bg-card p-4" data-testid="img-next-steps">
          <p className="text-sm font-medium">Next steps for these images</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Keep the file you just saved handy — each of these opens with it from your device.
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {HANDOFFS.map((h) => (
              <li key={h.href}>
                <a
                  {...spaAnchorProps(h.href, () => navigateView(h.href))}
                  title={h.note}
                  className="flex min-h-11 items-center rounded-full border bg-background px-3.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none"
                >
                  {h.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <PrivacyStrip detail="Every pixel is processed by this browser's own Canvas engine — compression, conversion, resizing, adjustment, cropping, rotation, mirroring, pixelation and black & white conversion alike. Your settings stay in this browser (sow-image-settings-v1); your images never do." />
    </div>
  )
}
