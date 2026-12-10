'use client'

// Blur Region — draw rectangles over anything the export must hide, then
// choose how each rectangle is destroyed: Blur (canvas filter, or an honest
// box-blur fallback where filters are unsupported), Pixelate (downscaled to
// 1/12 and nearest-neighbor back up), or Solid (flat black redaction).
//
// The export composites exactly the rectangles listed — nothing more, nothing
// less — and the live proof renders those composites before anything is
// downloaded. Rectangles belong to the loaded image (they are cleared when it
// changes and are not persisted); the effect/radius/format controls persist
// under sow-blurregion-settings-v1. Nothing uploads; every pixel is handled
// by this tab's own Canvas engine.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Image as ImageIcon, ScanSearch, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
} from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

type Target = 'image/png' | 'image/jpeg' | 'image/webp'
type RegionEffect = 'blur' | 'pixelate' | 'solid'

interface LoadedImage {
  file: File
  bitmap: ImageBitmap
  /** True when the source was decoded above the 25 MP work cap and downscaled. */
  downscaled: boolean
}

interface RenderOut {
  blob: Blob
  width: number
  height: number
  name: string
}

interface Region {
  id: number
  x: number
  y: number
  w: number
  h: number
  effect: RegionEffect
}

interface DraftRect {
  x0: number
  y0: number
  x1: number
  y1: number
}

const MIME_EXT: Record<Target, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

function mimeLabel(t: string): string {
  if (t === 'image/png') return 'PNG'
  if (t === 'image/jpeg') return 'JPEG'
  if (t === 'image/webp') return 'WebP'
  if (t === 'image/gif') return 'GIF'
  if (t === 'image/bmp') return 'BMP'
  return t || 'unknown'
}

const CHECKER = 'repeating-conic-gradient(#e7e5e4 0% 25%, #fafaf9 0% 50%) 0 0 / 16px 16px'

const CHIP_ON =
  'inline-flex min-h-11 items-center rounded-full border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground'
const CHIP_OFF =
  'inline-flex min-h-11 items-center rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'

// Pixel ceilings, consistent with the sibling image tools: above 100 MP the
// decode spike itself is the hazard, so the file is refused; above 25 MP the
// frame is downscaled once at intake so the drawing canvas, the preview and
// the download all share the same honest dimensions.
const MAX_PIXELS = 100 * 1_000_000
const WORK_PIXELS = 25 * 1_000_000

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function formatBytes1(n: number): string {
  if (n < 1e3) return `${n} B`
  if (n < 1e6) return `${(n / 1e3).toFixed(1)} KB`
  return `${(n / 1e6).toFixed(1)} MB`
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
 *  it honestly), >25 MP is downscaled once so the preview and the download
 *  always share the same pixel grid. */
