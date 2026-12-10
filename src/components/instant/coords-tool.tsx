'use client'

// Coordinate Converter — decimal ⇄ DMS ⇄ DM, map links and a batch table,
// every conversion computed in this tab from sign and magnitude.
//
// Decimal → DMS splits the absolute value: degrees = floor(|v|), minutes =
// floor(frac × 60), seconds = the remainder × 60, rounded to exactly five
// decimals with a carry when the rounding lands on 60. The hemisphere letter
// comes from the sign — zero and positive read as N/E, negative as S/W — and
// the convention is stated, never inferred. DMS → decimal folds back
// sign × (d + m/60 + s/3600) with named range errors: |lat| ≤ 90, |lon| ≤
// 180, minutes and seconds inside 0–60. DM (degrees + decimal minutes) is the
// third readout, at the slider's precision.
//
// The link builders assemble Google Maps and OpenStreetMap URLs from the
// current decimal values. Those are plain links that open in a new tab —
// this page fetches nothing; the URLs are only strings. The batch table
// converts "lat, lon" lines (up to 200) with a per-row reason for every
// invalid line, and an honesty note pairs this page with EXIF Studio: GPS
// decimals read from a photo paste straight in.
//
// No color-only meaning: errors are named in text, statuses in words.

import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DRAFT_KEY = 'sow-coords-draft-v1'
const BATCH_LIMIT = 200

// Control settings (sow-coords-settings-v1): display choices plus every
// typed field — the persistence rule: no output ever needs its inputs retyped.
interface CoordsSettings {
  hemiLetters: boolean
  places: number
  latText: string
  lonText: string
  dmsLatDeg: string
  dmsLatMin: string
  dmsLatSec: string
  dmsLatNorth: boolean
  dmsLonDeg: string
  dmsLonMin: string
  dmsLonSec: string
  dmsLonEast: boolean
}

const DEFAULTS: CoordsSettings = {
  hemiLetters: true,
  places: 5,
  latText: '27.9881',
  lonText: '86.9250',
  dmsLatDeg: '27',
  dmsLatMin: '59',
  dmsLatSec: '17.16',
  dmsLatNorth: true,
  dmsLonDeg: '86',
  dmsLonMin: '55',
  dmsLonSec: '30',
  dmsLonEast: true,
}

// ------------------------------------------------------------------ numbers ---

const NUM_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)?$/

type NumParse = { ok: true; v: number } | { ok: false; why: string }

function parseNum(text: string): NumParse {
  const t = text.trim()
  if (t === '') return { ok: false, why: '' }
  if (!NUM_RE.test(t)) return { ok: false, why: 'not a number — digits with an optional decimal point and sign' }
  const v = Number(t)
  if (!Number.isFinite(v)) return { ok: false, why: 'that value overflows a 64-bit float' }
  return { ok: true, v }
}

/** seconds → fixed 5 decimals, trailing zeros stripped ("17.16", "30"). */
function fmtSec(sec: number): string {
  let s = sec.toFixed(5)
  if (Number(s) >= 60) s = '0'
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '')
  return s
}

interface Dms {
  deg: number
  min: number
  sec: string
}

/** Decimal → DMS with five-decimal seconds and 60-carry. */
function toDms(v: number): Dms {
  const abs = Math.abs(v)
  let deg = Math.floor(abs)
  const minFloat = (abs - deg) * 60
  let min = Math.floor(minFloat)
  const secFloat = (minFloat - min) * 60
  let sec = secFloat.toFixed(5)
  if (Number(sec) >= 60) {
    sec = '0'
    min += 1
  }
  if (min >= 60) {
    min = 0
    deg += 1
  }
  return { deg, min, sec: fmtSec(Number(sec)) }
}

function hemiLetter(v: number, isLat: boolean): string {
  if (isLat) return v < 0 ? 'S' : 'N'
  return v < 0 ? 'W' : 'E'
}

function fmtDms(v: number, isLat: boolean, hemiLetters: boolean): string {
  const d = toDms(v)
  const sign = v < 0 ? '−' : '+'
  const tail = hemiLetters ? `${d.sec}″ ${hemiLetter(v, isLat)}` : `${d.sec}″`
  return `${sign === '+' && hemiLetters ? '' : sign}${d.deg}° ${d.min}′ ${tail}`
}

