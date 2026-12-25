'use client'

// Currency converter: one amount, two currencies, one cross rate, and the
// math printed beside the answer so the figure can be checked rather than
// trusted. Live rates come from ShareOnWeb's own endpoint, which fetches
// the day's reference rates from open.er-api.com once and caches them for
// six hours; every pair converts through the USD base, shown as a division.
// If the feed does not answer, the tool says so and keeps working on a rate
// you type yourself. Blank amounts wait, refusals are named under the field,
// and no amount or pair is ever stored or logged.

import { useEffect, useRef, useState } from 'react'
import { ArrowLeftRight, Check, Copy } from 'lucide-react'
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
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

// -------------------------------------------------------- currency data ---

/** Names for the common codes; anything unmapped keeps its bare code. */
const CURRENCY_NAMES: Record<string, string> = {
  AED: 'UAE Dirham', ARS: 'Argentine Peso', AUD: 'Australian Dollar', BDT: 'Bangladeshi Taka',
  BHD: 'Bahraini Dinar', BND: 'Brunei Dollar', BRL: 'Brazilian Real', BWP: 'Botswana Pula',
  CAD: 'Canadian Dollar', CHF: 'Swiss Franc', CLP: 'Chilean Peso', CNY: 'Chinese Yuan',
  COP: 'Colombian Peso', CZK: 'Czech Koruna', DKK: 'Danish Krone', DZD: 'Algerian Dinar',
  EGP: 'Egyptian Pound', ETB: 'Ethiopian Birr', EUR: 'Euro', FJD: 'Fijian Dollar',
  GBP: 'British Pound', GEL: 'Georgian Lari', GHS: 'Ghanaian Cedi', HKD: 'Hong Kong Dollar',
  HUF: 'Hungarian Forint', IDR: 'Indonesian Rupiah', ILS: 'Israeli New Shekel', INR: 'Indian Rupee',
  IQD: 'Iraqi Dinar', ISK: 'Icelandic Krona', JOD: 'Jordanian Dinar', JPY: 'Japanese Yen',
  KES: 'Kenyan Shilling', KHR: 'Cambodian Riel', KRW: 'South Korean Won', KWD: 'Kuwaiti Dinar',
  KZT: 'Kazakhstani Tenge', LAK: 'Lao Kip', LKR: 'Sri Lankan Rupee', LYD: 'Libyan Dinar',
  MAD: 'Moroccan Dirham', MMK: 'Myanmar Kyat', MOP: 'Macanese Pataca', MXN: 'Mexican Peso',
  MYR: 'Malaysian Ringgit', NGN: 'Nigerian Naira', NOK: 'Norwegian Krone', NPR: 'Nepalese Rupee',
  NZD: 'New Zealand Dollar', OMR: 'Omani Rial', PEN: 'Peruvian Sol', PHP: 'Philippine Peso',
  PKR: 'Pakistani Rupee', PLN: 'Polish Zloty', QAR: 'Qatari Riyal', RON: 'Romanian Leu',
  RUB: 'Russian Ruble', SAR: 'Saudi Riyal', SEK: 'Swedish Krona', SGD: 'Singapore Dollar',
  THB: 'Thai Baht', TND: 'Tunisian Dinar', TRY: 'Turkish Lira', TWD: 'New Taiwan Dollar',
  TZS: 'Tanzanian Shilling', UAH: 'Ukrainian Hryvnia', UGX: 'Ugandan Shilling', USD: 'US Dollar',
  VND: 'Vietnamese Dong', XAF: 'Central African CFA Franc', XOF: 'West African CFA Franc',
  ZAR: 'South African Rand', ZMW: 'Zambian Kwacha',
}

/** The starter list shown while the feed is asked and in manual mode. */
const MANUAL_CODES = [
  'AED', 'AUD', 'BDT', 'BRL', 'CAD', 'CHF', 'CNY', 'DKK', 'EGP', 'EUR', 'GBP', 'HKD',
  'IDR', 'INR', 'JPY', 'KES', 'KRW', 'MXN', 'MYR', 'NGN', 'NOK', 'NZD', 'PHP', 'PKR',
  'PLN', 'RUB', 'SAR', 'SEK', 'SGD', 'THB', 'TRY', 'USD', 'VND', 'ZAR',
]

const POPULAR_PAIRS = [
  { from: 'USD', to: 'INR' },
  { from: 'EUR', to: 'USD' },
  { from: 'GBP', to: 'INR' },
  { from: 'AED', to: 'INR' },
  { from: 'JPY', to: 'USD' },
  { from: 'AUD', to: 'INR' },
] as const

type RatesState =
  | { mode: 'loading' }
  | { mode: 'live'; rates: Record<string, number>; updatedAt: string; stale: boolean }
  | { mode: 'manual' }

