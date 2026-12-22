'use client'

// Chargeable Weight Calculator: the courier's number, printed honestly.
// Volumetric weight = (L × W × H) ÷ divisor with the divisor named in the
// formula — it is courier policy, not physics, so 5000/6000/4500/7000 and a
// custom field ride as choices. The governing weight is max(actual,
// volumetric), shown both ways, and the half-kilo round-up sits beside the
// exact figure as the convention it is. Plain arithmetic in this tab: no
// library, no network, no localStorage key.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const SAMPLE = { l: 48, w: 40, h: 40, kg: 8, pieces: 3, divisor: 5000 }

type Divisor = '5000' | '6000' | '4500' | '7000' | 'custom'

function kg(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

interface Result {
  volumeCm3: number
  volumeM3: number
  volumetric: number
  governs: 'actual' | 'volumetric'
  perPieceExact: number
  perPieceBilled: number
  shipment: number
  formula: string
}

interface Refusal {
  message: string
}

function compute(
  l: number,
  w: number,
  h: number,
  kgActual: number,
  pieces: number,
  divisor: number,
  roundUp: boolean,
): Result | Refusal {
  if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
    return { message: 'all three dimensions must be positive numbers in centimetres' }
  }
  if (!Number.isFinite(kgActual) || kgActual <= 0) {
    return { message: 'the actual weight must be a positive number in kilograms' }
  }
  if (!Number.isFinite(pieces) || !Number.isInteger(pieces) || pieces < 1) {
    return { message: 'the piece count must be a whole number, one or more' }
  }
  if (!Number.isFinite(divisor) || divisor <= 0) {
    return { message: 'the divisor must be a positive number — it is the one your courier prints' }
  }

  const volumeCm3 = l * w * h
  const volumetric = volumeCm3 / divisor
  const governs = kgActual >= volumetric ? 'actual' : 'volumetric'
  const perPieceExact = Math.max(kgActual, volumetric)
  const perPieceBilled = roundUp ? Math.ceil(perPieceExact * 2) / 2 : perPieceExact
  return {
    volumeCm3,
    volumeM3: volumeCm3 / 1_000_000,
    volumetric,
    governs,
    perPieceExact,
    perPieceBilled,
    shipment: perPieceBilled * pieces,
    formula: `(${l} × ${w} × ${h}) ÷ ${divisor} = ${kg(volumetric)} kg`,
  }
}

