'use client'

// Income tax calculator, FY 2025-26 (AY 2026-27): the new regime and the old
// regime computed on the same inputs, side by side, with the cheaper one named
// and the reason named beside it. Every figure prints with the arithmetic that
// produced it, every cap is applied out loud in an amber sentence, and a
// negative amount is refused with the reason instead of absorbed into a number.
// Slabs, rebate, surcharge and cess follow the published rules for individual
// residents; this is arithmetic, not advice, and nothing leaves the tab.

import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type AgeBand = 'below60' | '60to80' | 'above80'
/** A slab band: income up to `limit` is charged `rate` (Infinity opens the top band). */
type Slab = readonly [limit: number, rate: number]
/** Surcharge tier: income above `above` pays `rate` of the tax. */
type Tier = { above: number; rate: number }

/** Parsed money: blank is distinct from zero so the panel can wait instead of computing. */
type Parsed = { kind: 'blank' } | { kind: 'ok'; value: number } | { kind: 'refusal'; why: string }

type SlabRow = {
  from: number
  to: number
  rate: number
  charged: number
  openEnded: boolean
  first: boolean
}

type RegimeResult = {
  taxable: number
  tax: number
  rebate: number
  afterRebate: number
  surcharge: number
  surchargeRate: number
  relief87a: number
  reliefSurcharge: number
  relief: number
  cess: number
  total: number
  rows: SlabRow[]
}

type Verdict = { winner: 'new' | 'old' | 'tie'; savings: number; why: string }

// The published FY 2025-26 numbers, stated where they are used so a change is
// a one-line edit next to the rule it changes.
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

const NEW_SLABS: readonly Slab[] = [
  [400000, 0],
  [800000, 0.05],
  [1200000, 0.1],
  [1600000, 0.15],
  [2000000, 0.2],
  [2400000, 0.25],
  [Number.POSITIVE_INFINITY, 0.3],
]

const OLD_SLABS: Record<AgeBand, readonly Slab[]> = {
  below60: [
    [250000, 0],
    [500000, 0.05],
    [1000000, 0.2],
    [Number.POSITIVE_INFINITY, 0.3],
  ],
  '60to80': [
    [300000, 0],
    [500000, 0.05],
    [1000000, 0.2],
    [Number.POSITIVE_INFINITY, 0.3],
  ],
  // The published super senior slabs run 20 percent from 5L to 10L: the 5
  // percent band of the younger shapes has no room once the exemption starts
  // at 5L, so it drops out rather than printing a band that charges nothing.
  above80: [
    [500000, 0],
    [1000000, 0.2],
    [Number.POSITIVE_INFINITY, 0.3],
  ],
}

const NEW_TIERS: readonly Tier[] = [
  { above: 5000000, rate: 0.1 },
  { above: 10000000, rate: 0.15 },
  { above: 20000000, rate: 0.25 },
]

const OLD_TIERS: readonly Tier[] = [...NEW_TIERS, { above: 50000000, rate: 0.37 }]

const AGE_LABEL: Record<AgeBand, string> = { below60: 'Below 60', '60to80': '60 to 80', above80: 'Above 80' }

const CAP_80C = 150000
const CAP_80D = 100000
const CAP_NPS = 50000
const CAP_HOME = 200000

const DEFAULTS = {
  income: '',
  salaried: true,
  age: 'below60' as AgeBand,
  c80: '',
  d80: '',
  nps: '',
  home: '',
  other: '',
  hraReceived: '',
  hraRent: '',
  hraBasic: '',
  metro: false,
}

const SAMPLE = {
  income: '15,00,000',
  salaried: true,
  age: 'below60' as AgeBand,
  c80: '1,50,000',
  d80: '25,000',
  nps: '50,000',
  home: '2,00,000',
  other: '',
  hraReceived: '2,40,000',
  hraRent: '2,40,000',
  hraBasic: '6,00,000',
  metro: false,
}

/** Comma and rupee sign tolerant money parse; blank, negative and garbage are
 *  three distinct outcomes so the panel can wait, refuse or compute. */
