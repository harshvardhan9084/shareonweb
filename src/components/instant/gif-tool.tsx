'use client'

// GIF Studio — two local jobs: video → GIF (sampled from the browser's video
// decoder, quantized per frame with gifenc) and GIF → smaller GIF (decoded
// with gifuct-js, scaled + frame-skipped, re-encoded). No upload anywhere.
// Doctrine: DESIGN.md at the repo root.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Film, Loader2, Scissors } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { downloadBlob, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Mode = 'idle' | 'video' | 'shrink'

// The gifenc module type — the library ships no .d.ts; src/types/gifenc.d.ts
// declares the surface this app uses. The module rides in its own chunk and
// is awaited inside the async encode runs, so its functions reach the
// module-scope encodeFrame below as parameters.

// 8×8 Bayer matrix, normalized to ±strength — ordered dithering that keeps
// gradients smooth in 256 colors without smearing edges.
const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
]

function bayerDither(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  strength: number,
): void {
  for (let i = 0; i < data.length; i += 4) {
    const p = i >> 2
    const px = p % width
    const py = ((p / width) | 0) % 8
    const d = (BAYER[py][px % 8] / 64 - 0.5) * strength
    data[i] = Math.max(0, Math.min(255, data[i] + d))
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + d))
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + d))
  }
}

/** Encode an RGBA ImageData to an indexed GIF frame via a fresh palette. */
function encodeFrame(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  delayMs: number,
  dither: boolean,
  encoder: ReturnType<typeof import('gifenc').GIFEncoder>,
  quantize: typeof import('gifenc').quantize,
  applyPalette: typeof import('gifenc').applyPalette,
): void {
  const rgba = new Uint8Array(data.buffer.slice(0))
  if (dither) bayerDither(rgba, width, 48)
  const palette = quantize(rgba, 256, { format: 'rgb565' })
  const index = applyPalette(rgba, palette, 'rgb565')
  encoder.writeFrame(index, width, height, { palette, delay: delayMs, repeat: 0 })
}

// Playback speed multipliers — frames are sampled once over the trimmed
// range, then played faster or slower via the per-frame delay.
const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 3, 4]

// Quality presets — one click sets the two size-driving knobs together.
const VIDEO_QPRESETS = [
  { id: 'smaller', label: 'Smaller', width: 320, fps: 8 },
  { id: 'balanced', label: 'Balanced', width: 480, fps: 10 },
  { id: 'sharpest', label: 'Sharpest', width: 640, fps: 15 },
]

const SHRINK_QPRESETS = [
  { id: 'smaller', label: 'Smaller', scale: 0.5, frameSkip: 3 },
  { id: 'balanced', label: 'Balanced', scale: 0.75, frameSkip: 2 },
  { id: 'sharpest', label: 'Sharpest', scale: 1, frameSkip: 1 },
]

/** The GIF studio's encoding settings, persisted between visits
 *  (sow-gif-settings-v1): sampling rate, playback speed, width, dithering and
 *  the shrinker's scale/skip all restore where they were left. The source
 *  file and the clip range are per-file — payload and selection, not
 *  settings. Loop is not a control here: every GIF this tool writes carries
 *  an infinite-loop flag, which is what a loop needs to be on a page. */
interface GifSettings {
  fps: number
  speed: number
  width: number
  dither: boolean
  scale: number
  frameSkip: number
}

// Module-scope constant: the hook merges stored settings over it and its
// identity is part of the hook's memo deps — never inline an object literal.
const DEFAULTS: GifSettings = {
  fps: 10,
  speed: 1,
  width: 480,
  dither: true,
  scale: 0.5,
  frameSkip: 2,
}

interface GifResult {
  name: string
  blob: Blob
  frames: number
  srcSize: number
  outSize: number
  width: number
  height: number
}

