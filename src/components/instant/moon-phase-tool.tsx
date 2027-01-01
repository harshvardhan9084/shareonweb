'use client'

// Moon Phase: the moon's schedule from the published synodic arithmetic —
// days since the known new moon (2000-01-06 18:14 UTC) folded into the
// 29.53-day synodic month. Phase name from the conventional eight bands,
// illumination from (1 − cos 2πage) / 2 with its inputs printed, and the next
// four major phases computed forward, each in UTC and the device's timezone.
// The accuracy line lives on the page where it belongs: mean-synodic
// arithmetic ignores the orbit's eccentricity, so boundaries carry roughly
// ±1 day of honest error. Sun Times is the sun-facing sibling; same
// discipline, no library, no network, no storage.
import { useEffect, useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

const SYNODIC = 29.530588853
/** A known new moon: 2000-01-06 18:14 UTC — the anchor the arithmetic counts from. */
const ANCHOR = Date.UTC(2000, 0, 6, 18, 14)

const PHASES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
]

const MAJOR: { name: string; age: number }[] = [
  { name: 'New Moon', age: 0 },
  { name: 'First Quarter', age: SYNODIC / 4 },
  { name: 'Full Moon', age: SYNODIC / 2 },
  { name: 'Last Quarter', age: (3 * SYNODIC) / 4 },
]

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

interface MoonState {
  age: number
  illum: number
  idx: number
}

function moonAt(ms: number): MoonState {
  const days = (ms - ANCHOR) / 86400000
  let age = days % SYNODIC
  if (age < 0) age += SYNODIC
  const illum = (1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2
  const idx = Math.round(age / (SYNODIC / 8)) % 8
  return { age, illum, idx }
}

function nextMajorPhases(age: number, fromMs: number): { name: string; ms: number }[] {
  return MAJOR.map((m) => {
    let delta = m.age - age
    if (delta <= 0.0001) delta += SYNODIC
    return { name: m.name, ms: fromMs + delta * 86400000 }
  }).sort((a, b) => a.ms - b.ms)
}

function utcLabel(ms: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

function localLabel(ms: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms))
}

export function MoonPhaseTool() {
  // The field starts empty and fills on mount: the current moment belongs to
  // the device, not to the server render, so hydration stays honest.
  const [value, setValue] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    // The one place the current moment is ever read: after mount, through a
    // named reader — the Screen Info discipline that keeps hydration honest.
    const readNow = () => setValue(toLocalInput(new Date()))
    readNow()
  }, [])

  const ms = useMemo(() => {
    if (!value) return NaN
    const t = new Date(value).getTime()
    return Number.isFinite(t) ? t : NaN
  }, [value])

  const moon = useMemo(() => (Number.isFinite(ms) ? moonAt(ms) : null), [ms])
  const next = useMemo(
    () => (moon ? nextMajorPhases(moon.age, ms) : []),
    [moon, ms],
  )

  const copySummary = () => {
    if (!moon || !Number.isFinite(ms)) return
    const line = `${PHASES[moon.idx]} on ${localLabel(ms)} — about ${Math.round(
      moon.illum * 100,
    )}% lit, moon age ${moon.age.toFixed(1)} days (mean-synodic approximation).`
    void navigator.clipboard
      .writeText(line)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      })
      .catch(() => {})
  }

  const loadApollo = () => {
    // The Apollo 11 landing moment (20:17 UTC, July 20, 1969), converted into
    // the device's own zone so the datetime field reads it honestly.
    setValue(toLocalInput(new Date(Date.UTC(1969, 6, 20, 20, 17))))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setValue(toLocalInput(new Date()))}
          >
            Use the current moment
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={loadApollo}>
            The Apollo 11 landing
          </Button>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={copySummary}
          disabled={!moon}
        >
          {copied ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy summary'}
        </Button>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="moon-when">Date and time (your timezone)</Label>
        <Input
          id="moon-when"
          type="datetime-local"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          the arithmetic runs in UTC and the display offers both columns, so a moment far from you
          reads honestly
        </p>
      </div>

      {moon ? (
        <div className="space-y-3" aria-live="polite">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 sm:col-span-2">
              <p className="text-xs font-medium text-muted-foreground">
                Phase at {localLabel(ms)} ({utcLabel(ms)} UTC)
              </p>
              <p data-testid="moon-phase-name" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
                {PHASES[moon.idx]}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                band {moon.idx + 1} of the conventional eight
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Illuminated</p>
              <p data-testid="moon-illum" className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
                {Math.round(moon.illum * 100)}%
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                (1 − cos 2π · {moon.age.toFixed(2)}/29.53) ÷ 2
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">Moon age</p>
              <p className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
                {moon.age.toFixed(1)} days
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                days into the 29.53-day synodic month, counted from the 2000-01-06 18:14 UTC new moon
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="moon-next">
            <p className="text-xs font-medium text-muted-foreground">The next four major phases</p>
            <div className="overflow-x-auto">
            <table className="mt-2 w-full text-sm">
              <caption className="sr-only">The next new moon, first quarter, full moon and last quarter</caption>
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th scope="col" className="pb-1 font-medium">Phase</th>
                  <th scope="col" className="pb-1 font-medium">UTC</th>
                  <th scope="col" className="pb-1 font-medium">Your timezone</th>
                </tr>
              </thead>
              <tbody>
                {next.map((p) => (
                  <tr key={p.name} className="border-t">
                    <td className="py-1.5 pr-3 font-medium">{p.name}</td>
                    <td className="py-1.5 pr-3 tabular-nums">{utcLabel(p.ms)}</td>
                    <td className="py-1.5 tabular-nums">{localLabel(p.ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          pick a moment above — past or future — and the phase fills in
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The arithmetic is the mean synodic month, which ignores the orbit&apos;s eccentricity and tilt,
        so phase boundaries carry roughly ±1 day of honest error — an answer read at a boundary is
        “about this phase”, and the page says so instead of printing a colon and a fake minute.
        Sunrise &amp; Sunset Times is this page&apos;s sun-facing sibling, and it runs the same
        disclosure for the sun&apos;s schedule.
      </p>

      <PrivacyStrip detail="The phase arithmetic is hand-written in this tab with no library and no network call \u2014 the date you pick never leaves the page and nothing is stored. There is no localStorage key, so reload clears the panel." />
    </div>
  )
}
