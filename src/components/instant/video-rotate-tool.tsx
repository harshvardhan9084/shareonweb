'use client'

// Rotate Video — 90° clockwise, 90° counter-clockwise, 180°, horizontal flip
// or vertical flip, on this device via ffmpeg.wasm. Rotation rewrites the
// frame geometry, so a re-encode is unavoidable — x264 CRF 20 veryfast, audio
// stream-copied. Before the encode runs, a proof frame grabbed from your own
// file is drawn through the SAME canvas transform the filter applies, so the
// proof shows the real result orientation. The engine (~32 MB) self-hosts from
// /ffmpeg, loads on first use, then the browser cache serves it. Files never
// leave the tab.

import { useEffect, useState } from 'react'
import { Zap } from 'lucide-react'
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

const OPS = [
  { id: 'cw', label: '90° clockwise', vf: 'transpose=1' },
  { id: 'ccw', label: '90° counter-clockwise', vf: 'transpose=2' },
  { id: 'r180', label: '180°', vf: 'hflip,vflip' },
  { id: 'hflip', label: 'Flip horizontal', vf: 'hflip' },
  { id: 'vflip', label: 'Flip vertical', vf: 'vflip' },
] as const

type RotateOp = (typeof OPS)[number]['id']

interface RotateSettings {
  op: RotateOp
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: RotateSettings = {
  op: 'cw',
}

function opVf(op: RotateOp): string {
  return OPS.find((o) => o.id === op)?.vf ?? 'transpose=1'
}

function opLabel(op: RotateOp): string {
  return OPS.find((o) => o.id === op)?.label ?? '90° clockwise'
}

/** Draw the grabbed frame through the same geometry the ffmpeg filter
 *  applies, so the proof is the real result orientation, not an approximation. */
function transformFrame(dataUrl: string, op: RotateOp): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const swap = op === 'cw' || op === 'ccw'
      const w = swap ? img.naturalHeight : img.naturalWidth
      const h = swap ? img.naturalWidth : img.naturalHeight
      if (!w || !h) {
        reject(new Error('no frame'))
        return
      }
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')
      if (!ctx) {
        reject(new Error('canvas unavailable'))
        return
      }
      ctx.save()
      if (op === 'cw') {
        ctx.translate(w, 0)
        ctx.rotate(Math.PI / 2)
      } else if (op === 'ccw') {
        ctx.translate(0, h)
        ctx.rotate(-Math.PI / 2)
      } else if (op === 'r180') {
        ctx.translate(w, h)
        ctx.rotate(Math.PI)
      } else if (op === 'hflip') {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      } else {
        ctx.translate(0, h)
        ctx.scale(1, -1)
      }
      ctx.drawImage(img, 0, 0)
      ctx.restore()
      resolve(c.toDataURL('image/jpeg', 0.85))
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

export function VideoRotateTool() {
  // the chosen operation, persisted in this browser
  // (sow-videorotate-settings-v1) and restored on mount. The video file and
  // the proof-frame time are per-file — a payload and a selection, not settings.
  const [settings, set] = useToolSettings('videorotate', DEFAULTS)
  const { op } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState<VideoMeta | null>(null)
  const [scrubT, setScrubT] = useState(0)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [proof, setProof] = useState<string | null>(null)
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

  // Probe metadata arrives from the video element's loadedmetadata event; this
  // picks the default proof moment (0.5s in, or mid-clip for short files).
  function handleMeta(m: VideoMeta) {
    setMeta(m)
    setScrubT(clampTime(Math.min(0.5, m.duration / 2), m.duration))
  }

  // Proof frame — grabbed at the scrub time, rendered through the same canvas
  // transform as the export, shown BEFORE the encode. Debounced so scrubbing
  // does not seek per tick; setState happens only inside the deferred timeout,
  // never in the effect body itself.
  useEffect(() => {
    if (!file || !meta || meta.width === 0) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const frame = await grabFrame(file, scrubT)
          if (cancelled) return
          const rendered = await transformFrame(frame.dataUrl, op)
          if (!cancelled) setProof(rendered)
        } catch {
          if (!cancelled) setProof(null)
        }
      })()
    }, 250)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [file, meta, scrubT, op])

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
        '-vf', opVf(op),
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
        filename: `${op}-${file.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`,
        note: `${opLabel(op)} — re-encoded (x264 CRF 20), audio stream-copied. ${op === 'cw' || op === 'ccw' ? 'Output dimensions are transposed (width and height swap).' : 'Output dimensions unchanged.'}`,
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

  const transposed = op === 'cw' || op === 'ccw'

  return (
    <div className="flex flex-col gap-4" data-testid="video-rotate-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-rotate-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to rotate or flip"
          hint="Sideways phone clips welcome — proof frame before the encode"
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <VideoProbe
            file={file}
            seekTo={scrubT}
            onMeta={handleMeta}
            onScrub={setScrubT}
            testId="video-rotate-probe"
          />
          {proof && (
            <figure data-testid="video-rotate-proof" className="flex flex-col items-start gap-1">
              <img
                src={proof}
                alt={`Proof of the ${opLabel(op)} result`}
                className="max-h-80 w-auto self-center rounded-lg border bg-black"
              />
              <figcaption className="text-xs text-muted-foreground">
                Proof frame at {formatTimestamp(scrubT)} — rendered from your file before the encode runs, through the same transform as the export.
              </figcaption>
            </figure>
          )}
        </div>

        <div>
          <Label>Rotation</Label>
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Rotation operation">
            {OPS.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={op === o.id}
                onClick={() => set({ op: o.id })}
                data-testid={`video-rotate-op-${o.id}`}
                className={
                  op === o.id
                    ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                    : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                {o.label}
              </button>
            ))}
          </div>
          {meta && meta.width > 0 && (
            <p className="mt-1.5 text-xs text-muted-foreground" data-testid="video-rotate-dims">
              Source {meta.width}×{meta.height} — output{' '}
              {transposed ? `${meta.height}×${meta.width} (transposed)` : `${meta.width}×${meta.height}`}.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy} data-testid="video-rotate-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Rotating…' : `Apply ${opLabel(op).toLowerCase()}`}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-rotate-cancel">
              Cancel
            </Button>
          )}
          {file && !busy && (
            <p className="text-xs text-muted-foreground">
              Rotation rewrites the frame geometry, so a re-encode is unavoidable — CRF 20 keeps it visually intact; the audio track is stream-copied untouched.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Rotating" />}
      {error && <FfmpegAlert message={error} testId="video-rotate-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-rotate-result"
        />
      )}

      <PrivacyStrip detail="Rotating and re-encoding run on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the chosen operation is stored (sow-videorotate-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoRotateTool
