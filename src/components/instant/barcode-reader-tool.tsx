'use client'

// Barcode Reader — pull codes out of images, entirely in this tab.
//
// Two decode engines, stated honestly:
//  · Engine A (always available): jsQR, the bundled pure-JS QR decoder, lazy
//    imported on first decode. Each image is drawn to an offscreen canvas
//    with its long edge capped at 1600 px, the RGBA pixels are handed to
//    jsQR, and when nothing is found the image is drawn again at 2x of that
//    capped base (upscale-retry, switchable) to rescue small or soft codes.
//  · Engine B (conditional): the browser's native BarcodeDetector, which can
//    also read EAN/UPC, Code 128, Code 39, Data Matrix, Aztec and PDF417.
//    It is feature-detected after mount ('BarcodeDetector' in window) —
//    several browsers do not ship it, and some of those that do reject the
//    formats option, so both the constructor and every detect() call sit in
//    try/catch. When it is absent the availability card says plainly that
//    QR is the only symbology that decodes on this page. No pretending.
//
// When both engines are available they both run and the findings are merged
// per file: the same payload found by both collapses to one row labeled with
// the engine that names the symbology most specifically. QR payloads get a
// smart-parse line that names what the text looks like (URL, Wi-Fi join,
// vCard, email, phone, geo) — and nothing ever opens automatically.
//
// The sample QR is drawn in-tab with the installed qrcode package and fed
// through the exact same decode path as a dropped file, so it lands in the
// results table like any other image. Images never leave the device;
// settings persist under sow-barcode-reader-settings-v1.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ClipboardPaste, Copy, Loader2, ScanLine, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const MAX_FILES = 20
// Long-edge cap for the base decode pass; the upscale retry draws at up to
// twice this. Bounding the canvas keeps the decode fast and the memory use
// predictable (a 3200 x 3200 RGBA buffer is ~40 MB for the worst case).
const BASE_LONG_EDGE = 1600
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|bmp)$/i

const SAMPLE_QR_TEXT = 'https://example.com/shareonweb/barcode-reader-sample'

// Minimal typings for the (still non-standard) BarcodeDetector API — the
// same shape qr-scan-panel.tsx uses.
interface DetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue: string; format: string }>>
}
type DetectorCtor = new (options?: { formats?: string[] }) => DetectorLike

// The symbologies requested from the native detector. Browsers that do not
// know a format still accept the list; browsers that reject the whole option
// are caught by the constructor try/catch below.
const DETECTOR_FORMATS = [
  'qr_code',
  'ean_13',
  'ean_8',
  'code_128',
  'code_39',
  'upc_a',
  'upc_e',
  'data_matrix',
  'aztec',
  'pdf417',
]

// Lazy, once-per-page loaders. Both engines ride in their own chunks and are
// never touched during SSR.
let detectorPromise: Promise<DetectorLike | null> | null = null

async function getDetector(): Promise<DetectorLike | null> {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector
      if (!ctor) return null
      try {
        return new ctor({ formats: DETECTOR_FORMATS })
      } catch {
        try {
          // Some browsers ship the class but reject the formats option.
          return new ctor()
        } catch {
          return null
        }
      }
    })()
  }
  return detectorPromise
}

let jsqrPromise: Promise<typeof import('jsqr')['default']> | null = null

async function getJsqr() {
  if (!jsqrPromise) {
    jsqrPromise = import('jsqr').then((m) => m.default)
  }
  return jsqrPromise
}

// ------------------------------------------------------------- decode types --

interface DecodedCode {
  text: string
  /** BarcodeDetector format key ('qr_code', 'ean_13', …). */
  formatKey: string
  engine: 'jsQR' | 'BarcodeDetector'
}

interface DecodeOutcome {
  status: 'done' | 'error'
  codes: DecodedCode[]
  error?: string
  notes: string[]
}

interface Entry {
  id: string
  file: File
  name: string
  size: number
  /** 'unknown' rows are refused up front with the reason instead of decoded. */
  kind: 'image' | 'unknown'
  status: 'working' | 'done' | 'error'
  codes: DecodedCode[]
  error?: string
  notes: string[]
}

// Symbology names in words — no raw format keys reach the table.
const FORMAT_NAMES: Record<string, string> = {
  qr_code: 'QR Code',
  ean_13: 'EAN-13',
  ean_8: 'EAN-8',
  code_128: 'Code 128',
  code_39: 'Code 39',
  upc_a: 'UPC-A',
  upc_e: 'UPC-E',
  data_matrix: 'Data Matrix',
  aztec: 'Aztec',
  pdf417: 'PDF417',
}

/** Merge a finding into the per-file list. The same payload found twice
 *  collapses to one row; the native detector's row wins because it names the
 *  symbology, while jsQR only ever speaks QR. */
function pushCode(out: DecodedCode[], code: DecodedCode) {
  const i = out.findIndex((c) => c.text === code.text)
  if (i === -1) {
    out.push(code)
    return
  }
  if (code.engine === 'BarcodeDetector') out[i] = code
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      if (img.naturalWidth < 1 || img.naturalHeight < 1) {
        reject(new Error('The image reports zero pixels — it may be corrupt.'))
      } else {
        resolve(img)
      }
    }
    img.onerror = () => reject(new Error('The browser could not decode this image (unsupported or corrupt file).'))
    img.src = url
  })
}

/** Draw the image so its long edge is exactly `longEdge` px (may exceed the
 *  original size — that is what the 2x retry pass wants). */
function drawScaled(img: HTMLImageElement, longEdge: number): HTMLCanvasElement {
  const ratio = longEdge / Math.max(img.naturalWidth, img.naturalHeight)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
  canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas
}

// One decode pass over a canvas: jsQR always, the native detector when one
// exists. Detector failures are honest notes on the file row, never silent.
async function decodeCanvas(out: DecodedCode[], canvas: HTMLCanvasElement, detector: DetectorLike | null, notes: string[], label: string) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (ctx) {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const jsqr = await getJsqr()
    const hit = jsqr(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' })
    if (hit?.data) pushCode(out, { text: hit.data, formatKey: 'qr_code', engine: 'jsQR' })
  }
  if (detector) {
    try {
      const hits = await detector.detect(canvas)
      for (const h of hits) {
        if (h.rawValue) pushCode(out, { text: h.rawValue, formatKey: h.format, engine: 'BarcodeDetector' })
      }
    } catch (err) {
      notes.push(`BarcodeDetector failed on the ${label} pass: ${err instanceof Error ? err.message : 'unknown error'}`)
    }
  }
}

