'use client'

// UPC-A Studio — draw the North American retail checkout barcode in this tab
// with the bundled bwip-js engine, lazy-imported inside the render effect so
// it never loads during SSR. 11 digits get the check digit computed and
// appended; 12 are verified against the GS1 mod-10 rule (weights 3,1 starting
// with 3 on the first digit) before anything is drawn.
//
// Honesty decisions: a wrong check digit blocks the render and names expected
// vs typed; non-digit characters are named with their position. The longer
// guard bars at each end and the center are drawn exactly where the standard
// puts them — the engine's job, not a control. Quiet zone fixed at 4 modules.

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

/** GS1 mod-10 for UPC-A: over the 11 data digits, left-to-right weights
 *  alternate 3,1 starting with 3 on the FIRST digit; check = (10 - sum%10)
 *  % 10. Known pair: 03600029145 → 2. */
function upcaCheck(digits11: string): number {
  let sum = 0
  for (let i = 0; i < 11; i++) {
    sum += Number(digits11[i]) * (i % 2 === 0 ? 3 : 1)
  }
  return (10 - (sum % 10)) % 10
}

const SAMPLE_DIGITS = '03600029145'

/** What the first (number-system) digit says about the product, per GS1's
 *  UPC-A numbering. */
const NUMBER_SYSTEM: Record<string, string> = {
  '0': 'a regular retail product',
  '1': 'a reserved slot — rarely issued; check your prefix assignment',
  '2': 'a random-weight item priced in store',
  '3': 'a pharmaceutical (NDC)',
  '4': 'in-store use only — not issued by GS1',
  '5': 'a coupon',
  '6': 'a regular retail product',
  '7': 'a regular retail product',
  '8': 'reserved/coupon-family codes — rare; check your prefix assignment',
  '9': 'reserved/coupon-family codes — rare; check your prefix assignment',
}

// --------------------------------------------------------------- settings ---

interface UpcSettings {
  scale: number
  height: number
  showText: boolean
  fg: string
  bg: string
  exportPx: number
}

