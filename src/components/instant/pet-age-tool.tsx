'use client'

// Pet Age Calculator: the charts are conventions, not biology, so the chart
// prints openly and the interpolation shows its arithmetic — the two rows it
// sat between and the fraction it applied. Dogs carry the widely circulated
// size-class table (small/medium/large/giant), cats their own curve (15,
// then 9, then 4 a year). Static tables and one linear interpolation in
// this tab: no library, no network, no storage.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Species = 'dog' | 'cat'
type SizeClass = 'small' | 'medium' | 'large' | 'giant'

// The widely circulated convention chart, years 1-16, one column per size
// class. Conventions, not biology — that sentence is on the page too.
const DOG_ROWS: Record<SizeClass, number[]> = {
  small: [15, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80],
  medium: [15, 24, 28, 32, 36, 42, 47, 51, 56, 60, 65, 69, 74, 78, 83, 87],
  large: [15, 24, 28, 32, 36, 45, 50, 55, 61, 66, 72, 77, 82, 88, 93, 99],
  giant: [12, 22, 31, 38, 45, 49, 56, 64, 71, 79, 86, 93, 100, 107, 114, 121],
}

const SIZE_NOTE: Record<SizeClass, string> = {
  small: 'under about 9.5 kg (under 20 lb)',
  medium: 'about 9.5 to 22 kg (20 to 50 lb)',
  large: 'about 22 to 45 kg (51 to 100 lb)',
  giant: 'over about 45 kg (over 100 lb)',
}

const SAMPLE = { species: 'dog' as Species, size: 'large' as SizeClass, years: '4', months: '6' }

interface Result {
  human: number
  arithmetic: string
  beyondChart: boolean
}

function computeDog(t: number, cls: SizeClass): Result {
  const rows = DOG_ROWS[cls]
  if (t < 1) {
    return {
      human: rows[0] * t,
      arithmetic: `under the chart's first row, the page interpolates from birth to the year-one row (${rows[0]}) linearly — an approximation the chart itself does not publish`,
      beyondChart: false,
    }
  }
  if (t > rows.length) {
    const slope = rows[rows.length - 1] - rows[rows.length - 2]
    const human = rows[rows.length - 1] + (t - rows.length) * slope
    return {
      human,
      arithmetic: `the chart ends at year ${rows.length}; beyond it the page extrapolates at the last row's slope (+${slope} a year), and the number gets less trustworthy the further it goes`,
      beyondChart: true,
    }
  }
  // DOG_ROWS is 0-indexed by chart row but the table reads in years: year 1
  // is rows[0]. Between two years the interpolation sits rows[y-1] to rows[y].
  const y = Math.max(1, Math.min(Math.floor(t), rows.length))
  const frac = Math.max(0, Math.min(t - y, 1))
  if (frac === 0) {
    return {
      human: rows[y - 1],
      arithmetic: `exactly the year-${y} row (${rows[y - 1]})`,
      beyondChart: false,
    }
  }
  const human = rows[y - 1] + (rows[y] - rows[y - 1]) * frac
  return {
    human,
    arithmetic: `between the year-${y} row (${rows[y - 1]}) and the year-${y + 1} row (${rows[y]}), carrying ${Math.round(frac * 100)}% of the step`,
    beyondChart: false,
  }
}

function computeCat(t: number): Result {
  if (t < 1) {
    return {
      human: 15 * t,
      arithmetic: 'under the first year, interpolated from birth to the year-one row (15) linearly — an approximation',
      beyondChart: false,
    }
  }
  if (t < 2) {
    return {
      human: 15 + 9 * (t - 1),
      arithmetic: `the first year counts 15 and the second adds 9 — at ${(t).toFixed(2)} years the page sits ${Math.round((t - 1) * 100)}% into the second year`,
      beyondChart: false,
    }
  }
  return {
    human: 24 + 4 * (t - 2),
    arithmetic: `from year two the convention adds 4 a year: 24 + 4 × (${t.toFixed(2)} − 2)`,
    beyondChart: false,
  }
}

