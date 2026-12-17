'use client'

// Document Scanner — camera-first page capture, warped and packed into a PDF
// without leaving this tab.
//
// The pipeline, stated honestly at every step:
//   1. Capture: live camera (rear lens first) or a photo picked from disk.
//   2. Page corners: a lightweight detector in scanner-kit (160px grayscale,
//      Sobel, row/column edge accumulation) proposes a quad and scores its
//      confidence. Below threshold it says so plainly and starts the corners
//      at a safe 8% inset for you to drag — it never fakes edges.
//   3. Warp: a true 4-point homography straightens the quad.
//   4. Contrast: percentile auto-levels (one luminance curve, no color cast),
//      blended by a 0–100 slider (100 = the full stretch, the default).
//   5. Pages: capture more, reorder, delete; then pdf-lib assembles one page
//      per scan at the page's own pixel size.
//
// Camera hygiene: tracks stop on unmount, on capture (a frame is all this
// tool needs), and on switching to the photo-file path. A denied permission
// is reported with role="alert" and the pick-file fallback offered inline.
// Control settings persist under sow-document-scanner-settings-v1; the feed,
// the pages and the PDF never do.

import { clearContinueFile, setContinueFile } from '@/lib/continue-file'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CameraOff,
  FileDown,
  FilePlus2,
  Image as ImageIcon,
  ScanLine,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  DropZone,
  PrivacyStrip,
  downloadBlob,
  formatBytes,
} from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { pdfToBlob } from '@/lib/pdf-loader'
import { autoLevels, detectDocumentQuad, warpQuad } from '@/lib/scanner-kit'
import { toast } from 'sonner'
import { peekIncoming, subscribeIncoming, takeIncoming } from '@/lib/incoming-file'
import type { Quad } from '@/lib/scanner-kit'

// ----------------------------------------------------------- constants ----

/** Longest-edge cap for captures and picked photos — canvas work happens in
 *  this tab's memory, so frames above it are downscaled once at intake. */
const MAX_EDGE = 2400
/** The honest detector's working size — fast, and enough for line proposals. */
const DETECT_DOWNSCALE = 160
/** Above this the detector's proposal is offered as the corners; below it the
 *  tool discloses the miss and starts from the safe inset. */
const DETECT_CONFIDENT = 0.55

interface Pct {
  x: number
  y: number
}
/** Corner quad in percent of the frame, TL / TR / BR / BL order. */
type QuadPct = [Pct, Pct, Pct, Pct]

const DEFAULT_QUAD: QuadPct = [
  { x: 8, y: 8 },
  { x: 92, y: 8 },
  { x: 92, y: 92 },
  { x: 8, y: 92 },
]

const CORNER_KEYS: Array<'tl' | 'tr' | 'br' | 'bl'> = ['tl', 'tr', 'br', 'bl']

interface ScannerSettings {
  contrast: number
  autoDetect: boolean
}

// Callers must pass a module-scope constant as defaults (the hook's identity
// requirement) — never an inline object literal.
const SETTINGS_DEFAULTS: ScannerSettings = { contrast: 100, autoDetect: true }

interface Pending {
  canvas: HTMLCanvasElement
  w: number
  h: number
  rawUrl: string
  quad: QuadPct
  detectNote: string
}

interface Preview {
  url: string
  blob: Blob
  w: number
  h: number
}

interface ScanPage {
  id: number
  url: string
  blob: Blob
  w: number
  h: number
}

interface PdfResult {
  url: string
  blob: Blob
  count: number
}

const isImageFile = (f: File): boolean =>
  f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('encode-failed'))),
      type,
      quality,
    )
  })
}

/** Run the lightweight detector on a downscaled copy; the proposal comes back
 *  in percent of the source frame so it renders on any preview size. */
function detectQuadPct(src: HTMLCanvasElement): { quad: QuadPct | null; confidence: number } {
  const scale = Math.min(1, DETECT_DOWNSCALE / Math.max(src.width, src.height))
  const w = Math.max(1, Math.round(src.width * scale))
  const h = Math.max(1, Math.round(src.height * scale))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) return { quad: null, confidence: 0 }
  ctx.drawImage(src, 0, 0, w, h)
  const det = detectDocumentQuad(ctx.getImageData(0, 0, w, h))
  if (!det.quad) return { quad: null, confidence: det.confidence }
  const quad = det.quad.map(
    (p) => ({ x: (p.x / w) * 100, y: (p.y / h) * 100 }),
  ) as QuadPct
  return { quad, confidence: det.confidence }
}

