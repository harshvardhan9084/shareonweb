'use client'

// Transfer Time — size in, speed in, time out, all computed in this tab as
// you type. The math is one multiplication and one division; the honest work
// is in the units, because this is the page where the classic trap does its
// damage: connection speeds are quoted in BITS (Mb) while file sizes are
// quoted in BYTES (MB) — 8 bits = 1 byte — and every label here says which
// is which, fully spelled out ("Mbit/s", "MB").
//
// Conventions, stated on the page rather than hidden: sizes use the DECIMAL
// ladder (1 KB = 1000 B, 1 GB = 1000³ B — the storage-industry convention,
// so the numbers match what a drive box promises); speeds use the same
// decimal ladder (1 Mbit/s = 10⁶ bit/s). The result shows the intermediate
// math (bytes → ×8 → bits → ÷ speed → seconds), a precise clock
// ("1 h 23 m 45 s"; sub-second waits show milliseconds) and the same answer
// in plain words ("About 4 minutes 30 seconds at 50 Mbit/s").
//
// Edge cases handled politely: empty inputs show an idle hint, a speed of
// zero is refused with the reason named, an empty file takes no time — and
// nothing is ever NaN. A reference table converts common sizes at the
// CURRENT speed, and the overhead note says plainly that real transfers
// lose some throughput to protocol chatter and network variance: the number
// is the best case, not a promise.
//
// Nothing persists: no localStorage key, no fetch — reload resets the fields.

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PrivacyStrip } from '@/components/instant/instant-kit'

// ------------------------------------------------------------------ units ---

type SizeUnit = 'B' | 'KB' | 'MB' | 'GB' | 'TB'
type SpeedUnit = 'bit/s' | 'Kbit/s' | 'Mbit/s' | 'Gbit/s'

// DECIMAL convention, stated on the page: 1 KB = 1000 B, 1 MB = 1000² B,
// 1 GB = 1000³ B, 1 TB = 1000⁴ B. Speeds follow the same ladder.
const SIZE_FACTOR: Record<SizeUnit, number> = { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12 }
const SPEED_FACTOR: Record<SpeedUnit, number> = { 'bit/s': 1, 'Kbit/s': 1e3, 'Mbit/s': 1e6, 'Gbit/s': 1e9 }

const SIZE_OPTIONS: Array<{ value: SizeUnit; label: string }> = [
  { value: 'B', label: 'B — bytes' },
  { value: 'KB', label: 'KB — kilobytes (1000 B)' },
  { value: 'MB', label: 'MB — megabytes (1000 KB)' },
  { value: 'GB', label: 'GB — gigabytes (1000 MB)' },
  { value: 'TB', label: 'TB — terabytes (1000 GB)' },
]

const SPEED_OPTIONS: Array<{ value: SpeedUnit; label: string }> = [
  { value: 'bit/s', label: 'bit/s — bits per second' },
  { value: 'Kbit/s', label: 'Kbit/s — kilobits per second (1000 bit/s)' },
  { value: 'Mbit/s', label: 'Mbit/s — megabits per second (1000 Kbit/s)' },
  { value: 'Gbit/s', label: 'Gbit/s — gigabits per second (1000 Mbit/s)' },
]

// The reference shelf: common sizes, converted at the CURRENT speed.
const REFERENCE: Array<{ label: string; note: string; bytes: number }> = [
  { label: '100 MB', note: 'a phone photo album', bytes: 100e6 },
  { label: '700 MB', note: 'a CD', bytes: 700e6 },
  { label: '1 GB', note: 'a movie stream download', bytes: 1e9 },
  { label: '4.7 GB', note: 'a DVD', bytes: 4.7e9 },
  { label: '25 GB', note: 'a single-layer Blu-ray', bytes: 25e9 },
  { label: '50 GB', note: 'a dual-layer Blu-ray, a game install', bytes: 50e9 },
]

// ----------------------------------------------------------------- parsing ---

type NumParse = { ok: true; v: number } | { ok: false; why: string }

const PLAIN_NUM = /^[0-9]+(\.[0-9]+)?$/

/** Plain positive decimal; `why === ''` means "empty input", not an error. */
function parsePositive(text: string): NumParse {
  const t = text.trim()
  if (t === '') return { ok: false, why: '' }
  if (!PLAIN_NUM.test(t)) {
    return {
      ok: false,
      why: 'Digits with an optional decimal point — no sign, no commas: a size and a speed are plain positive numbers.',
    }
  }
  const v = Number(t)
  if (!Number.isFinite(v)) {
    return { ok: false, why: 'That value overflows — try something smaller.' }
  }
  return { ok: true, v }
}

