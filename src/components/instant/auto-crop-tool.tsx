'use client'

// Auto Crop — detect a uniform border and trim it. Four 5×5 corner patches
// give a reference color; rows and columns are then walked inward while every
// pixel sits within a tolerance of that reference, and whatever remains is
// the crop rectangle. The rectangle is overlaid on the preview (dimmed
// outside, outlined inside) and mirrored in editable X/Y/W/H fields: editing
// a field honestly switches the tool to manual until Re-detect is pressed.
//
// Every pixel is read by this tab's own Canvas engine; nothing uploads. The
// live proof re-encodes through the exact encode path the download uses, so
// what the pair shows is byte-for-byte what gets saved. Controls persist
// under sow-autocrop-settings-v1 (the images never do).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Image as ImageIcon, ScanSearch, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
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

interface CropRect {
  x: number
  y: number
  w: number
  h: number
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
// frame is downscaled once at intake so every later pass (and the preview)
// runs on the same honest dimensions.
const MAX_PIXELS = 100 * 1_000_000
const WORK_PIXELS = 25 * 1_000_000

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function numOr(v: number | '', d: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : d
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
 *  it honestly), >25 MP is downscaled once so the preview, the rectangle and
 *  the download all share the same pixel grid. */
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

function hexToRgba(hex: string): [number, number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return [0, 0, 0, 255]
  const v = parseInt(m[1], 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 255]
}

/** Average color (with alpha) of a 5×5 patch anchored at each of the four
 *  corners — the reference the border walk matches against. */
function cornerReference(data: Uint8ClampedArray, w: number, h: number): [number, number, number, number] {
  const size = 5
  const anchors: Array<[number, number]> = [
    [0, 0],
    [w - size, 0],
    [0, h - size],
    [w - size, h - size],
  ]
  let r = 0
  let g = 0
  let b = 0
  let a = 0
  let count = 0
  for (const [ax, ay] of anchors) {
    const x0 = clampN(ax, 0, Math.max(0, w - size))
    const y0 = clampN(ay, 0, Math.max(0, h - size))
    for (let yy = 0; yy < size; yy++) {
      for (let xx = 0; xx < size; xx++) {
        const i = ((y0 + yy) * w + (x0 + xx)) * 4
        r += data[i]
        g += data[i + 1]
        b += data[i + 2]
        a += data[i + 3]
        count++
      }
    }
  }
  return [r / count, g / count, b / count, a / count]
}

/** Walk rows and columns inward while every pixel is within tolerance of the
 *  reference color. Walks stop at the half-way line so a fully uniform image
 *  cannot collapse the rectangle to nothing — that case is reported as "no
 *  border found" by the caller (rect equals the full frame). */
function scanUniformBorder(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  ref: [number, number, number, number],
  tol: number,
): CropRect {
  const near = (i: number): boolean =>
    Math.abs(data[i] - ref[0]) <= tol &&
    Math.abs(data[i + 1] - ref[1]) <= tol &&
    Math.abs(data[i + 2] - ref[2]) <= tol &&
    Math.abs(data[i + 3] - ref[3]) <= tol
  const halfW = Math.floor(w / 2)
  const halfH = Math.floor(h / 2)
  let top = 0
  scanTop: for (; top < halfH; top++) {
    for (let x = 0; x < w; x++) if (!near((top * w + x) * 4)) break scanTop
  }
  let bottom = h - 1
  scanBottom: for (; bottom >= halfH; bottom--) {
    for (let x = 0; x < w; x++) if (!near((bottom * w + x) * 4)) break scanBottom
  }
  let left = 0
  scanLeft: for (; left < halfW; left++) {
    for (let y = 0; y < h; y++) if (!near((y * w + left) * 4)) break scanLeft
  }
  let right = w - 1
  scanRight: for (; right >= halfW; right--) {
    for (let y = 0; y < h; y++) if (!near((y * w + right) * 4)) break scanRight
  }
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 }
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
  // A 64 px flat border on every edge so the auto-detect has something real
  // to find on the sample.
  ctx.fillStyle = '#f5f5f2'
  ctx.fillRect(0, 0, W, H)
  const sky = ctx.createLinearGradient(0, 64, 0, H - 64)
  sky.addColorStop(0, '#2b4a6f')
  sky.addColorStop(0.6, '#7fa3c4')
  sky.addColorStop(1, '#d9e6ee')
  ctx.fillStyle = sky
  ctx.fillRect(64, 64, W - 128, H - 128)
  ctx.fillStyle = '#f2c14e'
  ctx.beginPath()
  ctx.arc(700, 190, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#3c5a76'
  ctx.beginPath()
  ctx.moveTo(64, 430)
  ctx.lineTo(260, 280)
  ctx.lineTo(460, 430)
  ctx.lineTo(600, 320)
  ctx.lineTo(780, 430)
  ctx.lineTo(836, 400)
  ctx.lineTo(836, 536)
  ctx.lineTo(64, 536)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#e8f0f4'
  ctx.fillRect(64, 470, W - 128, H - 534)
  ctx.fillStyle = 'rgba(30, 30, 30, 0.85)'
  ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Sample image — drawn in this tab', 92, 108)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'sample-image.png', { type: 'image/png' }))
      else reject(new Error('sample-encode-failed'))
    }, 'image/png')
  })
}

