'use client'

// Crop Video — keep a rectangular region of the frame, on this device via
// ffmpeg.wasm (crop filter + x264 CRF 20 veryfast, audio stream-copied). W/H
// are forced even (floor to even — encoders need even sizes) and everything is
// clamped to the probe's reported dimensions. Ratio presets recompute a
// centered crop. Before the encode runs, a proof frame grabbed from your own
// file is drawn on a canvas with everything OUTSIDE the crop rect dimmed, so
// the kept region is visible up front. The engine (~32 MB) self-hosts from
// /ffmpeg and the browser cache serves it after the first load. Files never
// leave the tab.

import { useCallback, useEffect, useState } from 'react'
import { Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

type RatioId = 'source' | '16:9' | '1:1' | '9:16' | '4:5' | 'custom'

interface CropRect {
  w: number
  h: number
  x: number
  y: number
}

interface CropSettings {
  /** The persisted preference is the ratio preset; the numeric rect is a
   *  per-file selection (clamped to whatever file is loaded), like the
   *  studio's trim range — a selection, not a setting. 'custom' is set
   *  whenever a number field is edited by hand. */
  ratio: RatioId
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: CropSettings = {
  ratio: 'source',
}

const RATIOS: Array<{ id: Exclude<RatioId, 'custom'>; label: string; rw: number; rh: number }> = [
  { id: 'source', label: 'Source', rw: 0, rh: 0 },
  { id: '16:9', label: '16:9', rw: 16, rh: 9 },
  { id: '1:1', label: '1:1', rw: 1, rh: 1 },
  { id: '9:16', label: '9:16', rw: 9, rh: 16 },
  { id: '4:5', label: '4:5', rw: 4, rh: 5 },
]

function floorEven(v: number): number {
  return Math.max(2, Math.floor(v / 2) * 2)
}

function clampInt(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo
  return Math.max(lo, Math.min(hi, Math.floor(v)))
}

/** Largest centered crop of the given ratio that fits the source; even sizes. */
function cropForRatio(srcW: number, srcH: number, ratio: Exclude<RatioId, 'custom'>): CropRect {
  if (ratio === 'source') {
    return { w: floorEven(srcW), h: floorEven(srcH), x: 0, y: 0 }
  }
  const def = RATIOS.find((r) => r.id === ratio)
  if (!def) return { w: floorEven(srcW), h: floorEven(srcH), x: 0, y: 0 }
  let w = srcW
  let h = (srcW * def.rh) / def.rw
  if (h > srcH) {
    h = srcH
    w = (srcH * def.rw) / def.rh
  }
  const ew = floorEven(w)
  const eh = floorEven(h)
  return {
    w: ew,
    h: eh,
    x: clampInt((srcW - ew) / 2, 0, Math.max(0, srcW - ew)),
    y: clampInt((srcH - eh) / 2, 0, Math.max(0, srcH - eh)),
  }
}

/** Proof canvas: the grabbed frame with everything outside the crop rect
 *  dimmed and the kept region outlined — the real keep/drop split, drawn
 *  before the encode runs. */
function renderCropProof(dataUrl: string, rect: CropRect): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = img.naturalWidth
      c.height = img.naturalHeight
      if (!c.width || !c.height) {
        reject(new Error('no frame'))
        return
      }
      const ctx = c.getContext('2d')
      if (!ctx) {
        reject(new Error('canvas unavailable'))
        return
      }
      ctx.drawImage(img, 0, 0)
      const { x, y, w, h } = rect
      ctx.fillStyle = 'rgba(0, 0, 0, 0.62)'
      ctx.fillRect(0, 0, c.width, Math.max(0, y))
      ctx.fillRect(0, y + h, c.width, Math.max(0, c.height - y - h))
      ctx.fillRect(0, y, Math.max(0, x), h)
      ctx.fillRect(x + w, y, Math.max(0, c.width - x - w), h)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'
      ctx.lineWidth = 2
      ctx.strokeRect(x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2))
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

export function VideoCropTool() {
  // the ratio preset, persisted in this browser (sow-videocrop-settings-v1)
  // and restored on mount. The numeric crop rect is per-file — recomputed from
  // the source dimensions, never persisted (the file is not a setting).
  const [settings, set] = useToolSettings('videocrop', DEFAULTS)
  const { ratio } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [file, setFile] = useState<File | null>(null)
  const [meta, setMeta] = useState<VideoMeta | null>(null)
  const [scrubT, setScrubT] = useState(0)
  const [rect, setRect] = useState<CropRect>({ w: 0, h: 0, x: 0, y: 0 })
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [proof, setProof] = useState<string | null>(null)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  function acceptFile(next: File | null) {
    setFile(next)
    setMeta(null)
    setScrubT(0)
    setRect({ w: 0, h: 0, x: 0, y: 0 })
    setProof(null)
    setResult(null)
    setError('')
  }

  // Probe metadata arrives from the video element's loadedmetadata event: seed
  // the rect (ratio applied, clamped to this file) and pick the default proof
  // moment. A persisted 'custom' ratio has no geometry to apply — full frame.
  function handleMeta(m: VideoMeta) {
    setMeta(m)
    setRect(cropForRatio(m.width, m.height, ratio === 'custom' ? 'source' : ratio))
    setScrubT(clampTime(Math.min(0.5, m.duration / 2), m.duration))
  }

  function applyRatio(r: Exclude<RatioId, 'custom'>) {
    set({ ratio: r })
    if (meta && meta.width > 0) setRect(cropForRatio(meta.width, meta.height, r))
  }

  // Proof frame — grabbed at the scrub time, dimmed outside the crop rect.
  // Debounced so scrubbing and number edits do not seek per keystroke;
  // setState happens only inside the deferred timeout, never in the effect body.
  useEffect(() => {
    if (!file || !meta || meta.width === 0) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const frame = await grabFrame(file, scrubT)
          if (cancelled) return
          const rendered = await renderCropProof(frame.dataUrl, rect)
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
  }, [file, meta, scrubT, rect])

  const setW = useCallback((v: number) => {
    const max = meta ? floorEven(meta.width) : 9998
    const w = floorEven(Math.min(v, max))
    setRect((r) => ({ ...r, w, x: clampInt(r.x, 0, Math.max(0, (meta?.width ?? w) - w)) }))
  }, [meta])

  const setH = useCallback((v: number) => {
    const max = meta ? floorEven(meta.height) : 9998
    const h = floorEven(Math.min(v, max))
    setRect((r) => ({ ...r, h, y: clampInt(r.y, 0, Math.max(0, (meta?.height ?? h) - h)) }))
  }, [meta])

  const setX = useCallback((v: number) => {
    setRect((r) => ({ ...r, x: clampInt(v, 0, Math.max(0, (meta?.width ?? r.w) - r.w)) }))
  }, [meta])

  const setY = useCallback((v: number) => {
    setRect((r) => ({ ...r, y: clampInt(v, 0, Math.max(0, (meta?.height ?? r.h) - r.h)) }))
  }, [meta])

  async function run() {
    if (!file || busy || !meta) return
    if (file.size > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`That video is ${formatBytes(file.size)} — ${MAX_INPUT_LINE}`)
      return
    }
    const outOfBounds =
      rect.w < 2 ||
      rect.h < 2 ||
      rect.w % 2 !== 0 ||
      rect.h % 2 !== 0 ||
      rect.x < 0 ||
      rect.y < 0 ||
      rect.x + rect.w > meta.width ||
      rect.y + rect.h > meta.height
    if (outOfBounds) {
      setError(`The crop rect is out of bounds for the source (${meta.width}×${meta.height}) — pick a ratio preset or fix W/H/X/Y.`)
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
        '-vf', `crop=${rect.w}:${rect.h}:${rect.x}:${rect.y}`,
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
        filename: `cropped-${rect.w}x${rect.h}-${file.name.replace(/\.[^.]+$/, '') || 'video'}.mp4`,
        note: `Kept region ${rect.w}×${rect.h}px at (${rect.x}, ${rect.y}) — re-encoded (x264 CRF 20), audio stream-copied. Everything outside the rect is cut away.`,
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

  const rectReady =
    meta !== null && rect.w >= 2 && rect.h >= 2 && rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= meta.width && rect.y + rect.h <= meta.height

  return (
    <div className="flex flex-col gap-4" data-testid="video-crop-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SampleClipButton onSample={(f) => acceptFile(f)} testId="video-crop-sample" />
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => acceptFile(files[0] ?? null)}
          accept="video/*"
          multiple={false}
          title="Drop a video to crop"
          hint="Clamped to the source, even sizes, proof of the kept region first"
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <VideoProbe
            file={file}
            seekTo={scrubT}
            onMeta={handleMeta}
            onScrub={setScrubT}
            testId="video-crop-probe"
          />
          {proof && (
            <figure data-testid="video-crop-proof" className="flex flex-col items-start gap-1">
              <img
                src={proof}
                alt="Proof of the crop: dimmed outside the kept region"
                className="max-h-80 w-auto self-center rounded-lg border bg-black"
              />
              <figcaption className="text-xs text-muted-foreground">
                Proof frame at {formatTimestamp(scrubT)} — rendered from your file before the encode runs. Dimmed areas are cut away; the bright rect is kept.
              </figcaption>
            </figure>
          )}
        </div>

        <div>
          <Label>Ratio preset — recomputes a centered crop</Label>
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Crop ratio presets">
            {RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={ratio === r.id}
                onClick={() => applyRatio(r.id)}
                data-testid={`video-crop-ratio-${r.id.replace(':', '-')}`}
                className={
                  ratio === r.id
                    ? 'rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground'
                    : 'rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <Label htmlFor="video-crop-w">Width (px, even)</Label>
            <Input
              id="video-crop-w"
              type="number"
              min={2}
              step={2}
              value={rect.w || ''}
              onChange={(e) => setW(Number(e.target.value))}
              disabled={!meta}
              data-testid="video-crop-w"
              className="mt-1"
              aria-label="Crop width in pixels, forced even"
            />
          </div>
          <div>
            <Label htmlFor="video-crop-h">Height (px, even)</Label>
            <Input
              id="video-crop-h"
              type="number"
              min={2}
              step={2}
              value={rect.h || ''}
              onChange={(e) => setH(Number(e.target.value))}
              disabled={!meta}
              data-testid="video-crop-h"
              className="mt-1"
              aria-label="Crop height in pixels, forced even"
            />
          </div>
          <div>
            <Label htmlFor="video-crop-x">X offset</Label>
            <Input
              id="video-crop-x"
              type="number"
              min={0}
              step={1}
              value={rect.x}
              onChange={(e) => setX(Number(e.target.value))}
              disabled={!meta}
              data-testid="video-crop-x"
              className="mt-1"
              aria-label="Crop left offset in pixels"
            />
          </div>
          <div>
            <Label htmlFor="video-crop-y">Y offset</Label>
            <Input
              id="video-crop-y"
              type="number"
              min={0}
              step={1}
              value={rect.y}
              onChange={(e) => setY(Number(e.target.value))}
              disabled={!meta}
              data-testid="video-crop-y"
              className="mt-1"
              aria-label="Crop top offset in pixels"
            />
          </div>
        </div>

        {meta && meta.width > 0 && (
          <p className="text-xs text-muted-foreground" data-testid="video-crop-rect">
            Keeping {rect.w}×{rect.h}px at ({rect.x}, {rect.y}) of a {meta.width}×{meta.height} source — sizes are forced even because encoders need even dimensions.
          </p>
        )}
        {file && !meta && (
          <p className="text-xs text-muted-foreground" role="status">
            Waiting for the probe to read the video&apos;s dimensions — if it never does, this browser cannot decode the file.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void run()} disabled={!file || busy || !rectReady} data-testid="video-crop-run" className="min-h-[44px]">
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" /> {busy ? 'Cropping…' : 'Crop video'}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="video-crop-cancel">
              Cancel
            </Button>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Cropping" />}
      {error && <FfmpegAlert message={error} testId="video-crop-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={file?.size}
          note={result.note}
          testId="video-crop-result"
        />
      )}

      <PrivacyStrip detail="Cropping and re-encoding run on your CPU in this tab via ffmpeg.wasm — the video never uploads, only the ratio preset is stored (sow-videocrop-settings-v1, never the files or the crop numbers), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default VideoCropTool
