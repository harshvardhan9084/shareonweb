'use client'

// Batch Resize — bring a whole pile of images to one size in a single local
// run. Two honest modes: "Fit within W×H" scales each file to fit inside the
// box and never enlarges unless the allow-upscale toggle is switched on, and
// "Exact W×H" fills exactly that canvas via contain-pad (white or transparent
// background), a centered cover-crop, or a plain stretch — each labeled with
// what it does to the aspect ratio.
//
// Every pixel is rescaled by this tab's own Canvas engine with
// imageSmoothingQuality "high"; nothing uploads. The per-file table reports
// real bytes in and out, the first result gets an original-vs-resized proof,
// and Cancel stops the loop between files (a canvas pass already underway
// finishes first — that is stated, not faked). JSZip rides in its own dynamic
// chunk, loaded on the first archive touch, exactly like Zip & Unzip.
// Controls persist under sow-batch-resize-settings-v1 (the images never do).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Images, Loader2, Play, Plus, Square, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  DownloadAllButton,
  DropZone,
  PrivacyStrip,
  downloadBlob,
  formatBytes,
  safeFilename,
} from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ limits ---

const MAX_FILES = 200
const MAX_TOTAL_BYTES = 50 * 1024 * 1024
/** Per-row decode ceiling, consistent with the sibling image tools: past
 *  100 MP the decode spike itself is the hazard in this tab's memory. */
const MAX_PIXELS = 100 * 1_000_000

type OutMime = 'image/jpeg' | 'image/png' | 'image/webp'

const MIME_EXT: Record<OutMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

type Mode = 'fit' | 'exact'
type Fit = 'contain-pad' | 'cover-crop' | 'stretch'
type FormatChoice = 'keep' | OutMime
type PadBg = 'white' | 'transparent'

// ---------------------------------------------------------------- settings ---

interface BatchResizeSettings {
  mode: Mode
  width: number
  height: number
  fit: Fit
  padBg: PadBg
  format: FormatChoice
  quality: number
  allowUpscale: boolean
}

const DEFAULTS: BatchResizeSettings = {
  mode: 'fit',
  width: 1280,
  height: 720,
  fit: 'contain-pad',
  padBg: 'white',
  format: 'keep',
  quality: 85,
  allowUpscale: false,
}

// ------------------------------------------------------------------ helpers --

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** "image/jpeg" → "JPEG"; a bare mime falls back to itself. */
function mimeLabel(t: string): string {
  if (t === 'image/png') return 'PNG'
  if (t === 'image/jpeg') return 'JPEG'
  if (t === 'image/webp') return 'WebP'
  if (t === 'image/gif') return 'GIF'
  if (t === 'image/bmp') return 'BMP'
  return t || 'unknown'
}

/** "keep source" resolution: PNG/JPEG/WebP keep their own encoder; GIF, BMP
 *  and anything the canvas cannot encode falls back to PNG (honest, stated
 *  in the row's meta and the footnote). */
function resolveMime(file: File, choice: FormatChoice): OutMime {
  if (choice !== 'keep') return choice
  if (file.type === 'image/png' || file.type === 'image/jpeg' || file.type === 'image/webp') return file.type
  return 'image/png'
}

/** Decode with EXIF orientation applied when the browser honors it, falling
 *  back to a plain ImageBitmap, then to an <img> element for the formats
 *  ImageBitmap refuses. */
async function decodeAny(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
  } catch {
    // orientation flag unsupported or decode refused — try plain
  }
  try {
    const bmp = await createImageBitmap(file)
    return { source: bmp, width: bmp.width, height: bmp.height, release: () => bmp.close() }
  } catch {
    // fall through to the <img> path
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('decode-failed'))
      img.src = url
    })
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    }
  } catch {
    URL.revokeObjectURL(url)
    throw new Error('could not be decoded by this browser')
  }
}

