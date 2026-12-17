'use client'

// video-kit — the shared proof surface for the video tool family (Q2).
//
// The video family's rule (vision pillar 2, applied to clips): every tool
// shows the real media and a real rendered frame BEFORE the long encode —
// the probe plays the exact input, the scrubber picks the proof moment, and
// the result panel plays the exact export blob before download. Sample clips
// are drawn and recorded in this tab (MediaRecorder on a canvas), never
// fetched, so a visitor can feel any tool before offering it a file.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Clapperboard, Download, Film, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadBlob, formatBytes } from '@/components/instant/instant-kit'
import { toast } from 'sonner'
import { clampTime, formatTimestamp, type EngineStatus } from '@/lib/ffmpeg-client'

export interface VideoMeta {
  duration: number
  width: number
  height: number
}

/* ----------------------------- frame grabbing ----------------------------- */

/** Grab a real frame from a video file (or object URL) at `time` seconds.
 *  Runs in a detached video element so a visible preview's playhead is never
 *  hijacked. Resolves with a JPEG data URL plus the source dimensions. */
export async function grabFrame(
  source: File | string,
  time: number,
): Promise<{ dataUrl: string; width: number; height: number }> {
  const own = typeof source !== 'string'
  const url = own ? URL.createObjectURL(source as File) : source
  const v = document.createElement('video')
  v.muted = true
  v.preload = 'auto'
  v.src = url
  try {
    await new Promise<void>((resolve, reject) => {
      v.onloadeddata = () => resolve()
      v.onerror = () => reject(new Error('decode failed'))
      window.setTimeout(() => reject(new Error('decode timed out')), 6000)
    })
    const at = clampTime(time, Math.max(0, (v.duration || 0) - 0.03))
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const done = () => {
        v.removeEventListener('seeked', done)
        const c = document.createElement('canvas')
        c.width = v.videoWidth
        c.height = v.videoHeight
        const ctx = c.getContext('2d')
        if (!ctx || !v.videoWidth) {
          reject(new Error('no frame'))
          return
        }
        ctx.drawImage(v, 0, 0)
        resolve(c.toDataURL('image/jpeg', 0.72))
      }
      v.addEventListener('seeked', done)
      v.currentTime = at
      // A swallowed seeked event must not wedge the caller — resolve with
      // whatever is on screen once the fallback fires.
      window.setTimeout(() => {
        v.removeEventListener('seeked', done)
        if (v.readyState >= 2) done()
        else reject(new Error('seek timed out'))
      }, 3000)
    })
    return { dataUrl, width: v.videoWidth, height: v.videoHeight }
  } finally {
    if (own) URL.revokeObjectURL(url)
    v.removeAttribute('src')
    v.load()
  }
}

/* ------------------------------ sample clip ------------------------------- */

/** Draw and record a small test clip entirely in this tab — animated test
 *  pattern with a running timestamp, ~2 seconds of WebM. Never fetched. */
export async function buildSampleClip(): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 360
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')
  const stream = canvas.captureStream(30)
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
    ? 'video/webm;codecs=vp8,opus'
    : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : ''
  if (!mime || typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is not available in this browser')
  }
  const rec = new MediaRecorder(stream, { mimeType: mime })
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data)
  }
  const started = new Promise<void>((resolve) => rec.onstart = () => resolve())
  rec.start(100)
  await started
  const t0 = performance.now()
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - t0) / 1000
      // Test pattern: moving gradient bars + counter so motion is obvious.
      const grad = ctx.createLinearGradient(0, 0, 640, 360)
      grad.addColorStop(0, `hsl(${(t * 60) % 360} 70% 45%)`)
      grad.addColorStop(1, `hsl(${(t * 60 + 120) % 360} 70% 30%)`)
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 640, 360)
      const bx = (t * 220) % 760 - 60
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fillRect(bx, 90, 60, 180)
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fillRect(24, 296, 210, 44)
      ctx.fillStyle = '#fff'
      ctx.font = '600 26px "Hanken Grotesk", system-ui, sans-serif'
      ctx.fillText(`ShareOnWeb sample ${t.toFixed(1)}s`, 34, 326)
      if (t < 2.0) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
  const stopped = new Promise<void>((resolve) => rec.onstop = () => resolve())
  rec.stop()
  await stopped
  stream.getTracks().forEach((tr) => tr.stop())
  const blob = new Blob(chunks, { type: 'video/webm' })
  return new File([blob], 'sample-clip.webm', { type: 'video/webm' })
}

