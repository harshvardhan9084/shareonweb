'use client'

// Favicon Studio — one image in, the whole favicon set out: 16…512 px PNGs,
// a genuine multi-size .ico built to the ICO container spec (PNG entries),
// an apple-touch icon and the copy-paste <link> block. Every pixel is
// produced on this device via high-quality stepped resampling.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { DropZone, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const SIZES = [16, 32, 48, 64, 96, 128, 180, 192, 512] as const
const ICO_SIZES = [16, 32, 48] as const

/** Icon-style settings that persist under sow-favicon-settings-v1: the fit,
 *  letterbox color, transparency and corner rounding. The source image never
 *  persists — it is the payload. (The size set itself is the tool's fixed
 *  contract: every favicon size a site needs, always.) */
interface FaviconSettings {
  fit: 'cover' | 'contain'
  bg: string
  transparentBg: boolean
  round: boolean
}

const DEFAULTS: FaviconSettings = {
  fit: 'cover',
  bg: '#0f766e',
  transparentBg: true,
  round: false,
}

interface Entry {
  size: number
  blob: Blob
  url: string
}

/** Read a File into an ImageBitmap (or HTMLImageElement fallback). */
async function loadSource(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file)
    } catch {
      /* fall through to <img> */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('This file could not be read as an image.'))
      img.src = url
    })
    return img
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 3000)
  }
}

/* Rounded-rect path via arcTo — roundRect() is not available in every browser
   this tool may land in (Safari < 16.4, older Firefox). */
function traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Draw the source into a square canvas of `size` with the chosen fit. */
function drawSquare(
  source: CanvasImageSource & { width: number; height: number },
  size: number,
  fit: 'cover' | 'contain',
  bg: string,
  transparentBg: boolean,
  round: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  if (!transparentBg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, size, size)
  }
  if (round) {
    const r = size * 0.22
    traceRoundedRect(ctx, 0, 0, size, size, r)
    ctx.clip()
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const sw = source.width
  const sh = source.height
  if (fit === 'cover') {
    // center-crop the largest square, scale to fill
    const side = Math.min(sw, sh)
    ctx.drawImage(source, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, size, size)
  } else {
    const scale = Math.min(size / sw, size / sh)
    const w = sw * scale
    const h = sh * scale
    ctx.drawImage(source, (size - w) / 2, (size - h) / 2, w, h)
  }
  return canvas
}

/** High-quality downscale: hop through an intermediate square first so a
 *  2000 px photo reaching 16 px does not fall in one aliasing-prone drop. */
function steppedDraw(
  source: CanvasImageSource & { width: number; height: number },
  size: number,
  fit: 'cover' | 'contain',
  bg: string,
  transparentBg: boolean,
  round: boolean,
): HTMLCanvasElement {
  const srcSide = Math.min(source.width, source.height)
  if (srcSide <= size * 2) {
    return drawSquare(source, size, fit, bg, transparentBg, round)
  }
  const hopSize = Math.max(size * 2, Math.floor(srcSide / 2))
  const hop = document.createElement('canvas')
  hop.width = hopSize
  hop.height = hopSize
  const hctx = hop.getContext('2d')
  if (!hctx) return drawSquare(source, size, fit, bg, transparentBg, round)
  hctx.imageSmoothingEnabled = true
  hctx.imageSmoothingQuality = 'high'
  const sw = source.width
  const sh = source.height
  if (fit === 'cover') {
    hctx.drawImage(source, (sw - srcSide) / 2, (sh - srcSide) / 2, srcSide, srcSide, 0, 0, hopSize, hopSize)
  } else {
    const scale = Math.min(hopSize / sw, hopSize / sh)
    const w = sw * scale
    const h = sh * scale
    hctx.drawImage(source, (hopSize - w) / 2, (hopSize - h) / 2, w, h)
  }
  return drawSquare(hop, size, fit, bg, transparentBg, round)
}

