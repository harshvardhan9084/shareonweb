'use client'

// Batch Convert — decode every dropped image, draw it to a canvas and
// re-encode it in the chosen target format (PNG, JPEG or WebP), one row per
// file with honest before-and-after bytes. The delta depends on the pair:
// WebP usually shrinks a JPEG, PNG from a JPEG usually grows — the footnote
// says so instead of promising savings. JPEG has no transparency, so
// transparent areas flatten to white by default with black or a custom color
// one toggle away (remembered). A row that fails to decode fails with its
// own reason and the run continues; Cancel stops the loop between files.
//
// Every pixel is re-encoded by this tab's own Canvas engine; nothing uploads.
// JSZip rides in its own dynamic chunk, loaded on first archive touch,
// exactly like Zip & Unzip. Controls persist under
// sow-batch-convert-settings-v1 (the images never do).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Images, Loader2, Play, Plus, Square, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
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
/** Per-row decode ceiling, consistent with the sibling image tools. */
const MAX_PIXELS = 100 * 1_000_000

const ACCEPTS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp']

type OutMime = 'image/png' | 'image/jpeg' | 'image/webp'
type BgMode = 'white' | 'black' | 'custom'

const MIME_EXT: Record<OutMime, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

// ---------------------------------------------------------------- settings ---

interface BatchConvertSettings {
  format: OutMime
  quality: number
  /** Where JPEG flattens transparency — white by default, black or a custom
   *  color one toggle away. Only JPEG uses it; PNG and WebP keep alpha. */
  bgMode: BgMode
  bgColor: string
}

const DEFAULTS: BatchConvertSettings = {
  format: 'image/webp',
  quality: 85,
  bgMode: 'white',
  bgColor: '#5c5650',
}

// ------------------------------------------------------------------ helpers --

const isConvertible = (f: File) =>
  f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function mimeLabel(t: string): string {
  if (t === 'image/png') return 'PNG'
  if (t === 'image/jpeg') return 'JPEG'
  if (t === 'image/webp') return 'WebP'
  if (t === 'image/gif') return 'GIF'
  if (t === 'image/bmp') return 'BMP'
  return t || 'unknown'
}

/** Decode with EXIF orientation applied when honored, then plain
 *  ImageBitmap, then an <img> element for the formats ImageBitmap refuses
 *  (some BMP/GIF variants land there). */
async function decodeAny(
  file: File,
): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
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
// Two JPEG scenes and one PNG with real transparency — the transparency is
// the honest demo of the JPEG flatten choice. Nothing is fetched.

function drawSampleScene(w: number, h: number, variant: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas-unavailable')
  const palettes = [
    ['#2b4a6f', '#7fa3c4', '#d9e6ee', '#f2c14e'],
    ['#4a2b52', '#a37fc4', '#eed9e6', '#4ec1a4'],
  ]
  if (variant < 2) {
    const p = palettes[variant]
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, p[0])
    sky.addColorStop(0.6, p[1])
    sky.addColorStop(1, p[2])
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = p[3]
    ctx.beginPath()
    ctx.arc(w * 0.75, h * 0.3, Math.min(w, h) * 0.12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.72)
    ctx.lineTo(w * 0.3, h * 0.42)
    ctx.lineTo(w * 0.55, h * 0.72)
    ctx.lineTo(w, h * 0.58)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
    ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText(`Sample ${variant + 1} — drawn in this tab (${w}\u00d7${h})`, 16, 30)
  } else {
    // variant 2: transparent checker + shapes, encoded as PNG
    ctx.fillStyle = '#e7e5e4'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fafaf9'
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 32) {
        if (((x / 32) | 0) % 2 === ((y / 32) | 0) % 2) ctx.fillRect(x, y, 32, 32)
      }
    }
    const r = Math.min(w, h) * 0.28
    const grad = ctx.createRadialGradient(w / 2, h / 2, r * 0.2, w / 2, h / 2, r)
    grad.addColorStop(0, 'rgba(78, 193, 164, 0.95)')
    grad.addColorStop(1, 'rgba(78, 193, 164, 0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(30, 30, 30, 0.85)'
    ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText('Sample 3 — transparent PNG, drawn in this tab', 16, 30)
  }
  return canvas
}

function canvasToBlobFile(canvas: HTMLCanvasElement, name: string, mime: 'image/jpeg' | 'image/png'): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(new File([blob], name, { type: mime }))
        else reject(new Error('sample-encode-failed'))
      },
      mime,
      mime === 'image/jpeg' ? 0.85 : undefined,
    )
  })
}

