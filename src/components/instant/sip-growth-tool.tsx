'use client'

// SIP & compound growth: a monthly SIP or a one-time lumpsum projected forward
// under one stated convention — monthly compounding at the annual rate ÷ 12 —
// with an optional yearly step-up every completed 12 months and an optional
// inflation figure that reprints the end value in today’s money. Every figure
// is currency-agnostic, and the honesty is printed, not implied away: a
// constant return is a fiction markets do not honor; this is arithmetic, not advice.

import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PrivacyStrip } from '@/components/instant/instant-kit'

// No persistence by design: a projection belongs to the moment it was asked in,
// so plain useState only — reload resets the panel and Clear all restores these.
const DEFAULTS = { amount: '5000', rate: '12', years: '10', stepUp: '0', infl: '0' }

/** Plain or comma-grouped number -> finite value, else NaN. */
function num(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) ? n : NaN
}

/** Optional percent field: an emptied box reads as 0, garbage reads as NaN. */
function pct(v: string): number {
  return v.trim() === '' ? 0 : num(v)
}

function fmt(n: number, digits = 0): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

/** Whole percents print whole ("12"), fractional keep one decimal ("12.5"). */
function pctLabel(n: number): string {
  return fmt(n, Number.isInteger(n) ? 0 : 1)
}

type YearPoint = { year: number; contributed: number; value: number }

/** The whole projection under the printed convention: r = annual ÷ 12 per
 *  month; a SIP adds its contribution each month and steps the amount up
 *  after every completed 12; a lumpsum rides (1 + r)^(12 × years). */
function project(mode: 'sip' | 'lumpsum', amount: number, rate: number, years: number, stepUp: number): YearPoint[] {
  const r = rate / 100 / 12
  if (mode === 'lumpsum') {
    return Array.from({ length: years }, (_, i) => ({
      year: i + 1,
      contributed: amount,
      value: amount * Math.pow(1 + r, 12 * (i + 1)),
    }))
  }
  const rows: YearPoint[] = []
  let value = 0
  let contributed = 0
  let monthly = amount
  for (let m = 1; m <= years * 12; m++) {
    value = value * (1 + r) + monthly
    contributed += monthly
    if (m % 12 === 0) {
      rows.push({ year: m / 12, contributed, value })
      monthly *= 1 + stepUp / 100
    }
  }
  return rows
}

/** Polyline points across the 560×200 box, y scaled to yMax with headroom;
 *  a one-year horizon is a single point, so it draws as a flat line. */
function linePts(arr: number[], yMax: number): string {
  const y = (v: number) => (188 - (v / yMax) * 168).toFixed(1)
  if (arr.length === 1) return `0,${y(arr[0])} 560,${y(arr[0])}`
  return arr.map((v, i) => `${((i / (arr.length - 1)) * 560).toFixed(1)},${y(v)}`).join(' ')
}

