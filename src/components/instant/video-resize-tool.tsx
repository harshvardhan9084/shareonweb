'use client'

// Resize Video — scale a clip to a fixed target width (aspect kept, height
// snapped even via scale=W:-2) and optionally retime to 30/24 fps, on this
// device via ffmpeg.wasm (x264 CRF 20 veryfast, audio stream-copied). When
// the target is wider than the source the page says so plainly: upscaling
// adds pixels, not detail. A proof frame drawn at the target size previews
// the geometry before the encode. The engine (~32 MB) self-hosts from /ffmpeg
// and the browser cache serves it after the first load. Files never leave the
// tab.

import { useEffect, useState } from 'react'
import { TriangleAlert, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  EngineStatusLine,
  FfmpegAlert,
  FfmpegProgress,
  SampleClipButton,
  VideoProbe,
  VideoResult,
  grabFrame,
  type VideoMeta,
} from '@/components/instant/video-kit'
import {
  MAX_INPUT_BYTES,
  MAX_INPUT_LINE,
  cancelFfmpeg,
  clampTime,
  consumeCancelled,
  formatTimestamp,
  getEngine,
  inputName,
  runFfmpeg,
  type EngineStatus,
} from '@/lib/ffmpeg-client'

type WidthChoice = 'keep' | 1920 | 1280 | 854 | 640 | 480
type FpsChoice = 'keep' | '30' | '24'

