'use client'

// DataMatrix Studio — draw a Data Matrix symbol in this tab with the
// installed bwip-js engine (v4 browser build), lazy-imported inside the
// render effect so it never loads during SSR. The textarea renders live
// (debounced 150 ms) onto a canvas; scale, colors, the ^FNC1 parsefnc switch
// and the rectangular shape preset are bwip options passed straight through
// (the rectangular preset sends bwip's datamatrix `format: 'rectangle'`,
// which is how BWIPP itself constrains the symbol — verified against the
// bundled engine source).
//
// Honesty decisions:
//  · The quiet zone is a fixed 4 modules (bwip `padding = scale * 4`) — a
//    Data Matrix without a quiet zone does not scan reliably, so the option
//    is not offered as a 0.
//  · SVG export comes from bwip-js' own toSVG, so it is real vector output.
//  · When the data does not fit any Data Matrix size, bwip throws and the
//    engine's message is surfaced verbatim — nothing is softened.
//  · A WCAG-style contrast ratio is computed for the module pair and warns
//    below 3:1; the warning carries words, never color alone.
//
// The payload autosaves as a draft (sow-datamatrix-draft-v1) and the style
// controls persist (sow-datamatrix-settings-v1). The Wi-Fi and vCard presets
// are placeholders — type real credentials only if you accept that the draft
// saves to this browser's localStorage, the strip below says so.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Loader2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DRAFT_KEY = 'sow-datamatrix-draft-v1'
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
  parsefnc?: boolean
  format?: 'square' | 'rectangle'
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

/** WCAG-style contrast ratio for the module pair — the same arithmetic the
 *  QR studio uses, so both 2D tools warn at the same line (3:1). */