/** Shared "try a sample clip" button — records in-tab, honest on failure. */
export function SampleClipButton({ onSample, testId }: { onSample: (f: File) => void; testId?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-[44px] border-border"
      disabled={busy}
      data-testid={testId ?? 'video-sample'}
      onClick={() => {
        setBusy(true)
        void buildSampleClip()
          .then(onSample)
          .catch(() => {
            toast.error('This browser cannot record a sample clip; drop a video file instead.')
          })
          .finally(() => setBusy(false))
      }}
    >
      {busy ? (
        <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Sparkles className="mr-1 h-4 w-4" aria-hidden="true" />
      )}
      Try a sample clip
    </Button>
  )
}

/* -------------------------------- probe ----------------------------------- */

/** VideoProbe — the input's live proof: the real file playing in this tab,
 *  a scrubber, and honest dimensions/duration. `seekTo` drives the playhead
 *  from outside (proof-frame picks); the scrubber reports back via onScrub. */
export function VideoProbe({
  file,
  seekTo,
  onMeta,
  onScrub,
  testId = 'video-probe',
}: {
  file: File | null
  seekTo?: number | null
  onMeta?: (m: VideoMeta) => void
  onScrub?: (t: number) => void
  testId?: string
}) {
  const [url, setUrl] = useState('')
  const [meta, setMeta] = useState<VideoMeta | null>(null)
  const [time, setTime] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const urlRef = useRef('')

  // Mint/revoke the object URL with the house deferred pattern: never sync
  // in the effect body; revoke the old URL only after the swap.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const next = file ? URL.createObjectURL(file) : ''
      const old = urlRef.current
      urlRef.current = next
      setUrl(next)
      setMeta(null)
      setTime(0)
      if (old) URL.revokeObjectURL(old)
    }, 0)
    return () => window.clearTimeout(t)
  }, [file])

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  useEffect(() => {
    if (seekTo == null || !videoRef.current) return
    const v = videoRef.current
    const target = clampTime(seekTo, Math.max(0, (v.duration || 0) - 0.03))
    if (Math.abs(v.currentTime - target) > 0.01) v.currentTime = target
  }, [seekTo])

  if (!file || !url) return null

  return (
    <div className="flex flex-col gap-2">
      <video
        ref={videoRef}
        src={url}
        controls
        playsInline
        className="max-h-80 w-full rounded-lg border bg-black"
        data-testid={`${testId}-player`}
        aria-label="Input video preview"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration
          const m: VideoMeta = {
            duration: Number.isFinite(d) ? d : 0,
            width: e.currentTarget.videoWidth,
            height: e.currentTarget.videoHeight,
          }
          setMeta(m)
          onMeta?.(m)
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onSeeked={(e) => setTime(e.currentTarget.currentTime)}
      />
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={Math.max(0.1, meta?.duration ?? 0.1)}
          step={0.05}
          value={Math.min(time, meta?.duration ?? 0)}
          onChange={(e) => {
            const t = Number(e.target.value)
            setTime(t)
            if (videoRef.current) videoRef.current.currentTime = t
            onScrub?.(t)
          }}
          className="w-full accent-primary"
          aria-label="Scrub the input video, in seconds"
          aria-valuetext={formatTimestamp(time)}
          data-testid={`${testId}-scrubber`}
        />
        <span className="shrink-0 font-mono text-xs text-muted-foreground" data-testid={`${testId}-time`}>
          {formatTimestamp(time)}
          {meta && meta.duration > 0 ? ` / ${formatTimestamp(meta.duration)}` : ''}
        </span>
      </div>
      <p role="status" className="text-xs text-muted-foreground" data-testid={`${testId}-meta`}>
        {file.name}: {formatBytes(file.size)}
        {meta && meta.width > 0 ? `, ${meta.width}×${meta.height}${meta.duration > 0 ? `, ${meta.duration.toFixed(1)}s` : ''}` : ', reading video…'}
      </p>
    </div>
  )
}