function money(raw: string, field: string): Parsed {
  const v = raw.trim().replace(/[₹,\s]/g, '')
  if (v === '') return { kind: 'blank' }
  const n = Number.parseFloat(v)
  if (!Number.isFinite(n)) return { kind: 'refusal', why: `"${raw.trim()}" is not a number this form can read` }
  if (n < 0) return { kind: 'refusal', why: `a negative ${field} is not a thing this form allows` }
  return { kind: 'ok', value: n }
}

/** Optional field reader: a refusal never reaches this because refusals gate
 *  the whole panel, so blank and refused both fall back to zero here. */
function pick(p: Parsed): number {
  return p.kind === 'ok' ? p.value : 0
}

function capAt(v: number, cap: number): { used: number; breach: boolean } {
  return { used: Math.min(v, cap), breach: v > cap }
}

function capFlag(p: Parsed, cap: number): string | undefined {
  if (p.kind !== 'ok' || p.value <= cap) return undefined
  return `Capped at ${inr.format(cap)}, you entered ${inr.format(p.value)}.`
}

function slabTax(taxable: number, slabs: readonly Slab[]): number {
  let tax = 0
  let prev = 0
  for (const [limit, rate] of slabs) {
    if (taxable <= prev) break
    tax += (Math.min(taxable, limit) - prev) * rate
    prev = limit
  }
  return tax
}

/** The bands this income actually touches, top clipped to the income, so every
 *  row's charged figure is (to − from) × rate and the table audits itself. */
function slabRows(taxable: number, slabs: readonly Slab[]): SlabRow[] {
  const rows: SlabRow[] = []
  let prev = 0
  for (const [limit, rate] of slabs) {
    if (taxable <= prev) break
    const to = Math.min(taxable, limit)
    rows.push({ from: prev, to, rate, charged: (to - prev) * rate, openEnded: !Number.isFinite(limit), first: prev === 0 })
    prev = limit
  }
  return rows
}

function bandLabel(r: SlabRow): string {
  if (r.first) return `Up to ${inr.format(r.to)}`
  if (r.openEnded) return `Above ${inr.format(r.from)}`
  return `${inr.format(r.from)} to ${inr.format(r.to)}`
}

function surchargeRate(x: number, tiers: readonly Tier[]): number {
  const desc = [...tiers].reverse()
  for (const t of desc) if (x > t.above) return t.rate
  return 0
}

/** Highest surcharge threshold strictly below x, or null when x sits under
 *  the first one: the anchor point for the marginal relief that smooths the
 *  jump a surcharge step would otherwise put on one rupee of extra income. */
function reliefThreshold(x: number, tiers: readonly Tier[]): number | null {
  let t: number | null = null
  for (const tier of tiers) if (tier.above < x && (t === null || tier.above > t)) t = tier.above
  return t
}

function ratePct(r: number): string {
  return `${Math.round(r * 100)}%`
}

/** One regime, whole pipeline: slabs, 87A rebate, surcharge, both marginal
 *  reliefs, then 4 percent cess on what survives them. reliefAbove carries
 *  the 12L marginal relief rule (new regime only; null turns it off). */
function computeRegime(opts: {
  taxable: number
  slabs: readonly Slab[]
  tiers: readonly Tier[]
  rebateLimit: number
  rebateCap: number
  reliefAbove: number | null
}): RegimeResult {
  const { taxable, slabs, tiers, rebateLimit, rebateCap, reliefAbove } = opts
  const tax = slabTax(taxable, slabs)
  const rebate = taxable <= rebateLimit ? Math.min(tax, rebateCap) : 0
  const afterRebate = tax - rebate
  const sRate = surchargeRate(taxable, tiers)
  const surcharge = sRate * afterRebate
  const anchor = reliefThreshold(taxable, tiers)
  let reliefSurcharge = 0
  if (anchor !== null) {
    const sumAtX = tax + sRate * tax
    const taxAtT = slabTax(anchor, slabs)
    const sumAtT = taxAtT + surchargeRate(anchor, tiers) * taxAtT
    reliefSurcharge = Math.max(0, sumAtX - sumAtT - (taxable - anchor))
  }
  let relief87a = 0
  if (reliefAbove !== null && taxable > reliefAbove) {
    relief87a = Math.max(0, afterRebate + surcharge - reliefSurcharge - (taxable - reliefAbove))
  }
  const relief = relief87a + reliefSurcharge
  const beforeCess = afterRebate + surcharge - relief
  const cess = beforeCess * 0.04
  const total = beforeCess + cess
  return {
    taxable,
    tax,
    rebate,
    afterRebate,
    surcharge,
    surchargeRate: sRate,
    relief87a,
    reliefSurcharge,
    relief,
    cess,
    total,
    rows: slabRows(taxable, slabs),
  }
}