export function ChargeableWeightTool() {
  const [l, setL] = useState('')
  const [w, setW] = useState('')
  const [h, setH] = useState('')
  const [kgText, setKgText] = useState('')
  const [pieces, setPieces] = useState('1')
  const [divisorMode, setDivisorMode] = useState<Divisor>('5000')
  const [customDivisor, setCustomDivisor] = useState('')
  const [roundUp, setRoundUp] = useState(true)

  const filled = l.trim() !== '' && w.trim() !== '' && h.trim() !== '' && kgText.trim() !== ''

  const result = useMemo<Result | Refusal | null>(() => {
    if (!filled) return null
    const divisor = divisorMode === 'custom' ? Number.parseFloat(customDivisor) : Number.parseFloat(divisorMode)
    return compute(
      Number.parseFloat(l),
      Number.parseFloat(w),
      Number.parseFloat(h),
      Number.parseFloat(kgText),
      Number.parseFloat(pieces) || 1,
      divisor,
      roundUp,
    )
  }, [filled, l, w, h, kgText, pieces, divisorMode, customDivisor, roundUp])

  const refused = result !== null && 'message' in result
  const table = result !== null && !('message' in result) ? result : null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setL(String(SAMPLE.l))
            setW(String(SAMPLE.w))
            setH(String(SAMPLE.h))
            setKgText(String(SAMPLE.kg))
            setPieces(String(SAMPLE.pieces))
            setDivisorMode('5000')
          }}
        >
          Fill a sample box
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cw-l">Length (cm)</Label>
          <Input id="cw-l" inputMode="decimal" value={l} onChange={(e) => setL(e.target.value)} placeholder="48" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cw-w">Width (cm)</Label>
          <Input id="cw-w" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} placeholder="40" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cw-h">Height (cm)</Label>
          <Input id="cw-h" inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} placeholder="40" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cw-kg">Actual weight per piece (kg)</Label>
          <Input id="cw-kg" inputMode="decimal" value={kgText} onChange={(e) => setKgText(e.target.value)} placeholder="8" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cw-pieces">Pieces in the shipment</Label>
          <Input id="cw-pieces" inputMode="numeric" value={pieces} onChange={(e) => setPieces(e.target.value)} placeholder="1" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cw-divisor">The divisor your courier prints</Label>
          <select
            id="cw-divisor"
            value={divisorMode}
            onChange={(e) => setDivisorMode(e.target.value as Divisor)}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            aria-label="Divisor"
          >
            <option value="5000">5000 — the widely used default</option>
            <option value="6000">6000 — the other one you meet constantly</option>
            <option value="4500">4500 — some express services</option>
            <option value="7000">7000 — some economy services</option>
            <option value="custom">Custom — whatever your carrier printed</option>
          </select>
          {divisorMode === 'custom' && (
            <Input
              id="cw-divisor-custom"
              inputMode="decimal"
              value={customDivisor}
              onChange={(e) => setCustomDivisor(e.target.value)}
              placeholder="e.g. 4000"
              className="mt-1.5"
            />
          )}
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={roundUp}
          onChange={(e) => setRoundUp(e.target.checked)}
          className="h-4 w-4 accent-[var(--primary)]"
        />
        Round the chargeable weight up to the next half-kilo (the convention most couriers bill on)
      </label>

      {refused && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          {'message' in result ? result.message : ''}
        </p>
      )}

      {table && (
        <div className="space-y-3" aria-live="polite">
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="cw-summary">
            <p className="text-xs font-medium text-muted-foreground">The formula, printed so the number is checkable</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{table.formula}</p>
            <p className="mt-2 font-display text-lg font-semibold tracking-[-0.02em]">
              {table.governs === 'volumetric' ? 'the space governs' : 'the actual weight governs'} · {kg(table.perPieceBilled)} kg per piece billed
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              volumetric {kg(table.volumetric)} kg vs actual {kg(Number.parseFloat(kgText) || 0)} kg — a box of feathers and a box
              of books with these dimensions land differently, and this is which one you are shipping
            </p>
            {roundUp && Math.abs(table.perPieceBilled - table.perPieceExact) > 1e-9 && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                exact chargeable weight {kg(table.perPieceExact)} kg, rounded up to {kg(table.perPieceBilled)} kg on the half-kilo
                convention — the rounding is shown, not hidden
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">Per piece and shipment</p>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex items-baseline justify-between border-t pt-1.5 first:border-t-0 first:pt-0">
                <dt className="text-xs text-muted-foreground">Volume per piece</dt>
                <dd className="tabular-nums">
                  {table.volumeCm3.toLocaleString('en-IN')} cm³ · {table.volumeM3.toFixed(4)} m³
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t pt-1.5">
                <dt className="text-xs text-muted-foreground">Chargeable weight per piece (exact)</dt>
                <dd className="tabular-nums">{kg(table.perPieceExact)} kg</dd>
              </div>
              <div className="flex items-baseline justify-between border-t pt-1.5">
                <dt className="text-xs text-muted-foreground">Chargeable weight per piece (billed figure)</dt>
                <dd className="font-medium tabular-nums">{kg(table.perPieceBilled)} kg</dd>
              </div>
              <div className="flex items-baseline justify-between border-t pt-1.5">
                <dt className="text-xs text-muted-foreground">Shipment total ({Number.parseFloat(pieces) || 1} pieces)</dt>
                <dd className="font-semibold tabular-nums">{kg(table.shipment)} kg</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {!filled && !refused && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          enter the piece dimensions in centimetres and the actual weight in kilograms, and the volumetric figure, the governing
          weight and the shipment total fill in with their arithmetic
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: the divisor is courier policy, not a law of physics — 5000 and 6000 both circulate,
        some services use 4500 or 7000, and your courier&apos;s own table always wins over any default. This page takes
        centimetres and kilograms, and it does not score fuel surcharges, zone rates or minimums; it computes the weight a
        courier bills on, which is the number every other charge multiplies.
      </p>

      <PrivacyStrip detail="The result is multiplication, division and a max — plain arithmetic computed per keystroke in this tab, with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the inputs and the totals." />
    </div>
  )
}
