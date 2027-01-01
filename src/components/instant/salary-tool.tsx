'use client'

// Salary converter: one amount in one frequency, read out in all of them.
// The pipeline is explicit and printed on the page: paid hours per shift
// (shift minus unpaid break), paid hours per week, overtime on top at its
// multiplier, then a single annual gross from which every other figure is
// derived. No tax pretending — the header and the note both say these are
// gross, pre-tax numbers, because every "take-home" estimate that skips
// brackets is a lie with extra steps.

import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Freq = 'hour' | 'day' | 'week' | 'biweek' | 'month' | 'year'

// The whole schedule persists under sow-salary-settings-v1: the amount, the
// frequency and every schedule field (shift, days, break, overtime, weeks) —
// a reopened tool converts the same pay. Pay figures are not secrets; Clear
// all restores these defaults. No tax or currency preference exists in this
// tool — the numbers are gross and currency-less by design, so there is no
// tax/currency pref to persist.
const DEFAULTS = {
  amount: '25',
  freq: 'hour' as Freq,
  shiftHours: '8',
  daysPerWeek: '5',
  breakMinutes: '60',
  otHours: '0',
  otMultiplier: '1.5',
  weeksPerYear: '52',
}

const FREQ_LABEL: Record<Freq, string> = {
  hour: 'per hour',
  day: 'per day',
  week: 'per week',
  biweek: 'per two weeks',
  month: 'per month',
  year: 'per year',
}

function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

function num(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 ? n : NaN
}

