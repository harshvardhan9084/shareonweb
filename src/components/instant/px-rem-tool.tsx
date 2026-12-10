'use client'

// CSS unit studio — px / rem / em / % in one live converter, a clamp() fluid
// type builder, and a px→rem quick-reference grid. rem is resolved against
// the root font size, em and % against the context (the font size an element
// inherits from its parent) — both are editable above the converter. The
// math is plain arithmetic recomputed from state on every render, so what
// you see is always consistent with the inputs.

import { useState } from 'react'
import { Check, Copy, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

type Unit = 'px' | 'rem' | 'em' | '%'
type Decimals = 'auto' | 2 | 4

// Persisted control settings (sow-pxrem-settings-v1): base font size,
// conversion direction (the unit you type in) and result decimals. The
// values themselves are tab memory only.
const DEFAULTS = {
  root: '16',
  unit: 'px' as Unit,
  decimals: 'auto' as Decimals,
}

const QUICK_PX = [4, 8, 12, 16, 24, 32, 48, 64, 96]

/** Round for display. 'auto' keeps 4 decimals and trims trailing zeros
 *  (1.5 stays "1.5", never "1.50"); a fixed choice pins the decimals. */
function fmt(n: number, decimals: Decimals = 'auto'): string {
  if (!Number.isFinite(n)) return '—'
  if (decimals === 'auto') return String(Math.round(n * 10000) / 10000)
  return n.toFixed(decimals)
}

function num(raw: string): number {
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

export function PxRemTool() {
  // Base size, direction and decimals persist; the value, context and clamp
  // fields are tab memory.
  const [settings, set] = useToolSettings('pxrem', DEFAULTS)
  const rootRaw = settings.root
  const unit = settings.unit
  const decimals = settings.decimals
  const [ctxRaw, setCtxRaw] = useState('16')
  const [valRaw, setValRaw] = useState('24')
  const [cMinRaw, setCMinRaw] = useState('1')
  const [cIdealRaw, setCIdealRaw] = useState('2')
  const [cMaxRaw, setCMaxRaw] = useState('3')
  const [cUnit, setCUnit] = useState<Unit>('rem')
  const [copied, setCopied] = useState(false)

  const rootNum = Number(rootRaw)
  const root = Number.isFinite(rootNum) ? Math.min(40, Math.max(8, rootNum)) : 16
  const ctxNum = Number(ctxRaw)
  const ctx = Number.isFinite(ctxNum) && ctxNum > 0 ? ctxNum : 16
  const val = num(valRaw)

  // Canonical pixel value from the input, then all four equivalents from it.
  const px = unit === 'px' ? val : unit === 'rem' ? val * root : unit === 'em' ? val * ctx : (val / 100) * ctx
  const outPx = px
  const outRem = px / root
  const outEm = px / ctx
  const outPct = (px / ctx) * 100

  const cMin = num(cMinRaw)
  const cIdeal = num(cIdealRaw)
  const cMax = num(cMaxRaw)
  const clampCss = `clamp(${fmt(cMin, decimals)}${cUnit}, ${fmt(cIdeal, decimals)}${cUnit}, ${fmt(cMax, decimals)}${cUnit})`
  const clampInvalid = !(cMin <= cIdeal && cIdeal <= cMax)

  function copyClamp() {
    void navigator.clipboard
      ?.writeText(clampCss)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      })
      .catch(() => {
        /* clipboard refused — the CSS line is selectable by hand */
      })
  }

  function clearAll() {
    set(DEFAULTS)
    setCtxRaw('16')
    setValRaw('24')
    setCMinRaw('1')
    setCIdealRaw('2')
    setCMaxRaw('3')
    setCUnit('rem')
  }

  return (
    <div className="space-y-4">
      {/* A — root & context sizes */}
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <Label htmlFor="pxrem-root">Root font size</Label>
            <Input
              id="pxrem-root"
              type="number"
              min={8}
              max={40}
              step={0.5}
              value={rootRaw}
              onChange={(e) => set({ root: e.target.value })}
              className="mt-1.5 w-28 font-mono"
            />
          </div>
          <div>
            <Label htmlFor="pxrem-ctx">Context size</Label>
            <Input
              id="pxrem-ctx"
              type="number"
              min={1}
              step={0.5}
              value={ctxRaw}
              onChange={(e) => setCtxRaw(e.target.value)}
              className="mt-1.5 w-28 font-mono"
            />
          </div>
          <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={clearAll}>
            <Eraser className="size-3.5" aria-hidden="true" /> Clear all
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          rem always resolves against the root font size (typically 16 px). em and % resolve against the context — the font size an element inherits from its parent. For top-level text, context = root; for nested elements, set the inherited size.
        </p>
      </section>

      {/* B — converter */}
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <Label htmlFor="pxrem-input">Value</Label>
            <Input
              id="pxrem-input"
              type="number"
              step="any"
              value={valRaw}
              onChange={(e) => setValRaw(e.target.value)}
              className="mt-1.5 w-32 font-mono"
            />
          </div>
          <div>
            <Label htmlFor="pxrem-unit">Unit</Label>
            <Select value={unit} onValueChange={(v) => set({ unit: v as Unit })}>
              <SelectTrigger id="pxrem-unit" className="mt-1.5 w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="px">px</SelectItem>
                <SelectItem value="rem">rem</SelectItem>
                <SelectItem value="em">em</SelectItem>
                <SelectItem value="%">%</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="pxrem-decimals">Decimals</Label>
            <div id="pxrem-decimals" role="group" aria-label="Decimal places in the results" className="mt-1.5 flex gap-1.5">
              {(['auto', 2, 4] as const).map((d) => (
                <button
                  key={String(d)}
                  type="button"
                  aria-pressed={decimals === d}
                  onClick={() => set({ decimals: d })}
                  className={cn(
                    'flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors',
                    decimals === d ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                  )}
                >
                  {d === 'auto' ? 'Auto' : d}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-lg border bg-background p-4">
          <p className="text-xs font-semibold text-muted-foreground">All four units</p>
          <p data-testid="pxrem-result" aria-live="polite" className="mt-2 font-mono text-xl leading-loose">
            <span className="font-semibold">{fmt(outPx, decimals)}</span>
            <span className="text-muted-foreground"> px</span>
            <span className="text-muted-foreground/60"> · </span>
            <span className="font-semibold">{fmt(outRem, decimals)}</span>
            <span className="text-muted-foreground"> rem</span>
            <span className="text-muted-foreground/60"> · </span>
            <span className="font-semibold">{fmt(outEm, decimals)}</span>
            <span className="text-muted-foreground"> em</span>
            <span className="text-muted-foreground/60"> · </span>
            <span className="font-semibold">{fmt(outPct, decimals)}</span>
            <span className="text-muted-foreground"> %</span>
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Computed against root {fmt(root)} px and context {fmt(ctx)} px — em and % follow the context, rem follows the root.
          </p>
        </div>
      </section>

      {/* C — clamp() builder */}
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <Label htmlFor="clamp-min">Min</Label>
            <Input
              id="clamp-min"
              type="number"
              step="any"
              value={cMinRaw}
              onChange={(e) => setCMinRaw(e.target.value)}
              className="mt-1.5 w-28 font-mono"
            />
          </div>
          <div>
            <Label htmlFor="clamp-ideal">Ideal</Label>
            <Input
              id="clamp-ideal"
              type="number"
              step="any"
              value={cIdealRaw}
              onChange={(e) => setCIdealRaw(e.target.value)}
              className="mt-1.5 w-28 font-mono"
            />
          </div>
          <div>
            <Label htmlFor="clamp-max">Max</Label>
            <Input
              id="clamp-max"
              type="number"
              step="any"
              value={cMaxRaw}
              onChange={(e) => setCMaxRaw(e.target.value)}
              className="mt-1.5 w-28 font-mono"
            />
          </div>
          <div>
            <Label htmlFor="clamp-unit">Unit</Label>
            <Select value={cUnit} onValueChange={(v) => setCUnit(v as Unit)}>
              <SelectTrigger id="clamp-unit" className="mt-1.5 w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="px">px</SelectItem>
                <SelectItem value="rem">rem</SelectItem>
                <SelectItem value="em">em</SelectItem>
                <SelectItem value="%">%</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="mt-4 rounded-lg border bg-background p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted-foreground">CSS output</p>
            <Button type="button" size="sm" variant="outline" onClick={copyClamp}>
              {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p data-testid="clamp-out" aria-live="polite" className="mt-2 break-words font-mono text-lg leading-relaxed">{clampCss}</p>
          {clampInvalid && (
            <p role="status" className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
              min ≤ ideal ≤ max is violated — the browser renders this clamp as written but will not interpolate smoothly between the bounds.
            </p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            clamp() uses the ideal value until it would step outside [min, max]. Pair it with viewport units (for example an ideal of 4vw) for fluid scaling between fixed bounds.
          </p>
        </div>
      </section>

      {/* D — quick reference */}
      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <p className="text-sm font-semibold">Quick reference — px to rem at {fmt(root)} px root</p>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {QUICK_PX.map((p) => (
            <div key={p} className="rounded-lg border bg-background px-3 py-2 text-center">
              <p className="font-mono text-sm font-semibold">{fmt(p / root, decimals)} rem</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{p} px</p>
            </div>
          ))}
        </div>
      </section>

      <PrivacyStrip detail="The converter and builder run entirely in this tab — plain arithmetic on your numbers, nothing sent anywhere. Your base size, direction and decimal settings persist in this browser (sow-pxrem-settings-v1); the numbers themselves never do." />
    </div>
  )
}