async function decodeImage(file: File, preferNative: boolean, upscaleRetry: boolean): Promise<DecodeOutcome> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const notes: string[] = []
    const codes: DecodedCode[] = []
    const detector = preferNative ? await getDetector() : null

    const longEdge = Math.max(img.naturalWidth, img.naturalHeight)
    const baseEdge = Math.min(longEdge, BASE_LONG_EDGE)
    const base = drawScaled(img, baseEdge)
    await decodeCanvas(codes, base, detector, notes, 'full size')

    if (codes.length === 0 && upscaleRetry) {
      const edge = Math.min(baseEdge * 2, BASE_LONG_EDGE * 2)
      const upscaled = drawScaled(img, edge)
      if (upscaled.width !== base.width || upscaled.height !== base.height) {
        await decodeCanvas(codes, upscaled, detector, notes, '2x upscale')
      }
    }

    if (codes.length === 0) {
      return {
        status: 'error',
        codes: [],
        notes: [
          ...notes,
          `No code found — tried at ${base.width} x ${base.height} px${upscaleRetry ? ' and again at 2x' : ''}. QR always decodes here; other symbologies need the native BarcodeDetector.`,
        ],
        error: 'No code found in this image.',
      }
    }
    return { status: 'done', codes, notes }
  } catch (err) {
    return {
      status: 'error',
      codes: [],
      notes: [],
      error: err instanceof Error ? err.message : 'The image could not be decoded.',
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}

// ------------------------------------------------------------ smart parsing --

/** Name what a QR payload looks like. Detection is prefix-based and honest —
 *  it names the guess, it never follows the content. */
function describePayload(text: string): string {
  const t = text.trim()
  if (/^https?:\/\//i.test(t)) return 'Looks like a URL — shown as text, never opened automatically.'
  if (/^www\./i.test(t)) return 'Looks like a web address — shown as text, never opened automatically.'
  if (/^WIFI:/i.test(t)) return 'Looks like a Wi-Fi join payload — the network name and password are inside this text.'
  if (/^BEGIN:VCARD/i.test(t)) return 'Looks like a vCard contact card.'
  if (/^mailto:/i.test(t)) return 'Looks like an email address (mailto:).'
  if (/^tel:/i.test(t)) return 'Looks like a phone number (tel:).'
  if (/^geo:/i.test(t)) return 'Looks like a geo location (geo: latitude, longitude).'
  return 'Plain text.'
}

// --------------------------------------------------------------- settings ----

interface BarcodeReaderSettings {
  preferNative: boolean
  upscaleRetry: boolean
}

const DEFAULTS: BarcodeReaderSettings = {
  preferNative: true,
  upscaleRetry: true,
}

// ---------------------------------------------------------------- component --

export function BarcodeReaderTool() {
  // Settings memory (sow-barcode-reader-settings-v1): the two engine
  // toggles. Images and their decoded contents never touch storage.
  const [settings, set] = useToolSettings<BarcodeReaderSettings>('barcode-reader', DEFAULTS)

  const [entries, setEntries] = useState<Entry[]>([])
  const [nativeAvailable, setNativeAvailable] = useState<boolean | null>(null)
  const [clipboardReadSupported, setClipboardReadSupported] = useState(false)
  const [sampleBusy, setSampleBusy] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const idRef = useRef(0)

  // Deferred probes: these pages are server-rendered, so feature checks run
  // after mount (the house pattern) instead of during render.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setNativeAvailable('BarcodeDetector' in window)
      setClipboardReadSupported(
        typeof navigator !== 'undefined' && !!navigator.clipboard && typeof navigator.clipboard.read === 'function',
      )
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const addFiles = useCallback((files: File[]) => {
    setEntries((prev) => {
      const room = MAX_FILES - prev.length
      if (room <= 0) {
        toast.error(`Up to ${MAX_FILES} images per run — nothing added.`)
        return prev
      }
      if (files.length > room) toast.error(`Up to ${MAX_FILES} images per run — ${files.length - room} file(s) not added.`)
      const next = files.slice(0, room).map((file) => {
        const isImage = file.type.startsWith('image/') || IMAGE_EXT_RE.test(file.name)
        return {
          id: `f${++idRef.current}`,
          file,
          name: file.name || 'pasted image',
          size: file.size,
          kind: (isImage ? 'image' : 'unknown') as Entry['kind'],
          status: 'working' as const,
          codes: [],
          notes: [],
        }
      })
      return [...prev, ...next]
    })
  }, [])

  // Sequential decode loop. Patching an entry re-runs this effect; the run
  // token lets the older loop stand down so exactly one file decodes at a
  // time and switching settings or removing files mid-run never mixes runs.
  const runIdRef = useRef(0)
  useEffect(() => {
    const pending = entries.filter((e) => e.status === 'working')
    if (!pending.length) return
    const token = ++runIdRef.current
    let cancelled = false
    void (async () => {
      for (const entry of pending) {
        if (cancelled || runIdRef.current !== token) return
        const outcome =
          entry.kind === 'unknown'
            ? {
                status: 'error' as const,
                codes: [],
                notes: [],
                error: 'Not an image this page can decode — drop png, jpg, webp or bmp files.',
              }
            : await decodeImage(entry.file, settings.preferNative, settings.upscaleRetry)
        if (cancelled || runIdRef.current !== token) return
        setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, ...outcome } : e)))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [entries, settings.preferNative, settings.upscaleRetry])

  // Re-decode everything when an engine toggle flips: the previous verdicts
  // were produced under the old settings, so they are stale by definition.
  const decodeEpochRef = useRef('')
  useEffect(() => {
    const epoch = `${settings.preferNative}|${settings.upscaleRetry}`
    if (decodeEpochRef.current === '') {
      decodeEpochRef.current = epoch
      return
    }
    if (decodeEpochRef.current === epoch) return
    decodeEpochRef.current = epoch
    setEntries((prev) =>
      prev.map((e) => (e.status === 'working' ? e : { ...e, status: 'working', codes: [], notes: [], error: undefined })),
    )
  }, [settings.preferNative, settings.upscaleRetry])

  function removeEntry(id: string) {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  function clearAll() {
    setEntries([])
  }

  async function copyCode(code: DecodedCode, id: string) {
    try {
      await navigator.clipboard.writeText(code.text)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId(null), 1600)
    } catch {
      toast.error('Copy failed — select the text and copy it manually.')
    }
  }

  // Sample: a QR code drawn in-tab by the installed qrcode package, on a
  // 200 px canvas with a 4-module quiet zone, wrapped in a real File and fed
  // through addFiles — the identical path a dropped image takes.
  async function makeSample() {
    setSampleBusy(true)
    try {
      const canvas = document.createElement('canvas')
      const { default: QRLib } = await import('qrcode')
      await QRLib.toCanvas(canvas, SAMPLE_QR_TEXT, { width: 200, margin: 4 })
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('canvas export failed')
      addFiles([new File([blob], 'sample-qr.png', { type: 'image/png' })])
    } catch {
      toast.error('Could not draw the sample in this tab — try again.')
    } finally {
      setSampleBusy(false)
    }
  }

  // Paste images: Ctrl+V lands here through the window paste event; the
  // explicit button uses the clipboard-reading API when the browser has one.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files: File[] = []
      for (const item of Array.from(e.clipboardData?.items ?? [])) {
        if (item.kind === 'file') {
          const f = item.getAsFile()
          if (f && (f.type.startsWith('image/') || IMAGE_EXT_RE.test(f.name))) files.push(f)
        }
      }
      if (files.length) {
        e.preventDefault()
        addFiles(files)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [addFiles])

  async function pasteFromClipboard() {
    try {
      const items = await navigator.clipboard.read()
      const files: File[] = []
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith('image/'))
        if (!type) continue
        const blob = await item.getType(type)
        const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'png'
        files.push(new File([blob], `pasted-image.${ext}`, { type }))
      }
      if (files.length) addFiles(files)
      else toast.error('The clipboard holds no image — copy one first.')
    } catch {
      toast.error('Clipboard blocked — press Ctrl+V instead.')
    }
  }

  const toggles: Array<{ id: string; label: string; hint: string; value: boolean; set: (v: boolean) => void }> = [
    {
      id: 'barcode-reader-prefer-native',
      label: 'Use the native BarcodeDetector when present',
      hint: 'Adds EAN, UPC, Code 128, Code 39, Data Matrix, Aztec and PDF417 in browsers that ship the API.',
      value: settings.preferNative,
      set: (v) => set({ preferNative: v }),
    },
    {
      id: 'barcode-reader-upscale',
      label: 'Retry once at 2x when nothing is found',
      hint: 'Redraws the image at twice the capped size to rescue small or soft codes.',
      value: settings.upscaleRetry,
      set: (v) => set({ upscaleRetry: v }),
    },
  ]

  const doneCount = entries.filter((e) => e.status === 'done').length
  const codeCount = entries.reduce((n, e) => n + e.codes.length, 0)

  return (
    <div className="space-y-4">
      {/* engine availability — stated plainly, never invented */}
      <div className="rounded-xl border bg-card p-4" data-testid="barcode-reader-engine">
        {nativeAvailable === null ? (
          <p className="text-sm text-muted-foreground">Checking what this browser can decode…</p>
        ) : nativeAvailable ? (
          <p className="text-sm">
            <span className="font-semibold">Native BarcodeDetector present.</span>{' '}
            <span className="text-muted-foreground">
              QR plus EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Data Matrix, Aztec and PDF417 decode in this
              browser.
            </span>
          </p>
        ) : (
          <p className="text-sm">
            <span className="font-semibold">QR codes decode in every browser here.</span>{' '}
            <span className="text-muted-foreground">
              This browser does not ship BarcodeDetector, so the other symbologies cannot be decoded on this page — no
              pretending. Every QR still decodes with the bundled jsQR engine.
            </span>
          </p>
        )}
        {nativeAvailable && !settings.preferNative && (
          <p className="mt-1.5 text-sm text-muted-foreground">
            The native detector is present but switched off — only the built-in QR engine runs.
          </p>
        )}
      </div>

      {/* input */}
      <div data-testid="barcode-reader-drop">
        <DropZone
          onFiles={addFiles}
          accept=".png,.jpg,.jpeg,.webp,.bmp"
          title="Drop up to 20 images with barcodes or QR codes"
          hint="png, jpg, webp, bmp · decoded in this tab, nothing uploads"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-[44px]"
          onClick={pasteFromClipboard}
          disabled={!clipboardReadSupported}
          title={clipboardReadSupported ? undefined : 'This browser cannot read images from the clipboard programmatically'}
          aria-label="Paste images from clipboard"
        >
          <ClipboardPaste className="size-3.5" aria-hidden="true" /> Paste images
        </Button>
        {!clipboardReadSupported && (
          <span className="sr-only">Clipboard image reading is not supported here — press Ctrl+V to paste.</span>
        )}
        <span className="text-xs text-muted-foreground">Ctrl+V pastes a copied image too.</span>
        <div className="ml-auto flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="barcode-reader-sample"
            onClick={makeSample}
            disabled={sampleBusy}
          >
            {sampleBusy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <ScanLine className="size-3.5" aria-hidden="true" />}
            {sampleBusy ? 'Drawing sample…' : 'Try a sample QR'}
          </Button>
          {entries.length > 0 && (
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={clearAll}>
              Clear all
            </Button>
          )}
        </div>
      </div>

      {/* engine toggles */}
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Decoding</h2>
        <div className="mt-2.5 space-y-2.5">
          {toggles.map((t) => (
            <div key={t.id} className="flex items-start gap-2.5">
              <Switch
                id={t.id}
                data-testid={t.id}
                checked={t.value}
                onCheckedChange={t.set}
                aria-label={t.label}
                className="mt-0.5"
              />
              <div>
                <Label htmlFor={t.id} className="text-sm font-normal">
                  {t.label}
                </Label>
                <p className="text-xs text-muted-foreground">{t.hint}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* results */}
      <div data-testid="barcode-reader-results">
        {entries.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-muted/30 p-6 text-center text-sm text-muted-foreground">
            Decoded codes appear here — one row per image, every finding labeled with its symbology and engine.
          </p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
              {doneCount}/{entries.length} image{entries.length === 1 ? '' : 's'} decoded · {codeCount} code
              {codeCount === 1 ? '' : 's'} found
            </p>
            <ul className="divide-y overflow-y-auto rounded-xl border bg-card [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
              {entries.map((e) => (
                <li key={e.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 break-all text-sm font-medium">{e.name}</span>
                    <span className="text-xs text-muted-foreground">{formatBytes(e.size)}</span>
                    {e.status === 'working' && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Loader2 className="size-3 animate-spin" aria-hidden="true" /> decoding
                      </span>
                    )}
                    {e.status === 'done' && (
                      <span className="rounded-full border px-2 py-0.5 text-xs font-medium">
                        {e.codes.length} code{e.codes.length === 1 ? '' : 's'}
                      </span>
                    )}
                    {e.status === 'error' && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                        <TriangleAlert className="size-3" aria-hidden="true" /> not decoded
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="ml-auto size-8 shrink-0 text-muted-foreground"
                      aria-label={`Remove ${e.name}`}
                      onClick={() => removeEntry(e.id)}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  </div>

                  {e.error && <p className="mt-2 text-sm text-destructive">{e.error}</p>}

                  {e.codes.length > 0 && (
                    <ul className="mt-3 space-y-3">
                      {e.codes.map((code, ci) => {
                        const cid = `${e.id}-c${ci}`
                        return (
                          <li key={cid} className="rounded-lg border bg-background p-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-semibold">
                                {FORMAT_NAMES[code.formatKey] ?? code.formatKey}
                              </span>
                              <span className="text-xs text-muted-foreground">via {code.engine}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="ml-auto min-h-[44px] px-2"
                                onClick={() => copyCode(code, cid)}
                                aria-label={`Copy decoded text from ${e.name}`}
                              >
                                {copiedId === cid ? (
                                  <Check className="size-3.5 text-primary" aria-hidden="true" />
                                ) : (
                                  <Copy className="size-3.5" aria-hidden="true" />
                                )}
                                {copiedId === cid ? 'Copied' : 'Copy'}
                              </Button>
                            </div>
                            <p className="mt-1.5 max-h-40 overflow-y-auto whitespace-pre-wrap break-all font-mono text-sm leading-relaxed [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
                              {code.text}
                            </p>
                            {code.formatKey === 'qr_code' && (
                              <p className="mt-1.5 text-xs text-muted-foreground">{describePayload(code.text)}</p>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}

                  {e.notes.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {e.notes.map((note, i) => (
                        <li key={i} className="text-xs text-muted-foreground">
                          {note}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Links and phone numbers are shown as text only — nothing is opened, dialed or joined automatically. Copy
              out what you trust.
            </p>
          </div>
        )}
      </div>

      <PrivacyStrip detail="Images are decoded in this tab — the Canvas API draws them, the bundled jsQR engine and your browser's own BarcodeDetector (when present) read the pixels, and nothing is uploaded anywhere. The engine toggles persist in this browser (sow-barcode-reader-settings-v1); the images and the decoded text never touch storage." />
    </div>
  )
}
