'use client'

// Whiteboard Capture — one clear pipeline: capture or pick a board photo,
// normalize it so a gray board reads white and the ink stays dark, prove it
// with a before/after pair, download the PNG. No over-options: a flat-field
// white balance (the board's own brightness map becomes the white point, so
// shading and glare cannot hold the board gray), a light auto-levels pass to
// pin the ink black, and one optional ink boost curve, off by default. The
// photo and the cleaned version never leave this tab; the ink-boost default
// persists under sow-whiteboard-capture-settings-v1.

import { clearContinueFile, setContinueFile } from '@/lib/continue-file'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Download, Presentation, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { DropZone, PrivacyStrip, downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { autoLevels, inkBoost, whiteBalance } from '@/lib/scanner-kit'
import { toast } from 'sonner'
import { peekIncoming, subscribeIncoming, takeIncoming } from '@/lib/incoming-file'

/** Longest-edge cap — same intake doctrine as the sibling scanner tools. */
const MAX_EDGE = 2400

interface WhiteboardSettings {
  inkBoost: number
}

// Module-scope constant, per the settings hook's identity requirement.
const SETTINGS_DEFAULTS: WhiteboardSettings = { inkBoost: 0 }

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

interface Normalized {
  url: string
  blob: Blob
  w: number
  h: number
}

export function WhiteboardCaptureTool() {
  const [settings, setSettings] = useToolSettings<WhiteboardSettings>('whiteboard-capture', SETTINGS_DEFAULTS)

  const [source, setSource] = useState<{ canvas: HTMLCanvasElement; w: number; h: number; url: string } | null>(null)
  const [normalized, setNormalized] = useState<Normalized | null>(null)

  // Q3 cross-device continue: the cleaned board PNG is what
  // "Continue on your phone" offers to send through a Drop room.
  useEffect(() => {
    if (normalized) setContinueFile(new File([normalized.blob], 'whiteboard.png', { type: 'image/png' }))
    else clearContinueFile()
  }, [normalized])
  useEffect(() => () => clearContinueFile(), [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
            ? 'No camera was found on this device. Pick a photo of the board instead.'
            : `The camera could not start (${name || 'unknown error'}). Close other apps using it and try again, or pick a photo instead.`,
      )
    }
  }, [stopCamera])

  useEffect(() => stopCamera, [stopCamera]) // unmount cleanup

  // ------------------------------------------------------------- intake ----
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
        setNormalized((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return null
        })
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
        setError('That file is not an image this tool can read — drop a PNG, JPEG or WebP photo of the board.')
        return
      }
      if (files.length > 1) setError('This tool cleans one board at a time — only the first image was used.')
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

  // ---------------------------------------------------------- normalize ----
  const runRef = useRef(0)

  const normalize = useCallback(
    async (src: { canvas: HTMLCanvasElement }, ink: number) => {
      const run = ++runRef.current
      setBusy(true)
      try {
        const canvas = document.createElement('canvas')
        canvas.width = src.canvas.width
        canvas.height = src.canvas.height
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('canvas-unavailable')
        ctx.drawImage(src.canvas, 0, 0)
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
        // Flat-field white balance: the board's own brightness map becomes the
        // white point, so gray boards go white across shading and glare.
        whiteBalance(img, { target: 245 })
        // Pin the ends: the darkest 2% are ink-black, the brightest 1% glare-white.
        autoLevels(img, { blackPercentile: 0.02, whitePercentile: 0.99, strength: 1 })
        if (ink > 0) inkBoost(img, ink / 100)
        ctx.putImageData(img, 0, 0)
        const blob = await canvasToBlob(canvas, 'image/png', 1)
        if (runRef.current !== run || !aliveRef.current) return
        const url = URL.createObjectURL(blob)
        setNormalized((prev) => {
          if (prev) URL.revokeObjectURL(prev.url)
          return { url, blob, w: canvas.width, h: canvas.height }
        })
      } catch {
        if (runRef.current === run) setError('This photo could not be cleaned in this browser — try another one.')
      } finally {
        if (runRef.current === run) setBusy(false)
      }
    },
    [],
  )

  // Debounced rebuild when the ink slider moves.
  useEffect(() => {
    if (!source) return
    const t = window.setTimeout(() => void normalize(source, settings.inkBoost), 220)
    return () => window.clearTimeout(t)
  }, [source, settings.inkBoost, normalize])

  const startOver = () => {
    if (source) URL.revokeObjectURL(source.url)
    setSource(null)
    if (normalized) URL.revokeObjectURL(normalized.url)
    setNormalized(null)
  }

  const downloadPng = useCallback(() => {
    if (normalized) downloadBlob(normalized.blob, 'whiteboard.png')
  }, [normalized])

  // Unmount: stop the camera and release every object URL this tool minted.
  const urlsRef = useRef({ source, normalized })
  urlsRef.current = { source, normalized }
  useEffect(
    () => () => {
      const s = urlsRef.current
      if (s.source) URL.revokeObjectURL(s.source.url)
      if (s.normalized) URL.revokeObjectURL(s.normalized.url)
    },
    [],
  )

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Runs on this device: the photo, the white-point stretch and the cleaned PNG never leave this tab.
      </p>

      {!source && (
        <>
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border bg-black/80" data-testid="whiteboard-capture-camera">
              <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" aria-label="Camera preview" />
              {camState !== 'live' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 px-6 text-center">
                  <Camera className="size-6 text-muted-foreground" aria-hidden="true" />
                  <p className="text-sm text-muted-foreground">
                    {camState === 'starting' ? 'Starting the camera…' : (camError ?? 'Fill the frame with the board and avoid glare.')}
                  </p>
                  <Button type="button" size="sm" className="min-h-[44px]" onClick={startCamera}>
                    <Camera className="size-4" aria-hidden="true" /> Start camera
                  </Button>
                </div>
              )}
            </div>
            {camError && (
              <p role="alert" className="text-sm text-destructive">
                {camError} The drop zone below accepts a photo of the board instead.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" className="min-h-[44px]" onClick={captureFrame} disabled={camState !== 'live'}>
                <Presentation className="size-4" aria-hidden="true" /> Capture board
              </Button>
              {camState === 'live' && (
                <Button type="button" variant="outline" className="min-h-[44px]" onClick={stopCamera}>
                  <CameraOff className="size-4" aria-hidden="true" /> Stop camera
                </Button>
              )}
              <p className="text-xs text-muted-foreground">Capturing releases the camera immediately.</p>
            </div>
          </div>

          <div data-testid="whiteboard-capture-pick">
            <DropZone
              onFiles={handleFiles}
              accept="image/*"
              multiple
              title="…or drop a photo of the board"
              hint="Decoded and cleaned on this device — the photo never uploads."
            />
          </div>
        </>
      )}

      {source && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 text-primary" aria-hidden="true" />
              Board captured
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={startOver}>
              <CameraOff className="size-3.5" aria-hidden="true" /> Start over
            </Button>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-3">
              <Label htmlFor="wb-ink">Ink boost</Label>
              <span className="text-xs text-muted-foreground">{settings.inkBoost} / 100 — off by default</span>
            </div>
            <Slider
              id="wb-ink"
              aria-label="Ink boost, 0 to 100"
              className="mt-3"
              min={0}
              max={100}
              step={1}
              value={[settings.inkBoost]}
              onValueChange={(v) => setSettings({ inkBoost: v[0] ?? 0 })}
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              A contrast curve for faint markers: 0 keeps the plain white balance; higher values push light grays toward white and darken the ink. Raise it only if faint ink matters — it can flatten subtle shading.
            </p>
          </div>

          <div className="mt-4">
            <p className="mb-3 text-sm font-medium">Original versus normalized</p>
            {normalized ? (
              <ProofPair
                beforeUrl={source.url}
                afterUrl={normalized.url}
                alt="Board photo versus the normalized whiteboard"
                beforeLabel="Original"
                afterLabel="Normalized"
                beforeMeta={`${source.w}×${source.h} px`}
                afterMeta={`${normalized.w}×${normalized.h} px · ${formatBytes(normalized.blob.size)} PNG`}
              />
            ) : (
              <div className="rounded-lg border border-dashed bg-muted/30 px-4 py-8 text-center" role="status" aria-live="polite">
                <p className="text-sm text-muted-foreground">{busy ? 'Cleaning the board…' : 'Preparing…'}</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" className="min-h-[44px]" onClick={downloadPng} disabled={!normalized} data-testid="whiteboard-capture-download">
              <Download className="size-4" aria-hidden="true" /> Download PNG
            </Button>
            {busy && (
              <span className="text-xs text-muted-foreground" role="status" aria-live="polite">
                Cleaning…
              </span>
            )}
            {normalized && (
              <p className="text-sm text-muted-foreground" role="status" aria-live="polite" data-testid="whiteboard-capture-normalize">
                Flat-field white balance applied — the board's own brightness map is the white point; ink boost {settings.inkBoost} / 100.
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="The photo and the cleaned version never leave this tab — the stretch and the curve are plain canvas math. The ink-boost default persists in this browser under sow-whiteboard-capture-settings-v1; the photo and the PNG do not." />
    </div>
  )
}
