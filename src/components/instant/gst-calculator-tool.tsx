'use client'

// GST Calculator: the tax question in both directions. Add mode starts from
// the base price and puts the tax on top; remove mode starts from the final
// price and walks the tax back out by dividing by (1 + rate/100) — the step
// people get wrong when they subtract a percent of the total, because the tax
// is inside the total, not added to it. Rate presets are the common GST slabs
// (5, 12, 18, 28) plus a custom field; the working multiplier is printed
// beside the result so the arithmetic stays checkable. The split follows the
// registration toggle: intra-state shows CGST and SGST as equal halves,
// inter-state shows IGST whole — the split the document tools on the business
// shelf deliberately do not represent. Currency-agnostic plain numbers, no
// storage: reload resets the panel, and the numbers belong to the moment
// they were asked in.
import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Mode = 'add' | 'remove'
type Scope = 'intra' | 'inter'

const SLABS = ['5', '12', '18', '28']
const DEFAULTS = { price: '', rate: '18' as string, custom: '', mode: 'add' as Mode, scope: 'intra' as Scope }

/** Comma-tolerant parse for money amounts; zero and negatives are not prices. */
function num(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : NaN
}

/** Rates accept 0 (a deliberate zero-rated line) through 100. */
function pct(v: string): number {
  const n = Number.parseFloat(v.replace(/,/g, ''))
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : NaN
}

function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

export function GstCalculatorTool() {
  const [price, setPrice] = useState(DEFAULTS.price)
  const [rate, setRate] = useState(DEFAULTS.rate)
  const [custom, setCustom] = useState(DEFAULTS.custom)
  const [mode, setMode] = useState<Mode>(DEFAULTS.mode)
  const [scope, setScope] = useState<Scope>(DEFAULTS.scope)

  const amount = num(price)
  const ratePct = rate === 'custom' ? pct(custom) : pct(rate)
  const valid = Number.isFinite(amount) && Number.isFinite(ratePct)

  const mult = 1 + ratePct / 100
  const base = valid ? (mode === 'add' ? amount : amount / mult) : NaN
  const tax = valid ? (mode === 'add' ? amount * (ratePct / 100) : amount - base) : NaN
  const total = valid ? (mode === 'add' ? amount + tax : amount) : NaN
  const half = valid ? tax / 2 : NaN

  const loadSample = () => {
    setPrice('4,500')
    setRate('18')
    setCustom('')
    setMode('remove')
    setScope('intra')
  }
  const clearAll = () => {
    setPrice(DEFAULTS.price)
    setRate(DEFAULTS.rate)
    setCustom(DEFAULTS.custom)
    setMode(DEFAULTS.mode)
    setScope(DEFAULTS.scope)
  }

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

      <div
        role="group"
        aria-label="Direction: add tax or remove tax"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="text-xs font-medium text-muted-foreground">Direction:</span>
        <button
          type="button"
          aria-pressed={mode === 'add'}
          onClick={() => setMode('add')}
          className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          Add tax to the base
        </button>
        <button
          type="button"
          aria-pressed={mode === 'remove'}
          onClick={() => setMode('remove')}
          className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          Remove tax from the total
        </button>
      </div>

      <div className="grid items-end gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="gst-price">{mode === 'add' ? 'Base price (before tax)' : 'Final price (tax included)'}</Label>
          <Input
            id="gst-price"
            type="text"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 4,500"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Rate</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            {SLABS.map((t) => (
              <Button
                key={t}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={rate === t}
                className={`h-8 px-2.5 text-xs ${rate === t ? 'border-primary/40 bg-primary/10 text-primary' : ''}`}
                onClick={() => setRate(t)}
              >
                {t}%
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={rate === 'custom'}
              className={`h-8 px-2.5 text-xs ${rate === 'custom' ? 'border-primary/40 bg-primary/10 text-primary' : ''}`}
              onClick={() => setRate('custom')}
            >
              Custom
            </Button>
            {rate === 'custom' && (
              <span className="flex items-center gap-1">
                <Input
                  aria-label="Custom tax percent"
                  type="text"
                  inputMode="decimal"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="e.g. 14.5"
                  className="h-8 w-20 text-xs"
                />
                <span className="text-xs text-muted-foreground">%</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div
        role="group"
        aria-label="Registration scope: intra-state split or inter-state IGST"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="text-xs font-medium text-muted-foreground">Split:</span>
        <button
          type="button"
          aria-pressed={scope === 'intra'}
          onClick={() => setScope('intra')}
          className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          Intra-state (CGST + SGST)
        </button>
        <button
          type="button"
          aria-pressed={scope === 'inter'}
          onClick={() => setScope('inter')}
          className="inline-flex h-8 items-center rounded-full border px-3.5 text-sm font-medium transition-colors aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          Inter-state (IGST)
        </button>
      </div>

      <p className="text-xs text-muted-foreground">
        Amounts are plain numbers in your currency&apos;s units — the tool never assumes a symbol or an exchange rate,
        and the same fields work for VAT at any rate.
      </p>

      <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 sm:col-span-2">
          <p className="text-xs font-medium text-muted-foreground">{mode === 'add' ? 'Final price (tax included)' : 'Base price (before tax)'}</p>
          <p data-testid="gst-answer" className="mt-1 font-display text-3xl font-semibold tracking-[-0.02em]">
            {fmt(mode === 'add' ? total : base)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {valid
              ? mode === 'add'
                ? `${fmt(amount)} + ${fmt(ratePct, 2)}% tax`
                : `${fmt(amount)} \u00f7 ${fmt(mult, 4)} (the multiplier at ${fmt(ratePct, 2)}%)`
              : 'type a price and a rate'}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Tax amount</p>
          <p data-testid="gst-tax" className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
            {fmt(tax)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {valid ? `the \u00d7 ${fmt(mult, 4)} multiplier at ${fmt(ratePct, 2)}%` : 'pick a rate'}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">{scope === 'intra' ? 'CGST and SGST (each half)' : 'IGST (the whole)'}</p>
          <p data-testid="gst-split" className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
            {scope === 'intra' ? `${fmt(half)} + ${fmt(half)}` : fmt(tax)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {valid
              ? scope === 'intra'
                ? `two equal halves of ${fmt(ratePct, 2)}%`
                : `the full ${fmt(ratePct, 2)}% to the single line`
              : 'the split follows your registration'}
          </p>
        </div>
      </div>

      <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        Remove mode divides the total by the multiplier instead of subtracting a percent of the total — subtracting
        answers the wrong question, because the tax was never added on top of itself. The slab presets are the common
        GST rates as of writing; policy moves, and the rate on your own invoice always wins. This is arithmetic at the
        rate you type, not filing advice, and it does not print documents — the invoice and quotation sheets on the
        business shelf carry one tax line per sheet by design.
      </p>

      <PrivacyStrip detail="The tax math is plain arithmetic computed in this tab per keystroke — nothing is sent anywhere and nothing is stored. There is no localStorage key, so reload clears the price and the rate entirely." />
    </div>
  )
}