/** House delta math: a signed percent like "−34%" or "+12%", or "same size". */
function deltaLabel(inB: number, outB: number): string {
  if (inB <= 0 || outB <= 0) return ''
  const pct = Math.round((outB / inB - 1) * 100)
  if (pct === 0) return 'same size'
  return `${pct < 0 ? '\u2212' : '+'}${Math.abs(pct)}%`
}

/** ZIP entries must not collide: a repeated name gets -2, -3, … before the
 *  extension (the same doctrine Zip & Unzip applies to flattened archives). */
function uniqueOutName(name: string, used: Set<string>): string {
  if (!used.has(name)) {
    used.add(name)
    return name
  }
  const dot = name.lastIndexOf('.')
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  for (let n = 2; ; n++) {
    const candidate = `${stem}-${n}${ext}`
    if (!used.has(candidate)) {
      used.add(candidate)
      return candidate
    }
  }
}

// ------------------------------------------------------------------ samples --
// Three scenes drawn entirely on canvas — mixed orientations so the fit /
// crop / pad math has something honest to chew on. Nothing is fetched.

function drawSampleScene(w: number, h: number, variant: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas-unavailable')
  const palettes = [
    ['#2b4a6f', '#7fa3c4', '#d9e6ee', '#f2c14e'],
    ['#4a2b52', '#a37fc4', '#eed9e6', '#4ec1a4'],
    ['#524a2b', '#c4a37f', '#eee4d9', '#c14e5e'],
  ]
  const p = palettes[variant % palettes.length]
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, p[0])
  sky.addColorStop(0.6, p[1])
  sky.addColorStop(1, p[2])
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = p[3]
  ctx.beginPath()
  ctx.arc(w * 0.78, h * 0.28, Math.min(w, h) * 0.11, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.72)
  ctx.lineTo(w * 0.28, h * 0.42)
  ctx.lineTo(w * 0.52, h * 0.72)
  ctx.lineTo(w * 0.7, h * 0.55)
  ctx.lineTo(w, h * 0.72)
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText(`Sample ${variant + 1} — drawn in this tab (${w}\u00d7${h})`, 16, 30)
  return canvas
}

function canvasToJpegFile(canvas: HTMLCanvasElement, name: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(new File([blob], name, { type: 'image/jpeg' }))
        else reject(new Error('sample-encode-failed'))
      },
      'image/jpeg',
      0.85,
    )
  })
}

async function buildSampleFiles(): Promise<File[]> {
  const scenes: Array<{ w: number; h: number; name: string }> = [
    { w: 600, h: 400, name: 'sample-landscape.jpg' },
    { w: 400, h: 600, name: 'sample-portrait.jpg' },
    { w: 600, h: 400, name: 'sample-wide.jpg' },
  ]
  const out: File[] = []
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i]
    out.push(await canvasToJpegFile(drawSampleScene(s.w, s.h, i), s.name))
  }
  return out
}

// --------------------------------------------------------------------- rows --

interface QueueItem {
  id: number
  file: File
  /** Object URL of the ORIGINAL file — minted at add time, revoked on
   *  remove/clear/unmount. Also serves as the proof's before side. */
  thumbUrl: string
  status: 'queued' | 'working' | 'done' | 'failed'
  outBlob?: Blob
  outName?: string
  outBytes?: number
  outWidth?: number
  outHeight?: number
  outMime?: OutMime
  error?: string
}

interface RunSummary {
  total: number
  done: number
  failed: number
  leftQueued: number
  inBytes: number
  outBytes: number
  cancelled: boolean
  width: number
  height: number
}

const CHIP_ON =
  'inline-flex min-h-11 items-center rounded-full border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground'
const CHIP_OFF =
  'inline-flex min-h-11 items-center rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'

const STATUS_TEXT: Record<QueueItem['status'], string> = {
  queued: 'Queued',
  working: 'Working…',
  done: 'Done',
  failed: 'Failed',
}

