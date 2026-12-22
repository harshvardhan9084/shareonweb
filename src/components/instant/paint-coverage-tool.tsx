'use client'

// Paint Coverage Calculator: rectangles, subtraction and division, with every
// step printed. Walls = 2 × (L + W) × H, doors and windows subtract at areas
// the page states rather than guesses, coats multiply, coverage converts
// area into litres with the tin's figure declared the winner over any
// default, and the can mix is named with its over-purchase. Plain arithmetic
// in this tab: no library, no network, no localStorage key.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const SAMPLE = { l: 4, w: 3, h: 2.6, doors: 1, windows: 2, coats: 2, coverage: 10, waste: 10 }

// The per-unit opening areas the page states rather than guesses.
const DOOR_AREA = 1.8 // 2.0 m × 0.9 m
const WINDOW_AREA = 1.44 // 1.2 m × 1.2 m
const CAN_SIZES = [10, 4, 1]

function litres(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

interface Mix {
  tins: Array<{ size: number; count: number }>
  bought: number
  over: number
}

function canMix(needed: number): Mix {
  let remaining = needed
  const tins: Array<{ size: number; count: number }> = []
  for (const size of CAN_SIZES) {
    const count = Math.floor(remaining / size)
    if (count > 0) {
      tins.push({ size, count })
      remaining -= count * size
    }
  }
  if (remaining > 1e-9) {
    const last = tins[tins.length - 1]
    if (last && last.size === 1) last.count += 1
    else tins.push({ size: 1, count: 1 })
  }
  const bought = tins.reduce((sum, t) => sum + t.size * t.count, 0)
  return { tins, bought, over: bought - needed }
}

interface Result {
  walls: number
  openings: number
  net: number
  paintable: number
  litres: number
  mix: Mix
  formula: string
}

interface Refusal {
  message: string
}

function compute(
  l: number,
  w: number,
  h: number,
  doors: number,
  windows: number,
  coats: number,
  coverage: number,
  waste: number,
  ceiling: boolean,
): Result | Refusal {
  if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
    return { message: 'the room dimensions must all be positive numbers in metres' }
  }
  if (!Number.isFinite(doors) || !Number.isInteger(doors) || doors < 0 || !Number.isFinite(windows) || !Number.isInteger(windows) || windows < 0) {
    return { message: 'door and window counts must be whole numbers, zero or more' }
  }
  if (!Number.isFinite(coats) || !Number.isInteger(coats) || coats < 1) {
    return { message: 'the coat count must be a whole number, one or more' }
  }
  if (!Number.isFinite(coverage) || coverage <= 0) {
    return { message: 'the coverage must be a positive number of square metres per litre' }
  }
  if (!Number.isFinite(waste) || waste < 0) {
    return { message: 'the wastage margin cannot be negative' }
  }

  const walls = 2 * (l + w) * h
  const openings = doors * DOOR_AREA + windows * WINDOW_AREA
  const net = walls - openings + (ceiling ? l * w : 0)
  if (net <= 0) {
    return { message: 'the doors and windows subtract to more than the wall area — check the counts or the dimensions' }
  }
  const paintable = net * coats
  const litresNeeded = (paintable / coverage) * (1 + waste / 100)
  return {
    walls,
    openings,
    net,
    paintable,
    litres: litresNeeded,
    mix: canMix(litresNeeded),
    formula: `2 × (${l} + ${w}) × ${h} = ${litres(walls)} m² walls, minus ${litres(openings)} m² openings${
      ceiling ? `, plus ${litres(l * w)} m² ceiling` : ''
    }`,
  }
}

