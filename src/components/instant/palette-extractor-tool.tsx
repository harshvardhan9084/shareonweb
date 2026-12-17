'use client'

// Color Palette Extractor — the palette an image actually contains.
//
// Median-cut quantization over the real canvas pixels: the color space is
// split repeatedly on its widest channel, each split landing at the median,
// until the requested bucket count. Buckets then report their mean color and
// their share of the frame, sorted by dominance. Images are downsampled to a
// working size (max 262k pixels) before analysis so huge photos stay instant.
// Everything happens on a local canvas — nothing uploads.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, Link2, RefreshCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { DropZone, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Swatch {
  hex: string
  r: number
  g: number
  b: number
  h: number
  s: number
  l: number
  share: number // 0..1 of the frame
}

const WORK_PIXEL_CAP = 262_144

/** How the extracted swatches are ordered on screen. 'dominance' is the
 *  extractor's own order (largest share first); 'hue' and 'lightness' re-sort
 *  the same swatches for palette-building reads. */
type SortBy = 'dominance' | 'hue' | 'lightness'

/** Analysis + display settings persisted under sow-palette-settings-v1. */
interface PaletteSettings {
  count: number
  sortBy: SortBy
}

const DEFAULTS: PaletteSettings = {
  count: 8,
  sortBy: 'dominance',
}

const SAMPLES: Array<{ label: string; css: string }> = [
  { label: 'Sunset', css: 'linear-gradient(135deg, #ff9a56 0%, #ff6b6b 30%, #b03a86 65%, #2b1055 100%)' },
  { label: 'Forest', css: 'linear-gradient(135deg, #d9f2d0 0%, #5e9c6b 35%, #2d6a4f 70%, #1b3a2a 100%)' },
  { label: 'Studio', css: 'linear-gradient(135deg, #f5f1e8 0%, #c9a96b 40%, #6b5a3e 75%, #26221b 100%)' },
]

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, Math.round(l * 100)]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)]
}

/** WCAG-relative luminance → the text color a human can actually read. */
function readableText(r: number, g: number, b: number): string {
  const lum = (c: number) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b)
  return L > 0.35 ? '#1a1a1a' : '#ffffff'
}

interface Box {
  pixels: Array<[number, number, number]>
}

function medianCut(pixels: Array<[number, number, number]>, target: number): Box[] {
  let boxes: Box[] = [{ pixels }]
  while (boxes.length < target) {
    // split the box with the largest channel range
    let widest = -1
    let widestRange = 0
    let widestChannel = 0
    boxes.forEach((box, i) => {
      if (box.pixels.length < 2) return
      for (let ch = 0; ch < 3; ch++) {
        let min = 255
        let max = 0
        for (const p of box.pixels) {
          if (p[ch] < min) min = p[ch]
          if (p[ch] > max) max = p[ch]
        }
        const range = max - min
        if (range > widestRange) {
          widestRange = range
          widest = i
          widestChannel = ch
        }
      }
    })
    if (widest < 0 || widestRange < 8) break // the space is already tight
    const box = boxes[widest]
    const sorted = [...box.pixels].sort((a, b) => a[widestChannel] - b[widestChannel])
    const mid = Math.floor(sorted.length / 2)
    const left: Box = { pixels: sorted.slice(0, mid) }
    const right: Box = { pixels: sorted.slice(mid) }
    boxes = boxes.filter((_, i) => i !== widest).concat([left, right])
  }
  return boxes
}

// ---------------------------------------------------------------- share links ---
// The Coolors model: the palette lives in the URL. A normal extraction rewrites
// the hash (#pal=1a1a2e,16213e,…) via history.replaceState, so the address is
// always shareable, and opening a #pal= link shows that palette as a read-only
// view — the link IS the state, so the hash stays until the reader heads back
// to the extractor. Only hex values travel in the link; dominance shares are
// not carried at all (omitted rather than invented) and rgb/hsl in the shared
// view are re-derived from the hex by plain arithmetic.
const PAL_HASH_PREFIX = '#pal='
const PAL_MAX_SWATCHES = 16

/** Parse a #pal= hash into hex values (without the leading #), or null when
 *  the hash is absent, malformed, or oversized — the caller then ignores it
 *  and the extractor behaves exactly as if no link was pasted. */
