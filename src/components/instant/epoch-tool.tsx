'use client'

// Epoch Converter — timestamps to dates and back, plus a batch table, all
// computed in this tab with the browser's Date and Intl.
//
// (A) A numeric timestamp auto-detects seconds vs milliseconds (twelve or
// more digits reads as milliseconds, eleven or fewer as seconds — the toggle
// can override, and the assumption in force is stated, never hidden). The
// card shows ISO 8601 UTC, the same instant with the device's UTC offset and
// IANA zone name, a local readable string, the weekday, the day-of-year, the
// ISO-8601 week number (proper Thursday-based math — January 1 is NOT always
// week 1 and the week-year can differ from the calendar year), the relative
// distance phrased like the JWT tool ("in 3 h 12 m"), and a leap-year verdict
// for the local year.
//
// (B) datetime-local back-conversion with a local/UTC choice: the same typed
// wall-clock fields give different epochs depending on the zone they are read
// in — the panel says which zone is in force.
//
// (C) Batch: one timestamp per line, up to 200. Invalid lines are flagged
// with their own reason and never stop the run; empty lines are skipped and
// counted.
//
// Honesty: this tool handles the full double-precision Date range (±8.64 ×
// 10¹⁵ ms, roughly ±275,760 years), which is far wider than the signed 32-bit
// time_t that overflows at 2,147,483,647 seconds = 2038-01-19T03:14:07Z — the
// sample includes that exact value and its first overflowed second. Nothing
// leaves the device; there is no request code on this page.

import { useEffect, useState } from 'react'
import { Check, Copy, TimerReset } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

const DRAFT_KEY = 'sow-epoch-draft-v1'
const BATCH_LIMIT = 200
/** Date's real range: ±8.64 × 10¹⁵ ms from 1970 (ECMA-262). */
const MS_LIMIT = 8.64e15

// Control settings (sow-epoch-settings-v1): the unit assumption for panel A
// and the batch, and the zone the reverse panel reads wall-clock fields in.
type UnitChoice = 'auto' | 's' | 'ms'
type ZoneChoice = 'local' | 'utc'

interface EpochSettings {
  unit: UnitChoice
  zone: ZoneChoice
}

const DEFAULTS: EpochSettings = {
  unit: 'auto',
  zone: 'local',
}

// ------------------------------------------------------------- time helpers ---

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** jwt-tool's relative phrasing: two biggest units, "in 3 h 12 m" / "5 d ago". */
function relTime(deltaMs: number, now: number | null): string {
  if (now === null) return '—'
  const past = deltaMs < 0
  let s = Math.floor(Math.abs(deltaMs) / 1000)
  if (s < 5) return 'just now'
  const d = Math.floor(s / 86400)
  s -= d * 86400
  const h = Math.floor(s / 3600)
  s -= h * 3600
  const m = Math.floor(s / 60)
  s -= m * 60
  const parts: string[] = []
  if (d) parts.push(`${d} d`)
  if (h) parts.push(`${h} h`)
  if (m) parts.push(`${m} m`)
  if (!parts.length) parts.push(`${s} s`)
  const text = parts.slice(0, 2).join(' ')
  return past ? `${text} ago` : `in ${text}`
}

