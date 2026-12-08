'use client'

// Image Toolkit — compress, convert, resize, crop, rotate and flip images
// entirely on this device using the Canvas API and the browser's own encoders.
// Nothing is uploaded.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Image as ImageIcon, Link2, Link2Off, Loader2, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import {
  DownloadAllButton,
  DropZone,
  downloadBlob,
  formatBytes,
  PrivacyStrip,
} from '@/components/instant/instant-kit'

type Mode = 'compress' | 'convert' | 'resize' | 'crop' | 'rotate' | 'flip'
type Target = 'image/png' | 'image/jpeg' | 'image/webp'
type Rotation = 90 | 180 | 270

interface InputImage {
  file: File
  bitmap: ImageBitmap
}

interface OutputImage {
  name: string
  blob: Blob
  url: string
  srcUrl: string
  originalSize: number
  width: number
  height: number
}

const MIME_EXT: Record<Target, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

/** Resize-mode presets: they only fill the width/height fields — the existing
 *  "Process now" flow applies them, a preset never triggers processing. */
interface PresetSize {
  label: string
  w: number
  h: number
}

const PRESET_SIZES: PresetSize[] = [
  { label: 'Instagram', w: 1080, h: 1080 },
  { label: 'Story/Reel', w: 1080, h: 1920 },
  { label: 'HD', w: 1280, h: 720 },
  { label: 'Full HD', w: 1920, h: 1080 },
  { label: '4K', w: 3840, h: 2160 },
  { label: 'Avatar', w: 400, h: 400 },
]

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

const CHECKER =
  'repeating-conic-gradient(#e7e5e4 0% 25%, #fafaf9 0% 50%) 0 0 / 16px 16px'

// Pixel ceilings, consistent with the sibling tools (bg-remove works at a
// 1600 px edge, the upscaler refuses past 80 MP): anything above 100 MP is
// refused outright — decoding it is the memory spike — and anything above
// 25 MP is downscaled to ≤25 MP before canvas work so a batch of large
// photos cannot freeze or OOM the tab.
const MAX_MP = 100
const MAX_PIXELS = MAX_MP * 1_000_000
const WORK_PIXELS = 25 * 1_000_000

/** The bitmap all canvas work runs on: the source itself while it fits the
 *  25 MP work cap, otherwise a one-shot downscaled copy (the OCR tool caps
 *  its longest edge for the same reason). Callers must close() a returned
 *  copy — only the source bitmap outlives the encode. */
function workBitmap(src: ImageBitmap): ImageBitmap {
  const area = src.width * src.height
  if (area <= WORK_PIXELS) return src
  const k = Math.sqrt(WORK_PIXELS / area)
  const w = Math.max(1, Math.round(src.width * k))
  const h = Math.max(1, Math.round(src.height * k))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  if (!ctx) return src
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(src, 0, 0, w, h)
  return canvas.transferToImageBitmap()
}