export function DocumentScannerTool() {
  // ------------------------------------------------------------ settings ----
  const [settings, setSettings] = useToolSettings<ScannerSettings>('document-scanner', SETTINGS_DEFAULTS)

  // --------------------------------------------------------------- state ----
  const [mode, setMode] = useState<'camera' | 'file'>('camera')
  const [pending, setPending] = useState<Pending | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [pages, setPages] = useState<ScanPage[]>([])

  // Q3 cross-device continue: the first scanned page rides the
  // "Continue on your phone" handoff (a Drop room); cleared on unmount.
  useEffect(() => {
    if (pages[0]) setContinueFile(new File([pages[0].blob], 'scanned-page-1.png', { type: 'image/png' }))
    else clearContinueFile()
  }, [pages])
  useEffect(() => () => clearContinueFile(), [])
  const [error, setError] = useState<string | null>(null)
  const [pdf, setPdf] = useState<PdfResult | null>(null)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [building, setBuilding] = useState(false)

  // -------------------------------------------------------------- camera ----
  const [camState, setCamState] = useState<'idle' | 'starting' | 'live' | 'error'>('idle')
  const [camError, setCamError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const aliveRef = useRef(true)
  useEffect(() => {
    // StrictMode's simulated unmount runs this cleanup once between the two
    // real mounts — reset on every mount, or the dev double-mount would
    // leave alive=false forever and every async continuation would bail.
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCamState('idle')
  }, [])

  const startCamera = useCallback(async () => {
    stopCamera() // never accumulate streams: stop a previous attempt first
    setCamState('starting')
    setCamError(null)
    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      streamRef.current = stream
      const video = videoRef.current
      if (video) {
        video.srcObject = stream
        await video.play().catch(() => undefined)
      }
      setCamState('live')
    } catch (err) {
      if (stream) {
        if (streamRef.current === stream) streamRef.current = null
        stream.getTracks().forEach((t) => t.stop())
      }
      const name = (err as { name?: string })?.name ?? ''
      setCamState('error')
      setCamError(
        name === 'NotAllowedError'
          ? 'Camera permission was refused. Allow it in the browser\u2019s address-bar menu and press Start again, or use a photo below instead.'
          : name === 'NotFoundError'
            ? 'No camera was found on this device. You can still scan a page from a photo; use the Photo file option below.'
            : `The camera could not start (${name || 'unknown error'}). Close other apps using it and try again, or use a photo instead.`,
      )
    }
  }, [stopCamera])

  useEffect(() => stopCamera, [stopCamera]) // unmount cleanup

  // ------------------------------------------------------------- capture ----
  const beginAdjust = useCallback(
    (canvas: HTMLCanvasElement, w: number, h: number) => {
      setError(null)
      void canvasToBlob(canvas, 'image/jpeg', 0.92).then((blob) => {
        if (!aliveRef.current) return
        const rawUrl = URL.createObjectURL(blob)
        let quad = DEFAULT_QUAD
        let note = 'Auto-detect is off in Settings; corners start at a safe inset. Drag them onto the page.'
        if (settings.autoDetect) {
          const det = detectQuadPct(canvas)
          const pct = Math.round(det.confidence * 100)
          if (det.quad && det.confidence >= DETECT_CONFIDENT) {
            quad = det.quad
            note = `Edges detected (${pct}% confidence); still check each corner before using the page.`
          } else if (det.quad) {
            note = `Edges not detected confidently (${pct}%); corners start at a safe inset. Drag them onto the page.`
          } else {
            note = 'No page edges found in the frame; corners start at a safe inset. Drag them onto the page.'
          }
        }
        setPending((prev) => {
          if (prev) URL.revokeObjectURL(prev.rawUrl)
          return { canvas, w, h, rawUrl, quad, detectNote: note }
        })
      })
    },
    [settings.autoDetect],
  )

  const captureFrame = useCallback(() => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const scale = Math.min(1, MAX_EDGE / Math.max(video.videoWidth, video.videoHeight))
    const w = Math.max(1, Math.round(video.videoWidth * scale))
    const h = Math.max(1, Math.round(video.videoHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setError('Canvas is unavailable in this browser.')
      return
    }
    ctx.drawImage(video, 0, 0, w, h)
    // A frame is all this tool needs — release the camera immediately.
    stopCamera()
    beginAdjust(canvas, w, h)
  }, [beginAdjust, stopCamera])

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files.find(isImageFile)
      if (!file) {
        setError('That file is not an image this tool can read; drop a PNG, JPEG or WebP photo of the page.')
        return
      }
      if (files.length > 1) setError('This tool scans one page at a time; only the first image was used.')
      stopCamera()
      ;(async () => {
        let bitmap: ImageBitmap
        try {
          bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
        } catch {
          setError('This browser could not decode that image.')
          return
        }
        const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
        const w = Math.max(1, Math.round(bitmap.width * scale))
        const h = Math.max(1, Math.round(bitmap.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          bitmap.close()
          setError('Canvas is unavailable in this browser.')
          return
        }
        ctx.drawImage(bitmap, 0, 0, w, h)
        bitmap.close()
        beginAdjust(canvas, w, h)
      })()
    },
    [beginAdjust, stopCamera],
  )
  // Q3 share/launch adoption: a file that arrived from outside the app
  // (OS share target, PWA "Open with") is adopted on mount and on every
  // mailbox change, through the SAME handleFiles path the picker uses —
  // every guard inside applies unchanged.
  useEffect(() => {
    const adopt = () => {
      const incoming = peekIncoming()
      if (!incoming?.files?.length) return
      const shared = takeIncoming()?.files ?? []
      if (!shared.length) return
      queueMicrotask(() => {
        void handleFiles(shared)
        toast.info('1 file opened from your share')
      })
    }
    adopt()
    return subscribeIncoming(adopt)
  }, [handleFiles])

  // ---------------------------------------------- warp + enhance preview ----
  const previewRunRef = useRef(0)

  const buildPreview = useCallback(async (p: Pending, contrast: number) => {
    const run = ++previewRunRef.current
    setPreviewBusy(true)
    try {
      const srcQuad = p.quad.map(
        (pt) => ({ x: (pt.x / 100) * p.w, y: (pt.y / 100) * p.h }),
      ) as Quad
      const warped = warpQuad(p.canvas, srcQuad, { maxEdge: MAX_EDGE })
      const ctx = warped.getContext('2d')
      if (!ctx) throw new Error('canvas-unavailable')
      const img = ctx.getImageData(0, 0, warped.width, warped.height)
      autoLevels(img, {
        blackPercentile: 0.01,
        whitePercentile: 0.99,
        strength: contrast / 100,
      })
      ctx.putImageData(img, 0, 0)
      const blob = await canvasToBlob(warped, 'image/jpeg', 0.92)
      if (previewRunRef.current !== run || !aliveRef.current) return
      const url = URL.createObjectURL(blob)
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { url, blob, w: warped.width, h: warped.height }
      })
    } catch {
      if (previewRunRef.current === run) setError('This page could not be warped in this browser; drag the corners and try again.')
    } finally {
      if (previewRunRef.current === run) setPreviewBusy(false)
    }
  }, [])

  // Debounced rebuild whenever the capture, the corners or the contrast move.
  useEffect(() => {
    if (!pending) return
    const t = window.setTimeout(() => void buildPreview(pending, settings.contrast), 220)
    return () => window.clearTimeout(t)
  }, [pending, settings.contrast, buildPreview])

  const redetect = useCallback(() => {
    setPending((prev) => {
      if (!prev) return prev
      const det = detectQuadPct(prev.canvas)
      const pct = Math.round(det.confidence * 100)
      const note =
        det.quad && det.confidence >= DETECT_CONFIDENT
          ? `Edges detected (${pct}% confidence); still check each corner before using the page.`
          : `Edges not detected confidently (${pct}%); drag the corners onto the page.`
      return { ...prev, quad: det.quad ?? DEFAULT_QUAD, detectNote: note }
    })
  }, [])

  // ---------------------------------------------------- corner dragging ----
  const overlayRef = useRef<HTMLDivElement>(null)
  const dragIdxRef = useRef<number | null>(null)

  const cornerPointerMove = (e: React.PointerEvent) => {
    const idx = dragIdxRef.current
    if (idx === null || !pending) return
    const rect = overlayRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100))
    setPending((p) => (p ? { ...p, quad: p.quad.map((pt, i) => (i === idx ? { x, y } : pt)) as QuadPct } : p))
  }

  const cornerPointerEnd = (e: React.PointerEvent) => {
    if (dragIdxRef.current === null) return
    dragIdxRef.current = null
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  // Keyboard path for the corner handles: arrow keys nudge the focused
  // corner in the same 0-100 percent space the pointer drag writes
  // (1% of the frame per press, Shift = 5%).
  const nudgeCorner = (idx: number, dx: number, dy: number) => {
    setPending((p) => {
      if (!p) return p
      const pt = p.quad[idx]
      const x = Math.min(100, Math.max(0, pt.x + dx))
      const y = Math.min(100, Math.max(0, pt.y + dy))
      return { ...p, quad: p.quad.map((q, qi) => (qi === idx ? { x, y } : q)) as QuadPct }
    })
  }

  const cornerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const step = e.shiftKey ? 5 : 1
    const d =
      e.key === 'ArrowLeft' ? [-step, 0]
      : e.key === 'ArrowRight' ? [step, 0]
      : e.key === 'ArrowUp' ? [0, -step]
      : e.key === 'ArrowDown' ? [0, step]
      : null
    if (d) {
      e.preventDefault()
      nudgeCorner(idx, d[0], d[1])
    }
  }

  // ------------------------------------------------------------ pages ----
  const usePage = () => {
    if (!preview) return
    // Ownership of the URL transfers to the page — do not revoke it here.
    setPages((ps) => [...ps, { id: Date.now(), url: preview.url, blob: preview.blob, w: preview.w, h: preview.h }])
    setPreview(null)
    setPending((prev) => {
      if (prev) URL.revokeObjectURL(prev.rawUrl)
      return null
    })
  }

  const discardCapture = () => {
    if (preview) URL.revokeObjectURL(preview.url)
    setPreview(null)
    if (pending) URL.revokeObjectURL(pending.rawUrl)
    setPending(null)
  }

  const movePage = (idx: number, dir: -1 | 1) => {
    setPages((ps) => {
      const next = [...ps]
      const to = idx + dir
      if (to < 0 || to >= next.length) return ps
      const tmp = next[idx]
      next[idx] = next[to]
      next[to] = tmp
      return next
    })
  }

  const deletePage = (id: number) => {
    const page = pages.find((p) => p.id === id)
    if (page) URL.revokeObjectURL(page.url)
    setPages(pages.filter((p) => p.id !== id))
  }

  const clearPages = () => {
    for (const p of pages) URL.revokeObjectURL(p.url)
    setPages([])
    if (pdf) {
      URL.revokeObjectURL(pdf.url)
      setPdf(null)
    }
  }

  // ------------------------------------------------------------- pdf ----
  const buildPdf = useCallback(async () => {
    if (pages.length === 0) return
    setBuilding(true)
    setPdfError(null)
    try {
      const { PDFDocument } = await import('pdf-lib')
      const doc = await PDFDocument.create()
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i]
        const img = await doc.embedJpg(new Uint8Array(await page.blob.arrayBuffer()))
        const out = doc.addPage([img.width, img.height])
        out.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height })
      }
      const bytes = await doc.save()
      const blob = pdfToBlob(bytes)
      const url = URL.createObjectURL(blob)
      setPdf((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { url, blob, count: pages.length }
      })
    } catch {
      setPdfError('The PDF could not be assembled in this browser; try again.')
    } finally {
      setBuilding(false)
    }
  }, [pages])

  const downloadPdf = useCallback(() => {
    if (pdf) downloadBlob(pdf.blob, 'document-scan.pdf')
  }, [pdf])

  // Unmount: stop the camera and release every object URL this tool minted.
  const urlsRef = useRef({ pending, preview, pages, pdf })
  urlsRef.current = { pending, preview, pages, pdf }
  useEffect(
    () => () => {
      const s = urlsRef.current
      if (s.pending) URL.revokeObjectURL(s.pending.rawUrl)
      if (s.preview) URL.revokeObjectURL(s.preview.url)
      for (const p of s.pages) URL.revokeObjectURL(p.url)
      if (s.pdf) URL.revokeObjectURL(s.pdf.url)
    },
    [],
  )

  const quadPath = pending
    ? pending.quad.map((p) => `${p.x},${p.y}`).join(' ')
    : ''

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Runs on this device: the camera feed, the corner detection, the warp and the PDF never leave this tab.
      </p>

      {!pending && (
        <>
          {/* source switch — pressed-state group, same honest pattern as the QR scan panel */}
          <div className="flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Capture source">
            {([['camera', 'Camera'], ['file', 'Photo file']] as const).map(([m, label]) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m)
                  if (m === 'file') stopCamera() // camera hygiene on the pick-file path
                }}
                className={
                  mode === m
                    ? 'flex min-h-[44px] items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'flex min-h-[44px] items-center rounded-full px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'camera' ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-xl border bg-black/80" data-testid="document-scanner-camera">
                <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" aria-label="Camera preview" />
                {camState !== 'live' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 px-6 text-center">
                    <Camera className="size-6 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm text-muted-foreground">
                      {camState === 'starting' ? 'Starting the camera…' : (camError ?? 'Frame the page so all four corners are visible.')}
                    </p>
                    <Button type="button" size="sm" className="min-h-[44px]" onClick={startCamera}>
                      <Camera className="size-4" aria-hidden="true" /> Start camera
                    </Button>
                  </div>
                )}
              </div>
              {camError && (
                <p role="alert" className="text-sm text-destructive">
                  {camError}{' '}
                  <button
                    type="button"
                    className="font-medium underline underline-offset-2"
                    onClick={() => setMode('file')}
                  >
                    Use a photo instead
                  </button>
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" className="min-h-[44px]" onClick={captureFrame} disabled={camState !== 'live'} data-testid="document-scanner-capture">
                  <ScanLine className="size-4" aria-hidden="true" /> Capture page
                </Button>
                {camState === 'live' && (
                  <Button type="button" variant="outline" className="min-h-[44px]" onClick={stopCamera}>
                    <CameraOff className="size-4" aria-hidden="true" /> Stop camera
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">Capturing releases the camera immediately; start it again for the next page.</p>
              </div>
            </div>
          ) : (
            <div data-testid="document-scanner-pick">
              <DropZone
                onFiles={handleFiles}
                accept="image/*"
                multiple
                title="Drop a photo of the page"
                hint="A photo you already took works the same as a capture: decoded, warped and packed on this device."
              />
            </div>
          )}
        </>
      )}

      {pending && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 text-primary" aria-hidden="true" />
              Capture, then drag the corners onto the page
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={redetect} data-testid="document-scanner-detect">
                <ScanLine className="size-3.5" aria-hidden="true" /> Detect edges again
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={discardCapture}>
                <Trash2 className="size-3.5" aria-hidden="true" /> Discard
              </Button>
            </div>
          </div>
          <p role="status" aria-live="polite" className="mt-1.5 text-xs text-muted-foreground">
            {pending.detectNote}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Corners can also be nudged with the arrow keys.</p>

          <div
            ref={overlayRef}
            className="relative mx-auto mt-4"
            style={{
              aspectRatio: `${pending.w} / ${pending.h}`,
              width: `min(100%, calc(460px * ${pending.w / pending.h}))`,
              maxHeight: 460,
            }}
          >
            <img
              src={pending.rawUrl}
              alt="Captured page with the corner overlay"
              className="absolute inset-0 h-full w-full rounded-lg border object-contain"
              draggable={false}
            />
            <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polygon points={quadPath} fill="color-mix(in oklch, var(--primary) 14%, transparent)" stroke="color-mix(in oklch, var(--primary) 95%, transparent)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
            </svg>
            {CORNER_KEYS.map((key, i) => (
              <button
                key={key}
                type="button"
                aria-label={`${['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'][i]} page corner (drag, or use arrow keys to nudge)`}
                data-testid={`document-scanner-corner-${key}`}
                onPointerDown={(e) => {
                  dragIdxRef.current = i
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerMove={cornerPointerMove}
                onPointerUp={cornerPointerEnd}
                onPointerCancel={cornerPointerEnd}
                onKeyDown={(e) => cornerKeyDown(e, i)}
                className="absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full"
                style={{ left: `${pending.quad[i].x}%`, top: `${pending.quad[i].y}%` }}
              >
                <span className="flex size-5 items-center justify-center rounded-full border-2 border-primary bg-background shadow-sm" />
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <Label htmlFor="scan-contrast">Contrast boost</Label>
                <span className="text-xs text-muted-foreground">{settings.contrast} / 100</span>
              </div>
              <Slider
                id="scan-contrast"
                aria-label="Contrast boost, 0 to 100"
                className="mt-3"
                min={0}
                max={100}
                step={1}
                value={[settings.contrast]}
                onValueChange={(v) => setSettings({ contrast: v[0] ?? 100 })}
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                100 applies the full auto-levels stretch (the default); lower values blend it back toward the untouched warp.
              </p>
            </div>
            <div className="flex items-start gap-2 sm:justify-end">
              <Switch
                id="scan-autodetect"
                checked={settings.autoDetect}
                onCheckedChange={(v) => setSettings({ autoDetect: v })}
              />
              <div>
                <Label htmlFor="scan-autodetect">Detect edges on capture</Label>
                <p className="mt-1 text-xs text-muted-foreground">A 160px Sobel scan proposes the corners; weak proposals are disclosed, never faked.</p>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <p className="text-sm font-medium">The current page, before and after the warp</p>
            {preview ? (
              <ProofPair
                beforeUrl={pending.rawUrl}
                afterUrl={preview.url}
                alt="Captured page versus the straightened, contrast-boosted page"
                beforeLabel="Raw capture"
                afterLabel="Warped page"
                beforeMeta={`${pending.w}×${pending.h} px`}
                afterMeta={`${preview.w}×${preview.h} px · ${formatBytes(preview.blob.size)}`}
              />
            ) : (
              <div className="bg-muted/30 px-4 py-8 text-center" role="status" aria-live="polite">
                <p className="text-sm text-muted-foreground">{previewBusy ? 'Straightening and enhancing…' : 'Preparing the warp…'}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" className="min-h-[44px]" onClick={usePage} disabled={!preview} data-testid="document-scanner-use-page">
                <FilePlus2 className="size-4" aria-hidden="true" /> Use this page
              </Button>
              {previewBusy && <span className="text-xs text-muted-foreground" role="status" aria-live="polite">Rendering the proof…</span>}
            </div>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium">
              {pages.length} page{pages.length === 1 ? '' : 's'} scanned; order becomes the PDF order
            </p>
            <TwoStepClear
              question="Remove every scanned page?"
              onErase={clearPages}
              testId="document-scanner-clear"
              trigger={
                <>
                  <Trash2 className="size-3.5" aria-hidden="true" /> Remove all
                </>
              }
            />
          </div>
          <ul className="mt-3 flex flex-wrap gap-3" data-testid="document-scanner-pages">
            {pages.map((page, i) => (
              <li key={page.id} className="flex w-[7.5rem] flex-col gap-1.5">
                <img
                  src={page.url}
                  alt={`Scanned page ${i + 1}`}
                  className="h-24 w-full rounded-lg border bg-muted object-cover"
                />
                <span className="text-center text-xs text-muted-foreground">Page {i + 1}</span>
                <div className="flex justify-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label={`Move page ${i + 1} up`}
                    disabled={i === 0}
                    onClick={() => movePage(i, -1)}
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label={`Move page ${i + 1} down`}
                    disabled={i === pages.length - 1}
                    onClick={() => movePage(i, 1)}
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 text-destructive"
                    aria-label={`Delete page ${i + 1}`}
                    onClick={() => deletePage(page.id)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" className="min-h-[44px]" onClick={() => void buildPdf()} disabled={building} data-testid="document-scanner-build">
              <FileDown className="size-4" aria-hidden="true" /> {building ? 'Assembling…' : 'Build PDF'}
            </Button>
            {pdf && (
              <>
                <p role="status" aria-live="polite" className="text-sm text-muted-foreground" data-testid="document-scanner-pdf">
                  {pdf.count} page{pdf.count === 1 ? '' : 's'} · {formatBytes(pdf.blob.size)}, one page per scan at its own pixel size.
                </p>
                <Button type="button" variant="outline" className="min-h-[44px]" onClick={downloadPdf} data-testid="document-scanner-download">
                  <FileDown className="size-4" aria-hidden="true" /> Download PDF
                </Button>
              </>
            )}
          </div>
          {pdfError && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {pdfError}
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="The camera feed and every page stay in this tab; the PDF is assembled in your browser and nothing uploads. Detection, warp and contrast are plain canvas math. Control settings (contrast, auto-detect) persist in this browser under sow-document-scanner-settings-v1; pages and PDFs do not." />
    </div>
  )
}
