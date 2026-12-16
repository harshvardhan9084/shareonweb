'use client'

// Receipt Writer — a printable money-received slip: who paid, how much and in
// which currency, by which method, toward what, plus a signature line. The
// document exists so the payer walks away with proof and the receiver keeps a
// record — rent, freelance payments, deposits — without an accounting system
// behind it. Two example presets (rent receipt, payment receipt) repoint the
// fields in one click; the live sheet previews the slip exactly as it prints,
// and a print stylesheet hides everything else when the browser prints or
// saves as PDF. Everything composes in this tab and nothing is sent anywhere;
// the draft autosaves to this browser's localStorage (key sow-receipt-v1)
// about half a second after typing stops, so an accidental reload never costs
// a receipt; Clear all wipes the stored draft and restores the sample.

import { useEffect } from 'react'
import { Eraser, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

/** Everything the user authors on a receipt — one draft object, one key.
 *  `methodOther` carries the typed wording when method is “Other”; drafts
 *  saved by earlier builds of this tool read as undefined and fall back to
 *  '' below, so old receipts keep printing. */
interface ReceiptDraft {
  title: string
  number: string
  date: string
  receivedFrom: string
  amount: string
  currency: string
  customCurrency: string
  method: string
  methodOther: string
  purpose: string
  notes: string
  signature: string
}

const DRAFT_KEY = 'sow-receipt-v1'

const METHODS = ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other']

/** Symbol placement follows each currency's own convention: $/€/£/₹/¥ prefix
 *  tight; the UAE dirham prefixes its symbol with a space (CLDR ar-AE reads
 *  “د.إ 12,345.67”). The `gap` flag carries that space into money(). */
const CURRENCIES: Array<{ symbol: string; label: string; gap?: boolean }> = [
  { symbol: '$', label: '$ Dollar (USD)' },
  { symbol: '₹', label: '₹ Rupee (INR)' },
  { symbol: '€', label: '€ Euro (EUR)' },
  { symbol: '£', label: '£ Pound (GBP)' },
  { symbol: '¥', label: '¥ Yen (JPY)' },
  { symbol: 'د.إ', label: 'د.إ Dirham (AED)', gap: true },
  { symbol: 'A$', label: 'A$ Australian dollar (AUD)' },
  { symbol: 'C$', label: 'C$ Canadian dollar (CAD)' },
]

/** The prefilled sample receipt — also what Clear all restores. The date
 *  stays '' until mount: a render-time todayYMD() baked the build date into
 *  the prerendered input (expense-tracker pattern), so the mount effect below
 *  fills only a date the stored draft left empty. */
const defaultDraft = (): ReceiptDraft => ({
  title: 'Payment Receipt',
  number: 'RCP-001',
  date: '',
  receivedFrom: 'Client name\nClient address',
  amount: '5000',
  currency: '₹',
  customCurrency: '',
  method: 'UPI',
  methodOther: '',
  purpose: 'Invoice INV-001 — website design',
  notes: 'Received with thanks.',
  signature: '',
})

function money(n: number, symbol: string, gap = false): string {
  return `${symbol}${gap ? ' ' : ''}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #receipt-sheet, #receipt-sheet * { visibility: visible !important; }
  #receipt-sheet {
    position: absolute !important;
    left: 0 !important; top: 0 !important;
    width: 100% !important;
    max-width: none !important;
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
  }
  @page { margin: 14mm; }
}
`

export function ReceiptTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<ReceiptDraft>(DRAFT_KEY, defaultDraft())
  const { title, number, date, receivedFrom, amount, currency, customCurrency, method, purpose, notes, signature } = draft

  // Fill the device-clock default after mount (deferred probe — no sync
  // setState in the effect body). The useDraft restore timeout fires first,
  // so a stored draft wins; only an empty date gets today.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDraft((d) => (d.date === '' ? { ...d, date: todayYMD() } : d))
    }, 0)
    return () => window.clearTimeout(t)
  }, [setDraft])
  // Old stored drafts predate methodOther — undefined falls back to '' so the
  // printed sheet keeps saying plain “Other” instead of breaking.
  const methodOther = typeof draft.methodOther === 'string' ? draft.methodOther : ''

  const patch = (partial: Partial<ReceiptDraft>) => setDraft((d) => ({ ...d, ...partial }))

  const symbol = currency === 'custom' ? customCurrency || '$' : currency
  const currencyGap = CURRENCIES.find((c) => c.symbol === currency)?.gap ?? false

  const amountNum = Number(amount)
  const amountShown = amount.trim() !== '' && Number.isFinite(amountNum) ? money(amountNum, symbol, currencyGap) : '—'
  const methodShown = method === 'Other' ? methodOther.trim() || 'Other' : method.trim() || '—'

  const field = 'mt-1.5 block w-full min-h-11'
  const labelCls = 'text-xs font-medium text-muted-foreground'

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.05fr]">
        {/* ------------------------------------------------ editor column */}
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Receipt details</h2>
              <TwoStepClear
                question="Erase the whole receipt?"
                onErase={resetDraft}
                trigger={<><Eraser className="size-3.5" aria-hidden="true" /> Clear all</>}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Try an example:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-9"
                data-testid="receipt-rent-preset"
                onClick={() =>
                  patch({
                    title: 'Rent Receipt',
                    method: 'Bank transfer',
                    purpose: 'Rent for March 2026 — Room 4B, Green View Apartments',
                    amount: '18000',
                    currency: '₹',
                    notes: 'Received with thanks. Please keep this receipt for your records.',
                    number: 'RCP-014',
                  })
                }
              >
                Rent receipt example
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-9"
                data-testid="receipt-payment-preset"
                onClick={() =>
                  patch({
                    title: 'Payment Receipt',
                    number: 'RCP-001',
                    purpose: 'Invoice INV-001 — website design',
                    method: 'UPI',
                    amount: '5000',
                  })
                }
              >
                Payment receipt example
              </Button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="rcp-title" className={labelCls}>Title</Label>
                <Input
                  id="rcp-title"
                  data-testid="receipt-title"
                  value={title}
                  onChange={(e) => patch({ title: e.target.value })}
                  className={field}
                  aria-label="Receipt title"
                />
              </div>
              <div>
                <Label htmlFor="rcp-number" className={labelCls}>Receipt number</Label>
                <Input
                  id="rcp-number"
                  data-testid="receipt-number"
                  value={number}
                  onChange={(e) => patch({ number: e.target.value })}
                  className={cn(field, 'font-mono')}
                  aria-label="Receipt number"
                />
              </div>
              <div>
                <Label htmlFor="rcp-date" className={labelCls}>Date</Label>
                <Input
                  id="rcp-date"
                  type="date"
                  value={date}
                  onChange={(e) => patch({ date: e.target.value })}
                  className={field}
                  aria-label="Receipt date"
                />
              </div>
              <div>
                <Label htmlFor="rcp-amount" className={labelCls}>Amount</Label>
                <Input
                  id="rcp-amount"
                  data-testid="receipt-amount"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => patch({ amount: e.target.value })}
                  className={cn(field, 'font-mono')}
                  aria-label="Amount received"
                />
              </div>
              <div>
                <Label htmlFor="rcp-currency" className={labelCls}>Currency</Label>
                <select
                  id="rcp-currency"
                  data-testid="receipt-currency"
                  value={currency}
                  onChange={(e) => patch({ currency: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background px-3 text-sm"
                  aria-label="Currency"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.symbol} value={c.symbol}>{c.label}</option>
                  ))}
                  <option value="custom">Custom…</option>
                </select>
                {currency === 'custom' && (
                  <Input
                    id="rcp-custom-currency"
                    value={customCurrency}
                    onChange={(e) => patch({ customCurrency: e.target.value })}
                    className={field}
                    placeholder="Symbol"
                    aria-label="Custom currency symbol"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold">From and purpose</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="rcp-received-from" className={labelCls}>Received from</Label>
                <textarea
                  id="rcp-received-from"
                  value={receivedFrom}
                  onChange={(e) => patch({ receivedFrom: e.target.value })}
                  rows={4}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                  aria-label="Received from (payer name and address)"
                />
              </div>
              <div>
                <Label htmlFor="rcp-purpose" className={labelCls}>Being a payment toward</Label>
                <textarea
                  id="rcp-purpose"
                  value={purpose}
                  onChange={(e) => patch({ purpose: e.target.value })}
                  rows={4}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                  aria-label="What the payment is toward"
                />
              </div>
              <div>
                <Label htmlFor="rcp-method" className={labelCls}>Paid by</Label>
                <select
                  id="rcp-method"
                  data-testid="receipt-method"
                  value={method}
                  onChange={(e) => patch({ method: e.target.value })}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background px-3 text-sm"
                  aria-label="Payment method"
                >
                  {METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              {method === 'Other' && (
                <div>
                  <Label htmlFor="rcp-method-other" className={labelCls}>Method wording</Label>
                  <Input
                    id="rcp-method-other"
                    value={methodOther}
                    onChange={(e) => patch({ methodOther: e.target.value })}
                    className={field}
                    placeholder="How the money actually arrived"
                    aria-label="Custom payment method wording"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Notes</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="rcp-notes" className={labelCls}>Notes</Label>
                <textarea
                  id="rcp-notes"
                  value={notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                  rows={3}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                  aria-label="Notes printed under the amount"
                />
              </div>
              <div>
                <Label htmlFor="rcp-signature" className={labelCls}>Received by (name above the line)</Label>
                <Input
                  id="rcp-signature"
                  value={signature}
                  onChange={(e) => patch({ signature: e.target.value })}
                  className={field}
                  placeholder="Name"
                  aria-label="Name printed above the signature line"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------- live printable sheet */}
        <div>
          <div className="sticky top-20">
            <div id="receipt-sheet" data-testid="receipt-sheet" className="rounded-xl border bg-card p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-semibold tracking-tight">{title || 'Receipt'}</p>
                  <p className="mt-0.5 font-mono text-sm text-muted-foreground">{number || '—'}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>Date <span className="font-medium text-foreground">{date || '—'}</span></p>
                </div>
              </div>
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Received from</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{receivedFrom || '—'}</p>
              </div>
              <div className="mt-5 border-y py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Amount received</p>
                <p className="mt-1 font-mono text-3xl font-semibold tracking-tight">{amountShown}</p>
              </div>
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Being a payment toward</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">{purpose || '—'}</p>
              </div>
              <div className="mt-3 flex items-baseline gap-2 text-sm">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Paid by</span>
                <span className="font-medium">{methodShown}</span>
              </div>
              {notes && (
                <div className="mt-5 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                  <p className="whitespace-pre-line">{notes}</p>
                </div>
              )}
              <div className="mt-10 flex justify-end">
                <div className="w-64 text-center">
                  {signature.trim() !== '' && (
                    <p className="text-sm font-medium text-foreground/90">{signature}</p>
                  )}
                  <span className="mt-1 block border-t pt-1.5 text-xs text-muted-foreground">
                    Received by / Authorised signatory
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Button type="button" className="h-11 sm:h-9" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print receipt
              </Button>
              <p className="text-xs text-muted-foreground">
                The print dialog also offers “Save as PDF”.
              </p>
            </div>
          </div>
        </div>
      </div>

      <PrivacyStrip detail="Composed and printed entirely in this tab — the Print button calls your own browser, which is also where “Save as PDF” lives, and no field ever leaves the device. What does persist is a draft in this browser's localStorage (key sow-receipt-v1), written about half a second after you stop typing, so an accidental reload never costs you the receipt; Clear all wipes that stored draft and brings back the sample." />
    </div>
  )
}
