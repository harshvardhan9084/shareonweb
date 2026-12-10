'use client'

// Frame Grabber — pull still PNG frames out of a video with the browser's
// own decoder: one frame at the scrub position, or a batch sweep (interval or
// even count) rendered into a contact sheet, downloaded one by one or as a
// ZIP. Everything is local; the video never leaves this device.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Download, Loader2, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { downloadBlob, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Frame {
  t: number
  blob: Blob
  url: string
  width: number
  height: number
  size: number
  ext: string
}

/** The grabber's settings, persisted between visits (sow-framegrab-settings-v1):
 *  output format, lossy-encode quality, sweep spacing and scale restore where
 *  they were left. The video and the grabbed-frame tray are payloads/session
 *  state, never persisted. */
type GrabFormat = 'png' | 'jpeg' | 'webp'

interface FrameGrabSettings {
  format: GrabFormat
  quality: number
  sweepEvery: number
  sweepCount: number
  scale: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: FrameGrabSettings = {
  format: 'png',
  quality: 0.9,
  sweepEvery: 1,
  sweepCount: 0,
  scale: 1,
}

function grabMime(format: GrabFormat): string {
  return format === 'png' ? 'image/png' : format === 'jpeg' ? 'image/jpeg' : 'image/webp'
}

// The tray keeps the newest frames only; anything sliced off is revoked.
const MAX_KEEP = 120

function fmtTime(s: number): string {
  const m = Math.floor(s / 60)
  const sec = s - m * 60
  return `${String(m).padStart(2, '0')}:${sec.toFixed(2).padStart(5, '0')}`
}

export function FrameGrabTool() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [duration, setDuration] = useState(0)
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null)
  const [current, setCurrent] = useState(0)
  const [frames, setFrames] = useState<Frame[]>([])

  // grabber settings, persisted in this browser (sow-framegrab-settings-v1)
  // and restored on mount — a second sweep never re-enters its controls
  const [settings, set] = useToolSettings('framegrab', DEFAULTS)
  const { format, quality, sweepEvery, sweepCount, scale } = settings

  const videoRef = useRef<HTMLVideoElement>(null)
  const urlRef = useRef<string | null>(null)
  const nextIdRef = useRef(0)
  // Sweep run id: cleanup() bumps it (Start over, a new ingest, unmount) so
  // an in-flight sweep abandons itself at its next await instead of
  // repopulating a tray the user just erased.
  const runIdRef = useRef(0)
  // Frames sliced out of the tray by the 120-frame cap, collected by the
  // setFrames updaters (updaters must stay side-effect free) and revoked in
  // the effect below, after the render that dropped them has committed.
  const evictedRef = useRef<Frame[]>([])
  // source file name — the ZIP download derives its name from it
  const sourceNameRef = useRef('')

  const cleanup = useCallback(() => {
    // Invalidate any in-flight sweep and clear the progress line — Start
    // over, a new ingest and unmount all want a clean slate. The sweep's
    // loop checks the id after every await and gives up instead of writing
    // back state this reset just erased.
    runIdRef.current += 1
    setBusy(null)
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
    setFrames((prev) => {
      for (const f of prev) URL.revokeObjectURL(f.url)
      return []
    })
  }, [])

  // cleanup() only runs from onVideo and Start over — client-side navigation
  // away used to leak the source video and every grabbed frame's URL. Its
  // run-id bump is also what stops an in-flight sweep after this unmount.
  useEffect(() => cleanup, [cleanup])

  // Drain the eviction list after every commit. The updater runs during the
  // render, so by commit time the list holds exactly the frames that are no
  // longer in state — revoking them can never hit a URL still on screen.
  useEffect(() => {
    if (!evictedRef.current.length) return
    const doomed = evictedRef.current
    evictedRef.current = []
    for (const f of doomed) URL.revokeObjectURL(f.url)
  })

  // grab the frame currently under the playhead of the visible video element,
  // encoded in the persisted format (lossy formats take the quality factor)
  const grabAt = useCallback(
    async (video: HTMLVideoElement, t: number, outScale: number): Promise<Frame> => {
      await new Promise<void>((resolve) => {
        const done = () => {
          video.removeEventListener('seeked', done)
          resolve()
        }
        video.addEventListener('seeked', done)
        video.currentTime = Math.min(t, Math.max(0, video.duration - 0.01))
        // fallback resolve in case the seeked event is swallowed
        setTimeout(() => {
          video.removeEventListener('seeked', done)
          resolve()
        }, 3000)
      })
      const w = Math.max(2, Math.round(video.videoWidth * outScale))
      const h = Math.max(2, Math.round(video.videoHeight * outScale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas is unavailable in this browser.')
      ctx.drawImage(video, 0, 0, w, h)
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error(`${format.toUpperCase()} encoding failed.`))),
          grabMime(format),
          format === 'png' ? undefined : quality,
        ),
      )
      return {
        t,
        blob,
        url: URL.createObjectURL(blob),
        width: w,
        height: h,
        size: blob.size,
        ext: format,
      }
    },
    [format, quality],
  )

  const onVideo = useCallback(
    async (files: File[]) => {
      const f = files[0]
      setError(null)
      setReady(false)
      setDims(null)
      cleanup()
      sourceNameRef.current = f.name
      const url = URL.createObjectURL(f)
      urlRef.current = url
      setBusy('Reading video…')
      // let the <video> element pick it up
      const video = videoRef.current
      if (!video) {
        // Nowhere to attach: release the URL now or it leaks unreferenced.
        URL.revokeObjectURL(url)
        urlRef.current = null
        setBusy(null)
        return
      }
      video.src = url
      // Flips once metadata proves the ingest is good — a later error must
      // not revoke the URL a working session still plays from.
      let loaded = false
      video.onloadedmetadata = () => {
        if (!Number.isFinite(video.duration) || video.duration <= 0) {
          // Failed ingest: release the source URL, nothing else holds it.
          if (urlRef.current === url) {
            URL.revokeObjectURL(url)
            urlRef.current = null
          }
          setError('This video reports no duration — it may be a live stream or damaged file.')
          setBusy(null)
          return
        }
        loaded = true
        setDuration(video.duration)
        setDims({ w: video.videoWidth, h: video.videoHeight })
        setReady(true)
        setBusy(null)
        setCurrent(0)
      }
      video.onerror = () => {
        // Failed ingest: the URL was parked before the metadata await —
        // release it, or every rejected video leaks its blob.
        if (!loaded && urlRef.current === url) {
          URL.revokeObjectURL(url)
          urlRef.current = null
        }
        setError('This browser could not decode the video. WebM works everywhere; MP4/H.264 depends on the system. DRM-protected streams are refused by the browser.')
        setBusy(null)
      }
    },
    [cleanup],
  )

  const grabCurrent = useCallback(async () => {
    const video = videoRef.current
    if (!video || !ready) return
    setError(null)
    try {
      const frame = await grabAt(video, video.currentTime, scale)
      frame.t = video.currentTime
      setFrames((prev) => {
        const merged = [{ ...frame, t: video.currentTime, url: frame.url }, ...prev]
        const dropped = merged.slice(MAX_KEEP)
        if (dropped.length) evictedRef.current.push(...dropped)
        return merged.slice(0, MAX_KEEP)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Grabbing failed.')
    }
  }, [grabAt, ready, scale])

  // Discard one frame: removed from state now, its object URL revoked after
  // the commit that dropped it — the same deferred-revoke pattern as the
  // cap evictions, so a URL is never released while its <img> is on screen.
  // The ZIP path packs blobs, so a discarded frame can never dangle there.
  const discardFrame = useCallback((url: string) => {
    setFrames((prev) => {
      const idx = prev.findIndex((f) => f.url === url)
      if (idx === -1) return prev
      const next = prev.slice()
      const [doomed] = next.splice(idx, 1)
      evictedRef.current.push(doomed)
      return next
    })
  }, [])

  const runSweep = useCallback(async () => {
    const video = videoRef.current
    if (!video || !ready) return
    // The id this sweep started under: cleanup() (Start over, new ingest,
    // unmount) bumps it, and the loop checks it after every await so an
    // aborted sweep never writes state back.
    const id = runIdRef.current
    setError(null)
    setBusy('Sweeping…')
    const times: number[] = []
    if (sweepCount > 0) {
      const n = Math.min(120, sweepCount)
      for (let i = 0; i < n; i++) times.push(((i + 0.5) / n) * video.duration)
    } else {
      for (let t = sweepEvery / 2; t < video.duration; t += sweepEvery) times.push(t)
      if (!times.length) times.push(video.duration / 2)
    }
    // first grab carries nothing extra — the sweep shares grabAt's format and
    // quality plumbing, so every tile encodes in the persisted format
    const taken: Frame[] = []
    // An aborted sweep's frames were never adopted into state — their blob
    // URLs are orphans only this function knows about, so release them here.
    const abort = () => {
      for (const f of taken) URL.revokeObjectURL(f.url)
      taken.length = 0
    }
    try {
      for (let i = 0; i < times.length; i++) {
        if (runIdRef.current !== id) {
          abort()
          return
        }
        setBusy(`Sweeping… ${i + 1}/${times.length}`)
        const frame = await grabAt(video, times[i], scale)
        if (runIdRef.current !== id) {
          // Minted for a dead run — release it with the rest.
          URL.revokeObjectURL(frame.url)
          abort()
          return
        }
        taken.push(frame)
      }
      setFrames((prev) => {
        const merged = [...taken, ...prev]
        const dropped = merged.slice(MAX_KEEP)
        if (dropped.length) evictedRef.current.push(...dropped)
        return merged.slice(0, MAX_KEEP)
      })
    } catch (err) {
      // Nothing from this sweep was adopted into state — every grabbed
      // frame's URL is an orphan, so release it before surfacing the error.
      abort()
      if (runIdRef.current === id) {
        setError(err instanceof Error ? err.message : 'The sweep failed.')
      }
    } finally {
      // On abort, cleanup() already cleared the busy line for its own
      // reason (Start over, re-ingest); don't overwrite it from here.
      if (runIdRef.current === id) setBusy(null)
    }
  }, [grabAt, ready, scale, sweepEvery, sweepCount])

  const downloadAll = useCallback(async () => {
    if (frames.length < 2) return
    setBusy('Packing ZIP…')
    try {
      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()
      for (const f of frames) zip.file(`frame-${f.t.toFixed(2)}s.${f.ext}`, f.blob)
      const out = await zip.generateAsync({ type: 'blob' })
      const base = sourceNameRef.current.replace(/\.[^.]+$/, '').trim() || 'shareonweb-frames'
      downloadBlob(out, `${base}-frames.zip`)
    } finally {
      setBusy(null)
    }
  }, [frames])

  return (
    <div>
      {/* ------------------------------------------------------------ action */}
      <div className={ready ? 'hidden' : ''}>
        <DropZone
          onFiles={onVideo}
          accept="video/*"
          multiple={false}
          title="Drop a video to pull frames from"
          hint="WebM and MP4 your browser can play — decoded at native resolution, locally"
        />
      </div>

      {/* The visible playhead: the scrubber seeks this element, and what it
          shows at the scrub position is exactly what Grab captures. */}
      <video
        ref={videoRef}
        className={ready ? 'block max-h-[360px] w-full rounded-lg border bg-black object-contain' : 'hidden'}
        muted
        playsInline
        preload="auto"
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
      />

      {ready && videoRef.current && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 font-medium">
              <Camera className="size-4 text-primary" aria-hidden="true" />
              Video loaded — {dims?.w}×{dims?.h} · {duration.toFixed(1)} s
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => {
                setReady(false)
                cleanup()
              }}
            >
              Start over
            </Button>
          </div>

          {/* scrubber: click seeks the visible video above — the playhead frame is the grab target */}
          <div className="mt-3">
            <input
              type="range"
              className="w-full accent-[oklch(0.55_0.14_190)]"
              min={0}
              max={Math.max(0.1, duration)}
              step={0.05}
              value={current}
              aria-label="Scrub position (seconds)"
              onChange={(e) => {
                const t = Number(e.target.value)
                setCurrent(t)
                if (videoRef.current) videoRef.current.currentTime = t
              }}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{fmtTime(current)}</span>
              <span>{fmtTime(duration)}</span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={grabCurrent} disabled={!!busy}>
              <Camera className="size-4" aria-hidden="true" />
              Grab this frame
            </Button>
            <Button variant="outline" onClick={runSweep} disabled={!!busy}>
              {busy?.startsWith('Sweeping') ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {sweepCount > 0 ? `Sweep ${sweepCount} frames` : `Sweep every ${sweepEvery}s`}
            </Button>
            <label className="text-xs font-medium text-muted-foreground">
              Every (s)
              <Input
                type="number"
                className="ml-1 inline h-9 w-20"
                step={0.25}
                min={0.25}
                value={sweepEvery}
                onChange={(e) => {
                  set({ sweepEvery: Math.max(0.25, Number(e.target.value)) })
                  set({ sweepCount: 0 })
                }}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              or N frames
              <Input
                type="number"
                className="ml-1 inline h-9 w-20"
                min={1}
                max={120}
                placeholder="—"
                value={sweepCount || ''}
                onChange={(e) => set({ sweepCount: Math.max(0, Math.min(120, Number(e.target.value))) })}
              />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Scale
              <select
                className="ml-1 inline h-9 rounded-md border bg-background px-2 text-sm"
                value={scale}
                onChange={(e) => set({ scale: Number(e.target.value) })}
              >
                {[1, 0.5, 0.25].map((v) => (
                  <option key={v} value={v}>
                    {Math.round(v * 100)}%
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Format
              <select
                className="ml-1 inline h-9 rounded-md border bg-background px-2 text-sm"
                value={format}
                onChange={(e) => set({ format: e.target.value as FrameGrabSettings['format'] })}
              >
                <option value="png">PNG (lossless)</option>
                <option value="jpeg">JPEG (smaller)</option>
                <option value="webp">WebP (smallest)</option>
              </select>
            </label>
            {format !== 'png' && (
              <label className="text-xs font-medium text-muted-foreground">
                {format === 'jpeg' ? 'JPEG' : 'WebP'} quality{' '}
                <span className="font-mono">{Math.round(quality * 100)}%</span>
                <input
                  type="range"
                  className="ml-2 w-28 accent-[oklch(0.55_0.14_190)]"
                  min={0.3}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => set({ quality: Number(e.target.value) })}
                  aria-label="Encoding quality for lossy formats"
                  aria-valuetext={`${Math.round(quality * 100)} percent`}
                />
              </label>
            )}
          </div>

          {/* contact sheet */}
          {frames.length > 0 && (
            <div role="status" className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">
                  {frames.length} frame{frames.length > 1 ? 's' : ''} ·{' '}
                  {formatBytes(frames.reduce((a, f) => a + f.size, 0))}
                </span>
                {frames.length > 1 && (
                  <Button variant="outline" size="sm" onClick={downloadAll} disabled={!!busy}>
                    <Download className="size-4" aria-hidden="true" />
                    {busy === 'Packing ZIP…' ? 'Packing…' : 'Download all as ZIP'}
                  </Button>
                )}
                <TwoStepClear
                  question="Erase all grabbed frames?"
                  onErase={() =>
                    setFrames((prev) => {
                      for (const f of prev) URL.revokeObjectURL(f.url)
                      return []
                    })
                  }
                  testId="frame-grab-clear"
                  trigger={
                    <>
                      <Trash2 className="size-4" aria-hidden="true" /> Clear
                    </>
                  }
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground" data-testid="grab-capnote">
                The tray holds at most 120 frames — extra grabs beyond that are dropped, and the button on each tile discards that one frame. The ZIP export packs whatever the tray holds.
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {frames.map((f) => (
                  <li key={`${f.t}-${f.url}`} className="group relative overflow-hidden rounded-lg border bg-muted/30">
                    <img src={f.url} alt={`Frame at ${f.t.toFixed(2)}s`} className="aspect-video w-full bg-black/40 object-contain" />
                    <button
                      type="button"
                      className="absolute right-1 top-1 inline-flex size-11 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background"
                      aria-label={`Discard frame at ${f.t.toFixed(2)}s`}
                      data-testid="frame-grab-discard"
                      onClick={() => discardFrame(f.url)}
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                    <div className="flex items-center justify-between px-2 py-1.5 text-xs">
                      <span className="font-mono text-muted-foreground">{f.t.toFixed(2)}s</span>
                      <button
                        className="font-medium text-primary underline underline-offset-2"
                        onClick={() => downloadBlob(f.blob, `frame-${f.t.toFixed(2)}s.${f.ext}`)}
                      >
                        {f.ext.toUpperCase()}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {busy && busy !== 'Packing ZIP…' && (
        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {busy}
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="Frames are decoded and drawn in this tab — the video never leaves this device and nothing is uploaded. What you grab stays in your downloads folder. Your grabber settings stay in this browser (sow-framegrab-settings-v1)." />
    </div>
  )
}
