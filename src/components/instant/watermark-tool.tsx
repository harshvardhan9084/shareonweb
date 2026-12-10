'use client'

// Watermark Studio — stamp text or a logo over a batch of images with
// position, opacity, rotation and tiling, then download the set individually
// or as a ZIP. Format-faithful export (JPEG stays JPEG, PNG keeps alpha).
// Everything is drawn on canvases in this tab; nothing uploads.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { cn } from '@/lib/utils'

type Mode = 'text' | 'logo'
type Pos = 'tl' | 'tc' | 'tr' | 'ml' | 'mc' | 'mr' | 'bl' | 'bc' | 'br'

interface SourceImage {
  file: File
  bitmap: ImageBitmap | HTMLImageElement
}

interface Result {
  name: string
  /** Source file this result was stamped from. Results are self-describing
   *  (never index-linked to `images`) so appends, per-file removal and the
   *  ZIP stay correct; removeImage filters on it. */
  sourceName: string
  blob: Blob
  url: string
}

const POSITIONS: Array<{ id: Pos; label: string }> = [
  { id: 'tl', label: 'Top left' }, { id: 'tc', label: 'Top center' }, { id: 'tr', label: 'Top right' },
  { id: 'ml', label: 'Middle left' }, { id: 'mc', label: 'Center' }, { id: 'mr', label: 'Middle right' },
  { id: 'bl', label: 'Bottom left' }, { id: 'bc', label: 'Bottom center' }, { id: 'br', label: 'Bottom right' },
]

const OPACITY_PRESETS = [0.25, 0.5, 0.75, 1]

/** Hard cap on the batch size (decodes run on the main thread; past this the
 *  tab starts to feel it). Files appended to an existing batch count toward
 *  the same cap. */
const MAX_BATCH = 60

const TEXT_COLORS = [
  { id: 'white', label: 'White', color: '#ffffff' },
  { id: 'black', label: 'Black', color: '#111111' },
  { id: 'teal', label: 'Teal', color: '#0f766e' },
]

/** Settings that persist under sow-watermark-settings-v1: the stamp design
 *  (text or logo layout, position, opacity, rotation, tiling, export quality).
 *  The batch images and the logo file itself never persist — they are the
 *  payload, not the panel. */
interface WatermarkSettings {
  mode: Mode
  text: string
  textColor: string
  textScale: number
  logoScale: number
  opacity: number
  rotation: number
  position: Pos
  margin: number
  tile: boolean
  quality: number
}

const DEFAULTS: WatermarkSettings = {
  mode: 'text',
  text: '© Your name',
  textColor: TEXT_COLORS[0].color,
  textScale: 6,
  logoScale: 22,
  opacity: 0.45,
  rotation: 0,
  position: 'br',
  margin: 4,
  tile: false,
  quality: 0.92,
}

