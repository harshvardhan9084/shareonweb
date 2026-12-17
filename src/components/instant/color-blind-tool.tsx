'use client'

// Color Blind Simulator — runs an image through the three common cone
// conditions (protanopia, deuteranopia, tritanopia) plus a grayscale panel,
// each shown against the untouched original, so design color choices can be
// checked before they ship.
//
// Every panel is per-pixel 3×3 matrix math on this tab's own Canvas: sRGB is
// decoded to linear RGB, multiplied by a published cone-condition matrix
// (Machado, Oliveira and Fernandes, 2009 — severity 1.0), and encoded back;
// grayscale is plain luminance. Panels compute one at a time with yields
// between them, so the page never freezes, and each downloads as its own
// full-size PNG. Nothing uploads and nothing stores — the image lives in a
// bitmap, is rewritten on canvas, and reload clears everything. The sample
// is drawn here in the tab, never fetched.

import { useEffect, useRef, useState } from 'react'
import { Download, Image as ImageIcon, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'

type PanelKey = 'protanopia' | 'deuteranopia' | 'tritanopia' | 'grayscale'

/** Row-major 3×3 matrix applied in linear RGB, as the source paper specifies. */
type Mat3 = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
]

interface PanelDef {
  key: PanelKey
  label: string
  blurb: string
  /** Cone-condition matrix in linear RGB; absent on the grayscale panel. */
  matrix?: Mat3
}

interface PanelResult {
  url: string
  blob: Blob
}

interface SourceImage {
  name: string
  bitmap: ImageBitmap
  width: number
  height: number
  /** True when the working copy was downscaled to the long-edge cap. */
  capped: boolean
}

interface Progress {
  done: number
  total: number
  current: string
}

// Published cone-condition matrices, severity 1.0, from Machado, Oliveira
// and Fernandes, "A Physiologically-based Model for Simulation of Color
// Vision Deficiency" (IEEE TVCG 15(6), 2009). Applied in linear RGB — the
// decode/encode around them is what makes the dark and light ends honest.
const PROTANOPIA: Mat3 = [
  0.152286, 1.052583, -0.204868,
  0.114503, 0.786281, 0.099216,
  -0.003882, -0.048116, 1.051998,
]
const DEUTERANOPIA: Mat3 = [
  0.367322, 0.860646, -0.227968,
  0.280085, 0.672501, 0.047413,
  -0.01182, 0.04294, 0.968881,
]
const TRITANOPIA: Mat3 = [
  1.255528, -0.066765, -0.188763,
  -0.076849, 0.950809, 0.12604,
  0.079674, -0.281798, 1.202124,
]

const PANEL_DEFS: PanelDef[] = [
  {
    key: 'protanopia',
    label: 'Protanopia',
    blurb: 'Red-cone response lost: reds darken toward brown and red/green pairs collapse.',
    matrix: PROTANOPIA,
  },
  {
    key: 'deuteranopia',
    label: 'Deuteranopia',
    blurb: 'Green-cone response lost, the most common condition; red and green merge.',
    matrix: DEUTERANOPIA,
  },
  {
    key: 'tritanopia',
    label: 'Tritanopia',
    blurb: 'Blue-cone response lost, the rarest of the three; blues and yellows converge.',
    matrix: TRITANOPIA,
  },
  {
    key: 'grayscale',
    label: 'Grayscale',
    blurb: 'All chroma dropped: plain luminance, the full-loss worst case.',
  },
]

// Working-canvas ceiling, stated in the UI rather than hidden: anything
// longer than this on the long edge is downscaled once at intake, so every
// panel (and every download) shares one honest pixel grid.
const LONG_EDGE_CAP = 2000

// Gamma tables. The decode side always sees an integer byte, so 256 entries
// are exact; the encode side is a 4096-step table over [0, 1] — quantization
// error stays far below one sRGB step, and the tiny linear segment below
// 0.0031308 is computed exactly per pixel anyway.
const ENCODE_STEPS = 4096
const SRGB_TO_LINEAR = new Float32Array(256)
const LINEAR_TO_SRGB = new Uint8Array(ENCODE_STEPS + 1)