/** Build a real .ico container (ICO spec: ICONDIR + entries + PNG payloads). */
async function buildIco(pngs: Map<number, Blob>): Promise<Blob> {
  const entries: Array<{ size: number; bytes: Uint8Array }> = []
  for (const s of ICO_SIZES) {
    const blob = pngs.get(s)
    if (!blob) continue
    entries.push({ size: s, bytes: new Uint8Array(await blob.arrayBuffer()) })
  }
  const headerSize = 6 + entries.length * 16
  const total = headerSize + entries.reduce((a, e) => a + e.bytes.length, 0)
  const buf = new ArrayBuffer(total)
  const view = new DataView(buf)
  // ICONDIR: reserved 0, type 1 (icon), count
  view.setUint16(0, 0, true)
  view.setUint16(2, 1, true)
  view.setUint16(4, entries.length, true)
  let offset = headerSize
  entries.forEach((e, i) => {
    const dir = 6 + i * 16
    view.setUint8(dir, e.size >= 256 ? 0 : e.size) // width (0 = 256)
    view.setUint8(dir + 1, e.size >= 256 ? 0 : e.size) // height
    view.setUint8(dir + 2, 0) // palette count (PNG entries carry their own)
    view.setUint8(dir + 3, 0) // reserved
    view.setUint16(dir + 4, 1, true) // color planes
    view.setUint16(dir + 6, 32, true) // bits per pixel
    view.setUint32(dir + 8, e.bytes.length, true) // data size
    view.setUint32(dir + 12, offset, true) // data offset
    new Uint8Array(buf, offset, e.bytes.length).set(e.bytes)
    offset += e.bytes.length
  })
  return new Blob([buf], { type: 'image/x-icon' })
}