/** HRA exemption, the statutory three way minimum, floored at zero because a
 *  rent under 10 percent of basic must not print a negative exemption. */
function hraExemption(received: number, rent: number, basic: number, metro: boolean): number {
  const rentShare = rent - 0.1 * basic
  const cityShare = (metro ? 0.5 : 0.4) * basic
  return Math.max(0, Math.min(received, rentShare, cityShare))
}

function buildVerdict(newR: RegimeResult, oldR: RegimeResult, newDed: number, oldDed: number): Verdict {
  const diff = newR.total - oldR.total
  if (Math.abs(diff) < 0.5) {
    return {
      winner: 'tie',
      savings: 0,
      why: 'Both regimes land on the same total for these numbers: the deduction sets and the slab shapes cancel each other out.',
    }
  }
  if (diff > 0) {
    return {
      winner: 'old',
      savings: diff,
      why: `The old regime's deductions (${inr.format(oldDed)} against the new regime's ${inr.format(newDed)}) pull the taxable base down far enough to beat the new regime's slab rates.`,
    }
  }
  return {
    winner: 'new',
    savings: -diff,
    why:
      oldDed > newDed
        ? `The old regime's larger deduction set (${inr.format(oldDed)} against ${inr.format(newDed)}) still loses: the new regime's slab rates finish cheaper on these numbers.`
        : `The old regime brings no larger deduction set here (${inr.format(oldDed)} against ${inr.format(newDed)}), so the new regime's slab rates win on their own.`,
  }
}

function rebateNote(rebate: number, cap: number): string {
  return rebate > 0 ? `87A: min(tax, ${inr.format(cap)})` : 'no rebate at this taxable level'
}

function surchargeNote(rate: number): string {
  return rate > 0 ? `${ratePct(rate)} of the tax after rebate` : 'none below ₹50,00,000'
}

function reliefNote(r: RegimeResult): string {
  if (r.relief87a > 0 && r.reliefSurcharge > 0) return 'both the 87A cap and the surcharge smoothing applied'
  if (r.relief87a > 0) return 'caps the payable at the excess over ₹12,00,000'
  if (r.reliefSurcharge > 0) return 'smooths the surcharge jump at the threshold'
  return 'none at this income'
}

function MoneyField(props: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  refusal?: string
  flag?: string
  hint?: string
  className?: string
}) {
  const { id, label, value, onChange, placeholder, refusal, flag, hint, className } = props
  return (
    <div className={`min-w-0 space-y-1.5 ${className ?? ''}`}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={refusal ? true : undefined}
      />
      {refusal && <p className="text-xs leading-relaxed text-destructive">{refusal}</p>}
      {!refusal && flag && <p className="text-xs leading-relaxed text-warning-foreground">{flag}</p>}
      {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  )
}

function Row(props: { label: string; value: string; note?: string; strong?: boolean; testid?: string }) {
  const { label, value, note, strong, testid } = props
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        {note && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{note}</p>}
      </div>
      <p
        data-testid={testid}
        className={`shrink-0 tabular-nums ${strong ? 'font-display text-xl font-semibold tracking-[-0.02em]' : 'font-medium'}`}
      >
        {value}
      </p>
    </div>
  )
}

