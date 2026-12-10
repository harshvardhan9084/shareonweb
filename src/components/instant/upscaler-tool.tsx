'use client'

// Image Upscaler — stepped high-quality resampling (2× doubling stages) in
// three honest algorithms: photo (smooth, the classic pipeline), pixel art
// (nearest-neighbour at every step, no sharpening) and crisp (a lighter
// unsharp pass for screenshots and text), all on canvases in this tab.
// Honest about what it is: careful resampling + sharpening, not AI SR.
// The result re-renders automatically (debounced) whenever a control changes,
// and the previous output stays on screen until the new one replaces it.
// Doctrine: DESIGN.md at the repo root.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Expand, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { downloadBlob, DropZone, formatBytes, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

interface Source {
  id: number
  name: string
  bitmap: ImageBitmap | HTMLImageElement
  width: number
  height: number
  size: number
}

interface Upscaled {
  blob: Blob
  ext: 'png' | 'jpg' | 'webp'
  width: number
  height: number
}

/** The three resample recipes behind the Algorithm control. */
type UpscaleAlgorithm = 'photo' | 'pixel' | 'crisp'

/** Render settings persisted under sow-upscale-settings-v1: the algorithm,
 *  the enlarge factor (or exact width), sharpening strength and the export
 *  format/quality. The source image and the result never persist — payload,
 *  not panel. The exact-width field is re-derived per upload (it is geometry
 *  of the specific source), while algorithm/factor/strength/format ride
 *  across sessions. */
interface UpscalerSettings {
  factor: number
  targetWidth: number | ''
  widthText: string
  strength: number
  algorithm: UpscaleAlgorithm
  fmt: 'png' | 'jpg' | 'webp'
  quality: number
}

const DEFAULTS: UpscalerSettings = {
  factor: 2,
  targetWidth: '',
  widthText: '',
  strength: 0.5,
  algorithm: 'photo',
  fmt: 'png',
  quality: 0.9,
}

/** Labels for the Algorithm segmented control — each name says what the
 *  recipe actually does, nothing more. */
const ALGORITHMS: { value: UpscaleAlgorithm; label: string }[] = [
  { value: 'photo', label: 'Photo (smooth)' },
  { value: 'pixel', label: 'Pixel art (nearest)' },
  { value: 'crisp', label: 'Crisp (sharper)' },
]

/**
 * Unsharp mask on raw pixels: blur = box blur radius 1 (cheap, separable),
 * out = px + amount * (px - blur). `amount` 0 disables. Only the RGB channels
 * are blended — the alpha byte is never written, so transparency survives
 * (a sharpened logo keeps its transparent background).
 */
function unsharp(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number): void {
  if (amount <= 0) return
  const img = ctx.getImageData(0, 0, w, h)
  const src = img.data
  const blurred = new Float32Array(src.length)
  // separable box blur, radius 1
  const tmp = new Float32Array(src.length)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      for (let c = 0; c < 3; c++) {
        const l = x > 0 ? src[i - 4 + c] : src[i + c]
        const r = x < w - 1 ? src[i + 4 + c] : src[i + c]
        tmp[i + c] = (l + src[i + c] + r) / 3
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      for (let c = 0; c < 3; c++) {
        const u = y > 0 ? tmp[i - w * 4 + c] : tmp[i + c]
        const d = y < h - 1 ? tmp[i + w * 4 + c] : tmp[i + c]
        blurred[i + c] = (u + tmp[i + c] + d) / 3
        src[i + c] = Math.max(0, Math.min(255, src[i + c] + amount * (src[i + c] - blurred[i + c])))
      }
      // alpha (src[i + 3]) is deliberately left untouched — clamping it to
      // 255 here used to export transparent logos with opaque corners.
    }
  }
  ctx.putImageData(img, 0, 0)
}

/** Progressive resample: double (or halve-jump) toward the target in stages.
 *  `smooth` switches the interpolation per stage: true keeps the high-quality
 *  bilinear-ish path, false forces nearest-neighbour at every step so pixel
 *  art keeps its hard edges. */
