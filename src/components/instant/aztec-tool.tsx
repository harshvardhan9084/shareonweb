'use client'

// Aztec Studio — draw an Aztec code in this tab with the installed bwip-js
// engine (v4 browser build), lazy-imported inside the render effect so it
// never loads during SSR. The textarea renders live (debounced 150 ms) onto
// a canvas; the error-correction slider and the layer menu are bwip options
// passed straight through, and the applied option line under the controls
// names exactly what is sent to the engine:
//  · Error correction: bwip `eclevel`, a percentage. BWIPP accepts 5-95;
//    the slider runs 10-90 and defaults to 33.
//  · Layers: bwip `layers` (-1 = auto) with bwip `format` picking the
//    family — full-range symbols take 1-32 layers, compact 1-4. "Auto" sends
//    format full + layers -1, which is BWIPP's own auto mode: it searches
//    for the smallest full-range symbol that fits. The label always states
//    what was passed, never something vaguer.
//
// Honesty decisions: a fixed 4-module quiet zone (bwip `padding = scale *
// 4`) because scanners need the margin; SVG export via bwip-js' own toSVG,
// so it is real vector; engine errors surfaced verbatim (oversized data
// included); a WCAG-style contrast warning below 3:1 that carries words, not
// just color.
//
// The payload autosaves as a draft (sow-aztec-draft-v1) and the style
// controls persist (sow-aztec-settings-v1). The Wi-Fi preset is a
// placeholder — the strip below says where the draft lands.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, Loader2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DRAFT_KEY = 'sow-aztec-draft-v1'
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
  eclevel?: number
  layers?: number
  format?: 'full' | 'compact'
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
 *  QR studio uses, so all 2D tools warn at the same line (3:1). */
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
  { id: 'plain', label: 'Plain text', build: () => 'ShareOnWeb — Aztec demo payload' },
  { id: 'url', label: 'URL', build: () => 'https://example.com/ticket/EXY1234' },
  {
    id: 'boarding',
    label: 'Boarding pass',
    build: () => 'M1DOE/JANE         EXY1234 JFKLAX 012 015A0030 12F',
  },
  {
    id: 'wifi',
    label: 'Wi-Fi',
    build: () => `WIFI:T:WPA;S:${wifiEscape('YOUR-NETWORK-NAME')};P:${wifiEscape('device-password-here')};;`,
  },
]

const SAMPLE_TEXT = 'M1DOE/JANE         EXY1234 JFKLAX 012 015A0030 12F'

// --------------------------------------------------------------- settings ---

type LayerMode = 'auto' | 'compact' | 'full'

interface AztecSettings {
  scale: number
  eclevel: number
  layerMode: LayerMode
  layers: number
  fg: string
  bg: string
  exportPx: number
}

const DEFAULTS: AztecSettings = {
  scale: 4,
  eclevel: 33,
  layerMode: 'auto',
  layers: 1,
  fg: '#000000',
  bg: '#ffffff',
  exportPx: 4,
}

interface AztecDraft {
  text: string
}

/** The layer slider's range depends on the family: compact symbols stop at
 *  4 layers, full-range at 32 (both per BWIPP's own validation). */
const LAYER_MAX: Record<Exclude<LayerMode, 'auto'>, number> = { compact: 4, full: 32 }

// ---------------------------------------------------------------- component --

