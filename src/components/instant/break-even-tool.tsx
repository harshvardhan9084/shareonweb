'use client'

// Break-Even Calculator — the forward-planning twin of the Profit & Loss
// statement. The P&L looks backward at what already happened; this page
// looks forward and asks the one question a plan must answer before it is
// a plan: at how many units per month does the money coming in finally
// cover the money going out? Fixed costs, price and variable cost go in —
// contribution margin, the break-even point, the revenue it takes, and
// (optionally) the profit and margin of safety at the units you expect to
// sell come out, all computed in this tab as you type.
//
// The honesty rules, stated on the page rather than hidden: the break-even
// is rounded UP to the next whole unit because you cannot sell two-thirds
// of one (and the exact fractional point is printed anyway); a price at or
// below variable cost gets a flat refusal — no crossover exists, and every
// extra unit deepens the loss; expected sales below the break-even point
// are called a loss, not dressed up as "almost there". The crossover chart
// draws revenue against total cost so the crossing is something you can
// see, and the sensitivity table walks 50% / 100% / 150% of the point.
//
// Nothing persists: no localStorage key, no fetch — reload resets the
// fields. The worked sample (60000 fixed, 500 price, 320 variable →
// 180 contribution → 334 units, 167000 revenue) is plain state, not
// storage, and the privacy strip says so in the same breath.

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// -------------------------------------------------------------- currency ---

// Copied from invoice-tool's CURRENCIES, trimmed to the five core symbols —
// a break-even sketch prices one product; it does not bill clients abroad.
// A display symbol only: no custom field, no conversion, no rates.
const CURRENCIES: Array<{ symbol: string; label: string }> = [
  { symbol: '$', label: '$ Dollar (USD)' },
  { symbol: '₹', label: '₹ Rupee (INR)' },
  { symbol: '€', label: '€ Euro (EUR)' },
  { symbol: '£', label: '£ Pound (GBP)' },
  { symbol: '¥', label: '¥ Yen (JPY)' },
]

// The worked sample, seeded as plain useState (not storage): 60000 of fixed
// costs, 500 price, 320 variable → 180 contribution → 334 units to break
// even. "Try a sample" restores exactly this; so does a reload.
const SAMPLE = { fixed: '60000', price: '500', variable: '320', expected: '' }

// ------------------------------------------------------------- formatting ---

/** Strict positive number from a numeric input; NaN means "not given". */
function parsePos(raw: string): number {
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : NaN
}

/** Grouped, up to 2 decimals — for the numbers inside the arithmetic. */
function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

/** Big figures (totals, revenue): whole currency units. */
function money(symbol: string, n: number): string {
  if (!Number.isFinite(n)) return '—'
  return `${symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

/** Per-unit figures (contribution, per-unit gap): up to 2 decimals —
 *  rounding a per-unit loss to a whole rupee would lie by up to half. */
function money2(symbol: string, n: number): string {
  if (!Number.isFinite(n)) return '—'
  return `${symbol}${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

/** Signed profit: losses carry a real minus — parentheses hide the smell. */
function profitText(symbol: string, n: number): string {
  if (!Number.isFinite(n)) return '—'
  return n < 0 ? `−${money(symbol, Math.abs(n))}` : money(symbol, n)
}

/** Percent with one decimal, trailing .0 trimmed: 16.5% → "16.5", 20% → "20". */
function fmtPct(n: number): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 })
}

// ------------------------------------------------------------------ chart ---

const CHART_W = 560
const CHART_H = 320
const PAD_L = 76
const PAD_R = 18
const PAD_T = 26
const PAD_B = 40

type ChartGeom = {
  maxUnits: number
  maxMoney: number
  revenuePts: string
  costPts: string
  fixedPts: string
  yTicks: Array<{ y: number; label: string }>
  xTicks: Array<{ x: number; label: string }>
  /** The crossover marker; null in the no-break-even case. */
  be: {
    x: number
    y: number
    labelX: number
    labelY: number
    labelAnchor: 'start' | 'end'
    units: number
  } | null
}

/** Pure geometry for the crossover chart. beUnits anchors the x-range when
 *  the point exists; in the no-break-even case horizonUnits (the units at
 *  which the running loss has eaten one more whole month of fixed costs)
 *  plays that role, so both cases share one geometry. Guards: callers only
 *  reach here with fixed > 0 and price > 0, so maxUnits ≥ 10 and maxMoney
 *  > 0 — no divide-by-zero can survive the parse. */
