'use client'

// Running pace calculator: one recent run (distance + time) becomes pace per
// km and per mile, speed in both units, a splits table over the race
// distance, and race-time predictions by Riegel's formula — T2 = T1 ×
// (D2/D1)^1.06, the standard exponent from Peter Riegel's 1977 Runner's
// World article. The predictions assume comparable training between the two
// distances, which the page says honestly: a 25-minute 5K does not
// automatically make a 4-hour marathoner.

import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const MI_IN_KM = 1.609344
const MARATHON_KM = 42.195

// The panel persists under sow-pace-settings-v1: the distance, its unit, the
// clock fields and the pinned race-split table choice — a reopened tool
// recomputes the same run. Running numbers are not secrets; Clear all
// restores these defaults. (No stored persistence existed before this — the
// earlier hydration work here was SSR-neutral first paint only.)
const DEFAULTS = {
  distance: '5',
  unit: 'km' as 'km' | 'mi',
  hh: '0',
  mm: '25',
  ss: '0',
  racePick: null as number | null,
}

function num(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : NaN
}

/** Seconds -> "h:mm:ss" above an hour, "mm:ss" below. */
function fmtClock(secs: number): string {
  const s = Math.round(secs)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
  return `${m}:${String(ss).padStart(2, '0')}`
}