/** Blank waits, a string refuses with its reason, a number is ready. */
type ParsedDecimal = { state: 'waiting' } | { state: 'error'; why: string } | { state: 'ok'; value: number }

/** The rate the math runs on: null means there is nothing to run yet. */
type RateInfo = { ok: true; rate: number; same: boolean; mathLine: string | null } | { ok: false; why: string } | null

/** Everything the result region can print: the done card, or the sentence
 *  saying what the figure is waiting for (or which refusal stopped it). */
type ResultState =
  | { kind: 'note'; text: string }
  | {
      kind: 'done'
      amount: number
      from: string
      to: string
      rate: number
      same: boolean
      mathLine: string | null
      converted: number
    }

// ------------------------------------------------------------- parsing ---

/** Honest parse for a typed number: trim, drop spaces and thousands commas,
 *  then name the refusal instead of clamping. Blank is the waiting state,
 *  not zero and not an error. The noun ('amount', 'rate') is woven into each
 *  refusal so the message names the field it came from. */
function parseDecimal(raw: string, noun: string): ParsedDecimal {
  const t = raw.trim().replace(/[\s,]/g, '')
  if (t === '') return { state: 'waiting' }
  if (/[a-z]/i.test(t)) return { state: 'error', why: 'letters are not a number' }
  const dots = (t.match(/\./g) ?? []).length
  if (dots === 2) return { state: 'error', why: `that ${noun} has two decimal points` }
  if (dots > 2) return { state: 'error', why: `that ${noun} has more than two decimal points` }
  if (t.includes('-')) return { state: 'error', why: 'negative numbers are not converted here; drop the minus sign' }
  if (t === '.' || !/^\d*\.?\d*$/.test(t)) {
    return { state: 'error', why: `"${raw.trim()}" is not a plain number; use digits with one optional decimal point` }
  }
  const value = Number(t)
  if (!Number.isFinite(value)) {
    return { state: 'error', why: `that ${noun} is larger than the numbers this page computes` }
  }
  return { state: 'ok', value }
}

// ------------------------------------------------------------- rates ---

/** Runtime guard for the endpoint's 200 body. The math assumes a USD base
 *  and positive per-USD numbers for every code, so a body that fails any
 *  part of that is treated like a dead feed, never trusted. */
function isRatesPayload(
  json: unknown,
): json is { rates: Record<string, number>; updatedAt: string; stale: boolean } {
  if (typeof json !== 'object' || json === null) return false
  const j = json as Record<string, unknown>
  if (j.ok !== true || j.base !== 'USD') return false
  if (typeof j.updatedAt !== 'string' || Number.isNaN(Date.parse(j.updatedAt))) return false
  if (typeof j.stale !== 'boolean') return false
  if (typeof j.rates !== 'object' || j.rates === null) return false
  const values = Object.values(j.rates as Record<string, unknown>)
  return values.length > 0 && values.every((v) => typeof v === 'number' && Number.isFinite(v) && v > 0)
}

/** The cross rate through the USD base: both sides are quoted per USD, so
 *  (to per USD) ÷ (from per USD) is the honest rate, and the same pair
 *  answers 1 without touching the feed. A missing or unusable line refuses
 *  with its reason instead of printing a wrong number. */
function crossRate(
  rates: Record<string, number>,
  from: string,
  to: string,
): { ok: true; rate: number } | { ok: false; why: string } {
  if (from === to) return { ok: true, rate: 1 }
  const toPerUsd = rates[to]
  const fromPerUsd = rates[from]
  if (typeof toPerUsd !== 'number') return { ok: false, why: `the rates feed has no ${to} line` }
  if (typeof fromPerUsd !== 'number') return { ok: false, why: `the rates feed has no ${from} line` }
  if (!Number.isFinite(toPerUsd) || !Number.isFinite(fromPerUsd) || toPerUsd <= 0 || fromPerUsd <= 0) {
    return { ok: false, why: 'the rates feed printed a number this tool refuses to divide by' }
  }
  return { ok: true, rate: toPerUsd / fromPerUsd }
}

/** The printed math for a live pair: the feed's own per-USD numbers, the
 *  division, and the rate they produce, so the figure can be re-derived. */
function crossMathLine(toPerUsd: number, fromPerUsd: number, from: string, to: string, rate: number): string {
  return `Cross rate via the USD base: (${formatRate(toPerUsd)} ${to} per USD) ÷ (${formatRate(fromPerUsd)} ${from} per USD) = ${formatRate(rate)} ${to} per ${from}`
}

// --------------------------------------------------------- formatting ---

/** The big figure: two decimals once the result reaches 1, six below it, so
 *  a tiny result is never silently rounded to zero. */
function formatFigure(v: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: v >= 1 ? 2 : 6 }).format(v)
}

