'use client'

// Depreciation Calculator: the asset schedule behind the word, one row per
// year, arithmetic printed beside every charge. Three methods — straight-line,
// declining balance at any rate, double-declining at 2 ÷ life — and the one
// rule none of them breaks: the schedule never crosses salvage. A declining
// charge that would take the book value below salvage is capped, the capped
// row is named, and the flat years after it are stated. Plain arithmetic in
// this tab: no library, no network, no localStorage key.
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Method = 'straight-line' | 'declining' | 'double-declining'

interface Row {
  year: number
  open: number
  charge: number
  accumulated: number
  close: number
  capped: boolean
}

const SAMPLE = { cost: 48000, salvage: 6000, life: 6, rate: 25 }

function money(n: number): string {
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

interface Inputs {
  cost: number
  salvage: number
  life: number
  rate: number
}

interface Refusal {
  message: string
}

function schedule(inputs: Inputs, method: Method): { rows: Row[]; formula: string; rateLabel: string } | Refusal {
  const { cost, salvage, life, rate } = inputs
  if (!Number.isFinite(cost) || cost <= 0) return { message: 'the cost must be a positive number' }
  if (!Number.isFinite(salvage) || salvage < 0) return { message: 'the salvage value cannot be negative' }
  if (salvage >= cost) return { message: 'the salvage value must stay below the cost, or there is nothing to depreciate' }
  if (!Number.isFinite(life) || life < 1 || !Number.isInteger(life)) return { message: 'the useful life must be a whole number of years, one or more' }

  if (method === 'straight-line') {
    const charge = (cost - salvage) / life
    const rows: Row[] = []
    let accumulated = 0
    for (let year = 1; year <= life; year++) {
      const open = cost - accumulated
      // The final year absorbs the exact remainder instead of drifting.
      const c = year === life ? cost - salvage - accumulated : charge
      accumulated += c
      rows.push({ year, open, charge: c, accumulated, close: cost - accumulated, capped: false })
    }
    return {
      rows,
      formula: '(cost − salvage) ÷ life = (' + money(cost) + ' − ' + money(salvage) + ') ÷ ' + life,
      rateLabel: 'the same charge every year',
    }
  }

  const pct = method === 'double-declining' ? (2 / life) * 100 : rate
  if (method !== 'double-declining' && (!Number.isFinite(pct) || pct <= 0 || pct >= 100)) {
    return { message: 'the declining rate must sit between 0 and 100 percent, exclusive' }
  }
  const rateFraction = pct / 100
  const rows: Row[] = []
  let open = cost
  let accumulated = 0
  let cappedAt: number | null = null
  for (let year = 1; year <= life; year++) {
    const rawCharge = open * rateFraction
    let charge = rawCharge
    let capped = false
    if (open - charge < salvage) {
      charge = open - salvage
      capped = true
      if (cappedAt === null) cappedAt = year
    }
    if (open <= salvage + 1e-9) {
      charge = 0
      capped = false
    }
    accumulated += charge
    rows.push({ year, open, charge, accumulated, close: open - charge, capped })
    open = open - charge
  }
  const rateLabel =
    method === 'double-declining'
      ? `rate fixed at 2 ÷ ${life} = ${(rateFraction * 100).toFixed(2)}%`
      : `rate = ${pct}% (your choice, printed so the rows check)`
  const capNote = cappedAt ? ` — the charge capped at salvage in year ${cappedAt}` : ''
  return {
    rows,
    formula: 'charge = book value × rate' + capNote,
    rateLabel,
  }
}

export function DepreciationTool() {
  const [cost, setCost] = useState('')
  const [salvage, setSalvage] = useState('')
  const [life, setLife] = useState('')
  const [rate, setRate] = useState(String(SAMPLE.rate))
  const [method, setMethod] = useState<Method>('straight-line')

  const inputs = useMemo<Inputs>(
    () => ({
      cost: Number.parseFloat(cost),
      salvage: Number.parseFloat(salvage),
      life: Number.parseFloat(life),
      rate: Number.parseFloat(rate),
    }),
    [cost, salvage, life, rate],
  )

  const filled = cost.trim() !== '' && salvage.trim() !== '' && life.trim() !== ''
  const result = useMemo(() => (filled ? schedule(inputs, method) : null), [filled, inputs, method])
  const refused = result !== null && 'message' in result
  const table = result !== null && 'rows' in result ? result : null

  const summary = useMemo(() => {
    if (!table || table.rows.length === 0) return null
    const first = table.rows[0]
    const last = table.rows[table.rows.length - 1]
    return {
      firstCharge: first.charge,
      total: last.accumulated,
      close: last.close,
    }
  }, [table])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setCost(String(SAMPLE.cost))
            setSalvage(String(SAMPLE.salvage))
            setLife(String(SAMPLE.life))
            setRate(String(SAMPLE.rate))
          }}
        >
          Fill a sample asset
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dep-cost">Cost (what the asset cost)</Label>
          <Input id="dep-cost" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="48000" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dep-salvage">Salvage value (what it is worth at the end)</Label>
          <Input id="dep-salvage" inputMode="decimal" value={salvage} onChange={(e) => setSalvage(e.target.value)} placeholder="6000" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dep-life">Useful life (whole years)</Label>
          <Input id="dep-life" inputMode="numeric" value={life} onChange={(e) => setLife(e.target.value)} placeholder="6" />
        </div>
        {method === 'declining' && (
          <div className="space-y-1.5">
            <Label htmlFor="dep-rate">Declining rate (% per year, your choice)</Label>
            <Input id="dep-rate" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            <p className="text-xs text-muted-foreground">double-declining fixes this at 2 ÷ life; here the rate is yours and it prints beside the rows</p>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label>Method</Label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant={method === 'straight-line' ? 'default' : 'outline'} size="sm" onClick={() => setMethod('straight-line')} aria-pressed={method === 'straight-line'}>
            Straight-line
          </Button>
          <Button type="button" variant={method === 'declining' ? 'default' : 'outline'} size="sm" onClick={() => setMethod('declining')} aria-pressed={method === 'declining'}>
            Declining balance
          </Button>
          <Button type="button" variant={method === 'double-declining' ? 'default' : 'outline'} size="sm" onClick={() => setMethod('double-declining')} aria-pressed={method === 'double-declining'}>
            Double-declining
          </Button>
        </div>
      </div>

      {refused && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
          {'message' in result ? result.message : ''}
        </p>
      )}

      {table && (
        <div className="space-y-3" aria-live="polite">
          <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="depreciation-summary">
            <p className="text-xs font-medium text-muted-foreground">{table.rateLabel}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{table.formula}</p>
            {summary && (
              <p className="mt-2 font-display text-lg font-semibold tracking-[-0.02em]">
                First-year charge {money(summary.firstCharge)} · total depreciated {money(summary.total)} · closing book value {money(summary.close)}
              </p>
            )}
          </div>

          <div className="rounded-xl border bg-card p-4" data-testid="depreciation-table">
            <p className="text-xs font-medium text-muted-foreground">The schedule, one row per year</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Year-by-year depreciation with the arithmetic of each charge</caption>
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th scope="col" className="pb-1 pr-3 font-medium">Year</th>
                    <th scope="col" className="pb-1 pr-3 font-medium">Opening</th>
                    <th scope="col" className="pb-1 pr-3 font-medium">Charge</th>
                    <th scope="col" className="pb-1 pr-3 font-medium">Accumulated</th>
                    <th scope="col" className="pb-1 font-medium">Closing</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.year} className="border-t">
                      <td className="py-1.5 pr-3 font-medium tabular-nums">
                        {row.year}
                        {row.capped && <span className="ml-1.5 text-xs text-muted-foreground">capped at salvage</span>}
                      </td>
                      <td className="py-1.5 pr-3 tabular-nums">{money(row.open)}</td>
                      <td className="py-1.5 pr-3 tabular-nums">{money(row.charge)}</td>
                      <td className="py-1.5 pr-3 tabular-nums">{money(row.accumulated)}</td>
                      <td className="py-1.5 tabular-nums">{money(row.close)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {table.rows.some((r) => r.charge === 0 && r.year > 1) && (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                the schedule reached salvage before the life ran out, so the remaining years carry a zero charge and a flat book value — that flatness is stated here rather than hidden
              </p>
            )}
          </div>
        </div>
      )}

      {!filled && !refused && (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground" aria-live="polite">
          fill the cost, the salvage value and the life above, and the year-by-year schedule fills in with its arithmetic
        </p>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        What this page computes is the arithmetic of the three methods — depreciation conventions differ by jurisdiction and by
        asset class, and your jurisdiction&apos;s schedule (or your accountant&apos;s method) wins over any generic rule. This is a
        checkable table, not tax advice.
      </p>

      <PrivacyStrip detail="The schedule is division, multiplication and a per-year loop computed per keystroke in this tab, with no library and no network code. Nothing is stored — no localStorage key exists, so reload clears the inputs and the table." />
    </div>
  )
}
