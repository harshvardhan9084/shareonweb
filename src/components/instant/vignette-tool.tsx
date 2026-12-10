'use client'

// Vignette — darken (or tint) the frame's edges with a smooth radial falloff:
// pixels blend toward the chosen color as their distance from the center
// passes an inner radius, over a softness span, up to a strength cap. The
// classic lens-edge look, done as plain per-pixel math so the preview and the
// download read identically in every browser.
//
// Every pixel is rewritten by this tab's own Canvas engine; nothing uploads.
// The live proof re-encodes through the exact encode path the download uses,
// so what the pair shows is byte-for-byte what gets saved. Controls persist
// under sow-vignette-settings-v1 (the images never do).

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, Image as ImageIcon, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  DropZone,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  safeFilename,
} from '@/components/instant/instant-kit'
import { ProofPair } from '@/components/instant/proof-pair'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

type Target = 'image/png' | 'image/jpeg' | 'image/webp'

interface LoadedImage {
  file: File
  bitmap: ImageBitmap
  /** True when the source was decoded above the 25 MP work cap and downscaled. */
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

// Pixel ceilings, consistent with the sibling image tools: above 100 MP the
// decode spike itself is the hazard, so the file is refused; above 25 MP the
// frame is downscaled once at intake so every later pass (and the preview)
// runs on the same honest dimensions.
const MAX_PIXELS = 100 * 1_000_000
const WORK_PIXELS = 25 * 1_000_000

const isImage = (f: File) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)

function clampN(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

function formatBytes1(n: number): string {
  if (n < 1e3) return `${n} B`
  if (n < 1e6) return `${(n / 1e3).toFixed(1)} KB`
  return `${(n / 1e6).toFixed(1)} MB`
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
 *  it honestly), >25 MP is downscaled once so the preview and the download
 *  always share the same pixel grid. */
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

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return [0, 0, 0]
  const v = parseInt(m[1], 16)
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

/** A 900×600 scene drawn entirely on canvas — gradient sky, sun, ridges,
 *  tonal circles and a caption — returned as a PNG File so it flows through
 *  the same intake path as a dropped file. Nothing is fetched. */
function buildSampleImage(): Promise<File> {
  const W = 900
  const H = 600
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('canvas-unavailable'))
  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#2b4a6f')
  sky.addColorStop(0.6, '#7fa3c4')
  sky.addColorStop(1, '#d9e6ee')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#f2c14e'
  ctx.beginPath()
  ctx.arc(700, 150, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = 'rgba(242, 193, 78, 0.35)'
  ctx.beginPath()
  ctx.arc(700, 150, 120, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#3c5a76'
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
  const tones = ['#1c1c1c', '#3f3f3f', '#636363', '#878787', '#ababab', '#cfcfcf', '#f3f3f3']
  tones.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(120 + i * 110, 510, 42, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Sample image — drawn in this tab', 28, 56)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'sample-image.png', { type: 'image/png' }))
      else reject(new Error('sample-encode-failed'))
    }, 'image/png')
  })
}

interface VignetteSettings {
  strength: number
  inner: number
  softness: number
  color: string
  format: Target
  quality: number
}

const DEFAULTS: VignetteSettings = {
  strength: 45,
  inner: 55,
  softness: 60,
  color: '#000000',
  format: 'image/png',
  quality: 90,
}

const TARGETS: Target[] = ['image/png', 'image/jpeg', 'image/webp']

