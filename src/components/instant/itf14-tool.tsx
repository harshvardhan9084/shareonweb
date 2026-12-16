'use client'

// ITF-14 Studio — draw the carton/case barcode in this tab with the bundled
// bwip-js engine, lazy-imported inside the render effect so it never loads
// during SSR. 13 digits get the check digit computed and appended; 14 are
// verified against the GS1 mod-10 rule (weights alternating 3,1 from the
// right) before anything is drawn.
//
// Honesty decisions: a wrong check digit blocks the render and names the
// expected digit — a code that scans but reads wrong is worse than no symbol.
// The standard's bearer bars (the horizontal guards) are always drawn by the
// engine, deliberately not a toggle. Quiet zone is a fixed 4 modules; engine
// messages surface verbatim and contrast warns below 3:1 with words.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Download, Loader2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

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

// ----------------------------------------------------------- check digit ----

/** GS1 mod-10 for GTIN-14: over the 13 data digits, weights alternate 3,1
 *  starting with 3 on the RIGHTMOST data digit; check = (10 - sum%10) % 10. */
function itf14Check(digits13: string): number {
  let sum = 0
  for (let i = 0; i < 13; i++) {
    sum += Number(digits13[i]) * ((12 - i) % 2 === 0 ? 3 : 1)
  }
  return (10 - (sum % 10)) % 10
}

const SAMPLE_DIGITS = '0001234567890'

// --------------------------------------------------------------- settings ---

interface Itf14Settings {
  scale: number
  height: number
  showText: boolean
  fg: string
  bg: string
  exportPx: number
}

const DEFAULTS: Itf14Settings = {
  scale: 3,
  height: 12,
  showText: true,
  fg: '#000000',
  bg: '#ffffff',
  exportPx: 3,
}

type CheckState =
  | { state: 'compute'; check: number; full: string }
  | { state: 'verified'; full: string }
  | { state: 'mismatch'; expected: number }

// ---------------------------------------------------------------- component --