function fmtDm(v: number, isLat: boolean, hemiLetters: boolean, places: number): string {
  const abs = Math.abs(v)
  let deg = Math.floor(abs)
  let min = (abs - deg) * 60
  let m = min.toFixed(places)
  if (Number(m) >= 60) {
    m = (0).toFixed(places)
    deg += 1
    min = 0
  }
  const sign = v < 0 ? '−' : '+'
  const tail = hemiLetters ? `${m}′ ${hemiLetter(v, isLat)}` : `${m}′`
  return `${sign === '+' && hemiLetters ? '' : sign}${deg}° ${tail}`
}

// ------------------------------------------------------------------- sample ---

// Mount Everest-ish coordinates fill the decimal panel; the batch gets a few
// more real places (K2, Denali, Uluru, Sagrada Família).
const SAMPLE_BATCH = ['27.9881, 86.9250', '35.8825, 76.5133', '63.0695, -151.0074', '-25.3444, 131.0369', '41.4036, 2.1744'].join('\n')

interface CoordsDraft {
  batch: string
}

interface BatchRow {
  line: number
  ok: boolean
  lat?: number
  lon?: number
  why?: string
}

export function CoordsTool() {
  // Controls persist as settings; the batch list autosaves as a draft (both
  // keys are named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<CoordsSettings>('coords', DEFAULTS)
  const [draft, setDraft] = useDraft<CoordsDraft>(DRAFT_KEY, { batch: '' })
  const [linkCopied, setLinkCopied] = useState<string | null>(null)

  const setBatch = (v: string) => setDraft((d) => ({ ...d, batch: v.replace(/\r\n?/g, '\n') }))

  // Panel A side 1 — decimal inputs → DMS/DM readouts.
  const lat = parseNum(settings.latText)
  const lon = parseNum(settings.lonText)
  const latOk = lat.ok && Math.abs(lat.v) <= 90
  const lonOk = lon.ok && Math.abs(lon.v) <= 180
  const latError = settings.latText.trim() !== ''
    ? lat.ok ? (Math.abs(lat.v) <= 90 ? '' : 'latitude must be within ±90° — this value passes the pole') : lat.why
    : ''
  const lonError = settings.lonText.trim() !== ''
    ? lon.ok ? (Math.abs(lon.v) <= 180 ? '' : 'longitude must be within ±180° — this value wraps past the antimeridian') : lon.why
    : ''
  const decimalValid = latOk && lonOk && settings.latText.trim() !== '' && settings.lonText.trim() !== ''

  // Panel A side 2 — DMS fields → decimal readouts.
  function dmsToDecimal(degT: string, minT: string, secT: string, positive: boolean, isLat: boolean): NumParse {
    const deg = parseNum(degT)
    const min = parseNum(minT)
    const sec = parseNum(secT)
    if (degT.trim() === '' && minT.trim() === '' && secT.trim() === '') return { ok: false, why: '' }
    if (!deg.ok) return { ok: false, why: `degrees: ${deg.why || 'type a value'}` }
    if (!min.ok) return { ok: false, why: `minutes: ${min.why || 'type a value'}` }
    if (!sec.ok) return { ok: false, why: `seconds: ${sec.why || 'type a value'}` }
    if (deg.v < 0) return { ok: false, why: 'degrees are the magnitude — the hemisphere chip carries the sign' }
    if (min.v < 0 || min.v >= 60) return { ok: false, why: 'minutes must be between 0 and 60' }
    if (sec.v < 0 || sec.v >= 60) return { ok: false, why: 'seconds must be between 0 and 60' }
    const dec = (positive ? 1 : -1) * (deg.v + min.v / 60 + sec.v / 3600)
    if (isLat && Math.abs(dec) > 90) return { ok: false, why: 'that is past the pole — latitude must be within ±90°' }
    if (!isLat && Math.abs(dec) > 180) return { ok: false, why: 'longitude must be within ±180°' }
    return { ok: true, v: dec }
  }

  const latFromDms = dmsToDecimal(settings.dmsLatDeg, settings.dmsLatMin, settings.dmsLatSec, settings.dmsLatNorth, true)
  const lonFromDms = dmsToDecimal(settings.dmsLonDeg, settings.dmsLonMin, settings.dmsLonSec, settings.dmsLonEast, false)
  const dmsValid = latFromDms.ok && lonFromDms.ok

  // Panel B — link builders from the decimal panel.
  const linkLat = latOk ? lat.v.toFixed(settings.places) : ''
  const linkLon = lonOk ? lon.v.toFixed(settings.places) : ''
  const mapsUrl = decimalValid ? `https://www.google.com/maps?q=${linkLat},${linkLon}` : ''
  const osmUrl = decimalValid
    ? `https://www.openstreetmap.org/?mlat=${linkLat}&mlon=${linkLon}#map=15/${linkLat}/${linkLon}`
    : ''

  async function copyLink(id: string, url: string) {
    const ok = await copyWithFeedback(url)
    if (ok) {
      setLinkCopied(id)
      setTimeout(() => setLinkCopied(null), 1600)
    }
  }

  // Panel C — batch "lat, lon" lines.
  const BATCH_RE = /^([+-]?\d+(?:\.\d+)?)[,;\s]+([+-]?\d+(?:\.\d+)?)$/
  const rawLines = draft.batch.split('\n')
  const truncated = rawLines.length > BATCH_LIMIT
  const limited = rawLines.slice(0, BATCH_LIMIT)
  const rows: BatchRow[] = []
  let skippedEmpty = 0
  for (let i = 0; i < limited.length; i++) {
    const raw = (limited[i] ?? '').trim()
    if (raw === '') {
      skippedEmpty += 1
      continue
    }
    const m = BATCH_RE.exec(raw)
    if (!m) {
      rows.push({ line: i + 1, ok: false, why: 'expected two numbers — "lat, lon" separated by a comma, semicolon or space' })
      continue
    }
    const la = Number(m[1])
    const lo = Number(m[2])
    if (Math.abs(la) > 90) rows.push({ line: i + 1, ok: false, why: `latitude ${m[1]} is past ±90°` })
    else if (Math.abs(lo) > 180) rows.push({ line: i + 1, ok: false, why: `longitude ${m[2]} is past ±180°` })
    else rows.push({ line: i + 1, ok: true, lat: la, lon: lo })
  }
  const invalidRows = rows.filter((r) => !r.ok).length

  function fillSample() {
    set({ latText: '27.9881', lonText: '86.9250' })
    setBatch(SAMPLE_BATCH)
  }

  return (
    <div className="space-y-4">
      {/* Panel A — decimal ⇄ DMS */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <h2 className="text-sm font-semibold">Decimal ⇄ DMS ⇄ DM</h2>
          <div className="flex items-center gap-2">
            <Switch
              id="coords-hemi"
              data-testid="coords-hemi"
              checked={settings.hemiLetters}
              onCheckedChange={(v) => set({ hemiLetters: v === true })}
              aria-label="Show hemisphere letters instead of signs"
            />
            <Label htmlFor="coords-hemi" className="text-sm font-normal">
              hemisphere letters (N/S/E/W) instead of signs
            </Label>
          </div>
          <div className="flex min-w-48 items-center gap-2">
            <Label htmlFor="coords-places" className="shrink-0 text-sm font-normal">
              Decimal places: {settings.places}
            </Label>
            <Slider
              id="coords-places"
              data-testid="coords-places"
              min={3}
              max={7}
              step={1}
              value={[settings.places]}
              onValueChange={(v) => set({ places: v[0] ?? 5 })}
              aria-label="Decimal places for decimal-degree readouts"
            />
          </div>
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          {/* decimal → DMS */}
          <div className="space-y-3" data-testid="coords-decimal">
            <div>
              <div className="mb-1.5 flex items-center gap-1">
                <Label htmlFor="coords-decimal-lat">Decimal latitude</Label>
                <PasteButton target="the decimal fields" onPaste={(t) => {
                  const pair = t.trim().split(/[,;\s]+/)
                  if (pair.length === 2) set({ latText: pair[0] ?? '', lonText: pair[1] ?? '' })
                  else set({ latText: t.trim() })
                }} />
              </div>
              <Input
                id="coords-decimal-lat"
                data-testid="coords-decimal-lat"
                value={settings.latText}
                onChange={(e) => set({ latText: e.target.value })}
                inputMode="decimal"
                aria-label="Decimal latitude, negative for south"
                className="font-mono"
                autoComplete="off"
              />
              {latError && (
                <p className="mt-1 text-xs text-destructive" role="alert">
                  {latError}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="coords-decimal-lon">Decimal longitude</Label>
              <Input
                id="coords-decimal-lon"
                data-testid="coords-decimal-lon"
                value={settings.lonText}
                onChange={(e) => set({ lonText: e.target.value })}
                inputMode="decimal"
                aria-label="Decimal longitude, negative for west"
                className="mt-1.5 font-mono"
                autoComplete="off"
              />
              {lonError && (
                <p className="mt-1 text-xs text-destructive" role="alert">
                  {lonError}
                </p>
              )}
            </div>
            <div data-testid="coords-decimal-result">
              {decimalValid ? (
                <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Lat DMS</dt>
                  <dd className="font-mono">{fmtDms(lat.v, true, settings.hemiLetters)}</dd>
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Lat DM</dt>
                  <dd className="font-mono">{fmtDm(lat.v, true, settings.hemiLetters, settings.places)}</dd>
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Lon DMS</dt>
                  <dd className="font-mono">{fmtDms(lon.v, false, settings.hemiLetters)}</dd>
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Lon DM</dt>
                  <dd className="font-mono">{fmtDm(lon.v, false, settings.hemiLetters, settings.places)}</dd>
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">Type a latitude and longitude — DMS, DM and the links fill in live.</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Convention: zero and positive are N/E, negative S/W. Seconds round to exactly five decimals, with a carry
              when rounding lands on 60.
            </p>
          </div>

          {/* DMS → decimal */}
          <div className="space-y-3" data-testid="coords-dms">
            <div>
              <Label>DMS latitude</Label>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <DmsField id="lat-deg" label="degrees" value={settings.dmsLatDeg} onChange={(v) => set({ dmsLatDeg: v })} />
                <DmsField id="lat-min" label="minutes" value={settings.dmsLatMin} onChange={(v) => set({ dmsLatMin: v })} />
                <DmsField id="lat-sec" label="seconds" value={settings.dmsLatSec} onChange={(v) => set({ dmsLatSec: v })} />
                <div className="flex gap-1" role="group" aria-label="Latitude hemisphere">
                  {(
                    [
                      { id: 'N', on: settings.dmsLatNorth },
                      { id: 'S', on: !settings.dmsLatNorth },
                    ] as Array<{ id: string; on: boolean }>
                  ).map((c) => (
                    <Button
                      key={c.id}
                      type="button"
                      size="sm"
                      variant={c.on ? 'default' : 'outline'}
                      aria-pressed={c.on}
                      aria-label={`Latitude hemisphere ${c.id}`}
                      onClick={() => set({ dmsLatNorth: c.id === 'N' })}
                      className="min-h-9 min-w-11 rounded-full px-3"
                    >
                      {c.id}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label>DMS longitude</Label>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <DmsField id="lon-deg" label="degrees" value={settings.dmsLonDeg} onChange={(v) => set({ dmsLonDeg: v })} />
                <DmsField id="lon-min" label="minutes" value={settings.dmsLonMin} onChange={(v) => set({ dmsLonMin: v })} />
                <DmsField id="lon-sec" label="seconds" value={settings.dmsLonSec} onChange={(v) => set({ dmsLonSec: v })} />
                <div className="flex gap-1" role="group" aria-label="Longitude hemisphere">
                  {(
                    [
                      { id: 'E', on: settings.dmsLonEast },
                      { id: 'W', on: !settings.dmsLonEast },
                    ] as Array<{ id: string; on: boolean }>
                  ).map((c) => (
                    <Button
                      key={c.id}
                      type="button"
                      size="sm"
                      variant={c.on ? 'default' : 'outline'}
                      aria-pressed={c.on}
                      aria-label={`Longitude hemisphere ${c.id}`}
                      onClick={() => set({ dmsLonEast: c.id === 'E' })}
                      className="min-h-9 min-w-11 rounded-full px-3"
                    >
                      {c.id}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            <div data-testid="coords-dms-result">
              {latFromDms.ok && lonFromDms.ok ? (
                <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Decimal lat</dt>
                  <dd className="font-mono">{latFromDms.v.toFixed(settings.places)}</dd>
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Decimal lon</dt>
                  <dd className="font-mono">{lonFromDms.v.toFixed(settings.places)}</dd>
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground" role="status">
                  {(!latFromDms.ok && latFromDms.why) || (!lonFromDms.ok && lonFromDms.why) || 'Type degrees, minutes and seconds — the decimal readout fills in live.'}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Panel B — link builders */}
      <div className="rounded-xl border bg-card p-4">
        <h2 className="text-sm font-semibold">Map links from the decimal panel</h2>
        <div className="mt-3 space-y-2" data-testid="coords-links">
          {decimalValid ? (
            <>
              {(
                [
                  { id: 'maps', label: 'Google Maps', url: mapsUrl },
                  { id: 'osm', label: 'OpenStreetMap', url: osmUrl },
                ] as Array<{ id: string; label: string; url: string }>
              ).map((l) => (
                <div key={l.id} className="flex flex-wrap items-center gap-2 rounded-lg border bg-background px-3 py-2">
                  <p className="text-sm font-medium">{l.label}</p>
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground" title={l.url}>
                    {l.url}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    onClick={() => copyLink(l.id, l.url)}
                    aria-label={`Copy the ${l.label} link`}
                  >
                    {linkCopied === l.id ? (
                      <Check className="size-3.5 text-primary" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    {linkCopied === l.id ? 'Copied' : 'Copy'}
                  </Button>
                  <Button asChild variant="outline" size="sm" className="min-h-[44px]">
                    <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.label} in a new tab`}>
                      <ArrowUpRight className="size-3.5" aria-hidden="true" /> Open
                    </a>
                  </Button>
                </div>
              ))}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">The Google Maps and OpenStreetMap links build live from the decimal fields above.</p>
          )}
        </div>
      </div>

      {/* Panel C — batch */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-sm font-semibold">Batch — &quot;lat, lon&quot; per line</h2>
          <div className="ml-auto flex items-center gap-2">
            <PasteButton target="the batch panel" onPaste={setBatch} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="coords-sample"
              onClick={fillSample}
            >
              Try a sample
            </Button>
            {draft.batch && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setBatch('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Textarea
          id="coords-batch-input"
          data-testid="coords-batch-input"
          value={draft.batch}
          onChange={(e) => setBatch(e.target.value)}
          placeholder={'27.9881, 86.9250\n-25.3444, 131.0369'}
          aria-label="Batch coordinates, one lat, lon pair per line, up to 200"
          className="mt-2 min-h-24 font-mono text-sm"
        />
        <p className="mt-1.5 text-xs text-muted-foreground" role="status" aria-live="polite">
          {rows.length} pair{rows.length === 1 ? '' : 's'} read
          {invalidRows > 0 ? `, ${invalidRows} flagged invalid` : ''}
          {skippedEmpty > 0 ? `, ${skippedEmpty} empty line${skippedEmpty === 1 ? '' : 's'} skipped` : ''}
          {truncated ? ` — showing the first ${BATCH_LIMIT} of ${rawLines.length} lines` : ''}
        </p>
        {rows.length > 0 && (
          <div className="mt-2 max-h-96 overflow-y-auto rounded-lg border" data-testid="coords-batch-table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-10">#</TableHead>
                  <TableHead scope="col">Input</TableHead>
                  <TableHead scope="col">Latitude DMS</TableHead>
                  <TableHead scope="col">Longitude DMS</TableHead>
                  <TableHead scope="col">DM pair</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.line}>
                    <TableCell className="tabular-nums text-muted-foreground">{r.line}</TableCell>
                    {r.ok && r.lat !== undefined && r.lon !== undefined ? (
                      <>
                        <TableCell className="font-mono text-xs">{r.lat}, {r.lon}</TableCell>
                        <TableCell className="whitespace-normal font-mono text-xs">{fmtDms(r.lat, true, settings.hemiLetters)}</TableCell>
                        <TableCell className="whitespace-normal font-mono text-xs">{fmtDms(r.lon, false, settings.hemiLetters)}</TableCell>
                        <TableCell className="whitespace-normal font-mono text-xs">
                          {fmtDm(r.lat, true, settings.hemiLetters, settings.places)},{' '}
                          {fmtDm(r.lon, false, settings.hemiLetters, settings.places)}
                        </TableCell>
                      </>
                    ) : (
                      <TableCell colSpan={4} className="whitespace-normal text-xs">
                        <span className="font-mono">{(limited[r.line - 1] ?? '').trim()}</span> — invalid: {r.why}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground" data-testid="coords-honesty">
          Pairing note: coordinates read from a photo&apos;s GPS block — EXIF Studio prints them as plain decimals —
          paste straight into the decimal fields or this batch. Hemisphere letters follow the sign convention (zero and
          positive are N/E); DMS here is degree/minute/second with five-decimal seconds, DM is degrees plus decimal
          minutes.
        </p>
      </div>

      <PrivacyStrip detail="Every conversion runs in this tab — the map links are strings this page builds, not requests it makes. The batch list autosaves to this browser only (a localStorage draft, sow-coords-draft-v1) and the display choices and typed fields in sow-coords-settings-v1; Clear wipes the draft." />
    </div>
  )
}

function DmsField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <Input
        id={`coords-dms-${id}`}
        data-testid={`coords-dms-${id}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        aria-label={`DMS ${label}`}
        className="w-20 font-mono"
        autoComplete="off"
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </span>
  )
}