// Decoded media parks on window while its tool mode is active (the video
// element for the GIF maker, the decoded frame list for the shrinker). Those
// holds pin hundreds of typed arrays, so they must be dropped on Start over,
// on a new ingest, and when the tool unmounts — never left dangling for the
// life of the tab.
function releaseWindowHolds(): void {
  const w = window as unknown as { __gifVideo?: HTMLVideoElement; __gifFrames?: unknown }
  delete w.__gifVideo
  delete w.__gifFrames
}

export function GifTool() {
  const [mode, setMode] = useState<Mode>('idle')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [result, setResult] = useState<GifResult | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // encoding settings, persisted in this browser (sow-gif-settings-v1) and
  // restored on mount — a second encode never re-enters its controls
  const [settings, set] = useToolSettings('gif', DEFAULTS)
  const { fps, speed, width, dither, scale, frameSkip } = settings

  // video→gif clip range (per-file selection — never persisted)
  const [duration, setDuration] = useState(0)
  const [start, setStart] = useState(0)
  const [clipLen, setClipLen] = useState(5)

  // ProofPair: the first sampled source frame next to the finished GIF, so
  // the sampled moment is visible against the result before download
  const [proofFrame, setProofFrame] = useState<string | null>(null)

  // Size-estimate basis: measured bytes-per-frame of the last real encode.
  const [vidDims, setVidDims] = useState<{ vw: number; vh: number } | null>(null)
  const [srcGif, setSrcGif] = useState<{ frames: number; w: number; h: number } | null>(null)
  const [lastVideo, setLastVideo] = useState<{ bpf: number; w: number; h: number; frames: number } | null>(null)
  const [lastShrink, setLastShrink] = useState<{ bpf: number; w: number; h: number; frames: number } | null>(null)

  const urlRef = useRef<string | null>(null)
  // Mirror of previewUrl: encode callbacks revoke the previous preview
  // through it (no stale closure), and the unmount effect releases whatever
  // is current without depending on state.
  const previewUrlRef = useRef<string | null>(null)
  // source video name — the video→GIF download derives its name from it
  const vidNameRef = useRef('')
  // Run id: Start over (or a new ingest) invalidates any encode still in
  // flight — its loop checks the id and gives up instead of repopulating
  // results after the reset. Same pattern as the PDF compressor.
  const runId = useRef(0)
  // Bumped after every ingest completes: each video ingest parks a fresh
  // element on window.__gifVideo, so the append effect below must re-run
  // even when the tool was already in video mode.
  const [videoEpoch, setVideoEpoch] = useState(0)
  // The setup-card host the parked video is appended into, plus the element
  // this effect currently attached — cleanup detaches exactly that element,
  // never whatever happens to be parked at cleanup time.
  const videoHostRef = useRef<HTMLDivElement | null>(null)
  const hostVideoRef = useRef<HTMLVideoElement | null>(null)

  const cleanup = () => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
      urlRef.current = null
    }
  }

  // Mint a fresh preview URL, revoking the previous one first — every encode
  // used to leak its predecessor's blob URL.
  const mintPreviewUrl = (blob: Blob) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const url = URL.createObjectURL(blob)
    previewUrlRef.current = url
    setPreviewUrl(url)
  }

  // Client-side nav away (or a hot remount) must release the source video
  // URL and whatever preview is on screen — cleanup() only runs on Start
  // over and re-ingest, never on unmount.
  useEffect(() => {
    return () => {
      // Invalidate any encode still in flight BEFORE revoking: its run-id
      // checks then fail, so it discards itself instead of minting a
      // preview URL (or repopulating results) after this teardown — the
      // finished GIF's blob would otherwise stay pinned by the ref, and
      // the seek loop would keep burning CPU.
      runId.current += 1
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      releaseWindowHolds()
    }
  }, [])

  // Show the source video: the parked element is appended into the setup
  // card so the moment can be picked visually (scrub + playhead) instead of
  // by typing blind numbers. Deferred one tick — the effect body only moves
  // DOM and mutates refs, it never setState. The element belongs to the
  // window hold; this moves it in and out of the DOM without destroying it,
  // so the encode loop and Start over keep working with the same node.
  useEffect(() => {
    if (mode !== 'video') return
    const timer = window.setTimeout(() => {
      const host = videoHostRef.current
      const video = (window as unknown as { __gifVideo?: HTMLVideoElement }).__gifVideo
      if (!host || !video) return
      video.controls = true
      video.muted = true
      video.playsInline = true
      video.className = 'w-full rounded-lg border bg-black object-contain'
      video.style.maxHeight = '360px'
      // Belt and braces: the host must never hold two sources at once.
      const prev = hostVideoRef.current
      if (prev && prev !== video && prev.parentElement === host) host.removeChild(prev)
      hostVideoRef.current = video
      if (!host.contains(video)) host.appendChild(video)
    }, 0)
    return () => {
      window.clearTimeout(timer)
      // Detach what THIS effect attached (its parent knows where it lives),
      // leaving the element itself alive for whatever still references it.
      const attached = hostVideoRef.current
      if (attached?.parentElement) attached.parentElement.removeChild(attached)
      hostVideoRef.current = null
    }
  }, [mode, videoEpoch])

  const startOver = () => {
    // Bumping the run id makes any encode still in flight abandon itself at
    // its next loop check — safe to click mid-run, no partial result lands.
    runId.current += 1
    setBusy(null)
    setMode('idle')
    setError(null)
    setResult(null)
    // The old preview is revoked, not just detached: Start over is a full
    // reset, and the unmount hook is the only other place it is released.
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewUrl(null)
    setProofFrame(null)
    setLastVideo(null)
    setLastShrink(null)
    cleanup()
    releaseWindowHolds()
  }

  // ------------------------------------------------------- routing ingest
  // One zone, both jobs: what was dropped decides the mode. A video goes to
  // the GIF maker, a GIF goes to the shrinker — no guessing by the user.
  const onFiles = useCallback(async (files: File[]) => {
    const f = files[0]
    runId.current += 1 // a fresh ingest supersedes any encode still running
    setError(null)
    setResult(null)
    setBusy('Reading…')
    cleanup()
    releaseWindowHolds() // drop the previous decode before parking a new one
    setLastVideo(null)
    setLastShrink(null)
    setVidDims(null)
    setSrcGif(null)
    setProofFrame(null)
    const isVideo = f.type.startsWith('video/')
    vidNameRef.current = isVideo ? f.name : ''
    // The video branch parks its object URL before the metadata await — the
    // catch below must release it when the ingest fails, or the rejected
    // video's blob leaks for the life of the tab.
    let sourceUrl: string | null = null
    try {
      if (isVideo) {
        const url = URL.createObjectURL(f)
        sourceUrl = url
        urlRef.current = url
        const video = document.createElement('video')
        video.muted = true
        video.playsInline = true
        video.preload = 'auto'
        video.src = url
        await new Promise<void>((resolve, reject) => {
          video.onloadedmetadata = () => resolve()
          video.onerror = () => reject(new Error('This browser could not decode the video. WebM always works; MP4/H.264 depends on the system.'))
          setTimeout(() => reject(new Error('The video took too long to open; try a smaller file.')), 15000)
        })
        const dur = video.duration
        if (!Number.isFinite(dur) || dur <= 0) {
          throw new Error('The video reported no duration; it may be a live stream or damaged file.')
        }
        setMode('video')
        setDuration(dur)
        setVidDims({ vw: video.videoWidth, vh: video.videoHeight })
        setStart(0)
        setClipLen(Math.min(10, Math.max(0.5, dur)))
        ;(window as unknown as { __gifVideo: HTMLVideoElement }).__gifVideo = video
      } else {
        // gifuct-js rides in its own chunk, loaded when a GIF actually lands.
        const { parseGIF, decompressFrames } = await import('gifuct-js')
        const buf = await f.arrayBuffer()
        const gif = parseGIF(buf)
        const frames = decompressFrames(gif, true)
        if (!frames.length) throw new Error('The GIF contains no frames.')
        setMode('shrink')
        setSrcGif({ frames: frames.length, w: gif.lsd.width, h: gif.lsd.height })
        ;(window as unknown as { __gifFrames?: { frames: typeof frames; w: number; h: number; name: string; size: number } })
          .__gifFrames = { frames, w: gif.lsd.width, h: gif.lsd.height, name: f.name, size: f.size }
      }
    } catch (err) {
      // Failed ingest: release the parked source URL. Guarded — a newer
      // ingest may already have replaced (and revoked) it.
      if (sourceUrl && urlRef.current === sourceUrl) {
        URL.revokeObjectURL(sourceUrl)
        urlRef.current = null
      }
      setError(err instanceof Error ? err.message : 'Could not read that file.')
    } finally {
      setBusy(null)
      // Every ingest either parks a fresh video or releases the old one —
      // re-run the append effect so the host shows exactly what is parked.
      setVideoEpoch((v) => v + 1)
    }
  }, [])

  const makeGifFromVideo = useCallback(async () => {
    const video = (window as unknown as { __gifVideo?: HTMLVideoElement }).__gifVideo
    if (!video) return
    const id = ++runId.current
    setError(null)
    // The previous GIF stays on screen until this encode lands — a failed
    // or superseded run must never blank the last good result.
    setBusy('Capturing frames…')
    try {
      await new Promise((r) => setTimeout(r, 20))
      const vw = video.videoWidth
      const vh = video.videoHeight
      if (!vw || !vh) throw new Error('No video frames available.')
      const w = Math.min(width, vw) | 0
      const h = Math.max(2, Math.round((w / vw) * vh) | 0)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw new Error('Canvas is unavailable in this browser.')
      const len = Math.min(clipLen, duration - start)
      const frameCount = Math.max(1, Math.round(len * fps))
      // speed only changes playback: same sampled frames, shorter delay each
      const delayMs = Math.round(1000 / (fps * speed))
      // gifenc rides in its own chunk, loaded when an encode actually runs.
      const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
      const encoder = GIFEncoder()
      let firstFrame: string | null = null
      for (let i = 0; i < frameCount; i++) {
        if (runId.current !== id) return // Start over / new ingest superseded this run
        const t = start + (i * len) / frameCount
        await new Promise<void>((resolve) => {
          const done = () => {
            video.removeEventListener('seeked', done)
            resolve()
          }
          video.addEventListener('seeked', done)
          video.currentTime = Math.min(t, duration - 0.01)
          setTimeout(() => {
            video.removeEventListener('seeked', done)
            resolve()
          }, 3000)
        })
        ctx.drawImage(video, 0, 0, w, h)
        // ProofPair: capture the first sampled frame as drawn (no extra seek —
        // the canvas already holds it), shown next to the finished GIF below
        if (i === 0) firstFrame = canvas.toDataURL('image/png')
        encodeFrame(ctx.getImageData(0, 0, w, h).data, w, h, delayMs, dither, encoder, quantize, applyPalette)
        setBusy(`Capturing frames… ${i + 1}/${frameCount}`)
      }
      encoder.finish()
      const blob = new Blob([encoder.bytes() as unknown as BlobPart], { type: 'image/gif' })
      if (blob.size < 64) throw new Error('Encoding produced nothing; try a shorter range.')
      if (runId.current !== id) return // the tab reset mid-encode — do not repopulate results
      const srcBase = vidNameRef.current.replace(/\.[^.]+$/, '').trim() || 'shareonweb-clip'
      setResult({
        name: `${srcBase}.gif`,
        blob,
        frames: frameCount,
        srcSize: 0,
        outSize: blob.size,
        width: w,
        height: h,
      })
      setLastVideo({ bpf: blob.size / frameCount, w, h, frames: frameCount })
      setProofFrame(firstFrame)
      mintPreviewUrl(blob)
    } catch (err) {
      if (runId.current === id) setError(err instanceof Error ? err.message : 'GIF rendering failed.')
    } finally {
      if (runId.current === id) setBusy(null)
    }
  }, [start, clipLen, fps, speed, width, dither, duration])

  // Copy the visible playhead into Start — same clamp as the Start input,
  // so the clip still ends inside the video (near the end, the encoder's
  // effective length shortens to fit what remains).
  const setStartFromPlayhead = useCallback(() => {
    const video = (window as unknown as { __gifVideo?: HTMLVideoElement }).__gifVideo
    if (!video || !Number.isFinite(video.currentTime)) return
    setStart(Math.max(0, Math.min(video.currentTime, duration - 0.1)))
  }, [duration])

  // ------------------------------------------------------- gif → smaller
  const shrinkGif = useCallback(async () => {
    const held = (window as unknown as {
      __gifFrames?: { frames: Array<{ dims: { width: number; height: number; top: number; left: number }; delay: number; patch: Uint8ClampedArray; disposalType: number }>; w: number; h: number; name: string; size: number }
    }).__gifFrames
    if (!held) return
    const id = ++runId.current
    setError(null)
    // Previous result stays visible until the new encode lands (same
    // contract as the video→GIF run above).
    setBusy('Re-encoding…')
    try {
      await new Promise((r) => setTimeout(r, 20))
      const { frames, w, h, name, size } = held
      const outW = Math.max(2, Math.round(w * scale))
      const outH = Math.max(2, Math.round(h * scale))
      // full-size compositing canvas (handles frame patches + disposal)
      const comp = document.createElement('canvas')
      comp.width = w
      comp.height = h
      const compCtx = comp.getContext('2d', { willReadFrequently: true })
      if (!compCtx) throw new Error('Canvas is unavailable.')
      const out = document.createElement('canvas')
      out.width = outW
      out.height = outH
      const outCtx = out.getContext('2d', { willReadFrequently: true })
      if (!outCtx) throw new Error('Canvas is unavailable.')
      // gifenc rides in its own chunk, loaded when an encode actually runs.
      const { GIFEncoder, quantize, applyPalette } = await import('gifenc')
      const encoder = GIFEncoder()
      let kept = 0
      let pendingDelay = 0
      let prevDisposal = 0
      let savedPatch: ImageData | null = null
      let savedLeft = 0
      let savedTop = 0
      for (let i = 0; i < frames.length; i++) {
        if (runId.current !== id) return // Start over / new ingest superseded this run
        const fr = frames[i]
        const { width: pw, height: ph, top, left } = fr.dims
        // Disposal is applied one frame late, per the GIF spec: the PREVIOUS
        // frame's disposal method decides how the canvas is prepared before
        // this frame is composited. Type 3 restores the snapshot captured
        // before that frame was drawn, back at the rect it was captured at;
        // types 0/1 leave the canvas alone, and type 2 was already cleared
        // right after the previous frame's output draw.
        if (prevDisposal === 3 && savedPatch) compCtx.putImageData(savedPatch, savedLeft, savedTop)
        // This frame disposes to previous: snapshot its rect BEFORE it is
        // drawn. "Restore to previous" is the canvas as it was prior to
        // rendering this graphic, so the save must precede the compositing
        // below — saving afterwards would capture this frame's own pixels
        // and degrade disposal 3 into "do not dispose" (ghosting).
        if (fr.disposalType === 3) {
          savedPatch = compCtx.getImageData(left, top, pw, ph)
          savedLeft = left
          savedTop = top
        }
        const patch = new ImageData(new Uint8ClampedArray(fr.patch), pw, ph)
        compCtx.putImageData(patch, left, top)
        pendingDelay += fr.delay
        if (i % frameSkip === 0) {
          outCtx.drawImage(comp, 0, 0, w, h, 0, 0, outW, outH)
          encodeFrame(outCtx.getImageData(0, 0, outW, outH).data, outW, outH, pendingDelay, false, encoder, quantize, applyPalette)
          pendingDelay = 0
          kept++
          setBusy(`Re-encoding… ${kept}/${Math.ceil(frames.length / frameSkip)}`)
        }
        if (fr.disposalType === 2) {
          compCtx.clearRect(left, top, pw, ph)
        }
        prevDisposal = fr.disposalType
      }
      encoder.finish()
      const blob = new Blob([encoder.bytes() as unknown as BlobPart], { type: 'image/gif' })
      if (blob.size < 64) throw new Error('Encoding produced nothing.')
      if (runId.current !== id) return // the tab reset mid-encode — do not repopulate results
      setResult({
        name: name.replace(/\.gif$/i, '') + '-small.gif',
        blob,
        frames: kept,
        srcSize: size,
        outSize: blob.size,
        width: outW,
        height: outH,
      })
      setLastShrink({ bpf: blob.size / kept, w: outW, h: outH, frames: kept })
      mintPreviewUrl(blob)
    } catch (err) {
      if (runId.current === id) setError(err instanceof Error ? err.message : 'Shrinking failed.')
    } finally {
      if (runId.current === id) setBusy(null)
    }
  }, [scale, frameSkip])

  // Predicted size: measured bytes-per-frame of the last real encode,
  // rescaled by pixel area and frame count for the current settings.
  let videoPred: { w: number; h: number; frames: number; bytes: number } | null = null
  if (lastVideo && vidDims && vidDims.vw > 0) {
    const w = Math.min(width, vidDims.vw)
    const h = Math.max(2, Math.round((w / vidDims.vw) * vidDims.vh))
    const frames = Math.max(1, Math.round(Math.min(clipLen, Math.max(0, duration - start)) * fps))
    const bytes = lastVideo.bpf * ((w * h) / (lastVideo.w * lastVideo.h)) * frames
    videoPred = { w, h, frames, bytes }
  }
  let shrinkPred: { w: number; h: number; frames: number; bytes: number } | null = null
  if (lastShrink && srcGif) {
    const w = Math.max(2, Math.round(srcGif.w * scale))
    const h = Math.max(2, Math.round(srcGif.h * scale))
    const frames = Math.max(1, Math.ceil(srcGif.frames / frameSkip))
    const bytes = lastShrink.bpf * ((w * h) / (lastShrink.w * lastShrink.h)) * frames
    shrinkPred = { w, h, frames, bytes }
  }

  return (
    <div>
      {/* ------------------------------------------------------------ action */}
      {mode === 'idle' && (
        <DropZone
          onFiles={onFiles}
          accept="video/*,image/gif"
          multiple={false}
          title="Drop a video to make a GIF, or a GIF to shrink it"
          hint="The page routes by what you dropped · sampled, scaled and encoded locally"
        />
      )}

      {mode === 'video' && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Film className="size-4 text-primary" aria-hidden="true" />
            Video loaded: {duration.toFixed(1)} s available
            <Button variant="ghost" size="sm" className="ml-auto" onClick={startOver}>
              Start over
            </Button>
          </div>
          {/* Live source video: scrub it here, then pull the playhead into Start. The host renders nothing until the append effect attaches the parked element. */}
          <div ref={videoHostRef} data-testid="gif-video-host" className="mt-3" />
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <label className="text-xs font-medium text-muted-foreground">
                Start (s)
                <Input type="number" className="mt-1 h-9" step={0.1} min={0} max={duration} value={start}
                  onChange={(e) => setStart(Math.max(0, Math.min(Number(e.target.value), duration - 0.1)))} />
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-1.5 w-full min-h-11 px-2 text-xs"
                onClick={setStartFromPlayhead}
                aria-label="Set the clip start to the current playhead position of the video above"
                data-testid="gif-start-playhead"
              >
                Set start from playhead
              </Button>
            </div>
            <label className="text-xs font-medium text-muted-foreground">
              Length (s)
              <Input type="number" className="mt-1 h-9" step={0.5} min={0.5} max={Math.min(30, duration)} value={clipLen}
                onChange={(e) => setClipLen(Math.max(0.5, Math.min(Number(e.target.value), Math.min(30, duration - start))))} />
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Frame rate
              <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={fps}
                onChange={(e) => set({ fps: Number(e.target.value) })}>
                {[5, 8, 10, 12, 15, 20].map((v) => <option key={v} value={v}>{v} fps</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Speed
              <select data-testid="gif-speed" className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={speed}
                onChange={(e) => set({ speed: Number(e.target.value) })}>
                {SPEEDS.map((v) => <option key={v} value={v}>{v}×</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Width
              <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={width}
                onChange={(e) => set({ width: Number(e.target.value) })}>
                {[320, 480, 640, 800].map((v) => <option key={v} value={v}>{v} px</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3">
            <span className="text-xs font-medium text-muted-foreground">Quality preset (sets width and frame rate together)</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Quality preset" data-testid="gif-qpreset">
              {VIDEO_QPRESETS.map((p) => {
                const active = width === p.width && fps === p.fps
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => { set({ width: p.width, fps: p.fps }) }}
                    data-testid={`gif-qpreset-${p.id}`}
                    className={cn(
                      'min-h-[44px] rounded-md border px-4 text-sm font-medium transition-colors',
                      active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                    )}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground" data-testid="gif-sizeest">
              {videoPred && lastVideo
                ? `Estimated size for the current settings: about ${formatBytes(videoPred.bytes)} (${videoPred.frames} frames at ${videoPred.w}×${videoPred.h}), extrapolated from your last encode of ${lastVideo.frames} frames at ${lastVideo.w}×${lastVideo.h}. Content and dithering shift the real number; treat it as a rough guide.`
                : 'Encode once to see the size estimate; the prediction extrapolates from a real encode, so it needs one first.'}
            </p>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {speed === 1
              ? 'Speed 1× plays the sampled frames at the source pace.'
              : `Speed ${speed}× ${speed > 1 ? 'shortens' : 'lengthens'} playback: the same frames play ${speed}× as fast, so the GIF runs about ${(Math.max(0.1, Math.min(clipLen, duration - start)) / speed).toFixed(1)} s.`}
            {fps * speed > 50
              ? ' At this frame rate × speed the per-frame delay falls under the GIF format\'s ~20 ms floor, so browsers may play it slower than the math says.'
              : ''}
          </p>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-[var(--primary)]" checked={dither}
              onChange={(e) => set({ dither: e.target.checked })} />
            Bayer dithering (smooth gradients; off for flat art)
          </label>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={makeGifFromVideo} disabled={!!busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Scissors className="size-4" aria-hidden="true" />}
              {busy ?? `Make GIF (${Math.round(clipLen * fps)} frames)`}
            </Button>
            {result && (
              <Button variant="outline" onClick={() => downloadBlob(result.blob, result.name)}>
                <Download className="size-4" aria-hidden="true" />
                Download GIF · {formatBytes(result.blob.size)}
              </Button>
            )}
          </div>
        </div>
      )}

      {mode === 'shrink' && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Film className="size-4 text-primary" aria-hidden="true" />
            GIF loaded
            <Button variant="ghost" size="sm" className="ml-auto" onClick={startOver}>
              Start over
            </Button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs font-medium text-muted-foreground">
              Scale
              <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={scale}
                onChange={(e) => set({ scale: Number(e.target.value) })}>
                {[0.25, 0.5, 0.75, 1].map((v) => <option key={v} value={v}>{Math.round(v * 100)}%</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-muted-foreground">
              Frame skip
              <select className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm" value={frameSkip}
                onChange={(e) => set({ frameSkip: Number(e.target.value) })}>
                {[1, 2, 3, 4].map((v) => <option key={v} value={v}>{v === 1 ? 'Keep all frames' : `Keep every ${v}th`}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3">
            <span className="text-xs font-medium text-muted-foreground">Quality preset (sets scale and frame skip together)</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Quality preset" data-testid="gif-qpreset">
              {SHRINK_QPRESETS.map((p) => {
                const active = scale === p.scale && frameSkip === p.frameSkip
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => { set({ scale: p.scale, frameSkip: p.frameSkip }) }}
                    data-testid={`gif-qpreset-${p.id}`}
                    className={cn(
                      'min-h-[44px] rounded-md border px-4 text-sm font-medium transition-colors',
                      active ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                    )}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground" data-testid="gif-sizeest">
              {shrinkPred && lastShrink
                ? `Estimated size for the current settings: about ${formatBytes(shrinkPred.bytes)} (${shrinkPred.frames} frames kept at ${shrinkPred.w}×${shrinkPred.h}), extrapolated from your last encode of ${lastShrink.frames} frames at ${lastShrink.w}×${lastShrink.h}. Treat it as a rough guide.`
                : 'Encode once to see the size estimate; the prediction extrapolates from a real encode, so it needs one first.'}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={shrinkGif} disabled={!!busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Scissors className="size-4" aria-hidden="true" />}
              {busy ?? 'Shrink GIF'}
            </Button>
            {result && (
              <Button variant="outline" onClick={() => downloadBlob(result.blob, result.name)}>
                <Download className="size-4" aria-hidden="true" />
                Download · {formatBytes(result.blob.size)} (from {formatBytes(result.srcSize)})
              </Button>
            )}
          </div>
        </div>
      )}

      {busy && !mode.startsWith('video') && mode !== 'shrink' && (
        <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> {busy}
        </p>
      )}

      {result && (
        <div role="status" className="mt-4 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-medium">{result.name}</span>
            <span className="text-muted-foreground">
              {result.width}×{result.height}, {result.frames} frames, {formatBytes(result.outSize)}
            </span>
            {result.srcSize > 0 && (
              <span className={result.outSize < result.srcSize ? 'font-medium text-primary' : 'text-muted-foreground'}>
                {result.outSize < result.srcSize
                  ? `${Math.round((1 - result.outSize / result.srcSize) * 100)}% smaller`
                  : `${Math.round((result.outSize / result.srcSize - 1) * 100)}% larger; try a lower scale or more frame skip`}
              </span>
            )}
          </div>
          {previewUrl && (
            <div className="mt-3 flex flex-wrap items-start gap-4">
              {proofFrame && (
                <figure className="max-w-[45%]">
                  <img src={proofFrame} alt="First sampled frame of the source video" className="max-h-64 max-w-full rounded-lg border bg-[repeating-conic-gradient(var(--muted)_0%_25%,var(--background)_0%_50%)] bg-[length:16px_16px]" data-testid="gif-proof-source" />
                  <figcaption className="mt-1 text-xs text-muted-foreground">Source video, first sampled frame</figcaption>
                </figure>
              )}
              <figure className="max-w-[45%]">
                <img src={previewUrl} alt="Rendered GIF preview" className="max-h-64 max-w-full rounded-lg border bg-[repeating-conic-gradient(var(--muted)_0%_25%,var(--background)_0%_50%)] bg-[length:16px_16px]" />
                <figcaption className="mt-1 text-xs text-muted-foreground">The GIF result, {result.frames} frames</figcaption>
              </figure>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="Frames are captured by this browser's video engine and encoded with gifenc in this tab; the video or GIF never leaves this device, and nothing is uploaded to any server. Your encoding settings stay in this browser (sow-gif-settings-v1); the files never do." />
    </div>
  )
}