export function SipGrowthTool() {
  const [mode, setMode] = useState<'sip' | 'lumpsum'>('sip')
  const [amount, setAmount] = useState(DEFAULTS.amount)
  const [rate, setRate] = useState(DEFAULTS.rate)
  const [years, setYears] = useState(DEFAULTS.years)
  const [stepUp, setStepUp] = useState(DEFAULTS.stepUp)
  const [infl, setInfl] = useState(DEFAULTS.infl)

  const amt = num(amount)
  const rateN = pct(rate)
  const yearsN = num(years)
  const stepUpN = pct(stepUp)
  const inflN = pct(infl)
  const valid =
    Number.isFinite(amt) && amt > 0 && Number.isFinite(rateN) && rateN >= 0 &&
    Number.isInteger(yearsN) && yearsN >= 1 && yearsN <= 40 &&
    Number.isFinite(stepUpN) && stepUpN >= 0 && Number.isFinite(inflN) && inflN >= 0

  const rows = valid ? project(mode, amt, rateN, yearsN, stepUpN) : []
  const last = rows[rows.length - 1]
  const endValue = last?.value ?? NaN
  const invested = last?.contributed ?? NaN
  const gain = endValue - invested
  const multiple = endValue / invested
  const realValue = endValue / Math.pow(1 + inflN / 100, yearsN)
  const hasReal = Number.isFinite(inflN) && inflN > 0
  const values = rows.map((r) => r.value)
  const yMax = values.length > 0 ? Math.max(...values) : NaN
  const chartOk = Number.isFinite(yMax) && yMax > 0

  const cards: Array<{ name: string; testid: string; value: string; note: string }> = [
    { name: 'Invested', testid: 'sip-invested', value: fmt(invested), note: mode === 'sip' ? 'the contributions that built it' : 'the one sum you put in and left' },
    { name: 'Gain', testid: 'sip-gain', value: fmt(gain), note: 'estimated value minus every contribution' },
    { name: 'Multiple', testid: 'sip-multiple', value: Number.isFinite(multiple) ? `${fmt(multiple, 1)}× your money` : '—', note: 'estimated value ÷ invested' },
  ]

  const clearAll = () => {
    setMode('sip'); setAmount(DEFAULTS.amount); setRate(DEFAULTS.rate); setYears(DEFAULTS.years)
    setStepUp(DEFAULTS.stepUp); setInfl(DEFAULTS.infl)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>

      <Tabs value={mode} onValueChange={(v) => setMode(v as 'sip' | 'lumpsum')}>
        <TabsList>
          <TabsTrigger value="sip">Monthly SIP</TabsTrigger>
          <TabsTrigger value="lumpsum">One-time lumpsum</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className={`grid items-end gap-4 sm:grid-cols-2 ${mode === 'sip' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        <div className="space-y-1.5">
          <Label htmlFor="sip-amount">{mode === 'sip' ? 'Monthly amount' : 'Lumpsum amount'}</Label>
          <Input id="sip-amount" type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sip-rate">Expected annual return (%)</Label>
          <Input id="sip-rate" type="number" min={0} step="0.5" value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sip-years">Years (1–40)</Label>
          <Input id="sip-years" type="number" min={1} max={40} step={1} value={years} onChange={(e) => setYears(e.target.value)} />
        </div>
        {mode === 'sip' && (
          <div className="space-y-1.5">
            <Label htmlFor="sip-stepup">Yearly step-up (%)</Label>
            <Input id="sip-stepup" type="number" min={0} step={1} value={stepUp} onChange={(e) => setStepUp(e.target.value)} />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="sip-infl">Inflation (%) — optional</Label>
          <Input id="sip-infl" type="number" min={0} step="0.5" value={infl} onChange={(e) => setInfl(e.target.value)} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        The convention, stated in plain sight: monthly compounding at the annual rate ÷ 12. A SIP adds its
        contribution each month and steps the amount up every completed 12 months; a lumpsum compounds once a month
        for 12 × years months.
      </p>

      <div className={`grid gap-3 sm:grid-cols-2 ${hasReal ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`} aria-live="polite">
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 sm:col-span-2">
          <p className="text-xs font-medium text-muted-foreground">Estimated value</p>
          <p data-testid="sip-end-value" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">{fmt(endValue)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {valid ? `${yearsN} years at ${pctLabel(rateN)}% a year, compounded monthly` : 'waiting for a valid amount, return and horizon'}
          </p>
        </div>
        {cards.map((c) => (
          <div key={c.name} className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">{c.name}</p>
            <p data-testid={c.testid} className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">{c.value}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.note}</p>
          </div>
        ))}
        {hasReal && (
          <div className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">In today’s money</p>
            <p data-testid="sip-real-value" className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">{fmt(realValue)}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              nominal ÷ (1 + inflation)^years, at {pctLabel(inflN)}% a year
            </p>
          </div>
        )}
      </div>

      {valid && (
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">Invested versus estimated value, year by year</p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-primary" /> Estimated value</span>
              <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-muted-foreground" /> Invested</span>
            </div>
          </div>
          <p className="sr-only">
            Line chart across {yearsN} years: the estimated-value line climbs above the invested line as compounding
            pulls ahead, and the vertical gap between them is the gain.
          </p>
          <svg viewBox="0 0 560 200" preserveAspectRatio="none" aria-hidden="true" className="h-44 w-full">
            <line x1="0" y1="20" x2="560" y2="20" className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <line x1="0" y1="104" x2="560" y2="104" className="stroke-border" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {chartOk && (
              <>
                <polyline points={linePts(rows.map((r) => r.contributed), yMax)} fill="none" className="stroke-muted-foreground" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
                <polyline points={linePts(values, yMax)} fill="none" className="stroke-primary" strokeWidth={2} vectorEffect="non-scaling-stroke" />
              </>
            )}
            <text x="2" y="197" fontSize={10} fill="currentColor" className="fill-muted-foreground">Yr 1</text>
            {yearsN > 1 && (
              <text x="558" y="197" textAnchor="end" fontSize={10} fill="currentColor" className="fill-muted-foreground">Yr {yearsN}</text>
            )}
          </svg>
        </div>
      )}

      {valid && (
        <div className="max-h-64 overflow-y-auto rounded-xl border">
          <table className="w-full text-sm">
            <caption className="sr-only">Year-by-year projection: contributed so far, estimated value and gain</caption>
            <thead className="sticky top-0 z-10 bg-card">
              <tr className="border-b bg-muted/40 text-left">
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Year</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Contributed</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Estimated value</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Gain</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year} className="border-t">
                  <td className="px-4 py-2 font-medium tabular-nums">Yr {r.year}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{fmt(r.contributed)}</td>
                  <td className="px-4 py-2 text-right font-display font-semibold tabular-nums">{fmt(r.value)}</td>
                  <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">{fmt(r.value - r.contributed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        A constant return is a fiction markets do not honor: a fund that averages 12% over a decade will not pay 12%
        every year, so this projection draws a smooth curve through territory that is actually jagged. The numbers are
        arithmetic, not advice — they price no fees, no taxes and no exit timing, and the inflation card deflates the
        nominal value under the same constant assumption it claims to correct. The compounding convention is printed above the inputs
        on purpose: change it and the number changes.
      </p>

      <PrivacyStrip detail="The projection runs in this tab per keystroke — the compounding loop, the chart and the table never touch the network, and nothing is stored: no localStorage key exists, so reload resets the panel and the plan is remembered by no one." />
    </div>
  )
}