export function SalaryTool() {
  const [settings, set] = useToolSettings('salary', DEFAULTS)
  const { amount, freq, shiftHours, daysPerWeek, breakMinutes, otHours, otMultiplier, weeksPerYear } = settings

  const amt = num(amount)
  const shift = num(shiftHours)
  const days = num(daysPerWeek)
  const brk = num(breakMinutes)
  const ot = num(otHours)
  const otMult = num(otMultiplier)
  const weeks = num(weeksPerYear)

  const paidShift = Number.isFinite(shift) && Number.isFinite(brk) ? Math.max(0, shift - brk / 60) : NaN
  const paidWeek = Number.isFinite(paidShift) && Number.isFinite(days) ? paidShift * days : NaN
  const valid =
    Number.isFinite(amt) &&
    amt > 0 &&
    Number.isFinite(paidWeek) &&
    Number.isFinite(weeks) &&
    weeks > 0 &&
    paidWeek > 0

  // Paid hours per year (excluding overtime) and the base annual gross.
  const paidYear = paidWeek * weeks
  // The hourly rate the given amount implies. When the input IS hourly this
  // is just the amount; otherwise it is derived from the annual figure.
  let baseAnnual = NaN
  switch (freq) {
    case 'hour':
      baseAnnual = amt * paidYear
      break
    case 'day':
      baseAnnual = amt * days * weeks
      break
    case 'week':
      baseAnnual = amt * weeks
      break
    case 'biweek':
      baseAnnual = amt * (weeks / 2)
      break
    case 'month':
      baseAnnual = amt * 12
      break
    case 'year':
      baseAnnual = amt
      break
  }
  const hourly = freq === 'hour' ? amt : paidWeek > 0 ? baseAnnual / paidYear : NaN
  // Cleared or half-typed OT fields must not blank the whole table: the base
  // pay is fully computable without them, so non-finite OT inputs fall back
  // to 0 for the math instead of poisoning annual with NaN. `valid` stays
  // scoped to the base inputs, and the pipeline line still prints the raw
  // fields — fmt() shows an em dash for the one that was not given.
  const otSafe = Number.isFinite(ot) ? ot : 0
  const otMultSafe = Number.isFinite(otMult) ? otMult : 0
  const otAnnual = valid ? hourly * otMultSafe * otSafe * weeks : 0
  const annual = baseAnnual + otAnnual

  const rows: Array<{ label: string; value: number | null; hint?: string }> = [
    { label: 'Hourly', value: hourly, hint: `${fmt(paidShift, 2)} paid h/shift after the unpaid break` },
    { label: 'Daily', value: hourly * paidShift, hint: `${fmt(days, 0)} paid days a week` },
    { label: 'Weekly', value: (annual / weeks), hint: `${fmt(paidWeek, 2)} paid hours + ${fmt(ot, 2)} OT hours a week` },
    { label: 'Two weeks', value: annual / (weeks / 2) },
    { label: 'Monthly', value: annual / 12, hint: 'annual ÷ 12 — the calendar answer, not the bank’s 4-week one' },
    { label: 'Annual', value: annual, hint: `base ${fmt(baseAnnual)} + OT ${fmt(otAnnual)}` },
  ]

  const clearAll = () => { set({ amount: '25', freq: 'hour', shiftHours: '8', daysPerWeek: '5', breakMinutes: '60', otHours: '0', otMultiplier: '1.5', weeksPerYear: '52' }) }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="salary-amount">Pay amount</Label>
          <Input
            id="salary-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => set({ amount: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="salary-freq">Paid</Label>
          <Select value={freq} onValueChange={(v) => set({ freq: v as Freq })}>
            <SelectTrigger id="salary-freq" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(FREQ_LABEL) as Freq[]).map((f) => (
                <SelectItem key={f} value={f}>
                  {FREQ_LABEL[f]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="salary-weeks">Work weeks per year</Label>
          <Input
            id="salary-weeks"
            type="text"
            inputMode="numeric"
            value={weeksPerYear}
            onChange={(e) => set({ weeksPerYear: e.target.value })}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5">
          <Label htmlFor="salary-shift">Shift hours</Label>
          <Input
            id="salary-shift"
            type="text"
            inputMode="decimal"
            value={shiftHours}
            onChange={(e) => set({ shiftHours: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="salary-days">Days per week</Label>
          <Input
            id="salary-days"
            type="text"
            inputMode="decimal"
            value={daysPerWeek}
            onChange={(e) => set({ daysPerWeek: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="salary-break">Unpaid break (min)</Label>
          <Input
            id="salary-break"
            type="text"
            inputMode="numeric"
            value={breakMinutes}
            onChange={(e) => set({ breakMinutes: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="salary-ot">Overtime h/week</Label>
          <Input
            id="salary-ot"
            type="text"
            inputMode="decimal"
            value={otHours}
            onChange={(e) => set({ otHours: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="salary-otmult">OT multiplier</Label>
          <Input
            id="salary-otmult"
            type="text"
            inputMode="decimal"
            value={otMultiplier}
            onChange={(e) => set({ otMultiplier: e.target.value })}
          />
        </div>
      </div>

      {valid ? (
        <div data-testid="salary-table" className="overflow-hidden rounded-xl border" aria-live="polite">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Salary conversions, gross and pre-tax</caption>
            <thead>
              <tr className="border-b bg-muted/40 text-left">
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Period</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Gross pay</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium text-muted-foreground sm:table-cell">Basis</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.label} className={i === rows.length - 1 ? 'border-t bg-muted/20' : 'border-t'}>
                  <td className="px-4 py-2.5 font-medium">
                    {r.label}
                    {r.label === 'Annual' && <span className="sr-only"> total gross</span>}
                  </td>
                  <td data-testid={i === rows.length - 1 ? 'salary-annual' : `salary-${r.label.toLowerCase().replace(/\s+/g, '-')}`} className="px-4 py-2.5 text-right font-display font-semibold tabular-nums">
                    {Number.isFinite(r.value) ? fmt(r.value ?? 0) : '—'}
                  </td>
                  <td className="hidden px-4 py-2.5 text-xs text-muted-foreground sm:table-cell">{r.hint ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      ) : (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          Enter an amount and enough schedule detail (shift hours, days per week, weeks per year) to derive the conversions.
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The pipeline, printed so you can check it: paid shift = {fmt(paidShift, 2)} h ({fmt(shift, 2)} h −{' '}
        {fmt(brk, 0)} min unpaid) × {fmt(days, 0)} days = {fmt(paidWeek, 2)} paid hours/week; annual base ={' '}
        {FREQ_LABEL[freq]} {fmt(amt)} → {fmt(baseAnnual)}; overtime = {fmt(hourly, 2)} × {fmt(otMult, 2)} ×{' '}
        {fmt(ot, 2)} h × {fmt(weeks, 0)} wk = {fmt(otAnnual)}. These are gross, pre-tax numbers — income tax,
        social contributions, benefits and unpaid leave all sit on top of this, which is why the tool refuses
        to invent a “take-home” figure.
      </p>

      <PrivacyStrip detail="The conversion runs in this tab on every keystroke — your pay details are not sent anywhere. The amount, frequency and schedule fields are saved only in this browser (sow-salary-settings-v1); Clear all resets them." />
    </div>
  )
}
