'use client'

// Image Blend — put a second image over a base image and combine them with a
// classic per-pixel blend mode: multiply, screen, overlay, difference,
// lighten or darken, then dial the layer back with an opacity slider. The
// layer is scaled and center-cropped to cover the base frame (the base's
// dimensions win), so the result always comes out at A's size.
//
// Every pixel is combined by this tab's own Canvas engine; nothing uploads.
// The live render runs through the exact encode path the download uses, so
// what the result card shows is byte-for-byte what gets saved. Controls
// persist under sow-imageblend-settings-v1 (the images never do).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Image as ImageIcon, Layers, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  formatBytes,
  safeFilename,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Target = 'image/png' | 'image/jpeg' | 'image/webp'
type BlendMode = 'multiply' | 'screen' | 'overlay' | 'difference' | 'lighten' | 'darken'

interface LoadedImage {
  file: File
  bitmap: ImageBitmap
  /** True when the source was decoded above the work cap and downscaled. */
  downscaled: boolean
}

interface RenderOut {
  blob: Blob
  width: number
  height: number
  name: string
}

const MIME_EXT: Record<Target, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

function mimeLabel(t: string): string {
  if (t === 'image/png') return 'PNG'
  if (t === 'image/jpeg') return 'JPEG'
  if (t === 'image/webp') return 'WebP'
  if (t === 'image/gif') return 'GIF'
  if (t === 'image/bmp') return 'BMP'
  return t || 'unknown'
}

const CHECKER = 'repeating-conic-gradient(#e7e5e4 0% 25%, #fafaf9 0% 50%) 0 0 / 16px 16px'

const CHIP_ON =
  'inline-flex min-h-11 items-center rounded-full border border-primary bg-primary px-4 text-sm font-medium text-primary-foreground'
const CHIP_OFF =
  'inline-flex min-h-11 items-center rounded-full border bg-background px-4 text-sm font-medium text-muted-foreground hover:text-foreground'

// Ceilings: above 100 MP the decode spike itself is the hazard, so the file
// is refused outright. The base image is additionally capped at 12 MP — the
// blend loop reads both frames pixel-by-pixel, and 12 MP keeps that pass
// responsive. The layer is never pixel-scanned at its own size (it is drawn
// cover-fit into the base frame first), so it carries no work cap.
const MAX_PIXELS = 100 * 1_000_000
const BASE_WORK_PIXELS = 12 * 1_000_000

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

/** Decode with EXIF orientation applied when the browser supports it, falling
 *  back to a plain decode when the option is not honored. */
async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return await createImageBitmap(file)
  }
}

/** Decode + cap in one intake step: >100 MP is refused (the caller reports
 *  it honestly), anything above `workPixels` is downscaled once so the
 *  render and the download share the same pixel grid. Pass MAX_PIXELS as the
 *  work cap to get refusal-only behavior (no downscale). */
async function intakeImage(file: File, workPixels: number): Promise<LoadedImage> {
  const raw = await decodeImage(file)
  const area = raw.width * raw.height
  if (area > MAX_PIXELS) {
    raw.close()
    throw new Error(`too-large:${Math.round(area / 1_000_000)}`)
  }
  if (area <= workPixels) return { file, bitmap: raw, downscaled: false }
  const k = Math.sqrt(workPixels / area)
  const w = Math.max(1, Math.round(raw.width * k))
  const h = Math.max(1, Math.round(raw.height * k))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  if (!ctx) return { file, bitmap: raw, downscaled: false }
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(raw, 0, 0, w, h)
  const out = canvas.transferToImageBitmap()
  raw.close()
  return { file, bitmap: out, downscaled: true }
}

/** The six blend formulas, written as pure per-channel functions on 0–255
 *  values. `a` is the base channel, `b` the layer channel. */
const BLEND_FN: Record<BlendMode, (a: number, b: number) => number> = {
  multiply: (a, b) => (a * b) / 255,
  screen: (a, b) => 255 - ((255 - a) * (255 - b)) / 255,
  overlay: (a, b) => (a <= 127 ? (2 * a * b) / 255 : 255 - (2 * (255 - a) * (255 - b)) / 255),
  difference: (a, b) => Math.abs(a - b),
  lighten: (a, b) => (a > b ? a : b),
  darken: (a, b) => (a < b ? a : b),
}

const BLEND_MODES: BlendMode[] = ['multiply', 'screen', 'overlay', 'difference', 'lighten', 'darken']