/** Stamp the watermark onto a canvas copy of `img` with the live settings. */
async function stampImage(
  img: ImageBitmap | HTMLImageElement,
  mode: Mode,
  opts: {
    text: string
    textColor: string
    textScale: number // % of min dimension = font size
    logo: ImageBitmap | HTMLImageElement | null
    logoScale: number
    opacity: number
    rotation: number
    position: Pos
    margin: number // % of min dimension
    tile: boolean
  },
): Promise<HTMLCanvasElement> {
  const w = img.width
  const h = img.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  ctx.save()
  ctx.globalAlpha = opts.opacity

  const minDim = Math.min(w, h)
  const margin = (minDim * opts.margin) / 100

  const anchor = (dw: number, dh: number): { x: number; y: number } => {
    const [v, hz] = opts.position.split('') as [string, string]
    const x = hz === 'l' ? margin : hz === 'r' ? w - dw - margin : (w - dw) / 2
    const y = v === 't' ? margin : v === 'b' ? h - dh - margin : (h - dh) / 2
    return { x, y }
  }

  const drawOne = (cx: number, cy: number) => {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate((opts.rotation * Math.PI) / 180)
    if (mode === 'text' && opts.text) {
      const fontSize = Math.max(10, (minDim * opts.textScale) / 100)
      ctx.font = `600 ${fontSize}px "Hanken Grotesk", system-ui, sans-serif`
      ctx.fillStyle = opts.textColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(opts.text, 0, 0)
    } else if (mode === 'logo' && opts.logo) {
      const lw = (minDim * opts.logoScale) / 100
      const lh = lw * (opts.logo.height / opts.logo.width)
      ctx.drawImage(opts.logo, -lw / 2, -lh / 2, lw, lh)
    }
    ctx.restore()
  }

  if (opts.tile) {
    // diagonal tile grid sized from the watermark itself
    if (mode === 'text' && opts.text) {
      const fontSize = Math.max(10, (minDim * opts.textScale) / 100)
      ctx.font = `600 ${fontSize}px "Hanken Grotesk", system-ui, sans-serif`
      const tw = ctx.measureText(opts.text).width
      const gapX = tw * 1.35
      const gapY = fontSize * 3.2
      const stepX = gapX * 0.72 // diagonal offset
      let row = 0
      for (let y = -gapY; y < h + gapY; y += gapY, row++) {
        for (let x = -gapX; x < w + gapX; x += gapX) {
          drawOne(x + (row % 2) * stepX, y)
        }
      }
    } else if (mode === 'logo' && opts.logo) {
      const lw = (minDim * opts.logoScale) / 100
      const lh = lw * (opts.logo.height / opts.logo.width)
      const gapX = lw * 1.8
      const gapY = lh * 2.6
      const stepX = gapX * 0.72
      let row = 0
      for (let y = -gapY; y < h + gapY; y += gapY, row++) {
        for (let x = -gapX; x < w + gapX; x += gapX) {
          drawOne(x + (row % 2) * stepX, y)
        }
      }
    }
  } else {
    // anchor on the un-rotated box, then rotate around its center
    let dw = 0
    let dh = 0
    if (mode === 'text' && opts.text) {
      const fontSize = Math.max(10, (minDim * opts.textScale) / 100)
      ctx.font = `600 ${fontSize}px "Hanken Grotesk", system-ui, sans-serif`
      dw = ctx.measureText(opts.text).width
      dh = fontSize
    } else if (mode === 'logo' && opts.logo) {
      dw = (minDim * opts.logoScale) / 100
      dh = dw * (opts.logo.height / opts.logo.width)
    }
    const { x, y } = anchor(dw, dh)
    drawOne(x + dw / 2, y + dh / 2)
  }
  ctx.restore()
  return canvas
}