export function Itf14Tool() {
  // Style settings persist (sow-itf14-settings-v1); the digits are payload —
  // they stay in useState and are never persisted.
  const [settings, set] = useToolSettings<Itf14Settings>('itf14', DEFAULTS)
  const [digits, setDigits] = useState('')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawError, setDrawError] = useState<string | null>(null)
  const [rendered, setRendered] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)

  const { scale, height, showText, fg, bg, exportPx } = settings

  const contrast = useMemo(() => contrastRatio(fg, bg), [fg, bg])
  const lowContrast = contrast < 3

  // Keep only digits — people type or paste GTINs with spaces and dashes
  // when reading them off a box; the separators are stripped on change.
  function handleDigits(v: string) {
    setDigits(v.replace(/[^0-9]/g, ''))
  }

  const checkInfo = useMemo<CheckState | null>(() => {
    if (digits.length === 13) {
      const check = itf14Check(digits)
      return { state: 'compute', check, full: `${digits}${check}` }
    }
    if (digits.length === 14) {
      const expected = itf14Check(digits.slice(0, 13))
      return Number(digits[13]) === expected ? { state: 'verified', full: digits } : { state: 'mismatch', expected }
    }
    return null
  }, [digits])

  const validationError = useMemo(() => {
    if (!digits) return null
    if (digits.length !== 13 && digits.length !== 14) return 'ITF-14 must be 13 or 14 digits.'
    if (checkInfo?.state === 'mismatch') {
      return `Incorrect check digit — with ${digits.slice(0, 13)} in front, the check digit is ${checkInfo.expected}, not the ${digits[13]} you typed.`
    }
    return null
  }, [digits, checkInfo])

  // The engine panel only shows for inputs that passed pre-validation.
  const engineError = validationError ? null : drawError

  // When the number is complete (13 computed or 14 verified), read the
  // printed 14-digit symbol back: first digit = indicator, next 12 = item
  // reference, last = check.
  const breakdown = useMemo(() => {
    const full = checkInfo?.state === 'compute' || checkInfo?.state === 'verified' ? checkInfo.full : null
    if (!full) return null
    const indicator = full[0]
    const lead =
      indicator === '0'
        ? 'indicator 0 marks a regular distribution carton; higher digits mark aggregated packaging levels'
        : `indicator ${indicator} marks an aggregated packaging level; indicator 0 is the regular distribution carton`
    return `indicator ${indicator} · item reference ${full.slice(1, 13)} · check ${full[13]} — ${lead}.`
  }, [checkInfo])

  // One options builder shared by the preview and both exports, memoized on
  // every bwip option it touches so the render effect below can list it as a
  // single honest dependency.
  const buildOpts = useCallback(
    (exportScale: number): BwipOpts => {
      return {
        bcid: 'itf14',
        text: digits,
        scale: exportScale,
        // 4 modules of quiet zone — scanners need the white margin to find
        // the symbol, so this is fixed rather than offered as 0.
        padding: exportScale * QUIET_ZONE_MODULES,
        barcolor: fg,
        backgroundcolor: bg,
        height,
        includetext: showText,
      }
    },
    [digits, fg, bg, height, showText],
  )

  // Live render, debounced ~150 ms. bwip-js is imported lazily inside this
  // effect — the browser bundle must never load during SSR. Only complete,
  // check-valid numbers reach bwip (13 digits let the engine compute the
  // check digit); anything the engine still throws is surfaced verbatim.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!digits || validationError) {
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
  }, [digits, scale, buildOpts, validationError])

  async function exportPng() {
    if (!digits || validationError) return
    setExportBusy(true)
    try {
      const bwipjs = await loadBwip()
      const c = document.createElement('canvas')
      bwipjs.toCanvas(c, buildOpts(exportPx))
      const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'))
      if (blob) downloadBlob(blob, `itf14-${exportPx}x.png`)
      else toast.error('Could not encode the PNG — try again.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  async function exportSvg() {
    if (!digits || validationError) return
    setExportBusy(true)
    try {
      const bwipjs = await loadBwip()
      // toSVG is part of the v4 browser bundle, so the export is real vector.
      const svg = bwipjs.toSVG(buildOpts(exportPx))
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `itf14-${exportPx}x.svg`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  const appliedOpts = useMemo(() => {
    const parts = [`bcid itf14`, `scale ${scale}`, `padding ${scale * QUIET_ZONE_MODULES}`, `height ${height}`]
    if (showText) parts.push(`includetext`)
    return parts.join(' · ')
  }, [scale, height, showText])

  return (
    <div className="space-y-4">
      {/* content */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="itf14-digits">Digits to encode — 13 (check computed) or 14 (verified)</Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="itf14-sample"
              onClick={() => handleDigits(SAMPLE_DIGITS)}
            >
              Try a sample
            </Button>
            {digits && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => handleDigits('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Input
          id="itf14-digits"
          data-testid="itf14-digits"
          value={digits}
          onChange={(e) => handleDigits(e.target.value)}
          inputMode="numeric"
          maxLength={14}
          placeholder={SAMPLE_DIGITS}
          aria-label="ITF-14 digits"
          className="font-mono"
        />
        {digits && digits.length !== 13 && digits.length !== 14 && (
          <p
            data-testid="itf14-error"
            className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ITF-14 must be 13 or 14 digits.
          </p>
        )}
        {checkInfo?.state === 'mismatch' && (
          <p
            data-testid="itf14-error"
            className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Incorrect check digit — with {digits.slice(0, 13)} in front, the check digit is {checkInfo.expected}, not the{' '}
            {digits[13]} you typed.
          </p>
        )}
        {checkInfo?.state === 'compute' && (
          <p data-testid="itf14-check" className="mt-3 text-sm text-muted-foreground">
            Check digit: <span className="font-mono font-semibold text-foreground">{checkInfo.check}</span> — the symbol
            prints <span className="font-mono text-foreground">{checkInfo.full}</span> as a 14-digit GTIN-14
          </p>
        )}
        {checkInfo?.state === 'verified' && (
          <p
            data-testid="itf14-check"
            className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Check digit verified — 14-digit GTIN-14 reads <span className="font-mono">{checkInfo.full}</span>.
            </span>
          </p>
        )}
        {breakdown && <p className="mt-2 font-mono text-xs text-muted-foreground">{breakdown}</p>}
      </div>

      {/* style controls */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="itf14-scale">Bar scale — {scale} px</Label>
            <Slider
              id="itf14-scale"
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
            <Label htmlFor="itf14-height">Bar height — {height} modules</Label>
            <Slider
              id="itf14-height"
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
            <Label htmlFor="itf14-export-px">PNG / SVG export size</Label>
            <Select value={String(exportPx)} onValueChange={(v) => set({ exportPx: Number(v) })}>
              <SelectTrigger id="itf14-export-px" className="mt-2 w-full" aria-label="Export size multiplier">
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
            <Label htmlFor="itf14-fg">Bar color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="itf14-fg"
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
            <Label htmlFor="itf14-bg">Background color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="itf14-bg"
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
              id="itf14-showtext"
              checked={showText}
              onCheckedChange={(v) => set({ showText: v })}
              aria-label="Show human-readable text under the bars"
            />
            <Label htmlFor="itf14-showtext" className="text-sm font-normal">
              Human-readable text under the bars
            </Label>
          </span>
        </div>

        <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="itf14-opts">
          bwip-js: {appliedOpts}
        </p>

        {lowContrast && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Contrast {contrast.toFixed(2)}:1 — below 3:1 scanners may fail to tell the bars apart. Dark bars on a light
            background is the safe pair.
          </p>
        )}
        {engineError && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 font-mono text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {engineError}
          </p>
        )}
      </div>

      {/* preview + export */}
      <div role="status" className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
          <span className="text-xs font-medium text-muted-foreground">
            {rendered ? 'ITF-14 · rendered in this tab' : engineError ? 'Render error' : validationError ? 'Invalid number' : 'No number'}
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
            data-testid="itf14-canvas"
            role="img"
            aria-label="ITF-14 preview"
            className="max-h-80 max-w-full"
          />
        </div>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        ITF-14 is the carton/case code the warehouse scans instead of opening the box — its thick-and-thin interleaved
        pairs survive the corrugated cardboard that defeats retail barcodes. The standard&apos;s bearer bars — the
        horizontal guards — are always drawn: cartons get scanned at angles shelf labels never meet. Validating an
        existing number is <a href="/gtin-check" className="underline">GTIN Check</a>&apos;s job; this tool draws new symbols.
      </p>

      <PrivacyStrip detail="The bars are drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; the SVG export is true vector. Your style choices persist in this browser (sow-itf14-settings-v1); the digits you type are not stored and never leave the tab." />
    </div>
  )
}
