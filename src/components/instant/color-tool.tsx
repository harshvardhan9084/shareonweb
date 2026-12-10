'use client'

// Color Studio — convert any CSS color into every format, sample colors from
// an image or the screen (EyeDropper where the browser offers it), test WCAG
// contrast, and build palettes with real HSL math. A Coolors-style generator
// at the bottom makes five random swatches: hues spread across the wheel
// with saturation and lightness kept in ranges that never look broken —
// click a swatch to copy its hex, and the lock keeps a color while Space
// (outside inputs, and never while a dialog is open) regenerates everything
// else. All conversions are plain arithmetic in this tab; images you sample
// are never uploaded, and the generator's palette lives in component state
// only — it is not persisted anywhere.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Pipette, Eraser, Lock, LockOpen, Shuffle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------- model ---

interface Rgba { r: number; g: number; b: number; a: number }

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}

/** Parse #abc, #abcd, #aabbcc, #aabbccdd, rgb()/rgba(), hsl()/hsla(), or bare components. */
function parseColor(input: string): { color: Rgba; error: string } {
  const s = input.trim().toLowerCase()
  if (!s) return { color: { r: 247, g: 122, b: 69, a: 1 }, error: '' }
  // hex
  const hex = /^#?([0-9a-f]{3,8})$/.exec(s.replace(/\s/g, ''))
  if (hex && /^#/.test(s)) {
    const h = hex[1]
    if (h.length === 3 || h.length === 4) {
      const [r, g, b, a] = h.split('').map((c) => parseInt(c + c, 16))
      return { color: { r, g, b, a: a === undefined ? 1 : a / 255 }, error: '' }
    }
    if (h.length === 6 || h.length === 8) {
      return {
        color: {
          r: parseInt(h.slice(0, 2), 16),
          g: parseInt(h.slice(2, 4), 16),
          b: parseInt(h.slice(4, 6), 16),
          a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
        },
        error: '',
      }
    }
    return { color: null as unknown as Rgba, error: 'Hex needs 3, 4, 6 or 8 digits.' }
  }
  // rgb(a)
  const rgb = /^rgba?\(\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)\s*[,\s]\s*([\d.]+%?)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/.exec(s)
  if (rgb) {
    const ch = (v: string) => (v.endsWith('%') ? (Number.parseFloat(v) / 100) * 255 : Number.parseFloat(v))
    const alpha = (v?: string) => (v === undefined ? 1 : v.endsWith('%') ? Number.parseFloat(v) / 100 : Number.parseFloat(v))
    const color = { r: Math.round(clamp(ch(rgb[1]), 0, 255)), g: Math.round(clamp(ch(rgb[2]), 0, 255)), b: Math.round(clamp(ch(rgb[3]), 0, 255)), a: clamp(alpha(rgb[4]), 0, 1) }
    if (!Number.isFinite(color.r) || !Number.isFinite(color.g) || !Number.isFinite(color.b)) return { color: null as unknown as Rgba, error: 'rgb() components must be numbers.' }
    return { color, error: '' }
  }
  // hsl(a)
  const hsl = /^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/.exec(s)
  if (hsl) {
    const h = Number.parseFloat(hsl[1])
    const sat = Number.parseFloat(hsl[2]) / 100
    const l = Number.parseFloat(hsl[3]) / 100
    const alpha = (v?: string) => (v === undefined ? 1 : v.endsWith('%') ? Number.parseFloat(v) / 100 : Number.parseFloat(v))
    if (sat < 0 || sat > 1 || l < 0 || l > 1) return { color: null as unknown as Rgba, error: 'hsl() percentages must stay between 0 and 100.' }
    const { r, g, b } = hslToRgb(h, sat, l)
    return { color: { r, g, b, a: clamp(alpha(hsl[4]), 0, 1) }, error: '' }
  }
  return { color: null as unknown as Rgba, error: 'Not a color I can read — try #ff7a45, rgb(255 122 69) or hsl(18 100% 64%).' }
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hh = ((h % 360) + 360) % 360 / 360
  if (s === 0) {
    const v = Math.round(l * 255)
    return { r: v, g: v, b: v }
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const channel = (t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  return {
    r: Math.round(channel(hh + 1 / 3) * 255),
    g: Math.round(channel(hh) * 255),
    b: Math.round(channel(hh - 1 / 3) * 255),
  }
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rr = r / 255
  const gg = g / 255
  const bb = b / 255
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rr) h = ((gg - bb) / d + (gg < bb ? 6 : 0)) * 60
  else if (max === gg) h = ((bb - rr) / d + 2) * 60
  else h = ((rr - gg) / d + 4) * 60
  return { h, s, l }
}

const hex2 = (n: number) => n.toString(16).padStart(2, '0')

// --------------------------------------------------------------- WCAG math ---

function srgbToLinear(c: number): number {
  const v = c / 255
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
}

function relativeLuminance({ r, g, b }: Rgba): number {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
}

function contrastRatio(a: Rgba, b: Rgba): number {
  const la = relativeLuminance(a)
  const lb = relativeLuminance(b)
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

// --------------------------------------------------------------------- ui ----

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1400)
        } catch { /* manual copy still possible */ }
      }}
      className="flex w-full items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-left font-mono text-sm hover:bg-muted/60"
      aria-label={`Copy ${label}: ${value}`}
    >
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate">{value}</span>
      <span className={cn('shrink-0 text-[10px] uppercase', copied ? 'text-primary' : 'text-muted-foreground/60')}>{copied ? 'copied' : 'copy'}</span>
    </button>
  )
}

// ---------------------------------------------------- palette generator ---

/** One swatch of the Coolors-style strip: the hex to show and copy, the hue
 *  it was generated from (so a regenerated swatch can steer clear of a
 *  locked swatch's hue), and whether the user pinned it. */
interface PaletteColor {
  hex: string
  hue: number
  locked: boolean
}

/** Seed palette for the very first render — fixed values so the server HTML
 *  and the client hydration agree, while every Space press afterwards is
 *  random. Distinct hues with the same restrained ranges as makeSwatch. */
const SEED_HSL: Array<[number, number, number]> = [
  [18, 0.78, 0.56],
  [43, 0.9, 0.6],
  [160, 0.62, 0.44],
  [205, 0.72, 0.55],
  [315, 0.55, 0.62],
]

function seedSwatches(): PaletteColor[] {
  return SEED_HSL.map(([h, s, l]) => {
    const { r, g, b } = hslToRgb(h, s, l)
    return { hex: `#${hex2(r)}${hex2(g)}${hex2(b)}`, hue: h, locked: false }
  })
}

/** One random swatch. Hues are spread evenly from a random base (one fifth
 *  of the wheel per position, plus jitter) so adjacent swatches always
 *  differ, then nudged away from any locked swatch's hue; saturation
 *  42–78% and lightness 40–66% keep every result clearly visible on both
 *  light and dark cards — never a near-white swatch on a white card. */
function makeSwatch(base: number, i: number, lockedHues: number[]): PaletteColor {
  let hue = (base + i * 72 + (Math.random() * 36 - 18) + 360) % 360
  for (const lockedHue of lockedHues) {
    const apart = Math.abs(((hue - lockedHue + 540) % 360) - 180)
    if (apart < 24) {
      hue = (hue + 44) % 360
      break
    }
  }
  const s = 0.42 + Math.random() * 0.36
  const l = 0.4 + Math.random() * 0.26
  const { r, g, b } = hslToRgb(hue, s, l)
  return { hex: `#${hex2(r)}${hex2(g)}${hex2(b)}`, hue, locked: false }
}

function generatePalette(lockedHues: number[]): PaletteColor[] {
  const base = Math.random() * 360
  return Array.from({ length: 5 }, (_, i) => makeSwatch(base, i, lockedHues))
}

/** Panel choice persisted under sow-color-settings-v1: which reading leads
 *  the converter (and the live swatch chip). The working color and contrast
 *  background are content, not settings, and stay out of storage — as does
 *  the generated palette, which keeps its tab-only promise. */
type PreferredFormat = 'hex' | 'rgb' | 'hsl'

interface ColorSettings {
  preferredFormat: PreferredFormat
}

const DEFAULTS: ColorSettings = {
  preferredFormat: 'hex',
}

/** Same copy pattern as CopyRow: clipboard write, short-lived "copied" chip.
 *  The lock row is a 44px-tall toggle with aria-pressed, per the tool's
 *  mobile-first touch rules. */
function PaletteSwatch({ swatch, onToggleLock }: { swatch: PaletteColor; onToggleLock: () => void }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className={cn('overflow-hidden rounded-lg border', swatch.locked && 'border-primary/50')}>
      <button
        type="button"
        className="relative block h-24 w-full sm:h-28"
        style={{ backgroundColor: swatch.hex }}
        aria-label={`Copy ${swatch.hex}`}
        title={`${swatch.hex} — click to copy`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(swatch.hex)
            setCopied(true)
            setTimeout(() => setCopied(false), 1400)
          } catch { /* manual copy still possible */ }
        }}
      >
        <span
          className={cn(
            'absolute bottom-1.5 left-1.5 rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-white',
            copied && 'font-semibold',
          )}
        >
          {copied ? 'copied' : swatch.hex}
        </span>
      </button>
      <button
        type="button"
        onClick={onToggleLock}
        aria-pressed={swatch.locked}
        aria-label={swatch.locked ? `Unlock ${swatch.hex}` : `Lock ${swatch.hex}`}
        className={cn(
          'flex h-11 w-full items-center justify-center gap-1.5 text-xs font-medium transition-colors',
          swatch.locked ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted/60',
        )}
      >
        {swatch.locked ? <Lock className="size-3.5" aria-hidden="true" /> : <LockOpen className="size-3.5" aria-hidden="true" />}
        {swatch.locked ? 'Locked' : 'Lock'}
      </button>
    </div>
  )
}

export function ColorTool() {
  // Settings memory (sow-color-settings-v1): the preferred format leads the
  // converter rows and the swatch chip. The typed color, the contrast
  // background and the generated palette stay out of storage on purpose.
  const [settings, set] = useToolSettings<ColorSettings>('color', DEFAULTS)
  const { preferredFormat } = settings
  const [input, setInput] = useState('#0f766e')
  const [bgInput, setBgInput] = useState('#ffffff')
  const [imageMsg, setImageMsg] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [hasImage, setHasImage] = useState(false)
  const [swatches, setSwatches] = useState<PaletteColor[]>(seedSwatches)

  const parsed = useMemo(() => parseColor(input), [input])
  const bgParsed = useMemo(() => parseColor(bgInput), [bgInput])
  const color = parsed.error ? null : parsed.color
  const bg = bgParsed.error ? null : bgParsed.color

  const formats = useMemo(() => {
    if (!color) return []
    const hsl = rgbToHsl(color.r, color.g, color.b)
    const hexStr = color.a < 1
      ? `#${hex2(color.r)}${hex2(color.g)}${hex2(color.b)}${hex2(Math.round(color.a * 255))}`
      : `#${hex2(color.r)}${hex2(color.g)}${hex2(color.b)}`
    const rows = [
      { label: 'HEX', value: hexStr },
      { label: 'RGB', value: color.a < 1 ? `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})` : `rgb(${color.r}, ${color.g}, ${color.b})` },
      { label: 'HSL', value: color.a < 1 ? `hsla(${hsl.h.toFixed(0)}, ${(hsl.s * 100).toFixed(0)}%, ${(hsl.l * 100).toFixed(0)}%, ${color.a})` : `hsl(${hsl.h.toFixed(0)}, ${(hsl.s * 100).toFixed(0)}%, ${(hsl.l * 100).toFixed(0)}%)` },
      { label: 'RGB components', value: `${color.r}, ${color.g}, ${color.b}` },
      { label: 'HSL components', value: `${hsl.h.toFixed(1)}°, ${(hsl.s * 100).toFixed(1)}%, ${(hsl.l * 100).toFixed(1)}%` },
    ]
    // The preferred reading leads: it feeds the live swatch chip and the top
    // copy row, so the format you reach for is always the first one there.
    const prefKey = preferredFormat === 'hex' ? 'HEX' : preferredFormat === 'rgb' ? 'RGB' : 'HSL'
    const pref = rows.find((r) => r.label === prefKey)
    return pref ? [pref, ...rows.filter((r) => r !== pref)] : rows
  }, [color, preferredFormat])

  const ratio = useMemo(() => (color && bg ? contrastRatio(color, bg) : null), [color, bg])

  // palette: tints/shades + harmonies via real HSL rotation
  const palette = useMemo(() => {
    if (!color) return null
    const { h, s, l } = rgbToHsl(color.r, color.g, color.b)
    const ramp = Array.from({ length: 9 }, (_, i) => {
      const li = clamp(0.08 + i * 0.105, 0.08, 0.95)
      return hslToRgb(h, s, li)
    })
    const harmony = (dh: number) => hslToRgb(h + dh, s, l)
    return {
      ramp,
      harmonies: [
        { name: 'Complementary', colors: [color, harmony(180)] },
        { name: 'Analogous', colors: [harmony(-30), color, harmony(30)] },
        { name: 'Triadic', colors: [color, harmony(120), harmony(240)] },
      ],
    }
  }, [color])

  // EyeDropper support is resolved in an effect, not during render: the
  // render-time `typeof window !== 'undefined' && 'EyeDropper' in window`
  // check this replaces made the server paint a <label> while a supporting
  // browser immediately rendered a <button> — a hydration mismatch on every
  // visit. Starting false everywhere and flipping after mount keeps the
  // first client render identical to the server's.
  const [eyeDropperSupported, setEyeDropperSupported] = useState(false)
  useEffect(() => {
    // deferred to a task callback — the repo's SSR-safe restore pattern
    const t = window.setTimeout(() => setEyeDropperSupported('EyeDropper' in window), 0)
    return () => window.clearTimeout(t)
  }, [])

  const pickScreen = useCallback(async () => {
    try {
      const Ctor = (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper
      const result = await new Ctor().open()
      setInput(result.sRGBHex)
    } catch {
      /* dismissed — nothing changes */
    }
  }, [])

  const sampleAt = useCallback((x: number, y: number, commit: boolean) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data
    const hexStr = `#${hex2(d[0])}${hex2(d[1])}${hex2(d[2])}`
    if (commit) {
      setInput(hexStr)
      setImageMsg(`Sampled ${hexStr} — now the working color.`)
    }
    return hexStr
  }, [])

  const loadImage = useCallback((file: File) => {
    setImageMsg('')
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const maxW = 720
      const scale = Math.min(1, maxW / img.width)
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      const ctx = canvas.getContext('2d')
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)
      setHasImage(true)
      URL.revokeObjectURL(url)
      setImageMsg('Hover the image to inspect, click to commit a color.')
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setImageMsg('That file could not be drawn — is it a real image?')
    }
    img.src = url
  }, [])

  // The shared DropZone feeds the same loader the old hidden input used; its
  // picker resets the input value after each change, so the same file can be
  // re-picked (and re-dropped) to refresh the sampler.
  const onImageFiles = useCallback((files: File[]) => {
    const file = files.find((f) => f.type.startsWith('image/')) ?? files[0]
    if (file) loadImage(file)
  }, [loadImage])

  // Clear the sampler: wipe the canvas pixels and drop the has-image state.
  // The canvas element stays mounted (the loader draws into it by ref), it is
  // just hidden until the next image arrives.
  const removeImage = useCallback(() => {
    const canvas = canvasRef.current
    if (canvas) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
      canvas.width = 0
      canvas.height = 0
    }
    setHasImage(false)
    setImageMsg('')
  }, [])

  // Palette studio: regenerate every unlocked swatch, keep the locked ones
  // verbatim (hue included, so the next roll steers around them).
  const generateSwatches = useCallback(() => {
    setSwatches((prev) => {
      const lockedHues = prev.filter((s) => s.locked).map((s) => s.hue)
      const fresh = generatePalette(lockedHues)
      return prev.map((s, i) => (s.locked ? s : fresh[i] ?? s))
    })
  }, [])

  const toggleLock = useCallback((index: number) => {
    setSwatches((prev) => prev.map((s, i) => (i === index ? { ...s, locked: !s.locked } : s)))
  }, [])

  // Space generates — but never while typing, never with shortcut modifiers,
  // never on key auto-repeat, and never while a dialog, popover or native
  // <dialog> has the page. preventDefault keeps the page from scrolling.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return
      if (document.querySelector('[role="dialog"][data-state="open"], dialog[open]')) return
      e.preventDefault()
      generateSwatches()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [generateSwatches])

  return (
    <div className="space-y-4">
      {/* -------------------------------------------------------- convert */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="space-y-1.5">
            <Label htmlFor="color-input">Any format — hex, rgb(), hsl(), with or without alpha</Label>
            <Input
              id="color-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="font-mono"
              spellCheck={false}
              autoComplete="off"
            />
            {parsed.error && <p className="text-sm text-destructive" role="alert">{parsed.error}</p>}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => { setInput('#0f766e'); setBgInput('#ffffff') }}>
                <Eraser className="size-3.5" aria-hidden="true" /> Clear all
              </Button>
              {eyeDropperSupported && (
                <Button type="button" variant="outline" size="sm" onClick={pickScreen}>
                  <Pipette className="size-3.5" aria-hidden="true" /> Pick from screen
                </Button>
              )}
              <label htmlFor="color-pref" className="text-xs text-muted-foreground">
                Preferred format
              </label>
              <select
                id="color-pref"
                value={preferredFormat}
                onChange={(e) => set({ preferredFormat: e.target.value as PreferredFormat })}
                className="h-9 rounded-md border bg-background px-2 text-sm"
              >
                <option value="hex">HEX</option>
                <option value="rgb">RGB</option>
                <option value="hsl">HSL</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div
              className="relative h-28 w-full rounded-xl border"
              style={{ backgroundColor: formats[0]?.value ?? 'transparent' }}
              role="img"
              aria-label={`Swatch of the current color: ${formats[0]?.value ?? 'none'}`}
            >
              <span className="absolute bottom-2 right-3 rounded bg-black/30 px-1.5 py-0.5 text-xs text-white">{formats[0]?.value}</span>
            </div>
            <span className="text-xs text-muted-foreground">Live swatch</span>
          </div>
        </div>

        {formats.length > 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {formats.map((f) => (
              <CopyRow key={f.label} label={f.label} value={f.value} />
            ))}
          </div>
        )}
        <PrivacyStrip detail="Conversions are plain arithmetic in this tab; images you sample are drawn to a local canvas and never leave the device. Only your preferred-format choice persists (sow-color-settings-v1) — your colors and the generated palette never do." />
      </div>

      {/* ---------------------------------------------------------- image */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Image sampler</h2>
          {hasImage && (
            <button
              type="button"
              onClick={removeImage}
              aria-label="Remove the sampled image and clear the sampler"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Eraser className="size-3.5" aria-hidden="true" /> Remove image
            </button>
          )}
        </div>
        <div className="mt-3">
          <DropZone
            onFiles={onImageFiles}
            accept="image/*"
            multiple={false}
            compact
            title="Drop an image to sample colors from it"
            hint="Click to browse or drag an image in — drawn to a local canvas, never uploaded"
          />
        </div>
        {/* The canvas stays mounted even when empty: the image loader draws
            into it by ref the moment a file arrives, before hasImage flips. */}
        <canvas
          ref={canvasRef}
          className={cn('mt-3 max-h-96 w-full cursor-crosshair rounded-lg border object-contain', !hasImage && 'hidden')}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const scaleX = e.currentTarget.width / rect.width
            const scaleY = e.currentTarget.height / rect.height
            const hexStr = sampleAt((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY, false)
            if (hexStr) setImageMsg(`Hover: ${hexStr} — click to commit.`)
          }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const scaleX = e.currentTarget.width / rect.width
            const scaleY = e.currentTarget.height / rect.height
            sampleAt((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY, true)
          }}
          aria-label="Image canvas — move to inspect colors, click to pick"
        />
        {imageMsg && <p className="mt-2 text-xs text-muted-foreground">{imageMsg}</p>}
      </div>

      {/* ------------------------------------------------------- contrast */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">WCAG 2.1 contrast — text on background</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="bg-input">Background</Label>
            <Input id="bg-input" value={bgInput} onChange={(e) => setBgInput(e.target.value)} className="font-mono" spellCheck={false} />
            {bgParsed.error && <p className="text-xs text-destructive">{bgParsed.error}</p>}
          </div>
          <div className="flex items-end">
            <div
              className="flex h-20 w-full items-center justify-center rounded-lg border text-lg font-semibold"
              style={{ backgroundColor: bg ? `rgb(${bg.r} ${bg.g} ${bg.b})` : 'transparent', color: color ? `rgb(${color.r} ${color.g} ${color.b})` : undefined }}
              aria-label="Live preview of text color on background"
            >
              Aa — sample text
            </div>
          </div>
        </div>
        {ratio !== null ? (
          <div className="mt-4 grid gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-primary/40 bg-primary/5 px-3.5 py-3">
              <p className="text-xs font-medium text-primary">Contrast ratio</p>
              <p className="mt-0.5 font-mono text-xl font-semibold text-primary">{ratio.toFixed(2)} : 1</p>
            </div>
            {[
              { label: 'AA normal text', pass: ratio >= 4.5 },
              { label: 'AA large text', pass: ratio >= 3 },
              { label: 'AAA normal text', pass: ratio >= 7 },
              { label: 'AAA large text', pass: ratio >= 4.5 },
            ].map((v) => (
              <div key={v.label} className={cn('rounded-lg border px-3.5 py-3', v.pass ? 'border-primary/30 bg-primary/5' : 'bg-muted/30')}>
                <p className="text-xs font-medium text-muted-foreground">{v.label}</p>
                <p className={cn('mt-0.5 font-semibold', v.pass ? 'text-primary' : 'text-destructive')}>{v.pass ? 'Pass' : 'Fail'}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Fix both colors above to compute the ratio.</p>
        )}
      </div>

      {/* -------------------------------------------------------- palette */}
      {palette && (
        <div className="rounded-xl border bg-card p-4 sm:p-5">
          <h2 className="text-sm font-semibold">Palettes from this color — real HSL math</h2>
          <p className="mt-1 text-xs text-muted-foreground">Tints & shades ramp (lightness steps), then harmonies by rotating the hue.</p>
          <div className="mt-3 grid grid-cols-9 overflow-hidden rounded-lg border">
            {palette.ramp.map((c, i) => (
              <button
                key={i}
                type="button"
                className="h-14"
                style={{ backgroundColor: `rgb(${c.r} ${c.g} ${c.b})` }}
                aria-label={`Ramp step ${i + 1}: rgb(${c.r}, ${c.g}, ${c.b}) — click to copy hex`}
                onClick={() => { setInput(`#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`) }}
                title={`#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`}
              />
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {palette.harmonies.map((h) => (
              <div key={h.name}>
                <p className="text-xs font-medium text-muted-foreground">{h.name}</p>
                <div className="mt-1.5 flex overflow-hidden rounded-lg border">
                  {h.colors.map((c, i) => (
                    <button
                      key={i}
                      type="button"
                      className="h-12 flex-1"
                      style={{ backgroundColor: `rgb(${c.r} ${c.g} ${c.b})` }}
                      aria-label={`${h.name} color ${i + 1}: click to make it the working color`}
                      onClick={() => setInput(`#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`)}
                      title={`#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Click any swatch to make it the working color; hover to see its hex.</p>
        </div>
      )}

      {/* ----------------------------------------------- palette studio */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Palette</h2>
          <Button type="button" variant="outline" onClick={generateSwatches} className="h-11 px-4">
            <Shuffle className="size-3.5" aria-hidden="true" /> Generate
          </Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Press Space to generate — click a swatch to copy, lock it to keep it.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {swatches.map((s, i) => (
            <PaletteSwatch key={i} swatch={s} onToggleLock={() => toggleLock(i)} />
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Five swatches with hues spread across the wheel and saturation and lightness held in ranges that
          always read clearly. Locked swatches survive every regenerate — this palette lives only in the tab
          while the page is open, nothing is stored.
        </p>
      </div>
    </div>
  )
}