function parsePalHash(hash: string): string[] | null {
  if (!hash.startsWith(PAL_HASH_PREFIX)) return null
  const hexes: string[] = []
  for (const part of hash.slice(PAL_HASH_PREFIX.length).split(',')) {
    const p = part.trim().toLowerCase().replace(/^#/, '')
    if (/^[0-9a-f]{6}$/.test(p)) hexes.push(p)
    else if (/^[0-9a-f]{3}$/.test(p)) hexes.push(p[0] + p[0] + p[1] + p[1] + p[2] + p[2])
    else return null // one broken entry invalidates the whole link
  }
  if (!hexes.length || hexes.length > PAL_MAX_SWATCHES) return null
  return hexes
}

/** execCommand fallback for environments where the async clipboard API
 * rejects (older browsers, some webviews) — select-and-copy off-screen. */
function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

function extract(img: HTMLImageElement, count: number): Swatch[] {
  // downsample to the working cap
  let w = img.naturalWidth || img.width
  let h = img.naturalHeight || img.height
  const scale = Math.min(1, Math.sqrt(WORK_PIXEL_CAP / (w * h)))
  w = Math.max(1, Math.round(w * scale))
  h = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data

  const pixels: Array<[number, number, number]> = []
  const total = w * h
  const stride = Math.max(1, Math.floor(total / 100_000)) // ≤100k samples keeps the cut snappy
  for (let i = 0; i < total; i += stride) {
    const o = i * 4
    if (data[o + 3] < 128) continue // transparent pixels do not own frame space
    pixels.push([data[o], data[o + 1], data[o + 2]])
  }
  if (!pixels.length) return []

  const boxes = medianCut(pixels, count)
  const sampled = pixels.length
  const swatches: Swatch[] = boxes
    .filter((b) => b.pixels.length > 0)
    .map((b) => {
      let r = 0
      let g = 0
      let bl = 0
      for (const p of b.pixels) {
        r += p[0]
        g += p[1]
        bl += p[2]
      }
      r /= b.pixels.length
      g /= b.pixels.length
      bl /= b.pixels.length
      const [h2, s, l] = rgbToHsl(r, g, bl)
      return { hex: rgbToHex(r, g, bl), r, g, b: bl, h: h2, s, l, share: b.pixels.length / sampled }
    })
    .sort((a, b) => b.share - a.share)
  return swatches
}

export function PaletteExtractorTool() {
  // Settings memory (sow-palette-settings-v1): the color count and the display
  // sort restore on reopen. The image and the palette itself never persist —
  // the palette lives in the URL hash when shared, not in storage.
  const [settings, set] = useToolSettings<PaletteSettings>('palette', DEFAULTS)
  const { count, sortBy } = settings
  const [swatches, setSwatches] = useState<Swatch[]>([])
  // True once an image (file or sample) has decoded — keeps the loaded-image UI
  // up even when an extraction comes back empty, so no re-upload is forced.
  const [hasImage, setHasImage] = useState(false)
  /** Display URL for the loaded image: the file's object URL, or a sample's data URL. */
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imgName, setImgName] = useState('')
  const [busy, setBusy] = useState(false)
  const [copiedHex, setCopiedHex] = useState('')
  const [error, setError] = useState('')
  // Set once on mount when the URL carries a #pal= link; the component then
  // renders the read-only shared view instead of the extractor until the
  // reader heads back.
  const [sharedHexes, setSharedHexes] = useState<string[] | null>(null)
  const [copiedExport, setCopiedExport] = useState('')
  const [copiedShare, setCopiedShare] = useState(false)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const urlRef = useRef<string>('')
  /** Load epoch — bumped at every intake (file or sample) so a deferred
   *  extraction from the previous image can never repaint under the new one. */
  const loadGenRef = useRef(0)

  const run = useCallback(
    (img: HTMLImageElement, n: number) => {
      const gen = loadGenRef.current
      setBusy(true)
      setError('')
      // yield a frame so the spinner paints before the pixel walk
      window.setTimeout(() => {
        // A newer load superseded this extraction — repaint nothing and leave
        // the busy flag to the run that replaced it.
        if (loadGenRef.current !== gen) return
        try {
          setSwatches(extract(img, n))
        } catch {
          setError('Could not read that image; it may be from a restricted source or corrupt.')
        }
        setBusy(false)
      }, 20)
    },
    [],
  )

  const loadFile = useCallback(
    (file: File) => {
      // Every intake — valid or not — takes over the load epoch.
      loadGenRef.current += 1
      const gen = loadGenRef.current
      if (!file.type.startsWith('image/')) {
        // No run will start for this file, so release the spinner a
        // now-superseded extraction may have left up.
        setBusy(false)
        setError('That file is not an image. PNG, JPG, WebP, GIF and BMP work.')
        return
      }
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      const url = URL.createObjectURL(file)
      urlRef.current = url
      setPreviewUrl(url)
      const img = new Image()
      img.onload = () => {
        // A newer intake replaced this image while it was decoding — its
        // palette must never land here.
        if (loadGenRef.current !== gen) return
        imgRef.current = img
        setImgName(file.name)
        setHasImage(true)
        run(img, count)
      }
      img.onerror = () => {
        // Nothing will extract for this failed decode — clear the busy flag a
        // superseded run can no longer clear itself.
        if (loadGenRef.current !== gen) return
        setBusy(false)
        setError('That image could not be decoded.')
      }
      img.src = url
    },
    [count, run],
  )

  const loadSample = useCallback(
    (css: string, label: string) => {
      // Intake takes over the load epoch, exactly like a file drop.
      loadGenRef.current += 1
      const gen = loadGenRef.current
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = 400
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const grad = ctx.createLinearGradient(0, 0, 640, 400)
      const stops = css.match(/#[0-9a-fA-F]{6}/g) ?? []
      stops.forEach((hex, i) => grad.addColorStop(i / Math.max(stops.length - 1, 1), hex))
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 640, 400)
      // A sample replaces any dropped file: its object URL is dead weight now.
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current)
        urlRef.current = ''
      }
      const dataUrl = canvas.toDataURL()
      const img = new Image()
      img.onload = () => {
        // A newer intake took over while this sample was decoding.
        if (loadGenRef.current !== gen) return
        imgRef.current = img
        setImgName(`${label} sample`)
        setHasImage(true)
        setPreviewUrl(dataUrl)
        run(img, count)
      }
      img.onerror = () => {
        if (loadGenRef.current !== gen) return
        setBusy(false)
        setError('The sample image could not be rendered.')
      }
      img.src = dataUrl
    },
    [count, run],
  )

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [])

  // The hash is browser state, so it is read after mount inside an effect —
  // never during render — and a malformed or foreign hash is ignored without
  // breaking anything.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const hexes = parsePalHash(window.location.hash)
      if (hexes) setSharedHexes(hexes)
    }, 40)
    return () => window.clearTimeout(t)
  }, [])

  // A normal extraction keeps the URL shareable: the hash tracks the current
  // palette (Coolors model). Skipped while the shared view is up — that view's
  // hash is the link itself and must not be rewritten by empty state.
  useEffect(() => {
    if (!swatches.length || sharedHexes) return
    const hash = `${PAL_HASH_PREFIX}${swatches.map((s) => s.hex.slice(1)).join(',')}`
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${hash}`)
  }, [swatches, sharedHexes])

  useEffect(() => {
    if (imgRef.current) run(imgRef.current, count)
  }, [count, run])

  const onPaste = useCallback(
    (e: React.ClipboardEvent) => {
      const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'))
      if (file) loadFile(file)
    },
    [loadFile],
  )

  // Honest swatch copy: the check appears only when the hex actually reached
  // the clipboard (async API or the execCommand fallback) — never on failure.
  const copyHex = (hex: string) => {
    const done = () => {
      setCopiedHex(hex)
      window.setTimeout(() => setCopiedHex(''), 1200)
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(hex).then(done).catch(() => {
        if (legacyCopy(hex)) done()
      })
    } else if (legacyCopy(hex)) {
      done()
    }
  }

  // The swatches as shown: the extractor's dominance order, or re-sorted by
  // hue / lightness for palette-building reads. Everything downstream (the
  // grid, the CSS/JSON exports, copy-all) follows this order, so what you
  // copy is what you see.
  const displayedSwatches = useMemo(() => {
    if (sortBy === 'hue') return [...swatches].sort((a, b) => a.h - b.h)
    if (sortBy === 'lightness') return [...swatches].sort((a, b) => b.l - a.l)
    return swatches
  }, [swatches, sortBy])

  const cssOut = `:root {\n${displayedSwatches.map((s, i) => `  --palette-${i + 1}: ${s.hex}; /* ${Math.round(s.share * 100)}% */`).join('\n')}\n}`
  const jsonOut = JSON.stringify(
    displayedSwatches.map((s) => ({ hex: s.hex, rgb: `rgb(${Math.round(s.r)}, ${Math.round(s.g)}, ${Math.round(s.b)})`, hsl: `hsl(${s.h}, ${s.s}%, ${s.l}%)`, share: +(s.share * 100).toFixed(1) })),
    null,
    2,
  )

  const download = (content: string, name: string, type: string) => {
    downloadBlob(new Blob([content], { type }), name)
  }

  // --- shared-view helpers -------------------------------------------------
  // The link carries hex only: rgb/hsl are re-derived from the hex (deterministic
  // conversion) and the dominance share is simply absent, never guessed.
  const sharedSwatches = useMemo(() => {
    if (!sharedHexes) return []
    return sharedHexes.map((hex) => {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const [h, s, l] = rgbToHsl(r, g, b)
      return { hex: `#${hex}`, r, g, b, h, s, l }
    })
  }, [sharedHexes])

  const sharedCssOut = `:root {\n${sharedSwatches.map((s, i) => `  --palette-${i + 1}: ${s.hex};`).join('\n')}\n}`
  const sharedJsonOut = JSON.stringify(
    sharedSwatches.map((s) => ({ hex: s.hex, rgb: `rgb(${s.r}, ${s.g}, ${s.b})`, hsl: `hsl(${s.h}, ${s.s}%, ${s.l}%)` })),
    null,
    2,
  )

  const copyExport = (value: string, what: 'css' | 'json' | 'all') => {
    const done = () => {
      setCopiedExport(what)
      window.setTimeout(() => setCopiedExport(''), 1400)
    }
    const failed = () => {
      window.alert('Could not reach the clipboard; select the text below and copy it by hand.')
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).then(done).catch(() => {
        if (!legacyCopy(value)) failed()
      })
    } else if (!legacyCopy(value)) {
      failed()
    }
  }

  const onShareClick = () => {
    // The hash already tracks the palette, so the address bar IS the link.
    const url = window.location.href
    const done = () => {
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 1600)
    }
    const failed = () => {
      window.alert('Could not reach the clipboard. Copy the address from the browser bar instead; the palette is the #pal= part of the link.')
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => {
        if (!legacyCopy(url)) failed()
      })
    } else if (!legacyCopy(url)) {
      failed()
    }
  }

  const exitSharedView = () => {
    setSharedHexes(null)
    // the shared palette leaves with its link — the extractor starts clean
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }

  // The shared view replaces the extractor entirely until the reader heads back.
  if (sharedHexes) {
    return (
      <div className="space-y-4" data-testid="pal-shared-view">
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Shared palette</h2>
              <Button variant="outline" size="sm" onClick={exitSharedView}>
                <RefreshCw className="h-4 w-4 mr-1" /> Extract from my own image
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Opened from a share link. The URL carries the hex values only, so the source image is not included. Click a swatch to copy its hex.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {sharedSwatches.map((s) => (
                <div key={s.hex} className="rounded-xl overflow-hidden border">
                  <div className="h-16" style={{ background: s.hex }} />
                  <div className="p-2" style={{ background: s.hex, color: readableText(s.r, s.g, s.b) }}>
                    <button
                      type="button"
                      onClick={() => copyHex(s.hex)}
                      className="font-mono text-sm font-semibold flex items-center gap-1 hover:underline"
                      aria-label={`Copy ${s.hex}`}
                    >
                      {s.hex.toUpperCase()}
                      {copiedHex === s.hex ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3 opacity-60" />}
                    </button>
                    <p className="text-xs opacity-80">
                      rgb({s.r}, {s.g}, {s.b})
                    </p>
                    <p className="text-xs opacity-80">
                      hsl({s.h}, {s.s}%, {s.l}%)
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => copyExport(sharedCssOut, 'css')} aria-label="Copy the palette as CSS variables">
                {copiedExport === 'css' ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />} Copy CSS
              </Button>
              <Button variant="outline" size="sm" onClick={() => copyExport(sharedJsonOut, 'json')} aria-label="Copy the palette as JSON">
                {copiedExport === 'json' ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />} Copy JSON
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              The copies carry the hex values and the rgb/hsl readings derived from them; the dominance percentages a normal extraction reports are not part of the link, so they are left out here rather than guessed.
            </p>
          </CardContent>
        </Card>
        <PrivacyStrip detail="The palette arrived inside the link itself (#pal=…); nothing was fetched or uploaded; the rgb and hsl values are re-derived from the hex in this tab." />
      </div>
    )
  }

  return (
    <div className="space-y-4" onPaste={onPaste}>
      {!hasImage ? (
        <DropZone
          onFiles={(files) => loadFile(files[0])}
          accept="image/*"
          multiple={false}
          title="Drop an image to extract its palette"
          hint="PNG, JPG, WebP, GIF, or paste from the clipboard (Ctrl/Cmd+V)"
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{imgName}</Badge>
          <div className="flex items-center gap-2 ml-auto">
            <label htmlFor="palette-count" className="text-sm text-muted-foreground">
              Colors
            </label>
            <select
              id="palette-count"
              value={count}
              onChange={(e) => set({ count: Number(e.target.value) })}
              className="rounded-md border bg-background px-2 py-1.5 text-sm"
            >
              {[4, 6, 8, 10, 12, 16].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <label htmlFor="palette-sort" className="text-sm text-muted-foreground">
              Sort
            </label>
            <select
              id="palette-sort"
              value={sortBy}
              onChange={(e) => set({ sortBy: e.target.value as SortBy })}
              className="rounded-md border bg-background px-2 py-1.5 text-sm"
            >
              <option value="dominance">Dominance</option>
              <option value="hue">Hue</option>
              <option value="lightness">Lightness</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => imgRef.current && run(imgRef.current, count)} disabled={busy}>
              <RefreshCw className={`h-4 w-4 mr-1 ${busy ? 'animate-spin' : ''}`} /> Re-extract
            </Button>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {hasImage && previewUrl && (
        <img
          src={previewUrl}
          alt={`Loaded image: ${imgName}`}
          className="max-h-40 w-auto max-w-full rounded-lg border object-contain"
          data-testid="pal-source-thumb"
        />
      )}

      {hasImage && !swatches.length && !busy && !error && (
        <p
          className="rounded-lg border bg-card px-3 py-2 text-sm text-muted-foreground"
          role="status"
          data-testid="pal-empty-result"
        >
          No distinct colors could be pulled from this image; it may be fully transparent or empty. Change the color
          count and re-extract, or drop a different image.
        </p>
      )}

      {hasImage && !swatches.length && !busy && (
        <DropZone
          onFiles={(files) => loadFile(files[0])}
          accept="image/*"
          multiple={false}
          compact
          title="Drop a different image"
          hint="Replaces the current one; nothing uploads."
        />
      )}

      {swatches.length > 0 && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {displayedSwatches.map((s) => (
                <div key={s.hex} className="rounded-xl overflow-hidden border" style={{ background: s.hex }}>
                  <div className="h-16" style={{ background: s.hex }} />
                  <div className="p-2" style={{ background: s.hex, color: readableText(s.r, s.g, s.b) }}>
                    <button
                      type="button"
                      onClick={() => copyHex(s.hex)}
                      className="font-mono text-sm font-semibold flex items-center gap-1 hover:underline"
                      aria-label={`Copy ${s.hex}`}
                    >
                      {s.hex.toUpperCase()}
                      {copiedHex === s.hex ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3 opacity-60" />}
                    </button>
                    <p className="text-xs opacity-80">
                      {Math.round(s.share * 100)}% · rgb({Math.round(s.r)}, {Math.round(s.g)}, {Math.round(s.b)})
                    </p>
                    <p className="text-xs opacity-80">
                      hsl({s.h}, {s.s}%, {s.l}%)
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => download(cssOut, 'palette.css', 'text/css')}>
                <Download className="h-4 w-4 mr-1" /> CSS variables
              </Button>
              <Button variant="outline" size="sm" onClick={() => download(jsonOut, 'palette.json', 'application/json')}>
                <Download className="h-4 w-4 mr-1" /> JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyExport(displayedSwatches.map((s) => s.hex).join(', '), 'all')}
                aria-label="Copy every hex value"
              >
                {copiedExport === 'all' ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />} Copy all hex
              </Button>
              <Button
                variant="outline"
                size="sm"
                data-testid="pal-share"
                onClick={onShareClick}
                aria-label="Copy a link that shares this palette"
              >
                {copiedShare ? <Check className="h-4 w-4 mr-1" /> : <Link2 className="h-4 w-4 mr-1" />} {copiedShare ? 'Copied' : 'Copy share link'}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">The link carries your palette in the URL. Nothing is uploaded.</p>
          </CardContent>
        </Card>
      )}

      {!hasImage && (
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground mb-2">No image handy? Bend one of these:</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => loadSample(s.css, s.label)}
                  className="rounded-lg border px-3 py-2 text-sm hover:bg-accent"
                  style={{ background: s.css, color: 'var(--background)', textShadow: '0 1px 2px color-mix(in oklch, var(--foreground) 60%, transparent)' }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <PrivacyStrip detail="The image is decoded and its pixels are read on a canvas inside this tab; nothing uploads, and the palette is computed from the real pixel data with a median-cut quantizer. Your count and sort choices stay in this browser (sow-palette-settings-v1); your images and palettes never do." />
    </div>
  )
}