export function PaintCoverageTool() {
  const [l, setL] = useState('')
  const [w, setW] = useState('')
  const [h, setH] = useState('')
  const [doors, setDoors] = useState('1')
  const [windows, setWindows] = useState('2')
  const [ceiling, setCeiling] = useState(false)
  const [coats, setCoats] = useState('2')
  const [coverage, setCoverage] = useState(String(SAMPLE.coverage))
  const [waste, setWaste] = useState(String(SAMPLE.waste))

  const filled = l.trim() !== '' && w.trim() !== '' && h.trim() !== ''

  const result = useMemo<Result | Refusal | null>(() => {
    if (!filled) return null
    return compute(
      Number.parseFloat(l),
      Number.parseFloat(w),
      Number.parseFloat(h),
      Number.parseFloat(doors) || 0,
      Number.parseFloat(windows) || 0,
      Number.parseFloat(coats) || 1,
      Number.parseFloat(coverage),
      Number.parseFloat(waste) || 0,
      ceiling,
    )
  }, [filled, l, w, h, doors, windows, coats, coverage, waste, ceiling])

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
            setDoors(String(SAMPLE.doors))
            setWindows(String(SAMPLE.windows))
            setCoats(String(SAMPLE.coats))
            setCoverage(String(SAMPLE.coverage))
            setWaste(String(SAMPLE.waste))
            setCeiling(false)
          }}
        >
          Fill a sample room
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="paint-l">Room length (m)</Label>
          <Input id="paint-l" inputMode="decimal" value={l} onChange={(e) => setL(e.target.value)} placeholder="4" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-w">Room width (m)</Label>
          <Input id="paint-w" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} placeholder="3" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-h">Wall height (m)</Label>
          <Input id="paint-h" inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} placeholder="2.6" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-doors">Doors (2.0 × 0.9 m each = 1.8 m²)</Label>
          <Input id="paint-doors" inputMode="numeric" value={doors} onChange={(e) => setDoors(e.target.value)} placeholder="1" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-windows">Windows (1.2 × 1.2 m each = 1.44 m²)</Label>
          <Input id="paint-windows" inputMode="numeric" value={windows} onChange={(e) => setWindows(e.target.value)} placeholder="2" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-coats">Coats (a second coat doubles the job)</Label>
          <Input id="paint-coats" inputMode="numeric" value={coats} onChange={(e) => setCoats(e.target.value)} placeholder="2" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-coverage">Coverage per litre (m²/L — the tin&apos;s figure wins)</Label>
          <Input id="paint-coverage" inputMode="decimal" value={coverage} onChange={(e) => setCoverage(e.target.value)} />
          <p className="text-xs text-muted-foreground">10 m²/L is a common emulsion default, not a fact about your paint</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paint-waste">Wastage margin (%)</Label>
          <Input id="paint-waste" inputMode="decimal" value={waste} onChange={(e) => setWaste(e.target.value)} />
          <p className="text-xs text-muted-foreground">10% covers the tray, the roller drag and the spill every real job has</p>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={ceiling}
          onChange={(e) => setCeiling(e.target.checked)}
          className="h-4 w-4 accent-[var(--primary)]"
        />
        Paint the ceiling too (adds length × width)
      </label>

      {refused && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          {'message' in result ? result.message : ''}
        </p>
      )}

      {table && (
        <div className="space-y-3" aria-live="polite">
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="paint-summary">
            <p className="text-xs font-medium text-muted-foreground">The arithmetic, printed so every step is checkable</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{table.formula}</p>
            <p className="mt-2 font-display text-lg font-semibold tracking-[-0.02em]">
              {litres(table.litres)} litres of paint · net area {litres(table.net)} m² × {Number.parseFloat(coats) || 1}{' '}
              coat{Number.parseInt(coats, 10) === 1 ? '' : 's'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              paintable area {litres(table.paintable)} m², ÷ {coverage} m²/L, × (1 + {waste}% wastage) = {litres(table.litres)} L
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">The can mix — paint is bought in tins, not millilitres</p>
            <p className="mt-2 text-sm" data-testid="paint-mix">
              {table.mix.tins
                .map((t) => `${t.count} × ${t.size} L`)
                .join(' + ')}{' '}
              = {litres(table.mix.bought)} L bought
            </p>
            {table.mix.over > 1e-9 && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {litres(table.mix.over)} L more than the {litres(table.litres)} L needed — the smallest-over purchase is named as
                such, because nobody stocks your exact decimal
              </p>
            )}
          </div>
        </div>
      )}

      {!filled && !refused && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          measure the room — length, width, wall height — count the doors and windows, and the litres and the can mix fill in
          with their arithmetic
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: this is the arithmetic of a rectangular room, not a quote. Real coverage depends on
        the paint, the surface, the roller and whether you are changing colour — the figure on the tin wins over any default —
        and primers, textures, accent walls and curved surfaces are real jobs this rectangle does not see.
      </p>

      <PrivacyStrip detail="The result is rectangles, subtraction and division — plain arithmetic computed per keystroke in this tab, with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the room." />
    </div>
  )
}
