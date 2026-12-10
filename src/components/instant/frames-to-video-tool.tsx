'use client'

// Frames to Video — turn 2–50 images into one MP4 slideshow, entirely on
// this device via ffmpeg.wasm. Every image is normalized client-side first:
// decoded with EXIF orientation honored, letterboxed onto a black canvas
// sized to the largest image's even-rounded dimensions, and written into the
// engine as frame000.png, frame001.png… so the image sequence reader picks
// the whole set up. The proof strip below shows the exact composited frames
// before the encode. The engine (~32 MB) self-hosts from /ffmpeg, loads on
// first use, then the browser cache serves it. Files never leave the tab.

import { useState } from 'react'
import { Film, Images, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import {
  EngineStatusLine,
  FfmpegAlert,
  FfmpegProgress,
  VideoResult,
} from '@/components/instant/video-kit'
import {
  MAX_INPUT_BYTES,
  MAX_INPUT_LINE,
  cancelFfmpeg,
  consumeCancelled,
  getEngine,
  runFfmpeg,
  type EngineStatus,
} from '@/lib/ffmpeg-client'

interface FramesSettings {
  /** Seconds each frame stays on screen: 0.5, 1, 1.5 or 2. */
  duration: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: FramesSettings = {
  duration: 1,
}

const DURATIONS: readonly number[] = [0.5, 1, 1.5, 2]
const MIN_FRAMES = 2
const MAX_FRAMES = 50
const PROOF_COUNT = 6

interface NormalizedFrame {
  name: string
  bytes: Uint8Array
  thumb: string
}

/** Round up to an even number — encoders want even dimensions. */
function evenUp(n: number): number {
  return Math.max(2, Math.round(n / 2) * 2)
}

function durTestId(d: number): string {
  return `frames-to-video-dur-${String(d).replace('.', '-')}`
}

/** Decode an image file with EXIF orientation honored, falling back to an
 *  HTMLImageElement when createImageBitmap is unavailable or refuses. */
async function decodeImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* fall through to the element path */
    }
  }
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('decode failed'))
    }
    img.src = url
  })
}

function sourceDims(src: ImageBitmap | HTMLImageElement): { w: number; h: number } {
  if ('naturalWidth' in src) return { w: src.naturalWidth, h: src.naturalHeight }
  return { w: src.width, h: src.height }
}

function releaseSource(src: ImageBitmap | HTMLImageElement): void {
  if ('close' in src) src.close()
}

/** Letterbox a decoded image onto a black canvas of the shared frame size. */
function letterbox(src: ImageBitmap | HTMLImageElement, W: number, H: number): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, W, H)
  const { w, h } = sourceDims(src)
  const scale = Math.min(W / w, H / h)
  const dw = Math.max(1, Math.round(w * scale))
  const dh = Math.max(1, Math.round(h * scale))
  ctx.drawImage(src, Math.round((W - dw) / 2), Math.round((H - dh) / 2), dw, dh)
  return canvas
}

function canvasToBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (!b) {
        reject(new Error('PNG export failed'))
        return
      }
      b.arrayBuffer()
        .then((ab) => resolve(new Uint8Array(ab)))
        .catch(reject)
    }, 'image/png')
  })
}

interface RunResult {
  blob: Blob
  filename: string
  note: string
}