// --------------------------------------------------------------- formatting ---

/** Thousands separators with a fixed comma — never locale-dependent, so the
 *  server render and the client always agree. */
function groupInt(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** Honest quantity formatting: grouped integers, decimals trimmed to where
 *  the digits end, exponential for values too small for plain text. */
function formatQty(n: number): string {
  if (!Number.isFinite(n)) return '—'
  if (Number.isInteger(n)) return groupInt(n)
  const fixed = n.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')
  return fixed === '0' ? n.toExponential(2) : fixed
}

/** One decimal, trailing ".0" trimmed: 45.46 → "45.5", 12 → "12". */
function trim1(n: number): string {
  return n.toFixed(1).replace(/\.0$/, '')
}

/** Seconds for the intermediate-math line: full precision where the digits
 *  end, never a rounded "0" for a real (if tiny) wait. */
function formatSecondsRaw(s: number): string {
  if (s >= 1) return formatQty(s)
  if (s >= 1e-6) return s.toFixed(9).replace(/0+$/, '').replace(/\.$/, '')
  const t = s.toFixed(12).replace(/0+$/, '').replace(/\.$/, '')
  return t === '0' ? '< 0.000000000001' : t
}

/** The precise clock: "1 h 23 m 45 s", sub-second in milliseconds, days for
 *  the absurdly slow. Composite forms round to whole seconds FIRST so no
 *  unit ever reads "60". */
function formatClock(seconds: number): string {
  if (seconds < 1) {
    const ms = seconds * 1000
    if (ms < 0.1) return '< 0.1 ms'
    if (ms < 10) return `${trim1(ms)} ms`
    const rounded = Math.round(ms)
    if (rounded >= 1000) return `${trim1(seconds)} s`
    return `${groupInt(rounded)} ms`
  }
  if (seconds < 60) return `${trim1(seconds)} s`
  const total = Math.round(seconds)
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const parts: string[] = []
  if (d > 0) parts.push(`${groupInt(d)} d`)
  if (h > 0 || d > 0) parts.push(`${h} h`)
  if (m > 0 || h > 0 || d > 0) parts.push(`${m} m`)
  parts.push(`${s} s`)
  return parts.join(' ')
}

function plural(n: number, word: string): string {
  return n === 1 ? word : `${word}s`
}

/** The same answer in plain words: "About 4 minutes 30 seconds at 50 Mbit/s."
 *  Precision lives in the clock; at hour scale and up the words drop the
 *  tail units. */
function formatWords(seconds: number, speedText: string): string {
  const at = ` at ${speedText}.`
  if (seconds < 1) {
    const ms = seconds * 1000
    if (ms < 0.1) return `Less than 0.1 milliseconds${at}`
    return `About ${trim1(ms)} milliseconds${at}`
  }
  if (seconds < 60) {
    const shown = trim1(seconds)
    return `About ${shown} ${plural(Number(shown), 'second')}${at}`
  }
  const total = Math.round(seconds)
  const d = Math.floor(total / 86400)
  const h = Math.floor((total % 86400) / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (d >= 365) {
    const years = Math.round(d / 365.25)
    return `About ${groupInt(years)} ${plural(years, 'year')}${at}`
  }
  if (d > 0) {
    const hh = h > 0 ? ` ${h} ${plural(h, 'hour')}` : ''
    return `About ${groupInt(d)} ${plural(d, 'day')}${hh}${at}`
  }
  if (h > 0) {
    const mm = m > 0 ? ` ${m} ${plural(m, 'minute')}` : ''
    return `About ${h} ${plural(h, 'hour')}${mm}${at}`
  }
  const ss = s > 0 ? ` ${s} ${plural(s, 'second')}` : ''
  return `About ${m} ${plural(m, 'minute')}${ss}${at}`
}

// -------------------------------------------------------------- the state ---

type TransferState =
  | { kind: 'idle'; why: string }
  | { kind: 'error'; why: string }
  | { kind: 'zero' }
  | {
      kind: 'ok'
      bytes: number
      bits: number
      bps: number
      seconds: number
      sizeText: string
      speedText: string
    }

function transferState(sizeRaw: string, sizeUnit: SizeUnit, speedRaw: string, speedUnit: SpeedUnit): TransferState {
  const size = parsePositive(sizeRaw)
  const speed = parsePositive(speedRaw)
  const sizeEmpty = !size.ok && size.why === ''
  const speedEmpty = !speed.ok && speed.why === ''
  if (sizeEmpty && speedEmpty) {
    return { kind: 'idle', why: 'Enter a file size and a connection speed — the clock fills in as you type.' }
  }
  if (!size.ok && size.why !== '') return { kind: 'error', why: size.why }
  if (!speed.ok && speed.why !== '') return { kind: 'error', why: speed.why }
  if (sizeEmpty) return { kind: 'idle', why: 'Now the file size — the clock fills in as you type.' }
  if (speedEmpty) return { kind: 'idle', why: 'Now the connection speed — the clock fills in as you type.' }
  const sizeValue = size.ok ? size.v : 0
  const speedValue = speed.ok ? speed.v : 0
  if (speedValue === 0) {
    return { kind: 'error', why: 'A speed of 0 bit/s never moves anything — enter a positive speed.' }
  }
  if (sizeValue === 0) {
    return { kind: 'zero' }
  }
  const bytes = sizeValue * SIZE_FACTOR[sizeUnit]
  const bits = bytes * 8
  const bps = speedValue * SPEED_FACTOR[speedUnit]
  const seconds = bits / bps
  return {
    kind: 'ok',
    bytes,
    bits,
    bps,
    seconds,
    sizeText: `${formatQty(sizeValue)} ${sizeUnit}`,
    speedText: `${formatQty(speedValue)} ${speedUnit}`,
  }
}

// ------------------------------------------------------------------ sample ---

const SAMPLE_SIZE = '25'
const SAMPLE_SIZE_UNIT: SizeUnit = 'GB'
const SAMPLE_SPEED = '50'
const SAMPLE_SPEED_UNIT: SpeedUnit = 'Mbit/s'

// ------------------------------------------------------------------- tool ---

export function TransferTimeTool() {
  const [size, setSize] = useState('')
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>('MB')
  const [speed, setSpeed] = useState('')
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>('Mbit/s')

  const state = transferState(size, sizeUnit, speed, speedUnit)

  // The reference table needs only the speed, valid or not.
  const speedParsed = parsePositive(speed)
  const speedOk = speedParsed.ok && speedParsed.v > 0
  const refBps = speedOk && speedParsed.ok ? speedParsed.v * SPEED_FACTOR[speedUnit] : 0
  const refSpeedText = speedParsed.ok ? `${formatQty(speedParsed.v)} ${speedUnit}` : ''

  const setSample = () => {
    setSize(SAMPLE_SIZE)
    setSizeUnit(SAMPLE_SIZE_UNIT)
    setSpeed(SAMPLE_SPEED)
    setSpeedUnit(SAMPLE_SPEED_UNIT)
  }

  const clearAll = () => {
    setSize('')
    setSpeed('')
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card p-4" role="group" aria-label="Transfer time inputs">
        <h2 className="text-sm font-semibold">Inputs</h2>
        <p className="text-xs text-muted-foreground">size ÷ speed, with the units telling the truth — everything computes live</p>
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="transfer-sample" onClick={setSample}>
            Try a sample
          </Button>
          {(size || speed) && (
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="transfer-clear" onClick={clearAll}>
              Clear
            </Button>
          )}
        </div>
      </div>

      <p className="rounded-xl border bg-muted/40 px-4 py-3 text-sm leading-relaxed" data-testid="transfer-trap">
        <span className="font-semibold">The classic trap, named:</span> connection speeds are quoted in{' '}
        <span className="font-semibold">bits</span> (Mb) while file sizes are quoted in{' '}
        <span className="font-semibold">bytes</span> (MB) — 8 bits = 1 byte, so a 50 Mbit/s line moves at most
        6.25 MB per second. Both selects below spell out which is which, fully.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="transfer-size">File size — bytes: B, KB, MB, GB, TB</Label>
          <div className="flex gap-2">
            <Input
              id="transfer-size"
              data-testid="transfer-size"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              placeholder="e.g. 25"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              aria-label="File size value"
              className="h-11 min-w-0 flex-1 font-mono tabular-nums"
            />
            <Select value={sizeUnit} onValueChange={(v) => setSizeUnit(v as SizeUnit)}>
              <SelectTrigger
                id="transfer-size-unit"
                data-testid="transfer-size-unit"
                aria-label="File size unit (bytes)"
                className="h-11 w-[11rem] shrink-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SIZE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Decimal: 1 MB = 1000 KB = 1000² B — BYTES, what the file manager shows.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="transfer-speed">Connection speed — bits per second: bit/s, Kbit/s, Mbit/s, Gbit/s</Label>
          <div className="flex gap-2">
            <Input
              id="transfer-speed"
              data-testid="transfer-speed"
              value={speed}
              onChange={(e) => setSpeed(e.target.value)}
              placeholder="e.g. 50"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              aria-label="Connection speed value"
              className="h-11 min-w-0 flex-1 font-mono tabular-nums"
            />
            <Select value={speedUnit} onValueChange={(v) => setSpeedUnit(v as SpeedUnit)}>
              <SelectTrigger
                id="transfer-speed-unit"
                data-testid="transfer-speed-unit"
                aria-label="Connection speed unit (bits per second)"
                className="h-11 w-[11rem] shrink-0"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPEED_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Decimal: 1 Mbit/s = 1000 Kbit/s = 10⁶ bit/s — BITS, what the ISP advertises.</p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4" data-testid="transfer-result" role="status" aria-live="polite">
        {state.kind === 'ok' ? (
          <>
            <div className="space-y-0.5 font-mono text-xs tabular-nums text-muted-foreground sm:text-sm">
              <p>
                {state.sizeText} = {formatQty(state.bytes)} B
              </p>
              <p>
                {formatQty(state.bytes)} B × 8 = {formatQty(state.bits)} bit
              </p>
              <p>
                {formatQty(state.bits)} bit ÷ {state.speedText} ({formatQty(state.bps)} bit/s) ={' '}
                {formatSecondsRaw(state.seconds)} s
              </p>
              <p>
                {state.speedText} = {formatQty(state.bps / 8)} B/s = {formatQty(state.bps / 8 / 1e6)} MB/s
              </p>
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold tabular-nums">{formatClock(state.seconds)}</p>
            <p className="mt-1.5 text-sm text-muted-foreground">{formatWords(state.seconds, state.speedText)}</p>
          </>
        ) : state.kind === 'zero' ? (
          <>
            <p className="font-mono text-3xl font-semibold tabular-nums">0 s</p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              An empty file moves instantly at any speed — enter a size above 0 for a real answer.
            </p>
          </>
        ) : (
          <p className={`text-sm leading-relaxed ${state.kind === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
            {state.why}
          </p>
        )}
      </div>

      <p className="rounded-xl border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground" data-testid="transfer-overhead">
        Honest fine print: this number is the best case, not a promise. Real transfers lose some throughput to
        protocol chatter (handshakes, acknowledgements, encryption, retries) and to network variance — Wi-Fi
        especially — so treat the clock as a floor on the wait and expect the progress bar to disagree a little.
      </p>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">Reference sizes at your speed — how long each one takes:</p>
        <div className="max-h-96 overflow-y-auto rounded-xl border bg-card pr-1" data-testid="transfer-reference">
          {speedOk ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Size</TableHead>
                  <TableHead>Time at {refSpeedText}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {REFERENCE.map((r) => (
                  <TableRow key={r.label} data-testid={`transfer-reference-row-${r.label.replace(/\s+/g, '-').toLowerCase()}`}>
                    <TableCell className="whitespace-normal">
                      <span className="font-medium">{r.label}</span>
                      <span className="ml-1.5 text-xs text-muted-foreground">{r.note}</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono tabular-nums">
                      {formatClock((r.bytes * 8) / refBps)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="px-4 py-6 text-sm text-muted-foreground">
              Enter a valid speed above — the table converts these common sizes at your connection.
            </p>
          )}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground" data-testid="transfer-footnote">
        Decimal convention throughout, stated rather than hidden: 1 KB = 1000 B, 1 MB = 1000² B, 1 GB = 1000³ B,
        1 TB = 1000⁴ B — the storage-industry convention, so this page and a drive box agree. Speeds follow the same
        decimal ladder: 1 Kbit/s = 1000 bit/s, 1 Mbit/s = 10⁶ bit/s, 1 Gbit/s = 10⁹ bit/s. The ×8 between the two
        columns is the whole trap: bits measure the wire, bytes measure the file.
      </p>

      <PrivacyStrip detail="Unit conversion and one division, computed in this tab as you type — nothing stored or sent anywhere. There is no localStorage key: reload resets the fields." />
    </div>
  )
}