for (let i = 0; i < 256; i++) {
  const c = i / 255
  SRGB_TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
for (let i = 0; i <= ENCODE_STEPS; i++) {
  const l = i / ENCODE_STEPS
  LINEAR_TO_SRGB[i] = Math.round(
    255 * (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055),
  )
}

function linearToByte(v: number): number {
  if (v <= 0) return 0
  if (v >= 1) return 255
  if (v <= 0.0031308) return (12.92 * v * 255 + 0.5) | 0
  return LINEAR_TO_SRGB[(v * ENCODE_STEPS + 0.5) | 0]
}

const isAcceptedImage = (f: File) =>
  ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name)

/** Decode with EXIF orientation applied when the browser honors it, falling
 *  back to a plain decode when the option is not supported. */
async function decodeImage(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return await createImageBitmap(file)
  }
}

/** Decode + cap in one intake step: anything over the 2000 px long edge is
 *  downscaled once so the original card, the panels and the downloads all
 *  run on the same grid. */
async function intake(file: File): Promise<SourceImage> {
  const raw = await decodeImage(file)
  const long = Math.max(raw.width, raw.height)
  if (long <= LONG_EDGE_CAP) {
    return { name: file.name, bitmap: raw, width: raw.width, height: raw.height, capped: false }
  }
  const k = LONG_EDGE_CAP / long
  const w = Math.max(1, Math.round(raw.width * k))
  const h = Math.max(1, Math.round(raw.height * k))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    // No 2D context to downscale with — keep the full-size bitmap and say
    // nothing false about a cap that did not happen.
    return { name: file.name, bitmap: raw, width: raw.width, height: raw.height, capped: false }
  }
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(raw, 0, 0, w, h)
  const out = canvas.transferToImageBitmap()
  raw.close()
  return { name: file.name, bitmap: out, width: w, height: h, capped: true }
}

/** Simulate one panel: draw the bitmap, run the per-pixel matrix (or the
 *  luminance pass) in linear RGB, and encode the result as a full-size PNG
 *  Blob. The pixel loop is synchronous but bounded by the 2000 px cap. */
async function simulate(bitmap: ImageBitmap, def: PanelDef): Promise<Blob> {
  const w = bitmap.width
  const h = bitmap.height
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('canvas-unavailable')
  ctx.drawImage(bitmap, 0, 0)
  const frame = ctx.getImageData(0, 0, w, h)
  const px = frame.data
  if (def.matrix) {
    const m = def.matrix
    for (let i = 0; i < px.length; i += 4) {
      const r = SRGB_TO_LINEAR[px[i]]
      const g = SRGB_TO_LINEAR[px[i + 1]]
      const b = SRGB_TO_LINEAR[px[i + 2]]
      px[i] = linearToByte(m[0] * r + m[1] * g + m[2] * b)
      px[i + 1] = linearToByte(m[3] * r + m[4] * g + m[5] * b)
      px[i + 2] = linearToByte(m[6] * r + m[7] * g + m[8] * b)
    }
  } else {
    for (let i = 0; i < px.length; i += 4) {
      const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]
      px[i] = l
      px[i + 1] = l
      px[i + 2] = l
    }
  }
  ctx.putImageData(frame, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('encode-failed')
  return blob
}

const SAMPLE_W = 1200
const SAMPLE_H = 840

/** A colorful scene drawn entirely on this tab's canvas — rich reds and
 *  greens (the confusable pair), blues, a skin-tone row and a chart-like
 *  bar set — returned as a PNG File so it flows through the same intake
 *  path as a dropped file. Nothing is fetched. */