export function BatchResizeTool() {
  const [settings, setSettings] = useToolSettings<BatchResizeSettings>('batch-resize', DEFAULTS)
  const [items, setItems] = useState<QueueItem[]>([])
  const itemsRef = useRef<QueueItem[]>([])
  const nextIdRef = useRef(1)

  const [running, setRunning] = useState(false)
  const cancelRef = useRef(false)
  const [summary, setSummary] = useState<RunSummary | null>(null)

  const [proof, setProof] = useState<{ afterUrl: string; itemId: number } | null>(null)
  const proofUrlRef = useRef<string | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)

  // Every mutation goes through here so itemsRef never drifts from state and
  // the async run loop can patch rows by id without stale closures.
  const commit = useCallback((next: QueueItem[]) => {
    itemsRef.current = next
    setItems(next)
  }, [])

  const patchItem = useCallback(
    (id: number, patch: Partial<QueueItem>) => {
      commit(itemsRef.current.map((it) => (it.id === id ? { ...it, ...patch } : it)))
    },
    [commit],
  )

  // Object-URL hygiene: every thumbnail minted here is revoked on unmount.
  useEffect(() => {
    return () => {
      for (const it of itemsRef.current) URL.revokeObjectURL(it.thumbUrl)
      if (proofUrlRef.current) URL.revokeObjectURL(proofUrlRef.current)
    }
  }, [])

  const addFiles = useCallback(
    (files: File[]) => {
      setError(null)
      setSummary(null)
      setProof(null)
      if (proofUrlRef.current) {
        URL.revokeObjectURL(proofUrlRef.current)
        proofUrlRef.current = null
      }
      const incoming = files.filter(isImage)
      const skippedImages = files.length - incoming.length
      if (!incoming.length) {
        setError('None of those files is an image this tool reads — drop PNG, JPEG, WebP, GIF or BMP.')
        return
      }
      const added: QueueItem[] = []
      let skippedByCap = 0
      let totalBytes = itemsRef.current.reduce((s, it) => s + it.file.size, 0)
      for (const f of incoming) {
        if (itemsRef.current.length + added.length >= MAX_FILES || totalBytes + f.size > MAX_TOTAL_BYTES) {
          skippedByCap++
          continue
        }
        totalBytes += f.size
        added.push({
          id: nextIdRef.current++,
          file: f,
          thumbUrl: URL.createObjectURL(f),
          status: 'queued',
        })
      }
      commit([...itemsRef.current, ...added])
      const notes: string[] = []
      if (skippedImages > 0) notes.push(`${skippedImages} dropped file${skippedImages === 1 ? ' was' : 's were'} not images and ${skippedImages === 1 ? 'was' : 'were'} ignored.`)
      if (skippedByCap > 0)
        notes.push(
          `${skippedByCap} file${skippedByCap === 1 ? ' was' : 's were'} skipped — the caps are ${MAX_FILES} files and 50 MB total per run, because every file is held and re-encoded in this tab.`,
        )
      if (notes.length) setError(notes.join(' '))
    },
    [commit],
  )

  const removeItem = useCallback(
    (id: number) => {
      const item = itemsRef.current.find((it) => it.id === id)
      if (!item) return
      URL.revokeObjectURL(item.thumbUrl)
      commit(itemsRef.current.filter((it) => it.id !== id))
    },
    [commit],
  )

  const clearAll = useCallback(() => {
    for (const it of itemsRef.current) URL.revokeObjectURL(it.thumbUrl)
    commit([])
    setSummary(null)
    setProof(null)
    if (proofUrlRef.current) {
      URL.revokeObjectURL(proofUrlRef.current)
      proofUrlRef.current = null
    }
    setError(null)
  }, [commit])

  const makeSamples = useCallback(() => {
    buildSampleFiles()
      .then((files) => addFiles(files))
      .catch(() => setError('Could not generate the sample images on this device.'))
  }, [addFiles])

  // -------------------------------------------------------------- the pass --

  async function processOne(item: QueueItem): Promise<Partial<QueueItem>> {
    const w = Math.round(settings.width)
    const h = Math.round(settings.height)
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1 || w > 10000 || h > 10000) {
      throw new Error('the width and height boxes hold no valid size (1–10000 px)')
    }
    const decoded = await decodeAny(item.file)
    try {
      if (decoded.width * decoded.height > MAX_PIXELS) {
        throw new Error(`is ${Math.round((decoded.width * decoded.height) / 1_000_000)} MP — over this tool's 100 MP per-row cap`)
      }
      const mime = resolveMime(item.file, settings.format)
      let tw: number
      let th: number
      if (settings.mode === 'fit') {
        let s = Math.min(w / decoded.width, h / decoded.height)
        if (!settings.allowUpscale) s = Math.min(1, s)
        tw = Math.max(1, Math.round(decoded.width * s))
        th = Math.max(1, Math.round(decoded.height * s))
      } else {
        tw = w
        th = h
      }
      const canvas = new OffscreenCanvas(tw, th)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('this device refused to create a canvas')
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      // Exact contain-pad and cover-crop can leave parts of the canvas
      // undrawn — the pad background (white, or transparent for PNG/WebP)
      // shows there. Fit mode's canvas is exactly the drawn image.
      if (settings.mode === 'exact' && settings.padBg === 'white') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, tw, th)
      }
      if (settings.mode === 'fit' || (settings.mode === 'exact' && settings.fit === 'contain-pad')) {
        const s = settings.mode === 'fit'
          ? Math.min(w / decoded.width, h / decoded.height, settings.allowUpscale ? Infinity : 1)
          : Math.min(tw / decoded.width, th / decoded.height)
        const dw = decoded.width * s
        const dh = decoded.height * s
        ctx.drawImage(decoded.source, (tw - dw) / 2, (th - dh) / 2, dw, dh)
      } else if (settings.mode === 'exact' && settings.fit === 'cover-crop') {
        const s = Math.max(tw / decoded.width, th / decoded.height)
        const dw = decoded.width * s
        const dh = decoded.height * s
        // Negative offsets are the centered crop — the overflow bleeds off
        // the canvas on both sides.
        ctx.drawImage(decoded.source, (tw - dw) / 2, (th - dh) / 2, dw, dh)
      } else {
        // stretch: drawn edge to edge — aspect ratio is deliberately broken.
        ctx.drawImage(decoded.source, 0, 0, tw, th)
      }
      let target: OffscreenCanvas = canvas
      if (mime === 'image/jpeg') {
        // JPEG has no alpha channel — flatten onto white so transparent pads
        // and cutouts do not come back with black holes.
        const flat = new OffscreenCanvas(tw, th)
        const fctx = flat.getContext('2d')
        if (!fctx) throw new Error('this device refused to create a canvas')
        fctx.fillStyle = '#ffffff'
        fctx.fillRect(0, 0, tw, th)
        fctx.drawImage(canvas, 0, 0)
        target = flat
      }
      const blob = await target.convertToBlob({
        type: mime,
        quality: mime === 'image/png' ? undefined : clampN(settings.quality, 5, 100) / 100,
      })
      const stem = item.file.name.replace(/\.[^.]+$/, '') || 'image'
      const name = safeFilename(`${stem}-${tw}x${th}.${MIME_EXT[mime]}`, 'image')
      return {
        outBlob: blob,
        outName: name,
        outBytes: blob.size,
        outWidth: tw,
        outHeight: th,
        outMime: mime,
      }
    } finally {
      decoded.release()
    }
  }

  async function run() {
    const w = Math.round(settings.width)
    const h = Math.round(settings.height)
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1 || w > 10000 || h > 10000) {
      setError('Set a valid width and height (1–10000 px) before running the batch.')
      return
    }
    setError(null)
    setSummary(null)
    setProof(null)
    if (proofUrlRef.current) {
      URL.revokeObjectURL(proofUrlRef.current)
      proofUrlRef.current = null
    }
    const queue = itemsRef.current
    if (!queue.length) return
    cancelRef.current = false
    setRunning(true)
    for (const it of queue) patchItem(it.id, { status: 'queued', error: undefined })
    let done = 0
    let failed = 0
    let inBytes = 0
    let outBytes = 0
    for (const it of itemsRef.current) {
      if (cancelRef.current) break
      patchItem(it.id, { status: 'working' })
      await yieldToUi()
      try {
        const patch = await processOne(it)
        patchItem(it.id, { status: 'done', error: undefined, ...patch })
        done++
        inBytes += it.file.size
        outBytes += patch.outBytes ?? 0
      } catch (e) {
        const reason = e instanceof Error ? e.message : 'unknown failure'
        patchItem(it.id, { status: 'failed', error: reason })
        failed++
      }
      await yieldToUi()
    }
    const finalItems = itemsRef.current
    const leftQueued = finalItems.filter((it) => it.status === 'queued').length
    setRunning(false)
    setSummary({
      total: queue.length,
      done,
      failed,
      leftQueued,
      inBytes,
      outBytes,
      cancelled: cancelRef.current,
      width: w,
      height: h,
    })
    // First-file proof: the pair shows the first row that succeeded, stated
    // honestly under the widget.
    const first = finalItems.find((x) => x.status === 'done' && x.outBlob)
    if (first?.outBlob) {
      const url = URL.createObjectURL(first.outBlob)
      proofUrlRef.current = url
      setProof({ afterUrl: url, itemId: first.id })
    }
  }

  function cancel() {
    cancelRef.current = true
  }

  async function saveOne(item: QueueItem) {
    if (!item.outBlob || !item.outName) return
    downloadBlob(item.outBlob, item.outName)
  }

  function zipNameFor(summary: RunSummary): string {
    return `resized-${summary.width}x${summary.height}.zip`
  }

  async function packZip(summary: RunSummary) {
    const outs = itemsRef.current.filter((it) => it.status === 'done' && it.outBlob && it.outName)
    if (!outs.length) return
    setZipping(true)
    try {
      // JSZip rides in its own chunk, loaded on first archive touch.
      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()
      const used = new Set<string>()
      for (const it of outs) zip.file(uniqueOutName(it.outName as string, used), it.outBlob as Blob)
      const blob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(blob, zipNameFor(summary))
    } catch {
      toast.error('Could not build the ZIP — try saving rows individually instead.')
    } finally {
      setZipping(false)
    }
  }

  const totalBytes = items.reduce((s, it) => s + it.file.size, 0)
  const doneItems = items.filter((it) => it.status === 'done' && it.outBlob)
  const downloadAllFiles = doneItems.map((it) => ({ name: it.outName as string, blob: it.outBlob as Blob }))
  const proofItem = proof ? items.find((it) => it.id === proof.itemId) ?? null : null

  return (
    <div>
      {items.length === 0 ? (
        <div>
          <DropZone
            onFiles={(f) => addFiles(f)}
            accept="image/*"
            multiple
            title="Drop images to resize as a batch"
            hint={`PNG, JPEG, WebP, GIF or BMP — up to ${MAX_FILES} files and 50 MB per run, all processed on this device.`}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={makeSamples} data-testid="batch-resize-sample">
              <Plus className="size-4" aria-hidden="true" /> Add 3 sample images
            </Button>
            <p className="text-xs text-muted-foreground">Drawn here in the tab — nothing is fetched.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* queue header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <Images className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span data-testid="batch-resize-queue-meta">
                {items.length} file{items.length === 1 ? '' : 's'} · {formatBytes(totalBytes)}
              </span>
            </p>
            {!running && (
              <TwoStepClear
                question="Remove every queued file?"
                onErase={clearAll}
                testId="batch-resize-clear"
                trigger={
                  <>
                    <Trash2 className="size-4" aria-hidden="true" /> Clear all
                  </>
                }
              />
            )}
          </div>

          {/* controls */}
          <div className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2" data-testid="batch-resize-controls">
            <div className="sm:col-span-2">
              <Label>Mode</Label>
              <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Resize mode">
                <button
                  type="button"
                  aria-pressed={settings.mode === 'fit'}
                  onClick={() => setSettings({ mode: 'fit' })}
                  className={settings.mode === 'fit' ? CHIP_ON : CHIP_OFF}
                  data-testid="batch-resize-mode-fit"
                >
                  Fit within W×H
                </button>
                <button
                  type="button"
                  aria-pressed={settings.mode === 'exact'}
                  onClick={() => setSettings({ mode: 'exact' })}
                  className={settings.mode === 'exact' ? CHIP_ON : CHIP_OFF}
                  data-testid="batch-resize-mode-exact"
                >
                  Exact W×H
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {settings.mode === 'fit'
                  ? 'Each file is scaled to fit inside the box — the aspect ratio is kept and the output can be smaller than W×H.'
                  : 'Every output is exactly W×H. Smaller sources are enlarged to reach it — that is what exact means here.'}
              </p>
            </div>
            <div>
              <Label htmlFor="batch-resize-width">Width (px)</Label>
              <Input
                id="batch-resize-width"
                type="number"
                min={1}
                max={10000}
                step={1}
                value={String(settings.width)}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  if (Number.isFinite(n)) setSettings({ width: n })
                }}
                className="mt-2"
                data-testid="batch-resize-width"
              />
            </div>
            <div>
              <Label htmlFor="batch-resize-height">Height (px)</Label>
              <Input
                id="batch-resize-height"
                type="number"
                min={1}
                max={10000}
                step={1}
                value={String(settings.height)}
                onChange={(e) => {
                  const n = Number(e.target.value)
                  if (Number.isFinite(n)) setSettings({ height: n })
                }}
                className="mt-2"
                data-testid="batch-resize-height"
              />
            </div>
            {settings.mode === 'fit' && (
              <div className="flex items-start justify-between gap-3 rounded-lg border bg-muted/30 p-3 sm:col-span-2">
                <div className="min-w-0">
                  <Label htmlFor="batch-resize-upscale" className="text-sm">
                    Allow upscaling
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Off by default: files already larger than the box are never enlarged, and nothing gets blurrier than its
                    source. On: smaller files are stretched up to reach the box.
                  </p>
                </div>
                <Switch
                  id="batch-resize-upscale"
                  checked={settings.allowUpscale}
                  onCheckedChange={(v) => setSettings({ allowUpscale: v })}
                  data-testid="batch-resize-upscale"
                />
              </div>
            )}
            {settings.mode === 'exact' && (
              <>
                <div className="sm:col-span-2">
                  <Label htmlFor="batch-resize-fit">How exact sizes are reached</Label>
                  <select
                    id="batch-resize-fit"
                    value={settings.fit}
                    onChange={(e) => setSettings({ fit: e.target.value as Fit })}
                    className="mt-2 h-10 w-full rounded-lg border bg-background px-2 text-base md:text-sm"
                    data-testid="batch-resize-fit"
                  >
                    <option value="contain-pad">Contain + pad — whole image visible, box filled with background</option>
                    <option value="cover-crop">Cover + crop — box filled, image edges cropped away, center kept</option>
                    <option value="stretch">Stretch — box filled edge to edge, aspect ratio deliberately broken</option>
                  </select>
                </div>
                {settings.fit === 'contain-pad' && (
                  <div className="sm:col-span-2">
                    <Label>Pad background</Label>
                    <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Pad background">
                      <button
                        type="button"
                        aria-pressed={settings.padBg === 'white'}
                        onClick={() => setSettings({ padBg: 'white' })}
                        className={settings.padBg === 'white' ? CHIP_ON : CHIP_OFF}
                        data-testid="batch-resize-pad-white"
                      >
                        White
                      </button>
                      <button
                        type="button"
                        aria-pressed={settings.padBg === 'transparent'}
                        onClick={() => setSettings({ padBg: 'transparent' })}
                        className={settings.padBg === 'transparent' ? CHIP_ON : CHIP_OFF}
                        data-testid="batch-resize-pad-transparent"
                      >
                        Transparent
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Transparent works in PNG and WebP output; JPEG has no alpha channel, so it flattens the pad to white.
                    </p>
                  </div>
                )}
              </>
            )}
            <div className="sm:col-span-2">
              <Label>Output format</Label>
              <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Output format">
                <button
                  type="button"
                  aria-pressed={settings.format === 'keep'}
                  onClick={() => setSettings({ format: 'keep' })}
                  className={settings.format === 'keep' ? CHIP_ON : CHIP_OFF}
                  data-testid="batch-resize-format-keep"
                >
                  Keep source
                </button>
                {(Object.keys(MIME_EXT) as OutMime[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={settings.format === m}
                    onClick={() => setSettings({ format: m })}
                    className={settings.format === m ? CHIP_ON : CHIP_OFF}
                    data-testid={`batch-resize-format-${MIME_EXT[m]}`}
                  >
                    {MIME_EXT[m].toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Keep source re-encodes PNG, JPEG and WebP as themselves; GIF and BMP come out as PNG, because browsers
                cannot encode GIF.
              </p>
            </div>
            {settings.format !== 'keep' && settings.format !== 'image/png' && (
              <div className="sm:col-span-2">
                <Label htmlFor="batch-resize-quality">Quality: {settings.quality}%</Label>
                <Slider
                  id="batch-resize-quality"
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

          {/* per-file table — also the progress list */}
          <div className="max-h-96 overflow-y-auto rounded-xl border" data-testid="batch-resize-table">
            <ul className="divide-y text-sm">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                  <img
                    src={it.thumbUrl}
                    alt=""
                    className="size-10 shrink-0 rounded border object-cover"
                    data-testid={`batch-resize-thumb-${it.id}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(it.file.size)} · {mimeLabel(it.file.type)}
                      {it.status === 'done' && it.outWidth
                        ? ` → ${it.outWidth}×${it.outHeight} · ${formatBytes(it.outBytes ?? 0)} (${deltaLabel(it.file.size, it.outBytes ?? 0)})`
                        : ''}
                      {it.status === 'failed' && it.error ? ` — ${it.error}` : ''}
                    </p>
                  </div>
                  <span
                    className={
                      'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ' +
                      (it.status === 'done'
                        ? 'bg-primary/10 text-primary'
                        : it.status === 'failed'
                          ? 'bg-destructive/10 text-destructive'
                          : it.status === 'working'
                            ? 'bg-muted text-foreground'
                            : 'bg-muted text-muted-foreground')
                    }
                    data-testid={`batch-resize-status-${it.id}`}
                  >
                    {STATUS_TEXT[it.status]}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 shrink-0"
                    disabled={running}
                    onClick={() => removeItem(it.id)}
                    aria-label={`Remove ${it.file.name} from the queue`}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </Button>
                  {it.status === 'done' && (
                    <Button size="sm" variant="ghost" className="h-9 shrink-0" onClick={() => void saveOne(it)}>
                      <Download className="size-3.5" aria-hidden="true" /> Save
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* run / cancel */}
          <div className="flex flex-wrap items-center gap-3">
            {!running ? (
              <Button className="min-h-[44px]" onClick={() => void run()} data-testid="batch-resize-run">
                <Play className="size-4" aria-hidden="true" /> Resize {items.length} file{items.length === 1 ? '' : 's'}
              </Button>
            ) : (
              <Button variant="outline" className="min-h-[44px]" onClick={cancel} data-testid="batch-resize-cancel">
                <Square className="size-4" aria-hidden="true" /> Cancel
              </Button>
            )}
            {running && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Working through the queue — cancel stops
                before the next file.
              </p>
            )}
            {!running && (
              <Button
                variant="secondary"
                className="min-h-11"
                onClick={makeSamples}
                data-testid="batch-resize-sample-more"
              >
                <Plus className="size-4" aria-hidden="true" /> Add samples
              </Button>
            )}
          </div>

          {/* summary + downloads + first-file proof */}
          {summary && (
            <div className="rounded-xl border bg-card p-4" role="status" data-testid="batch-resize-summary">
              <p className="text-sm font-medium">
                {summary.cancelled
                  ? `Cancelled — ${summary.done} of ${summary.total} finished before the stop`
                  : summary.failed === 0
                    ? `All ${summary.done} files resized`
                    : `${summary.done} of ${summary.total} resized, ${summary.failed} failed`}
              </p>
              <p aria-live="polite" className="mt-1 text-xs text-muted-foreground" data-testid="batch-resize-summary-meta">
                {formatBytes(summary.inBytes)} in → {formatBytes(summary.outBytes)} out (
                {deltaLabel(summary.inBytes, summary.outBytes)}){summary.leftQueued > 0 ? ` · ${summary.leftQueued} left queued` : ''}
              </p>
              {doneItems.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    className="min-h-[44px]"
                    onClick={() => void packZip(summary)}
                    disabled={zipping}
                    data-testid="batch-resize-zip"
                  >
                    {zipping ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="size-4" aria-hidden="true" />
                    )}
                    {zipping ? 'Packing…' : `Download ZIP (${zipNameFor(summary)})`}
                  </Button>
                  {doneItems.length <= 12 && (
                    <DownloadAllButton files={downloadAllFiles} archiveName={zipNameFor(summary)} />
                  )}
                </div>
              )}
              {summary.failed > 0 && (
                <p className="mt-2 text-xs text-destructive">
                  Failed rows carry their own reason in the table above — the run continued past them.
                </p>
              )}
              {proofItem && proof && (
                <div className="mt-4 rounded-xl border bg-muted/30 p-4" data-testid="batch-resize-proof">
                  <p className="text-sm font-medium">First-file proof</p>
                  <ProofPair
                    beforeUrl={proofItem.thumbUrl}
                    afterUrl={proof.afterUrl}
                    alt="The first resized file against its original"
                    beforeLabel="Original"
                    afterLabel="Resized"
                    beforeMeta={`${proofItem.file.name} · ${formatBytes(proofItem.file.size)}`}
                    afterMeta={
                      proofItem.outWidth
                        ? `${proofItem.outWidth}×${proofItem.outHeight} · ${formatBytes(proofItem.outBytes ?? 0)}`
                        : undefined
                    }
                    className="mt-3"
                  />
                  <p className="mt-2 text-xs text-muted-foreground">
                    This pair shows only the first file that finished — {proofItem.file.name}. Every other file&apos;s result
                    is the table above, one row each.
                  </p>
                </div>
              )}
            </div>
          )}

          <DropZone
            onFiles={(f) => addFiles(f)}
            accept="image/*"
            multiple
            compact
            title="Add more images to the queue"
            hint={`They join as queued rows — caps stay ${MAX_FILES} files and 50 MB total.`}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="batch-resize-error">
          {error}
        </p>
      )}

      <PrivacyStrip detail="Files are read, resized and re-encoded in this tab — nothing is uploaded. Only the mode, size, fit, format, quality and upscale toggle persist in this browser (sow-batch-resize-settings-v1); your images never do." />
    </div>
  )
}
