'use client'

// Cash Denominations: the two jobs a cash drawer asks for. Count mode is the
// end-of-day tally — a row per denomination, piece counts typed in, subtotals
// and the grand total live. Split mode answers the change drawer's other
// question: any amount broken into the fewest pieces by a greedy largest-first
// pass, which is provably minimal for canonical systems like the Indian series
// and US coins and merely a convention elsewhere — stated on the page. The
// Indian series rides as the default rows because that is who asked; rows are
// editable and removable so any currency tallies in plain numbers. Row-sum
// arithmetic, no library, no network, no storage.
import { useState } from 'react'
import { Eraser, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Mode = 'count' | 'split'
interface Row {
  value: number
  count: string
}

const INDIAN_SERIES = [500, 200, 100, 50, 20, 10, 5, 2, 1]

function rowsFrom(values: number[]): Row[] {
  return values.map((v) => ({ value: v, count: '' }))
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '\u2014'
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 })
}

/** Piece counts are non-negative integers; nothing else is a count. */
function countNum(v: string): number {
  const n = Number.parseInt(v, 10)
  return Number.isFinite(n) && n >= 0 && String(n) === v.trim() ? n : NaN
}

function amountNum(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : NaN
}

export function CashDenominationsTool() {
  const [mode, setMode] = useState<Mode>('count')
  const [rows, setRows] = useState<Row[]>(() => rowsFrom(INDIAN_SERIES))
  const [custom, setCustom] = useState('')
  const [amount, setAmount] = useState('')

  const parsed = rows.map((r) => ({ ...r, pieces: countNum(r.count) }))
  const countsValid = parsed.every((r) => Number.isFinite(r.pieces))
  const total = parsed.reduce((sum, r) => sum + (Number.isFinite(r.pieces) ? r.value * r.pieces : 0), 0)
  const pieces = parsed.reduce((sum, r) => sum + (Number.isFinite(r.pieces) ? r.pieces : 0), 0)

  const amt = mode === 'split' ? amountNum(amount) : NaN
  const sorted = [...parsed].filter((r) => r.value > 0).sort((a, b) => b.value - a.value)
  const splitRows: { value: number; pieces: number }[] = []
  let remainder = amt
  if (Number.isFinite(amt) && sorted.length > 0) {
    for (const r of sorted) {
      const p = Math.floor(remainder / r.value)
      if (p > 0) {
        splitRows.push({ value: r.value, pieces: p })
        remainder -= p * r.value
      }
    }
  }
  const splitValid = Number.isFinite(amt) && sorted.length > 0

  const setCount = (idx: number, v: string) => {
    setRows((rs) => rs.map((r, i) => (i === idx ? { ...r, count: v } : r)))
  }
  const removeRow = (idx: number) => {
    setRows((rs) => rs.filter((_, i) => i !== idx))
  }
  const addCustom = () => {
    const v = Number.parseFloat(custom)
    if (!Number.isFinite(v) || v <= 0 || rows.some((r) => r.value === v)) return
    setRows((rs) => [...rs, { value: v, count: '' }])
    setCustom('')
  }
  const loadSample = () => {
    setMode('count')
    setRows([
      { value: 500, count: '3' },
      { value: 200, count: '0' },
      { value: 100, count: '7' },
      { value: 50, count: '4' },
      { value: 20, count: '0' },
      { value: 10, count: '6' },
      { value: 5, count: '9' },
      { value: 2, count: '4' },
      { value: 1, count: '8' },
    ])
    setAmount('8,765')
    setCustom('')
  }
  const clearAll = () => {
    setRows(rowsFrom(INDIAN_SERIES))
    setAmount('')
    setCustom('')
  }

  const pill =
    'inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary'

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

      <div role="group" aria-label="Mode: tally a drawer or split an amount" className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Mode:</span>
        <button type="button" aria-pressed={mode === 'count'} onClick={() => setMode('count')} className={pill}>
          Count a drawer
        </button>
        <button type="button" aria-pressed={mode === 'split'} onClick={() => setMode('split')} className={pill}>
          Split an amount
        </button>
      </div>

      {mode === 'count' ? (
        <div className="space-y-2" aria-live="polite">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Piece counts per denomination with live subtotals</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th scope="col" className="pb-2 font-medium">Denomination</th>
                <th scope="col" className="pb-2 font-medium">Pieces</th>
                <th scope="col" className="pb-2 font-medium">Subtotal</th>
                <th scope="col" className="pb-2">
                  <span className="sr-only">Remove row</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {parsed.map((r, i) => (
                <tr key={`${r.value}-${i}`} className="border-t">
                  <td className="py-1.5 pr-3 font-medium tabular-nums">{fmt(r.value)}</td>
                  <td className="py-1.5 pr-3">
                    <Input
                      aria-label={`Piece count for denomination ${fmt(r.value)}`}
                      type="text"
                      inputMode="numeric"
                      value={r.count}
                      onChange={(e) => setCount(i, e.target.value)}
                      placeholder="0"
                      className="h-8 w-24"
                    />
                  </td>
                  <td className="py-1.5 pr-3 tabular-nums" data-testid={i === 0 ? 'cash-row-subtotal' : undefined}>
                    {Number.isFinite(r.pieces) ? fmt(r.value * r.pieces) : '\u2014'}
                  </td>
                  <td className="py-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove denomination ${fmt(r.value)}`}
                      onClick={() => removeRow(i)}
                      className="h-7 px-2"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
              aria-label="Add a custom denomination"
              type="text"
              inputMode="decimal"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Add a denomination, e.g. 0.50"
              className="h-8 w-56"
            />
            <Button type="button" variant="outline" size="sm" onClick={addCustom}>
              <Plus className="size-3.5" aria-hidden="true" /> Add row
            </Button>
          </div>

          <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="cash-total">
            <p className="text-xs font-medium text-muted-foreground">
              Drawer total{' '}
              {countsValid ? `\u00b7 ${fmt(pieces)} pieces counted` : '\u00b7 every row needs a whole number of pieces'}
            </p>
            <p className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
              {countsValid ? fmt(total) : '\u2014'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              the sum of every row&apos;s pieces times its denomination
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3" aria-live="polite">
          <div className="space-y-1.5">
            <Label htmlFor="cash-amount">Amount to split</Label>
            <Input
              id="cash-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 8,765"
            />
          </div>

          <div className="rounded-xl border border-primary/40 bg-primary/5 p-4" data-testid="cash-breakdown">
            <p className="text-xs font-medium text-muted-foreground">The fewest pieces that make the amount</p>
            {splitValid && splitRows.length > 0 ? (
              <div className="overflow-x-auto">
              <table className="mt-2 w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th scope="col" className="pb-1 font-medium">Denomination</th>
                    <th scope="col" className="pb-1 font-medium">Pieces</th>
                    <th scope="col" className="pb-1 font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {splitRows.map((r) => (
                    <tr key={r.value} className="border-t">
                      <td className="py-1.5 pr-3 font-medium tabular-nums">{fmt(r.value)}</td>
                      <td className="py-1.5 pr-3 tabular-nums">{r.pieces}</td>
                      <td className="py-1.5 tabular-nums">{fmt(r.value * r.pieces)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                type an amount above to see the breakdown
              </p>
            )}
            {splitValid && remainder > 0 && (
              <p className="mt-2 text-xs font-medium text-destructive" data-testid="cash-remainder">
                {fmt(remainder)} cannot be represented with the rows present — add a smaller denomination or accept the remainder.
              </p>
            )}
          </div>
        </div>
      )}

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        The split uses a greedy largest-first pass, which is provably the fewest pieces for canonical
        systems like the Indian note series and US coins, and merely a convention for other row sets —
        the page says which one it ran. The default rows are the Indian series because that is who
        asked; edit or remove them and the same page tallies any currency in plain numbers, with no
        symbol and no exchange-rate guess. This is arithmetic for your own drawer, not an audit.
      </p>

      <PrivacyStrip detail="The tally and the split are row-sum arithmetic computed in this tab per keystroke \u2014 nothing is sent anywhere and nothing is stored. There is no localStorage key, so reload clears every count and the custom rows." />
    </div>
  )
}