const MODE_LABELS: Record<BlendMode, string> = {
  multiply: 'Multiply',
  screen: 'Screen',
  overlay: 'Overlay',
  difference: 'Difference',
  lighten: 'Lighten',
  darken: 'Darken',
}

/** One honest line per mode, said where the choice is made. */
const MODE_NOTES: Record<BlendMode, string> = {
  multiply: 'Multiplies the channels — white areas vanish, colors darken toward ink.',
  screen: 'The inverse of multiply — black areas vanish, colors lighten toward the lightest layer.',
  overlay: 'Darkens or lightens around the base midtones — shadows deepen, highlights lift.',
  difference: 'Keeps the absolute channel difference — identical aligned areas turn black.',
  lighten: 'Keeps the lighter of the two channels at every pixel.',
  darken: 'Keeps the darker of the two channels at every pixel.',
}

interface ImageBlendSettings {
  mode: BlendMode
  opacity: number
  format: Target
  quality: number
}

const DEFAULTS: ImageBlendSettings = {
  mode: 'multiply',
  opacity: 70,
  format: 'image/png',
  quality: 90,
}

const TARGETS: Target[] = ['image/png', 'image/jpeg', 'image/webp']

export function ImageBlendTool() {
  const [slotA, setSlotA] = useState<LoadedImage | null>(null)
  const [slotB, setSlotB] = useState<LoadedImage | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [previewA, setPreviewA] = useState<string | null>(null)
  const previewARef = useRef<string | null>(null)
  const mintedARef = useRef<File | null>(null)
  const [previewB, setPreviewB] = useState<string | null>(null)
  const previewBRef = useRef<string | null>(null)
  const mintedBRef = useRef<File | null>(null)

  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const proofUrlRef = useRef<string | null>(null)
  const proofBlobRef = useRef<Blob | null>(null)
  const [proofMeta, setProofMeta] = useState<{ width: number; height: number; bytes: number; name: string } | null>(null)
  const [proofBusy, setProofBusy] = useState(false)
  const [proofError, setProofError] = useState<string | null>(null)
  const [copiedUri, setCopiedUri] = useState(false)
  const proofRunRef = useRef(0)
  const proofTimerRef = useRef<number | null>(null)
  const proofFnRef = useRef<() => void>(() => {})

  const [settings, setSettings] = useToolSettings<ImageBlendSettings>('imageblend', DEFAULTS)

  const handleBase = useCallback(
    async (files: File[]) => {
      setError(null)
      const list = files.filter(isImage)
      if (!list.length) {
        setError('None of those files is an image this tool can read — drop a PNG, JPEG, WebP, GIF or BMP.')
        return
      }
      if (files.length > 1) setError('Each slot takes one image — only the first file was used.')
      const f = list[0]
      let loaded: LoadedImage
      try {
        loaded = await intakeImage(f, BASE_WORK_PIXELS)
      } catch (e) {
        if (e instanceof Error && e.message.startsWith('too-large:')) {
          setError(
            `${f.name} is ${e.message.slice(10)} MP — the cap here is 100 MP, because decoding and canvas work happen in this tab's memory.`,
          )
        } else {
          setError('This browser could not decode that image.')
        }
        return
      }
      if (slotA) slotA.bitmap.close()
      setSlotA(loaded)
    },
    [slotA],
  )

  const handleLayer = useCallback(
    async (files: File[]) => {
      setError(null)
      const list = files.filter(isImage)
      if (!list.length) {
        setError('None of those files is an image this tool can read — drop a PNG, JPEG, WebP, GIF or BMP.')
        return
      }
      if (files.length > 1) setError('Each slot takes one image — only the first file was used.')
      const f = list[0]
      let loaded: LoadedImage
      try {
        // Layer: refusal-only intake (no work downscale — it is drawn
        // cover-fit into the base frame, never pixel-scanned at full size).
        loaded = await intakeImage(f, MAX_PIXELS)
      } catch (e) {
        if (e instanceof Error && e.message.startsWith('too-large:')) {
          setError(
            `${f.name} is ${e.message.slice(10)} MP — the cap here is 100 MP, because decoding and canvas work happen in this tab's memory.`,
          )
        } else {
          setError('This browser could not decode that image.')
        }
        return
      }
      if (slotB) slotB.bitmap.close()
      setSlotB(loaded)
    },
    [slotB],
  )

  function removeSlot(which: 'a' | 'b') {
    setError(null)
    if (which === 'a') {
      if (slotA) slotA.bitmap.close()
      setSlotA(null)
    } else {
      if (slotB) slotB.bitmap.close()
      setSlotB(null)
    }
  }

  function makeSample(which: 'a' | 'b') {
    setError(null)
    buildSampleImage(which)
      .then((f) => void (which === 'a' ? handleBase([f]) : handleLayer([f])))
      .catch(() => setError('Could not generate the sample image on this device.'))
  }

  // Object-URL lifecycle per slot: minted inside a deferred timeout (never
  // synchronously in the effect body), swapped only after the new URL exists,
  // revoked on unmount. A rendered result belongs to the pair it was rendered
  // from — dropped the moment either slot changes.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = slotA?.file ?? null
      if (f && mintedARef.current === f && previewARef.current) return
      const old = previewARef.current
      if (f) {
        const url = URL.createObjectURL(f)
        previewARef.current = url
        mintedARef.current = f
        setPreviewA(url)
      } else {
        previewARef.current = null
        mintedARef.current = null
        setPreviewA(null)
      }
      if (old) URL.revokeObjectURL(old)
      const oldProof = proofUrlRef.current
      proofUrlRef.current = null
      proofBlobRef.current = null
      setProofUrl(null)
      setProofMeta(null)
      setProofError(null)
      setCopiedUri(false)
      if (oldProof) URL.revokeObjectURL(oldProof)
    }, 0)
    return () => window.clearTimeout(t)
  }, [slotA])

  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = slotB?.file ?? null
      if (f && mintedBRef.current === f && previewBRef.current) return
      const old = previewBRef.current
      if (f) {
        const url = URL.createObjectURL(f)
        previewBRef.current = url
        mintedBRef.current = f
        setPreviewB(url)
      } else {
        previewBRef.current = null
        mintedBRef.current = null
        setPreviewB(null)
      }
      if (old) URL.revokeObjectURL(old)
      const oldProof = proofUrlRef.current
      proofUrlRef.current = null
      proofBlobRef.current = null
      setProofUrl(null)
      setProofMeta(null)
      setProofError(null)
      setCopiedUri(false)
      if (oldProof) URL.revokeObjectURL(oldProof)
    }, 0)
    return () => window.clearTimeout(t)
  }, [slotB])

  useEffect(() => {
    return () => {
      if (previewARef.current) URL.revokeObjectURL(previewARef.current)
      if (previewBRef.current) URL.revokeObjectURL(previewBRef.current)
      if (proofUrlRef.current) URL.revokeObjectURL(proofUrlRef.current)
    }
  }, [])

  // Keeps the ref pointed at the latest render's runProof so the debounced
  // effect below can fire it without re-running on every render.
  useEffect(() => {
    proofFnRef.current = runProof
  })

  const bumpProofRun = useCallback(() => {
    proofRunRef.current++
  }, [])

  // Live render: 250 ms after the last change to either slot or any control.
  // Cleanup cancels the pending render and bumps the run id, discarding a
  // result whose settings were superseded mid-encode.
  useEffect(() => {
    if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
    proofTimerRef.current = window.setTimeout(() => {
      void proofFnRef.current()
    }, 250)
    return () => {
      if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
      bumpProofRun()
    }
  }, [slotA, slotB, settings, bumpProofRun])

  async function encodeCanvas(
    canvas: OffscreenCanvas,
    w: number,
    h: number,
    baseName: string,
    suffix: string,
    mime: Target,
    quality: number,
  ): Promise<RenderOut> {
    let target = canvas
    if (mime === 'image/jpeg') {
      // JPEG has no alpha channel — flatten onto white so cutouts do not
      // come back with black holes.
      const flat = new OffscreenCanvas(w, h)
      const fctx = flat.getContext('2d')
      if (!fctx) throw new Error('canvas-unavailable')
      fctx.fillStyle = '#ffffff'
      fctx.fillRect(0, 0, w, h)
      fctx.drawImage(canvas, 0, 0)
      target = flat
    }
    const blob = await target.convertToBlob({
      type: mime,
      quality: mime === 'image/png' ? undefined : clampN(quality, 5, 100) / 100,
    })
    const base = safeFilename(baseName.replace(/\.[^.]+$/, ''), 'image')
    return { blob, width: w, height: h, name: `${base}${suffix}.${MIME_EXT[mime]}` }
  }

  async function renderBlend(): Promise<RenderOut> {
    const a = slotA
    const b = slotB
    if (!a || !b) throw new Error('missing-slot')
    const w = a.bitmap.width
    const h = a.bitmap.height
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('canvas-unavailable')
    ctx.drawImage(a.bitmap, 0, 0)

    // The layer is scaled to COVER the base frame and center-cropped — the
    // base's dimensions always win, nothing is stretched.
    const bw = b.bitmap.width
    const bh = b.bitmap.height
    const cover = Math.max(w / bw, h / bh)
    const layer = new OffscreenCanvas(w, h)
    const lctx = layer.getContext('2d', { willReadFrequently: true })
    if (!lctx) throw new Error('canvas-unavailable')
    lctx.drawImage(b.bitmap, (w - bw * cover) / 2, (h - bh * cover) / 2, bw * cover, bh * cover)

    const base = ctx.getImageData(0, 0, w, h)
    const lay = lctx.getImageData(0, 0, w, h)
    const bp = base.data
    const lp = lay.data
    const fn = BLEND_FN[settings.mode]
    const op = clampN(settings.opacity, 0, 100) / 100
    // out = mix(base, blend(base, layer), opacity). Alpha always stays the
    // base's own alpha, so a transparent base keeps its shape.
    if (op > 0) {
      for (let i = 0; i < bp.length; i += 4) {
        bp[i] = bp[i] + (fn(bp[i], lp[i]) - bp[i]) * op
        bp[i + 1] = bp[i + 1] + (fn(bp[i + 1], lp[i + 1]) - bp[i + 1]) * op
        bp[i + 2] = bp[i + 2] + (fn(bp[i + 2], lp[i + 2]) - bp[i + 2]) * op
      }
      ctx.putImageData(base, 0, 0)
    }
    return await encodeCanvas(canvas, w, h, a.file.name, '-blended', settings.format, settings.quality)
  }

  async function runProof() {
    if (!slotA || !slotB) return
    const myRun = ++proofRunRef.current
    setProofBusy(true)
    try {
      const out = await renderBlend()
      if (myRun !== proofRunRef.current) return
      const url = URL.createObjectURL(out.blob)
      const old = proofUrlRef.current
      proofUrlRef.current = url
      proofBlobRef.current = out.blob
      setProofUrl(url)
      setProofMeta({ width: out.width, height: out.height, bytes: out.blob.size, name: out.name })
      setProofError(null)
      setCopiedUri(false)
      if (old) URL.revokeObjectURL(old)
    } catch {
      if (myRun !== proofRunRef.current) return
      setProofError('Live render could not complete with these settings — the images may be too large for this device.')
    } finally {
      if (myRun === proofRunRef.current) setProofBusy(false)
    }
  }

  function downloadResult() {
    const blob = proofBlobRef.current
    if (!blob || !proofMeta) return
    downloadBlob(blob, proofMeta.name)
  }

  function copyDataUri() {
    const blob = proofBlobRef.current
    if (!blob) return
    const reader = new FileReader()
    reader.onload = () => {
      void copyWithFeedback(String(reader.result), { silent: true }).then((ok) => {
        if (ok) {
          setCopiedUri(true)
          window.setTimeout(() => setCopiedUri(false), 1600)
        } else {
          toast.error('Copy failed — the data URI may be too large for the clipboard. Save the file instead.')
        }
      })
    }
    reader.onerror = () => toast.error('Could not read the result back for copying.')
    reader.readAsDataURL(blob)
  }

  const aW = slotA?.bitmap.width ?? 0
  const aH = slotA?.bitmap.height ?? 0

  const slotCard = (which: 'a' | 'b') => {
    const slot = which === 'a' ? slotA : slotB
    const url = which === 'a' ? previewA : previewB
    if (!slot) return null
    return (
      <div className="rounded-xl border bg-background p-3" data-testid={`image-blend-slot-${which}`}>
        <div className="flex items-start gap-3">
          {url ? (
            <img
              src={url}
              alt={`${which === 'a' ? 'Base' : 'Layer'} image thumbnail`}
              className="size-16 shrink-0 rounded-lg border object-cover"
              style={{ background: CHECKER }}
            />
          ) : (
            <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border bg-muted">
              <span className="text-xs text-muted-foreground">…</span>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{slot.file.name}</p>
            <p className="text-xs text-muted-foreground">
              {slot.bitmap.width}×{slot.bitmap.height} · {formatBytes(slot.file.size)} · {mimeLabel(slot.file.type)}
            </p>
            {slot.downscaled && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Downscaled from the source to fit the work cap — output uses this size.
              </p>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="mt-1 h-8 text-muted-foreground"
              onClick={() => removeSlot(which)}
              aria-label={`Remove the ${which === 'a' ? 'base' : 'layer'} image`}
              data-testid={`image-blend-remove-${which}`}
            >
              <X className="size-4" aria-hidden="true" /> Remove
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-medium">
            <ImageIcon className="size-4 text-primary" aria-hidden="true" /> Base image (A) — sets the result size
          </p>
          {slotA ? (
            slotCard('a')
          ) : (
            <>
              <DropZone
                onFiles={(f) => void handleBase(f)}
                accept="image/*"
                multiple={false}
                title="Drop the base image"
                hint="The blend happens in this image's frame — over 12 MP it is downscaled first."
              />
              <div className="mt-2">
                <Button variant="secondary" className="min-h-11" onClick={() => makeSample('a')} data-testid="image-blend-sample-a">
                  Try a sample base
                </Button>
              </div>
            </>
          )}
        </div>
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-medium">
            <Layers className="size-4 text-primary" aria-hidden="true" /> Layer image (B) — cover-cropped to A
          </p>
          {slotB ? (
            slotCard('b')
          ) : (
            <>
              <DropZone
                onFiles={(f) => void handleLayer(f)}
                accept="image/*"
                multiple={false}
                title="Drop the layer image"
                hint="Scaled and center-cropped to cover the base frame — over 100 MP it is refused."
              />
              <div className="mt-2">
                <Button variant="secondary" className="min-h-11" onClick={() => makeSample('b')} data-testid="image-blend-sample-b">
                  Try a sample layer
                </Button>
              </div>
            </>
          )}
        </div>
      </div>

      {slotA && (
        <div className="mt-4 rounded-xl border bg-card p-4">
          <div className="mt-1 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Blend mode</Label>
              <div className="mt-2 flex flex-wrap gap-1.5 rounded-2xl border bg-muted/40 p-1" role="group" aria-label="Blend mode">
                {BLEND_MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={settings.mode === m}
                    onClick={() => setSettings({ mode: m })}
                    className={settings.mode === m ? CHIP_ON : CHIP_OFF}
                    data-testid={`image-blend-mode-${m}`}
                  >
                    {MODE_LABELS[m]}
                  </button>
                ))}
              </div>
              <p aria-live="polite" data-testid="image-blend-mode-note" className="mt-2 text-xs text-muted-foreground">
                {MODE_NOTES[settings.mode]}
              </p>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="image-blend-opacity">Layer opacity: {settings.opacity}%</Label>
              <Slider
                id="image-blend-opacity"
                aria-label="Blend opacity, 0 to 100 percent"
                min={0}
                max={100}
                step={1}
                value={[settings.opacity]}
                onValueChange={([v]) => setSettings({ opacity: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                0% is the base image untouched; 100% is the full blend. In between, the blended result fades
                back toward the base.
              </p>
            </div>
            <div className="sm:col-span-2">
              <Label>Export format</Label>
              <div className="mt-2 flex gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Export format">
                {TARGETS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={settings.format === t}
                    onClick={() => setSettings({ format: t })}
                    className={settings.format === t ? CHIP_ON : CHIP_OFF}
                    data-testid={`image-blend-format-${MIME_EXT[t]}`}
                  >
                    {MIME_EXT[t].toUpperCase()}
                  </button>
                ))}
              </div>
              {settings.format === 'image/png' ? (
                <p className="mt-2 text-xs text-muted-foreground">PNG is lossless — no quality slider applies.</p>
              ) : (
                <div className="mt-2">
                  <Label htmlFor="image-blend-quality">Quality: {settings.quality}%</Label>
                  <Slider
                    id="image-blend-quality"
                    aria-label="Quality, 5 to 100 percent"
                    min={5}
                    max={100}
                    step={1}
                    value={[settings.quality]}
                    onValueChange={([v]) => setSettings({ quality: v })}
                    className="mt-2"
                  />
                </div>
              )}
            </div>
          </div>

          <p aria-live="polite" data-testid="image-blend-proof-status" className="mt-3 text-xs text-muted-foreground">
            {!slotB
              ? 'Drop a layer image to blend — the result renders once both slots are filled.'
              : proofBusy
                ? 'Rendering the blend with your current settings…'
                : proofMeta
                  ? `Result ${proofMeta.width}×${proofMeta.height} · ${formatBytes1Local(proofMeta.bytes)}`
                  : 'Waiting for the first render…'}
          </p>
          {proofError && (
            <p role="alert" className="mt-2 text-xs text-destructive" data-testid="image-blend-proof-error">
              {proofError}
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {proofUrl && proofMeta && (
        <div className="mt-4 rounded-xl border bg-card p-4" role="status" data-testid="image-blend-result">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">Result — ready to save</p>
              <p aria-live="polite" data-testid="image-blend-result-meta" className="mt-0.5 text-xs text-muted-foreground">
                {proofMeta.width}×{proofMeta.height} · {formatBytes1Local(proofMeta.bytes)} ·{' '}
                {MIME_EXT[settings.format].toUpperCase()} · {proofMeta.name}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={copyDataUri} data-testid="image-blend-copy-uri">
                {copiedUri ? (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copiedUri ? 'Copied' : 'Copy as data URI'}
              </Button>
              <Button className="min-h-[44px]" onClick={downloadResult} data-testid="image-blend-download">
                <Download className="size-4" aria-hidden="true" /> Download
              </Button>
            </div>
          </div>
          <div className="mt-3 overflow-hidden rounded-lg border" style={{ background: CHECKER }}>
            <img
              src={proofUrl}
              alt={`Blended result — ${proofMeta.width}×${proofMeta.height} pixels`}
              className="block max-h-96 w-full object-contain"
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            The download is the exact file this card renders — same pixels, same bytes. The layer was
            cover-cropped into the base frame, so the result is always the base&rsquo;s size
            {aW > 0 ? ` (${aW}×${aH})` : ''}.
          </p>
        </div>
      )}

      <PrivacyStrip detail="Blending runs entirely in this browser's Canvas engine — the images never upload and everything runs on this device. Your settings stay in this browser (sow-imageblend-settings-v1); your images never do." />
    </div>
  )
}

/** One-decimal byte formatter for the proof lines (matches the sibling image
 *  tools' treatment at both magnitudes). */
function formatBytes1Local(n: number): string {
  if (n < 1e3) return `${n} B`
  if (n < 1e6) return `${(n / 1e3).toFixed(1)} KB`
  return `${(n / 1e6).toFixed(1)} MB`
}

/** A 900×600 scene drawn entirely on canvas — gradient sky, sun, ridges,
 *  tonal circles and a caption — returned as a PNG File so it flows through
 *  the same intake path as a dropped file. Nothing is fetched. The two
 *  variants differ in tone so a blend of the pair shows visible movement. */
function buildSampleImage(which: 'a' | 'b'): Promise<File> {
  const W = 900
  const H = 600
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('canvas-unavailable'))
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  if (which === 'a') {
    sky.addColorStop(0, '#2b4a6f')
    sky.addColorStop(0.6, '#7fa3c4')
    sky.addColorStop(1, '#d9e6ee')
  } else {
    sky.addColorStop(0, '#6f2b3a')
    sky.addColorStop(0.6, '#c47f8f')
    sky.addColorStop(1, '#eed9de')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = which === 'a' ? '#f2c14e' : '#4ec3f2'
  ctx.beginPath()
  ctx.arc(700, 150, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.beginPath()
  ctx.arc(700, 150, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = which === 'a' ? '#3c5a76' : '#76543c'
  ctx.beginPath()
  ctx.moveTo(0, 380)
  ctx.lineTo(210, 230)
  ctx.lineTo(420, 380)
  ctx.lineTo(560, 270)
  ctx.lineTo(760, 380)
  ctx.lineTo(900, 330)
  ctx.lineTo(900, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#e8f0f4'
  ctx.fillRect(0, 430, W, H - 430)
  const tones = which === 'a'
    ? ['#1c1c1c', '#3f3f3f', '#636363', '#878787', '#ababab', '#cfcfcf', '#f3f3f3']
    : ['#161616', '#39292f', '#5c3c44', '#7f5659', '#a27671', '#c59d92', '#f3e3da']
  tones.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(120 + i * 110, 510, 42, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText(which === 'a' ? 'Sample base (A) — drawn in this tab' : 'Sample layer (B) — drawn in this tab', 28, 56)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], `sample-${which}.png`, { type: 'image/png' }))
      else reject(new Error('sample-encode-failed'))
    }, 'image/png')
  })
}
