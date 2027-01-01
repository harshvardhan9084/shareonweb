'use client'

// Purchase Order Writer — a one-page PO a buyer fills, prints and sends to a
// vendor: what to supply, how much of it, in which units, at what rate, where
// the goods must land and on what terms. The document exists so both sides
// agree on the order before money moves — the vendor ships against it, the
// buyer's accounts payable matches it. Units are free text (the tool never
// guesses a conversion), tax is a capped percentage of the line subtotal and
// shipping rides on top; a live sheet previews the order exactly as it prints
// and a print stylesheet hides everything else when the browser prints or
// saves as PDF. Everything is computed in this tab and nothing is sent
// anywhere; the draft autosaves to this browser's localStorage (key
// sow-po-v1) about half a second after typing stops, so an accidental reload
// never costs an order; Clear all wipes the stored draft and restores the
// sample.

import { useEffect, useMemo } from 'react'
import { Eraser, Plus, Printer, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { localYMD, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

interface PoItem { id: number; desc: string; qty: string; unit: string; rate: string }

/** Everything the user authors on a purchase order — one draft object, one
 *  key. There is deliberately no discount field: a PO quotes list lines, tax
 *  and shipping, nothing post-line. */
interface PoDraft {
  number: string
  issue: string
  delivery: string
  vendor: string
  buyer: string
  deliverTo: string
  currency: string
  customCurrency: string
  items: PoItem[]
  taxRate: string
  shipping: string
  notes: string
  terms: string
}

const DRAFT_KEY = 'sow-po-v1'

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

const daysFromNow = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return localYMD(d)
}

/** The prefilled sample order — also what Clear all restores. */
const defaultPo = (): PoDraft => ({
  number: 'PO-001',
  // Device-clock defaults stay neutral until mount (expense-tracker
  // pattern): a render-time todayYMD()/daysFromNow(14) baked the build date
  // into the prerendered issue/delivery inputs. The mount effect below fills
  // only fields the stored draft left empty.
  issue: '',
  delivery: '',
  vendor: 'Vendor name\nVendor address',
  buyer: 'Your name / business\nAddress line',
  deliverTo: 'Site / warehouse address',
  // The sample's GST-flavored terms make the rupee the honest default symbol.
  currency: '₹',
  customCurrency: '',
  items: [{ id: 1, desc: 'Packaging cartons, 40×30×30', qty: '100', unit: 'pcs', rate: '18' }],
  taxRate: '',
  shipping: '',
  notes: 'Please confirm acceptance of this order by return.',
  terms: 'Delivery within 14 days. GST extra as applicable.',
})

function money(n: number, symbol: string, gap = false): string {
  return `${symbol}${gap ? ' ' : ''}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #po-sheet, #po-sheet * { visibility: visible !important; }
  #po-sheet {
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

export function PurchaseOrderTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<PoDraft>(DRAFT_KEY, defaultPo())
  const { number, issue, delivery, vendor, buyer, deliverTo, currency, customCurrency, items, taxRate, shipping, notes, terms } = draft

  // Fill the device-clock defaults after mount (deferred probe — no sync
  // setState in the effect body). The useDraft restore timeout fires first,
  // so a stored draft wins; only empty issue/delivery get today / +14 days.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDraft((d) => (d.issue === '' && d.delivery === '' ? { ...d, issue: todayYMD(), delivery: daysFromNow(14) } : d))
    }, 0)
    return () => window.clearTimeout(t)
  }, [setDraft])

  const patch = (partial: Partial<PoDraft>) => setDraft((d) => ({ ...d, ...partial }))
  const patchItem = (id: number, key: keyof PoItem, value: string) =>
    setDraft((d) => ({ ...d, items: d.items.map((x) => (x.id === id ? { ...x, [key]: value } : x)) }))
  const addItem = () =>
    setDraft((d) => ({ ...d, items: [...d.items, { id: Date.now(), desc: '', qty: '1', unit: '', rate: '' }] }))
  const removeItem = (id: number) =>
    setDraft((d) => ({ ...d, items: d.items.length > 1 ? d.items.filter((x) => x.id !== id) : d.items }))

  const symbol = currency === 'custom' ? customCurrency || '$' : currency
  const currencyGap = CURRENCIES.find((c) => c.symbol === currency)?.gap ?? false

  const math = useMemo(() => {
    const subtotal = items.reduce((acc, it) => {
      const qty = Number(it.qty)
      const rate = Number(it.rate)
      return acc + (Number.isFinite(qty) && Number.isFinite(rate) ? qty * rate : 0)
    }, 0)
    const t = Number(taxRate)
    const taxClamped = Number.isFinite(t) && t > 100
    const tax = Number.isFinite(t) && t > 0 ? (subtotal * Math.min(t, 100)) / 100 : 0
    const s = Number(shipping)
    const ship = Number.isFinite(s) && s > 0 ? s : 0
    const total = subtotal + tax + ship
    return { subtotal, tax, ship, total, taxClamped }
  }, [items, taxRate, shipping])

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
              <h2 className="text-sm font-semibold">Order details</h2>
              <TwoStepClear
                question="Erase the whole purchase order?"
                onErase={resetDraft}
                trigger={<><Eraser className="size-3.5" aria-hidden="true" /> Clear all</>}
              />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="po-number" className={labelCls}>PO number</Label>
                <Input
                  id="po-number"
                  data-testid="po-number"
                  value={number}
                  onChange={(e) => patch({ number: e.target.value })}
                  className={cn(field, 'font-mono')}
                  aria-label="Purchase order number"
                />
              </div>
              <div>
                <Label htmlFor="po-issue" className={labelCls}>Issue date</Label>
                <Input
                  id="po-issue"
                  type="date"
                  value={issue}
                  onChange={(e) => patch({ issue: e.target.value })}
                  className={field}
                  aria-label="Issue date"
                />
              </div>
              <div>
                <Label htmlFor="po-delivery" className={labelCls}>Delivery expected</Label>
                <Input
                  id="po-delivery"
                  data-testid="po-delivery"
                  type="date"
                  value={delivery}
                  onChange={(e) => patch({ delivery: e.target.value })}
                  className={field}
                  aria-label="Expected delivery date"
                />
              </div>
              <div className="sm:col-span-3">
                <Label htmlFor="po-currency" className={labelCls}>Currency</Label>
                <select
                  id="po-currency"
                  data-testid="po-currency"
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
              </div>
              {currency === 'custom' && (
                <div className="sm:col-span-3">
                  <Label htmlFor="po-custom-currency" className={labelCls}>Custom symbol</Label>
                  <Input
                    id="po-custom-currency"
                    value={customCurrency}
                    onChange={(e) => patch({ customCurrency: e.target.value })}
                    className={field}
                    placeholder="Symbol"
                    aria-label="Custom currency symbol"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="po-buyer" className={labelCls}>From (buyer)</Label>
              <textarea
                id="po-buyer"
                value={buyer}
                onChange={(e) => patch({ buyer: e.target.value })}
                rows={4}
                className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                aria-label="Buyer name and address (From block)"
              />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="po-vendor" className={labelCls}>To (vendor)</Label>
              <textarea
                id="po-vendor"
                value={vendor}
                onChange={(e) => patch({ vendor: e.target.value })}
                rows={4}
                className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                aria-label="Vendor name and address (To block)"
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <Label htmlFor="po-deliver-to" className={labelCls}>Deliver to</Label>
            <textarea
              id="po-deliver-to"
              data-testid="po-deliver-to"
              value={deliverTo}
              onChange={(e) => patch({ deliverTo: e.target.value })}
              rows={2}
              className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
              aria-label="Deliver-to address"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              The goods may land somewhere other than either address above; this block is what the driver follows.
            </p>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Items</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-9"
                data-testid="po-add-item"
                onClick={addItem}
              >
                <Plus className="size-4" aria-hidden="true" /> Add item
              </Button>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Units are whatever the vendor quotes: pcs, kg, lots. The tool never converts.
            </p>
            <div className="mt-3 space-y-2.5">
              {items.map((it, i) => (
                <div key={it.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_5rem_4.5rem_6.5rem_2rem] sm:items-center">
                  <Input
                    aria-label={`Item ${i + 1} description`}
                    placeholder="Description"
                    value={it.desc}
                    onChange={(e) => patchItem(it.id, 'desc', e.target.value)}
                    className="min-h-11"
                  />
                  <div className="flex items-center gap-2 sm:contents">
                    <Input
                      aria-label={`Item ${i + 1} quantity`}
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Qty"
                      value={it.qty}
                      onChange={(e) => patchItem(it.id, 'qty', e.target.value)}
                      className="min-h-11 min-w-0 flex-1 font-mono"
                    />
                    <Input
                      aria-label={`Item ${i + 1} unit`}
                      placeholder="pcs"
                      value={it.unit}
                      onChange={(e) => patchItem(it.id, 'unit', e.target.value)}
                      className="min-h-11 min-w-0 flex-1"
                    />
                    <Input
                      aria-label={`Item ${i + 1} unit rate`}
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Rate"
                      value={it.rate}
                      onChange={(e) => patchItem(it.id, 'rate', e.target.value)}
                      className="min-h-11 min-w-0 flex-1 font-mono"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove item ${i + 1}`}
                      onClick={() => removeItem(it.id)}
                      disabled={items.length === 1}
                      className="size-11 shrink-0 text-muted-foreground sm:size-9"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Totals controls</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="po-tax" className={labelCls}>Tax %</Label>
                <Input
                  id="po-tax"
                  type="number"
                  min="0"
                  step="any"
                  value={taxRate}
                  onChange={(e) => patch({ taxRate: e.target.value })}
                  className={cn(field, 'font-mono')}
                  placeholder="0"
                  aria-label="Tax percentage of the subtotal"
                />
              </div>
              <div>
                <Label htmlFor="po-shipping" className={labelCls}>Shipping</Label>
                <Input
                  id="po-shipping"
                  type="number"
                  min="0"
                  step="any"
                  value={shipping}
                  onChange={(e) => patch({ shipping: e.target.value })}
                  className={cn(field, 'font-mono')}
                  placeholder="0"
                  aria-label="Shipping charge"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Notes and terms</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="po-notes" className={labelCls}>Notes</Label>
                <textarea
                  id="po-notes"
                  value={notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                  rows={3}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                  aria-label="Notes to the vendor"
                />
              </div>
              <div>
                <Label htmlFor="po-terms" className={labelCls}>Terms</Label>
                <textarea
                  id="po-terms"
                  value={terms}
                  onChange={(e) => patch({ terms: e.target.value })}
                  rows={3}
                  className="mt-1.5 min-h-11 w-full rounded-md border bg-background p-2.5 text-sm"
                  aria-label="Order terms"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 text-sm sm:p-5">
            <h2 className="text-sm font-semibold">The math, shown</h2>
            <dl className="mt-2.5 space-y-1.5 font-mono text-[13px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(math.subtotal, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between"><dt>Tax{taxRate ? ` (${taxRate}% of subtotal)` : ''}</dt><dd>{money(math.tax, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{money(math.ship, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between border-t pt-1.5 font-semibold"><dt>Total</dt><dd>{money(math.total, symbol, currencyGap)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              Line amounts are qty × rate. Tax applies to the subtotal (anything above 100% is capped at 100%) and
              shipping rides on top. Units are free text; the math never assumes a conversion.
            </p>
          </div>
        </div>

        {/* ------------------------------------------- live printable sheet */}
        <div>
          <div className="sticky top-20">
            <div id="po-sheet" data-testid="po-sheet" className="rounded-xl border bg-card p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-semibold tracking-tight">Purchase Order</p>
                  <p className="mt-0.5 font-mono text-sm text-muted-foreground">{number || '—'}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>Issued <span className="font-medium text-foreground">{issue || '—'}</span></p>
                  <p className="mt-0.5">Delivery expected <span className="font-medium text-foreground">{delivery || '—'}</span></p>
                </div>
              </div>
              <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-muted-foreground">From (buyer)</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{buyer || '—'}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">To (vendor)</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{vendor || '—'}</p>
                </div>
              </div>
              {/* Goods go where paperwork does not — the deliver-to block
                  stands alone below the correspondence addresses. */}
              <div className="mt-4 border-t pt-3 text-xs">
                <p className="font-semibold text-muted-foreground">Deliver to</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{deliverTo || '—'}</p>
              </div>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-1.5 font-medium">Description</th>
                      <th className="py-1.5 text-right font-medium">Qty</th>
                      <th className="py-1.5 font-medium">Unit</th>
                      <th className="py-1.5 text-right font-medium">Rate</th>
                      <th className="py-1.5 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 && (
                      <tr><td colSpan={5} className="py-3 text-center text-muted-foreground">No items yet</td></tr>
                    )}
                    {items.map((it) => {
                      const qty = Number(it.qty)
                      const rate = Number(it.rate)
                      const amount = Number.isFinite(qty) && Number.isFinite(rate) ? qty * rate : 0
                      return (
                        <tr key={it.id} className="border-b last:border-0">
                          <td className="min-w-0 break-words py-1.5 pr-2">{it.desc || <span className="text-muted-foreground">none</span>}</td>
                          <td className="py-1.5 text-right font-mono">{Number.isFinite(qty) ? qty : '—'}</td>
                          <td className="py-1.5">{it.unit || <span className="text-muted-foreground">none</span>}</td>
                          <td className="py-1.5 text-right font-mono">{Number.isFinite(rate) ? money(rate, symbol, currencyGap) : '—'}</td>
                          <td className="py-1.5 text-right font-mono">{money(amount, symbol, currencyGap)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-end">
                <div className="overflow-x-auto">
                <table className="w-64 text-xs">
                  <tbody className="[&_td]:py-1">
                    <tr><td>Subtotal</td><td className="text-right font-mono">{money(math.subtotal, symbol, currencyGap)}</td></tr>
                    {math.tax > 0 && (
                      <tr><td>Tax{taxRate ? ` (${taxRate}%)` : ''}</td><td className="text-right font-mono">{money(math.tax, symbol, currencyGap)}</td></tr>
                    )}
                    {math.ship > 0 && <tr><td>Shipping</td><td className="text-right font-mono">{money(math.ship, symbol, currencyGap)}</td></tr>}
                    <tr className="border-t font-semibold">
                      <td className="pt-1.5">Total</td>
                      <td className="pt-1.5 text-right font-mono" data-testid="po-total">{money(math.total, symbol, currencyGap)}</td>
                    </tr>
                  </tbody>
                </table>
                </div>
              </div>
              {math.taxClamped && (
                <p className="mt-2 text-xs text-muted-foreground">
                  A tax rate above 100 was capped at 100% in the totals above.
                </p>
              )}
              {(notes || terms) && (
                <div className="mt-5 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                  {notes && <p className="whitespace-pre-line">{notes}</p>}
                  {terms && <p className="mt-1.5 whitespace-pre-line">{terms}</p>}
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <Button type="button" className="h-11 sm:h-9" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print purchase order
              </Button>
              <p className="text-xs text-muted-foreground">
                The print dialog also offers “Save as PDF”.
              </p>
            </div>
          </div>
        </div>
      </div>

      <PrivacyStrip detail="Composed and printed entirely in this tab. The Print button calls your own browser, which is also where “Save as PDF” lives, and no field ever leaves the device. What does persist is a draft in this browser's localStorage (key sow-po-v1), written about half a second after you stop typing, so an accidental reload never costs you the purchase order; Clear all wipes that stored draft and brings back the sample." />
    </div>
  )
}