function RegimeCard(props: {
  title: string
  result: RegimeResult
  gross: number
  deductions: number
  partsLine: string
  rebateCap: number
  cheaper: boolean
  totalTestid: string
}) {
  const { title, result: r, gross, deductions, partsLine, rebateCap, cheaper, totalTestid } = props
  return (
    <div className="min-w-0 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        {cheaper && <Badge>Cheaper</Badge>}
      </div>
      <div className="mt-2 divide-y divide-border/60">
        <Row label="Taxable income" value={inr.format(r.taxable)} note="gross minus this regime's deductions" />
        <Row label="Tax before rebate" value={inr.format(r.tax)} note="the slab tables below show the bands" />
        <Row label="Rebate 87A" value={inr.format(r.rebate)} note={rebateNote(r.rebate, rebateCap)} />
        <Row label="Tax after rebate" value={inr.format(r.afterRebate)} note="tax minus the rebate" />
        <Row label="Surcharge" value={inr.format(r.surcharge)} note={surchargeNote(r.surchargeRate)} />
        <Row label="Marginal relief" value={inr.format(r.relief)} note={reliefNote(r)} />
        <Row label="Cess" value={inr.format(r.cess)} note="4% of tax + surcharge − relief" />
        <Row label="Total payable" value={inr.format(r.total)} strong testid={totalTestid} />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">The math:</span> taxable = {inr.format(gross)} −{' '}
        {inr.format(deductions)} = {inr.format(r.taxable)}; total = {inr.format(r.tax)} − {inr.format(r.rebate)} +{' '}
        {inr.format(r.surcharge)} − {inr.format(r.relief)} + {inr.format(r.cess)} = {inr.format(r.total)}.
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{partsLine}</p>
    </div>
  )
}