function buildSampleImage(): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_W
  canvas.height = SAMPLE_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('canvas-unavailable'))
  ctx.fillStyle = '#faf9f7'
  ctx.fillRect(0, 0, SAMPLE_W, SAMPLE_H)
  ctx.fillStyle = '#3a3a3a'
  ctx.font = '600 26px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Color sample — drawn in this tab', 36, 54)

  // Row 1: six rich patches, reds and greens first — they are the pair the
  // red-green conditions collapse.
  const patches = [
    { c: '#c0281c', label: 'rich red' },
    { c: '#1e7d32', label: 'rich green' },
    { c: '#8bc34a', label: 'yellow-green' },
    { c: '#f2a900', label: 'amber' },
    { c: '#1a5fb4', label: 'blue' },
    { c: '#00838f', label: 'teal' },
  ]
  const pw = 168
  const ph = 168
  const gap = 20
  const x0 = (SAMPLE_W - (patches.length * pw + (patches.length - 1) * gap)) / 2
  const y0 = 84
  patches.forEach((p, i) => {
    const x = x0 + i * (pw + gap)
    ctx.fillStyle = p.c
    ctx.fillRect(x, y0, pw, ph)
    ctx.fillStyle = '#57534e'
    ctx.font = '13px ui-sans-serif, system-ui, sans-serif'
    ctx.fillText(p.label, x + 4, y0 + ph + 22)
  })

  // Row 2: five skin tones, light to dark.
  ctx.fillStyle = '#57534e'
  ctx.font = '600 14px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('Skin tones', 46, 318)
  const skins = ['#f7ddc7', '#eec3a3', '#d8a077', '#a96f44', '#5d3a1f']
  skins.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(110 + i * 245, 396, 56, 0, Math.PI * 2)
    ctx.fill()
  })

  // Row 3: a chart-like bar set — red, green and blue data series whose
  // order must stay tellable under each condition.
  const chartX = 46
  const chartY = 510
  const chartW = SAMPLE_W - 92
  const chartH = 250
  ctx.strokeStyle = '#d6d3d1'
  ctx.beginPath()
  for (let g = 0; g <= 4; g++) {
    const y = chartY + (chartH / 4) * g
    ctx.moveTo(chartX, y)
    ctx.lineTo(chartX + chartW, y)
  }
  ctx.stroke()
  ctx.strokeStyle = '#78716c'
  ctx.beginPath()
  ctx.moveTo(chartX, chartY)
  ctx.lineTo(chartX, chartY + chartH)
  ctx.lineTo(chartX + chartW, chartY + chartH)
  ctx.stroke()
  const barColors = ['#c62828', '#2e7d32', '#1565c0']
  const heights = [
    [0.85, 0.55, 0.7],
    [0.6, 0.9, 0.45],
    [0.75, 0.4, 0.95],
    [0.5, 0.65, 0.8],
  ]
  const groupW = chartW / heights.length
  const bw = 44
  heights.forEach((grp, gi) => {
    const rowW = grp.length * bw + (grp.length - 1) * 10
    grp.forEach((v, bi) => {
      const bx = chartX + gi * groupW + (groupW - rowW) / 2 + bi * (bw + 10)
      const bh = v * (chartH - 30)
      ctx.fillStyle = barColors[bi]
      ctx.fillRect(bx, chartY + chartH - bh, bw, bh)
    })
  })
  ctx.fillStyle = '#57534e'
  ctx.font = '13px ui-sans-serif, system-ui, sans-serif'
  ctx.fillText('chart-like bars — keep the red, green and blue series tellable', chartX, chartY + chartH + 30)

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], 'color-sample.png', { type: 'image/png' }))
      else reject(new Error('sample-encode-failed'))
    }, 'image/png')
  })
}