export function VignetteTool() {
  const [img, setImg] = useState<LoadedImage | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const mintedForRef = useRef<File | null>(null)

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

  const [settings, setSettings] = useToolSettings<VignetteSettings>('vignette', DEFAULTS)

  const handleFiles = useCallback(
    async (files: File[]) => {
      setError(null)
      const list = files.filter(isImage)
      if (!list.length) {
        setError('None of those files is an image this tool can read — drop a PNG, JPEG, WebP, GIF or BMP.')
        return
      }
      if (files.length > 1) setError('This tool works on one image at a time — only the first image was used.')
      const f = list[0]
      let loaded: LoadedImage
      try {
        loaded = await intakeImage(f, WORK_PIXELS)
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
      if (img) img.bitmap.close()
      setImg(loaded)
    },
    [img],
  )

  function reset() {
    if (img) img.bitmap.close()
    setImg(null)
    setError(null)
  }

  function makeSample() {
    setError(null)
    buildSampleImage()
      .then((f) => void handleFiles([f]))
      .catch(() => setError('Could not generate the sample image on this device.'))
  }

  // Object-URL lifecycle: minted inside a deferred timeout (never synchronously
  // in the effect body), swapped only after the new URL exists, revoked on
  // unmount. A proof belongs to the image it was rendered from — dropped the
  // moment that image changes.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = img?.file ?? null
      if (f && mintedForRef.current === f && previewUrlRef.current) return
      const old = previewUrlRef.current
      if (f) {
        const url = URL.createObjectURL(f)
        previewUrlRef.current = url
        mintedForRef.current = f
        setPreviewUrl(url)
      } else {
        previewUrlRef.current = null
        mintedForRef.current = null
        setPreviewUrl(null)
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
  }, [img])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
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

  // Live proof: 250 ms after the last change to the image or any control,
  // re-render the result. Cleanup cancels the pending render and bumps the
  // run id, discarding a result whose settings were superseded mid-encode.
  useEffect(() => {
    if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
    proofTimerRef.current = window.setTimeout(() => {
      void proofFnRef.current()
    }, 250)
    return () => {
      if (proofTimerRef.current != null) window.clearTimeout(proofTimerRef.current)
      bumpProofRun()
    }
  }, [img, settings, bumpProofRun])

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

  async function renderVignette(loaded: LoadedImage): Promise<RenderOut> {
    const w = loaded.bitmap.width
    const h = loaded.bitmap.height
    const canvas = new OffscreenCanvas(w, h)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('canvas-unavailable')
    ctx.drawImage(loaded.bitmap, 0, 0)
    const frame = ctx.getImageData(0, 0, w, h)
    const px = frame.data
    const sF = clampN(settings.strength, 0, 100) / 100
    if (sF > 0) {
      const [cr, cg, cb] = hexToRgb(settings.color)
      // Distances are normalized so the farthest corner sits at exactly 1.
      const cx = (w - 1) / 2
      const cy = (h - 1) / 2
      const invMax = 1 / Math.sqrt(cx * cx + cy * cy)
      const inner = clampN(settings.inner, 20, 90) / 100
      // The falloff spans from the inner radius outward across the softness
      // span (smoothstep, so it eases in and eases out).
      const outer = inner + Math.max(0.01, clampN(settings.softness, 5, 90) / 100)
      const span = outer - inner
      for (let y = 0; y < h; y++) {
        const dy = y - cy
        const dy2 = dy * dy
        for (let x = 0; x < w; x++) {
          const dx = x - cx
          const d = Math.sqrt(dx * dx + dy2) * invMax
          let t = (d - inner) / span
          t = t <= 0 ? 0 : t >= 1 ? 1 : t
          const k = sF * (t * t * (3 - 2 * t))
          if (k > 0) {
            const i = (y * w + x) * 4
            // Blend toward the chosen color; black simply darkens.
            // Alpha is never written, so cutouts keep their transparency.
            px[i] = px[i] + (cr - px[i]) * k
            px[i + 1] = px[i + 1] + (cg - px[i + 1]) * k
            px[i + 2] = px[i + 2] + (cb - px[i + 2]) * k
          }
        }
      }
      ctx.putImageData(frame, 0, 0)
    }
    return await encodeCanvas(canvas, w, h, loaded.file.name, '-vignette', settings.format, settings.quality)
  }

  async function runProof() {
    const loaded = img
    if (!loaded) return
    const myRun = ++proofRunRef.current
    setProofBusy(true)
    try {
      const out = await renderVignette(loaded)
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
      setProofError('Live preview could not render these settings — the image may be too large for this device.')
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

  const srcW = img?.bitmap.width ?? 0
  const srcH = img?.bitmap.height ?? 0

  return (
    <div>
      {!img ? (
        <div>
          <DropZone
            onFiles={(f) => void handleFiles(f)}
            accept="image/*"
            multiple={false}
            title="Drop one image for a vignette"
            hint="PNG, JPEG, WebP, GIF or BMP — processed on this device. Images over 100 MP are refused; anything over 25 MP is downscaled before work to protect this tab's memory."
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button variant="secondary" className="min-h-11" onClick={makeSample} data-testid="vignette-sample">
              Try a sample image
            </Button>
            <p className="text-xs text-muted-foreground">Generated here in the tab — nothing is fetched.</p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{img.file.name}</span>
            </p>
            <TwoStepClear
              question="Clear this image and its live proof?"
              onErase={reset}
              testId="vignette-clear"
              trigger={
                <>
                  <Trash2 className="size-4" aria-hidden="true" /> Start over
                </>
              }
            />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {srcW}×{srcH} px · {formatBytes1(img.file.size)} · {mimeLabel(img.file.type)}
            {img.downscaled ? ' · downscaled from the source to protect this tab\u2019s memory' : ''}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="vignette-strength">Strength: {settings.strength}%</Label>
              <Slider
                id="vignette-strength"
                aria-label="Strength, 0 to 100 percent"
                min={0}
                max={100}
                step={1}
                value={[settings.strength]}
                onValueChange={([v]) => setSettings({ strength: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                How far edge pixels blend toward the vignette color at the frame's farthest corner.
              </p>
            </div>
            <div>
              <Label htmlFor="vignette-color">Vignette color</Label>
              <input
                id="vignette-color"
                type="color"
                value={settings.color}
                onChange={(e) => setSettings({ color: e.target.value })}
                className="mt-2 h-11 w-full cursor-pointer rounded-md border bg-background p-1"
                data-testid="vignette-color"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Black darkens the edges; any other color tints them (a warm brown gives a faded-print look).
              </p>
            </div>
            <div>
              <Label htmlFor="vignette-inner">Inner radius: {settings.inner}%</Label>
              <Slider
                id="vignette-inner"
                aria-label="Inner radius, 20 to 90 percent"
                min={20}
                max={90}
                step={1}
                value={[settings.inner]}
                onValueChange={([v]) => setSettings({ inner: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                The falloff starts at this fraction of the distance to the farthest corner. Inside it, pixels
                are untouched.
              </p>
            </div>
            <div>
              <Label htmlFor="vignette-softness">Softness: {settings.softness}%</Label>
              <Slider
                id="vignette-softness"
                aria-label="Softness, 5 to 90 percent"
                min={5}
                max={90}
                step={1}
                value={[settings.softness]}
                onValueChange={([v]) => setSettings({ softness: v })}
                className="mt-2"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                How far past the inner radius the falloff spreads, eased with a smooth curve — small values
                give a tight ring, large values a gentle wash.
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
                    data-testid={`vignette-format-${MIME_EXT[t]}`}
                  >
                    {MIME_EXT[t].toUpperCase()}
                  </button>
                ))}
              </div>
              {settings.format === 'image/png' ? (
                <p className="mt-2 text-xs text-muted-foreground">PNG is lossless — no quality slider applies.</p>
              ) : (
                <div className="mt-2">
                  <Label htmlFor="vignette-quality">Quality: {settings.quality}%</Label>
                  <Slider
                    id="vignette-quality"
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

          <div className="mt-5 rounded-xl border bg-muted/30 p-4" data-testid="vignette-proof">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Live proof</p>
              <p aria-live="polite" data-testid="vignette-proof-status" className="text-xs text-muted-foreground">
                {proofBusy
                  ? 'Rendering the result with your current settings…'
                  : proofMeta
                    ? `${proofMeta.width}×${proofMeta.height} · ${formatBytes1(proofMeta.bytes)}`
                    : 'Waiting for the first render…'}
              </p>
            </div>
            {previewUrl && proofUrl ? (
              <ProofPair
                beforeUrl={previewUrl}
                afterUrl={proofUrl}
                alt="Original image against its vignette result"
                beforeLabel="Original"
                afterLabel="Vignette"
                beforeMeta={`${srcW}×${srcH} · ${formatBytes1(img.file.size)}`}
                afterMeta={
                  proofMeta ? `${proofMeta.width}×${proofMeta.height} · ${formatBytes1(proofMeta.bytes)}` : undefined
                }
                className="mt-3"
              />
            ) : (
              <div
                className="mt-3 flex min-h-40 items-center justify-center rounded-lg border bg-background"
                style={{ background: CHECKER }}
              >
                <p className="px-4 text-center text-xs text-muted-foreground">
                  The vignette appears here as soon as the first render lands — every tweak re-renders it.
                </p>
              </div>
            )}
            {proofError && (
              <p role="alert" className="mt-2 text-xs text-destructive" data-testid="vignette-proof-error">
                {proofError}
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {proofUrl && proofMeta && (
        <div className="mt-4 rounded-xl border bg-card p-4" role="status" data-testid="vignette-result">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium">Result — ready to save</p>
              <p aria-live="polite" data-testid="vignette-result-meta" className="mt-0.5 text-xs text-muted-foreground">
                {proofMeta.width}×{proofMeta.height} · {formatBytes1(proofMeta.bytes)} ·{' '}
                {MIME_EXT[settings.format].toUpperCase()} · {proofMeta.name}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-[44px]" onClick={copyDataUri} data-testid="vignette-copy-uri">
                {copiedUri ? (
                  <Check className="size-4 text-primary" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copiedUri ? 'Copied' : 'Copy as data URI'}
              </Button>
              <Button className="min-h-[44px]" onClick={downloadResult} data-testid="vignette-download">
                <Download className="size-4" aria-hidden="true" /> Download
              </Button>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            The download is the exact file the live proof rendered — same pixels, same bytes.
          </p>
        </div>
      )}

      <PrivacyStrip detail="The vignette is computed per-pixel by this browser's Canvas engine — the image never uploads and everything runs on this device. Your settings stay in this browser (sow-vignette-settings-v1); your images never do." />
    </div>
  )
}
