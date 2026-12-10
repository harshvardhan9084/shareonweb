'use client'

// Loan & Interest Studio — three money calculators sharing exact math:
//  · Loan: EMI via the standard annuity formula + a full amortization
//    schedule built month by month, with an optional extra payment whose
//    savings are computed by simulating the real schedule, not guessed.
//    A principal-vs-interest split bar draws straight from the summary totals.
//  · Compound: principal + monthly contributions at annual/monthly/daily
//    compounding, year-by-year table.
//  · Goal: required monthly contribution solved backwards from a target.
// CSV exports come straight from the same arrays the tables render.

import { useMemo, useState } from 'react'
import { Download, Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

type Mode = 'loan' | 'compound' | 'goal'

// The whole panel persists under sow-loan-settings-v1: the open mode, every
// input of all three calculators, the compounding frequency and the
// amortization table's show-all preference — the owner's doctrine in the
// flesh: a loan computed yesterday reopens with the same amount, term and
// extra payment. Money amounts are not secrets. Clear all restores these
// defaults. (No currency selector exists in this tool — amounts print as
// locale-formatted bare numbers — so there is no currency pref to persist.)
const DEFAULTS = {
  mode: 'loan' as Mode,
  amount: '250000',
  rate: '6.5',
  years: '25',
  extra: '0',
  monthly: '500',
  freq: 'monthly' as 'annual' | 'monthly' | 'daily',
  goalAmount: '50000',
  goalCurrent: '5000',
  showAll: false,
}

const MODES: Array<{ id: Mode; label: string }> = [
  { id: 'loan', label: 'Loan / EMI' },
  { id: 'compound', label: 'Compound interest' },
  { id: 'goal', label: 'Savings goal' },
]

function money(n: number): string {
  // NaN/Infinity would render as "NaN" or "∞" — an em dash says honestly
  // that there is no number to show.
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function nf(n: number): string {
  if (!Number.isFinite(n)) return '—'
  return Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

function Field({ id, label, value, onChange, unit, step }: { id: string; label: string; value: string; onChange: (v: string) => void; unit?: string; step?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} type="number" inputMode="decimal" min={0} step={step} value={value} onChange={(e) => onChange(e.target.value)} className="font-mono" />
        {unit && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{unit}</span>}
      </div>
    </div>
  )
}

function Big({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-3">
      <p className="text-xs font-medium text-primary">{label}</p>
      <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-primary">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border bg-muted/30 px-3.5 py-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

// Principal-vs-interest split bar — the "where the money goes" visual. It
// always mirrors the summary stats it sits under: the BASE schedule, without
// extra payments (that comparison lives in its own stat card). Static and
// honest by design — plain flex segments, no animation, no estimates.
function SplitBar({ principal, interest }: { principal: number; interest: number }) {
  const total = principal + interest
  // Guard: with no valid schedule there is nothing honest to draw — render
  // nothing rather than an empty bar.
  if (!(total > 0)) return null
  // Whole-percent split: principal rounds, interest takes the remainder, so
  // the two labels always sum to exactly 100%.
  const principalPct = Math.round((principal / total) * 100)
  const interestPct = 100 - principalPct
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5" aria-live="polite">
      <h2 className="text-sm font-semibold">Principal vs interest — where the money goes</h2>
      <div
        role="img"
        aria-label={`Principal ${principalPct}%, Interest ${interestPct}% of total payable`}
        className="mt-3 flex h-4 w-full overflow-hidden rounded-full bg-muted"
      >
        {/* principal takes its exact share; interest fills the rest, so the
            rounded track never shows a rounding gap */}
        <div className="bg-primary" style={{ width: `${(principal / total) * 100}%` }} />
        <div className="min-w-0 flex-1 bg-destructive" />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-sm">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-primary" />
          <span className="text-muted-foreground">Principal</span>
          <span className="font-mono tabular-nums">{money(principal)}</span>
          <span className="text-muted-foreground">({principalPct}%)</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-destructive" />
          <span className="text-muted-foreground">Interest</span>
          <span className="font-mono tabular-nums">{money(interest)}</span>
          <span className="text-muted-foreground">({interestPct}%)</span>
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Total payable {money(total)} — {money(principal)} borrowed plus {money(interest)} in interest.
      </p>
    </div>
  )
}

// ----------------------------------------------------------- loan schedule ---

interface SchedRow { month: number; payment: number; interest: number; principal: number; balance: number }

function amortize(amount: number, annualRate: number, months: number, extra: number): { rows: SchedRow[]; months: number; totalInterest: number; totalPaid: number } {
  const r = annualRate / 100 / 12
  // EMI with a floor guard: at 0% the payment is simply amount / months
  const emi = r === 0 ? amount / months : (amount * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
  const rows: SchedRow[] = []
  let balance = amount
  let totalInterest = 0
  let month = 0
  // hard cap at 1200 months (100 years) so bad inputs cannot loop forever
  while (balance > 0.005 && month < 1200) {
    month++
    const interest = balance * r
    let principal = emi + extra - interest
    if (principal <= 0) {
      throw new Error('The payment is smaller than the monthly interest — this loan never pays off.')
    }
    if (principal > balance) principal = balance
    balance -= principal
    totalInterest += interest
    rows.push({ month, payment: interest + principal, interest, principal, balance: Math.max(0, balance) })
  }
  const totalPaid = amount + totalInterest
  return { rows, months: month, totalInterest, totalPaid }
}

// --------------------------------------------------------------------- ui ----

export function LoanTool() {
  const [settings, set] = useToolSettings('loan', DEFAULTS)
  const { mode, amount, rate, years, extra, monthly, freq, goalAmount, goalCurrent, showAll } = settings

  const loan = useMemo(() => {
    if (mode !== 'loan') return null
    const P = Number(amount)
    const rateN = Number(rate)
    const months = Math.round(Number(years) * 12)
    // Number('1e999') is Infinity, and Infinity > 0 is true — the isFinite
    // half is what actually keeps absurd magnitudes out of the schedule.
    if (!(Number.isFinite(P) && P > 0) || !(rateN >= 0 && rateN <= 100) || !(months >= 1 && months <= 1200)) {
      return { ok: false as const, msg: 'Enter a positive amount, a rate between 0 and 100, and a term between 1 month and 100 years.' }
    }
    try {
      const base = amortize(P, rateN, months, 0)
      const rawExtra = Number(extra)
      const extraN = Number.isFinite(rawExtra) ? rawExtra : 0
      const withExtra = extraN > 0 ? amortize(P, rateN, months, extraN) : null
      return { ok: true as const, P, months, base, withExtra, extraN, emi: base.rows[0].payment }
    } catch (e) {
      return { ok: false as const, msg: e instanceof Error ? e.message : 'Those numbers do not work.' }
    }
  }, [mode, amount, rate, years, extra])

  const compound = useMemo(() => {
    if (mode !== 'compound') return null
    const rawP = Number(amount)
    const P = Number.isFinite(rawP) ? rawP : 0
    const rawMonthly = Number(monthly)
    const monthlyN = Number.isFinite(rawMonthly) ? rawMonthly : 0
    const rateN = Number(rate)
    const yearsN = Number(years)
    // Negatives are invalid input here, the way loan/goal modes treat them:
    // a −5000 start or a −100 "contribution" would print negative balances
    // as if they were legitimate results. The surrounding copy frames this
    // field as money going in ("Monthly contribution", "You contributed"),
    // so a negative value is rejected outright rather than relabeled as a
    // withdrawal — the tool has no withdrawal concept to lean on.
    if (!(P >= 0) || !(monthlyN >= 0) || !(rateN >= 0 && rateN <= 100) || !(yearsN > 0 && yearsN <= 100)) {
      return { ok: false as const, msg: 'Enter a starting amount and monthly contribution of zero or more, a rate between 0 and 100 and a horizon between 1 and 100 years.' }
    }
    const nPerYear = freq === 'annual' ? 1 : freq === 'monthly' ? 12 : 365
    // simulate month by month: contributions arrive at month end; interest
    // accrues at the chosen frequency. This keeps every frequency honest
    // without closed-form assumptions about contribution timing.
    const monthsTotal = Math.round(yearsN * 12)
    const perPeriodRate = rateN / 100 / nPerYear
    let balance = P
    let contributed = P
    const yearsOut: Array<{ year: number; balance: number; contributed: number }> = []
    for (let m = 1; m <= monthsTotal; m++) {
      // accrue one month of interest in nPerYear-sized slices
      const slices = nPerYear / 12
      balance *= Math.pow(1 + perPeriodRate, slices)
      balance += monthlyN
      contributed += monthlyN
      if (m % 12 === 0 || m === monthsTotal) {
        yearsOut.push({ year: Math.ceil(m / 12), balance, contributed })
      }
    }
    return { ok: true as const, yearsOut, finalBalance: balance, contributed, interest: balance - contributed }
  }, [mode, amount, monthly, rate, years, freq])

  const goal = useMemo(() => {
    if (mode !== 'goal') return null
    const target = Number(goalAmount)
    const rawCurrent = Number(goalCurrent)
    const current = Number.isFinite(rawCurrent) ? rawCurrent : 0
    const rateN = Number(rate)
    const yearsN = Number(years)
    if (!(Number.isFinite(target) && target > 0) || current < 0 || !(rateN >= 0 && rateN <= 100) || !(yearsN > 0 && yearsN <= 100)) {
      return { ok: false as const, msg: 'Enter a positive target, a rate between 0 and 100 and a horizon between 1 and 100 years.' }
    }
    if (current >= target) return { ok: false as const, msg: 'The starting amount already meets or beats the target — nothing to save.' }
    const months = Math.round(yearsN * 12)
    const monthlyRate = rateN / 100 / 12
    // FV of current + annuity of monthly contributions solving to target:
    // required contribution = (target − current·(1+r)^n) · r / ((1+r)^n − 1)
    if (monthlyRate === 0) {
      const need = (target - current) / months
      return { ok: true as const, need, months, note: 'At 0% this is simply the shortfall divided by the months.' }
    }
    const growth = Math.pow(1 + monthlyRate, months)
    const numerator = target - current * growth
    if (numerator <= 0) {
      return { ok: true as const, need: 0, months, note: 'Your starting amount alone grows past the target at this rate and horizon — no monthly contribution is required.' }
    }
    const need = (numerator * monthlyRate) / (growth - 1)
    return { ok: true as const, need, months, note: null as string | null }
  }, [mode, goalAmount, goalCurrent, rate, years])

  const exportSchedule = () => {
    if (!loan?.ok) return
    const rows = loan.withExtra?.rows ?? loan.base.rows
    const header = 'month,payment,interest,principal,balance'
    const body = rows.map((r) => `${r.month},${r.payment.toFixed(2)},${r.interest.toFixed(2)},${r.principal.toFixed(2)},${r.balance.toFixed(2)}`).join('\n')
    downloadBlob(new Blob([`${header}\n${body}\n`], { type: 'text/csv' }), 'amortization-schedule.csv')
  }

  const exportProjection = () => {
    if (!compound?.ok) return
    const header = 'year,balance,contributed_so_far,interest_so_far'
    const body = compound.yearsOut.map((y) => `${y.year},${y.balance.toFixed(2)},${y.contributed.toFixed(2)},${(y.balance - y.contributed).toFixed(2)}`).join('\n')
    downloadBlob(new Blob([`${header}\n${body}\n`], { type: 'text/csv' }), 'compound-projection.csv')
  }

  const clearAll = () => { set({ amount: '250000', rate: '6.5', years: '25', extra: '0', monthly: '500', freq: 'monthly', goalAmount: '50000', goalCurrent: '5000' }) }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Calculator mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => set({ mode: m.id })}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                mode === m.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {m.label}
            </button>
          ))}
          </div>
          <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={clearAll}>
            <Eraser className="size-3.5" aria-hidden="true" /> Clear all
          </Button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {mode === 'loan' && (
            <>
              <Field id="loan-amt" label="Loan amount" value={amount} onChange={(v) => set({ amount: v })} />
              <Field id="loan-rate" label="Annual interest rate" unit="%" value={rate} onChange={(v) => set({ rate: v })} step="0.01" />
              <Field id="loan-years" label="Term" unit="years" value={years} onChange={(v) => set({ years: v })} step="0.5" />
              <Field id="loan-extra" label="Extra payment per month (optional)" value={extra} onChange={(v) => set({ extra: v })} />
            </>
          )}
          {mode === 'compound' && (
            <>
              <Field id="comp-amt" label="Starting amount" value={amount} onChange={(v) => set({ amount: v })} />
              <Field id="comp-monthly" label="Monthly contribution" value={monthly} onChange={(v) => set({ monthly: v })} />
              <Field id="comp-rate" label="Annual rate" unit="%" value={rate} onChange={(v) => set({ rate: v })} step="0.01" />
              <div className="space-y-1.5">
                <Label htmlFor="comp-freq">Compounding</Label>
                <select id="comp-freq" value={freq} onChange={(e) => set({ freq: e.target.value as typeof freq })} className="h-9 w-full rounded-lg border bg-background px-3 text-sm">
                  <option value="annual">Annual</option>
                  <option value="monthly">Monthly</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
              <Field id="comp-years" label="Horizon" unit="years" value={years} onChange={(v) => set({ years: v })} />
            </>
          )}
          {mode === 'goal' && (
            <>
              <Field id="goal-target" label="Target amount" value={goalAmount} onChange={(v) => set({ goalAmount: v })} />
              <Field id="goal-current" label="Already saved" value={goalCurrent} onChange={(v) => set({ goalCurrent: v })} />
              <Field id="goal-rate" label="Expected annual return" unit="%" value={rate} onChange={(v) => set({ rate: v })} step="0.01" />
              <Field id="goal-years" label="Horizon" unit="years" value={years} onChange={(v) => set({ years: v })} />
            </>
          )}
        </div>
        <PrivacyStrip detail="Computed in this tab with the standard annuity and compound formulas — no lender quotes, no data collection, nothing sent. Every input, the compounding frequency and the table preference are saved only in this browser (sow-loan-settings-v1); Clear all resets them." />
      </div>

      {/* ---------------------------------------------------------- loan */}
      {mode === 'loan' && (
        !loan?.ok ? (
          <div className="rounded-xl border bg-card p-4 sm:p-5"><p className="text-sm text-destructive" role="alert">{loan?.msg}</p></div>
        ) : (
          <>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
              <Big label="Monthly payment" value={money(loan.emi)} sub={`${money(loan.emi + (loan.extraN || 0))} with your extra payment`} />
              <Stat label="Total interest" value={money(loan.base.totalInterest)} sub={`${((loan.base.totalInterest / loan.P) * 100).toFixed(0)}% of the amount borrowed`} />
              <Stat label="Total repaid" value={money(loan.base.totalPaid)} sub={`${loan.base.months} months`} />
              <Stat
                label={loan.withExtra ? `Extra ${money(loan.extraN)}/month saves` : 'Add an extra payment to see savings'}
                value={loan.withExtra ? money(loan.base.totalInterest - loan.withExtra.totalInterest) : '—'}
                sub={loan.withExtra ? `paid off ${loan.base.months - loan.withExtra.months} months earlier` : undefined}
              />
            </div>
            {/* -------------------------------- principal vs interest split */}
            <SplitBar principal={loan.P} interest={loan.base.totalInterest} />
            <div className="rounded-xl border bg-card">
              <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
                <h2 className="text-sm font-semibold">Amortization schedule — every month</h2>
                <div className="ml-auto flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={exportSchedule}>
                    <Download className="size-3.5" aria-hidden="true" /> CSV
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => set({ showAll: !showAll })}>
                    {showAll ? 'Show first 12' : `Show all ${loan.withExtra?.rows.length ?? loan.base.months}`}
                  </Button>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-4 py-2 font-medium">#</th>
                      <th className="px-4 py-2 font-medium">Payment</th>
                      <th className="px-4 py-2 font-medium">Interest</th>
                      <th className="px-4 py-2 font-medium">Principal</th>
                      <th className="px-4 py-2 font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {(showAll ? loan.withExtra?.rows ?? loan.base.rows : (loan.withExtra?.rows ?? loan.base.rows).slice(0, 12)).map((r) => (
                      <tr key={r.month} className="border-b last:border-0">
                        <td className="px-4 py-1.5 text-muted-foreground">{r.month}</td>
                        <td className="px-4 py-1.5">{money(r.payment)}</td>
                        <td className="px-4 py-1.5">{money(r.interest)}</td>
                        <td className="px-4 py-1.5">{money(r.principal)}</td>
                        <td className="px-4 py-1.5">{money(r.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}

      {/* ------------------------------------------------------ compound */}
      {mode === 'compound' && (
        !compound?.ok ? (
          <div className="rounded-xl border bg-card p-4 sm:p-5"><p className="text-sm text-destructive" role="alert">{compound?.msg}</p></div>
        ) : (
          <>
            <div className="grid gap-2.5 sm:grid-cols-3" aria-live="polite">
              <Big label="Final balance" value={money(compound.finalBalance)} sub={`${freq} compounding at ${rate}%`} />
              <Stat label="You contributed" value={money(compound.contributed)} sub="starting amount + monthly contributions" />
              <Stat label="Interest earned" value={money(compound.interest)} sub={`${((compound.interest / Math.max(compound.contributed, 1)) * 100).toFixed(0)}% on top of contributions`} />
            </div>
            <div className="rounded-xl border bg-card">
              <div className="flex items-center gap-3 border-b px-4 py-2.5">
                <h2 className="text-sm font-semibold">Year-by-year projection</h2>
                <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={exportProjection}>
                  <Download className="size-3.5" aria-hidden="true" /> CSV
                </Button>
              </div>
              <div className="max-h-96 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-4 py-2 font-medium">Year</th>
                      <th className="px-4 py-2 font-medium">Balance</th>
                      <th className="px-4 py-2 font-medium">Contributed</th>
                      <th className="px-4 py-2 font-medium">Interest so far</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {compound.yearsOut.map((y) => (
                      <tr key={y.year} className="border-b last:border-0">
                        <td className="px-4 py-1.5 text-muted-foreground">{y.year}</td>
                        <td className="px-4 py-1.5">{money(y.balance)}</td>
                        <td className="px-4 py-1.5">{money(y.contributed)}</td>
                        <td className="px-4 py-1.5">{money(y.balance - y.contributed)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}

      {/* ---------------------------------------------------------- goal */}
      {mode === 'goal' && (
        !goal?.ok ? (
          <div className="rounded-xl border bg-card p-4 sm:p-5"><p className="text-sm text-destructive" role="alert">{goal?.msg}</p></div>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-3" aria-live="polite">
            <Big label="Monthly contribution needed" value={money(goal.need)} sub={`${goal.months} months to reach ${money(Number(goalAmount))}`} />
            <Stat label="Total you will put in" value={money(Number(goalCurrent) + goal.need * goal.months)} sub="starting amount + contributions" />
            <Stat label="Growth does the rest" value={money(Math.max(0, Number(goalAmount) - (Number(goalCurrent) + goal.need * goal.months)))} sub="covered by interest at the assumed rate" />
            {goal.note && <p className="sm:col-span-3 text-xs text-muted-foreground">{goal.note}</p>}
          </div>
        )
      )}

      <p className="rounded-xl border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
        These are exact calculations of the numbers you entered — the standard annuity (EMI) formula for the loan, and month-by-month simulation for
        everything else. What they cannot know: lender fees, insurance, rate changes, taxes. A real offer always wins over a calculator.
      </p>
    </div>
  )
}