/* ------------------------------ engine line ------------------------------- */

/** The honest engine status line, shared verbatim across the family. */
export function EngineStatusLine({ status, busy }: { status: EngineStatus; busy: boolean }) {
  const line: Record<EngineStatus, string> = {
    idle: 'Engine not loaded yet. It fetches once (~32 MB), then comes from this device.',
    loading: 'Loading the ffmpeg engine…',
    ready: 'Engine ready. Processing happens entirely in this tab.',
    working: 'Working…',
    error: 'Engine failed to load.',
  }
  return (
    <p role="status" className="text-xs text-muted-foreground" data-testid="video-engine-status">
      {status === 'loading' || busy ? (
        <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Film className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
      )}
      {line[busy ? 'working' : status]}
    </p>
  )
}

/** Honest progress bar fed by the encoder's real percent. */
export function FfmpegProgress({ progress, label = 'Processing' }: { progress: number; label?: string }) {
  return (
    <div role="status" data-testid="video-progress">
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full w-full origin-left bg-primary transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `scaleX(${Math.min(Math.max(progress, 0), 1)})` }} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        {Math.round(progress * 100)}%. Single-threaded on your CPU, so long clips take real time.
      </p>
      <span className="sr-only">{label}</span>
    </div>
  )
}

/** Honest error box (role=alert) for ffmpeg run failures. */
export function FfmpegAlert({ message, testId }: { message: string; testId?: string }) {
  return (
    <p role="alert" data-testid={testId ?? 'video-error'} className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  )
}

/* ------------------------------ result panel ------------------------------ */

/** VideoResult — plays the exact export blob before download (the family's
 *  proof rule), with honest size math against the source and one download. */
export function VideoResult({
  blob,
  filename,
  media = 'video',
  sourceBytes,
  note,
  testId = 'video-result',
}: {
  blob: Blob
  filename: string
  media?: 'video' | 'audio'
  sourceBytes?: number
  note?: string
  testId?: string
}) {
  const [url, setUrl] = useState('')
  const urlRef = useRef('')

  const swap = useCallback((next: string) => {
    const old = urlRef.current
    urlRef.current = next
    setUrl(next)
    if (old) URL.revokeObjectURL(old)
  }, [])

  useEffect(() => {
    const t = window.setTimeout(() => swap(URL.createObjectURL(blob)), 0)
    return () => window.clearTimeout(t)
  }, [blob, swap])

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  const delta =
    sourceBytes != null && sourceBytes > 0
      ? ` (from ${formatBytes(sourceBytes)}, ${blob.size < sourceBytes ? '−' : '+'}${Math.abs(Math.round(((blob.size - sourceBytes) / sourceBytes) * 100))}%)`
      : ''

  return (
    <div role="status" className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm" data-testid={testId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium" data-testid={`${testId}-meta`}>
          <Clapperboard className="h-4 w-4" aria-hidden="true" />
          Result ready: {formatBytes(blob.size)}
          {delta}
        </span>
        <Button size="sm" className="min-h-[44px]" onClick={() => downloadBlob(blob, filename)} data-testid={`${testId}-download`}>
          <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Download
        </Button>
      </div>
      {url &&
        (media === 'video' ? (
          <video src={url} controls playsInline className="max-h-80 w-full rounded-lg border bg-black" aria-label="Processed video result" />
        ) : (
          <audio src={url} controls className="w-full" aria-label="Processed audio result" />
        ))}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  )
}