/** ISO 8601 with the device offset, e.g. 2024-05-01T14:30:00 UTC+02:00. */
function localIso(d: Date): string {
  const off = -d.getTimezoneOffset()
  const sign = off >= 0 ? '+' : '-'
  const abs = Math.abs(off)
  const offset = `UTC${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`
  return (
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` +
    `T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())} ${offset}`
  )
}

/** Day of the local calendar year, 1-based. */
function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 1)
  return Math.floor((d.getTime() - start.getTime()) / 86400000) + 1
}

/** ISO-8601 week: the week containing the year's first Thursday is week 1,
 *  weeks start Monday, and the week-year belongs to that Thursday's year. */
function isoWeek(date: Date): { week: number; year: number } {
  const t = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7)) // move to this week's Thursday
  const isoYear = t.getFullYear()
  const week1 = new Date(isoYear, 0, 4)
  week1.setDate(week1.getDate() + 3 - ((week1.getDay() + 6) % 7)) // first Thursday
  const week = 1 + Math.round((t.getTime() - week1.getTime()) / (7 * 86400000))
  return { week, year: isoYear }
}

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function deviceZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'the device zone'
  } catch {
    return 'the device zone'
  }
}

// ------------------------------------------------------------------ parsing ---

type Parsed =
  | { ok: true; ms: number; assumed: 's' | 'ms' }
  | { ok: false; why: string }

function parseTimestamp(raw: string, unit: UnitChoice): Parsed {
  const t = raw.trim()
  if (t === '') return { ok: false, why: 'empty line' }
  if (!/^[+-]?\d+$/.test(t)) {
    return { ok: false, why: 'not a plain integer — a timestamp is an optional minus and digits only' }
  }
  const n = Number(t)
  if (!Number.isFinite(n)) {
    return { ok: false, why: 'that value is too large for a 64-bit float' }
  }
  const digits = t.replace(/^[+-]/, '').length
  const assumed: 's' | 'ms' = unit === 'auto' ? (digits >= 12 ? 'ms' : 's') : unit
  const ms = assumed === 's' ? n * 1000 : n
  if (!Number.isFinite(ms) || Math.abs(ms) > MS_LIMIT) {
    return {
      ok: false,
      why: `outside the Date range (±8.64 × 10¹⁵ ms from 1970, about ±275,760 years)`,
    }
  }
  return { ok: true, ms, assumed }
}

// ------------------------------------------------------------------- sample ---

// Real timestamps, computed from fixed Date.UTC values — including the exact
// second the 32-bit time_t world ends, and its first overflowed second.
const SAMPLE_BATCH = [
  '0',
  String(Math.floor(Date.UTC(1969, 6, 20, 20, 17, 40) / 1000)), // Moon landing, pre-epoch → negative
  String(Math.floor(Date.UTC(2000, 0, 1) / 1000)), // Y2K midnight
  String(Math.floor(Date.UTC(2024, 1, 29, 12) / 1000)), // leap day
  '2147483647', // 2038-01-19T03:14:07Z — the 32-bit wall
  '2147483648', // one second past it
  '1234567890123', // 13 digits → auto-detects milliseconds
].join('\n')

interface EpochDraft {
  batch: string
}

type BatchRow =
  | { line: number; raw: string; ok: true; ms: number; assumed: 's' | 'ms' }
  | { line: number; raw: string; ok: false; why: string }

export function EpochTool() {
  // Controls persist as settings; the batch textarea autosaves as a draft
  // (both keys are named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<EpochSettings>('epoch', DEFAULTS)
  const [draft, setDraft] = useDraft<EpochDraft>(DRAFT_KEY, { batch: '' })

  // Panel A input is a quick number, not long-lived content — plain state,
  // seeded with "now" on mount so the card has something to say.
  const [tsInput, setTsInput] = useState('')
  const [reverseInput, setReverseInput] = useState('')
  const [copied, setCopied] = useState(false)
  // `now` starts null so no time-dependent string is rendered during SSR —
  // the server's clock and the device's clock would disagree.
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    setTsInput((prev) => (prev === '' ? String(Math.floor(Date.now() / 1000)) : prev))
    setReverseInput((prev) => {
      if (prev !== '') return prev
      const d = new Date()
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`
    })
    const t = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(t)
  }, [])

  const setBatch = (v: string) => setDraft((d) => ({ ...d, batch: v.replace(/\r\n?/g, '\n') }))

  // Panel A — parse and derive.
  const parsedTs = tsInput.trim() === '' ? null : parseTimestamp(tsInput, settings.unit)
  const tsDate = parsedTs && parsedTs.ok ? new Date(parsedTs.ms) : null
  const tzName = deviceZone()

  async function copyUtc() {
    if (!tsDate) return
    const ok = await copyWithFeedback(tsDate.toISOString())
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  // Panel B — datetime-local back-conversion.
  const REV_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/
  let reverseMs: number | null = null
  let reverseError: string | null = null
  const revMatch = REV_RE.exec(reverseInput.trim())
  if (reverseInput.trim() !== '' && !revMatch) {
    reverseError = 'use the datetime-local shape — yyyy-mm-ddThh:mm (or pick it with the picker)'
  } else if (revMatch) {
    const y = Number(revMatch[1])
    const mo = Number(revMatch[2])
    const d = Number(revMatch[3])
    const h = Number(revMatch[4])
    const mi = Number(revMatch[5])
    const ms =
      settings.zone === 'local'
        ? new Date(y, mo - 1, d, h, mi).getTime()
        : Date.UTC(y, mo - 1, d, h, mi)
    if (Number.isFinite(ms) && Math.abs(ms) <= MS_LIMIT) {
      reverseMs = ms
    } else {
      reverseError = 'outside the Date range (±8.64 × 10¹⁵ ms from 1970)'
    }
  }

  // Panel C — batch, first BATCH_LIMIT lines, invalid rows never stop the run.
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
    const res = parseTimestamp(raw, settings.unit)
    if (res.ok) rows.push({ line: i + 1, raw, ok: true, ms: res.ms, assumed: res.assumed })
    else rows.push({ line: i + 1, raw, ok: false, why: res.why })
  }
  const invalidCount = rows.filter((r) => !r.ok).length

  return (
    <div className="space-y-4">
      {/* unit assumption chips */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border bg-card p-4" role="group" aria-label="Unit assumption">
        <h2 className="text-sm font-semibold">Timestamp unit</h2>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'auto', label: 'Auto-detect', hint: '12+ digits read as milliseconds' },
              { id: 's', label: 'Seconds', hint: 'force seconds' },
              { id: 'ms', label: 'Milliseconds', hint: 'force milliseconds' },
            ] as Array<{ id: UnitChoice; label: string; hint: string }>
          ).map((c) => (
            <Button
              key={c.id}
              type="button"
              size="sm"
              variant={settings.unit === c.id ? 'default' : 'outline'}
              aria-pressed={settings.unit === c.id}
              data-testid={`epoch-unit-${c.id}`}
              title={c.hint}
              onClick={() => set({ unit: c.id })}
              className="min-h-11 rounded-full px-4"
            >
              {c.label}
            </Button>
          ))}
        </div>
        <p className="ml-auto text-xs text-muted-foreground">auto-detect: 12+ digits → milliseconds, 11 or fewer → seconds</p>
      </div>

      {/* Panel A — timestamp → date */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-sm font-semibold">Timestamp → date</h2>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-[44px]"
              data-testid="epoch-now"
              onClick={() => setTsInput(String(Math.floor(Date.now() / 1000)))}
            >
              <TimerReset className="size-3.5" aria-hidden="true" /> Now
            </Button>
            {tsInput && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setTsInput('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <div className="mt-2 max-w-md">
          <Label htmlFor="epoch-input">Timestamp (seconds or milliseconds)</Label>
          <Input
            id="epoch-input"
            data-testid="epoch-input"
            value={tsInput}
            onChange={(e) => setTsInput(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            placeholder="e.g. 1714570400 or 1714570400000"
            aria-label="Unix timestamp, seconds or milliseconds"
            aria-describedby="epoch-input-hint"
            className="mt-1.5 font-mono"
          />
          <p id="epoch-input-hint" className="mt-1 text-xs text-muted-foreground" aria-live="polite">
            {parsedTs && parsedTs.ok
              ? `reading as ${parsedTs.assumed === 'ms' ? 'milliseconds' : 'seconds'} (${tsInput.trim().replace(/^[+-]/, '').length} digits${settings.unit === 'auto' ? ', auto-detected' : `, forced by the ${settings.unit === 'ms' ? 'milliseconds' : 'seconds'} chip`})`
              : 'digits only — the assumption is stated above the results'}
          </p>
        </div>

        <div className="mt-3" data-testid="epoch-result">
          {tsDate ? (
            <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">ISO 8601 UTC</dt>
              <dd className="break-all font-mono text-xs sm:text-sm">{tsDate.toISOString()}</dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">{tzName}</dt>
              <dd className="break-all font-mono text-xs sm:text-sm">{localIso(tsDate)}</dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Local readable</dt>
              <dd className="break-all text-xs sm:text-sm">
                {tsDate.toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' })}
              </dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Weekday</dt>
              <dd>{WEEKDAYS[tsDate.getDay()]} (local calendar)</dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Day of year</dt>
              <dd>
                day {dayOfYear(tsDate)} of {tsDate.getFullYear()}
              </dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">ISO week</dt>
              <dd>
                week {isoWeek(tsDate).week} of ISO year {isoWeek(tsDate).year}
                {isoWeek(tsDate).year !== tsDate.getFullYear() && ' — the week-year differs from the calendar year'}
              </dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Distance from now</dt>
              <dd>{relTime(tsDate.getTime() - (now ?? 0), now)}</dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Leap year</dt>
              <dd>
                {tsDate.getFullYear()} is{' '}
                {isLeapYear(tsDate.getFullYear()) ? 'a leap year (366 days)' : 'not a leap year (365 days)'}
              </dd>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">
              {parsedTs && !parsedTs.ok ? parsedTs.why : 'Type a timestamp above — every readout fills in live.'}
            </p>
          )}
        </div>
        <div className="mt-3">
          <Button type="button" size="sm" className="min-h-[44px]" onClick={copyUtc} disabled={!tsDate} data-testid="epoch-copy">
            {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy ISO UTC'}
          </Button>
        </div>
      </div>

      {/* Panel B — date → timestamp */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-sm font-semibold">Date → timestamp</h2>
          <div className="flex gap-2" role="group" aria-label="Zone the fields are read in">
            {(
              [
                { id: 'local', label: 'Device zone' },
                { id: 'utc', label: 'UTC' },
              ] as Array<{ id: ZoneChoice; label: string }>
            ).map((c) => (
              <Button
                key={c.id}
                type="button"
                size="sm"
                variant={settings.zone === c.id ? 'default' : 'outline'}
                aria-pressed={settings.zone === c.id}
                data-testid={`epoch-zone-${c.id}`}
                onClick={() => set({ zone: c.id })}
                className="min-h-11 rounded-full px-4"
              >
                {c.label}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-2 max-w-md">
          <Label htmlFor="epoch-reverse-input">Date and time</Label>
          <Input
            id="epoch-reverse-input"
            data-testid="epoch-reverse-input"
            type="datetime-local"
            value={reverseInput}
            onChange={(e) => setReverseInput(e.target.value)}
            aria-label="Date and time to convert to a timestamp"
            className="mt-1.5 font-mono"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            the same wall-clock fields read differently per zone — this panel reads them in{' '}
            {settings.zone === 'local' ? `the device zone (${tzName})` : 'UTC'}
          </p>
        </div>
        <div className="mt-3" data-testid="epoch-reverse-result">
          {reverseMs !== null ? (
            <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Seconds</dt>
              <dd className="font-mono">{Math.floor(reverseMs / 1000)}</dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">Milliseconds</dt>
              <dd className="font-mono">{reverseMs}</dd>
              <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">That instant in UTC</dt>
              <dd className="font-mono">{new Date(reverseMs).toISOString()}</dd>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">
              {reverseError ?? 'Pick a date — the seconds and milliseconds fill in live.'}
            </p>
          )}
        </div>
      </div>

      {/* Panel C — batch */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-sm font-semibold">Batch — one timestamp per line</h2>
          <div className="ml-auto flex items-center gap-2">
            <PasteButton target="the batch panel" onPaste={setBatch} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="epoch-sample"
              onClick={() => setBatch(SAMPLE_BATCH)}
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
          id="epoch-batch-input"
          data-testid="epoch-batch-input"
          value={draft.batch}
          onChange={(e) => setBatch(e.target.value)}
          placeholder={'2147483647\n1234567890123\n0\n-14182740'}
          aria-label="Batch timestamps, one per line, up to 200"
          className="mt-2 min-h-28 font-mono text-sm"
        />
        <p className="mt-1.5 text-xs text-muted-foreground" role="status" aria-live="polite">
          {rows.length} line{rows.length === 1 ? '' : 's'} read
          {invalidCount > 0 ? `, ${invalidCount} flagged invalid` : ''}
          {skippedEmpty > 0 ? `, ${skippedEmpty} empty line${skippedEmpty === 1 ? '' : 's'} skipped` : ''}
          {truncated ? ` — showing the first ${BATCH_LIMIT} of ${rawLines.length} lines` : ''}
        </p>
        {rows.length > 0 && (
          <div className="mt-2 max-h-96 overflow-y-auto rounded-lg border" data-testid="epoch-batch-table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-10">#</TableHead>
                  <TableHead scope="col">Input</TableHead>
                  <TableHead scope="col">UTC</TableHead>
                  <TableHead scope="col">Local</TableHead>
                  <TableHead scope="col">Relative</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.line}>
                    <TableCell className="tabular-nums text-muted-foreground">{r.line}</TableCell>
                    {r.ok ? (
                      <>
                        <TableCell className="font-mono text-xs">{r.raw}</TableCell>
                        <TableCell className="whitespace-normal break-all font-mono text-xs">{new Date(r.ms).toISOString()}</TableCell>
                        <TableCell className="whitespace-normal text-xs">
                          {new Date(r.ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })}
                        </TableCell>
                        <TableCell className="text-xs">{relTime(r.ms - (now ?? 0), now)}</TableCell>
                      </>
                    ) : (
                      <TableCell colSpan={4} className="whitespace-normal text-xs">
                        <span className="font-mono">{r.raw}</span> — invalid: {r.why}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground" data-testid="epoch-honesty">
          Range honesty: signed 32-bit time_t overflows at 2,147,483,647 seconds = 2038-01-19T03:14:07Z — the sample
          includes that value and its first overflowed second. This tool uses the full double-precision Date range
          (±8.64 × 10¹⁵ ms, roughly ±275,760 years), so pre-1970 negatives and far-future values work. Weekday, local
          strings and the relative column follow your device&apos;s clock and zone.
        </p>
      </div>

      <PrivacyStrip detail="Every conversion runs in this tab — nothing is sent anywhere. The batch list autosaves to this browser only (a localStorage draft, sow-epoch-draft-v1) and the unit and zone chips in sow-epoch-settings-v1; Clear wipes the draft." />
    </div>
  )
}
