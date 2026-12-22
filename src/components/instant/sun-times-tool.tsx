'use client'

// Sunrise & Sunset Times: the sun's schedule for a place and a date,
// computed by the published NOAA solar equations rather than a lookup
// table — which is why it works offline, for any date a century out, and
// can print its own provenance. Inputs are a latitude, a longitude and a
// date; outputs are civil twilight (-6 deg), sunrise/sunset (the -0.833 deg
// horizon that folds in refraction), solar noon, day length and the
// golden-hour windows (+6 deg altitude, labeled as the approximation it
// is). Every event renders twice — UTC and this device's timezone — with
// the convention stated. The polar edges are stated, not faked: when the
// hour-angle equation has no solution the panel says the sun does not rise
// (or set) today instead of printing a time that would be a lie. The
// location button reads the GPS chip through a browser permission; there
// is no network call anywhere on this page, and no localStorage key.
import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Crosshair, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'

const SAMPLES = [
  { name: 'Delhi', lat: 28.6139, lon: 77.209 },
  { name: 'Longyearbyen', lat: 78.2232, lon: 15.6267 },
]

const DEG = Math.PI / 180

/** Meeus' Julian Day for a Gregorian calendar date at 00:00 UTC. */
function julianDay(year: number, month: number, day: number): number {
  let y = year
  let m = month
  if (m <= 2) {
    y -= 1
    m += 12
  }
  const a = Math.floor(y / 100)
  const b = 2 - a + Math.floor(a / 4)
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5
}

/** The NOAA position of the sun for a Julian-day fraction of the date. */
function solarPosition(jd: number) {
  const t = (jd - 2451545) / 36525
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t)
  const e = 0.016708634 - t * 0.000042037
  const c =
    Math.sin(m * DEG) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(2 * m * DEG) * (0.019993 - 0.000101 * t) +
    Math.sin(3 * m * DEG) * 0.000289
  const trueLong = l0 + c
  const omega = 125.04 - 1934.136 * t
  const lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * DEG)
  const eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
  const eps = eps0 + 0.00256 * Math.cos(omega * DEG)
  const declination = Math.asin(Math.sin(eps * DEG) * Math.sin(lambda * DEG))
  const y = Math.tan((eps / 2) * DEG) ** 2
  const eqTime =
    4 *
    (y * Math.sin(2 * l0 * DEG) -
      2 * e * Math.sin(m * DEG) +
      4 * e * y * Math.sin(m * DEG) * Math.cos(2 * l0 * DEG) -
      0.5 * y * y * Math.sin(4 * l0 * DEG) -
      1.25 * y * y * Math.sin(2 * m * DEG))
  return { declination, eqTime }
}

/** Hour angle in degrees for a horizon altitude in degrees (negative below).
 *  Returns null when the equation has no solution (polar cases). */
function hourAngle(lat: number, declination: number, altitude: number): number | null {
  const cosH =
    Math.cos((90 - altitude) * DEG) / (Math.cos(lat * DEG) * Math.cos(declination)) -
    Math.tan(lat * DEG) * Math.tan(declination)
  if (cosH < -1 || cosH > 1) return null
  return Math.acos(cosH) / DEG
}

interface DayEvents {
  noon: number // minutes UTC
  rise: number | null
  set: number | null
  civilDawn: number | null
  civilDusk: number | null
  goldenAm: [number, number] | null
  goldenPm: [number, number] | null
  dayLengthMin: number | null
  /** Polar verdicts when an hour angle has no solution. */
  polarDay: boolean
  polarNight: boolean
}

function computeDay(lat: number, lon: number, dateYMD: string): DayEvents {
  const [year, month, day] = dateYMD.split('-').map((v) => Number.parseInt(v, 10))
  const jd0 = julianDay(year, month, day)
  // First pass at 00:00 UTC, then refine the declination and the equation of
  // time at the computed solar noon — one refinement pass, honest to a
  // minute or two.
  const first = solarPosition(jd0)
  let noon = 720 - 4 * lon - first.eqTime
  const refined = solarPosition(jd0 + noon / 1440)
  noon = 720 - 4 * lon - refined.eqTime

  const hRise = hourAngle(lat, refined.declination, -0.833)
  const hCivil = hourAngle(lat, refined.declination, -6)
  const hGolden = hourAngle(lat, refined.declination, 6)

  // Which polar case is it, when the horizon crossing has no solution? The
  // sun is always up when its lowest altitude (at anti-noon, |lat + δ| from
  // the vertical) stays above the horizon; always down when its noon
  // altitude (90 − |lat − δ|) stays below it.
  const declDeg = (refined.declination / DEG)
  const polarDay = hRise === null && Math.abs(lat + declDeg) > 90
  const polarNight = hRise === null && Math.abs(lat - declDeg) > 90

  const rise = hRise === null ? null : noon - 4 * hRise
  const set = hRise === null ? null : noon + 4 * hRise
  const civilDawn = hCivil === null ? null : noon - 4 * hCivil
  const civilDusk = hCivil === null ? null : noon + 4 * hCivil
  let goldenAm: [number, number] | null = null
  let goldenPm: [number, number] | null = null
  if (hGolden !== null && hRise !== null) {
    goldenAm = [noon - 4 * hRise, noon - 4 * hGolden]
    goldenPm = [noon + 4 * hGolden, noon + 4 * hRise]
  }
  return {
    noon,
    rise,
    set,
    civilDawn,
    civilDusk,
    goldenAm,
    goldenPm,
    dayLengthMin: hRise === null ? null : 8 * hRise,
    polarDay,
    polarNight,
  }
}