export function WatermarkTool() {
  const [images, setImages] = useState<SourceImage[]>([])
  // Settings memory (sow-watermark-settings-v1): the whole stamp design —
  // text, size, color, opacity, position, rotation, margin, tiling, logo
  // scale and the JPEG export quality — restores on reopen, so re-watermarking
  // a new batch never needs the panel re-entered. The logo file itself is a
  // payload and stays in useState, never persisted.
  const [settings, set] = useToolSettings<WatermarkSettings>('watermark', DEFAULTS)
  const {
    mode,
    text,
    textColor,
    textScale,
    logoScale,
    opacity,
    rotation,
    position,
    margin,
    tile,
    quality,
  } = settings
  const [logo, setLogo] = useState<ImageBitmap | HTMLImageElement | null>(null)
  const [logoName, setLogoName] = useState('')
  const [results, setResults] = useState<Result[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Which batch file the live preview renders (clamped on every read; the
  // chips in the batch list switch it).
  const [previewIdx, setPreviewIdx] = useState(0)
  // True when the settings changed after the last run: the results on screen
  // are real files from the old settings, so they stay downloadable while a
  // chip warns that re-running will change them.
  const [stale, setStale] = useState(false)
  const previewRef = useRef<HTMLCanvasElement>(null)
  const resultUrls = useRef<Result[]>([])
  // Ref mirror of `images` — async drops and removeImage branch on the real
  // current batch instead of a render closure that a slow decode can leave
  // several steps behind.
  const imagesRef = useRef<SourceImage[]>([])

  // One stable options object per setting change — the live-preview effect
  // depends on it as a whole (each field is covered by the memo deps).
  const opts = useMemo(
    () => ({ text, textColor, textScale, logo, logoScale, opacity, rotation, position, margin, tile }),
    [text, textColor, textScale, logo, logoScale, opacity, rotation, position, margin, tile],
  )

  // Settings snapshot of the run that produced the current results, plus a
  // mirror of what the UI shows right now — together they scope the stale
  // chip to exactly "the on-screen settings differ from the ones stamped".
  // quality rides in the snapshot too: it never touches the stamp itself,
  // but it changes the JPEG bytes the results were encoded with, so the
  // chip must fire when it moves.
  const lastRunSettings = useRef<{ opts: typeof opts; mode: Mode; quality: number } | null>(null)
  const liveSettings = useRef<{ opts: typeof opts; mode: Mode; quality: number } | null>(null)

  // Every batch mutation goes through here so imagesRef never drifts from
  // the state: append-vs-replace decisions read the ref at commit time, not
  // from a closure that a slow decode leaves behind.
  const commitImages = (next: SourceImage[]) => {
    imagesRef.current = next
    setImages(next)
  }

  // Preview target follows previewIdx, clamped so removals can never point
  // outside the batch. Appends reuse the same element objects, so adding
  // files never re-stamps the preview.
  const previewTarget = images[Math.min(previewIdx, Math.max(0, images.length - 1))]
  // Appends leave loaded images without results until the next run.
  const uncovered = Math.max(0, images.length - results.length)

  // The live-settings mirror is kept in an effect (not during render) so
  // async code like applyAll can compare what it stamped against what the
  // user currently sees.
  useEffect(() => {
    liveSettings.current = { opts, mode, quality }
  }, [opts, mode, quality])

  // What the preview canvas currently shows, by dep identity — identical
  // deps (same target element, mode and opts object) skip the re-stamp.
  const lastDrawnRef = useRef<{ target: SourceImage; mode: Mode; opts: typeof opts } | null>(null)

  // Live preview of the selected batch file — re-stamps whenever the target
  // file, the mode or any setting changes. Debounced 300 ms so typing a
  // watermark does not re-stamp the full-resolution bitmap on every
  // keystroke (same pattern as the image tool's proof); the timer is
  // cleared on dep change and unmount, and the alive flag discards stamps
  // that finish after a newer change superseded them.
  useEffect(() => {
    const canvas = previewRef.current
    if (!canvas || !previewTarget) return
    const drawn = lastDrawnRef.current
    if (drawn && drawn.target === previewTarget && drawn.mode === mode && drawn.opts === opts) return
    let alive = true
    const t = window.setTimeout(() => {
      void stampImage(previewTarget.bitmap, mode, opts).then((stamped) => {
        if (!alive) return
        lastDrawnRef.current = { target: previewTarget, mode, opts }
        const ctx = canvas.getContext('2d')
        canvas.width = stamped.width
        canvas.height = stamped.height
        ctx?.drawImage(stamped, 0, 0)
      })
    }, 300)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [previewTarget, mode, opts])

  // Stale-results chip: fires only when the settings drift after a run that
  // produced results. The setState is deferred to a macrotask so nothing is
  // written synchronously inside the effect body (react-hooks /
  // set-state-in-effect), and it re-checks the ref at fire time so results
  // cleared in the interim never flag. lastRunSettings is written when a run
  // adopts its results, so the snapshot comparison scopes this to post-run
  // changes — results landing from an unchanged-settings run never flag.
  useEffect(() => {
    const run = lastRunSettings.current
    if (!run || (run.opts === opts && run.mode === mode && run.quality === quality)) return
    const t = window.setTimeout(() => {
      if (resultUrls.current.length > 0) setStale(true)
    }, 0)
    return () => window.clearTimeout(t)
  }, [opts, mode, quality])

  const clearResults = () => {
    for (const r of resultUrls.current) URL.revokeObjectURL(r.url)
    resultUrls.current = []
    setResults([])
    setStale(false)
  }

  const onFiles = async (files: File[]) => {
    setError('')
    const ok = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name))
    if (!ok.length) {
      setError('Those are not image files. Drop JPEG, PNG or WebP.')
      return
    }
    // Room left in the batch — drops that land while images are already
    // loaded append, so the cap applies to the total, not just the new files.
    const room = Math.max(0, MAX_BATCH - imagesRef.current.length)
    if (room === 0) {
      setError(`The batch already holds ${MAX_BATCH} images — remove some to add more.`)
      return
    }
    const notes: string[] = []
    const loaded: SourceImage[] = []
    for (const file of ok.slice(0, room)) {
      try {
        if (typeof createImageBitmap === 'function') {
          // honor EXIF orientation so phone photos are not watermarked sideways
          loaded.push({ file, bitmap: await createImageBitmap(file, { imageOrientation: 'from-image' }) })
        } else {
          // Same rule as the logo path: the URL backs the decode only.
          const url = URL.createObjectURL(file)
          const img = new Image()
          await new Promise<void>((res, rej) => {
            img.onload = () => {
              URL.revokeObjectURL(url)
              res()
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              rej(new Error('decode failed'))
            }
            img.src = url
          })
          loaded.push({ file, bitmap: img })
        }
      } catch {
        notes.push(`"${file.name}" could not be read as an image and was skipped.`)
      }
    }
    if (ok.length > room) {
      notes.push(`The batch caps at ${MAX_BATCH} images — ${ok.length - room} file${ok.length - room === 1 ? ' was' : 's were'} not added.`)
    }
    if (notes.length > 0) setError(notes.join(' '))
    // A failed decode must never destroy the batch that is already there.
    if (loaded.length === 0) return
    // Replace-vs-append is decided at commit time from the ref, not the
    // render closure, so a slow decode cannot clobber files that landed
    // while it was running. Appends clear nothing: every Result carries its
    // own source name, so existing results stay valid and the appended
    // files simply have no results until the next run.
    if (imagesRef.current.length === 0) {
      clearResults()
      setPreviewIdx(0)
      commitImages(loaded)
    } else {
      commitImages([...imagesRef.current, ...loaded])
    }
  }

  const onLogo = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    try {
      // 'from-image' honors EXIF orientation, same as the batch intake —
      // otherwise a phone-photo logo stamps sideways.
      const bmp = typeof createImageBitmap === 'function'
        ? await createImageBitmap(file, { imageOrientation: 'from-image' })
        : await new Promise<HTMLImageElement>((res, rej) => {
            // Object URL backs the decode only — revoke as soon as the image
            // resolves or fails, or every logo load leaks a blob URL.
            const url = URL.createObjectURL(file)
            const img = new Image()
            img.onload = () => {
              URL.revokeObjectURL(url)
              res(img)
            }
            img.onerror = () => {
              URL.revokeObjectURL(url)
              rej(new Error('decode failed'))
            }
            img.src = url
          })
      setLogo(bmp)
      setLogoName(file.name)
      set({ mode: 'logo' })
    } catch {
      setError('That logo file could not be read.')
    }
  }

  const applyAll = async () => {
    if (!images.length) return
    setBusy(true)
    setError('')
    // Also clears the stale flag — everything below re-stamps with the
    // settings this button captured, so the results that follow are fresh.
    clearResults()
    const out: Result[] = []
    try {
      for (const img of images) {
        const stamped = await stampImage(img.bitmap, mode, opts)
        const isJpeg = img.file.type === 'image/jpeg' || /\.jpe?g$/i.test(img.file.name)
        const type = isJpeg ? 'image/jpeg' : 'image/png'
        const blob = await new Promise<Blob | null>((resolve) =>
          stamped.toBlob(resolve, type, isJpeg ? quality : undefined),
        )
        if (!blob) throw new Error(`Could not encode "${img.file.name}"`)
        const base = img.file.name.replace(/\.[^.]+$/, '')
        const name = `${base}.watermarked.${isJpeg ? 'jpg' : 'png'}`
        out.push({ name, sourceName: img.file.name, blob, url: URL.createObjectURL(blob) })
      }
      // Adopt atomically and snapshot what this run stamped with. If the
      // settings changed WHILE the batch ran, the results were still stamped
      // with the button's captured settings — drift says so and the chip
      // flags them instead of presenting them as current.
      const drifted =
        liveSettings.current !== null &&
        (liveSettings.current.opts !== opts ||
          liveSettings.current.mode !== mode ||
          liveSettings.current.quality !== quality)
      lastRunSettings.current = { opts, mode, quality }
      resultUrls.current = out
      setStale(drifted)
      setResults(out)
    } catch (e) {
      // Mid-batch failure: results are only adopted into resultUrls.current
      // on full success, so every URL minted so far is an orphan — revoke
      // them before surfacing the error, or one failed run leaks a blob per
      // image that had already been stamped.
      if (resultUrls.current !== out) {
        for (const r of out) URL.revokeObjectURL(r.url)
      }
      setError(e instanceof Error ? e.message : 'The batch failed midway.')
    } finally {
      setBusy(false)
    }
  }

  const downloadZip = async () => {
    const { default: JSZip } = await import('jszip')
    const zip = new JSZip()
    for (const r of results) zip.file(r.name, r.blob)
    const out = await zip.generateAsync({ type: 'blob' })
    downloadBlob(out, 'watermarked-images.zip')
  }

  useEffect(() => {
    return () => {
      for (const r of resultUrls.current) URL.revokeObjectURL(r.url)
    }
  }, [])

  const removeImage = (idx: number) => {
    const target = imagesRef.current[idx]
    if (!target) return
    const remaining = imagesRef.current.filter((_, i) => i !== idx)
    commitImages(remaining)
    // Keep the preview pointed at a file that still exists.
    setPreviewIdx((i) => Math.max(0, Math.min(i, remaining.length - 1)))
    // Drop only this file's results: every Result records its source file's
    // name, so the linkage is exact and the other files' results stay valid
    // and downloadable. (Same-named files in one batch are indistinguishable
    // by name — their shared-name results all go; Watermark all rebuilds.)
    const dropped = resultUrls.current.filter((r) => r.sourceName === target.file.name)
    if (dropped.length === 0) return
    const keep = resultUrls.current.filter((r) => r.sourceName !== target.file.name)
    for (const r of dropped) URL.revokeObjectURL(r.url)
    resultUrls.current = keep
    setResults(keep)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {images.length === 0 && (
          <DropZone
            onFiles={onFiles}
            accept="image/jpeg,image/png,image/webp"
            title="Drop one image or fifty to watermark"
            hint="JPEG, PNG and WebP · stamped and exported on this device"
          />
        )}

        {images.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                <span className="font-medium">{images.length} image{images.length === 1 ? '' : 's'}</span>
                <span className="text-muted-foreground">
                  {images.length > 1 ? ' loaded · tap a file chip to switch the preview' : ' loaded'}
                </span>
              </p>
              <div className="flex gap-2">
                <TwoStepClear
                  question={`Clear all ${images.length} loaded image${images.length === 1 ? '' : 's'} and their results?`}
                  onErase={() => {
                    commitImages([])
                    setPreviewIdx(0)
                    clearResults()
                  }}
                  trigger={
                    <>
                      <X className="size-4" aria-hidden="true" /> Clear all
                    </>
                  }
                />
              </div>
            </div>
            {images.length > 1 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {images.map((im, i) => (
                  <span
                    key={`${im.file.name}-${i}`}
                    className={cn(
                      'flex items-center overflow-hidden rounded-full border text-xs',
                      i === previewIdx ? 'border-primary bg-primary/10' : 'border-border bg-muted/40',
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={i === previewIdx}
                      aria-label={`Preview ${im.file.name}`}
                      onClick={() => setPreviewIdx(i)}
                      className="min-h-[44px] max-w-[14rem] truncate px-3 font-medium transition-colors hover:bg-muted"
                    >
                      {im.file.name.length > 22 ? `${im.file.name.slice(0, 20)}…` : im.file.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${im.file.name}`}
                      onClick={() => removeImage(i)}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="mt-3">
              <DropZone
                onFiles={onFiles}
                accept="image/jpeg,image/png,image/webp"
                compact
                title="Add more images"
                hint="Appended to the batch — existing results stay"
              />
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
              {/* preview */}
              <div>
                <div className="overflow-hidden rounded-lg border bg-muted/30">
                  <canvas
                    ref={previewRef}
                    className="max-h-72 w-full object-contain"
                    aria-label={previewTarget ? `Watermark preview on ${previewTarget.file.name}` : 'Watermark preview'}
                  />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Live preview on {previewTarget.file.name} — {previewTarget.bitmap.width}×{previewTarget.bitmap.height}
                </p>
              </div>

              {/* controls */}
              <div className="space-y-3">
                <div className="flex gap-1.5" role="group" aria-label="Watermark type">
                  {(['text', 'logo'] as Mode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={mode === m}
                      onClick={() => set({ mode: m })}
                      className={cn(
                        'flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                        mode === m ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                      )}
                    >
                      {m === 'text' ? 'Text' : 'Logo'}
                    </button>
                  ))}
                </div>

                {mode === 'text' ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="wm-text">Watermark text</Label>
                      <Input id="wm-text" value={text} onChange={(e) => set({ text: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wm-color">Color</Label>
                      <select
                        id="wm-color"
                        value={textColor}
                        onChange={(e) => set({ textColor: e.target.value })}
                        className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                      >
                        {TEXT_COLORS.map((c) => (
                          <option key={c.id} value={c.color}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wm-tscale">Size (% of image)</Label>
                      <Input id="wm-tscale" type="number" min={1} max={40} value={textScale} onChange={(e) => set({ textScale: Math.max(1, Math.min(40, Number(e.target.value) || 1)) })} className="font-mono" />
                    </div>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label htmlFor="wm-logo">Logo image</Label>
                      <input
                        id="wm-logo"
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          if (f) void onLogo([f])
                          e.target.value = ''
                        }}
                        className="w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm"
                      />
                      {logoName && <p className="text-xs text-muted-foreground">Using {logoName}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="wm-lscale">Logo size (% of image)</Label>
                      <Input id="wm-lscale" type="number" min={2} max={80} value={logoScale} onChange={(e) => set({ logoScale: Math.max(2, Math.min(80, Number(e.target.value) || 2)) })} className="font-mono" />
                    </div>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-opacity">Opacity</Label>
                    <Input id="wm-opacity" type="number" min={0.05} max={1} step={0.05} value={opacity} onChange={(e) => set({ opacity: Math.max(0.05, Math.min(1, Number(e.target.value) || 0.5)) })} className="font-mono" />
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Opacity presets" data-testid="wm-opacity-presets">
                      {OPACITY_PRESETS.map((v) => (
                        <button
                          key={v}
                          type="button"
                          aria-pressed={opacity === v}
                          aria-label={`Set opacity to ${Math.round(v * 100)} percent`}
                          onClick={() => set({ opacity: v })}
                          data-testid={`wm-opacity-preset-${Math.round(v * 100)}`}
                          className={cn(
                            'min-h-[44px] rounded-md border px-3 text-xs font-medium transition-colors',
                            opacity === v ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                          )}
                        >
                          {Math.round(v * 100)}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-rot">Rotation °</Label>
                    <Input id="wm-rot" type="number" min={-90} max={90} value={rotation} onChange={(e) => set({ rotation: Math.max(-90, Math.min(90, Number(e.target.value) || 0)) })} className="font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wm-margin">Margin %</Label>
                    <Input id="wm-margin" type="number" min={0} max={30} value={margin} onChange={(e) => set({ margin: Math.max(0, Math.min(30, Number(e.target.value) || 0)) })} className="font-mono" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Position</Label>
                  <div className="grid w-fit grid-cols-3 gap-1.5" role="group" aria-label="Watermark position" data-testid="wm-pos-grid">
                    {POSITIONS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={position === p.id}
                        aria-label={`Position watermark: ${p.label.toLowerCase()}`}
                        onClick={() => set({ position: p.id })}
                        data-testid={`wm-pos-${p.id}`}
                        className={cn(
                          'flex min-h-[44px] items-center justify-center rounded-md border px-3 text-xs font-medium transition-colors',
                          position === p.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Nine-anchor grid. The margin and rotation settings still apply to whichever anchor is active.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2.5 text-sm">
                    <input type="checkbox" checked={tile} onChange={(e) => set({ tile: e.target.checked })} className="size-4 accent-[var(--primary)]" aria-label="Tile the watermark" />
                    <span>Tile across the image</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button type="button" onClick={applyAll} disabled={busy || (mode === 'text' && !text.trim()) || (mode === 'logo' && !logo)}>
                <Download className="size-4" aria-hidden="true" /> {busy ? 'Watermarking…' : `Watermark ${images.length === 1 ? 'the image' : `all ${images.length}`}`}
              </Button>
              {images.some((i) => i.file.type === 'image/jpeg' || /\.jpe?g$/i.test(i.file.name)) && (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  JPG quality
                  <input type="range" min={0.5} max={1} step={0.02} value={quality} onChange={(e) => set({ quality: Number(e.target.value) })} className="w-32" aria-label="JPEG export quality" />
                  <span className="font-mono">{Math.round(quality * 100)}%</span>
                </label>
              )}
            </div>

            {error && <p className="mt-3 text-sm text-destructive" role="alert">{error}</p>}

            {results.length > 0 && (
              <div className="mt-4 rounded-lg border bg-muted/30 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{results.length} watermarked file{results.length === 1 ? '' : 's'} ready</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {stale && (
                      <p
                        aria-live="polite"
                        data-testid="wm-stale-chip"
                        className="rounded-full border border-amber-600/40 bg-amber-500/10 px-3 py-1 text-xs text-amber-800 dark:text-amber-300"
                      >
                        Settings changed since these results — Watermark all to refresh.
                      </p>
                    )}
                    {results.length > 1 && (
                      <Button type="button" variant="outline" size="sm" onClick={downloadZip}>
                        <Download className="size-3.5" aria-hidden="true" /> Download all as ZIP
                      </Button>
                    )}
                  </div>
                </div>
                {uncovered > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {uncovered} of the {images.length} loaded images {uncovered === 1 ? 'is not' : 'are not'} in this run — Watermark all to include the rest.
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {results.map((r, i) => (
                    <button
                      key={`${i}-${r.name}`}
                      type="button"
                      onClick={() => downloadBlob(r.blob, r.name)}
                      aria-label={`Download ${r.name}`}
                      className="flex items-center gap-2 rounded-lg border bg-background p-1.5 pr-3 text-left text-xs hover:bg-muted"
                    >
                      <img
                        src={r.url}
                        alt={`Watermarked preview of ${r.sourceName}`}
                        className="size-12 rounded-md border object-cover"
                        loading="lazy"
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{r.name.length > 26 ? `${r.name.slice(0, 24)}…` : r.name}</span>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-muted-foreground">
                          <Download className="size-3" aria-hidden="true" /> Download
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <PrivacyStrip detail="The images are decoded to bitmaps, stamped on a canvas and re-encoded inside this tab, then handed straight to your downloads — the originals and the watermarked copies never leave the device. Your stamp settings stay in this browser (sow-watermark-settings-v1); your images and logo never do." />
      </div>
    </div>
  )
}