function steppedResize(
  source: ImageBitmap | HTMLImageElement | HTMLCanvasElement,
  targetW: number,
  targetH: number,
  smooth: boolean,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  let curW = source instanceof ImageBitmap ? source.width : 'naturalWidth' in source ? source.naturalWidth || source.width : source.width
  let curH = source instanceof ImageBitmap ? source.height : 'naturalHeight' in source ? source.naturalHeight || source.height : source.height
  let cur: ImageBitmap | HTMLImageElement | HTMLCanvasElement = source
  while (curW * 2 <= targetW) {
    const next = document.createElement('canvas')
    next.width = curW * 2
    next.height = curH * 2
    const nctx = next.getContext('2d')
    if (!nctx) break
    nctx.imageSmoothingEnabled = smooth
    if (smooth) nctx.imageSmoothingQuality = 'high'
    nctx.drawImage(cur as CanvasImageSource, 0, 0, next.width, next.height)
    cur = next
    curW = next.width
    curH = next.height
  }
  const out = document.createElement('canvas')
  out.width = targetW
  out.height = targetH
  const octx = out.getContext('2d', { willReadFrequently: true })
  if (!octx) throw new Error('Canvas is unavailable in this browser.')
  octx.imageSmoothingEnabled = smooth
  if (smooth) octx.imageSmoothingQuality = 'high'
  octx.drawImage(cur as CanvasImageSource, 0, 0, targetW, targetH)
  return { canvas: out, ctx: octx }
}