export function PetAgeTool() {
  const [species, setSpecies] = useState<Species>('dog')
  const [size, setSize] = useState<SizeClass>('large')
  const [years, setYears] = useState('')
  const [months, setMonths] = useState('')

  const result = useMemo<Result | { refusal: string } | null>(() => {
    const y = Number.parseFloat(years)
    const m = years.trim() === '' && months.trim() === '' ? Number.NaN : Number.parseFloat(months || '0')
    if (Number.isNaN(y) && Number.isNaN(m)) return null
    const total = (Number.isNaN(y) ? 0 : y) + (Number.isNaN(m) ? 0 : m / 12)
    if (!(total > 0)) return { refusal: 'an age needs a number above zero — years, months or both' }
    if (total > 40) return { refusal: 'past 40 years no chart pretends to know — check the units' }
    return species === 'dog' ? computeDog(total, size) : computeCat(total)
  }, [species, size, years, months])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setSpecies(SAMPLE.species)
            setSize(SAMPLE.size)
            setYears(SAMPLE.years)
            setMonths(SAMPLE.months)
          }}
        >
          Fill the sample
        </Button>
      </div>

      <div className="flex gap-1.5">
        {(['dog', 'cat'] as Species[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSpecies(s)}
            aria-pressed={species === s}
            className={`rounded-lg border px-3 py-1.5 text-sm capitalize transition-colors ${
              species === s ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {species === 'dog' && (
        <div className="space-y-1.5">
          <Label htmlFor="pet-size">Size class — the chart differs by it</Label>
          <div className="flex flex-wrap gap-1.5">
            {(['small', 'medium', 'large', 'giant'] as SizeClass[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSize(c)}
                aria-pressed={size === c}
                className={`rounded-lg border px-3 py-1.5 text-sm capitalize transition-colors ${
                  size === c ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:bg-muted/60'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{SIZE_NOTE[size]}</p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pet-years">Age in years</Label>
          <Input id="pet-years" inputMode="decimal" value={years} onChange={(e) => setYears(e.target.value)} placeholder="4" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pet-months">Plus months (0-11)</Label>
          <Input id="pet-months" inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value)} placeholder="6" />
        </div>
      </div>

      {result !== null && 'refusal' in result && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          {result.refusal}
        </p>
      )}

      {result !== null && !('refusal' in result) && (
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="pet-result" aria-live="polite">
          <p className="text-xs font-medium text-muted-foreground">Human-equivalent years, by the {species}&apos;s chart</p>
          <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em] tabular-nums">
            {result.human.toFixed(1)}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{result.arithmetic}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            The years vets call senior arrive earlier for the big ones — around seven for small and medium dogs, six for
            large, five for giant, around ten for cats — conventions in the consulting room, not rows in the chart.
          </p>
        </div>
      )}

      <div className="rounded-xl border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">
          {species === 'dog' ? `The dogs' chart, printed openly — ${size}` : 'The cats\u2019 curve, printed openly'}
        </p>
        {species === 'dog' ? (
          <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border" data-testid="pet-chart">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="text-xs text-muted-foreground">
                  <th className="px-2 py-1.5 text-left font-medium">Dog age</th>
                  {(['small', 'medium', 'large', 'giant'] as SizeClass[]).map((c) => (
                    <th key={c} className="px-2 py-1.5 text-right font-medium capitalize">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 16 }, (_, i) => i + 1).map((yr) => (
                  <tr key={yr} className={`border-t ${yr === Math.floor(Number.parseFloat(years) || -1) ? 'bg-primary/5' : ''}`}>
                    <td className="px-2 py-1 tabular-nums">{yr}</td>
                    {(['small', 'medium', 'large', 'giant'] as SizeClass[]).map((c) => (
                      <td key={c} className="px-2 py-1 text-right tabular-nums">
                        {DOG_ROWS[c][yr - 1]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The convention: the first year counts 15, the second adds 9 (24 by two), and every year after adds 4. A 10-year
            cat sits at 24 + 4 × 8 = 56. The same chart every age page circulates, printed here instead of hidden behind a
            multiplier.
          </p>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The honesty of the job, on the page: these charts are conventions, not biology — aging depends on breed, weight,
        dental care and the individual animal, and the &quot;seven-year&quot; rule the charts replace was always an
        oversimplification. A vet who knows the animal wins over any table.
      </p>

      <PrivacyStrip detail="Runs entirely on this device: two static charts and one linear interpolation, computed per keystroke with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the form." />
    </div>
  )
}