/** Rates read at six significant digits, forward and inverse alike. */
function formatRate(v: number): string {
  return new Intl.NumberFormat('en-US', { maximumSignificantDigits: 6 }).format(v)
}

/** 'Dec 25, 2026' from the feed's ISO stamp; the payload guard has already
 *  refused an unparseable date, so this always renders a real one. */
function formatDay(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  )
}

/** 'INR (Indian Rupee)' from the name map; an unmapped code stays bare. */
function codeLabel(code: string): string {
  const name = CURRENCY_NAMES[code]
  return name ? `${code} (${name})` : code
}

/** What the Copy result button puts on the clipboard: the figure, the pair
 *  and the rate, with parentheses instead of dashes. */
function copyTextFor(amount: number, from: string, to: string, rate: number, converted: number): string {
  return `${formatFigure(amount)} ${from} = ${formatFigure(converted)} ${to} (1 ${from} = ${formatRate(rate)} ${to})`
}

/** The meta line under the result: what today's numbers are and where they
 *  came from, including the honest caveat when the cache ran long. */
function modeNoteFor(state: RatesState): string {
  if (state.mode === 'loading') return "Asking the rates endpoint for the day's reference rates."
  if (state.mode === 'manual') return 'No network used; your own rate drives the math.'
  const base = `Reference rates from open.er-api.com, fetched ${formatDay(state.updatedAt)}, cached on ShareOnWeb's server for six hours.`
  return state.stale ? `${base} Older cached rates are shown; the date above is the truth.` : base
}

/** Everything the result region prints, decided in one place: the done card,
 *  or the plain sentence naming what the figure waits for (or which refusal
 *  stopped it). Refusals are always sentences, never silent clamps. */
function buildResult(
  amount: ParsedDecimal,
  rateInfo: RateInfo,
  rateBlocked: boolean,
  mode: RatesState['mode'],
  from: string,
  to: string,
): ResultState {
  if (amount.state === 'error' || rateBlocked) {
    return {
      kind: 'note',
      text: 'Nothing is converted while a field above refuses its input; each reason is named under its own field.',
    }
  }
  if (amount.state === 'waiting') {
    return {
      kind: 'note',
      text: 'The converted figure waits for an amount; type one above and the math runs per keystroke.',
    }
  }
  if (rateInfo === null) {
    return {
      kind: 'note',
      text:
        mode === 'loading'
          ? 'The converted figure waits for the rates to land; the common currencies are selectable meanwhile.'
          : 'The converted figure waits for your rate; type it above and the math runs per keystroke.',
    }
  }
  if (!rateInfo.ok) return { kind: 'note', text: rateInfo.why }
  const converted = amount.value * rateInfo.rate
  if (!Number.isFinite(converted)) {
    return {
      kind: 'note',
      text: 'That amount times that rate overflows the numbers this page computes; try a smaller amount.',
    }
  }
  return {
    kind: 'done',
    amount: amount.value,
    from,
    to,
    rate: rateInfo.rate,
    same: rateInfo.same,
    mathLine: rateInfo.mathLine,
    converted,
  }
}

// -------------------------------------------------------- component ---