function SlabTable(props: { title: string; rows: SlabRow[] }) {
  const { title, rows } = props
  return (
    <div className="min-w-0 rounded-xl border bg-card p-4">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Deductions cover the whole income here, so no band is charged.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}: band, rate and the tax charged inside each band for this income</caption>
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th scope="col" className="px-2 py-2 font-medium text-muted-foreground">
                  Band
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium text-muted-foreground">
                  Rate
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium text-muted-foreground">
                  Tax in band
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.from}-${r.rate}`} className="border-t">
                  <td className="px-2 py-2 tabular-nums">{bandLabel(r)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{ratePct(r.rate)}</td>
                  <td className="px-2 py-2 text-right font-medium tabular-nums">{inr.format(r.charged)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function IncomeTaxCalculatorTool() {
  const [gross, setGross] = useState(DEFAULTS.income)
  const [salaried, setSalaried] = useState(DEFAULTS.salaried)
  const [age, setAge] = useState<AgeBand>(DEFAULTS.age)
  const [c80, setC80] = useState(DEFAULTS.c80)
  const [d80, setD80] = useState(DEFAULTS.d80)
  const [nps, setNps] = useState(DEFAULTS.nps)
  const [home, setHome] = useState(DEFAULTS.home)
  const [other, setOther] = useState(DEFAULTS.other)
  const [hraReceived, setHraReceived] = useState(DEFAULTS.hraReceived)
  const [hraRent, setHraRent] = useState(DEFAULTS.hraRent)
  const [hraBasic, setHraBasic] = useState(DEFAULTS.hraBasic)
  const [metro, setMetro] = useState(DEFAULTS.metro)

  const income = money(gross, 'income')
  const c80P = money(c80, '80C amount')
  const d80P = money(d80, '80D amount')
  const npsP = money(nps, 'NPS amount')
  const homeP = money(home, 'home loan interest')
  const otherP = money(other, 'other deductions amount')
  // HRA participates only while Salaried is on: the greyed block contributes
  // nothing, including its refusals, because it is out of the math entirely.
  const hraP = salaried
    ? {
        received: money(hraReceived, 'HRA received'),
        rent: money(hraRent, 'rent'),
        basic: money(hraBasic, 'basic salary'),
      }
    : null

  const refusals: string[] = []
  const parsedAll = [income, c80P, d80P, npsP, homeP, otherP]
  if (hraP) parsedAll.push(hraP.received, hraP.rent, hraP.basic)
  for (const p of parsedAll) if (p.kind === 'refusal') refusals.push(p.why)

  let hraValue = 0
  let hraParts: { received: number; rentShare: number; cityShare: number } | null = null
  if (hraP && hraP.received.kind === 'ok' && hraP.rent.kind === 'ok' && hraP.basic.kind === 'ok') {
    const receivedV = hraP.received.value
    const rentV = hraP.rent.value
    const basicV = hraP.basic.value
    hraValue = hraExemption(receivedV, rentV, basicV, metro)
    hraParts = { received: receivedV, rentShare: rentV - 0.1 * basicV, cityShare: (metro ? 0.5 : 0.4) * basicV }
  }
  const hraIncomplete =
    hraP !== null &&
    hraParts === null &&
    hraP.received.kind !== 'refusal' &&
    hraP.rent.kind !== 'refusal' &&
    hraP.basic.kind !== 'refusal' &&
    (hraReceived !== '' || hraRent !== '' || hraBasic !== '')

  const capC = capAt(pick(c80P), CAP_80C)
  const capD = capAt(pick(d80P), CAP_80D)
  const capN = capAt(pick(npsP), CAP_NPS)
  const capH = capAt(pick(homeP), CAP_HOME)
  const otherV = pick(otherP)
  const oldStd = salaried ? 50000 : 0
  const oldDeductions = oldStd + capC.used + capD.used + capN.used + capH.used + otherV + hraValue
  const newDeductions = salaried ? 75000 : 0

  const ready = income.kind === 'ok' && refusals.length === 0
  const grossV = income.kind === 'ok' ? income.value : 0
  const taxableNew = Math.max(0, grossV - newDeductions)
  const taxableOld = Math.max(0, grossV - oldDeductions)
  const newR = computeRegime({
    taxable: taxableNew,
    slabs: NEW_SLABS,
    tiers: NEW_TIERS,
    rebateLimit: 1200000,
    rebateCap: 60000,
    reliefAbove: 1200000,
  })
  const oldR = computeRegime({
    taxable: taxableOld,
    slabs: OLD_SLABS[age],
    tiers: OLD_TIERS,
    rebateLimit: 500000,
    rebateCap: 12500,
    reliefAbove: null,
  })
  const verdict = buildVerdict(newR, oldR, newDeductions, oldDeductions)

  const oldParts = [
    { name: 'standard deduction', value: oldStd },
    { name: '80C', value: capC.used },
    { name: '80D', value: capD.used },
    { name: 'NPS 80CCD(1B)', value: capN.used },
    { name: 'home loan 24(b)', value: capH.used },
    { name: 'other', value: otherV },
    { name: 'HRA', value: hraValue },
  ]
    .filter((p) => p.value > 0)
    .map((p) => `${p.name} ${inr.format(p.value)}`)
  const newParts = salaried ? [`standard deduction ${inr.format(75000)}`] : []
  const newPartsLine =
    newParts.length > 0 ? `Deductions: ${newParts.join(', ')}.` : 'Deductions: none, so taxable is the whole gross.'
  const oldPartsLine =
    oldParts.length > 0 ? `Deductions: ${oldParts.join(', ')}.` : 'Deductions: none, so taxable is the whole gross.'

  const loadSample = () => {
    setGross(SAMPLE.income)
    setSalaried(SAMPLE.salaried)
    setAge(SAMPLE.age)
    setC80(SAMPLE.c80)
    setD80(SAMPLE.d80)
    setNps(SAMPLE.nps)
    setHome(SAMPLE.home)
    setOther(SAMPLE.other)
    setHraReceived(SAMPLE.hraReceived)
    setHraRent(SAMPLE.hraRent)
    setHraBasic(SAMPLE.hraBasic)
    setMetro(SAMPLE.metro)
  }
  const clearAll = () => {
    setGross(DEFAULTS.income)
    setSalaried(DEFAULTS.salaried)
    setAge(DEFAULTS.age)
    setC80(DEFAULTS.c80)
    setD80(DEFAULTS.d80)
    setNps(DEFAULTS.nps)
    setHome(DEFAULTS.home)
    setOther(DEFAULTS.other)
    setHraReceived(DEFAULTS.hraReceived)
    setHraRent(DEFAULTS.hraRent)
    setHraBasic(DEFAULTS.hraBasic)
    setMetro(DEFAULTS.metro)
  }

  // The min() formula with the numbers substituted, or the one sentence the
  // negative case earns: a rent under 10 percent of basic floors the exemption
  // at zero, and printing that beats printing a minus inside a minimum.
  const hraFormula =
    hraParts === null
      ? null
      : hraParts.rentShare < 0
        ? `Rent is under 10% of basic, so the exemption lands at ${inr.format(0)}.`
        : `Exemption = min(${inr.format(hraParts.received)}, ${inr.format(hraParts.rentShare)}, ${inr.format(hraParts.cityShare)}) = ${inr.format(hraValue)}.`

  const verdictHeadline =
    verdict.winner === 'new'
      ? 'The new regime is cheaper'
      : verdict.winner === 'old'
        ? 'The old regime is cheaper'
        : 'Both regimes cost the same'
  const verdictSavings =
    verdict.winner === 'tie'
      ? 'Both totals print the same figure above.'
      : `Saves ${inr.format(verdict.savings)} against the ${verdict.winner === 'new' ? 'old' : 'new'} regime.`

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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5 sm:col-span-2">
          <Label htmlFor="tax-income">Gross annual income</Label>
          <Input
            id="tax-income"
            type="text"
            inputMode="decimal"
            value={gross}
            onChange={(e) => setGross(e.target.value)}
            placeholder="e.g. 15,00,000"
            aria-invalid={income.kind === 'refusal' ? true : undefined}
          />
          {income.kind === 'refusal' && <p className="text-xs leading-relaxed text-destructive">{income.why}</p>}
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <Switch id="tax-salaried" checked={salaried} onCheckedChange={setSalaried} aria-label="Salaried" />
          <div className="min-w-0">
            <Label htmlFor="tax-salaried">Salaried</Label>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              The standard deduction and HRA exemption need salary income.
            </p>
          </div>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="tax-age">Age band</Label>
          <Select value={age} onValueChange={(v) => setAge(v as AgeBand)}>
            <SelectTrigger id="tax-age" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(['below60', '60to80', 'above80'] as const).map((b) => (
                <SelectItem key={b} value={b}>
                  {AGE_LABEL[b]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs leading-relaxed text-muted-foreground">Changes the old regime exemption only.</p>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Two conventions worth stating: the age band moves the old regime exemption only, and the standard deduction
        applies only while Salaried is on.
      </p>

      <div className="space-y-3">
        <p className="text-sm font-medium">Deductions</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          The new regime ignores these deductions by design; only the standard deduction applies there.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MoneyField
            id="tax-80c"
            label={`80C (cap ${inr.format(CAP_80C)})`}
            value={c80}
            onChange={setC80}
            placeholder="e.g. 1,50,000"
            refusal={c80P.kind === 'refusal' ? c80P.why : undefined}
            flag={capFlag(c80P, CAP_80C)}
          />
          <MoneyField
            id="tax-80d"
            label={`80D (cap ${inr.format(CAP_80D)})`}
            value={d80}
            onChange={setD80}
            placeholder="e.g. 25,000"
            refusal={d80P.kind === 'refusal' ? d80P.why : undefined}
            flag={capFlag(d80P, CAP_80D)}
          />
          <MoneyField
            id="tax-nps"
            label={`NPS 80CCD(1B) (cap ${inr.format(CAP_NPS)})`}
            value={nps}
            onChange={setNps}
            placeholder="e.g. 50,000"
            refusal={npsP.kind === 'refusal' ? npsP.why : undefined}
            flag={capFlag(npsP, CAP_NPS)}
          />
          <MoneyField
            id="tax-home"
            label={`Home loan interest 24(b) (cap ${inr.format(CAP_HOME)})`}
            value={home}
            onChange={setHome}
            placeholder="e.g. 2,00,000"
            refusal={homeP.kind === 'refusal' ? homeP.why : undefined}
            flag={capFlag(homeP, CAP_HOME)}
          />
          <MoneyField
            id="tax-other"
            label="Other deductions (no cap)"
            value={other}
            onChange={setOther}
            placeholder="e.g. 40,000"
            hint="People put 80G donations or 80TTA interest here."
            refusal={otherP.kind === 'refusal' ? otherP.why : undefined}
            className="sm:col-span-2"
          />
        </div>
      </div>

      <fieldset
        disabled={!salaried}
        className={`min-w-0 rounded-xl border p-4 transition-opacity ${salaried ? '' : 'opacity-60'}`}
      >
        <legend className="px-1 text-sm font-medium">HRA exemption (old regime only)</legend>
        {!salaried && (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Greyed out because Salaried is off: HRA exemption needs salary income.
          </p>
        )}
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <MoneyField
            id="tax-hra-received"
            label="HRA received (annual)"
            value={hraReceived}
            onChange={setHraReceived}
            placeholder="e.g. 2,40,000"
            refusal={hraP && hraP.received.kind === 'refusal' ? hraP.received.why : undefined}
          />
          <MoneyField
            id="tax-hra-rent"
            label="Annual rent paid"
            value={hraRent}
            onChange={setHraRent}
            placeholder="e.g. 2,40,000"
            refusal={hraP && hraP.rent.kind === 'refusal' ? hraP.rent.why : undefined}
          />
          <MoneyField
            id="tax-hra-basic"
            label="Basic salary (annual)"
            value={hraBasic}
            onChange={setHraBasic}
            placeholder="e.g. 6,00,000"
            refusal={hraP && hraP.basic.kind === 'refusal' ? hraP.basic.why : undefined}
          />
          <div className="flex min-w-0 items-start gap-3">
            <Switch id="tax-hra-metro" checked={metro} onCheckedChange={setMetro} aria-label="Metro city" />
            <div className="min-w-0">
              <Label htmlFor="tax-hra-metro">Metro city</Label>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">50% of basic instead of 40%.</p>
            </div>
          </div>
        </div>
        {salaried && hraFormula && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{hraFormula}</p>
        )}
        {salaried && hraIncomplete && (
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Fill all three HRA fields for the exemption to count.
          </p>
        )}
      </fieldset>

      <div className="space-y-3" aria-live="polite">
        {ready ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <RegimeCard
                title="New regime"
                result={newR}
                gross={grossV}
                deductions={newDeductions}
                partsLine={newPartsLine}
                rebateCap={60000}
                cheaper={verdict.winner === 'new'}
                totalTestid="tax-new-total"
              />
              <RegimeCard
                title="Old regime"
                result={oldR}
                gross={grossV}
                deductions={oldDeductions}
                partsLine={oldPartsLine}
                rebateCap={12500}
                cheaper={verdict.winner === 'old'}
                totalTestid="tax-old-total"
              />
            </div>
            <div
              data-testid="tax-verdict"
              className="min-w-0 rounded-xl border border-primary/40 bg-primary/5 p-4"
            >
              <p className="text-xs font-medium text-muted-foreground">Verdict</p>
              <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">{verdictHeadline}</p>
              <p className="mt-1 text-sm text-foreground">{verdictSavings}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{verdict.why}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <SlabTable title="New regime slabs on this income" rows={newR.rows} />
              <SlabTable title={`Old regime slabs on this income (${AGE_LABEL[age]})`} rows={oldR.rows} />
            </div>
          </>
        ) : (
          <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm leading-relaxed text-muted-foreground">
            {income.kind === 'blank'
              ? 'The numbers wait for a gross annual income: type it and both regimes compute on the same inputs.'
              : 'The numbers wait while a refusal stands above. Fix it and both regimes compute again.'}
          </p>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Slabs, rebate, surcharge and cess are the published FY 2025-26 (AY 2026-27) rules for individual residents.
        This is arithmetic, not tax advice: a CA confirms what this tab estimates, and the forms still go to the Income
        Tax Department.
      </p>

      <PrivacyStrip detail="Every slab, rebate and surcharge line is computed in this tab from the published FY 2025-26 rules and printed beside its formula: no network, no storage, reload resets the panel." />
    </div>
  )
}