const DEFAULTS: UpcSettings = {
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

export function UpcTool() {
  // Style settings persist (sow-upc-settings-v1); the digits are payload —
  // they stay in useState and are never persisted.
  const [settings, set] = useToolSettings<UpcSettings>('upc', DEFAULTS)
  const [digits, setDigits] = useState('')

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawError, setDrawError] = useState<string | null>(null)
  const [rendered, setRendered] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)

  const { scale, height, showText, fg, bg, exportPx } = settings

  const contrast = useMemo(() => contrastRatio(fg, bg), [fg, bg])
  const lowContrast = contrast < 3

  // Pre-validation, before bwip is ever called: for each distinct character
  // outside the digits, name its first position.
  const invalidChars = useMemo(() => {
    const seen = new Set<string>()
    const found: Array<{ ch: string; pos: number }> = []
    for (let i = 0; i < digits.length; i++) {
      const ch = digits[i]
      if (!/^[0-9]$/.test(ch) && !seen.has(ch)) {
        seen.add(ch)
        found.push({ ch, pos: i + 1 })
      }
    }
    return found
  }, [digits])

  const checkInfo = useMemo<CheckState | null>(() => {
    if (invalidChars.length > 0) return null
    if (digits.length === 11) {
      const check = upcaCheck(digits)
      return { state: 'compute', check, full: `${digits}${check}` }
    }
    if (digits.length === 12) {
      const expected = upcaCheck(digits.slice(0, 11))
      return Number(digits[11]) === expected ? { state: 'verified', full: digits } : { state: 'mismatch', expected }
    }
    return null
  }, [digits, invalidChars])

  const validationError = useMemo(() => {
    if (!digits) return null
    if (invalidChars.length > 0) {
      const list = invalidChars.map(({ ch, pos }) => `position ${pos}: '${ch}'`).join(', ')
      return `${list} — UPC-A takes digits only.`
    }
    if (digits.length !== 11 && digits.length !== 12) {
      return 'UPC-A is 11 digits plus the computed check digit — 12 with it.'
    }
    if (checkInfo?.state === 'mismatch') {
      return `Incorrect check digit — position 12 should be ${checkInfo.expected}, not the ${digits[11]} you typed.`
    }
    return null
  }, [digits, invalidChars, checkInfo])

  // The engine panel only shows for inputs that passed pre-validation.
  const engineError = validationError ? null : drawError

  // When the number is complete (11 computed or 12 verified), speak the
  // first digit: it is the GS1 number system.
  const numberSystem = useMemo(() => {
    const full = checkInfo?.state === 'compute' || checkInfo?.state === 'verified' ? checkInfo.full : null
    if (!full) return null
    const first = full[0]
    return NUMBER_SYSTEM[first] ? `Number system ${first} — ${NUMBER_SYSTEM[first]}.` : null
  }, [checkInfo])

  // One options builder shared by the preview and both exports, memoized on
  // every bwip option it touches so the render effect below can list it as a
  // single honest dependency.
  const buildOpts = useCallback(
    (exportScale: number): BwipOpts => {
      return {
        bcid: 'upca',
        text: digits,
        scale: exportScale,
        // 4 modules of quiet zone — scanners need the white margin to find
        // the guard bars, so this is fixed rather than offered as 0.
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
  // check-valid numbers reach bwip (11 digits let the engine compute the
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
      if (blob) downloadBlob(blob, `upc-${exportPx}x.png`)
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
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `upc-${exportPx}x.svg`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  const appliedOpts = useMemo(() => {
    const parts = [`bcid upca`, `scale ${scale}`, `padding ${scale * QUIET_ZONE_MODULES}`, `height ${height}`]
    if (showText) parts.push(`includetext`)
    return parts.join(' · ')
  }, [scale, height, showText])

  return (
    <div className="space-y-4">
      {/* content */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="upc-digits">Digits to encode — 11 (check computed) or 12 (verified)</Label>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="upc-sample"
              onClick={() => setDigits(SAMPLE_DIGITS)}
            >
              Try a sample
            </Button>
            {digits && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setDigits('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Input
          id="upc-digits"
          data-testid="upc-digits"
          value={digits}
          onChange={(e) => setDigits(e.target.value)}
          inputMode="numeric"
          maxLength={12}
          placeholder={SAMPLE_DIGITS}
          aria-label="UPC-A digits"
          className="font-mono"
        />
        {validationError && (
          <p
            data-testid="upc-error"
            className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {validationError}
          </p>
        )}
        {checkInfo?.state === 'compute' && (
          <p data-testid="upc-check" className="mt-3 text-sm text-muted-foreground">
            Check digit: <span className="font-mono font-semibold text-foreground">{checkInfo.check}</span> — the symbol
            prints <span className="font-mono text-foreground">{checkInfo.full}</span> as the full 12-digit code
          </p>
        )}
        {checkInfo?.state === 'verified' && (
          <p
            data-testid="upc-check"
            className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Check digit verified — <span className="font-mono">{checkInfo.full}</span> is a complete 12-digit UPC-A.
            </span>
          </p>
        )}
        {numberSystem && <p className="mt-2 text-sm text-muted-foreground">{numberSystem}</p>}
      </div>

      {/* style controls */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label htmlFor="upc-scale">Bar scale — {scale} px</Label>
            <Slider
              id="upc-scale"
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
            <Label htmlFor="upc-height">Bar height — {height} modules</Label>
            <Slider
              id="upc-height"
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
            <Label htmlFor="upc-export-px">PNG / SVG export size</Label>
            <Select value={String(exportPx)} onValueChange={(v) => set({ exportPx: Number(v) })}>
              <SelectTrigger id="upc-export-px" className="mt-2 w-full" aria-label="Export size multiplier">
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
            <Label htmlFor="upc-fg">Bar color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="upc-fg"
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
            <Label htmlFor="upc-bg">Background color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="upc-bg"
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
              id="upc-showtext"
              checked={showText}
              onCheckedChange={(v) => set({ showText: v })}
              aria-label="Show human-readable text under the bars"
            />
            <Label htmlFor="upc-showtext" className="text-sm font-normal">
              Human-readable text under the bars
            </Label>
          </span>
        </div>

        <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="upc-opts">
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
            {rendered ? 'UPC-A · rendered in this tab' : engineError ? 'Render error' : validationError ? 'Invalid number' : 'No number'}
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
            data-testid="upc-canvas"
            role="img"
            aria-label="UPC-A preview"
            className="max-h-80 max-w-full"
          />
        </div>
      </div>

      <p className="text-sm leading-relaxed text-muted-foreground">
        UPC-A is the North American retail checkout standard — 12 digits, with the longer guard bars at each end and the
        center drawn exactly where the standard puts them; scanners read the code through them. EAN-13&apos;s part of the
        world is Barcode Studio&apos;s job; this tool stays with the 12-digit GTIN-12.
      </p>

      <PrivacyStrip detail="The bars are drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; the SVG export is true vector. Your style choices persist in this browser (sow-upc-settings-v1); the digits you type are not stored and never leave the tab." />
    </div>
  )
}