async function intakeImage(file: File, workPixels: number): Promise<LoadedImage> {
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

/** Capability probe for ctx.filter, written without touching any property the
 *  type system does not guarantee. */
function supportsCanvasFilter(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D): boolean {
  try {
    return typeof (ctx as unknown as { filter?: unknown }).filter === 'string'
  } catch {
    return false
  }
}

/** Separable box blur over RGB only (alpha passes through untouched) — the
 *  honest fallback when ctx.filter is unavailable. Sliding-window sums keep
 *  it linear in pixel count. */
function boxBlurRgb(src: Uint8ClampedArray, w: number, h: number, radius: number): Uint8ClampedArray {
  const win = radius * 2 + 1
  const tmp = new Uint8ClampedArray(src.length)
  const out = new Uint8ClampedArray(src.length)
  for (let y = 0; y < h; y++) {
    const row = y * w
    let sr = 0
    let sg = 0
    let sb = 0
    for (let x = -radius; x <= radius; x++) {
      const cx = Math.min(w - 1, Math.max(0, x))
      const i = (row + cx) * 4
      sr += src[i]
      sg += src[i + 1]
      sb += src[i + 2]
    }
    for (let x = 0; x < w; x++) {
      const o = (row + x) * 4
      tmp[o] = sr / win
      tmp[o + 1] = sg / win
      tmp[o + 2] = sb / win
      tmp[o + 3] = src[o + 3]
      const ai = (row + Math.min(w - 1, x + radius + 1)) * 4
      const si = (row + Math.max(0, x - radius)) * 4
      sr += src[ai] - src[si]
      sg += src[ai + 1] - src[si + 1]
      sb += src[ai + 2] - src[si + 2]
    }
  }
  for (let x = 0; x < w; x++) {
    let sr = 0
    let sg = 0
    let sb = 0
    for (let y = -radius; y <= radius; y++) {
      const cy = Math.min(h - 1, Math.max(0, y))
      const i = (cy * w + x) * 4
      sr += tmp[i]
      sg += tmp[i + 1]
      sb += tmp[i + 2]
    }
    for (let y = 0; y < h; y++) {
      const o = (y * w + x) * 4
      out[o] = sr / win
      out[o + 1] = sg / win
      out[o + 2] = sb / win
      out[o + 3] = tmp[o + 3]
      const ai = (Math.min(h - 1, y + radius + 1) * w + x) * 4
      const si = (Math.max(0, y - radius) * w + x) * 4
      sr += tmp[ai] - tmp[si]
      sg += tmp[ai + 1] - tmp[si + 1]
      sb += tmp[ai + 2] - tmp[si + 2]
    }
  }
  return out
}

/** A 900×600 scene drawn entirely on canvas — gradient sky, sun, ridges,
 *  tonal circles and a caption — returned as a PNG File so it flows through
 *  the same intake path as a dropped file. Nothing is fetched. */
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
  // A license-plate-like block to redact on the sample.
  ctx.fillStyle = '#e2e8ef'
  ctx.fillRect(360, 452, 190, 52)
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 3
  ctx.strokeRect(360, 452, 190, 52)
  ctx.fillStyle = '#1e293b'
  ctx.font = '700 30px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('REDACT-ME', 372, 490)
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

interface BlurRegionSettings {
  effect: RegionEffect
  radius: number
  format: Target
  quality: number
}

const DEFAULTS: BlurRegionSettings = {
  effect: 'blur',
  radius: 12,
  format: 'image/png',
  quality: 90,
}

const TARGETS: Target[] = ['image/png', 'image/jpeg', 'image/webp']
const EFFECTS: Array<{ key: RegionEffect; label: string }> = [
  { key: 'blur', label: 'Blur' },
  { key: 'pixelate', label: 'Pixelate' },
  { key: 'solid', label: 'Solid (redact)' },
]

const REGION_FIELD_LABEL: Record<'x' | 'y' | 'w' | 'h', string> = {
  x: 'left X',
  y: 'top Y',
  w: 'width',
  h: 'height',
}

export function BlurRegionTool() {
  const [img, setImg] = useState<LoadedImage | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Regions and the in-progress drag belong to the loaded image — they are
  // working state, not persisted settings, and are cleared when it changes.
  const [regions, setRegions] = useState<Region[]>([])
  const [draft, setDraft] = useState<DraftRect | null>(null)
  const nextIdRef = useRef(1)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  // Row elements keyed by region id, for focusing a row after a keyboard add.
  const regionRowRefs = useRef<Map<number, HTMLLIElement | null>>(new Map())
  const pendingFocusIdRef = useRef<number | null>(null)
  const [filterNote, setFilterNote] = useState<string | null>(null)

  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const mintedForRef = useRef<File | null>(null)

  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const proofUrlRef = useRef<string | null>(null)
  const proofBlobRef = useRef<Blob | null>(null)
  const [proofMeta, setProofMeta] = useState<{ width: number; height: number; bytes: number; name: string } | null>(null)
  const [proofBusy, setProofBusy] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)
  const [copiedUri, setCopiedUri] = useState(false)
  const proofRunRef = useRef(0)
  const proofTimerRef = useRef<number | null>(null)
  const proofFnRef = useRef<() => void>(() => {})

  const [settings, setSettings] = useToolSettings<BlurRegionSettings>('blurregion', DEFAULTS)

  const handleFiles = useCallback(
    async (files: File[]) => {
      setError(null)
      const list = files.filter(isImage)
      if (!list.length) {
        setError('None of those files is an image this tool can read — drop a PNG, JPEG, WebP, GIF or BMP.')
        return
      }
      if (files.length > 1) setError('This tool works on one image at a time — only the first image was used.')
      const f = list[0]
      let loaded: LoadedImage
      try {
        loaded = await intakeImage(f, WORK_PIXELS)
      } catch (e) {
        if (e instanceof Error && e.message.startsWith('too-large:')) {
          setError(
            `${f.name} is ${e.message.slice(10)} MP — the cap here is 100 MP, because decoding and canvas work happen in this tab's memory.`,
          )
        } else {
          setError('This browser could not decode that image.')
        }
        return
      }
      if (img) img.bitmap.close()
      setImg(loaded)
    },
    [img],
  )

  function reset() {
    if (img) img.bitmap.close()
    setImg(null)
    setError(null)
  }

  function makeSample() {
    setError(null)
    buildSampleImage()
      .then((f) => void handleFiles([f]))
      .catch(() => setError('Could not generate the sample image on this device.'))
  }

  // Object-URL lifecycle: minted inside a deferred timeout (never synchronously
  // in the effect body), swapped only after the new URL exists, revoked on
  // unmount. A proof belongs to the image it was rendered from — dropped the
  // moment that image changes, together with the rectangles drawn on it.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = img?.file ?? null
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
      setRegions([])
      setDraft(null)
      setFilterNote(null)
      const oldProof = proofUrlRef.current
      proofUrlRef.current = null
      proofBlobRef.current = null
      setProofUrl(null)
      setProofMeta(null)
      setProofError(null)
      setCopiedUri(false)
      if (oldProof) URL.revokeObjectURL(oldProof)
    }, 0)
    return () => window.clearTimeout(t)
  }, [img])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      if (proofUrlRef.current) URL.revokeObjectURL(proofUrlRef.current)
    }
  }, [])

  // Keeps the ref pointed at the latest render's runProof so the debounced
  // effect below can fire it without re-running on every render.
  useEffect(() => {
    proofFnRef.current = runProof
  })

  const bumpProofRun = useCallback(() => {
    proofRunRef.current++
  }, [])

  // Live proof: 250 ms after the last change to the image, the region list or
  // a control. The in-progress drag is deliberately not a dependency — the
  // proof renders committed rectangles, not the one being drawn.
  useEffect(() => {
    if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
    proofTimerRef.current = window.setTimeout(() => {
      void proofFnRef.current()
    }, 250)
    return () => {
      if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
      bumpProofRun()
    }
  }, [img, regions, settings, bumpProofRun])

  // The drawing preview: the image plus every committed rectangle (dashed
  // outline, translucent fill, index number) and the rectangle being dragged.
  // Pure canvas work — no state changes, safe at pointer-move rate.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    const w = img.bitmap.width
    const h = img.bitmap.height
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(img.bitmap, 0, 0)
    const lw = Math.max(1.5, Math.max(w, h) / 480)
    ctx.save()
    ctx.lineWidth = lw
    ctx.setLineDash([lw * 6, lw * 5])
    ctx.strokeStyle = '#ffffff'
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)'
    ctx.font = `600 ${Math.round(Math.max(14, Math.max(w, h) / 28))}px ui-sans-serif, system-ui, sans-serif`
    const paint = (rx: number, ry: number, rw: number, rh: number, label: string) => {
      if (rw < 1 || rh < 1) return
      ctx.fillRect(rx, ry, rw, rh)
      ctx.strokeRect(rx, ry, rw, rh)
      if (label) ctx.fillText(label, rx + lw * 6, ry + Math.max(18, lw * 16))
    }
    regions.forEach((r, idx) => paint(r.x, r.y, r.w, r.h, String(idx + 1)))
    if (draft) {
      const rx = Math.min(draft.x0, draft.x1)
      const ry = Math.min(draft.y0, draft.y1)
      paint(rx, ry, Math.abs(draft.x1 - draft.x0), Math.abs(draft.y1 - draft.y0), '')
    }
    ctx.restore()
  }, [img, regions, draft])

  function canvasPoint(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } | null {
    const canvas = canvasRef.current
    if (!canvas) return null
    const box = canvas.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return null
    return {
      x: ((e.clientX - box.left) / box.width) * canvas.width,
      y: ((e.clientY - box.top) / box.height) * canvas.height,
    }
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!img || e.button !== 0) return
    const p = canvasPoint(e)
    if (!p) return
    setDraft({ x0: p.x, y0: p.y, x1: p.x, y1: p.y })
    e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!draft) return
    const p = canvasPoint(e)
    if (!p) return
    setDraft({ x0: draft.x0, y0: draft.y0, x1: p.x, y1: p.y })
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!draft) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    const x = Math.min(draft.x0, draft.x1)
    const y = Math.min(draft.y0, draft.y1)
    const w = Math.abs(draft.x1 - draft.x0)
    const h = Math.abs(draft.y1 - draft.y0)
    setDraft(null)
    // Clicks and sub-4 px drags draw nothing — a region that tiny would hide
    // nothing either.
    if (w < 4 || h < 4 || !img) return
    const bw = img.bitmap.width
    const bh = img.bitmap.height
    const rx = Math.round(clampN(x, 0, Math.max(0, bw - 1)))
    const ry = Math.round(clampN(y, 0, Math.max(0, bh - 1)))
    setRegions((prev) => [
      ...prev,
      {
        id: nextIdRef.current++,
        x: rx,
        y: ry,
        w: Math.round(clampN(w, 1, bw - rx)),
        h: Math.round(clampN(h, 1, bh - ry)),
        effect: settings.effect,
      },
    ])
  }

  function onPointerCancel(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setDraft(null)
  }

  /** Keyboard alternative to dragging: seed a region over the middle third of
   *  the image (33/33/33, expressed in the same pixel coordinates a drag
   *  produces) and move focus to its row for immediate numeric editing. */
  function addRegion() {
    if (!img) return
    const bw = img.bitmap.width
    const bh = img.bitmap.height
    const x = Math.round(clampN(bw / 3, 0, Math.max(0, bw - 1)))
    const y = Math.round(clampN(bh / 3, 0, Math.max(0, bh - 1)))
    const w = Math.round(clampN(bw / 3, 1, Math.max(1, bw - x)))
    const h = Math.round(clampN(bh / 3, 1, Math.max(1, bh - y)))
    const id = nextIdRef.current++
    pendingFocusIdRef.current = id
    setRegions((prev) => [...prev, { id, x, y, w, h, effect: settings.effect }])
  }

  /** Numeric X/Y/W/H editing for one region's box, clamped the same way the
   *  drag path clamps: the rect stays on the image and at least 1 px. */
  function updateRegionBox(id: number, field: 'x' | 'y' | 'w' | 'h', raw: string) {
    const n = Math.round(Number(raw))
    if (!Number.isFinite(n)) return
    const bw = img?.bitmap.width ?? 0
    const bh = img?.bitmap.height ?? 0
    setRegions((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p
        if (field === 'x') return { ...p, x: Math.round(clampN(n, 0, Math.max(0, bw - p.w))) }
        if (field === 'y') return { ...p, y: Math.round(clampN(n, 0, Math.max(0, bh - p.h))) }
        if (field === 'w') return { ...p, w: Math.round(clampN(n, 1, Math.max(1, bw - p.x))) }
        return { ...p, h: Math.round(clampN(n, 1, Math.max(1, bh - p.y))) }
      }),
    )
  }

  // After a programmatic add, move focus to the new region's row. tabIndex=-1
  // keeps the row out of the tab order while allowing programmatic focus.
  useEffect(() => {
    if (pendingFocusIdRef.current == null) return
    const id = pendingFocusIdRef.current
    pendingFocusIdRef.current = null
    regionRowRefs.current.get(id)?.focus()
  }, [regions])

  async function encodeCanvas(
    canvas: OffscreenCanvas,
    w: number,
    h: number,
    baseName: string,
    suffix: string,
    mime: Target,
    quality: number,
  ): Promise<RenderOut> {
    let target = canvas
    if (mime === 'image/jpeg') {
      // JPEG has no alpha channel — flatten onto white so cutouts do not
      // come back with black holes.
      const flat = new OffscreenCanvas(w, h)
      const fctx = flat.getContext('2d')
      if (!fctx) throw new Error('canvas-unavailable')
      fctx.fillStyle = '#ffffff'
      fctx.fillRect(0, 0, w, h)
      fctx.drawImage(canvas, 0, 0)
      target = flat
    }
    const blob = await target.convertToBlob({
      type: mime,
      quality: mime === 'image/png' ? undefined : clampN(quality, 5, 100) / 100,
    })
    const base = safeFilename(baseName.replace(/\.[^.]+$/, ''), 'image')
    return { blob, width: w, height: h, name: `${base}${suffix}.${MIME_EXT[mime]}` }
  }

  async function renderComposite(loaded: LoadedImage): Promise<RenderOut> {
    const w = loaded.bitmap.width
    const h = loaded.bitmap.height
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas-unavailable')
    ctx.drawImage(loaded.bitmap, 0, 0)
    const radius = Math.round(clampN(settings.radius, 4, 24))
    const canFilter = supportsCanvasFilter(ctx)
    let usedFallback = false
    for (const region of regions) {
      const rx = Math.round(clampN(region.x, 0, Math.max(0, w - 1)))
      const ry = Math.round(clampN(region.y, 0, Math.max(0, h - 1)))
      const rw = Math.round(clampN(region.w, 1, w - rx))
      const rh = Math.round(clampN(region.h, 1, h - ry))
      if (region.effect === 'solid') {
        ctx.fillStyle = '#000000'
        ctx.fillRect(rx, ry, rw, rh)
      } else if (region.effect === 'pixelate') {
        // Downscale the region to 1/12, then nearest-neighbor back up —
        // every 12 px block collapses to one color.
        const gw = Math.max(1, Math.round(rw / 12))
        const gh = Math.max(1, Math.round(rh / 12))
        const small = new OffscreenCanvas(gw, gh)
        const sctx = small.getContext('2d')
        if (!sctx) throw new Error('canvas-unavailable')
        sctx.drawImage(loaded.bitmap, rx, ry, rw, rh, 0, 0, gw, gh)
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(small, 0, 0, gw, gh, rx, ry, rw, rh)
        ctx.imageSmoothingEnabled = true
      } else {
        if (canFilter) {
          // Sample a padded neighborhood so the blur at the region's own
          // edges pulls real image data instead of transparency.
          const pad = radius * 2
          const px0 = clampN(rx - pad, 0, w)
          const py0 = clampN(ry - pad, 0, h)
          const pw = Math.max(1, Math.min(w, rx + rw + pad) - px0)
          const ph = Math.max(1, Math.min(h, ry + rh + pad) - py0)
          const temp = new OffscreenCanvas(pw, ph)
          const tctx = temp.getContext('2d')
          if (!tctx) throw new Error('canvas-unavailable')
          tctx.drawImage(loaded.bitmap, px0, py0, pw, ph, 0, 0, pw, ph)
          ctx.save()
          ctx.beginPath()
          ctx.rect(rx, ry, rw, rh)
          ctx.clip()
          ctx.filter = `blur(${radius}px)`
          ctx.drawImage(temp, px0, py0)
          ctx.restore()
        } else {
          const frame = ctx.getImageData(rx, ry, rw, rh)
          frame.data.set(boxBlurRgb(frame.data, rw, rh, 6))
          ctx.putImageData(frame, rx, ry)
          usedFallback = true
        }
      }
    }
    setFilterNote(
      usedFallback
        ? 'This browser does not support canvas filters — blur regions use a simple box blur (radius 6) instead.'
        : null,
    )
    return await encodeCanvas(canvas, w, h, loaded.file.name, '-redacted', settings.format, settings.quality)
  }

  async function runProof() {
    const loaded = img
    if (!loaded) return
    const myRun = ++proofRunRef.current
    setProofBusy(true)
    try {
      const out = await renderComposite(loaded)
      if (myRun !== proofRunRef.current) return
      const url = URL.createObjectURL(out.blob)
      const old = proofUrlRef.current
      proofUrlRef.current = url
      proofBlobRef.current = out.blob
      setProofUrl(url)
      setProofMeta({ width: out.width, height: out.height, bytes: out.blob.size, name: out.name })
      setProofError(null)
      setCopiedUri(false)
      if (old) URL.revokeObjectURL(old)
    } catch {
      if (myRun !== proofRunRef.current) return
      setProofError('Live preview could not render these settings — the image may be too large for this device.')
    } finally {
      if (myRun === proofRunRef.current) setProofBusy(false)
    }
  }

  function downloadResult() {
    const blob = proofBlobRef.current
    if (!blob || !proofMeta) return
    downloadBlob(blob, proofMeta.name)
  }

  function copyDataUri() {
    const blob = proofBlobRef.current
    if (!blob) return
    const reader = new FileReader()
    reader.onload = () => {
      void copyWithFeedback(String(reader.result), { silent: true }).then((ok) => {
        if (ok) {
          setCopiedUri(true)
          window.setTimeout(() => setCopiedUri(false), 1600)
        } else {
          toast.error('Copy failed — the data URI may be too large for the clipboard. Save the file instead.')
        }
      })
    }
    reader.onerror = () => toast.error('Could not read the result back for copying.')
    reader.readAsDataURL(blob)
  }

  const srcW = img?.bitmap.width ?? 0
  const srcH = img?.bitmap.height ?? 0

  return (
    <div>
      {!img ? (
        <div>
          <DropZone
            onFiles={(f) => void handleFiles(f)}
            accept="image/*"
            multiple={false}
            title="Drop one image to redact"
            hint="PNG, JPEG, WebP, GIF or BMP — processed on this device. Images over 100 MP are refused; anything over 25 MP is downscaled before work to protect this tab's memory."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={makeSample} data-testid="blur-region-sample">
              Try a sample image
            </Button>
            <p className="text-xs text-muted-foreground">
              The sample carries a plate-shaped block to practice redacting.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{img.file.name}</span>
            </p>
            <TwoStepClear
              question="Clear this image, its regions and its live proof?"
              onErase={reset}
              testId="blur-region-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {srcW}×{srcH} px · {formatBytes1(img.file.size)} · {mimeLabel(img.file.type)}
            {img.downscaled ? ' · downscaled from the source to protect this tab\u2019s memory' : ''}
          </p>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Draw regions</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                onClick={addRegion}
                data-testid="blur-region-add"
              >
                Add a region
              </Button>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Draw rectangles over anything the export must hide — the export applies exactly these regions.
              Drag on the preview or press Add a region; each row below can be edited, switched or removed.
            </p>
            <div
              className="relative mx-auto mt-3"
              style={{
                aspectRatio: srcW > 0 && srcH > 0 ? `${srcW} / ${srcH}` : undefined,
                width: srcW > 0 && srcH > 0 ? `min(100%, calc(480px * ${srcW / srcH}))` : undefined,
                maxHeight: 480,
              }}
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full rounded-lg border bg-background"
                style={{ touchAction: 'none' }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerCancel}
                aria-label="Region drawing canvas — drag to draw a rectangle over content to hide, or use Add a region for keyboard entry"
                data-testid="blur-region-canvas"
              />
            </div>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">
                {regions.length} region{regions.length === 1 ? '' : 's'} drawn
              </p>
              {regions.length > 0 && (
                <Button variant="ghost" size="sm" className="h-9" onClick={() => setRegions([])} data-testid="blur-region-clear-all">
                  <Trash2 className="size-4" aria-hidden="true" /> Remove all
                </Button>
              )}
            </div>
            {regions.length === 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                No regions yet — drag on the preview above or press Add a region. The proof still renders
                (unchanged) until a region exists.
              </p>
            ) : (
              <ul className="mt-2 grid gap-2">
                {regions.map((r, idx) => (
                  <li
                    key={r.id}
                    ref={(el) => {
                      regionRowRefs.current.set(r.id, el)
                    }}
                    tabIndex={-1}
                    className="flex flex-wrap items-center gap-2 rounded-lg border bg-background px-3 py-2"
                    data-testid={`blur-region-row-${r.id}`}
                  >
                    <span className="text-sm font-medium">Region {idx + 1}</span>
                    <span className="flex items-center gap-1">
                      {(['x', 'y', 'w', 'h'] as const).map((f) => (
                        <input
                          key={f}
                          type="number"
                          step={1}
                          min={f === 'w' || f === 'h' ? 1 : 0}
                          aria-label={`Region ${idx + 1} ${REGION_FIELD_LABEL[f]} (px)`}
                          value={r[f]}
                          onChange={(e) => updateRegionBox(r.id, f, e.target.value)}
                          className="h-9 w-14 rounded-md border bg-background px-1.5 text-sm tabular-nums"
                          data-testid={`blur-region-${f}-${r.id}`}
                        />
                      ))}
                    </span>
                    <select
                      aria-label={`Effect for region ${idx + 1}`}
                      value={r.effect}
                      onChange={(e) =>
                        setRegions((prev) =>
                          prev.map((p) => (p.id === r.id ? { ...p, effect: e.target.value as RegionEffect } : p)),
                        )
                      }
                      className="ml-auto h-9 rounded-md border bg-background px-2 text-sm"
                      data-testid={`blur-region-effect-${r.id}`}
                    >
                      <option value="blur">Blur</option>
                      <option value="pixelate">Pixelate</option>
                      <option value="solid">Solid (redact)</option>
                    </select>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9"
                      onClick={() => setRegions((prev) => prev.filter((p) => p.id !== r.id))}
                      aria-label={`Remove region ${idx + 1}`}
                      data-testid={`blur-region-remove-${r.id}`}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Regions live only while this image is loaded — they are not saved with your settings.
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Effect for new regions</Label>
              <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Effect applied to newly drawn regions">
                {EFFECTS.map((e) => (
                  <button
                    key={e.key}
                    type="button"
                    aria-pressed={settings.effect === e.key}
                    onClick={() => setSettings({ effect: e.key })}
                    className={settings.effect === e.key ? CHIP_ON : CHIP_OFF}
                    data-testid={`blur-region-effect-new-${e.key}`}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="blur-region-radius">Blur radius: {Math.round(clampN(settings.radius, 4, 24))} px</Label>
              <Slider
                id="blur-region-radius"
                aria-label="Blur radius, 4 to 24 pixels"
                min={4}
                max={24}
                step={1}
                value={[Math.round(clampN(settings.radius, 4, 24))]}
                onValueChange={([v]) => setSettings({ radius: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Applies to blur regions. Pixelate always collapses blocks to 1/12 size; Solid always fills black.
              </p>
            </div>
            <div className="sm:col-span-2">
              <Label>Export format</Label>
              <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Export format">
                {TARGETS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={settings.format === t}
                    onClick={() => setSettings({ format: t })}
                    className={settings.format === t ? CHIP_ON : CHIP_OFF}
                    data-testid={`blur-region-format-${MIME_EXT[t]}`}
                  >
                    {MIME_EXT[t].toUpperCase()}
                  </button>
                ))}
              </div>
              {settings.format === 'image/png' ? (
                <p className="mt-2 text-xs text-muted-foreground">PNG is lossless — no quality slider applies.</p>
              ) : (
                <div className="mt-2">
                  <Label htmlFor="blur-region-quality">Quality: {settings.quality}%</Label>
                  <Slider
                    id="blur-region-quality"
                    aria-label="Quality, 5 to 100 percent"
                    min={5}
                    max={100}
                    step={1}
                    value={[settings.quality]}
                    onValueChange={([v]) => setSettings({ quality: v })}
                    className="mt-2"
                  />
                </div>
              )}
            </div>
          </div>

          {filterNote && (
            <p role="status" className="mt-3 text-xs text-muted-foreground" data-testid="blur-region-filter-note">
              {filterNote}
            </p>
          )}

          <div className="mt-5 rounded-xl border bg-muted/30 p-4" data-testid="blur-region-proof">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Live proof</p>
              <p aria-live="polite" data-testid="blur-region-proof-status" className="text-xs text-muted-foreground">
                {proofBusy
                  ? 'Rendering the composite with your current regions…'
                  : proofMeta
                    ? `${proofMeta.width}×${proofMeta.height} · ${formatBytes1(proofMeta.bytes)}`
                    : 'Waiting for the first render…'}
              </p>
            </div>
            {previewUrl && proofUrl ? (
              <ProofPair
                beforeUrl={previewUrl}
                afterUrl={proofUrl}
                alt="Original image against its redacted composite"
                beforeLabel="Original"
                afterLabel="Redacted"
                beforeMeta={`${srcW}×${srcH} · ${formatBytes1(img.file.size)}`}
                afterMeta={
                  proofMeta ? `${proofMeta.width}×${proofMeta.height} · ${formatBytes1(proofMeta.bytes)}` : undefined
                }
                className="mt-3"
              />
            ) : (
              <div
                className="mt-3 flex min-h-40 items-center justify-center rounded-lg border bg-background"
                style={{ background: CHECKER }}
              >
                <p className="px-4 text-center text-xs text-muted-foreground">
                  The composite appears here as soon as the first render lands — every region change re-renders it.
                </p>
              </div>
            )}
            {proofError && (
              <p role="alert" className="mt-2 text-xs text-destructive" data-testid="blur-region-proof-error">
                {proofError}
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {proofUrl && proofMeta && (
        <div className="mt-4 rounded-xl border bg-card p-4" role="status" data-testid="blur-region-result">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">Result — ready to save</p>
              <p aria-live="polite" data-testid="blur-region-result-meta" className="mt-0.5 text-xs text-muted-foreground">
                {proofMeta.width}×{proofMeta.height} · {formatBytes1(proofMeta.bytes)} ·{' '}
                {MIME_EXT[settings.format].toUpperCase()} · {proofMeta.name}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={copyDataUri} data-testid="blur-region-copy-uri">
                {copiedUri ? (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copiedUri ? 'Copied' : 'Copy as data URI'}
              </Button>
              <Button className="min-h-[44px]" onClick={downloadResult} data-testid="blur-region-download">
                <Download className="size-4" aria-hidden="true" /> Download
              </Button>
            </div>
          </div>
          <p className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
            <ScanSearch className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            The download is the exact file the live proof rendered — the export applies exactly the regions listed
            above, nothing more.
          </p>
        </div>
      )}

      <PrivacyStrip detail="Redaction runs entirely in this browser's Canvas engine — the image never uploads and everything runs on this device. Your settings stay in this browser (sow-blurregion-settings-v1); your images and region rectangles never do." />
    </div>
  )
}
