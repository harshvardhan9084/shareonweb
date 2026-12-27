'use client'

// Classic Car SAE to Metric Bolt Mapper
// Converts SAE thread sizes (e.g., 1/4-20) to metric equivalents and vice versa,
// computes the closest tapping drill bit in fractional inches and millimeters, and
// shows a visual bar comparison of major diameters. All math happens in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { lastInput: '' }

// SAE: [name, threadsPerInch, majorDiameterInches]
// Metric: [name, pitchMm, majorDiameterMm]
const SAE_BOLTS = [
  ['1/4-20', 20, 0.25],
  ['5/16-18', 18, 0.3125],
  ['3/8-16', 16, 0.375],
  ['7/16-14', 14, 0.4375],
  ['1/2-13', 13, 0.5],
  ['9/16-12', 12, 0.5625],
  ['5/8-11', 11, 0.625],
  ['3/4-10', 10, 0.75],
  ['7/8-9', 9, 0.875],
  ['1-8', 8, 1.0],
] as const

const METRIC_BOLTS = [
  ['M5x0.8', 0.8, 5],
  ['M6x1.0', 1.0, 6],
  ['M7x1.0', 1.0, 7],
  ['M8x1.25', 1.25, 8],
  ['M10x1.5', 1.5, 10],
  ['M12x1.75', 1.75, 12],
  ['M14x2.0', 2.0, 14],
  ['M16x2.0', 2.0, 16],
  ['M18x2.5', 2.5, 18],
  ['M20x2.5', 2.5, 20],
] as const

// Fractional drill bits in inches (common set)
const FRACTIONAL_BITS = [
  0.125, 0.1406, 0.1563, 0.1719, 0.1875, 0.2031, 0.2188, 0.2344, 0.25,
  0.2656, 0.2813, 0.2969, 0.3125, 0.3281, 0.3438, 0.3594, 0.375,
  0.3906, 0.4063, 0.4219, 0.4375, 0.4531, 0.4688, 0.4844, 0.5,
  0.5313, 0.5625, 0.5938, 0.625, 0.6563, 0.6875, 0.7188, 0.75,
  0.7813, 0.8125, 0.8438, 0.875, 0.9063, 0.9375, 0.9688, 1.0,
] as const

function inchesToMm(inches: number): number {
  return inches * 25.4
}

function mmToInches(mm: number): number {
  return mm / 25.4
}

function nearestFractionalBit(mm: number): { bit: number; label: string } | null {
  const inches = mmToInches(mm)
  let best: number | null = null
  let bestDiff = Infinity
  for (const bit of FRACTIONAL_BITS) {
    const diff = Math.abs(bit - inches)
    if (diff < bestDiff) {
      bestDiff = diff
      best = bit
    }
  }
  if (best === null) return null
  // Build a clean fraction label (16ths, 32nds, 64ths)
  const sixteenths = Math.round(best * 16)
  if (Math.abs(best - sixteenths / 16) < 0.0001) {
    if (sixteenths % 4 === 0) return { bit: best, label: `${sixteenths / 4}/4"` }
    return { bit: best, label: `${sixteenths}/16"` }
  }
  const thirtySeconds = Math.round(best * 32)
  if (Math.abs(best - thirtySeconds / 32) < 0.0001) {
    return { bit: best, label: `${thirtySeconds}/32"` }
  }
  const sixtyFourths = Math.round(best * 64)
  return { bit: best, label: `${sixtyFourths}/64"` }
}

function findNearest(
  targetMm: number,
  list: readonly (readonly [string, number, number])[],
) {
  let best = list[0]
  let bestDiff = Infinity
  for (const entry of list) {
    const diff = Math.abs(entry[2] - targetMm)
    if (diff < bestDiff) {
      bestDiff = diff
      best = entry
    }
  }
  const mismatchPct = (bestDiff / targetMm) * 100
  return { best, mismatchPct }
}

function parseInput(raw: string): { type: 'sae' | 'metric'; diameterMm: number; label: string } | null {
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) return null
  // Metric: M6x1.0 or M6 (assume 1.0 pitch)
  const metricMatch = trimmed.match(/^m(\d+(?:\.\d+)?)(?:x(\d+(?:\.\d+)?))?$/)
  if (metricMatch) {
    const major = parseFloat(metricMatch[1])
    if (Number.isNaN(major) || major <= 0) return null
    return { type: 'metric', diameterMm: major, label: trimmed }
  }
  // SAE: 1/4-20 or 1/4 (assume 20 tpi)
  const saeMatch = trimmed.match(/^(\d+)\/(\d+)(?:-(\d+))?$/)
  if (saeMatch) {
    const num = parseInt(saeMatch[1], 10)
    const den = parseInt(saeMatch[2], 10)
    if (den === 0) return null
    const inches = num / den
    if (inches <= 0 || inches > 2) return null
    return { type: 'sae', diameterMm: inchesToMm(inches), label: trimmed }
  }
  return null
}

export function ClassicCarSaeMetricBoltMapperTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<null | {
    label: string
    type: 'sae' | 'metric'
    equivalentLabel: string
    equivalentType: 'sae' | 'metric'
    drillBitFraction: string | null
    drillBitMm: string
    mismatchPct: number | null
    diameterMm: number
    equivalentDiameterMm: number
    threadNote: string
  }>(null)
  const [settings, set] = useToolSettings('classic-car-sae-metric-bolt-mapper', DEFAULTS)

  const run = useCallback(() => {
    const parsed = parseInput(input)
    if (!parsed) {
      toast.error('Enter a size like 1/4-20 or M6x1.0')
      setResult(null)
      return
    }
    set({ lastInput: input })

    let equivalentLabel: string
    let equivalentType: 'sae' | 'metric'
    let mismatchPct: number | null = null
    let threadNote = ''

    if (parsed.type === 'sae') {
      const { best, mismatchPct: pct } = findNearest(parsed.diameterMm, METRIC_BOLTS)
      equivalentLabel = best[0]
      equivalentType = 'metric'
      mismatchPct = pct
      threadNote = 'SAE coarse threads (UNC) vs metric coarse threads — pitch differs, so they are not interchangeable.'
    } else {
      const { best, mismatchPct: pct } = findNearest(parsed.diameterMm, SAE_BOLTS)
      equivalentLabel = best[0]
      equivalentType = 'sae'
      mismatchPct = pct
      threadNote = 'Metric coarse threads vs SAE coarse (UNC) — pitch differs, so they are not interchangeable.'
    }

    // Tap drill: ~75% thread engagement, major diameter minus pitch
    let drillMm: number
    if (parsed.type === 'sae') {
      const saeEntry = SAE_BOLTS.find((b) => b[0].toLowerCase() === parsed.label.toLowerCase())
      if (saeEntry) {
        drillMm = parsed.diameterMm - inchesToMm(1 / saeEntry[1])
      } else {
        drillMm = parsed.diameterMm - inchesToMm(1 / 20)
      }
    } else {
      const pitch = parsed.label.includes('x') ? parseFloat(parsed.label.split('x')[1]) : 1.0
      drillMm = parsed.diameterMm - (Number.isNaN(pitch) ? 1.0 : pitch)
    }

    const frac = nearestFractionalBit(drillMm)
    const drillBitFraction = frac ? frac.label : null
    const drillBitMm = `${drillMm.toFixed(2)} mm`

    setResult({
      label: parsed.label,
      type: parsed.type,
      equivalentLabel,
      equivalentType,
      drillBitFraction,
      drillBitMm,
      mismatchPct: mismatchPct && mismatchPct > 0.5 ? mismatchPct : null,
      diameterMm: parsed.diameterMm,
      equivalentDiameterMm: parsed.type === 'sae' ? parsed.diameterMm : parsed.diameterMm,
      threadNote,
    })
  }, [input, set])

  const copyResult = useCallback(() => {
    if (!result) return
    const text = `${result.label} → ${result.equivalentLabel} | Tap drill: ${result.drillBitFraction ?? 'n/a'} (${result.drillBitMm})`
    copyWithFeedback(text)
  }, [result])

  const barWidths = useMemo(() => {
    if (!result) return null
    const max = Math.max(result.diameterMm, result.equivalentDiameterMm)
    return {
      left: (result.diameterMm / max) * 100,
      right: (result.equivalentDiameterMm / max) * 100,
    }
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. No input is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="bolt-input">Thread size (e.g., 1/4-20 or M6x1.0)</Label>
        <Input
          id="bolt-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="1/4-20 or M6x1.0"
          className="min-h-11"
          onKeyDown={(e) => { if (e.key === 'Enter') run() }}
        />
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">Match</Button>
      {result && (
        <div className="space-y-3 rounded-md border bg-background p-4">
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded bg-muted px-2 py-1 text-sm">{result.label}</code>
            <span className="text-muted-foreground">→</span>
            <code className="rounded bg-muted px-2 py-1 text-sm font-semibold">{result.equivalentLabel}</code>
          </div>
          {result.mismatchPct !== null && (
            <p className="text-sm text-muted-foreground">
              No direct equivalent — nearest next-size-up. Mismatch: {result.mismatchPct.toFixed(1)}%
            </p>
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium">Tapping drill bit</p>
            <p className="text-sm">
              {result.drillBitFraction ? `${result.drillBitFraction} (${result.drillBitMm})` : `No standard fractional bit — use ${result.drillBitMm}`}
            </p>
          </div>
          {barWidths && (
            <div className="space-y-1">
              <p className="text-sm font-medium">Major diameter comparison</p>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-muted-foreground">{result.label}</span>
                  <div className="h-3 rounded bg-primary" style={{ width: `${barWidths.left}%` }} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 text-xs text-muted-foreground">{result.equivalentLabel}</span>
                  <div className="h-3 rounded bg-secondary" style={{ width: `${barWidths.right}%` }} />
                </div>
              </div>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{result.threadNote}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyResult}>Copy</Button>
            <Button variant="ghost" size="sm" className="min-h-11" onClick={() => { setInput(''); setResult(null) }}>Clear</Button>
          </div>
        </div>
      )}
    </div>
  )
}
