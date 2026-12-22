'use client'

// Tire Size Calculator: a sidewall code is convention-encoded geometry, so
// the decode prints its formulas — sidewall = width × aspect ÷ 100, diameter
// = rim × 25.4 + two sidewalls — and the stock-versus-candidate comparison
// ends in the speedometer error, printed as a number rather than a shrug.
// The ±3% guidance is labeled as the rule of thumb it is; load index, speed
// rating and rim width are separate stamps this page deliberately does not
// score. Plain arithmetic in this tab: no library, no network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const SAMPLE = { stock: '205/55R16', candidate: '215/50R17', speed: '100' }

interface TireSize {
  width: number
  aspect: number
  rim: number
  sidewall: number
  diameter: number
  circumference: number
  revsPerKm: number
}

interface Decode {
  size: TireSize
  notes: string[]
}

interface Refusal {
  message: string
}

function decode(raw: string): Decode | Refusal {
  let cleaned = raw.trim().toUpperCase()
  if (cleaned === '') return { message: 'type a size in the width/aspect/rim form — 205/55R16' }
  const notes: string[] = []
  if (/^[PLT]/.test(cleaned) && /^(P|LT)/.test(cleaned)) {
    notes.push(`the ${cleaned.slice(0, cleaned.startsWith('LT') ? 2 : 1)} prefix was read and set aside`)
    cleaned = cleaned.replace(/^(P|LT)/, '')
  }
  const m = cleaned.match(/^(\d{3})\s*\/\s*(\d{2})\s*(?:R|-)?\s*(\d{2}(?:\.\d)?)\s*(.*)$/)
  if (!m) {
    return {
      message:
        'that is not a sidewall size this page can read — the form is width/aspect/rim, like 205/55R16 (the P or LT prefix is tolerated, the R may be omitted)',
    }
  }
  const width = Number.parseInt(m[1], 10)
  const aspect = Number.parseInt(m[2], 10)
  const rim = Number.parseFloat(m[3])
  const suffix = (m[4] ?? '').trim()
  if (suffix !== '') {
    if (!/^\d{0,3}[A-Z]{0,2}\d?$/.test(suffix)) {
      return { message: `the part after the rim code ("${suffix}") is not a load index or speed rating this page can set aside — keep the size to width/aspect/rim` }
    }
    notes.push(`the "${suffix}" after the rim is a load index and/or speed rating — a separate stamp this page does not score`)
  }
  const sidewall = (width * aspect) / 100
  const diameter = rim * 25.4 + 2 * sidewall
  const circumference = Math.PI * diameter
  return {
    size: {
      width,
      aspect,
      rim,
      sidewall,
      diameter,
      circumference,
      revsPerKm: 1_000_000 / circumference,
    },
    notes,
  }
}