function buildChart(
  fixed: number,
  price: number,
  variable: number,
  beUnits: number | null,
  horizonUnits: number,
  expected: number,
): ChartGeom {
  const anchor = beUnits ?? horizonUnits
  const expectedMax = Number.isFinite(expected) ? expected * 1.25 : 0
  const maxUnits = Math.max(10, Math.ceil(Math.max(anchor * 1.5, expectedMax) / 10) * 10)
  const maxMoney = Math.max(maxUnits * price, fixed + maxUnits * variable) * 1.08
  const plotW = CHART_W - PAD_L - PAD_R
  const plotH = CHART_H - PAD_T - PAD_B
  const sx = (u: number) => PAD_L + (u / maxUnits) * plotW
  const sy = (m: number) => PAD_T + plotH - (m / maxMoney) * plotH
  const pt = (u: number, m: number) => `${sx(u).toFixed(1)},${sy(m).toFixed(1)}`

  const yTicks = [0.25, 0.5, 0.75, 1].map((f) => ({
    y: sy(maxMoney * f),
    label: Math.round(maxMoney * f).toLocaleString('en-US'),
  }))
  const xTicks = [0, 1 / 3, 2 / 3, 1].map((f) => {
    const u = Math.round(maxUnits * f)
    return { x: sx(u), label: u.toLocaleString('en-US') }
  })

  let be: ChartGeom['be'] = null
  if (beUnits !== null) {
    const x = sx(beUnits)
    const y = sy(beUnits * price)
    const labelAnchor: 'start' | 'end' = x > PAD_L + plotW * 0.6 ? 'end' : 'start'
    be = {
      x,
      y,
      labelX: labelAnchor === 'end' ? x - 10 : x + 10,
      labelY: Math.max(y - 12, PAD_T + 14),
      labelAnchor,
      units: beUnits,
    }
  }

  return {
    maxUnits,
    maxMoney,
    revenuePts: `${pt(0, 0)} ${pt(maxUnits, maxUnits * price)}`,
    costPts: `${pt(0, fixed)} ${pt(maxUnits, fixed + maxUnits * variable)}`,
    fixedPts: `${pt(0, fixed)} ${pt(maxUnits, fixed)}`,
    yTicks,
    xTicks,
    be,
  }
}

// ------------------------------------------------------------------ model ---

type TableRow = {
  label: string
  units: number
  revenue: number
  cost: number
  profit: number
  loss: boolean
}

type Expected = {
  units: number
  profit: number
  profitable: boolean
  belowBe: boolean
  /** Positive magnitude of the monthly loss, pre-formatted. */
  lossText: string
  /** Margin of safety in percent; null when expected < break-even. */
  mos: number | null
}

type Model =
  | { kind: 'idle' }
  | { kind: 'noBe'; equal: boolean; gapText: string; chart: ChartGeom }
  | {
      kind: 'ok'
      fixed: number
      price: number
      variable: number
      contribution: number
      exactBe: number
      beUnits: number
      rounded: boolean
      beRevenue: number
      chart: ChartGeom
      rows: TableRow[]
      expected: Expected | null
    }