export function ImageTool() {
  const [images, setImages] = useState<InputImage[]>([])
  const [outputs, setOutputs] = useState<OutputImage[]>([])
  const [mode, setMode] = useState<Mode>('compress')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Compare view: one processed file at a time, original under the result.
  const [compareIdx, setCompareIdx] = useState(0)
  const [comparePos, setComparePos] = useState(50)
  const outUrlsRef = useRef<string[]>([])

  // compress
  const [quality, setQuality] = useState(75)
  const [targetKB, setTargetKB] = useState<number | null>(null)
  // convert
  const [target, setTarget] = useState<Target>('image/webp')
  // resize
  const [scale, setScale] = useState(50)
  const [widthPx, setWidthPx] = useState<number | ''>('')
  const [lockAspect, setLockAspect] = useState(true)
  const [heightPx, setHeightPx] = useState<number | ''>('')
  // crop (absolute pixels, clamped to each image's bounds at run time)
  const [cropX, setCropX] = useState<number | ''>(0)
  const [cropY, setCropY] = useState<number | ''>(0)
  const [cropW, setCropW] = useState<number | ''>('')
  const [cropH, setCropH] = useState<number | ''>('')
  // rotate / flip
  const [rotation, setRotation] = useState<Rotation>(90)
  const [flipH, setFlipH] = useState(true)
  const [flipV, setFlipV] = useState(false)

  const originalSize = useMemo(() => images.reduce((s, i) => s + i.file.size, 0), [images])
  const outputSize = useMemo(() => outputs.reduce((s, o) => s + o.blob.size, 0), [outputs])

  const clearOutputs = useCallback(() => {
    for (const u of outUrlsRef.current) URL.revokeObjectURL(u)
    outUrlsRef.current = []
    setOutputs([])
  }, [])

  useEffect(() => {
    return () => {
      for (const u of outUrlsRef.current) URL.revokeObjectURL(u)
    }
  }, [])

  // Reference aspect for the linked width/height fields: the first image in
  // the batch. Encoding itself already derives each file's own height from
  // its own aspect while the ratio is locked, so this only keeps the two
  // fields consistent with each other.
  const refAspect = images[0] ? images[0].bitmap.width / images[0].bitmap.height : 1

  function setWidthField(v: number | '') {
    setWidthPx(v)
    if (!lockAspect) return
    setHeightPx(v === '' || v <= 0 ? '' : Math.max(1, Math.round(v / refAspect)))
  }

  function setHeightField(v: number | '') {
    setHeightPx(v)
    if (!lockAspect) return
    setWidthPx(v === '' || v <= 0 ? '' : Math.max(1, Math.round(v * refAspect)))
  }

  function toggleLock() {
    const next = !lockAspect
    setLockAspect(next)
    if (!next) return
    // locking reconciles the fields, so what is shown is what gets encoded
    if (widthPx !== '' && widthPx > 0) setHeightPx(Math.max(1, Math.round(widthPx / refAspect)))
    else if (heightPx !== '' && heightPx > 0) setWidthPx(Math.max(1, Math.round(heightPx * refAspect)))
  }

  function applyPreset(p: PresetSize) {
    // presets fix both edges — the lock must open, otherwise the encode
    // derives the height from the width and silently ignores the preset's height
    setLockAspect(false)
    setWidthPx(p.w)
    setHeightPx(p.h)
  }

  const handleFiles = useCallback(async (files: File[]) => {
    setError(null)
    clearOutputs()
    // a fresh load starts the resize fields clean, so dimensions or a preset
    // chosen for a previous batch can never leak into the new one
    setWidthPx('')
    setHeightPx('')
    setLockAspect(true)
    const imgs = files.filter(isImage)
    if (!imgs.length) {
      setError('None of those files are images. Drop PNG, JPEG, WebP, GIF or BMP files.')
      return
    }
    // The MP ceiling needs the decoded dimensions, so each file is decoded
    // first and released (bitmap.close()) when it is over the cap — the
    // refusal still avoids the spike because the bitmap never enters state.
    const accepted: InputImage[] = []
    const refused: string[] = []
    let undecodable = 0
    for (const file of imgs) {
      let bitmap: ImageBitmap
      try {
        bitmap = await createImageBitmap(file)
      } catch {
        undecodable++
        continue
      }
      const mp = (bitmap.width * bitmap.height) / 1_000_000
      if (bitmap.width * bitmap.height > MAX_PIXELS) {
        bitmap.close()
        refused.push(`${file.name} is ${Math.round(mp)} MP — the cap is ${MAX_MP} MP`)
        continue
      }
      accepted.push({ file, bitmap })
    }
    if (accepted.length > 0) setImages((prev) => [...prev, ...accepted])
    const notes: string[] = []
    if (refused.length > 0) {
      notes.push(`Refused: ${refused.join('; ')} — decoding and canvas work happen in this tab’s memory.`)
    }
    if (undecodable === 1) {
      notes.push('One of the images could not be decoded by this browser.')
    } else if (undecodable > 1) {
      notes.push(`${undecodable} of the images could not be decoded by this browser.`)
    }
    if (notes.length > 0) setError(notes.join(' '))
  }, [clearOutputs])

  function reset() {
    setImages([])
    clearOutputs()
    setError(null)
    setTargetKB(null)
  }

  /** Encode a bitmap to a blob with the current options. Object URLs are
    minted in run() (one owner, revoked on replace/clear) — encode returns
    the bare result. Sources above the 25 MP work cap are downscaled first
    (workBitmap) and the temporary bitmap is released when the encode
    ends, on success or failure. */
  async function encode(img: InputImage): Promise<Omit<OutputImage, 'url' | 'srcUrl'>> {
    const work = workBitmap(img.bitmap)
    try {
      return await encodeWith(img, work)
    } finally {
      if (work !== img.bitmap) work.close()
    }
  }

  async function encodeWith(img: InputImage, work: ImageBitmap): Promise<Omit<OutputImage, 'url' | 'srcUrl'>> {
    const w0 = work.width
    const h0 = work.height
    let w = w0
    let h = h0
    // crop geometry is resolved per image: absolute box clamped to bounds,
    // so one batch setting produces a valid rect for every image
    let sx = 0
    let sy = 0
    if (mode === 'crop') {
      const reqW = cropW === '' ? 0 : Math.round(cropW)
      const reqH = cropH === '' ? 0 : Math.round(cropH)
      if (reqW < 1 || reqH < 1) throw new Error('crop-size')
      sx = Math.min(Math.max(0, Math.round(cropX === '' ? 0 : cropX)), w0 - 1)
      sy = Math.min(Math.max(0, Math.round(cropY === '' ? 0 : cropY)), h0 - 1)
      w = Math.min(reqW, w0 - sx)
      h = Math.min(reqH, h0 - sy)
    } else if (mode === 'resize') {
      if (widthPx !== '' && widthPx > 0) {
        w = Math.round(widthPx)
        h = lockAspect ? Math.round((h0 * w) / w0) : heightPx !== '' && heightPx > 0 ? Math.round(heightPx) : h0
      } else if (heightPx !== '' && heightPx > 0 && !lockAspect) {
        h = Math.round(heightPx)
      } else {
        w = Math.max(1, Math.round((w0 * scale) / 100))
        h = Math.max(1, Math.round((h0 * scale) / 100))
      }
    }
    // rotate/flip keep the pixel grid or swap it, they never resample
    if (mode === 'rotate' && (rotation === 90 || rotation === 270)) {
      w = h0
      h = w0
    }
    const passthrough: Target = img.file.type === 'image/png' ? 'image/png' : 'image/jpeg'
    const mime: Target = mode === 'convert' ? target : mode === 'compress' ? 'image/webp' : passthrough
    const q = mode === 'compress' ? quality / 100 : mode === 'convert' && mime === 'image/png' ? undefined : 0.9

    // Target-size mode: binary-search the quality (WebP/JPEG only).
    let blob: Blob | null = null
    let usedQ = q
    if (mode === 'compress' && targetKB && mime !== 'image/png') {
      let lo = 0.05
      let hi = 0.95
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2
        const canvas = new OffscreenCanvas(w, h)
        canvas.getContext('2d')!.drawImage(work, 0, 0, w, h)
        const b = await canvas.convertToBlob({ type: mime, quality: mid })
        if (b.size / 1024 > targetKB) hi = mid
        else {
          lo = mid
          blob = b
          usedQ = mid
        }
      }
      if (!blob) {
        const canvas = new OffscreenCanvas(w, h)
        canvas.getContext('2d')!.drawImage(work, 0, 0, w, h)
        blob = await canvas.convertToBlob({ type: mime, quality: lo })
      }
      void usedQ
    } else {
      const canvas = new OffscreenCanvas(w, h)
      const ctx = canvas.getContext('2d')!
      // Flatten transparency onto white for JPEG so it does not turn black.
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
      }
      if (mode === 'crop') {
        ctx.drawImage(work, sx, sy, w, h, 0, 0, w, h)
      } else if (mode === 'rotate') {
        const rad = (rotation * Math.PI) / 180
        ctx.translate(w / 2, h / 2)
        ctx.rotate(rad)
        ctx.drawImage(work, -w0 / 2, -h0 / 2)
      } else if (mode === 'flip') {
        if (flipH) {
          ctx.translate(w, 0)
          ctx.scale(-1, 1)
        }
        if (flipV) {
          ctx.translate(0, h)
          ctx.scale(1, -1)
        }
        ctx.drawImage(work, 0, 0)
      } else {
        ctx.drawImage(work, 0, 0, w, h)
      }
      blob = await canvas.convertToBlob({ type: mime, quality: q })
    }

    const base = img.file.name.replace(/\.[^.]+$/, '')
    return {
      name: `${base}.${MIME_EXT[mime]}`,
      blob,
      originalSize: img.file.size,
      width: w,
      height: h,
    }
  }

  async function run() {
    setBusy(true)
    setError(null)
    const out: OutputImage[] = []
    try {
      for (const img of images) {
        const o = await encode(img)
        out.push({ ...o, url: URL.createObjectURL(o.blob), srcUrl: URL.createObjectURL(img.file) })
      }
      for (const u of outUrlsRef.current) URL.revokeObjectURL(u)
      outUrlsRef.current = out.flatMap((o) => [o.url, o.srcUrl])
      setOutputs(out)
      setCompareIdx(0)
      setComparePos(50)
    } catch (e) {
      // URLs minted before the failure have no owner — release them
      for (const o of out) {
        URL.revokeObjectURL(o.url)
        URL.revokeObjectURL(o.srcUrl)
      }
      setError(
        e instanceof Error && e.message === 'crop-size'
          ? 'Crop needs a width and a height of at least 1 pixel each.'
          : 'Processing failed — the images may be too large for this device\u2019s memory.',
      )
    } finally {
      setBusy(false)
    }
  }

  const saving = originalSize > 0 && outputSize > 0 ? Math.max(0, Math.round((1 - outputSize / originalSize) * 100)) : 0
  const cmpIdx = Math.min(compareIdx, Math.max(0, outputs.length - 1))
  const cmp = outputs[cmpIdx]

  return (
    <div>
      {!images.length ? (
        <DropZone
          onFiles={(f) => void handleFiles(f)}
          accept="image/*"
          title="Drop one or many images"
          hint="PNG, JPEG, WebP, GIF, BMP — processed locally, in batches. Images over 100 MP are refused; anything over 25 MP is downscaled before work to protect the tab’s memory."
        />
      ) : (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 text-primary" aria-hidden="true" />
              {images.length} image{images.length === 1 ? '' : 's'} · {formatBytes(originalSize)}
            </p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={reset}>
                Start over
              </Button>
              <Button size="sm" onClick={run} disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <SlidersHorizontal className="size-4" aria-hidden="true" />}
                {busy ? 'Processing…' : 'Process now'}
              </Button>
            </div>
          </div>

          {/* mode switch */}
          <div className="mt-4 flex flex-wrap gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Image operations">
            {(['compress', 'convert', 'resize', 'crop', 'rotate', 'flip'] as Mode[]).map((m) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => { setMode(m); clearOutputs() }}
                className={
                  mode === m
                    ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                    : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                }
              >
                {m === 'compress' ? 'Compress' : m === 'convert' ? 'Convert' : m === 'resize' ? 'Resize' : m === 'crop' ? 'Crop' : m === 'rotate' ? 'Rotate' : 'Flip'}
              </button>
            ))}
          </div>

          {/* options */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {mode === 'compress' && (
              <>
                <div>
                  <Label htmlFor="img-quality">Quality: {quality}%</Label>
                  <Slider id="img-quality" min={5} max={100} step={1} value={[quality]} onValueChange={([v]) => setQuality(v)} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-target">Target size per image (KB, optional)</Label>
                  <Input
                    id="img-target"
                    type="number"
                    min={10}
                    placeholder="e.g. 200"
                    value={targetKB ?? ''}
                    onChange={(e) => setTargetKB(e.target.value ? Number(e.target.value) : null)}
                    className="mt-2"
                  />
                </div>
              </>
            )}
            {mode === 'convert' && (
              <div className="sm:col-span-2">
                <Label>Convert to</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Target format">
                  {(['image/webp', 'image/jpeg', 'image/png'] as Target[]).map((t) => (
                    <button
                      key={t}
                      aria-pressed={target === t}
                      onClick={() => setTarget(t)}
                      className={
                        target === t
                          ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                          : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                      }
                    >
                      {MIME_EXT[t].toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mode === 'crop' && (
              <>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Crop boxes are absolute pixels, applied to every image in the batch and clamped to each
                  image&rsquo;s own bounds, so one setting always yields a valid rectangle per file.
                </p>
                <div>
                  <Label htmlFor="img-crop-x">Left X (px)</Label>
                  <Input id="img-crop-x" type="number" min={0} value={cropX} onChange={(e) => setCropX(e.target.value === '' ? '' : Number(e.target.value))} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-crop-y">Top Y (px)</Label>
                  <Input id="img-crop-y" type="number" min={0} value={cropY} onChange={(e) => setCropY(e.target.value === '' ? '' : Number(e.target.value))} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-crop-w">Width (px)</Label>
                  <Input id="img-crop-w" type="number" min={1} placeholder="e.g. 300" value={cropW} onChange={(e) => setCropW(e.target.value === '' ? '' : Number(e.target.value))} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-crop-h">Height (px)</Label>
                  <Input id="img-crop-h" type="number" min={1} placeholder="e.g. 200" value={cropH} onChange={(e) => setCropH(e.target.value === '' ? '' : Number(e.target.value))} className="mt-2" />
                </div>
              </>
            )}
            {mode === 'rotate' && (
              <div className="sm:col-span-2">
                <Label>Rotate clockwise by</Label>
                <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Rotation angle">
                  {([90, 180, 270] as Rotation[]).map((deg) => (
                    <button
                      key={deg}
                      aria-pressed={rotation === deg}
                      onClick={() => setRotation(deg)}
                      className={
                        rotation === deg
                          ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                          : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
                      }
                    >
                      {String(deg)}°
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Quarter turns only, so no pixels are resampled or blurred. 90° and 270° swap the
                  width and height.
                </p>
              </div>
            )}
            {mode === 'flip' && (
              <div className="flex flex-wrap gap-6 sm:col-span-2">
                <div className="flex items-center gap-2">
                  <Switch id="img-flip-h" checked={flipH} onCheckedChange={setFlipH} />
                  <Label htmlFor="img-flip-h">Mirror horizontally</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch id="img-flip-v" checked={flipV} onCheckedChange={setFlipV} />
                  <Label htmlFor="img-flip-v">Mirror vertically</Label>
                </div>
                <p className="w-full text-xs text-muted-foreground">
                  Both on at once is the same as a 180° rotation, which is fine — pick whichever
                  reads better for the job at hand.
                </p>
              </div>
            )}
            {mode === 'resize' && (
              <>
                <div className="sm:col-span-2">
                  <Label>Preset sizes</Label>
                  <div role="group" aria-label="Preset sizes" className="mt-2 flex flex-wrap gap-2">
                    {PRESET_SIZES.map((p) => {
                      const active = !lockAspect && widthPx === p.w && heightPx === p.h
                      return (
                        <button
                          key={p.label}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${p.label} preset — ${p.w} by ${p.h} pixels`}
                          title={`${p.label}: ${p.w} × ${p.h}`}
                          onClick={() => applyPreset(p)}
                          className={
                            active
                              ? 'inline-flex min-h-11 items-center rounded-full border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground'
                              : 'inline-flex min-h-11 items-center rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'
                          }
                        >
                          {p.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div>
                  <Label htmlFor="img-width">Width (px)</Label>
                  <Input id="img-width" type="number" min={1} placeholder="e.g. 1280" value={widthPx} onChange={(e) => setWidthField(e.target.value ? Number(e.target.value) : '')} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-height">Height (px)</Label>
                  <Input id="img-height" type="number" min={1} placeholder="e.g. 720" value={heightPx} onChange={(e) => setHeightField(e.target.value ? Number(e.target.value) : '')} className="mt-2" />
                </div>
                <div>
                  <Label htmlFor="img-scale">Or scale: {scale}%</Label>
                  <Slider id="img-scale" min={5} max={200} step={5} value={[scale]} onValueChange={([v]) => setScale(v)} className="mt-2" />
                </div>
                <div className="flex items-center pt-4">
                  <button
                    type="button"
                    onClick={toggleLock}
                    aria-pressed={lockAspect}
                    aria-label="Lock aspect ratio"
                    className={
                      lockAspect
                        ? 'inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/60 bg-primary/10 px-4 text-sm font-medium text-primary'
                        : 'inline-flex min-h-11 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'
                    }
                  >
                    {lockAspect ? <Link2 className="size-4" aria-hidden="true" /> : <Link2Off className="size-4" aria-hidden="true" />}
                    {lockAspect ? 'Aspect locked' : 'Aspect free'}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Presets fill both fields and unlock the ratio; with the ratio locked, editing one
                  dimension updates the other to the first image&rsquo;s proportions. Nothing runs
                  until you press &ldquo;Process now&rdquo;.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {outputs.length > 0 && (
        <div className="mt-4" role="status">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-4">
            <p className="text-sm font-medium">
              {outputs.length} result{outputs.length === 1 ? '' : 's'} · {formatBytes(outputSize)}
              {saving > 0 && <span className="ml-1 text-primary">({saving}% smaller)</span>}
            </p>
            <DownloadAllButton
              files={outputs.map((o) => ({ name: o.name, blob: o.blob }))}
              archiveName="images.zip"
            />
          </div>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {outputs.map((o) => (
              <li key={o.name} className="flex items-center gap-3 rounded-xl border bg-card p-3">
                <img
                  src={o.url}
                  alt={`Processed result ${o.name}`}
                  className="size-14 rounded-lg border object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{o.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.width}×{o.height} · {formatBytes(o.originalSize)} → {formatBytes(o.blob.size)}
                    {o.blob.size < o.originalSize && (
                      <span className="text-primary"> ({Math.round((1 - o.blob.size / o.originalSize) * 100)}%)</span>
                    )}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => downloadBlob(o.blob, o.name)}>
                  Save
                </Button>
              </li>
            ))}
          </ul>

          {cmp && (
            <div className="mt-3 rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="img-compare-file">Compare original vs result</Label>
                {outputs.length > 1 && (
                  <select
                    id="img-compare-file"
                    value={cmpIdx}
                    onChange={(e) => { setCompareIdx(Number(e.target.value)); setComparePos(50) }}
                    aria-label="Processed file to compare against its original"
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    data-testid="img-compare-file"
                  >
                    {outputs.map((o, i) => (
                      <option key={`${o.name}-${i}`} value={i}>{o.name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="relative mt-2 overflow-hidden rounded-lg border" data-testid="img-compare">
                <img src={cmp.srcUrl} alt={`Original of ${cmp.name}`} className="block w-full" />
                <img
                  src={cmp.url}
                  alt={`Processed result of ${cmp.name}`}
                  className="absolute inset-0 h-full w-full object-contain"
                  style={{ clipPath: `inset(0 0 0 ${comparePos}%)`, background: CHECKER }}
                />
              </div>
              <input
                id="img-compare-slider"
                type="range"
                min={0}
                max={100}
                value={comparePos}
                onChange={(e) => setComparePos(Number(e.target.value))}
                aria-label="Compare position — left of the divider shows the original, right shows the processed result"
                className="mt-2 w-full cursor-pointer accent-[var(--primary)]"
                data-testid="img-compare-slider"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Drag the slider: original on the left, processed result on the right.
                {mode === 'crop' || mode === 'rotate'
                  ? ' Crop and 90°/270° rotation change the frame, so the result is letterboxed inside the original\u2019s outline.'
                  : ''}
              </p>
            </div>
          )}
        </div>
      )}

      <PrivacyStrip detail="Every pixel is processed by this browser's own Canvas engine — compression, conversion, resizing, cropping, rotation and mirroring alike. Your images are never uploaded to anyone." />
    </div>
  )
}