function contrastRatio(a: string, b: string): number {
  const la = relLuminance(a)
  const lb = relLuminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

// ---------------------------------------------------------------- presets ---

/** The Wi-Fi payload grammar escapes \\ ; , : and " inside values. */
function wifiEscape(v: string): string {
  return v.replace(/([\\;,:"])/g, '\\$1')
}

const PRESETS: Array<{ id: string; label: string; build: () => string }> = [
  { id: 'plain', label: 'Plain text', build: () => 'SN-2026-00482-REV-C' },
  { id: 'url', label: 'URL', build: () => 'https://example.com/item/00482' },
  {
    id: 'wifi',
    label: 'Wi-Fi',
    build: () => `WIFI:T:WPA;S:${wifiEscape('YOUR-NETWORK-NAME')};P:${wifiEscape('device-password-here')};;`,
  },
  {
    id: 'vcard',
    label: 'vCard',
    build: () => 'BEGIN:VCARD\nVERSION:3.0\nN:Doe;Jane\nTEL:+1-555-0100\nEMAIL:jane@example.com\nEND:VCARD',
  },
]

const SAMPLE_TEXT = 'SN-2026-00482-REV-C · Line 3 · Bay 12'

// --------------------------------------------------------------- settings ---

interface DataMatrixSettings {
  scale: number
  fg: string
  bg: string
  parsefnc: boolean
  rectangular: boolean
  exportPx: number
}

const DEFAULTS: DataMatrixSettings = {
  scale: 4,
  fg: '#000000',
  bg: '#ffffff',
  parsefnc: false,
  rectangular: false,
  exportPx: 4,
}

interface DataMatrixDraft {
  text: string
}

// ---------------------------------------------------------------- component --

export function DataMatrixTool() {
  // Style settings persist (sow-datamatrix-settings-v1); the payload is a
  // draft (sow-datamatrix-draft-v1) and never leaves the device.
  const [settings, set] = useToolSettings<DataMatrixSettings>('datamatrix', DEFAULTS)
  const [draft, setDraft] = useDraft<DataMatrixDraft>(DRAFT_KEY, { text: '' })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawError, setDrawError] = useState<string | null>(null)
  const [rendered, setRendered] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)

  const text = draft.text
  const { scale, fg, bg, parsefnc, rectangular, exportPx } = settings

  const contrast = useMemo(() => contrastRatio(fg, bg), [fg, bg])
  const lowContrast = contrast < 3

  // One options builder shared by the preview and both exports, memoized on
  // every bwip option it touches so the render effect below can list it as a
  // single honest dependency.
  const buildOpts = useCallback(
    (exportScale: number): BwipOpts => {
      return {
        bcid: 'datamatrix',
        text,
        scale: exportScale,
        // 4 modules of quiet zone — scanners need the white margin to find the
        // symbol's finder pattern, so this is fixed rather than offered as 0.
        padding: exportScale * QUIET_ZONE_MODULES,
        barcolor: fg,
        backgroundcolor: bg,
        parsefnc,
        ...(rectangular ? { format: 'rectangle' as const } : {}),
      }
    },
    [text, fg, bg, parsefnc, rectangular],
  )

  // Live render, debounced ~150 ms. bwip-js is imported lazily inside this
  // effect — the browser bundle must never load during SSR, and the chunk
  // should only be fetched once a symbol is about to be drawn. bwip throws
  // on data too big for the symbology; the real message is surfaced.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!text) {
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
  }, [text, scale, buildOpts])

  async function exportPng() {
    if (!text) return
    setExportBusy(true)
    try {
      const bwipjs = await loadBwip()
      const c = document.createElement('canvas')
      bwipjs.toCanvas(c, buildOpts(exportPx))
      const blob = await new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'))
      if (blob) downloadBlob(blob, `datamatrix-${exportPx}x.png`)
      else toast.error('Could not encode the PNG — try again.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  async function exportSvg() {
    if (!text) return
    setExportBusy(true)
    try {
      const bwipjs = await loadBwip()
      // toSVG is part of the v4 browser bundle, so the export is real vector.
      const svg = bwipjs.toSVG(buildOpts(exportPx))
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `datamatrix-${exportPx}x.svg`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  const appliedOpts = useMemo(() => {
    const parts = [`bcid datamatrix`, `scale ${scale}`, `padding ${scale * QUIET_ZONE_MODULES}`]
    if (rectangular) parts.push(`format rectangle`)
    if (parsefnc) parts.push(`parsefnc`)
    return parts.join(' · ')
  }, [scale, rectangular, parsefnc])

  return (
    <div className="space-y-4">
      {/* content */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="datamatrix-text">Content to encode</Label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="datamatrix-sample" onClick={() => setDraft({ text: SAMPLE_TEXT })}>
              Try a sample
            </Button>
            {text && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setDraft({ text: '' })}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Textarea
          id="datamatrix-text"
          data-testid="datamatrix-text"
          value={text}
          onChange={(e) => setDraft({ text: e.target.value })}
          placeholder="Serial numbers, URLs, GS1 strings (^FNC1 with parsefnc on)…"
          aria-label="Data Matrix content"
          className="min-h-24 font-mono text-sm"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Content presets">
          <span className="text-xs text-muted-foreground">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={text === p.build()}
              onClick={() => setDraft({ text: p.build() })}
              className={cn(
                'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                text === p.build() ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* style controls */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="datamatrix-scale">Module scale — {scale} px</Label>
            <Slider
              id="datamatrix-scale"
              min={2}
              max={10}
              step={1}
              value={[scale]}
              onValueChange={([v]) => set({ scale: v })}
              className="mt-2"
              aria-label="Module scale in pixels"
            />
          </div>
          <div>
            <Label htmlFor="datamatrix-fg">Module color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="datamatrix-fg"
                type="color"
                value={fg}
                onChange={(e) => set({ fg: e.target.value })}
                aria-label="Foreground module color"
                className="size-9 cursor-pointer rounded-md border bg-background"
              />
              <span className="font-mono text-xs text-muted-foreground">{fg}</span>
            </div>
          </div>
          <div>
            <Label htmlFor="datamatrix-bg">Background color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="datamatrix-bg"
                type="color"
                value={bg}
                onChange={(e) => set({ bg: e.target.value })}
                aria-label="Background color"
                className="size-9 cursor-pointer rounded-md border bg-background"
              />
              <span className="font-mono text-xs text-muted-foreground">{bg}</span>
            </div>
          </div>
          <div>
            <Label htmlFor="datamatrix-export-px">PNG / SVG export size</Label>
            <Select value={String(exportPx)} onValueChange={(v) => set({ exportPx: Number(v) })}>
              <SelectTrigger id="datamatrix-export-px" className="mt-2 w-full" aria-label="Export size multiplier">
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
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="flex items-center gap-2">
            <Switch
              id="datamatrix-parsefnc"
              data-testid="datamatrix-parsefnc"
              checked={parsefnc}
              onCheckedChange={(v) => set({ parsefnc: v })}
              aria-label="Parse GS1-style ^FNC1 escapes"
            />
            <Label htmlFor="datamatrix-parsefnc" className="text-sm font-normal">
              Parse ^FNC1 (GS1-style strings)
            </Label>
          </span>
          <span className="flex items-center gap-2">
            <Switch
              id="datamatrix-rectangular"
              data-testid="datamatrix-rectangular"
              checked={rectangular}
              onCheckedChange={(v) => set({ rectangular: v })}
              aria-label="Rectangular symbol shape"
            />
            <Label htmlFor="datamatrix-rectangular" className="text-sm font-normal">
              Rectangular symbol (bwip format rectangle)
            </Label>
          </span>
        </div>

        <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="datamatrix-opts">
          bwip-js: {appliedOpts}
        </p>

        {lowContrast && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Contrast {contrast.toFixed(2)}:1 — below 3:1 scanners may fail to tell the modules apart. Dark modules on a
            light background is the safe pair.
          </p>
        )}
        {drawError && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 font-mono text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {drawError}
          </p>
        )}
      </div>

      {/* preview + export */}
      <div role="status" className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
          <span className="text-xs font-medium text-muted-foreground">
            {rendered ? 'Data Matrix · rendered in this tab' : drawError ? 'Render error' : 'No content'}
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
            data-testid="datamatrix-canvas"
            role="img"
            aria-label="Data Matrix preview"
            className="max-h-80 max-w-full"
          />
        </div>
      </div>

      <PrivacyStrip detail="The symbol is drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; the SVG export is true vector. Your style choices persist in this browser (sow-datamatrix-settings-v1) and the content autosaves as a draft (sow-datamatrix-draft-v1) — keep real Wi-Fi passwords and serials out if this browser is shared." />
    </div>
  )
}