function buildModel(
  fixedRaw: string,
  priceRaw: string,
  variableRaw: string,
  expectedRaw: string,
  symbol: string,
): Model {
  const fixed = parsePos(fixedRaw)
  const price = parsePos(priceRaw)
  const variable = parsePos(variableRaw)
  const expected = parsePos(expectedRaw)

  // The results panel computes only when all three cost inputs parse above
  // zero — half an input is a hint, not a number.
  if (!Number.isFinite(fixed) || !Number.isFinite(price) || !Number.isFinite(variable)) {
    return { kind: 'idle' }
  }

  const contribution = price - variable

  // Case B — price at or below variable cost: the lines never cross.
  if (contribution <= 0) {
    const equal = contribution === 0
    // Drawing horizon: the units at which the running loss has eaten one
    // more month of fixed costs. When price equals variable the gap never
    // grows, so the horizon falls back to where revenue alone would first
    // cover the fixed costs — either way a scale the divergence shows at.
    const horizon = equal ? fixed / price : fixed / (variable - price)
    return {
      kind: 'noBe',
      equal,
      gapText: money2(symbol, variable - price),
      chart: buildChart(fixed, price, variable, null, horizon, expected),
    }
  }

  // Case A — the crossover exists.
  const exactBe = fixed / contribution
  const beUnits = Math.ceil(exactBe)
  const row = (label: string, units: number): TableRow => {
    const profit = units * contribution - fixed
    return {
      label,
      units,
      revenue: units * price,
      cost: fixed + units * variable,
      profit,
      loss: profit < 0,
    }
  }

  const rows: TableRow[] = [
    row('50% of break-even', Math.max(0, Math.round(beUnits * 0.5))),
    row('100% — break-even', beUnits),
    row('150% of break-even', Math.max(0, Math.round(beUnits * 1.5))),
  ]

  let expectedRow: Expected | null = null
  if (Number.isFinite(expected)) {
    const profit = expected * contribution - fixed
    const belowBe = expected < beUnits
    expectedRow = {
      units: expected,
      profit,
      profitable: profit >= 0,
      belowBe,
      lossText: money(symbol, fixed - expected * contribution),
      mos: belowBe ? null : ((expected - beUnits) / expected) * 100,
    }
    rows.push(row('your expected sales', expected))
  }

  return {
    kind: 'ok',
    fixed,
    price,
    variable,
    contribution,
    exactBe,
    beUnits,
    rounded: beUnits !== exactBe,
    beRevenue: beUnits * price,
    chart: buildChart(fixed, price, variable, beUnits, 0, expected),
    rows,
    expected: expectedRow,
  }
}

// ------------------------------------------------------------------- tool ---