export function CurrencyTool() {
  const [amountText, setAmountText] = useState('')
  const [rateText, setRateText] = useState('')
  const [from, setFrom] = useState('USD')
  const [to, setTo] = useState('INR')
  const [ratesState, setRatesState] = useState<RatesState>({ mode: 'loading' })
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | null>(null)

  // One quiet ask for the day's rates. Any failure (network, status, a body
  // the guard does not trust) lands in manual mode, which names what
  // happened and keeps every control working; the request never blocks the
  // panel, because the selects and chips render on the starter list first.
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      let live: { rates: Record<string, number>; updatedAt: string; stale: boolean } | null = null
      try {
        const res = await fetch('/api/currency/rates', { signal: AbortSignal.timeout(12_000) })
        if (res.ok) {
          const json: unknown = await res.json()
          if (isRatesPayload(json)) live = { rates: json.rates, updatedAt: json.updatedAt, stale: json.stale }
        }
      } catch {
        // Unreachable feed, timeout, unreadable body: manual mode below.
      }
      if (!cancelled) setRatesState(live ? { mode: 'live', ...live } : { mode: 'manual' })
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current)
    }
  }, [])

  const amount = parseDecimal(amountText, 'amount')
  const manualRate = ratesState.mode === 'manual' ? parseDecimal(rateText, 'rate') : null

  let rateInfo: RateInfo = null
  if (ratesState.mode === 'live') {
    const cross = crossRate(ratesState.rates, from, to)
    rateInfo = cross.ok
      ? {
          ok: true,
          rate: cross.rate,
          same: from === to,
          mathLine: from === to ? null : crossMathLine(ratesState.rates[to], ratesState.rates[from], from, to, cross.rate),
        }
      : cross
  } else if (ratesState.mode === 'manual' && manualRate !== null && manualRate.state === 'ok') {
    if (from === to) {
      rateInfo = { ok: true, rate: 1, same: true, mathLine: null }
    } else if (manualRate.value === 0) {
      rateInfo = { ok: false, why: 'a zero rate converts nothing; enter the rate as your source prints it' }
    } else {
      rateInfo = { ok: true, rate: manualRate.value, same: false, mathLine: null }
    }
  }
  const rateBlocked = manualRate !== null && manualRate.state === 'error'
  const resultState = buildResult(amount, rateInfo, rateBlocked, ratesState.mode, from, to)
  const modeNote = modeNoteFor(ratesState)
  const optionCodes = ratesState.mode === 'live' ? Object.keys(ratesState.rates).sort() : MANUAL_CODES

  // Trading sides in manual mode also inverts the typed rate, because the
  // label under the field flips direction and keeping the old number would
  // silently lie. Same code on both sides is a no-op, not a swap.
  const swap = () => {
    if (from === to) return
    setFrom(to)
    setTo(from)
    if (ratesState.mode === 'manual') {
      const parsed = parseDecimal(rateText, 'rate')
      if (parsed.state === 'ok' && parsed.value !== 0) setRateText(formatRate(1 / parsed.value))
    }
  }

  const copyResult = async () => {
    if (resultState.kind !== 'done') return
    const okCopy = await copyWithFeedback(
      copyTextFor(resultState.amount, resultState.from, resultState.to, resultState.rate, resultState.converted),
    )
    if (!okCopy) return
    setCopied(true)
    if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-4">
      <div className="min-w-0 space-y-1.5">
        <Label htmlFor="cur-amount">Amount</Label>
        <Input
          id="cur-amount"
          type="text"
          inputMode="decimal"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          aria-invalid={amount.state === 'error'}
          className="font-mono"
        />
        {amount.state === 'error' && <p className="text-xs text-destructive">{amount.why}</p>}
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-end">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="cur-from">From</Label>
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger id="cur-from" aria-label="From currency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {optionCodes.map((code) => (
                <SelectItem key={code} value={code}>
                  {codeLabel(code)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 sm:pb-0.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 px-3"
            onClick={swap}
            aria-label="Swap the two currencies"
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
            Swap
          </Button>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="cur-to">To</Label>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger id="cur-to" aria-label="To currency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {optionCodes.map((code) => (
                <SelectItem key={code} value={code}>
                  {codeLabel(code)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {ratesState.mode === 'manual' && (
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          The rates feed did not answer; convert with your own rate below.
        </p>
      )}

      {ratesState.mode === 'manual' && (
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="cur-rate">
            Your rate: 1 {from} = ? {to}
          </Label>
          <Input
            id="cur-rate"
            type="text"
            inputMode="decimal"
            value={rateText}
            onChange={(e) => setRateText(e.target.value)}
            aria-invalid={rateBlocked}
            className="font-mono"
          />
          {manualRate !== null && manualRate.state === 'error' && (
            <p className="text-xs text-destructive">{manualRate.why}</p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Popular pairs</span>
        {POPULAR_PAIRS.map((pair) => (
          <Button
            key={`${pair.from}-${pair.to}`}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setFrom(pair.from)
              setTo(pair.to)
            }}
          >
            {pair.from} → {pair.to}
          </Button>
        ))}
      </div>

      <div className="min-w-0 space-y-3" aria-live="polite">
        {resultState.kind === 'done' ? (
          <div className="min-w-0 rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">Converted amount</p>
            <p
              data-testid="currency-result"
              className="mt-1 break-words font-display text-3xl font-semibold tracking-[-0.02em]"
            >
              {formatFigure(resultState.converted)} {resultState.to}
            </p>
            <p data-testid="currency-rate-line" className="mt-2 text-xs tabular-nums text-muted-foreground">
              1 {resultState.from} = {formatRate(resultState.rate)} {resultState.to} · 1 {resultState.to} ={' '}
              {formatRate(1 / resultState.rate)} {resultState.from}
            </p>
            {resultState.same ? (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">same currency, rate 1</p>
            ) : resultState.mathLine ? (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{resultState.mathLine}</p>
            ) : null}
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={copyResult}>
                {copied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy result'}
              </Button>
            </div>
          </div>
        ) : (
          <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {resultState.text}
          </p>
        )}
        <p data-testid="currency-mode-note" className="text-xs leading-relaxed text-muted-foreground">
          {modeNote}
        </p>
      </div>

      <PrivacyStrip detail="The amounts you convert stay in this tab. The one server stop is our own rates endpoint, which fetches the day's reference rates once and caches them for six hours; no amount, no pair, no log." />
    </div>
  )
}