/** Clock string for minutes-since-midnight-UTC of the chosen date, with a
 *  day note when the event falls on the adjacent UTC day. */
function utcClock(min: number): string {
  const total = Math.round(min)
  const dayNote =
    total < 0 ? ' (previous UTC day)' : total >= 1440 ? ' (next UTC day)' : ''
  const wrapped = ((total % 1440) + 1440) % 1440
  const h = Math.floor(wrapped / 60)
  const m = wrapped % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(h)}:${pad(m)}${dayNote}`
}

function deviceClock(min: number, dateYMD: string): string {
  const [year, month, day] = dateYMD.split('-').map((v) => Number.parseInt(v, 10))
  const base = Date.UTC(year, month - 1, day)
  const d = new Date(base + Math.round(min) * 60_000)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function duration(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return `${h}h ${String(m).padStart(2, '0')}m`
}

export function SunTimesTool() {
  const [lat, setLat] = useState('')
  const [lon, setLon] = useState('')
  const [date, setDate] = useState(todayYMD())
  const [copied, setCopied] = useState(false)
  const [geoNote, setGeoNote] = useState<string | null>(null)

  const latN = Number.parseFloat(lat.replace(',', '.'))
  const lonN = Number.parseFloat(lon.replace(',', '.'))
  const valid = Number.isFinite(latN) && latN >= -90 && latN <= 90 && Number.isFinite(lonN) && lonN >= -180 && lonN <= 180 && /^\d{4}-\d{2}-\d{2}$/.test(date)

  const events = useMemo(() => (valid ? computeDay(latN, lonN, date) : null), [valid, latN, lonN, date])

  const useLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setGeoNote('This browser does not expose a location API. Type the coordinates instead.')
      return
    }
    setGeoNote(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(4))
        setLon(pos.coords.longitude.toFixed(4))
        setGeoNote(null)
      },
      (err) => {
        setGeoNote(
          err.code === err.PERMISSION_DENIED
            ? 'The location permission was declined — type the coordinates instead.'
            : 'The location could not be read right now — type the coordinates instead.',
        )
      },
      { timeout: 10_000 },
    )
  }, [])

  const loadSample = (s: (typeof SAMPLES)[number]) => {
    setLat(String(s.lat))
    setLon(String(s.lon))
    setGeoNote(null)
  }
  const clearAll = () => {
    setLat('')
    setLon('')
    setDate(todayYMD())
    setCopied(false)
    setGeoNote(null)
  }

  const summary = useMemo(() => {
    if (!events) return ''
    const line = (label: string, min: number | null) =>
      min === null ? '' : `${label}: ${utcClock(min)} UTC / ${deviceClock(min, date)} device time`
    const parts: string[] = [
      `Sun times for ${latN.toFixed(4)}, ${lonN.toFixed(4)} on ${date} (NOAA equations, computed on this device)`,
      line('Civil dawn', events.civilDawn),
      line('Sunrise', events.rise),
      line('Solar noon', events.noon),
      line('Sunset', events.set),
      line('Civil dusk', events.civilDusk),
      events.dayLengthMin !== null ? `Day length: ${duration(events.dayLengthMin)}` : '',
      events.polarDay ? 'The sun does not set today.' : '',
      events.polarNight ? 'The sun does not rise today.' : '',
    ].filter(Boolean)
    return parts.join('\n')
  }, [events, date, latN, lonN])

  const copy = useCallback(async () => {
    if (!summary) return
    const ok = await copyWithFeedback(summary)
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    }
  }, [summary])

  const Row = ({
    label,
    min,
    testid,
    hint,
  }: {
    label: string
    min: number | null
    testid: string
    hint?: string
  }) => (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-2 border-b py-2 last:border-b-0 sm:grid-cols-[1fr_auto_auto]">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <p data-testid={testid} className="font-display text-sm font-semibold tabular-nums sm:w-16 sm:text-right">
        {min === null ? '—' : utcClock(min)}
      </p>
      <p className="hidden text-xs text-muted-foreground tabular-nums sm:block sm:w-24 sm:text-right">
        {min === null ? '' : `${deviceClock(min, date)} device`}
      </p>
    </div>
  )

  const WindowRow = ({
    label,
    window,
    hint,
  }: {
    label: string
    window: [number, number] | null
    hint: string
  }) => (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-2 border-b py-2 last:border-b-0 sm:grid-cols-[1fr_auto_auto]">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <p
        data-testid={label === 'Golden hour (morning)' ? 'sun-golden-am' : 'sun-golden-pm'}
        className="font-display text-sm font-semibold tabular-nums sm:w-40 sm:text-right"
      >
        {window === null
          ? '—'
          : `${utcClock(window[0])} \u2192 ${utcClock(window[1])}`}
      </p>
      <p className="hidden text-xs text-muted-foreground tabular-nums sm:block sm:w-40 sm:text-right">
        {window === null
          ? ''
          : `${deviceClock(window[0], date)} \u2192 ${deviceClock(window[1], date)} device`}
      </p>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={useLocation}>
            <Crosshair className="size-3.5" aria-hidden="true" /> Use my device&apos;s location
          </Button>
          {SAMPLES.map((s) => (
            <Button key={s.name} type="button" variant="ghost" size="sm" onClick={() => loadSample(s)}>
              {s.name}
            </Button>
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>
      {geoNote && <p className="text-xs text-muted-foreground">{geoNote}</p>}

      <div className="grid items-end gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="sun-lat">Latitude (−90 to 90)</Label>
          <Input
            id="sun-lat"
            data-testid="sun-lat"
            type="text"
            inputMode="decimal"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            placeholder="e.g. 28.6139"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sun-lon">Longitude (−180 to 180, east positive)</Label>
          <Input
            id="sun-lon"
            data-testid="sun-lon"
            type="text"
            inputMode="decimal"
            value={lon}
            onChange={(e) => setLon(e.target.value)}
            placeholder="e.g. 77.2090"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sun-date">Date</Label>
          <Input id="sun-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {lat !== '' && lon !== '' && !valid && (
        <p role="alert" className="text-sm text-destructive">
          The coordinates are outside the ranges the equations accept — latitude −90 to 90, longitude −180 to 180.
        </p>
      )}

      {events && (
        <div className="rounded-xl border bg-card p-4 sm:p-6" aria-live="polite">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              {latN.toFixed(4)}, {lonN.toFixed(4)} · {date}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void copy()} disabled={!summary}>
              {copied ? (
                <Check className="size-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy summary'}
            </Button>
          </div>
          {events.polarDay ? (
            <p data-testid="sun-polar" className="py-3 text-sm text-muted-foreground">
              The sun does not set today — this is polar day, and the hour-angle equation has no solution for a
              horizon crossing. Twilight may still exist near the solstice line; the honest answer here is the fact,
              not a fabricated time.
            </p>
          ) : events.polarNight ? (
            <p data-testid="sun-polar" className="py-3 text-sm text-muted-foreground">
              The sun does not rise today — this is polar night, and the hour-angle equation has no solution for a
              horizon crossing. The honest answer here is the fact, not a fabricated time.
            </p>
          ) : (
            <>
              <Row label="Civil dawn" hint="the −6° horizon, when light starts to be usable" min={events.civilDawn} testid="sun-civil-dawn" />
              <Row label="Sunrise" hint="the −0.833° horizon: refraction folded in" min={events.rise} testid="sun-sunrise" />
              <WindowRow
                label="Golden hour (morning)"
                hint="from the horizon up through the +6° window — an approximation, not a definition"
                window={events.goldenAm}
              />
              <Row label="Solar noon" hint="when the sun crosses the meridian" min={events.noon} testid="sun-noon" />
              <WindowRow
                label="Golden hour (evening)"
                hint="from the +6° window down to the horizon"
                window={events.goldenPm}
              />
              <Row label="Sunset" hint="the −0.833° horizon: refraction folded in" min={events.set} testid="sun-sunset" />
              <Row label="Civil dusk" hint="the −6° horizon, when usable light ends" min={events.civilDusk} testid="sun-civil-dusk" />
              <div className="grid grid-cols-[1fr_auto] items-baseline gap-2 py-2">
                <p className="text-sm font-medium">Day length</p>
                <p data-testid="sun-daylength" className="font-display text-sm font-semibold tabular-nums">
                  {events.dayLengthMin === null ? '—' : duration(events.dayLengthMin)}
                </p>
              </div>
            </>
          )}
          <p className="mt-3 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
            Left column reads UTC; the right column reads this device&apos;s timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone}).
            The sun does not care about zones — for a place far from you, read the UTC column and convert once. Times are
            from the published NOAA solar equations with one refinement pass, honest to a minute or two; the golden-hour
            windows use the +6° altitude rule of thumb.
          </p>
        </div>
      )}

      <PrivacyStrip detail="The NOAA equations are hand-written in this tab — no library, no network call, no lookup service. The location button reads the GPS chip through a browser permission and nothing about the coordinates is stored. There is no localStorage key, so reload clears the panel." />
    </div>
  )
}
