'use client'

// Aspect Ratio Calculator — the math behind every resize job, with no file
// involved. Ratio simplification via GCD, locked resizes solved for the
// missing side, the working presets, and contain/cover math against a target
// box. Pure arithmetic on typed numbers; nothing is read, stored or sent.
//
// Hydration doctrine: everything renders from state the visitor types, so the
// server and the first client render agree byte for byte.

import { useMemo, useState } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

/** The frames people actually work in, landscape first, then the reverses. */
const PRESETS: Array<{ label: string; w: number; h: number }> = [
  { label: '1:1', w: 1, h: 1 },
  { label: '5:4', w: 5, h: 4 },
  { label: '4:3', w: 4, h: 3 },
  { label: '3:2', w: 3, h: 2 },
  { label: '16:10', w: 16, h: 10 },
  { label: '16:9', w: 16, h: 9 },
  { label: '21:9', w: 21, h: 9 },
  { label: '2:1', w: 2, h: 1 },
  { label: '3:1', w: 3, h: 1 },
  { label: '9:16', w: 9, h: 16 },
  { label: '3:4', w: 3, h: 4 },
  { label: '2:3', w: 2, h: 3 },
]

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a))
  let y = Math.abs(Math.round(b))
  while (y) {
    const t = y
    y = x % y
    x = t
  }
  return x || 1
}

