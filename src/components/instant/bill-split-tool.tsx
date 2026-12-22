'use client'

// Bill Split & Tip: the arithmetic the table argues about after dinner. Type
// the bill total, set the headcount (1–50) and pick a tip — 0, 5, 10 or 15
// percent presets or a custom figure — and the split computes live: the tip
// amount, the grand total, and each person's exact share to two decimals,
// printed beside the share the bill alone would give so the two lines never
// blur. A whole-unit rounding switch rounds every share up to a whole unit of
// your currency and states the honest consequence in plain numbers: what the
// table overpays in total, with the exact split kept visible above it. The
// tool is currency-agnostic — plain numbers, no symbol, no exchange rate —
// and nothing is stored: reload resets the panel, and the bill is nobody's
// business but the table's.
import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type TipChoice = '0' | '5' | '10' | '15' | 'custom'

const TIPS: TipChoice[] = ['0', '5', '10', '15']
const DEFAULTS = { bill: '', people: '2', tip: '10' as TipChoice, custom: '', round: false }
/** Comma-tolerant parse for money amounts; anything else is not a number. */
function num(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : NaN
}

/** Tip percents accept 0 (a deliberate no-tip) through 100. */
function pct(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : NaN
}
function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function BillSplitTool() {
  const [bill, setBill] = useState(DEFAULTS.bill)
  const [people, setPeople] = useState(DEFAULTS.people)
  const [tip, setTip] = useState<TipChoice>(DEFAULTS.tip)
  const [custom, setCustom] = useState(DEFAULTS.custom)
  const [round, setRound] = useState(DEFAULTS.round)
  const total = num(bill)
  const heads = num(people)
  const tipPct = tip === 'custom' ? pct(custom) : Number.parseFloat(tip)
  const valid =
    Number.isFinite(total) &&
    Number.isInteger(heads) &&
    heads >= 1 &&
    heads <= 50 &&
    Number.isFinite(tipPct)

  const tipAmt = valid ? (total * tipPct) / 100 : NaN
  const grand = valid ? total + tipAmt : NaN
  const per = valid ? grand / heads : NaN
  const perNoTip = valid ? total / heads : NaN

  const wholeShare = valid ? Math.ceil(per) : NaN
  const overpay = valid ? wholeShare * heads - grand : NaN
  const showOverpay = valid && round && overpay > 1e-9
  const clearAll = () => {
    setBill(DEFAULTS.bill)
    setPeople(DEFAULTS.people)
    setTip(DEFAULTS.tip)
    setCustom(DEFAULTS.custom)
    setRound(DEFAULTS.round)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
          <Eraser className="size-3.5" aria-hidden="true" /> Clear all
        </Button>
      </div>
      <div className="grid items-end gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="bill-total">Bill total</Label>
          <Input
            id="bill-total"
            type="text"
            inputMode="decimal"
            value={bill}
            onChange={(e) => setBill(e.target.value)}
            placeholder="e.g. 4,320"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bill-people">Number of people (1–50)</Label>
          <Input
            id="bill-people"
            type="number"
            min={1}
            max={50}
            value={people}
            onChange={(e) => setPeople(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Tip</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            {TIPS.map((t) => (
              <Button
                key={t}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={tip === t}
                className={`h-8 px-2.5 text-xs ${tip === t ? 'border-primary/40 bg-primary/10 text-primary' : ''}`}
                onClick={() => setTip(t)}
              >
                {t}%
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={tip === 'custom'}
              className={`h-8 px-2.5 text-xs ${tip === 'custom' ? 'border-primary/40 bg-primary/10 text-primary' : ''}`}
              onClick={() => setTip('custom')}
            >
              Custom
            </Button>
            {tip === 'custom' && (
              <span className="flex items-center gap-1">
                <Input
                  aria-label="Custom tip percent"
                  type="text"
                  inputMode="decimal"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="e.g. 12"
                  className="h-8 w-20 text-xs"
                />
                <span className="text-xs text-muted-foreground">%</span>
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Amounts are plain numbers in your currency&apos;s units — the tool never assumes a symbol or an exchange rate.
      </p>

      <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 sm:col-span-2">
          <p className="text-xs font-medium text-muted-foreground">Per person</p>
          <p data-testid="per-person" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
            {fmt(per)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">without the tip: {fmt(perNoTip)} per person</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Tip amount</p>
          <p data-testid="tip-amount" className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
            {fmt(tipAmt)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {valid ? `${fmt(tipPct, 0)}% of the bill` : 'pick a tip percent'}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Grand total</p>
          <p data-testid="grand-total" className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
            {fmt(grand)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">bill plus tip, before any rounding</p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-start gap-3">
          <Checkbox
            id="bill-round"
            checked={round}
            onCheckedChange={(v) => setRound(v === true)}
            className="mt-0.5"
          />
          <div className="space-y-0.5">
            <Label htmlFor="bill-round">Round each share up to whole units</Label>
            <p className="text-xs leading-relaxed text-muted-foreground">
              For tables that pay cash in whole units. The exact split above stays printed either way.
            </p>
          </div>
        </div>
        {showOverpay && (
          <p className="mt-2 border-t pt-2 text-sm text-muted-foreground">
            Whole-unit shares: <span className="font-semibold tabular-nums text-foreground">{fmt(wholeShare, 0)}</span>{' '}
            per person — the table overpays{' '}
            <span data-testid="overpay" className="font-semibold tabular-nums text-foreground">
              {fmt(overpay)}
            </span>{' '}
            in total.
          </p>
        )}
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        This is arithmetic only — it divides exactly what you type, so service charges, taxes and any rounding the
        venue already applied belong in the bill total before you split it. The whole-unit switch is display-level
        honesty, not a different split: it rounds shares up, states the extra the table pays as a number, and keeps
        the exact figures visible rather than pretending the rounded ones were exact.
      </p>

      <PrivacyStrip detail="The split is plain arithmetic computed in this tab per keystroke — nothing is sent anywhere and nothing is stored. There is no localStorage key, so reload clears the bill entirely; a shared bill is transient by nature and the tool treats it that way." />
    </div>
  )
}