export function FramesToVideoTool() {
  // per-frame duration, persisted in this browser
  // (sow-framestovideo-settings-v1) and restored on mount. The images
  // themselves are never persisted.
  const [settings, set] = useToolSettings('framestovideo', DEFAULTS)
  const { duration } = settings

  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle')
  const [frames, setFrames] = useState<NormalizedFrame[]>([])
  const [frameSize, setFrameSize] = useState<{ w: number; h: number } | null>(null)
  const [droppedCount, setDroppedCount] = useState(0)
  const [normalizing, setNormalizing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<RunResult | null>(null)
  const [error, setError] = useState('')

  async function acceptImages(list: File[]) {
    setError('')
    setResult(null)
    if (list.length < MIN_FRAMES) {
      setFrames([])
      setFrameSize(null)
      setDroppedCount(0)
      setError(`Pick at least ${MIN_FRAMES} images — a video needs a sequence.`)
      return
    }
    const kept = list.slice(0, MAX_FRAMES)
    setDroppedCount(list.length - kept.length)
    setNormalizing(true)
    try {
      // Pass 1: decode everything and size the shared frame to the largest.
      const decoded: Array<{ src: ImageBitmap | HTMLImageElement; file: File }> = []
      let maxW = 0
      let maxH = 0
      for (const file of kept) {
        try {
          const src = await decodeImage(file)
          const { w, h } = sourceDims(src)
          maxW = Math.max(maxW, w)
          maxH = Math.max(maxH, h)
          decoded.push({ src, file })
        } catch {
          setError(`${file.name} could not be decoded in this tab — it was skipped.`)
        }
      }
      if (decoded.length < MIN_FRAMES) {
        decoded.forEach(({ src }) => releaseSource(src))
        setFrames([])
        setFrameSize(null)
        return
      }
      const W = evenUp(maxW)
      const H = evenUp(maxH)
      // Pass 2: letterbox each onto the shared frame and keep the PNG bytes.
      // Names are renumbered with no gaps — the image sequence reader stops
      // at the first missing number, so failures must not leave holes.
      const built: NormalizedFrame[] = []
      for (const { src, file } of decoded) {
        const canvas = letterbox(src, W, H)
        releaseSource(src)
        if (!canvas) {
          setError(`${file.name} could not be composited — the canvas was unavailable.`)
          continue
        }
        built.push({
          name: `frame${String(built.length).padStart(3, '0')}.png`,
          bytes: await canvasToBytes(canvas),
          thumb: canvas.toDataURL('image/jpeg', 0.7),
        })
      }
      setFrames(built)
      setFrameSize({ w: W, h: H })
    } catch {
      setError('The images could not be normalized in this tab — try fewer or smaller files.')
    } finally {
      setNormalizing(false)
    }
  }

  async function run() {
    if (frames.length < MIN_FRAMES || busy) return
    const totalBytes = frames.reduce((acc, f) => acc + f.bytes.length, 0)
    if (totalBytes > MAX_INPUT_BYTES) {
      setResult(null)
      setError(`The frame set totals ${formatBytes(totalBytes)} — ${MAX_INPUT_LINE}`)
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
      const output = 'output.mp4'
      const args = [
        '-framerate', (1 / duration).toFixed(6),
        '-i', 'frame%03d.png',
        '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        output,
      ]
      const res = await runFfmpeg({
        files: frames.map((f) => ({ name: f.name, bytes: f.bytes })),
        args,
        outputName: output,
        mime: 'video/mp4',
        onProgress: (p) => setProgress(p),
      })
      setResult({
        blob: res.blob,
        filename: `${frames.length}-frames-video.mp4`,
        note: `${frames.length} letterboxed frames at ${duration}s each — ${(duration * frames.length).toFixed(1)}s video. Re-encoded (x264 CRF 20) for player compatibility.`,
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

  return (
    <div className="flex flex-col gap-4" data-testid="frames-to-video-tool">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Film className="h-4 w-4" aria-hidden="true" /> 2–50 images, one frame size, encoded here
        </span>
        <EngineStatusLine status={engineStatus} busy={busy} />
      </div>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <DropZone
          onFiles={(files) => void acceptImages(files)}
          accept="image/*"
          multiple
          title="Drop 2–50 images to build a video"
          hint="PNG, JPEG, WebP or GIF frames — normalized and encoded on this device"
        />

        {normalizing && (
          <p role="status" className="text-xs text-muted-foreground" data-testid="frames-to-video-reading">
            Reading and letterboxing the images…
          </p>
        )}

        {frames.length > 0 && frameSize && (
          <div role="status" className="flex flex-col gap-2" data-testid="frames-to-video-sheet">
            <p className="text-xs text-muted-foreground" data-testid="frames-to-video-framecount">
              {frames.length} frames on one {frameSize.w}×{frameSize.h} canvas
              {droppedCount > 0 ? ` (${droppedCount} dropped past the 50-frame cap)` : ''} — images are letterboxed to one frame
              size; the sheet you see is the frame you get.
            </p>
            <div className="flex gap-2 overflow-x-auto rounded-lg border bg-muted/30 p-2">
              {frames.slice(0, PROOF_COUNT).map((f, i) => (
                // data-URL thumbnails rendered inline — not served images
                <img
                  key={f.name}
                  src={f.thumb}
                  alt={`Frame ${i + 1} as it will appear`}
                  className="h-20 w-auto shrink-0 rounded border bg-black"
                  data-testid={`frames-to-video-frame-${i}`}
                />
              ))}
            </div>
            {frames.length > PROOF_COUNT && (
              <p className="text-xs text-muted-foreground">First {PROOF_COUNT} of {frames.length} frames shown.</p>
            )}
          </div>
        )}

        <div>
          <Label>Time per frame</Label>
          <div className="mt-2 flex gap-1.5 rounded-lg border bg-muted/40 p-1 w-fit" role="group" aria-label="Seconds per frame">
            {DURATIONS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={duration === d}
                onClick={() => set({ duration: d })}
                data-testid={durTestId(d)}
                className={
                  duration === d
                    ? 'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground'
                    : 'min-h-[44px] rounded-md px-4 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                {d}s
              </button>
            ))}
          </div>
          {frames.length > 0 && (
            <p className="mt-1.5 text-xs text-muted-foreground" data-testid="frames-to-video-estimate">
              {frames.length} × {duration}s = {(frames.length * duration).toFixed(1)}s of video.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => void run()}
            disabled={frames.length < MIN_FRAMES || normalizing || busy}
            data-testid="frames-to-video-run"
            className="min-h-[44px]"
          >
            <Zap className="mr-1 h-4 w-4" aria-hidden="true" />
            {busy ? 'Encoding…' : `Build the video (${frames.length} frames)`}
          </Button>
          {busy && (
            <Button variant="outline" className="min-h-[44px]" onClick={() => cancelFfmpeg()} data-testid="frames-to-video-cancel">
              Cancel
            </Button>
          )}
          {frames.length > 0 && !busy && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Images className="h-3.5 w-3.5" aria-hidden="true" /> Full re-encode at CRF 20 — one PNG per frame goes into the engine.
            </p>
          )}
        </div>
      </div>

      {busy && <FfmpegProgress progress={progress} label="Encoding frames" />}
      {error && <FfmpegAlert message={error} testId="frames-to-video-error" />}
      {result && (
        <VideoResult
          blob={result.blob}
          filename={result.filename}
          media="video"
          sourceBytes={frames.reduce((acc, f) => acc + f.bytes.length, 0)}
          note={result.note}
          testId="frames-to-video-result"
        />
      )}

      <PrivacyStrip detail="Decoding, letterboxing and the encode run on your CPU in this tab via ffmpeg.wasm — the images never upload, only the per-frame duration is stored (sow-framestovideo-settings-v1, never the files), and the engine (~32 MB) is fetched once from this site, then cached." />
    </div>
  )
}

export default FramesToVideoTool
