'use client'

// Business Card — grab a card, crop it, read it on this device, and hand the
// parse to an editable form that becomes a vCard 3.0 file.
//
// The pipeline, disclosed at every step:
//   1. Capture from the camera (rear lens first) or pick a photo from disk.
//   2. Crop: a draggable rectangle plus X/Y/W/H fields, following the
//      auto-crop tool's editable-rect pattern.
//   3. OCR: the engine loads from the library's CDN at run time (disclosed
//      on the page before it happens), one worker per run, same statuses
//      chunk-split dynamic import, same CDN engine and language models, same
//      disclosures) — the model download (~10–15 MB per language, once, then
//      cached) is stated BEFORE the first run happens.
//   4. Parse: honest regex heuristics in scanner-kit pick email, phone, URL,
//      a name guess and an organization guess; everything else lands in the
//      address/notes bucket. The tool then says the important part out loud:
//      card layouts vary — check every field.
//   5. vCard 3.0 output with the same RFC 2426 escaping as the vcard tool,
//      download as .vcf or copy the text.
//
// Camera hygiene: tracks stop on unmount, on capture and on switching to the
// pick-file path. Only the OCR language choice persists
// (sow-business-card-settings-v1); the card photo, the crop and the parsed
// fields never do.

import { clearContinueFile, setContinueFile } from '@/lib/continue-file'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Camera,
  CameraOff,
  Check,
  Contact,
  Copy,
  Crop,
  Download,
  ScanText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  formatBytes,
} from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { Textarea } from '@/components/ui/textarea'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { OCR_MODEL_NOTE, ocrCanvas } from '@/lib/ocr-lite'
import { buildVCard, parseBusinessCard, slugifyName } from '@/lib/scanner-kit'
import { toast } from 'sonner'
import { peekIncoming, subscribeIncoming, takeIncoming } from '@/lib/incoming-file'
import type { CardFields } from '@/lib/scanner-kit'

// ----------------------------------------------------------- constants ----

/** Longest-edge cap for captures and picked photos — same doctrine as the
 *  sibling scanner tools: canvas work happens in this tab's memory. */
const MAX_EDGE = 2400

const LANGS: Array<{ code: string; label: string }> = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'ita', label: 'Italian' },
  { code: 'por', label: 'Portuguese' },
  { code: 'nld', label: 'Dutch' },
]

interface CardSettings {
  lang: string
}

const SETTINGS_DEFAULTS: CardSettings = { lang: 'eng' }

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

interface SourceImage {
  canvas: HTMLCanvasElement
  w: number
  h: number
  url: string
}