async function buildSampleFiles(): Promise<File[]> {
  const out: File[] = []
  const a = drawSampleScene(600, 400, 0)
  const b = drawSampleScene(400, 600, 1)
  const c = drawSampleScene(600, 400, 2)
  out.push(await canvasToBlobFile(a, 'sample-photo-1.jpg', 'image/jpeg'))
  out.push(await canvasToBlobFile(b, 'sample-photo-2.jpg', 'image/jpeg'))
  out.push(await canvasToBlobFile(c, 'sample-transparent.png', 'image/png'))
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
  format: OutMime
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

export function BatchConvertTool() {
  const [settings, setSettings] = useToolSettings<BatchConvertSettings>('batch-convert', DEFAULTS)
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
      const incoming = files.filter(isConvertible)
      const skippedImages = files.length - incoming.length
      if (!incoming.length) {
        setError(`None of those files is an image this tool reads — drop ${ACCEPTS.join(', ')}.`)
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
      if (skippedImages > 0)
        notes.push(
          `${skippedImages} dropped file${skippedImages === 1 ? ' was' : 's were'} not a readable image and ${skippedImages === 1 ? 'was' : 'were'} ignored.`,
        )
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
    const decoded = await decodeAny(item.file)
    try {
      if (decoded.width * decoded.height > MAX_PIXELS) {
        throw new Error(`is ${Math.round((decoded.width * decoded.height) / 1_000_000)} MP — over this tool's 100 MP per-row cap`)
      }
      const mime = settings.format
      const canvas = new OffscreenCanvas(decoded.width, decoded.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('this device refused to create a canvas')
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      if (mime === 'image/jpeg') {
        // JPEG has no alpha channel — flatten transparency onto the chosen
        // background first so cutouts do not come back with black holes.
        ctx.fillStyle = settings.bgMode === 'black' ? '#000000' : settings.bgMode === 'custom' ? settings.bgColor : '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(decoded.source, 0, 0)
      const blob = await canvas.convertToBlob({
        type: mime,
        quality: mime === 'image/png' ? undefined : clampN(settings.quality, 5, 100) / 100,
      })
      const stem = item.file.name.replace(/\.[^.]+$/, '') || 'image'
      const name = safeFilename(`${stem}.${MIME_EXT[mime]}`, 'image')
      return {
        outBlob: blob,
        outName: name,
        outBytes: blob.size,
        outWidth: decoded.width,
        outHeight: decoded.height,
        outMime: mime,
      }
    } finally {
      decoded.release()
    }
  }

  async function run() {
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
    const leftQueued = finalItems.filter((x) => x.status === 'queued').length
    setRunning(false)
    setSummary({
      total: queue.length,
      done,
      failed,
      leftQueued,
      inBytes,
      outBytes,
      cancelled: cancelRef.current,
      format: settings.format,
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
    return `converted-${MIME_EXT[summary.format]}.zip`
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
            title="Drop images to convert as a batch"
            hint={`${ACCEPTS.join(', ')} — up to ${MAX_FILES} files and 50 MB per run, all re-encoded on this device.`}
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={makeSamples} data-testid="batch-convert-sample">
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
              <span data-testid="batch-convert-queue-meta">
                {items.length} file{items.length === 1 ? '' : 's'} · {formatBytes(totalBytes)}
              </span>
            </p>
            {!running && (
              <TwoStepClear
                question="Remove every queued file?"
                onErase={clearAll}
                testId="batch-convert-clear"
                trigger={
                  <>
                    <Trash2 className="size-4" aria-hidden="true" /> Clear all
                  </>
                }
              />
            )}
          </div>

          {/* controls */}
          <div className="grid gap-4 rounded-xl border bg-card p-4 sm:grid-cols-2" data-testid="batch-convert-controls">
            <div className="sm:col-span-2">
              <Label>Target format</Label>
              <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Target format">
                {(Object.keys(MIME_EXT) as OutMime[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={settings.format === m}
                    onClick={() => setSettings({ format: m })}
                    className={settings.format === m ? CHIP_ON : CHIP_OFF}
                    data-testid={`batch-convert-format-${MIME_EXT[m]}`}
                  >
                    {MIME_EXT[m].toUpperCase()}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {settings.format === 'image/png'
                  ? 'PNG is lossless and keeps transparency — expect JPEG sources to come out larger.'
                  : settings.format === 'image/webp'
                    ? 'WebP keeps transparency and usually shrinks JPEG sources at the same quality.'
                    : 'JPEG has no transparency: transparent areas flatten to the background below.'}
              </p>
            </div>
            {settings.format === 'image/jpeg' && (
              <div className="sm:col-span-2 rounded-lg border bg-muted/30 p-3">
                <Label>What transparency becomes in the JPEG</Label>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="JPEG background">
                  <button
                    type="button"
                    aria-pressed={settings.bgMode === 'white'}
                    onClick={() => setSettings({ bgMode: 'white' })}
                    className={settings.bgMode === 'white' ? CHIP_ON : CHIP_OFF}
                    data-testid="batch-convert-bg-white"
                  >
                    White
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.bgMode === 'black'}
                    onClick={() => setSettings({ bgMode: 'black' })}
                    className={settings.bgMode === 'black' ? CHIP_ON : CHIP_OFF}
                    data-testid="batch-convert-bg-black"
                  >
                    Black
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.bgMode === 'custom'}
                    onClick={() => setSettings({ bgMode: 'custom' })}
                    className={settings.bgMode === 'custom' ? CHIP_ON : CHIP_OFF}
                    data-testid="batch-convert-bg-custom"
                  >
                    Custom
                  </button>
                  {settings.bgMode === 'custom' && (
                    <input
                      type="color"
                      aria-label="Custom JPEG background color"
                      value={settings.bgColor}
                      onChange={(e) => setSettings({ bgColor: e.target.value })}
                      className="ml-2 h-9 w-14 cursor-pointer rounded-md border bg-background p-1"
                      data-testid="batch-convert-bg-color"
                    />
                  )}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  White is the honest default — the choice is remembered for the next batch.
                </p>
              </div>
            )}
            {settings.format !== 'image/png' && (
              <div className="sm:col-span-2">
                <Label htmlFor="batch-convert-quality">Quality: {settings.quality}%</Label>
                <Slider
                  id="batch-convert-quality"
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
          <div className="max-h-96 overflow-y-auto rounded-xl border" data-testid="batch-convert-table">
            <ul className="divide-y text-sm">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                  <img
                    src={it.thumbUrl}
                    alt=""
                    className="size-10 shrink-0 rounded border object-cover"
                    data-testid={`batch-convert-thumb-${it.id}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{it.file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBytes(it.file.size)} · {mimeLabel(it.file.type)}
                      {it.status === 'done'
                        ? ` → ${formatBytes(it.outBytes ?? 0)} ${MIME_EXT[it.outMime ?? 'image/png'].toUpperCase()} (${deltaLabel(it.file.size, it.outBytes ?? 0)})`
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
                    data-testid={`batch-convert-status-${it.id}`}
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
              <Button className="min-h-[44px]" onClick={() => void run()} data-testid="batch-convert-run">
                <Play className="size-4" aria-hidden="true" /> Convert {items.length} file{items.length === 1 ? '' : 's'}
              </Button>
            ) : (
              <Button variant="outline" className="min-h-[44px]" onClick={cancel} data-testid="batch-convert-cancel">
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
              <Button variant="secondary" className="min-h-11" onClick={makeSamples} data-testid="batch-convert-sample-more">
                <Plus className="size-4" aria-hidden="true" /> Add samples
              </Button>
            )}
          </div>

          {/* summary + downloads + first-file proof */}
          {summary && (
            <div className="rounded-xl border bg-card p-4" role="status" data-testid="batch-convert-summary">
              <p className="text-sm font-medium">
                {summary.cancelled
                  ? `Cancelled — ${summary.done} of ${summary.total} finished before the stop`
                  : summary.failed === 0
                    ? `All ${summary.done} files converted to ${MIME_EXT[summary.format].toUpperCase()}`
                    : `${summary.done} of ${summary.total} converted, ${summary.failed} failed`}
              </p>
              <p aria-live="polite" className="mt-1 text-xs text-muted-foreground" data-testid="batch-convert-summary-meta">
                {formatBytes(summary.inBytes)} in → {formatBytes(summary.outBytes)} out (
                {deltaLabel(summary.inBytes, summary.outBytes)}){summary.leftQueued > 0 ? ` · ${summary.leftQueued} left queued` : ''}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                The delta depends on the pair: WebP usually shrinks a JPEG, and PNG from a JPEG usually grows — the table
                says which happened per file.
              </p>
              {doneItems.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    className="min-h-[44px]"
                    onClick={() => void packZip(summary)}
                    disabled={zipping}
                    data-testid="batch-convert-zip"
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
                <div className="mt-4 rounded-xl border bg-muted/30 p-4" data-testid="batch-convert-proof">
                  <p className="text-sm font-medium">First-file proof</p>
                  <ProofPair
                    beforeUrl={proofItem.thumbUrl}
                    afterUrl={proof.afterUrl}
                    alt="The first converted file against its original"
                    beforeLabel="Original"
                    afterLabel={`${MIME_EXT[summary.format].toUpperCase()} result`}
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
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive" data-testid="batch-convert-error">
          {error}
        </p>
      )}

      <PrivacyStrip detail="Files are read, decoded and re-encoded in this tab — nothing is uploaded. Only the format, quality and JPEG background choice persist in this browser (sow-batch-convert-settings-v1); your images never do." />
    </div>
  )
}