export function FaviconTool() {
  const [source, setSource] = useState<ImageBitmap | HTMLImageElement | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [sourceInfo, setSourceInfo] = useState('')
  const [entries, setEntries] = useState<Entry[]>([])
  const [ico, setIco] = useState<Blob | null>(null)
  // Settings memory (sow-favicon-settings-v1): fit, letterbox color and
  // corner style restore on reopen, so the next icon set needs no re-tuning.
  const [settings, set] = useToolSettings<FaviconSettings>('favicon', DEFAULTS)
  const { fit, bg, transparentBg, round } = settings
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [zipping, setZipping] = useState(false)
  const sourceRef = useRef<File | null>(null)
  const runId = useRef(0)
  // Decode cache: the bitmap plus the exact File it was decoded from. Re-runs
  // reuse it instead of re-decoding the same file on every toggle; the file
  // identity check is what stops a replaced image from reusing the previous
  // file's pixels.
  const decodedRef = useRef<{ file: File; img: ImageBitmap | HTMLImageElement } | null>(null)
  // Ref mirror of `entries` — revocations run against the mirror so the swap
  // in generate() is a plain synchronous operation, never a side effect
  // hidden inside a state updater.
  const entriesRef = useRef<Entry[]>([])

  const cleanup = () => {
    for (const e of entriesRef.current) URL.revokeObjectURL(e.url)
    entriesRef.current = []
    setEntries([])
  }

  const generate = useCallback(async () => {
    const src = sourceRef.current
    if (!src) return
    const id = ++runId.current
    setBusy(true)
    setError('')
    const out: Entry[] = []
    try {
      // Reuse the bitmap already decoded for this exact file; decode only
      // when genuinely missing.
      const cached = decodedRef.current
      const img = cached && cached.file === src ? cached.img : await loadSource(src)
      // The decode cache is safe to fill even when superseded: it is keyed
      // by file identity, so a newer run for a different file ignores it.
      decodedRef.current = { file: src, img }
      // A run superseded mid-decode commits nothing else — a stale decode
      // can never feed the UI (or a newer run) the wrong image.
      if (runId.current !== id) return
      setSource(img)
      setSourceInfo(`${img.width} × ${img.height} px source`)
      const pngs = new Map<number, Blob>()
      for (const size of SIZES) {
        const canvas = steppedDraw(img, size, fit, bg, transparentBg, round)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (!blob) throw new Error(`The browser refused to encode the ${size} px icon`)
        pngs.set(size, blob)
        out.push({ size, blob, url: URL.createObjectURL(blob) })
      }
      // The whole set — including the .ico — is built BEFORE anything on
      // screen is touched, so the grid never blanks between toggles: the old
      // entries stay rendered and downloadable while this run works.
      const icoBlob = await buildIco(pngs)
      if (runId.current !== id) {
        // superseded by a newer run — release everything this one minted;
        // the newer run owns the grid
        for (const e of out) URL.revokeObjectURL(e.url)
        return
      }
      const prev = entriesRef.current
      entriesRef.current = out
      for (const e of prev) URL.revokeObjectURL(e.url)
      setEntries(out)
      setIco(icoBlob)
    } catch (e) {
      // Nothing this run minted was adopted — release it all so failures
      // never leak blob URLs; the previous entries stay on screen.
      for (const e of out) URL.revokeObjectURL(e.url)
      if (runId.current === id) {
        setError(e instanceof Error ? e.message : 'The image could not be processed.')
      }
    } finally {
      if (runId.current === id) setBusy(false)
    }
  }, [fit, bg, transparentBg, round])

  const onFiles = (files: File[]) => {
    const file = files.find((f) => f.type.startsWith('image/'))
    if (!file) {
      setError('Drop an image file — PNG, JPEG, WebP or SVG saved as an image.')
      return
    }
    sourceRef.current = file
    setSourceName(file.name)
    // The old bitmap belongs to the previous image — drop it before the new
    // run so nothing can reuse the wrong pixels.
    decodedRef.current = null
    setSource(null)
    void generate()
  }

  // Re-generate when fit/background/mask settings change with a source loaded.
  useEffect(() => {
    if (sourceRef.current) void generate()
  }, [fit, bg, transparentBg, round, generate])

  // Bump the live run id from a stable callback — the lint rule forbids
  // touching a ref's .current inside a cleanup body, and a value copied at
  // effect-setup time could collide with an in-flight run's id.
  const bumpRunId = useCallback(() => {
    runId.current++
  }, [])

  // Unmount-only: bump the live runId so in-flight generate() work discards
  // itself (and revokes what it minted), then release every adopted URL.
  useEffect(() => {
    return () => {
      bumpRunId()
      for (const e of entriesRef.current) URL.revokeObjectURL(e.url)
      entriesRef.current = []
    }
  }, [bumpRunId])

  const downloadOne = (e: Entry) => {
    const suffix = e.size === 180 ? '-apple-touch' : ''
    downloadBlob(e.blob, `favicon${suffix}-${e.size}x${e.size}.png`)
  }

  // P2 wave: the manifest ships in the pack because the HTML snippet references
  // /manifest.webmanifest — leaving it out would hand the user a broken link.
  // The name is an honest placeholder they must rename before shipping.
  const webmanifest = JSON.stringify(
    {
      name: 'Your site — rename this before shipping',
      short_name: 'Your site',
      icons: [
        { src: '/favicon-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/favicon-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2,
  )

  const downloadZip = async () => {
    setZipping(true)
    try {
      const { default: JSZip } = await import('jszip')
      const zip = new JSZip()
      for (const e of entries) {
        const suffix = e.size === 180 ? '-apple-touch' : ''
        zip.file(`favicon${suffix}-${e.size}x${e.size}.png`, e.blob)
      }
      if (ico) zip.file('favicon.ico', ico)
      zip.file('manifest.webmanifest', webmanifest)
      zip.file('html-snippet.html', snippet)
      const out = await zip.generateAsync({ type: 'blob' })
      downloadBlob(out, 'favicon-pack.zip')
    } catch {
      setError('The ZIP could not be assembled in this browser — the individual PNG and .ico downloads still work.')
    } finally {
      setZipping(false)
    }
  }

  const snippet = `<!-- paste into the <head> of every page -->
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32">
<link rel="icon" href="/favicon-16x16.png" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="/favicon-apple-touch-180x180.png">
<link rel="manifest" href="/manifest.webmanifest">
<!-- manifest icons: favicon-192x192.png and favicon-512x512.png -->`

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      /* manual selection still possible */
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {!sourceName && (
          <DropZone
            onFiles={onFiles}
            accept="image/*"
            multiple={false}
            title="Drop one image to become every favicon size"
            hint="Resized on this device with high-quality downsampling — nothing uploads"
          />
        )}

        {sourceName && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-medium">{sourceName}</span>
                {sourceInfo && <span className="text-xs text-muted-foreground">{sourceInfo}</span>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  // Invalidate any in-flight run first so it can neither
                  // adopt entries for a cleared image nor leave `busy` stuck.
                  runId.current++
                  setBusy(false)
                  sourceRef.current = null
                  decodedRef.current = null
                  setSourceName('')
                  setSource(null)
                  setSourceInfo('')
                  setError('')
                  cleanup()
                  setIco(null)
                }}
              >
                <X className="size-4" aria-hidden="true" /> Choose another image
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="fv-fit">Fit</Label>
                <select
                  id="fv-fit"
                  value={fit}
                  onChange={(e) => set({ fit: e.target.value as 'cover' | 'contain' })}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="cover">Cover (center-crop)</option>
                  <option value="contain">Contain (letterbox)</option>
                </select>
              </div>
              {fit === 'contain' && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="fv-bg">Letterbox color</Label>
                    <input
                      id="fv-bg"
                      type="color"
                      value={bg}
                      onChange={(e) => set({ bg: e.target.value, transparentBg: false })}
                      className="h-9 w-14 rounded-md border bg-background p-1"
                      aria-label="Letterbox background color"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 pb-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={transparentBg}
                      onChange={(e) => set({ transparentBg: e.target.checked })}
                      className="size-4 accent-[var(--primary)]"
                      aria-label="Keep letterbox transparent"
                    />
                    <span>Transparent letterbox</span>
                  </label>
                </>
              )}
              <label className="flex items-center gap-2.5 pb-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={round}
                  onChange={(e) => set({ round: e.target.checked })}
                  className="size-4 accent-[var(--primary)]"
                  aria-label="Rounded corners"
                />
                <span>Rounded corners</span>
              </label>
              {busy && <span className="pb-2 text-xs text-muted-foreground">Rendering {SIZES.length} sizes…</span>}
            </div>

            {error && (
              <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            {entries.length > 0 && (
              <>
                <div role="status" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {entries.map((e) => {
                    // Chips are 56 px: previews render at true pixel size up to
                    // 64 px; anything larger is capped to 48 px so it stays
                    // inside its chip. Labels still state the true size.
                    const display = e.size <= 64 ? e.size : 48
                    return (
                      <div key={e.size} className="rounded-lg border bg-background p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-medium">{e.size} × {e.size}</span>
                          <button
                            type="button"
                            onClick={() => downloadOne(e)}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                            aria-label={`Download the ${e.size} px icon`}
                          >
                            <Download className="size-3" aria-hidden="true" /> PNG
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-center gap-3">
                          {/* previews on light and dark chips — true size up to 64 px, capped above that */}
                          <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-md border bg-white">
                            <img src={e.url} alt={`${e.size} px icon on light`} width={display} height={display} style={{ width: display, height: display }} />
                          </span>
                          <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-md border bg-neutral-900">
                            <img src={e.url} alt={`${e.size} px icon on dark`} width={display} height={display} style={{ width: display, height: display }} />
                          </span>
                        </div>
                      </div>
                    )
                  })}
                  {ico && (
                    <div className="rounded-lg border bg-background p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium">favicon.ico</span>
                        <button
                          type="button"
                          onClick={() => downloadBlob(ico, 'favicon.ico')}
                          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                          aria-label="Download favicon.ico"
                        >
                          <Download className="size-3" aria-hidden="true" /> ICO
                        </button>
                      </div>
                      <div className="mt-2.5 flex items-center justify-center">
                        <span className="rounded-md border px-2.5 py-1.5 text-xs text-muted-foreground">16 + 32 + 48 in one container</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  <Button type="button" onClick={downloadZip} disabled={zipping} data-testid="favicon-zip">
                    <Download className="size-4" aria-hidden="true" /> {zipping ? 'Packing…' : 'Download all (.zip)'}
                  </Button>
                  <p className="mt-2 text-xs text-muted-foreground">
                    The ZIP holds every generated size ({SIZES.length} PNGs), favicon.ico, manifest.webmanifest and
                    html-snippet.html — assembled here, nothing uploads.
                  </p>
                </div>

                <div className="mt-4 rounded-lg border bg-muted/30 p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Paste this into your &lt;head&gt;</p>
                    <Button type="button" variant="outline" size="sm" onClick={copySnippet}>
                      {copied ? 'Copied' : 'Copy snippet'}
                    </Button>
                  </div>
                  <pre className="mt-2 overflow-auto rounded-md bg-background p-3 font-mono text-xs leading-relaxed">{snippet}</pre>
                </div>
              </>
            )}
          </>
        )}

        <PrivacyStrip detail="Every icon is resized on a canvas inside this tab and handed straight to your downloads; the .ico is assembled byte-by-byte here too — no image of yours is sent to any server, because there is no upload code on this page. Your fit and background choices stay in this browser (sow-favicon-settings-v1); your image never does." />
      </div>
    </div>
  )
}