/** Seconds-per-interval -> "m:ss" pace string. */
function fmtPace(secs: number): string {
  const s = Math.round(secs)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface Race {
  label: string
  km: number
}

const RACES: Race[] = [
  { label: '5K', km: 5 },
  { label: '10K', km: 10 },
  { label: 'Half marathon', km: 21.0975 },
  { label: 'Marathon', km: MARATHON_KM },
]

export function PaceTool() {
  const [settings, set] = useToolSettings('pace', DEFAULTS)
  const { distance, unit, hh, mm, ss, racePick } = settings

  const d = num(distance)
  const h = num(hh) || 0
  const m = num(mm) || 0
  const s = num(ss) || 0
  const totalSecs = h * 3600 + m * 60 + s

  const km = d * (unit === 'mi' ? MI_IN_KM : 1)
  const valid = Number.isFinite(d) && d > 0 && Number.isFinite(totalSecs) && totalSecs > 0

  const secPerKm = valid ? totalSecs / km : 0
  const secPerMi = secPerKm * MI_IN_KM
  const kmh = valid ? 3600 / secPerKm : 0
  const mph = kmh / MI_IN_KM

  // Splits over the run's own distance: full units plus the remainder.
  const splits: Array<{ label: string; at: number }> = []
  if (valid) {
    const stepKm = unit === 'km' ? 1 : MI_IN_KM
    const count = Math.floor(km / stepKm + 1e-9)
    for (let i = 1; i <= count; i++) {
      splits.push({ label: `${unit === 'km' ? i : i} ${unit === 'km' ? 'km' : 'mi'}`, at: secPerKm * i * stepKm })
    }
    const rem = km - count * stepKm
    if (rem > 1e-6 && rem > stepKm / 20) {
      const remLabel = unit === 'km' ? `${rem.toFixed(rem < 1 ? 2 : 1)} km` : `${(rem / MI_IN_KM).toFixed(2)} mi`
      splits.push({ label: remLabel, at: totalSecs })
    }
  }

  // Riegel: T2 = T1 × (D2/D1)^1.06 — the exponent assumes race-effort
  // performances over comparable training; it is a projection, not a promise.
  const predictions = RACES.map((r) => ({
    ...r,
    secs: valid ? totalSecs * Math.pow(r.km / km, 1.06) : NaN,
  }))

  // ---- race split table: kilometre-by-kilometre at the entered pace
  // null = follow the race nearest to the entered distance; a click pins one
  // (the pin persists as part of the tool's split-table preferences)
  let nearestRace = 0
  let nearestDiff = Number.POSITIVE_INFINITY
  RACES.forEach((r, i) => {
    const diff = Math.abs(r.km - km)
    if (diff < nearestDiff) {
      nearestDiff = diff
      nearestRace = i
    }
  })
  const raceIdx = racePick ?? nearestRace
  const race = RACES[raceIdx]
  const raceSecs = valid ? race.km * secPerKm : 0
  const raceKmLabel = Number.isInteger(race.km) ? String(race.km) : race.km.toFixed(1)

  const raceSplitRows: Array<{ label: string; at: number }> = []
  if (valid) {
    const full = Math.floor(race.km + 1e-9)
    const rem = race.km - full
    for (let i = 1; i <= full; i++) {
      const isFinish = i === full && rem <= 1e-6
      raceSplitRows.push({
        label: isFinish ? `Finish · ${raceKmLabel} km` : `${i} km`,
        at: secPerKm * i,
      })
    }
    if (rem > 1e-6) {
      raceSplitRows.push({
        label: `Finish · ${raceKmLabel} km, last ${rem.toFixed(2)} km`,
        at: raceSecs,
      })
    }
  }

  const clearAll = () => { set({ distance: '5', unit: 'km', hh: '0', mm: '25', ss: '0', racePick: null }) }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>
      <div className="grid items-end gap-4 sm:grid-cols-[1fr_120px_auto_auto_auto]">
        <div className="space-y-1.5">
          <Label htmlFor="pace-dist">Distance</Label>
          <div className="flex gap-2">
            <Input
              id="pace-dist"
              type="text"
              inputMode="decimal"
              value={distance}
              onChange={(e) => set({ distance: e.target.value })}
              className="flex-1"
            />
            <Select value={unit} onValueChange={(v) => set({ unit: v as 'km' | 'mi' })}>
              <SelectTrigger className="w-24" aria-label="Distance unit">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="km">km</SelectItem>
                <SelectItem value="mi">miles</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pace-h">Hours</Label>
          <Input id="pace-h" type="text" inputMode="numeric" value={hh} onChange={(e) => set({ hh: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pace-m">Minutes</Label>
          <Input id="pace-m" type="text" inputMode="numeric" value={mm} onChange={(e) => set({ mm: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pace-s">Seconds</Label>
          <Input id="pace-s" type="text" inputMode="numeric" value={ss} onChange={(e) => set({ ss: e.target.value })} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4" aria-live="polite">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Pace</p>
          <p data-testid="pace-out" className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">
            {valid ? `${fmtPace(secPerKm)} /km` : '—'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{valid ? `${fmtPace(secPerMi)} per mile` : '—'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Speed</p>
          <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">
            {valid ? `${kmh.toFixed(2)} km/h` : '—'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{valid ? `${mph.toFixed(2)} mph` : '—'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Total time</p>
          <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">
            {valid ? fmtClock(totalSecs) : '—'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {valid ? `over ${valid ? km.toFixed(2) : '—'} km` : '—'}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Distance, both units</p>
          <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">
            {valid ? `${km.toFixed(2)} km` : '—'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {valid ? `${(km / MI_IN_KM).toFixed(2)} miles` : '—'}
          </p>
        </div>
      </div>

      {valid && splits.length > 1 && (
        <div className="overflow-hidden rounded-xl border">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Splits at an even pace</caption>
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Split</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Elapsed</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground sm:table-cell">Split time</th>
              </tr>
            </thead>
            <tbody>
              {splits.map((sp, i) => (
                <tr key={sp.label} className="border-t">
                  <td className="px-4 py-2">{sp.label}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{fmtClock(sp.at)}</td>
                  <td className="hidden px-4 py-2 text-right tabular-nums text-muted-foreground sm:table-cell">
                    {fmtClock(sp.at - (i > 0 ? splits[i - 1].at : 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {valid && (
        <div className="overflow-hidden rounded-xl border">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
            <div>
              <p className="text-sm font-medium">
                Race splits: {race.label} at {fmtPace(secPerKm)}/km, finish {fmtClock(raceSecs)}
              </p>
              <p className="text-xs text-muted-foreground">
                Every kilometre at your entered pace, evenly held. A straight-line projection: distance × pace; no
                fade, no hills, no water stops.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Race distance for the split table">
              {RACES.map((r, i) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => set({ racePick: i })}
                  aria-pressed={raceIdx === i}
                  aria-label={`Show kilometre splits for the ${r.label}`}
                  data-testid={raceIdx === i ? 'pace-split-active' : undefined}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    raceIdx === i ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <div tabIndex={0} aria-label="Race split table, scrollable" className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm" data-testid="pace-split-table">
              <caption className="sr-only">Kilometre splits for the {race.label} at an even pace</caption>
              <thead>
                <tr className="border-b bg-muted/40 text-left">
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Split</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Elapsed</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground sm:table-cell">Split time</th>
                </tr>
              </thead>
              <tbody>
                {raceSplitRows.map((row, i) => (
                  <tr key={row.label} className="border-t">
                    <td className="px-4 py-2">{row.label}</td>
                    <td className="px-4 py-2 text-right tabular-nums">{fmtClock(row.at)}</td>
                    <td className="hidden px-4 py-2 text-right tabular-nums text-muted-foreground sm:table-cell">
                      {fmtClock(row.at - (i > 0 ? raceSplitRows[i - 1].at : 0))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {unit === 'mi' && (
            <p className="border-t bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
              Splits are every kilometre regardless of the entry unit; your {fmtPace(secPerMi)}/mile pace sits in the
              Pace card above.
            </p>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Riegel race-time predictions</caption>
          <thead>
            <tr className="border-b bg-muted/40 text-left">
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Race</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Predicted time</th>
              <th scope="col" className="hidden px-4 py-2.5 text-right font-medium text-muted-foreground sm:table-cell">Pace /km</th>
            </tr>
          </thead>
          <tbody data-testid="pace-predict">
            {predictions.map((p) => (
              <tr key={p.label} className="border-t">
                <td className="px-4 py-2 font-medium">{p.label}</td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {valid ? fmtClock(p.secs) : '—'}
                </td>
                <td className="hidden px-4 py-2 text-right tabular-nums text-muted-foreground sm:table-cell">
                  {valid ? fmtPace(p.secs / p.km) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Predictions use Riegel’s formula T₂ = T₁ × (D₂/D₁)^1.06, fitted from real performances. It assumes
        your training scales with the target distance. A 25-minute 5K projects about 3:59 for a marathon, but
        only for a runner who has actually put in the long runs; no formula turns a 5K into a marathon
        training block. Splits assume an even pace; real races pacing negative or positive split differently.
      </p>

      <PrivacyStrip detail="Pace, splits and predictions are computed in this tab per keystroke — nothing is sent anywhere. The distance, clock fields and split-table pin are saved only in this browser (sow-pace-settings-v1); Clear all resets them." />
    </div>
  )
}