interface AutoCropSettings {
  tolerance: number
  colorMatch: boolean
  matchColor: string
  cropX: number | ''
  cropY: number | ''
  cropW: number | ''
  cropH: number | ''
  autoMode: boolean
  format: Target
  quality: number
}

const DEFAULTS: AutoCropSettings = {
  tolerance: 20,
  colorMatch: false,
  matchColor: '#ffffff',
  cropX: 0,
  cropY: 0,
  cropW: 0,
  cropH: 0,
  autoMode: true,
  format: 'image/png',
  quality: 90,
}

const TARGETS: Target[] = ['image/png', 'image/jpeg', 'image/webp']

export function AutoCropTool() {
  const [img, setImg] = useState<LoadedImage | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Honest state of the last scan, written by the proof render (never faked
  // as "detected" when the walk found nothing).
  const [detectNote, setDetectNote] = useState<string | null>(null)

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

  const [settings, setSettings] = useToolSettings<AutoCropSettings>('autocrop', DEFAULTS)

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
      // The rectangle is geometry of this specific image — re-seeded to the
      // full frame on intake; if auto detection is on, the next scan refines it.
      setSettings({
        cropX: 0,
        cropY: 0,
        cropW: loaded.bitmap.width,
        cropH: loaded.bitmap.height,
      })
      setDetectNote(null)
      setImg(loaded)
    },
    [img, setSettings],
  )

  function reset() {
    if (img) img.bitmap.close()
    setImg(null)
    setError(null)
    setDetectNote(null)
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
  // moment that image changes.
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

  // Live proof: 250 ms after the last change to the image or any control,
  // re-scan (when auto) and re-crop. The scan writes the rectangle fields only
  // when the detected rect differs, so the loop converges instead of spinning.
  useEffect(() => {
    if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
    proofTimerRef.current = window.setTimeout(() => {
      void proofFnRef.current()
    }, 250)
    return () => {
      if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
      bumpProofRun()
    }
  }, [img, settings, bumpProofRun])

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

  async function renderCrop(loaded: LoadedImage): Promise<RenderOut> {
    const w0 = loaded.bitmap.width
    const h0 = loaded.bitmap.height
    const tol = Math.round(clampN(settings.tolerance, 0, 60))
    // The effective rectangle from the fields, clamped to the frame.
    let rect: CropRect = {
      x: Math.round(clampN(numOr(settings.cropX, 0), 0, Math.max(0, w0 - 1))),
      y: Math.round(clampN(numOr(settings.cropY, 0), 0, Math.max(0, h0 - 1))),
      w: 1,
      h: 1,
    }
    rect.w = Math.round(clampN(numOr(settings.cropW, w0 - rect.x), 1, w0 - rect.x))
    rect.h = Math.round(clampN(numOr(settings.cropH, h0 - rect.y), 1, h0 - rect.y))

    if (settings.autoMode) {
      const canvas = new OffscreenCanvas(w0, h0)
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        setDetectNote('Could not read the image pixels to scan the border.')
      } else {
        ctx.drawImage(loaded.bitmap, 0, 0)
        const data = ctx.getImageData(0, 0, w0, h0).data
        const ref = settings.colorMatch ? hexToRgba(settings.matchColor) : cornerReference(data, w0, h0)
        const refSource = settings.colorMatch ? 'your chosen color' : 'the corner color'
        const scan = scanUniformBorder(data, w0, h0, ref, tol)
        const fullFrame = scan.w <= 0 || scan.h <= 0 || (scan.x === 0 && scan.y === 0 && scan.w === w0 && scan.h === h0)
        if (fullFrame) {
          rect = { x: 0, y: 0, w: w0, h: h0 }
          setDetectNote(
            `No uniform border found within tolerance ${tol} (matching ${refSource}) — the rectangle stays the full frame.`,
          )
        } else {
          rect = scan
          setDetectNote(
            `Trimmed ${scan.x} px left, ${w0 - scan.x - scan.w} px right, ${scan.y} px top and ${h0 - scan.y - scan.h} px bottom within tolerance ${tol}, matching ${refSource}.`,
          )
        }
        // Persist the scan result into the fields — but only when it differs,
        // so the settings identity (and this proof loop) settles instead of
        // re-triggering itself forever.
        const same =
          rect.x === Math.round(clampN(numOr(settings.cropX, 0), 0, Math.max(0, w0 - 1))) &&
          rect.y === Math.round(clampN(numOr(settings.cropY, 0), 0, Math.max(0, h0 - 1))) &&
          rect.w === Math.round(clampN(numOr(settings.cropW, w0 - rect.x), 1, w0 - rect.x)) &&
          rect.h === Math.round(clampN(numOr(settings.cropH, h0 - rect.y), 1, h0 - rect.y))
        if (!same) setSettings({ cropX: rect.x, cropY: rect.y, cropW: rect.w, cropH: rect.h })
      }
    }

    const canvas = new OffscreenCanvas(rect.w, rect.h)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas-unavailable')
    ctx.drawImage(loaded.bitmap, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h)
    return await encodeCanvas(canvas, rect.w, rect.h, loaded.file.name, '-cropped', settings.format, settings.quality)
  }

  async function runProof() {
    const loaded = img
    if (!loaded) return
    const myRun = ++proofRunRef.current
    setProofBusy(true)
    try {
      const out = await renderCrop(loaded)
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

  // The rectangle the overlay draws — the same fields the crop uses, clamped.
  const effX = Math.round(clampN(numOr(settings.cropX, 0), 0, Math.max(0, srcW - 1)))
  const effY = Math.round(clampN(numOr(settings.cropY, 0), 0, Math.max(0, srcH - 1)))
  const effW = Math.round(clampN(numOr(settings.cropW, Math.max(1, srcW - effX)), 1, Math.max(1, srcW - effX)))
  const effH = Math.round(clampN(numOr(settings.cropH, Math.max(1, srcH - effY)), 1, Math.max(1, srcH - effY)))

  // The four rectangle fields share one behavior: any edit switches the tool
  // to manual (honest state), and a cleared field stores '' rather than a
  // half-typed number. Written out long-hand so the settings patches stay
  // strongly typed.
  function rectChange(field: 'cropX' | 'cropY' | 'cropW' | 'cropH', raw: string) {
    if (raw === '') {
      if (field === 'cropX') setSettings({ cropX: '', autoMode: false })
      else if (field === 'cropY') setSettings({ cropY: '', autoMode: false })
      else if (field === 'cropW') setSettings({ cropW: '', autoMode: false })
      else setSettings({ cropH: '', autoMode: false })
      return
    }
    const n = Number(raw)
    if (!Number.isFinite(n)) return
    if (field === 'cropX') setSettings({ cropX: n, autoMode: false })
    else if (field === 'cropY') setSettings({ cropY: n, autoMode: false })
    else if (field === 'cropW') setSettings({ cropW: n, autoMode: false })
    else setSettings({ cropH: n, autoMode: false })
  }

  const rectField = (id: string, label: string, field: 'cropX' | 'cropY' | 'cropW' | 'cropH', min: number, testId: string) => (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        value={field === 'cropX' ? settings.cropX : field === 'cropY' ? settings.cropY : field === 'cropW' ? settings.cropW : settings.cropH}
        onChange={(e) => rectChange(field, e.target.value)}
        className="mt-2"
        data-testid={testId}
      />
    </div>
  )

  return (
    <div>
      {!img ? (
        <div>
          <DropZone
            onFiles={(f) => void handleFiles(f)}
            accept="image/*"
            multiple={false}
            title="Drop one image to trim its border"
            hint="PNG, JPEG, WebP, GIF or BMP — processed on this device. Images over 100 MP are refused; anything over 25 MP is downscaled before work to protect this tab's memory."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={makeSample} data-testid="auto-crop-sample">
              Try a sample image
            </Button>
            <p className="text-xs text-muted-foreground">
              The sample carries a flat border so detection has something to find.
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
              question="Clear this image and its live proof?"
              onErase={reset}
              testId="auto-crop-clear"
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

          {srcW > 0 && srcH > 0 && (
            <div className="mt-4">
              <div
                className="relative mx-auto"
                style={{
                  aspectRatio: `${srcW} / ${srcH}`,
                  width: `min(100%, calc(420px * ${srcW / srcH}))`,
                  maxHeight: 420,
                }}
              >
                <div className="absolute inset-0 overflow-hidden rounded-lg border bg-background">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Loaded image with the crop rectangle overlaid"
                      className="block h-full w-full"
                      draggable={false}
                    />
                  )}
                  {/* Detected rectangle: dimmed outside, outlined inside. */}
                  <div
                    aria-hidden="true"
                    className="absolute"
                    style={{
                      left: `${(effX / srcW) * 100}%`,
                      top: `${(effY / srcH) * 100}%`,
                      width: `${(effW / srcW) * 100}%`,
                      height: `${(effH / srcH) * 100}%`,
                      boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
                      border: '1.5px solid rgba(255, 255, 255, 0.95)',
                    }}
                  />
                </div>
              </div>
              <p aria-live="polite" data-testid="auto-crop-detect-note" className="mt-2 text-xs text-muted-foreground">
                {settings.autoMode
                  ? (detectNote ?? 'Scanning the border…')
                  : 'Manual rectangle — auto detection is off. Press Re-detect to scan again.'}
              </p>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="auto-crop-tolerance">Tolerance: {Math.round(clampN(settings.tolerance, 0, 60))}</Label>
              <Slider
                id="auto-crop-tolerance"
                aria-label="Tolerance, 0 to 60"
                min={0}
                max={60}
                step={1}
                value={[Math.round(clampN(settings.tolerance, 0, 60))]}
                onValueChange={([v]) => setSettings({ tolerance: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                A pixel counts as border when every channel (including alpha) is within this many steps of the
                reference color. Higher tolerance trims noisier borders; 0 demands an exact match.
              </p>
            </div>
            <div className="flex items-start gap-2 sm:col-span-2">
              <Switch
                id="auto-crop-colormatch"
                checked={settings.colorMatch}
                onCheckedChange={(v) => setSettings({ colorMatch: v })}
              />
              <div>
                <Label htmlFor="auto-crop-colormatch" className="leading-snug">
                  Match a chosen color instead of the corners
                </Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Off, the reference is the average of four 5×5 corner patches. On, the walk matches this color:
                </p>
              </div>
            </div>
            {settings.colorMatch && (
              <div>
                <Label htmlFor="auto-crop-matchcolor">Border color to match</Label>
                <input
                  id="auto-crop-matchcolor"
                  type="color"
                  value={settings.matchColor}
                  onChange={(e) => setSettings({ matchColor: e.target.value })}
                  className="mt-2 h-11 w-full cursor-pointer rounded-md border bg-background p-1"
                  data-testid="auto-crop-matchcolor"
                />
              </div>
            )}
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setSettings({ autoMode: true })}
                data-testid="auto-crop-redetect"
              >
                <ScanSearch className="size-4" aria-hidden="true" /> Re-detect border
              </Button>
              <p className="text-xs text-muted-foreground">
                {settings.autoMode
                  ? 'Auto detection is on — the scan writes the rectangle fields. Editing a field switches to manual.'
                  : 'Editing a field below switches to manual; nothing is rescanned until you press Re-detect.'}
              </p>
            </div>
            {rectField('auto-crop-x', 'Left X (px)', 'cropX', 0, 'auto-crop-x')}
            {rectField('auto-crop-y', 'Top Y (px)', 'cropY', 0, 'auto-crop-y')}
            {rectField('auto-crop-w', 'Width (px)', 'cropW', 1, 'auto-crop-w')}
            {rectField('auto-crop-h', 'Height (px)', 'cropH', 1, 'auto-crop-h')}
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
                    data-testid={`auto-crop-format-${MIME_EXT[t]}`}
                  >
                    {MIME_EXT[t].toUpperCase()}
                  </button>
                ))}
              </div>
              {settings.format === 'image/png' ? (
                <p className="mt-2 text-xs text-muted-foreground">PNG is lossless — no quality slider applies.</p>
              ) : (
                <div className="mt-2">
                  <Label htmlFor="auto-crop-quality">Quality: {settings.quality}%</Label>
                  <Slider
                    id="auto-crop-quality"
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

          <div className="mt-5 rounded-xl border bg-muted/30 p-4" data-testid="auto-crop-proof">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Live proof</p>
              <p aria-live="polite" data-testid="auto-crop-proof-status" className="text-xs text-muted-foreground">
                {proofBusy
                  ? 'Rendering the crop with your current settings…'
                  : proofMeta
                    ? `${proofMeta.width}×${proofMeta.height} · ${formatBytes1(proofMeta.bytes)}`
                    : 'Waiting for the first render…'}
              </p>
            </div>
            {previewUrl && proofUrl ? (
              <ProofPair
                beforeUrl={previewUrl}
                afterUrl={proofUrl}
                alt="Original image against its cropped result"
                beforeLabel="Original"
                afterLabel="Cropped"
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
                  The cropped result appears here as soon as the first render lands — every tweak re-renders it.
                </p>
              </div>
            )}
            {proofError && (
              <p role="alert" className="mt-2 text-xs text-destructive" data-testid="auto-crop-proof-error">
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
        <div className="mt-4 rounded-xl border bg-card p-4" role="status" data-testid="auto-crop-result">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">Result — ready to save</p>
              <p aria-live="polite" data-testid="auto-crop-result-meta" className="mt-0.5 text-xs text-muted-foreground">
                {proofMeta.width}×{proofMeta.height} · {formatBytes1(proofMeta.bytes)} ·{' '}
                {MIME_EXT[settings.format].toUpperCase()} · {proofMeta.name}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={copyDataUri} data-testid="auto-crop-copy-uri">
                {copiedUri ? (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copiedUri ? 'Copied' : 'Copy as data URI'}
              </Button>
              <Button className="min-h-[44px]" onClick={downloadResult} data-testid="auto-crop-download">
                <Download className="size-4" aria-hidden="true" /> Download
              </Button>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            The download is the exact file the live proof rendered — same pixels, same bytes.
          </p>
        </div>
      )}

      <PrivacyStrip detail="Border detection and cropping run entirely in this browser's Canvas engine — the image never uploads and everything runs on this device. Your settings stay in this browser (sow-autocrop-settings-v1); your images never do." />
    </div>
  )
}
