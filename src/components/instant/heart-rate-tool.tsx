'use client'

// Heart Rate Zones: five training zones from a max-heart-rate estimate, by
// the classic percent-of-max bands or the Karvonen formula with resting HR.
// Two published max-HR estimates (Tanaka, and the classic 220 − age) sit side
// by side so the choice between them is visible, and every formula is printed
// with its values in it — a zone table you cannot audit is a table you have to
// trust blindly. The scatter of a formula (±10–12 bpm for an individual) is
// stated on the page where it belongs. Plain arithmetic, no library, no
// network, no storage: reload resets the panel.
import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Estimate = 'tanaka' | 'classic'
type Method = 'pct' | 'karvonen'

const DEFAULTS = {
  age: '28',
  resting: '62',
  estimate: 'tanaka' as Estimate,
  method: 'karvonen' as Method,
}

const ZONE_LABELS = ['Recovery', 'Aerobic', 'Tempo', 'Threshold', 'VO2 max']
const PCT = [0.5, 0.6, 0.7, 0.8, 0.9]

/** Age 10 through 100 is the range every published estimate covers honestly. */
function ageNum(v: string): number {
  const n = Number.parseInt(v, 10)
  return Number.isFinite(n) && n >= 10 && n <= 100 ? n : NaN
}

/** Resting HR 30 through 120; 0 when Karvonen is not in use. */
function restingNum(v: string, needed: boolean): number {
  if (!needed) return 0
  const n = Number.parseFloat(v)
  return Number.isFinite(n) && n >= 30 && n <= 120 ? n : NaN
}

function fmt(n: number): string {
  return Number.isFinite(n) ? String(Math.round(n)) : '\u2014'
}

export function HeartRateZonesTool() {
  const [age, setAge] = useState(DEFAULTS.age)
  const [resting, setResting] = useState(DEFAULTS.resting)
  const [estimate, setEstimate] = useState<Estimate>(DEFAULTS.estimate)
  const [method, setMethod] = useState<Method>(DEFAULTS.method)

  const a = ageNum(age)
  const hr = restingNum(resting, method === 'karvonen')
  const valid = Number.isFinite(a) && Number.isFinite(hr)

  const tanaka = valid ? 208 - 0.7 * a : NaN
  const classic = valid ? 220 - a : NaN
  const max = valid ? (estimate === 'tanaka' ? tanaka : classic) : NaN
  const reserve = valid && method === 'karvonen' ? max - hr : NaN

  const lower = (i: number): number => {
    if (!valid) return NaN
    return method === 'pct' ? max * PCT[i] : hr + reserve * PCT[i]
  }
  const zoneLo = (i: number): number => (i === 0 ? (method === 'pct' ? 0 : hr) : lower(i))
  const zoneHi = (i: number): number => (i === 4 ? max : lower(i + 1))

  const loadSample = () => {
    setAge(DEFAULTS.age)
    setResting(DEFAULTS.resting)
    setEstimate(DEFAULTS.estimate)
    setMethod(DEFAULTS.method)
  }
  const clearAll = () => {
    setAge('')
    setResting(DEFAULTS.resting)
    setEstimate(DEFAULTS.estimate)
    setMethod(DEFAULTS.method)
  }

  const pill =
    'inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary'

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={loadSample}>
          Try a sample
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <div className="grid items-end gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="hr-age">Age (years, 10–100)</Label>
          <Input
            id="hr-age"
            type="text"
            inputMode="numeric"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="e.g. 28"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hr-resting">
            Resting heart rate (bpm, 30–120){' '}
            <span className="text-muted-foreground">
              {method === 'karvonen' ? '\u2014 used by Karvonen' : '\u2014 optional for percent-of-max'}
            </span>
          </Label>
          <Input
            id="hr-resting"
            type="text"
            inputMode="numeric"
            value={resting}
            onChange={(e) => setResting(e.target.value)}
            placeholder="e.g. 62"
            aria-disabled={method !== 'karvonen'}
          />
        </div>
      </div>

      <div role="group" aria-label="Max heart rate estimate" className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Max HR estimate:</span>
        <button type="button" aria-pressed={estimate === 'tanaka'} onClick={() => setEstimate('tanaka')} className={pill}>
          Tanaka (208 − 0.7 × age)
        </button>
        <button type="button" aria-pressed={estimate === 'classic'} onClick={() => setEstimate('classic')} className={pill}>
          Classic (220 − age)
        </button>
      </div>

      <div role="group" aria-label="Zone method" className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Zone method:</span>
        <button type="button" aria-pressed={method === 'pct'} onClick={() => setMethod('pct')} className={pill}>
          Percent of max
        </button>
        <button type="button" aria-pressed={method === 'karvonen'} onClick={() => setMethod('karvonen')} className={pill}>
          Karvonen (heart-rate reserve)
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Tanaka estimate</p>
          <p className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">{fmt(tanaka)} bpm</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {valid ? `208 \u2212 0.7 \u00d7 ${a} = ${fmt(tanaka)}` : 'type an age between 10 and 100'}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Classic estimate</p>
          <p className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">{fmt(classic)} bpm</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {valid ? `220 \u2212 ${a} = ${fmt(classic)}` : 'the two estimates often disagree by a few beats \u2014 pick the one your plan names'}
          </p>
        </div>
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 sm:col-span-2" data-testid="hr-max">
          <p className="text-xs font-medium text-muted-foreground">
            Max HR driving the zones ({estimate === 'tanaka' ? 'Tanaka' : 'classic'})
          </p>
          <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">{fmt(max)} bpm</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {valid
              ? method === 'karvonen'
                ? `Karvonen: target = resting (${fmt(hr)}) + reserve (${fmt(reserve)}) \u00d7 intensity`
                : 'percent-of-max boundaries at 50 / 60 / 70 / 80 / 90%'
              : 'pick the estimate your training plan uses'}
          </p>
        </div>
      </div>

      {valid && (
        <div data-testid="hr-zones">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">The five training zones with their bpm ranges</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="pb-2 font-medium">Zone</th>
                <th scope="col" className="pb-2 font-medium">Range (bpm)</th>
                <th scope="col" className="pb-2 font-medium">The arithmetic</th>
              </tr>
            </thead>
            <tbody>
              {ZONE_LABELS.map((label, i) => (
                <tr key={label} className="border-t">
                  <td className="py-2 pr-3 font-medium">
                    Z{i + 1} · {label}
                  </td>
                  <td className="py-2 pr-3 tabular-nums">
                    {fmt(zoneLo(i))}–{fmt(zoneHi(i))}
                  </td>
                  <td className="py-2 text-xs text-muted-foreground">
                    {method === 'pct'
                      ? `${Math.round(PCT[i] * 100)}% of ${fmt(max)}${i === 0 ? ' and below' : ''}`
                      : `${fmt(hr)} + (${fmt(reserve)} \u00d7 ${Math.round(PCT[i] * 100)}%)`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        A max-heart-rate formula is a population estimate with roughly ±10–12 bpm of individual
        scatter, and the zone labels are conventions that shift between schools of training — the
        boundaries are printed with their arithmetic so you can check the math, but a formula cannot
        measure your body. Field tests and supervised labs do that. This is a map for the plan you
        already follow, not a prescription, and nothing here is medical advice.
      </p>

      <PrivacyStrip detail="The zones are subtraction and multiplication computed in this tab per keystroke \u2014 nothing is sent anywhere and nothing is stored. There is no localStorage key, so reload clears the age, the resting rate and the table." />
    </div>
  )
}