interface CroppedCard {
  canvas: HTMLCanvasElement
  w: number
  h: number
  url: string
  blob: Blob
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

const FIELD_LABELS: Array<{ key: keyof CardFields; label: string; id: string; type?: string; textarea?: boolean }> = [
  { key: 'name', label: 'Name', id: 'bc-name' },
  { key: 'org', label: 'Organization', id: 'bc-org' },
  { key: 'email', label: 'Email', id: 'bc-email', type: 'email' },
  { key: 'phone', label: 'Phone', id: 'bc-phone', type: 'tel' },
  { key: 'website', label: 'Website', id: 'bc-website', type: 'url' },
  { key: 'address', label: 'Address', id: 'bc-address', textarea: true },
  { key: 'note', label: 'Note', id: 'bc-note', textarea: true },
]

export function BusinessCardTool() {
  const [settings, setSettings] = useToolSettings<CardSettings>('business-card', SETTINGS_DEFAULTS)

  const [stage, setStage] = useState<'source' | 'crop' | 'read'>('source')
  const [mode, setMode] = useState<'camera' | 'file'>('camera')
  const [source, setSource] = useState<SourceImage | null>(null)
  const [rect, setRect] = useState<Rect | null>(null)
  const [cropped, setCropped] = useState<CroppedCard | null>(null)

  // Q3 cross-device continue: the cropped card is what
  // "Continue on your phone" offers to send through a Drop room.
  useEffect(() => {
    if (cropped) setContinueFile(new File([cropped.blob], 'business-card.png', { type: 'image/png' }))
    else clearContinueFile()
  }, [cropped])
  useEffect(() => () => clearContinueFile(), [])
  const [error, setError] = useState<string | null>(null)

  // OCR run state — role="status" lives on the progress line.
  const [ocrPhase, setOcrPhase] = useState<'idle' | 'running' | 'done'>('idle')
  const [ocrStatus, setOcrStatus] = useState<string | null>(null)
  const [ocrProgress, setOcrProgress] = useState<number | null>(null)
  const [ocrError, setOcrError] = useState<string | null>(null)
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null)
  const [rawText, setRawText] = useState<string>('')
  const [fields, setFields] = useState<CardFields>({ name: '', org: '', email: '', phone: '', website: '', address: '', note: '' })
  const [copied, setCopied] = useState(false)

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
    stopCamera()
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
          ? 'Camera permission was refused. Allow it in the browser\u2019s address-bar menu and press Start again — or pick a photo instead.'
          : name === 'NotFoundError'
            ? 'No camera was found on this device. Pick a photo of the card instead.'
            : `The camera could not start (${name || 'unknown error'}). Close other apps using it and try again, or pick a photo instead.`,
      )
    }
  }, [stopCamera])

  useEffect(() => stopCamera, [stopCamera]) // unmount cleanup

  // ------------------------------------------------------------- source ----
  const intakeCanvas = useCallback(
    (canvas: HTMLCanvasElement, w: number, h: number) => {
      setError(null)
      void canvasToBlob(canvas, 'image/jpeg', 0.92).then((blob) => {
        if (!aliveRef.current) return
        const url = URL.createObjectURL(blob)
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { canvas, w, h, url }
        })
        // Cards rarely fill the frame edge-to-edge — start at a 6% inset.
        setRect({
          x: Math.round(w * 0.06),
          y: Math.round(h * 0.06),
          w: Math.round(w * 0.88),
          h: Math.round(h * 0.88),
        })
        setStage('crop')
      })
    },
    [],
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
    stopCamera() // a frame is all this tool needs
    intakeCanvas(canvas, w, h)
  }, [intakeCanvas, stopCamera])

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files.find(isImageFile)
      if (!file) {
        setError('That file is not an image this tool can read — drop a PNG, JPEG or WebP photo of the card.')
        return
      }
      if (files.length > 1) setError('This tool reads one card at a time — only the first image was used.')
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
        intakeCanvas(canvas, w, h)
      })()
    },
    [intakeCanvas, stopCamera],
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

  // ---------------------------------------------------------------- crop ----
  const overlayRef = useRef<HTMLDivElement>(null)
  const dragModeRef = useRef<'move' | 'resize' | null>(null)
  const dragStartRef = useRef<{ px: number; py: number; rect: Rect } | null>(null)

  const rectFromPointer = (
    e: React.PointerEvent,
    start: { px: number; py: number; rect: Rect },
    base: Rect,
    kind: 'move' | 'resize',
  ): Rect => {
    const overlay = overlayRef.current
    if (!overlay || !source) return base
    const box = overlay.getBoundingClientRect()
    if (box.width === 0 || box.height === 0) return base
    const dx = ((e.clientX - start.px) / box.width) * source.w
    const dy = ((e.clientY - start.py) / box.height) * source.h
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
    if (kind === 'resize') {
      return {
        ...base,
        w: clamp(Math.round(base.w + dx), 16, source.w - base.x),
        h: clamp(Math.round(base.h + dy), 16, source.h - base.y),
      }
    }
    return {
      ...base,
      x: clamp(Math.round(base.x + dx), 0, source.w - base.w),
      y: clamp(Math.round(base.y + dy), 0, source.h - base.h),
    }
  }

  const cropPointerMove = (e: React.PointerEvent) => {
    const kind = dragModeRef.current
    const start = dragStartRef.current
    if (!kind || !start || !rect) return
    setRect(rectFromPointer(e, start, rect, kind))
  }

  const cropPointerEnd = (e: React.PointerEvent) => {
    if (!dragModeRef.current) return
    dragModeRef.current = null
    dragStartRef.current = null
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  const beginDrag = (e: React.PointerEvent, kind: 'move' | 'resize') => {
    if (!rect) return
    dragModeRef.current = kind
    dragStartRef.current = { px: e.clientX, py: e.clientY, rect }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const rectField = (label: string, field: keyof Rect, min: number, testId: string) => (
    <div>
      <Label htmlFor={`bc-rect-${field}`}>{label}</Label>
      <Input
        id={`bc-rect-${field}`}
        type="number"
        min={min}
        value={rect ? rect[field] : 0}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (!Number.isFinite(n) || !rect || !source) return
          setRect((r) => {
            if (!r) return r
            const next = { ...r, [field]: Math.round(n) }
            // Keep the rect inside the frame and non-degenerate.
            next.x = Math.min(Math.max(0, next.x), source.w - 16)
            next.y = Math.min(Math.max(0, next.y), source.h - 16)
            next.w = Math.min(Math.max(16, next.w), source.w - next.x)
            next.h = Math.min(Math.max(16, next.h), source.h - next.y)
            return next
          })
        }}
        className="mt-2"
        data-testid={testId}
      />
    </div>
  )

  const confirmCrop = useCallback(() => {
    if (!source || !rect) return
    const w = Math.max(16, Math.min(rect.w, source.w - rect.x))
    const h = Math.max(16, Math.min(rect.h, source.h - rect.y))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setError('Canvas is unavailable in this browser.')
      return
    }
    ctx.drawImage(source.canvas, rect.x, rect.y, w, h, 0, 0, w, h)
    void canvasToBlob(canvas, 'image/jpeg', 0.92).then((blob) => {
      if (!aliveRef.current) return
      const url = URL.createObjectURL(blob)
      setCropped((prev) => {
        if (prev) URL.revokeObjectURL(prev.url)
        return { canvas, w, h, url, blob }
      })
      setStage('read')
    })
  }, [rect, source])

  const reCrop = () => {
    setCropped((prev) => {
      if (prev) URL.revokeObjectURL(prev.url)
      return null
    })
    setStage('crop')
  }

  // ----------------------------------------------------------------- ocr ----
  const runOcr = useCallback(async () => {
    if (!cropped) return
    setOcrPhase('running')
    setOcrError(null)
    setOcrStatus('Loading the OCR engine…')
    setOcrProgress(null)
    try {
      const res = await ocrCanvas(cropped.canvas, settings.lang, (u) => {
        setOcrStatus(u.status)
        setOcrProgress(u.progress)
      })
      setRawText(res.text)
      setFields(parseBusinessCard(res.text))
      setOcrConfidence(res.confidence)
      setOcrPhase('done')
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : 'The card could not be read in this browser.')
      setOcrPhase('idle')
    } finally {
      setOcrStatus(null)
      setOcrProgress(null)
    }
  }, [cropped, settings.lang])

  // --------------------------------------------------------------- vcard ----
  const vcard = useMemo(() => buildVCard(fields), [fields])
  const fileName = useMemo(() => {
    const slug = slugifyName(fields.name)
    return slug ? `${slug}.vcf` : 'business-card.vcf'
  }, [fields.name])

  const copyCard = useCallback(async () => {
    const ok = await copyWithFeedback(vcard)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }, [vcard])

  // Unmount: stop the camera and release every object URL this tool minted.
  const urlsRef = useRef({ source, cropped })
  urlsRef.current = { source, cropped }
  useEffect(
    () => () => {
      const s = urlsRef.current
      if (s.source) URL.revokeObjectURL(s.source.url)
      if (s.cropped) URL.revokeObjectURL(s.cropped.url)
    },
    [],
  )

  const langLabel = LANGS.find((l) => l.code === settings.lang)?.label ?? settings.lang

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Runs on this device: the card photo stays in this tab; only the OCR model downloads once, from a CDN, before the first read.
      </p>

      {stage === 'source' && (
        <>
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
              <div className="relative overflow-hidden rounded-xl border bg-black/80" data-testid="business-card-camera">
                <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" aria-label="Camera preview" />
                {camState !== 'live' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 px-6 text-center">
                    <Camera className="size-6 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm text-muted-foreground">
                      {camState === 'starting' ? 'Starting the camera…' : (camError ?? 'Fill the frame with the card and hold it steady.')}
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
                    Pick a photo instead
                  </button>
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" className="min-h-[44px]" onClick={captureFrame} disabled={camState !== 'live'}>
                  <Contact className="size-4" aria-hidden="true" /> Capture card
                </Button>
                {camState === 'live' && (
                  <Button type="button" variant="outline" className="min-h-[44px]" onClick={stopCamera}>
                    <CameraOff className="size-4" aria-hidden="true" /> Stop camera
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">Capturing releases the camera immediately.</p>
              </div>
            </div>
          ) : (
            <div data-testid="business-card-pick">
              <DropZone
                onFiles={handleFiles}
                accept="image/*"
                multiple
                title="Drop a photo of the card"
                hint="Decoded, cropped and read on this device — the photo never uploads."
              />
            </div>
          )}
        </>
      )}

      {stage === 'crop' && source && rect && (
        <div className="rounded-xl border bg-card p-4" data-testid="business-card-crop">
          <p className="text-sm font-medium">Crop the card — drag the rectangle, or type the fields</p>
          <p className="mt-1 text-xs text-muted-foreground">Everything outside the rectangle is discarded before the read.</p>
          <div
            ref={overlayRef}
            className="relative mx-auto mt-4"
            style={{
              aspectRatio: `${source.w} / ${source.h}`,
              width: `min(100%, calc(460px * ${source.w / source.h}))`,
              maxHeight: 460,
            }}
          >
            <img
              src={source.url}
              alt="Card photo with the crop rectangle"
              className="absolute inset-0 h-full w-full rounded-lg border object-contain"
              draggable={false}
            />
            <div
              role="button"
              tabIndex={0}
              aria-label="Drag to move the crop rectangle"
              onPointerDown={(e) => beginDrag(e, 'move')}
              onPointerMove={cropPointerMove}
              onPointerUp={cropPointerEnd}
              onPointerCancel={cropPointerEnd}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') setRect((r) => (r ? { ...r, x: Math.max(0, r.x - 4) } : r))
                if (e.key === 'ArrowRight') setRect((r) => (r ? { ...r, x: Math.min(source.w - r.w, r.x + 4) } : r))
                if (e.key === 'ArrowUp') setRect((r) => (r ? { ...r, y: Math.max(0, r.y - 4) } : r))
                if (e.key === 'ArrowDown') setRect((r) => (r ? { ...r, y: Math.min(source.h - r.h, r.y + 4) } : r))
                if (e.key.startsWith('Arrow')) e.preventDefault()
              }}
              className="absolute cursor-move touch-none rounded-md border-2 border-primary"
              style={{
                left: `${(rect.x / source.w) * 100}%`,
                top: `${(rect.y / source.h) * 100}%`,
                width: `${(rect.w / source.w) * 100}%`,
                height: `${(rect.h / source.h) * 100}%`,
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
              }}
            />
            <button
              type="button"
              aria-label="Resize the crop rectangle — drag, or use arrow keys to resize"
              onPointerDown={(e) => beginDrag(e, 'resize')}
              onPointerMove={cropPointerMove}
              onPointerUp={cropPointerEnd}
              onPointerCancel={cropPointerEnd}
              onKeyDown={(e) => {
                if (!rect || !source) return
                const dx = Math.max(1, Math.round(source.w * (e.shiftKey ? 0.05 : 0.01)))
                const dy = Math.max(1, Math.round(source.h * (e.shiftKey ? 0.05 : 0.01)))
                if (e.key === 'ArrowLeft') setRect((r) => (r ? { ...r, w: Math.max(16, r.w - dx) } : r))
                if (e.key === 'ArrowRight') setRect((r) => (r ? { ...r, w: Math.min(source.w - r.x, r.w + dx) } : r))
                if (e.key === 'ArrowUp') setRect((r) => (r ? { ...r, h: Math.max(16, r.h - dy) } : r))
                if (e.key === 'ArrowDown') setRect((r) => (r ? { ...r, h: Math.min(source.h - r.y, r.h + dy) } : r))
                if (e.key.startsWith('Arrow')) e.preventDefault()
              }}
              className="absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full"
              style={{
                left: `${((rect.x + rect.w) / source.w) * 100}%`,
                top: `${((rect.y + rect.h) / source.h) * 100}%`,
              }}
            >
              <span className="flex size-5 items-center justify-center rounded-full border-2 border-primary bg-background shadow-sm" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {rectField('X', 'x', 0, 'business-card-crop-x')}
            {rectField('Y', 'y', 0, 'business-card-crop-y')}
            {rectField('Width', 'w', 16, 'business-card-crop-w')}
            {rectField('Height', 'h', 16, 'business-card-crop-h')}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" className="min-h-[44px]" onClick={confirmCrop}>
              <Crop className="size-4" aria-hidden="true" /> Crop this card
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="min-h-[44px]"
              onClick={() => {
                if (source) URL.revokeObjectURL(source.url)
                setSource(null)
                setRect(null)
                setStage('source')
              }}
            >
              Start over
            </Button>
          </div>
        </div>
      )}

      {stage === 'read' && cropped && (
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-4">
            <p className="text-sm font-medium">The card, cropped</p>
            <ProofPair
              beforeUrl={source?.url ?? cropped.url}
              afterUrl={cropped.url}
              alt="Original card photo versus the cropped card"
              beforeLabel="Original"
              afterLabel="Cropped"
              beforeMeta={source ? `${source.w}×${source.h} px` : undefined}
              afterMeta={`${cropped.w}×${cropped.h} px · ${formatBytes(cropped.blob.size)}`}
            />

            <div className="rounded-lg border bg-muted/20 p-3">
              <div className="flex items-baseline justify-between gap-3">
                <Label htmlFor="bc-lang">Card language</Label>
                <span className="text-xs text-muted-foreground">Remembered for next time</span>
              </div>
              <Select value={settings.lang} onValueChange={(v) => setSettings({ lang: v })}>
                <SelectTrigger id="bc-lang" className="mt-2 min-h-[44px] w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGS.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Before the first read: {OCR_MODEL_NOTE} The current choice is {langLabel}.
              </p>
              <Button
                type="button"
                className="mt-3 min-h-[44px]"
                onClick={() => void runOcr()}
                disabled={ocrPhase === 'running'}
                data-testid="business-card-ocr"
              >
                <ScanText className="size-4" aria-hidden="true" />
                {ocrPhase === 'running' ? 'Reading…' : ocrPhase === 'done' ? 'Read again' : 'Read the card'}
              </Button>
              {ocrPhase === 'running' && (
                <p role="status" aria-live="polite" className="mt-2 text-sm text-muted-foreground">
                  {ocrStatus ?? 'Reading…'}
                  {ocrProgress !== null ? ` ${Math.round(ocrProgress * 100)}%` : ''}
                </p>
              )}
              {ocrPhase === 'done' && ocrConfidence !== null && (
                <p className="mt-2 text-xs text-muted-foreground">Engine confidence: {ocrConfidence}% — low numbers mean check every field twice.</p>
              )}
              {ocrError && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  {ocrError}
                </p>
              )}
            </div>

            {ocrPhase === 'done' && (
              <details className="rounded-lg border bg-card">
                <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Raw OCR text</summary>
                <pre tabIndex={0} aria-label="Raw OCR text, scrollable" className="max-h-48 overflow-auto whitespace-pre-wrap break-words border-t px-3 py-2 font-mono text-xs leading-relaxed">
                  {rawText || '(the engine returned no text)'}
                </pre>
              </details>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-4" data-testid="business-card-fields">
              <p className="text-sm font-medium">Parsed card — every field is editable</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Parsing runs on this device; card layouts vary — check every field.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {FIELD_LABELS.map((f) => (
                  <div key={f.key} className={f.textarea ? 'sm:col-span-2' : undefined}>
                    <Label htmlFor={f.id}>{f.label}</Label>
                    {f.textarea ? (
                      <Textarea
                        id={f.id}
                        value={fields[f.key]}
                        onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="mt-2 min-h-20"
                      />
                    ) : (
                      <Input
                        id={f.id}
                        type={f.type}
                        value={fields[f.key]}
                        onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                        className="mt-2"
                      />
                    )}
                  </div>
                ))}
              </div>
              {ocrPhase === 'done' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setFields(parseBusinessCard(rawText))}
                >
                  Re-parse from the raw text
                </Button>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">vCard 3.0 preview</p>
                <Button type="button" variant="outline" size="sm" onClick={() => void copyCard()} disabled={!fields.name} data-testid="business-card-copy">
                  {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy text'}
                </Button>
              </div>
              <pre
                tabIndex={0}
                aria-label="vCard 3.0 preview, scrollable"
                className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-xl border bg-muted/30 p-3 font-mono text-xs leading-relaxed"
              >
                {vcard}
              </pre>
              <Button
                type="button"
                className="mt-3 min-h-[44px]"
                onClick={() => downloadBlob(new Blob([vcard], { type: 'text/vcard;charset=utf-8' }), fileName)}
                disabled={!fields.name}
                data-testid="business-card-vcf-download"
              >
                <Download className="size-4" aria-hidden="true" /> Download .vcf
              </Button>
              <p className="mt-1.5 text-xs text-muted-foreground">Saved as {fileName} — commas, semicolons and newlines are escaped per RFC 2426.</p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="The card never leaves this tab; only the OCR model downloads once (~10–15 MB per language, cached by the browser afterwards), and recognition, parsing and the vCard build all run here. The language choice persists in this browser under sow-business-card-settings-v1; the photo, the crop and the parsed fields do not." />
    </div>
  )
}