export function BreakEvenTool() {
  // Plain state, seeded with the worked sample — no useToolSettings, no
  // localStorage: reload resets, and the privacy strip says so out loud.
  const [fixed, setFixed] = useState(SAMPLE.fixed)
  const [price, setPrice] = useState(SAMPLE.price)
  const [variable, setVariable] = useState(SAMPLE.variable)
  const [expected, setExpected] = useState(SAMPLE.expected)
  const [symbol, setSymbol] = useState('₹')

  const model = useMemo(
    () => buildModel(fixed, price, variable, expected, symbol),
    [fixed, price, variable, expected, symbol],
  )

  const touched = fixed !== '' || price !== '' || variable !== '' || expected !== ''

  const setSample = () => {
    setFixed(SAMPLE.fixed)
    setPrice(SAMPLE.price)
    setVariable(SAMPLE.variable)
    setExpected(SAMPLE.expected)
  }

  const clearAll = () => {
    setFixed('')
    setPrice('')
    setVariable('')
    setExpected('')
  }

  return (
    <div className="space-y-4">
      {/* ------------------------------------------------------- inputs */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <h2 className="text-sm font-semibold">Inputs</h2>
          <p className="text-xs text-muted-foreground">fixed costs ÷ contribution — everything computes live</p>
          <div className="ml-auto flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="be-sample" onClick={setSample}>
              Try a sample
            </Button>
            {touched && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="be-clear" onClick={clearAll}>
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="be-fixed">Fixed costs per month</Label>
            <Input
              id="be-fixed"
              data-testid="be-fixed"
              type="number"
              min={0}
              step="any"
              value={fixed}
              onChange={(e) => setFixed(e.target.value)}
              placeholder="Rent, salaries, EMIs — everything that does not care how many you sell"
              aria-label="Fixed costs per month"
              autoComplete="off"
              spellCheck={false}
              className="min-h-[44px] w-full font-mono tabular-nums"
            />
            <p className="text-xs text-muted-foreground">The floor — charged whether you sell 0 units or 10,000.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="be-price">Price per unit</Label>
            <Input
              id="be-price"
              data-testid="be-price"
              type="number"
              min={0}
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="What one unit sells for"
              aria-label="Price per unit"
              autoComplete="off"
              spellCheck={false}
              className="min-h-[44px] w-full font-mono tabular-nums"
            />
            <p className="text-xs text-muted-foreground">What the customer pays for one unit.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="be-variable">Variable cost per unit</Label>
            <Input
              id="be-variable"
              data-testid="be-variable"
              type="number"
              min={0}
              step="any"
              value={variable}
              onChange={(e) => setVariable(e.target.value)}
              placeholder="Materials, packaging, per-unit fees"
              aria-label="Variable cost per unit"
              autoComplete="off"
              spellCheck={false}
              className="min-h-[44px] w-full font-mono tabular-nums"
            />
            <p className="text-xs text-muted-foreground">What one unit costs to make and deliver — it scales with every sale.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="be-expected">Expected units sold per month — optional</Label>
            <Input
              id="be-expected"
              data-testid="be-expected"
              type="number"
              min={0}
              step="any"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="e.g. 400"
              aria-label="Expected units sold per month, optional"
              autoComplete="off"
              spellCheck={false}
              className="min-h-[44px] w-full font-mono tabular-nums"
            />
            <p className="text-xs text-muted-foreground">Empty hides the profit rows; fill it to test the plan.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="be-currency">Currency</Label>
            <select
              id="be-currency"
              data-testid="be-currency"
              aria-label="Currency symbol"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="min-h-[44px] w-full rounded-md border bg-background px-3 text-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c.symbol} value={c.symbol}>
                  {c.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">A display symbol only — no conversion, no rates.</p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------ results */}
      <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="be-results" role="status" aria-live="polite">
        {model.kind === 'idle' ? (
          <p className="text-sm text-muted-foreground">
            Enter a fixed cost, a price and a variable cost above zero — the break-even fills in as you type.
          </p>
        ) : model.kind === 'noBe' ? (
          <div
            data-testid="be-none"
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/5 p-3.5 text-sm leading-relaxed text-destructive"
          >
            {model.equal
              ? 'No break-even exists: price and variable cost are equal — the line never crosses, it only follows.'
              : `No break-even exists: every unit costs more than it sells for. Each extra unit deepens the loss by ${model.gapText}. Raise the price, cut the variable cost, or sell nothing is not a strategy — reprice.`}
          </div>
        ) : (
          <>
            <dl className="space-y-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-muted-foreground">Contribution margin per unit</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {fmtNum(model.price)} − {fmtNum(model.variable)} = {money2(symbol, model.contribution)}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-muted-foreground">
                  Break-even point{' '}
                  <span className="text-xs">
                    ({model.rounded ? `rounded up from ${fmtNum(model.exactBe)}` : 'exact — the division lands whole'})
                  </span>
                </dt>
                <dd className="font-mono text-base font-semibold tabular-nums">
                  {model.beUnits.toLocaleString('en-US')} units
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-muted-foreground">Break-even revenue</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {model.beUnits.toLocaleString('en-US')} × {fmtNum(model.price)} = {money(symbol, model.beRevenue)}
                </dd>
              </div>
              {model.expected && (
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <dt className="text-muted-foreground">Profit at {fmtNum(model.expected.units)} units</dt>
                  <dd className={cn('font-mono font-medium tabular-nums', !model.expected.profitable && 'text-destructive')}>
                    {fmtNum(model.expected.units)} × {fmtNum(model.contribution)} − {fmtNum(model.fixed)} ={' '}
                    {profitText(symbol, model.expected.profit)}
                  </dd>
                </div>
              )}
              {model.expected && (
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <dt className="text-muted-foreground">Margin of safety</dt>
                  <dd className="w-full sm:w-auto">
                    <span className="font-mono font-semibold tabular-nums">
                      {model.expected.mos !== null ? `${fmtPct(model.expected.mos)}%` : '—'}
                    </span>
                    <span className="block text-xs font-normal leading-relaxed text-muted-foreground sm:text-right">
                      {model.expected.mos !== null
                        ? `Sales can fall ${fmtPct(model.expected.mos)}% before profit becomes loss.`
                        : `Expected sales are below the break-even point — the plan loses ${model.expected.lossText} a month as written.`}
                    </span>
                  </dd>
                </div>
              )}
            </dl>
            {model.rounded && (
              <p
                data-testid="be-rounding"
                className="mt-3 rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground"
              >
                The exact point is {fmtNum(model.exactBe)} units — you cannot sell two-thirds of a unit, so the honest
                answer is the next whole unit.
              </p>
            )}
          </>
        )}
      </div>

      {/* -------------------------------------------------------- chart */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 className="text-sm font-semibold">The crossover</h2>
          <p className="text-xs text-muted-foreground">
            revenue (units × price) against total cost (fixed + units × variable) — money up the side, units along the
            bottom
          </p>
        </div>
        {model.kind === 'idle' ? (
          <p className="mt-3 text-sm text-muted-foreground">The chart draws the moment all three cost inputs are in.</p>
        ) : (
          <>
            <svg
              data-testid="be-chart"
              role="img"
              aria-label="Break-even crossover chart"
              viewBox="0 0 560 320"
              className="mt-3 h-auto w-full"
            >
              {model.chart.yTicks.map((t) => (
                <g key={t.label}>
                  <line x1={PAD_L} x2={CHART_W - PAD_R} y1={t.y} y2={t.y} className="stroke-border" strokeWidth={1} />
                  <text x={PAD_L - 8} y={t.y + 3.5} textAnchor="end" fontSize={10} className="fill-muted-foreground">
                    {t.label}
                  </text>
                </g>
              ))}
              <line x1={PAD_L} x2={PAD_L} y1={PAD_T} y2={CHART_H - PAD_B} className="stroke-foreground/40" strokeWidth={1} />
              <line
                x1={PAD_L}
                x2={CHART_W - PAD_R}
                y1={CHART_H - PAD_B}
                y2={CHART_H - PAD_B}
                className="stroke-foreground/40"
                strokeWidth={1}
              />
              {model.chart.xTicks.map((t) => (
                <text
                  key={t.label}
                  x={t.x}
                  y={CHART_H - PAD_B + 16}
                  textAnchor="middle"
                  fontSize={10}
                  className="fill-muted-foreground"
                >
                  {t.label}
                </text>
              ))}
              {/* fixed cost — the dashed floor */}
              <polyline
                points={model.chart.fixedPts}
                fill="none"
                className="stroke-muted-foreground"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              {/* total cost — fixed plus a slope of variable */}
              <polyline points={model.chart.costPts} fill="none" className="stroke-foreground" strokeWidth={2} />
              {/* revenue — the emerald climb */}
              <polyline points={model.chart.revenuePts} fill="none" stroke="#059669" strokeWidth={2.5} />
              {model.chart.be ? (
                <g>
                  <circle
                    cx={model.chart.be.x}
                    cy={model.chart.be.y}
                    r={5}
                    fill="#059669"
                    className="stroke-background"
                    strokeWidth={2}
                  />
                  <text
                    x={model.chart.be.labelX}
                    y={model.chart.be.labelY}
                    textAnchor={model.chart.be.labelAnchor}
                    fontSize={11}
                    fontWeight={600}
                    fill="#059669"
                  >
                    Break-even · {model.chart.be.units.toLocaleString('en-US')} units
                  </text>
                </g>
              ) : (
                <text
                  x={(PAD_L + CHART_W - PAD_R) / 2}
                  y={PAD_T + 18}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  className="fill-destructive"
                >
                  Revenue never catches the cost line
                </text>
              )}
            </svg>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-[#059669]" /> Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-foreground" /> Total cost
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-0 w-4 border-t-2 border-dashed border-muted-foreground" /> Fixed
                costs
              </span>
            </div>
          </>
        )}
      </div>

      {/* -------------------------------------------------------- table */}
      {model.kind === 'ok' && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Around the break-even point — half, at, and half again above it, plus your plan if you gave one:
          </p>
          <div className="overflow-hidden rounded-xl border bg-card" data-testid="be-table">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Units</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Total cost</TableHead>
                  <TableHead className="text-right">Profit / Loss</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.rows.map((r) => (
                  <TableRow key={r.label}>
                    <TableCell className="whitespace-normal">
                      <span className="font-mono font-medium tabular-nums">{fmtNum(r.units)}</span>
                      <span className="ml-1.5 text-xs text-muted-foreground">{r.label}</span>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{money(symbol, r.revenue)}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">{money(symbol, r.cost)}</TableCell>
                    <TableCell
                      className={cn('text-right font-mono font-medium tabular-nums', r.loss && 'text-destructive')}
                    >
                      {profitText(symbol, r.profit)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableCaption className="px-4 pb-3 text-left text-xs leading-relaxed sm:px-5">
                At 100% you exactly cover the fixed costs — below it the fixed costs are a loss, above it every unit
                adds {money2(symbol, model.contribution)}.
              </TableCaption>
            </Table>
          </div>
        </div>
      )}

      {/* ------------------------------------------- assumptions + privacy */}
      <p className="text-xs leading-relaxed text-muted-foreground" data-testid="be-assumptions">
        The model assumes linear pricing, one product and no capacity limits — a first map, not a forecast. Real
        pricing breaks in tiers, variable costs step at volume discounts, and this page does not pretend otherwise.
      </p>

      <PrivacyStrip detail="Runs entirely on this device — the math is division and multiplication computed in this tab as you type. Nothing is stored or sent: there is no localStorage key, and reload resets the fields." />
    </div>
  )
}