export function ColorBlindTool() {
  const [src, setSrc] = useState<SourceImage | null>(null)
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const [panels, setPanels] = useState<Partial<Record<PanelKey, PanelResult>>>({})
  const [progress, setProgress] = useState<Progress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sampleBusy, setSampleBusy] = useState(false)

  // Invalidation + cleanup plumbing: bumping runRef discards any in-flight
  // panel pass from a replaced image; every minted object URL is tracked so
  // a reset or unmount can revoke them all in one sweep.
  const runRef = useRef(0)
  const srcRef = useRef<SourceImage | null>(null)
  const urlsRef = useRef<string[]>([])

  function trackUrl(url: string) {
    urlsRef.current.push(url)
  }

  function revokeAll() {
    const urls = urlsRef.current
    urlsRef.current = []
    for (const u of urls) URL.revokeObjectURL(u)
  }

  useEffect(() => {
    return () => {
      // Unmount: invalidate in-flight work and revoke every object URL.
      // No bitmap or pixel data survives the tab — nothing was ever stored.
      // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount-only run invalidation: the live run id must be bumped so an in-flight panel pass discards its result
      runRef.current++
      for (const u of urlsRef.current) URL.revokeObjectURL(u)
      urlsRef.current = []
    }
  }, [])

  function loadSource(source: SourceImage) {
    const myRun = ++runRef.current
    srcRef.current?.bitmap.close()
    srcRef.current = source
    revokeAll()
    setError(null)
    setPanels({})
    setOriginalUrl(null)
    setSrc(source)

    // Mint the untouched working frame first — the "original" side every
    // panel is read against, on the same pixel grid as the simulations.
    const canvas = document.createElement('canvas')
    canvas.width = source.width
    canvas.height = source.height
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.drawImage(source.bitmap, 0, 0)
      canvas.toBlob((blob) => {
        if (runRef.current !== myRun || !blob) return
        const url = URL.createObjectURL(blob)
        trackUrl(url)
        setOriginalUrl(url)
      }, 'image/png')
    }
    void runPanels(source, myRun)
  }

  /** Compute the four panels one at a time. Each pass starts with a yield so
   *  the shimmer placeholder paints before the (capped) pixel loop blocks,
   *  and another yield separates panels — the UI never locks up. */
  async function runPanels(source: SourceImage, myRun: number) {
    const yieldFrame = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0))
    const total = PANEL_DEFS.length
    try {
      setProgress({ done: 0, total, current: PANEL_DEFS[0].label })
      await yieldFrame()
      for (let i = 0; i < total; i++) {
        const def = PANEL_DEFS[i]
        if (runRef.current !== myRun) return
        const blob = await simulate(source.bitmap, def)
        if (runRef.current !== myRun) return
        const url = URL.createObjectURL(blob)
        trackUrl(url)
        setPanels((prev) => ({ ...prev, [def.key]: { url, blob } }))
        const nextLabel = i + 1 < total ? PANEL_DEFS[i + 1].label : 'wrapping up'
        setProgress({ done: i + 1, total, current: nextLabel })
        await yieldFrame()
      }
      if (runRef.current !== myRun) return
      setProgress(null)
    } catch {
      if (runRef.current !== myRun) return
      setProgress(null)
      setError('The simulation could not run on this device; the Canvas or the PNG encoder is unavailable.')
    }
  }

  function handleFiles(files: File[]) {
    setError(null)
    const list = files.filter(isAcceptedImage)
    if (!list.length) {
      setError('None of those files is an image this tool reads; drop a JPG, PNG or WebP.')
      return
    }
    if (files.length > 1) {
      setError('This tool works on one image at a time; only the first image was used.')
    }
    const f = list[0]
    intake(f)
      .then((source) => loadSource(source))
      .catch(() => setError('This browser could not decode that image.'))
  }

  function makeSample() {
    setError(null)
    setSampleBusy(true)
    buildSampleImage()
      .then((f) => intake(f))
      .then((source) => loadSource(source))
      .catch(() => setError('Could not draw the sample on this device; the canvas is unavailable.'))
      .finally(() => setSampleBusy(false))
  }

  function reset() {
    runRef.current++
    srcRef.current?.bitmap.close()
    srcRef.current = null
    revokeAll()
    setSrc(null)
    setPanels({})
    setOriginalUrl(null)
    setProgress(null)
    setError(null)
  }

  function downloadPanel(def: PanelDef) {
    const panel = panels[def.key]
    if (!panel || !src) return
    downloadBlob(panel.blob, `${src.name.replace(/\.[^.]+$/, '')}-${def.key}.png`)
  }

  return (
    <div className="space-y-4">
      {!src ? (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div data-testid="colorblind-dropzone">
            <DropZone
              onFiles={handleFiles}
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              multiple={false}
              title="Drop an image to run through the conditions"
              hint="JPG, PNG or WebP, simulated on this device. Anything longer than 2000 px on the long edge is downscaled to a working copy first."
              promise="I read the pixels here and rewrite them on a canvas for each panel; no upload step exists on this page."
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              className="min-h-11"
              onClick={makeSample}
              disabled={sampleBusy}
              data-testid="colorblind-sample"
            >
              {sampleBusy ? 'Drawing…' : 'Try the drawn sample'}
            </Button>
            <p className="text-xs text-muted-foreground">
              Drawn here in the tab, with reds, greens, blues, skin tones and chart bars. Nothing is fetched.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <ImageIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{src.name}</span>
            </p>
            <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={reset} data-testid="colorblind-reset">
              <X className="size-4" aria-hidden="true" /> Start over
            </Button>
          </div>
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">
            Working canvas {src.width}×{src.height} px
            {src.capped ? `, downscaled to the ${LONG_EDGE_CAP} px long-edge cap` : ''}
            {' '}The untouched original sits beside every panel below.
          </p>

          {progress && (
            <div className="mt-4 space-y-1.5" role="status" aria-live="polite" data-testid="colorblind-progress">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full w-full origin-left rounded-full bg-primary transition-transform motion-reduce:transition-none"
                  style={{ transform: `scaleX(${Math.min(1, progress.done / Math.max(progress.total, 1))})` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Computing panels: {progress.current} in progress ({progress.done} of {progress.total} ready)
              </p>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <figure data-testid="colorblind-panel-original" className="overflow-hidden">
              <div className="bg-muted/30 p-2">
                {originalUrl ? (
                  <img
                    src={originalUrl}
                    alt={`Original image: ${src.name}`}
                    className="mx-auto max-h-72 w-auto max-w-full rounded-lg"
                  />
                ) : (
                  <div className="flex aspect-[4/3] animate-pulse items-center justify-center rounded-lg bg-muted">
                    <p className="px-4 text-center text-xs text-muted-foreground">Preparing the original…</p>
                  </div>
                )}
              </div>
              <figcaption className="space-y-2 border-t px-3 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium">Original</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {src.width}×{src.height} px
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Untouched{src.capped ? ' working copy (downscaled to the cap)' : ''}, the reference every
                  panel is read against.
                </p>
              </figcaption>
            </figure>

            {PANEL_DEFS.map((def) => {
              const panel = panels[def.key]
              return (
                <figure
                  key={def.key}
                  data-testid={`colorblind-panel-${def.key}`}
                  className="overflow-hidden"
                >
                  <div className="bg-muted/30 p-2">
                    {panel ? (
                      <img
                        src={panel.url}
                        alt={`${def.label} simulation of ${src.name}`}
                        className="mx-auto max-h-72 w-auto max-w-full rounded-lg"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] animate-pulse items-center justify-center rounded-lg bg-muted">
                        <p className="px-4 text-center text-xs text-muted-foreground">
                          Computing {def.label.toLowerCase()}…
                        </p>
                      </div>
                    )}
                  </div>
                  <figcaption className="space-y-2 border-t px-3 py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">{def.label}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {src.width}×{src.height} px
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">{def.blurb}</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[44px] w-full sm:w-auto"
                      disabled={!panel}
                      onClick={() => downloadPanel(def)}
                      data-testid={`colorblind-download-${def.key}`}
                    >
                      <Download className="size-4" aria-hidden="true" /> Download PNG
                    </Button>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        </div>
      )}

      {/* The approximation caveat, in plain words, in every state of the page. */}
      <p className="rounded-xl border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">What this is:</span> a design-checking
        approximation of the common red-, green- and blue-cone conditions, computed per pixel in this
        tab. It is not a medical test and not a diagnosis.
      </p>

      {error && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        The panels come from published cone-condition matrices (Machado, Oliveira and Fernandes, 2009,
        severity 1.0), applied in linear RGB with an sRGB decode and encode around them; grayscale is
        plain luminance. Simulations approximate perception, so treat them as directional, not clinical.
        {src?.capped
          ? ` This image is longer than the ${LONG_EDGE_CAP} px long-edge cap, so the working copy (every panel and every download) was downscaled to ${src.width}×${src.height} px.`
          : ` The working canvas caps at ${LONG_EDGE_CAP} px on the long edge; larger images are downscaled honestly rather than clipped silently.`}
      </p>

      <PrivacyStrip detail="Pixels are read and rewritten on the Canvas inside this tab; there is no upload code on the page, and the image is never stored. No localStorage key, no draft; reload clears everything." />
    </div>
  )
}