function fmt(n: number): string {
  // Whole numbers stay whole; everything else keeps up to 2 decimals without
  // trailing zeros.
  const rounded = Math.round(n * 100) / 100
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

interface Resolved {
  w: number
  h: number
  valid: boolean
}

function resolveDims(wRaw: string, hRaw: string): Resolved {
  const w = parseFloat(wRaw)
  const h = parseFloat(hRaw)
  const valid = Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0
  return { w, h, valid }
}

export function AspectRatioTool() {
  const [wRaw, setWRaw] = useState('1920')
  const [hRaw, setHRaw] = useState('1080')
  const [targetW, setTargetW] = useState('')
  const [targetH, setTargetH] = useState('')
  const [scalePct, setScalePct] = useState('')
  const [boxW, setBoxW] = useState('1280')
  const [boxH, setBoxH] = useState('720')

  const dims = resolveDims(wRaw, hRaw)
  const box = resolveDims(boxW, boxH)

  const ratio = useMemo(() => {
    if (!dims.valid) return null
    const g = gcd(dims.w, dims.h)
    const sw = Math.round(dims.w) / g
    const sh = Math.round(dims.h) / g
    return { sw, sh, decimal: dims.w / dims.h }
  }, [dims])

  const solvedWidth = useMemo(() => {
    if (!dims.valid || targetH.trim() === '') return null
    const th = parseFloat(targetH)
    if (!Number.isFinite(th) || th <= 0) return null
    const exact = (th * dims.w) / dims.h
    return { exact, rounded: Math.round(exact) }
  }, [dims, targetH])

  const solvedHeight = useMemo(() => {
    if (!dims.valid || targetW.trim() === '') return null
    const tw = parseFloat(targetW)
    if (!Number.isFinite(tw) || tw <= 0) return null
    const exact = (tw * dims.h) / dims.w
    return { exact, rounded: Math.round(exact) }
  }, [dims, targetW])

  const scaled = useMemo(() => {
    if (!dims.valid || scalePct.trim() === '') return null
    const pct = parseFloat(scalePct)
    if (!Number.isFinite(pct) || pct <= 0) return null
    return { w: (dims.w * pct) / 100, h: (dims.h * pct) / 100 }
  }, [dims, scalePct])

  const fit = useMemo(() => {
    if (!dims.valid || !box.valid) return null
    const scale = Math.min(box.w / dims.w, box.h / dims.h)
    return {
      contain: { w: dims.w * scale, h: dims.h * scale },
      cover: { w: dims.w * Math.max(box.w / dims.w, box.h / dims.h), h: dims.h * Math.max(box.w / dims.w, box.h / dims.h) },
    }
  }, [dims, box])

  const megapixels = dims.valid ? (dims.w * dims.h) / 1_000_000 : null

  const applyPreset = (w: number, h: number) => {
    setWRaw(String(w))
    setHRaw(String(h))
    setTargetW('')
    setTargetH('')
    setScalePct('')
  }

  const swap = () => {
    setWRaw(hRaw)
    setHRaw(wRaw)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">The dimensions you have</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Pixels, points, inches: the ratio does not care. Simplification uses the GCD, so 1920×1080 comes out 16:9 and 1920×823 comes out as itself.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="w-28">
            <Label htmlFor="ar-w">Width</Label>
            <Input id="ar-w" value={wRaw} onChange={(e) => setWRaw(e.target.value)} inputMode="decimal" className="h-10" data-testid="ar-w" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10 shrink-0"
            onClick={swap}
            aria-label="Swap width and height (rotate the frame)"
            data-testid="ar-swap"
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
          </Button>
          <div className="w-28">
            <Label htmlFor="ar-h">Height</Label>
            <Input id="ar-h" value={hRaw} onChange={(e) => setHRaw(e.target.value)} inputMode="decimal" className="h-10" data-testid="ar-h" />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Common ratios">
            {PRESETS.map((p) => (
              <Button
                key={p.label}
                type="button"
                variant="outline"
                size="sm"
                className={cn(
                  'min-h-[32px] px-2 font-mono text-xs',
                  ratio && Math.abs(ratio.decimal - p.w / p.h) < 1e-9 && 'border-primary text-primary',
                )}
                onClick={() => applyPreset(p.w, p.h)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-lg border bg-muted/30 p-4" data-testid="ar-ratio">
          {ratio ? (
            <div className="flex flex-wrap gap-x-8 gap-y-2">
              <p className="text-sm">
                <span className="text-muted-foreground">Simplified ratio: </span>
                <span className="font-mono font-semibold">{ratio.sw}:{ratio.sh}</span>
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Decimal: </span>
                <span className="font-mono font-semibold">{ratio.decimal.toFixed(4)}</span>
              </p>
              {megapixels !== null && (
                <p className="text-sm">
                  <span className="text-muted-foreground">Area: </span>
                  <span className="font-mono font-semibold">{megapixels.toFixed(2)} MP</span>
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enter a width and height above (both greater than 0) and the ratio lands here.</p>
          )}
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">The resize you want</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Fill one box and the missing side solves itself with the ratio locked. The exact value sits beside the rounded one, so a rounding that matters is visible.
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="ar-tw">Target width</Label>
            <Input id="ar-tw" value={targetW} onChange={(e) => setTargetW(e.target.value)} inputMode="decimal" className="h-10" data-testid="ar-tw" />
            <p className="mt-1.5 min-h-[1rem] text-xs text-muted-foreground" data-testid="ar-out-h">
              {solvedHeight ? <>height: <span className="font-mono font-semibold">{solvedHeight.rounded}</span> px (exact {fmt(solvedHeight.exact)})</> : 'height appears here'}
            </p>
          </div>
          <div>
            <Label htmlFor="ar-th">Target height</Label>
            <Input id="ar-th" value={targetH} onChange={(e) => setTargetH(e.target.value)} inputMode="decimal" className="h-10" data-testid="ar-th" />
            <p className="mt-1.5 min-h-[1rem] text-xs text-muted-foreground" data-testid="ar-out-w">
              {solvedWidth ? <>width: <span className="font-mono font-semibold">{solvedWidth.rounded}</span> px (exact {fmt(solvedWidth.exact)})</> : 'width appears here'}
            </p>
          </div>
          <div>
            <Label htmlFor="ar-scale">Scale percent</Label>
            <Input id="ar-scale" value={scalePct} onChange={(e) => setScalePct(e.target.value)} inputMode="decimal" placeholder="50" className="h-10" data-testid="ar-scale" />
            <p className="mt-1.5 min-h-[1rem] text-xs text-muted-foreground" data-testid="ar-out-scale">
              {scaled ? (
                <>
                  becomes <span className="font-mono font-semibold">{fmt(scaled.w)} × {fmt(scaled.h)}</span>
                </>
              ) : (
                'result appears here'
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Fit inside, or cover a box</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          The designer question: how does this image land inside a fixed box? Contain scales down until it fits and names the letterbox; cover scales up until it fills and names the crop.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="w-28">
            <Label htmlFor="ar-bw">Box width</Label>
            <Input id="ar-bw" value={boxW} onChange={(e) => setBoxW(e.target.value)} inputMode="decimal" className="h-10" data-testid="ar-bw" />
          </div>
          <div className="w-28">
            <Label htmlFor="ar-bh">Box height</Label>
            <Input id="ar-bh" value={boxH} onChange={(e) => setBoxH(e.target.value)} inputMode="decimal" className="h-10" data-testid="ar-bh" />
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2" data-testid="ar-fit">
          {fit ? (
            <>
              <div className="rounded-lg border bg-muted/30 p-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contain (fit whole)</h3>
                <p className="mt-1.5 text-sm">
                  <span className="font-mono font-semibold">{fmt(fit.contain.w)} × {fmt(fit.contain.h)}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Letterbox: {box.w - Math.round(fit.contain.w)} px left and right, or {box.h - Math.round(fit.contain.h)} px top and bottom — whichever pair is not zero.
                </p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cover (fill, crop the rest)</h3>
                <p className="mt-1.5 text-sm">
                  <span className="font-mono font-semibold">{fmt(fit.cover.w)} × {fmt(fit.cover.h)}</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  A centered crop trims {Math.round(fit.cover.w - box.w)} px horizontally, or {Math.round(fit.cover.h - box.h)} px vertically — whichever pair is not zero.
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground sm:col-span-2">Enter the dimensions above and a box, and both answers land here.</p>
          )}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Honest limits: contain and cover use integer comparisons for the letterbox and crop lines, so a fraction of a pixel is reported as 0. And this is deliberately a calculator: when the numbers are settled, the image and video shelves do the actual resizing, on this device, without uploading anything.
        </p>
      </div>

      <PrivacyStrip detail="Arithmetic on numbers you type, rendered in this tab — that is all it does. No file is opened, nothing is stored, nothing is sent." />
    </div>
  )
}