interface ResizeSettings {
  width: WidthChoice
  fps: FpsChoice
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: ResizeSettings = {
  width: 'keep',
  fps: 'keep',
}

const WIDTHS: readonly WidthChoice[] = [1920, 1280, 854, 640, 480]
const FPS_CHOICES: readonly FpsChoice[] = ['keep', '30', '24']

/** Draw the grabbed frame at the export's target size — the real output
 *  geometry (scale=W:-2 → height rounded to even), before the encode. */
function renderScaleProof(dataUrl: string, targetW: number): Promise<{ url: string; outH: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const sw = img.naturalWidth
      const sh = img.naturalHeight
      if (!sw || !sh) {
        reject(new Error('no frame'))
        return
      }
      const outH = Math.max(2, Math.round((sh * targetW) / sw / 2) * 2)
      const c = document.createElement('canvas')
      c.width = targetW
      c.height = outH
      const ctx = c.getContext('2d')
      if (!ctx) {
        reject(new Error('canvas unavailable'))
        return
      }
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(img, 0, 0, targetW, outH)
      resolve({ url: c.toDataURL('image/jpeg', 0.85), outH })
    }
    img.onerror = () => reject(new Error('frame decode failed'))
    img.src = dataUrl
  })
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function VideoResizeTool() {
  // target width + fps choice, persisted in this browser
  // (sow-videosizeresize-settings-v1) and restored on mount. The video file
  // itself is never persisted.
  const [settings, set] = useToolSettings('videosizeresize', DEFAULTS)
  const { width, fps } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState<VideoMeta | null>(null)
  const [scrubT, setScrubT] = useState(0)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [proof, setProof] = useState<{ url: string; outH: number } | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  function acceptFile(next: File | null) {
    setFile(next)
    setMeta(null)
    setScrubT(0)
    setProof(null)
    setResult(null)
    setError('')
  }

  function handleMeta(m: VideoMeta) {
    setMeta(m)
    setScrubT(clampTime(Math.min(0.5, m.duration / 2), m.duration))
  }

  // Proof frame — drawn at the target size when a numeric width is chosen;
  // nothing to prove with 'keep'. Debounced; setState happens only inside the
  // deferred timeout, never in the effect body.
  useEffect(() => {
    if (!file || !meta || meta.width === 0) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (width === 'keep') {
        if (!cancelled) setProof(null)
        return
      }
      void (async () => {
        try {
          const frame = await grabFrame(file, scrubT)
          if (cancelled) return
          const scaled = await renderScaleProof(frame.dataUrl, width)
          if (!cancelled) setProof(scaled)
        } catch {
          if (!cancelled) setProof(null)
        }
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [file, meta, scrubT, width])

  async function run() {
    if (!file || busy) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That video is ${formatBytes(file.size)} — ${MAX_INPUT_LINE}`)
      return
    }
    setError('')
    setResult(null)
    setBusy(true)
    setProgress(0)
    setEngineStatus('loading')
    try {
      try {
        await getEngine()
      } catch (e) {
        setEngineStatus('error')
        const msg = e instanceof Error ? e.message : 'engine failed to load'
        setError(`${msg}. Reload the page and try again — the engine loads once, then comes from cache.`)
        return
      }
      setEngineStatus('ready')
      const input = inputName(file)
      const output = 'output.mp4'
      const args = [
        '-i', input,
        ...(width !== 'keep' ? ['-vf', `scale=${width}:-2`] : []),
        ...(fps !== 'keep' ? ['-r', fps] : []),
        '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
        '-c:a', 'copy',
        '-movflags', '+faststart',
        output,
      ]
      const res = await runFfmpeg({
        files: [{ name: input, bytes: new Uint8Array(await file.arrayBuffer()) }],
        args,
        outputName: output,
        mime: 'video/mp4',
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `${width !== 'keep' ? `${width}w` : 'resized'}-${file.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`,
        note: `${width !== 'keep' ? `Scaled to ${width}px wide (aspect kept, height even via scale=${width}:-2)` : 'Width kept'}${fps !== 'keep' ? `, retimed to ${fps} fps` : ''} — re-encoded (x264 CRF 20), audio stream-copied.`,
      })
    } catch (e) {
      if (consumeCancelled()) {
        setEngineStatus('idle')
        setError('Canceled — the engine reloads on the next run.')
      } else {
        setError(e instanceof Error ? e.message : 'processing failed')
      }
    } finally {
      setBusy(false)
    }
  }

  const nothingToDo = width === 'keep' && fps === 'keep'
  const enlarging = meta !== null && meta.width > 0 && typeof width === 'number' && width > meta.width

  return (
    <div className="flex flex-col gap-4" data-testid="video-resize-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-resize-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to resize"
          hint="Fixed target widths, aspect kept — processed on this device"
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <VideoProbe
            file={file}
            seekTo={scrubT}
            onMeta={handleMeta}
            onScrub={setScrubT}
            testId="video-resize-probe"
          />
          {proof && (
            <figure data-testid="video-resize-proof" className="flex flex-col items-start gap-1">
              <img
                src={proof.url}
                alt={`Proof frame scaled to ${width} pixels wide`}
                className="max-h-80 w-auto self-center rounded-lg border bg-black"
              />
              <figcaption className="text-xs text-muted-foreground">
                Proof frame at {formatTimestamp(scrubT)} — drawn at the export&apos;s target size, {width}×{proof.outH}px (scale={width}:-2). Rendered from your file before the encode runs.
              </figcaption>
            </figure>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label>Target width (aspect kept)</Label>
            <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Target width presets">
              <button
                type="button"
                aria-pressed={width === 'keep'}
                onClick={() => set({ width: 'keep' })}
                data-testid="video-resize-width-keep"
                className={
                  width === 'keep'
                    ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                    : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                Keep
              </button>
              {WIDTHS.map((w) => (
                <button
                  key={w}
                  type="button"
                  aria-pressed={width === w}
                  onClick={() => set({ width: w })}
                  data-testid={`video-resize-width-${w}`}
                  className={
                    width === w
                      ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                      : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                  }
                >
                  {w}px
                </button>
              ))}
            </div>
            {meta && meta.width > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground" data-testid="video-resize-dims">
                Source is {meta.width}×{meta.height}px{typeof width === 'number' ? ` — target height lands at ${Math.max(2, Math.round((meta.height * width) / meta.width / 2) * 2)}px` : ''}.
              </p>
            )}
          </div>
          <div>
            <Label>Frame rate</Label>
            <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Frame rate">
              {FPS_CHOICES.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={fps === f}
                  onClick={() => set({ fps: f })}
                  data-testid={`video-resize-fps-${f}`}
                  className={
                    fps === f
                      ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                      : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                  }
                >
                  {f === 'keep' ? 'Keep' : `${f} fps`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {enlarging && (
          <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400" role="status" data-testid="video-resize-enlarge">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Target is wider than the source ({meta?.width}px) — upscaling adds pixels, not detail. The picture cannot gain sharpness it never had.
          </p>
        )}
        {nothingToDo && file && !busy && (
          <p className="text-xs text-muted-foreground" role="status">
            Pick a target width or a frame rate — with both on Keep there is nothing to change.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy || nothingToDo} data-testid="video-resize-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Resizing…' : 'Resize video'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-resize-cancel">
              Cancel
            </Button>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Resizing" />}
      {error && <FfmpegAlert message={error} testId="video-resize-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-resize-result"
        />
      )}

      <PrivacyStrip detail="Scaling and re-encoding run on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the width and fps choices are stored (sow-videosizeresize-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoResizeTool
