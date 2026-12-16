'use client'

// Code 39 Studio — draw a Code 39 symbol in this tab with the bundled
// bwip-js engine, lazy-imported inside the render effect so it never loads
// during SSR. The input renders live (debounced 150 ms) onto a canvas; scale,
// bar height (module units), colors and the text toggle are bwip options
// passed straight through, with a fixed 4-module quiet zone.
//
// Honesty decisions: the input is pre-validated against the real
// 43-character alphabet BEFORE bwip runs — invalid characters are named with
// their position, lowercase-only mistakes get a one-click "Use capitals" fix.
// Full-ASCII escaped mode is deliberately not offered (readers must decode
// escape pairs; a code that scans sometimes is worse than no code).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Loader2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const QUIET_ZONE_MODULES = 4

// ------------------------------------------------------------------ bwip ----

/** The slice of the bwip-js browser bundle this tool uses. The module ships
 *  as an `export =` namespace in some resolvers and a default export in
 *  others, so the loader below adapts to whichever shape appears. */
interface BwipModule {
  toCanvas(canvas: HTMLCanvasElement, opts: BwipOpts): unknown
  toSVG(opts: BwipOpts): string
}

/** bwip-js options are wide open (every symbology shares one bag), so the
 *  fields are named but the bag stays open-ended. */
interface BwipOpts {
  bcid: string
  text: string
  scale?: number
  padding?: number
  barcolor?: string
  backgroundcolor?: string
  /** Bar height in module units (1D symbologies). */
  height?: number
  /** Show the human-readable text under the bars (1D symbologies). */
  includetext?: boolean
  [key: string]: unknown
}

let bwipPromise: Promise<BwipModule> | null = null

async function loadBwip(): Promise<BwipModule> {
  if (!bwipPromise) {
    // The /browser subpath is the entry whose package exports carry types and
    // an ESM bundle; its default export object (with toCanvas/toSVG) is the
    // shape this tool drives, with the namespace fallback kept for resolvers
    // that surface the module as an export-equals namespace instead.
    bwipPromise = import('bwip-js/browser').then((m) => {
      const mod = m as unknown as { default?: BwipModule }
      return mod.default ?? (m as unknown as BwipModule)
    })
  }
  return bwipPromise
}

// --------------------------------------------------------------- contrast ---

function relLuminance(hex: string): number {
  const m = hex.replace('#', '')
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m.slice(0, 6)
  const r = parseInt(full.slice(0, 2), 16) / 255
  const g = parseInt(full.slice(2, 4), 16) / 255
  const b = parseInt(full.slice(4, 6), 16) / 255
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG-style contrast ratio for the bar/background pair — the same
 *  arithmetic the Data Matrix studio uses, so both tools warn at the same
 *  line (3:1). */
function contrastRatio(a: string, b: string): number {
  const la = relLuminance(a)
  const lb = relLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

// -------------------------------------------------------------- alphabet ----

/** Code 39's full alphabet: digits, capital letters, space and - . $ / + % —
 *  exactly 43 characters, case-sensitive (lowercase is NOT in it). */
const CODE39_CHARS = new Set('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-.$/+% '.split(''))

/** The engine's own rule sentence, quoted verbatim in the error panel. */
const CODE39_RULE = 'Code 39 must contain only digits, capital letters, spaces and the symbols -.$/+%'

const SAMPLE_TEXT = 'ASSET-2026-0148'

// --------------------------------------------------------------- settings ---

interface Code39Settings {
  scale: number
  height: number
  showText: boolean
  fg: string
  bg: string
  exportPx: number
}

const DEFAULTS: Code39Settings = {
  scale: 3,
  height: 12,
  showText: true,
  fg: '#000000',
  bg: '#ffffff',
  exportPx: 3,
}

// ---------------------------------------------------------------- component --

export function Code39Tool() {
  // Style settings persist (sow-code39-settings-v1); the label is payload —
  // it stays in useState and is never persisted.
  const [settings, set] = useToolSettings<Code39Settings>('code39', DEFAULTS)
  const [text, setText] = useState('')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawError, setDrawError] = useState<string | null>(null)
  const [rendered, setRendered] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)

  const { scale, height, showText, fg, bg, exportPx } = settings

  const contrast = useMemo(() => contrastRatio(fg, bg), [fg, bg])
  const lowContrast = contrast < 3

  // Pre-validation, before bwip is ever called: for each distinct character
  // outside the 43-character alphabet, name its first position. When the
  // only offenders are lowercase letters, offer the one-click uppercase fix.
  const invalidChars = useMemo(() => {
    const seen = new Set<string>()
    const found: Array<{ ch: string; pos: number }> = []
    for (let i = 0; i < text.length; i++) {
      const ch = text[i]
      if (!CODE39_CHARS.has(ch) && !seen.has(ch)) {
        seen.add(ch)
        found.push({ ch, pos: i + 1 })
      }
    }
    return found
  }, [text])

  const lowercaseOnly = invalidChars.length > 0 && invalidChars.every(({ ch }) => /^[a-z]$/.test(ch))

  const validationError = useMemo(() => {
    if (!text || invalidChars.length === 0) return null
    if (lowercaseOnly) return 'Code 39 reads capitals — lowercase letters are not in the 43-character alphabet.'
    const list = invalidChars.map(({ ch, pos }) => `position ${pos}: '${ch}'`).join(', ')
    return `${list} — ${CODE39_RULE}`
  }, [text, invalidChars, lowercaseOnly])

  // The engine panel only shows for inputs that passed pre-validation.
  const engineError = validationError ? null : drawError

  // One options builder shared by the preview and both exports, memoized on
  // every bwip option it touches so the render effect below can list it as a
  // single honest dependency.
  const buildOpts = useCallback(
    (exportScale: number): BwipOpts => {
      return {
        bcid: 'code39',
        text,
        scale: exportScale,
        // 4 modules of quiet zone — scanners need the white margin to find
        // the symbol's start/stop pattern, so this is fixed rather than
        // offered as 0.
        padding: exportScale * QUIET_ZONE_MODULES,
        barcolor: fg,
        backgroundcolor: bg,
        height,
        includetext: showText,
      }
    },
    [text, fg, bg, height, showText],
  )

  // Live render, debounced ~150 ms. bwip-js is imported lazily inside this
  // effect — the browser bundle must never load during SSR. Inputs that fail
  // pre-validation never reach bwip; anything the engine still throws is
  // surfaced verbatim.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!text || validationError) {
      setDrawError(null)
      setRendered(false)
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          const bwipjs = await loadBwip()
          bwipjs.toCanvas(canvas, buildOpts(scale))
          setDrawError(null)
          setRendered(true)
        } catch (err) {
          setRendered(false)
          setDrawError(err instanceof Error ? err.message : String(err))
        }
      })()
    }, 150)
    return () => window.clearTimeout(t)
  }, [text, scale, buildOpts, validationError])

  async function exportPng() {
    if (!text || validationError) return
    setExportBusy(true)
    try {
      const bwipjs = await loadBwip()
      const c = document.createElement('canvas')
      bwipjs.toCanvas(c, buildOpts(exportPx))
      const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'))
      if (blob) downloadBlob(blob, `code39-${exportPx}x.png`)
      else toast.error('Could not encode the PNG — try again.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  async function exportSvg() {
    if (!text || validationError) return
    setExportBusy(true)
    try {
      const bwipjs = await loadBwip()
      // toSVG is part of the v4 browser bundle, so the export is real vector.
      const svg = bwipjs.toSVG(buildOpts(exportPx))
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `code39-${exportPx}x.svg`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  const appliedOpts = useMemo(() => {
    const parts = [`bcid code39`, `scale ${scale}`, `padding ${scale * QUIET_ZONE_MODULES}`, `height ${height}`]
    if (showText) parts.push(`includetext`)
    return parts.join(' · ')
  }, [scale, height, showText])

  return (
    <div className="space-y-4">
      {/* content */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="code39-text">Content to encode</Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="code39-sample"
              onClick={() => setText(SAMPLE_TEXT)}
            >
              Try a sample
            </Button>
            {text && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setText('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Input
          id="code39-text"
          data-testid="code39-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={SAMPLE_TEXT}
          aria-label="Code 39 content"
          className="font-mono"
        />
      </div>

      {/* style controls */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="code39-scale">Bar scale — {scale} px</Label>
            <Slider
              id="code39-scale"
              min={2}
              max={10}
              step={1}
              value={[scale]}
              onValueChange={([v]) => set({ scale: v })}
              className="mt-2"
              aria-label="Bar scale in pixels per module"
            />
          </div>
          <div>
            <Label htmlFor="code39-height">Bar height — {height} modules</Label>
            <Slider
              id="code39-height"
              min={6}
              max={30}
              step={1}
              value={[height]}
              onValueChange={([v]) => set({ height: v })}
              className="mt-2"
              aria-label="Bar height in module units"
            />
          </div>
          <div>
            <Label htmlFor="code39-export-px">PNG / SVG export size</Label>
            <Select value={String(exportPx)} onValueChange={(v) => set({ exportPx: Number(v) })}>
              <SelectTrigger id="code39-export-px" className="mt-2 w-full" aria-label="Export size multiplier">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}x — {n} px per module
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="code39-fg">Bar color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="code39-fg"
                type="color"
                value={fg}
                onChange={(e) => set({ fg: e.target.value })}
                aria-label="Foreground bar color"
                className="size-9 cursor-pointer rounded-md border bg-background"
              />
              <span className="font-mono text-xs text-muted-foreground">{fg}</span>
            </div>
          </div>
          <div>
            <Label htmlFor="code39-bg">Background color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="code39-bg"
                type="color"
                value={bg}
                onChange={(e) => set({ bg: e.target.value })}
                aria-label="Background color"
                className="size-9 cursor-pointer rounded-md border bg-background"
              />
              <span className="font-mono text-xs text-muted-foreground">{bg}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="flex items-center gap-2">
            <Switch
              id="code39-showtext"
              checked={showText}
              onCheckedChange={(v) => set({ showText: v })}
              aria-label="Show human-readable text under the bars"
            />
            <Label htmlFor="code39-showtext" className="text-sm font-normal">
              Human-readable text under the bars
            </Label>
          </span>
        </div>

        <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="code39-opts">
          bwip-js: {appliedOpts}
        </p>

        {lowContrast && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Contrast {contrast.toFixed(2)}:1 — below 3:1 scanners may fail to tell the bars apart. Dark bars on a light
            background is the safe pair.
          </p>
        )}
        {(validationError || engineError) && (
          <div
            data-testid="code39-error"
            className={cn(
              'mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive',
              !validationError && engineError && 'font-mono',
            )}
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              {validationError ?? engineError}
              {lowercaseOnly && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2 min-h-[44px]"
                  data-testid="code39-fix-case"
                  onClick={() => setText(text.toUpperCase())}
                >
                  Use capitals
                </Button>
              )}
            </span>
          </div>
        )}
      </div>

      {/* preview + export */}
      <div role="status" className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
          <span className="text-xs font-medium text-muted-foreground">
            {rendered ? 'Code 39 · rendered in this tab' : engineError ? 'Render error' : validationError ? 'Invalid content' : 'No content'}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportSvg} disabled={!rendered || exportBusy}>
              <Download className="size-3.5" aria-hidden="true" /> SVG
            </Button>
            <Button type="button" size="sm" onClick={exportPng} disabled={!rendered || exportBusy}>
              {exportBusy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Download className="size-3.5" aria-hidden="true" />}
              PNG ({exportPx}x)
            </Button>
          </div>
        </div>
        <div className="flex min-h-[240px] items-center justify-center overflow-auto bg-white/40 p-6 dark:bg-white/5">
          <canvas
            ref={canvasRef}
            data-testid="code39-canvas"
            role="img"
            aria-label="Code 39 preview"
            className="max-h-80 max-w-full"
          />
        </div>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        Code 39 is the 43-character workhorse of asset tags, library cards, visitor badges and inventory slips — anywhere
        a plain 1D scanner has to read a short label off a shelf or a chassis. Full-ASCII mode (which escapes lowercase
        letters and control characters into symbol pairs) is deliberately not offered here: it only decodes on readers
        configured for escape pairs, and a code that scans only sometimes is worse than no code.
      </p>

      <PrivacyStrip detail="The bars are drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; the SVG export is true vector. Your style choices persist in this browser (sow-code39-settings-v1); the label you type is not stored and never leaves the tab." />
    </div>
  )
}