export function AztecTool() {
  // Style settings persist (sow-aztec-settings-v1); the payload is a draft
  // (sow-aztec-draft-v1) and never leaves the device.
  const [settings, set] = useToolSettings<AztecSettings>('aztec', DEFAULTS)
  const [draft, setDraft] = useDraft<AztecDraft>(DRAFT_KEY, { text: '' })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [drawError, setDrawError] = useState<string | null>(null)
  const [rendered, setRendered] = useState(false)
  const [exportBusy, setExportBusy] = useState(false)

  const text = draft.text
  const { scale, eclevel, layerMode, layers, fg, bg, exportPx } = settings

  const contrast = useMemo(() => contrastRatio(fg, bg), [fg, bg])
  const lowContrast = contrast < 3

  // Clamp the stored layer count when the family changes — a stored 20
  // layers must not ride along into compact mode, where BWIPP tops out at 4.
  const effectiveLayers = layerMode === 'auto' ? -1 : Math.min(layers, LAYER_MAX[layerMode])

  // One options builder shared by the preview and both exports, memoized on
  // every bwip option it touches so the render effect below can list it as a
  // single honest dependency.
  const buildOpts = useCallback(
    (exportScale: number): BwipOpts => {
      return {
        bcid: 'azteccode',
        text,
        scale: exportScale,
        // 4 modules of quiet zone — scanners need the white margin to find
        // the bullseye finder pattern, so this is fixed rather than a 0.
        padding: exportScale * QUIET_ZONE_MODULES,
        barcolor: fg,
        backgroundcolor: bg,
        eclevel,
        // "Auto" is BWIPP's own auto mode: format full + layers -1. Compact
        // and full send the family name and the clamped layer count.
        ...(layerMode === 'auto' ? { format: 'full' as const, layers: -1 } : { format: layerMode, layers: effectiveLayers }),
      }
    },
    [text, eclevel, layerMode, effectiveLayers, fg, bg],
  )

  // Live render, debounced ~150 ms. bwip-js is imported lazily inside this
  // effect — the browser bundle must never load during SSR, and the chunk
  // should only be fetched once a symbol is about to be drawn. bwip throws
  // when the data cannot fit the forced layer count or the symbology; the
  // real message is surfaced, never softened.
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
      if (blob) downloadBlob(blob, `aztec-${exportPx}x.png`)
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
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `aztec-${exportPx}x.svg`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The export failed — see the error panel.')
    } finally {
      setExportBusy(false)
    }
  }

  function setLayerMode(mode: LayerMode) {
    set({ layerMode: mode, layers: Math.min(settings.layers, mode === 'auto' ? settings.layers : LAYER_MAX[mode]) })
  }

  const appliedOpts = useMemo(() => {
    const parts = [`bcid azteccode`, `scale ${scale}`, `padding ${scale * QUIET_ZONE_MODULES}`, `eclevel ${eclevel}`]
    if (layerMode === 'auto') parts.push(`format full`, `layers -1 (auto)`)
    else parts.push(`format ${layerMode}`, `layers ${effectiveLayers}`)
    return parts.join(' · ')
  }, [scale, eclevel, layerMode, effectiveLayers])

  const layerModes: Array<{ id: LayerMode; label: string }> = [
    { id: 'auto', label: 'Auto' },
    { id: 'compact', label: 'Compact' },
    { id: 'full', label: 'Full-range' },
  ]

  return (
    <div className="space-y-4">
      {/* content */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="aztec-text">Content to encode</Label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="aztec-sample" onClick={() => setDraft({ text: SAMPLE_TEXT })}>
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
          id="aztec-text"
          data-testid="aztec-text"
          value={text}
          onChange={(e) => setDraft({ text: e.target.value })}
          placeholder="Tickets, links, Wi-Fi payloads, transport strings…"
          aria-label="Aztec code content"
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
            <Label htmlFor="aztec-scale">Module scale — {scale} px</Label>
            <Slider
              id="aztec-scale"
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
            <Label htmlFor="aztec-eclevel">Error correction — {eclevel}%</Label>
            <Slider
              id="aztec-eclevel"
              min={10}
              max={90}
              step={1}
              value={[eclevel]}
              onValueChange={([v]) => set({ eclevel: v })}
              className="mt-2"
              aria-label="Error correction percentage"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              bwip eclevel — share of the symbol spent on recovery. Higher survives more damage but holds less data.
            </p>
          </div>
          <div>
            <Label>Layer family</Label>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Layer family">
              {layerModes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={layerMode === m.id}
                  onClick={() => setLayerMode(m.id)}
                  className={cn(
                    'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                    layerMode === m.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {layerMode === 'auto'
                ? 'bwip layers -1 — the engine searches for the smallest symbol that fits.'
                : layerMode === 'compact'
                  ? 'bwip format compact, layers 1-4.'
                  : 'bwip format full, layers 1-32.'}
            </p>
          </div>
          {layerMode !== 'auto' && (
            <div>
              <Label htmlFor="aztec-layers">Layers — {effectiveLayers}</Label>
              <Slider
                id="aztec-layers"
                min={1}
                max={LAYER_MAX[layerMode]}
                step={1}
                value={[effectiveLayers]}
                onValueChange={([v]) => set({ layers: v })}
                className="mt-2"
                aria-label={`Layer count from 1 to ${LAYER_MAX[layerMode]}`}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Forcing a layer count makes the symbol that size; data that does not fit is refused by the engine.
              </p>
            </div>
          )}
          <div>
            <Label htmlFor="aztec-fg">Module color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="aztec-fg"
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
            <Label htmlFor="aztec-bg">Background color</Label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id="aztec-bg"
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
            <Label htmlFor="aztec-export-px">PNG / SVG export size</Label>
            <Select value={String(exportPx)} onValueChange={(v) => set({ exportPx: Number(v) })}>
              <SelectTrigger id="aztec-export-px" className="mt-2 w-full" aria-label="Export size multiplier">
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

        <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="aztec-opts">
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
            {rendered ? 'Aztec code · rendered in this tab' : drawError ? 'Render error' : 'No content'}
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
          <canvas ref={canvasRef} data-testid="aztec-canvas" role="img" aria-label="Aztec code preview" className="max-h-80 max-w-full" />
        </div>
      </div>

      <PrivacyStrip detail="The symbol is drawn in this tab by the bundled bwip-js engine — no account, no lookup service, nothing sent anywhere; the SVG export is true vector. Your error-correction, layer and color choices persist in this browser (sow-aztec-settings-v1) and the content autosaves as a draft (sow-aztec-draft-v1) — keep real ticket and Wi-Fi payloads out if this browser is shared." />
    </div>
  )
}