export function UpscalerTool() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [source, setSource] = useState<Source | null>(null)
  // Settings memory (sow-upscale-settings-v1): algorithm, factor, sharpening
  // and export format/quality restore on reopen; the exact-width fields are
  // re-derived for each new upload (see onFiles).
  const [settings, set] = useToolSettings<UpscalerSettings>('upscale', DEFAULTS)
  const { factor, targetWidth, widthText, strength, algorithm, fmt, quality } = settings
  const [result, setResult] = useState<Upscaled | null>(null)
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null)
  const [afterUrl, setAfterUrl] = useState<string | null>(null)
  const srcUrlRef = useRef<string | null>(null)
  // The committed source's bitmap, mirrored for close-on-replace:
  // ImageBitmaps hold native memory only .close() releases, and the commit
  // points (a new file adopted, Start over) need the previous one.
  const sourceBitmapRef = useRef<ImageBitmap | HTMLImageElement | null>(null)
  // Mirror of afterUrl so re-renders and the unmount effect can revoke the
  // current result URL without depending on state.
  const afterUrlRef = useRef<string | null>(null)
  // Monotonic id minted per loaded source — part of the resize-cache key, so
  // a new image can never reuse the previous image's cached canvas.
  const sourceIdRef = useRef(0)
  // Monotonic token minted per DROP attempt: when two drops decode
  // concurrently, the slower finisher compares tokens and discards itself
  // instead of revoking the newer file's URL under a still-displayed image.
  // Kept separate from sourceIdRef, which must keep matching the displayed
  // source's id for the render guards (a failed decode must not touch it).
  const dropIdRef = useRef(0)
  // Monotonic render-run id: every run bumps it; async completions compare
  // and discard themselves when a newer run (or a new upload) took over.
  const runIdRef = useRef(0)
  // Parameters of the most recently STARTED render. The debounced effect
  // skips itself when the Upscale button already ran these exact parameters.
  const lastSigRef = useRef<string | null>(null)
  // Cache of the expensive stepped-resize output, keyed by geometry only
  // (source id | factor | target width). Sharpening/format/quality changes
  // reuse it and repeat only the sharpen + encode steps.
  const resizeCacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null)
  // True once the user hand-sets a target width — the choice then survives
  // across files instead of being reset to 2× on every upload.
  const userSetWidthRef = useRef(false)

  // Drop the cached resize canvas. HTMLCanvasElement has no close(), so
  // zeroing its dimensions releases the backing store eagerly.
  const releaseResizeCache = useCallback(() => {
    const cached = resizeCacheRef.current
    if (cached) {
      cached.canvas.width = 0
      cached.canvas.height = 0
      resizeCacheRef.current = null
    }
  }, [])

  // Bumping the run id from a stable callback, not inside the cleanup body:
  // the lint rule forbids touching a ref's .current in a cleanup, and the
  // unmount bump is what stops an in-flight render from adopting state —
  // and keeping its blob URL alive — after this component is gone.
  const bumpRunId = useCallback(() => {
    runIdRef.current += 1
  }, [])

  // Client-side navigation away used to keep both the source image and the
  // latest result alive in blob memory for the life of the tab.
  useEffect(() => {
    return () => {
      if (srcUrlRef.current) URL.revokeObjectURL(srcUrlRef.current)
      if (afterUrlRef.current) URL.revokeObjectURL(afterUrlRef.current)
      if (sourceBitmapRef.current instanceof ImageBitmap) sourceBitmapRef.current.close()
      releaseResizeCache()
      bumpRunId()
    }
  }, [releaseResizeCache, bumpRunId])

  const onFiles = useCallback(
    async (files: File[]) => {
      const f = files[0]
      if (!f) return
      // A new upload invalidates any render still in flight and frees the
      // geometry cache — nothing from the previous image may leak into it.
      runIdRef.current += 1
      // Claim the drop token up front: when two drops decode concurrently,
      // the slower finisher must not win and revoke the newer file's URL
      // under a still-displayed image.
      const myDrop = ++dropIdRef.current
      releaseResizeCache()
      setBusy(false)
      setError(null)
      const url = URL.createObjectURL(f)
      try {
        let bitmap: ImageBitmap | HTMLImageElement
        let width: number
        let height: number
        if ('createImageBitmap' in window) {
          bitmap = await createImageBitmap(f, { imageOrientation: 'from-image' })
          width = bitmap.width
          height = bitmap.height
        } else {
          const img = new Image()
          img.src = url
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve()
            img.onerror = () => reject(new Error('This file could not be decoded as an image.'))
          })
          bitmap = img
          width = img.naturalWidth
          height = img.naturalHeight
        }
        // A newer drop took over while this one decoded — discard it: the
        // decoded bitmap and the object URL belong to a losing file.
        if (dropIdRef.current !== myDrop) {
          if (bitmap instanceof ImageBitmap) bitmap.close()
          URL.revokeObjectURL(url)
          return
        }
        // Commit point: the file decoded, so only now is the previous
        // image's URL and result dropped. A failed decode keeps everything
        // the user had on screen.
        if (srcUrlRef.current) URL.revokeObjectURL(srcUrlRef.current)
        srcUrlRef.current = url
        setBeforeUrl(url)
        if (afterUrlRef.current) {
          URL.revokeObjectURL(afterUrlRef.current)
          afterUrlRef.current = null
        }
        setResult(null)
        setAfterUrl(null)
        // The replaced bitmap is native memory only .close() releases.
        const previousBitmap = sourceBitmapRef.current
        if (previousBitmap instanceof ImageBitmap) previousBitmap.close()
        sourceBitmapRef.current = bitmap
        sourceIdRef.current += 1
        setSource({ id: sourceIdRef.current, name: f.name, bitmap, width, height, size: f.size })
        // Default the width to 2× per file — unless the user typed an exact
        // width, which then survives across files.
        if (!userSetWidthRef.current) {
          set({ targetWidth: width * 2, widthText: String(width * 2) })
        }
      } catch (err) {
        URL.revokeObjectURL(url)
        setError(err instanceof Error ? err.message : 'Could not read that image.')
      }
    },
    [releaseResizeCache, set],
  )

  const upscale = useCallback(async () => {
    if (!source) return
    // Monotonic run id: any newer render (or new upload) invalidates this
    // one, and its async completions discard themselves below.
    const myRun = runIdRef.current + 1
    runIdRef.current = myRun
    const sig = `${source.id}|${algorithm}|${factor}|${targetWidth}|${strength}|${fmt}|${quality}`
    lastSigRef.current = sig
    setError(null)
    setBusy(true)
    try {
      await new Promise((r) => setTimeout(r, 20))
      if (source.id !== sourceIdRef.current || myRun !== runIdRef.current) return
      const scale = targetWidth ? targetWidth / source.width : factor
      const targetW = Math.round(source.width * scale)
      const targetH = Math.round(source.height * scale)
      if (targetW * targetH > 80_000_000) {
        throw new Error(
          `That target (${targetW}×${targetH}) is beyond what this device's memory can render safely — try a smaller width.`,
        )
      }
      // Expensive step: the stepped resample, cached by geometry + algorithm
      // (source id | algorithm | factor | target width) — a nearest-neighbour
      // resample differs from a smooth one at the same geometry. A change to
      // sharpening, format or quality reuses the cached canvas and repeats
      // just sharpen + encode.
      const geoKey = `${source.id}|${algorithm}|${factor}|${targetWidth}`
      if (resizeCacheRef.current?.key !== geoKey) {
        const { canvas } = steppedResize(source.bitmap, targetW, targetH, algorithm !== 'pixel')
        const previous = resizeCacheRef.current
        if (previous) {
          previous.canvas.width = 0
          previous.canvas.height = 0
        }
        resizeCacheRef.current = { key: geoKey, canvas }
      }
      if (myRun !== runIdRef.current) return
      const pristine = resizeCacheRef.current.canvas
      // Sharpen a COPY: the cached canvas stays unsharpened, so a later run
      // with a different amount starts from clean resampled pixels instead
      // of compounding the mask. Photo applies the strength slider directly,
      // crisp applies it at half strength, pixel art skips the pass entirely.
      const sharpenAmount = algorithm === 'photo' ? strength : algorithm === 'crisp' ? strength * 0.5 : 0
      let out = pristine
      if (sharpenAmount > 0) {
        const work = document.createElement('canvas')
        work.width = targetW
        work.height = targetH
        const wctx = work.getContext('2d', { willReadFrequently: true })
        if (!wctx) throw new Error('Canvas is unavailable in this browser.')
        wctx.drawImage(pristine, 0, 0)
        unsharp(wctx, targetW, targetH, sharpenAmount)
        out = work
      }
      const mime = fmt === 'png' ? 'image/png' : fmt === 'jpg' ? 'image/jpeg' : 'image/webp'
      // JPEG has no alpha channel: a transparent source would encode over
      // black. Flatten onto white first — under the existing pixels
      // (destination-over) when `out` is the throwaway sharpened copy, but
      // on a separate canvas when `out` is the cached resample (no sharpening
      // ran), which later PNG/WebP runs reuse and which must keep its alpha.
      let encodeCanvas = out
      if (fmt === 'jpg') {
        if (out !== pristine) {
          const octx = out.getContext('2d')
          if (!octx) throw new Error('Canvas is unavailable in this browser.')
          octx.globalCompositeOperation = 'destination-over'
          octx.fillStyle = '#ffffff'
          octx.fillRect(0, 0, out.width, out.height)
          octx.globalCompositeOperation = 'source-over'
        } else {
          const flat = document.createElement('canvas')
          flat.width = out.width
          flat.height = out.height
          const fctx = flat.getContext('2d')
          if (!fctx) throw new Error('Canvas is unavailable in this browser.')
          fctx.fillStyle = '#ffffff'
          fctx.fillRect(0, 0, flat.width, flat.height)
          fctx.drawImage(out, 0, 0)
          encodeCanvas = flat
        }
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        encodeCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encoding failed.'))), mime, fmt === 'png' ? undefined : quality),
      )
      // Swap the result only when this run is still the newest — a stale
      // completion discards itself instead of revoking the newer URL.
      const nextUrl = URL.createObjectURL(blob)
      if (source.id !== sourceIdRef.current || myRun !== runIdRef.current) {
        // This run lost the race after minting its URL — release it, or a
        // discarded render would retain a blob forever.
        URL.revokeObjectURL(nextUrl)
        return
      }
      if (afterUrlRef.current) URL.revokeObjectURL(afterUrlRef.current)
      afterUrlRef.current = nextUrl
      setAfterUrl(nextUrl)
      setResult({ blob, ext: fmt, width: targetW, height: targetH })
    } catch (err) {
      if (source.id !== sourceIdRef.current || myRun !== runIdRef.current) return
      setError(err instanceof Error ? err.message : 'Upscaling failed.')
    } finally {
      // Only the run that is still current may release busy — a stale run's
      // flags belong to whichever run (or upload) replaced it.
      if (source.id === sourceIdRef.current && myRun === runIdRef.current) {
        setBusy(false)
      }
    }
  }, [source, algorithm, factor, targetWidth, strength, fmt, quality])

  // Live proof: 300 ms after the last change to any render input, re-run
  // the render on this device. All state updates happen inside the timeout
  // callback or inside the async render — never directly in the effect
  // body. The lastSig check keeps this from duplicating a render the
  // Upscale button already kicked off with the same parameters.
  useEffect(() => {
    if (!source) return
    const timer = window.setTimeout(() => {
      const sig = `${source.id}|${algorithm}|${factor}|${targetWidth}|${strength}|${fmt}|${quality}`
      if (lastSigRef.current === sig) return
      void upscale()
    }, 300)
    return () => window.clearTimeout(timer)
  }, [source, algorithm, factor, targetWidth, strength, fmt, quality, upscale])

  const outName = source && result
    ? `${source.name.replace(/\.[^.]+$/, '')}-${result.width}x${result.height}.${result.ext}`
    : 'shareonweb-upscaled.png'

  // Commit the exact-width field: clamp to at least the source width (the
  // rule the field used to enforce on every keystroke, which made most
  // widths untypable), mark the width hand-set, and write the committed
  // value back so the display never disagrees with what will render.
  function commitWidthText() {
    if (!source) return
    const v = Number(widthText)
    if (!Number.isFinite(v)) {
      // '1e999' parses to Infinity and would render the error as
      // "(Infinity×Infinity)" — keep the previous width instead.
      set({ widthText: targetWidth === '' ? '' : String(targetWidth) })
      return
    }
    // Remember the hand-set width so the next upload keeps it.
    userSetWidthRef.current = true
    const clamped = Math.max(source.width, v)
    set({ targetWidth: clamped, widthText: String(clamped) })
  }

  return (
    <div>
      {/* ------------------------------------------------------------ action */}
      {source ? (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 font-medium">
              <Expand className="size-4 text-primary" aria-hidden="true" />
              {source.name}
            </span>
            <span className="text-muted-foreground">
              {source.width}×{source.height} · {formatBytes(source.size)}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => {
                // Invalidate any in-flight render and free everything the
                // previous image owned.
                runIdRef.current += 1
                releaseResizeCache()
                setBusy(false)
                if (srcUrlRef.current) {
                  URL.revokeObjectURL(srcUrlRef.current)
                  srcUrlRef.current = null
                }
                if (afterUrlRef.current) {
                  URL.revokeObjectURL(afterUrlRef.current)
                  afterUrlRef.current = null
                }
                if (sourceBitmapRef.current instanceof ImageBitmap) sourceBitmapRef.current.close()
                sourceBitmapRef.current = null
                setSource(null)
                setBeforeUrl(null)
                setAfterUrl(null)
                setResult(null)
                setError(null)
              }}
            >
              Start over
            </Button>
          </div>

          {/* Algorithm: three honest resample recipes. The segmented control
              persists like every other control; the debounced re-render picks
              it up through the same run-id guard as the rest. */}
          <div className="mt-3">
            <span className="text-xs font-medium text-muted-foreground">Algorithm</span>
            <div role="group" aria-label="Algorithm" className="mt-1 flex flex-wrap gap-2">
              {ALGORITHMS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  aria-pressed={algorithm === a.value}
                  data-testid={`upscale-algorithm-${a.value}`}
                  onClick={() => set({ algorithm: a.value })}
                  className={cn(
                    'inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium transition-colors',
                    algorithm === a.value
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : 'bg-card text-muted-foreground hover:bg-accent hover:text-foreground',
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Photo smooths, pixel art keeps hard edges, crisp sharpens text and screenshots.
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
            <label className="text-xs font-medium text-muted-foreground">
              Enlarge
              <select
                className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={targetWidth ? 'custom' : String(factor)}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    userSetWidthRef.current = true
                    set({ targetWidth: source.width * 2, widthText: String(source.width * 2) })
                  } else {
                    // Picking a factor clears the exact-width intent, so a
                    // later upload returns to the 2× default.
                    userSetWidthRef.current = false
                    set({ factor: Number(e.target.value), targetWidth: '', widthText: '' })
                  }
                }}
              >
                {[2, 3, 4].map((v) => (
                  <option key={v} value={String(v)}>
                    {v}× ({Math.round(source.width * v)}×{Math.round(source.height * v)})
                  </option>
                ))}
                <option value="custom">Exact width…</option>
              </select>
            </label>
            {targetWidth !== '' ? (
              <label className="text-xs font-medium text-muted-foreground">
                Target width (px)
                <input
                  type="number"
                  className="mt-1 h-9 w-full rounded-md border bg-background px-2 text-sm"
                  min={source.width}
                  max={Math.round(source.width * 8)}
                  value={widthText}
                  onChange={(e) => set({ widthText: e.target.value })}
                  onBlur={commitWidthText}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitWidthText()
                  }}
                />
              </label>
            ) : (
              <div className="text-xs text-muted-foreground sm:self-end sm:pb-2">
                → output {Math.round(source.width * factor)}×{Math.round(source.height * factor)}
              </div>
            )}
            <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
              Sharpening: <span className="font-mono text-foreground">{strength.toFixed(2)}</span>{' '}
              (unsharp mask — high values halo)
              <input
                type="range"
                className="mt-1 w-full accent-[oklch(0.55_0.14_190)] disabled:opacity-50"
                min={0}
                max={1.5}
                step={0.05}
                value={strength}
                disabled={algorithm === 'pixel'}
                onChange={(e) => set({ strength: Number(e.target.value) })}
              />
              {algorithm === 'pixel' && (
                <span className="mt-1 block font-normal">
                  Pixel art mode skips sharpening — hard edges stay hard.
                </span>
              )}
              {algorithm === 'crisp' && (
                <span className="mt-1 block font-normal">Crisp mode applies this slider at half strength.</span>
              )}
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-muted-foreground">
              Format
              <select
                className="ml-1 inline h-9 rounded-md border bg-background px-2 text-sm"
                value={fmt}
                onChange={(e) => set({ fmt: e.target.value as 'png' | 'jpg' | 'webp' })}
              >
                <option value="png">PNG (lossless)</option>
                <option value="jpg">JPEG</option>
                <option value="webp">WebP</option>
              </select>
            </label>
            {fmt !== 'png' && (
              <label className="text-xs font-medium text-muted-foreground">
                Quality {Math.round(quality * 100)}
                <input
                  type="range"
                  className="ml-2 w-32 align-middle accent-[oklch(0.55_0.14_190)]"
                  min={0.5}
                  max={1}
                  step={0.05}
                  value={quality}
                  onChange={(e) => set({ quality: Number(e.target.value) })}
                />
              </label>
            )}
            <Button onClick={upscale} disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Expand className="size-4" aria-hidden="true" />}
              {busy ? 'Upscaling…' : 'Upscale'}
            </Button>
            {result && (
              <div role="status" className="inline-flex">
                <Button
                  variant="outline"
                  onClick={() => downloadBlob(result.blob, outName)}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Download {result.width}×{result.height} · {formatBytes(result.blob.size)}
                </Button>
              </div>
            )}
          </div>

          {/* honest before/after comparison — also shown while a render is
              pending, with the previous output kept until the new one lands */}
          {(afterUrl || busy) && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <figure className="rounded-lg border bg-muted/30 p-2">
                <figcaption className="text-xs font-medium text-muted-foreground">
                  Before — {source.width}×{source.height} · {formatBytes(source.size)}
                </figcaption>
                {beforeUrl && (
                   
                  <img src={beforeUrl} alt="Original image" className="mt-2 max-h-56 w-full rounded border object-contain" />
                )}
              </figure>
              <figure className="rounded-lg border bg-muted/30 p-2">
                <figcaption className="text-xs font-medium text-muted-foreground">
                  {result
                    ? `After — ${result.width}×${result.height} · ${formatBytes(result.blob.size)}`
                    : 'After — first render in progress'}
                  {busy && (
                    <span
                      aria-live="polite"
                      data-testid="upscaler-updating"
                      className="ml-2 mt-2 inline-flex items-center gap-1.5 rounded-full border bg-background px-2 py-0.5 text-xs font-normal text-muted-foreground"
                    >
                      <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                      {afterUrl ? 'Updating…' : 'Rendering…'}
                    </span>
                  )}
                </figcaption>
                {afterUrl ? (
                  <img src={afterUrl} alt="Upscaled image" className="mt-2 max-h-56 w-full rounded border object-contain" />
                ) : (
                  <div className="mt-2 flex h-40 items-center justify-center rounded border text-xs text-muted-foreground">
                    Rendering the enlarged copy on this device…
                  </div>
                )}
              </figure>
            </div>
          )}
        </div>
      ) : (
        <DropZone
          onFiles={onFiles}
          accept="image/png,image/jpeg,image/webp"
          multiple={false}
          title="Drop an image to enlarge"
          hint="PNG, JPEG or WebP — stepped resampling with three algorithms, on this device"
        />
      )}

      {error && (
        <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <PrivacyStrip detail="Resampled and sharpened on canvases in this tab — no pixel of the image is uploaded anywhere, and the source file is never modified. Your algorithm, enlarge, sharpening and format settings stay in this browser (sow-upscale-settings-v1); your image never does." />
    </div>
  )
}