function mm(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

export function TireSizeTool() {
  const [stock, setStock] = useState('')
  const [candidate, setCandidate] = useState('')
  const [speed, setSpeed] = useState(SAMPLE.speed)

  const stockFilled = stock.trim() !== ''
  const bothFilled = stockFilled && candidate.trim() !== ''

  const stockDecode = useMemo<Decode | Refusal | null>(() => (stockFilled ? decode(stock) : null), [stock, stockFilled])
  const candidateDecode = useMemo<Decode | Refusal | null>(
    () => (candidate.trim() !== '' ? decode(candidate) : null),
    [candidate],
  )

  const comparison = useMemo(() => {
    if (stockDecode === null || candidateDecode === null) return null
    if ('message' in stockDecode || 'message' in candidateDecode) return null
    const a = stockDecode.size
    const b = candidateDecode.size
    const deltaMm = b.diameter - a.diameter
    const deltaPct = (deltaMm / a.diameter) * 100
    const indicated = Number.parseFloat(speed)
    const trueSpeed = Number.isFinite(indicated) && indicated > 0 ? (indicated * b.circumference) / a.circumference : null
    const errorKmh = trueSpeed !== null ? trueSpeed - indicated : null
    return { a, b, deltaMm, deltaPct, trueSpeed, errorKmh, withinThree: Math.abs(deltaPct) <= 3 }
  }, [stockDecode, candidateDecode, speed])

  function decodePanel(label: string, raw: string, result: Decode | Refusal | null, testid: string) {
    return (
      <div className="rounded-xl border bg-card p-4" data-testid={testid}>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        {result === null && <p className="mt-2 text-sm text-muted-foreground">waiting for a size</p>}
        {result !== null && 'message' in result && (
          <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
            {result.message}
          </p>
        )}
        {result !== null && 'size' in result && (
          <>
            <p className="mt-1 font-mono text-lg font-semibold">{raw.trim().toUpperCase()}</p>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex items-baseline justify-between border-t pt-1.5 first:border-t-0 first:pt-0">
                <dt className="text-xs text-muted-foreground">Sidewall height — width × aspect ÷ 100</dt>
                <dd className="tabular-nums">{mm(result.size.sidewall)} mm</dd>
              </div>
              <div className="flex items-baseline justify-between border-t pt-1.5">
                <dt className="text-xs text-muted-foreground">Overall diameter — rim × 25.4 + 2 × sidewall</dt>
                <dd className="tabular-nums">
                  {mm(result.size.diameter)} mm · {(result.size.diameter / 25.4).toFixed(2)} in
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t pt-1.5">
                <dt className="text-xs text-muted-foreground">Circumference — π × diameter</dt>
                <dd className="tabular-nums">{mm(result.size.circumference)} mm</dd>
              </div>
              <div className="flex items-baseline justify-between border-t pt-1.5">
                <dt className="text-xs text-muted-foreground">Revolutions per kilometre</dt>
                <dd className="tabular-nums">{result.size.revsPerKm.toFixed(2)}</dd>
              </div>
            </dl>
            {result.notes.map((n, i) => (
              <p key={i} className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {n}
              </p>
            ))}
          </>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setStock(SAMPLE.stock)
            setCandidate(SAMPLE.candidate)
            setSpeed(SAMPLE.speed)
          }}
        >
          Fill a sample pair
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tire-stock">Stock size (the tire the vehicle wears now)</Label>
          <Input id="tire-stock" value={stock} onChange={(e) => setStock(e.target.value)} placeholder="205/55R16" className="font-mono" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tire-candidate">Candidate size (the one you are considering)</Label>
          <Input id="tire-candidate" value={candidate} onChange={(e) => setCandidate(e.target.value)} placeholder="215/50R17" className="font-mono" />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="tire-speed">Speed to read the speedometer error at (km/h)</Label>
          <Input id="tire-speed" inputMode="decimal" value={speed} onChange={(e) => setSpeed(e.target.value)} className="w-28" />
        </div>
      </div>

      {(stockFilled || candidate.trim() !== '') && (
        <div className="grid gap-3 lg:grid-cols-2">
          {decodePanel('The stock size, decoded', stock, stockDecode, 'tire-decode-stock')}
          {decodePanel('The candidate, decoded', candidate, candidateDecode, 'tire-decode-candidate')}
        </div>
      )}

      {comparison && (
        <div
          className={`rounded-xl border p-4 ${
            comparison.withinThree ? 'border-primary/40 bg-primary/5' : 'border-amber-500/40 bg-amber-500/5'
          }`}
          data-testid="tire-compare"
          aria-live="polite"
        >
          <p className="text-xs font-medium text-muted-foreground">Stock versus candidate — the numbers a fitter would quote</p>
          <p className="mt-2 font-display text-lg font-semibold tracking-[-0.02em]">
            diameter {comparison.deltaMm >= 0 ? '+' : '−'}
            {mm(Math.abs(comparison.deltaMm))} mm ({comparison.deltaPct >= 0 ? '+' : '−'}
            {Math.abs(comparison.deltaPct).toFixed(2)}%)
          </p>
          {comparison.trueSpeed !== null && comparison.errorKmh !== null && (
            <p className="mt-1 text-sm">
              at {speed} km/h indicated, the true speed is {comparison.trueSpeed.toFixed(1)} km/h — the speedometer{' '}
              {comparison.errorKmh >= 0 ? 'under-reads' : 'over-reads'} by{' '}
              <span className="font-semibold tabular-nums">{Math.abs(comparison.errorKmh).toFixed(1)} km/h</span> ({Math.abs(comparison.deltaPct).toFixed(2)}%)
            </p>
          )}
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {comparison.withinThree
              ? 'inside the ±3% difference drivers use as a rule of thumb — a rule of thumb, not law'
              : 'outside the ±3% rule of thumb — the kind of change that wants the manual and a fitter, not just arithmetic'}
          </p>
        </div>
      )}

      {!bothFilled && stockDecode !== null && 'message' in stockDecode && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          {stockDecode.message}
        </p>
      )}

      {!stockFilled && candidate.trim() === '' && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          type the stock size and the candidate — straight off the sidewall, 205/55R16 style — and both decode with their
          formulas, then the comparison lands
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: a sidewall code is a convention-encoded geometry — width, profile and rim decode
        exactly, but the load index, the speed rating and the rim width are separate stamps this page does not score, and the
        clearance around the wheel arch is a real-world check no formula settles. Your vehicle&apos;s manual and local rules win
        over any percentage this page prints.
      </p>

      <PrivacyStrip detail="The decode is multiplication and one π — plain arithmetic computed per keystroke in this tab, with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears both sizes and the comparison." />
    </div>
  )
}
