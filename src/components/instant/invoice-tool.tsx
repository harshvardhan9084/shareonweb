'use client'

// Invoice Studio — line items, discount, tax-on-the-post-discount-base,
// shipping, notes; a live printable sheet and a print stylesheet that shows
// only the invoice when the browser prints (or saves as PDF). The currency is
// a select (INR/USD/EUR/GBP/JPY/AUD/CAD/AED with correct symbol placement —
// the dirham prefixes its symbol with a space, CLDR ar-AE style — plus a
// custom symbol) and the tax label is editable text (GST / VAT / Sales Tax /
// anything), feeding the totals block and the printed sheet. All math is
// plain JS in this tab, nothing is sent anywhere, and the whole draft
// autosaves to this browser's localStorage (key sow-invoice-v1) so an
// accidental reload never costs you an invoice; Clear all restores the
// sample and wipes the stored draft.

import { useEffect, useMemo } from 'react'
import { Eraser, Plus, Printer, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { localYMD, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

interface Item { id: number; desc: string; qty: string; rate: string }

/** Everything the user authors on an invoice — one draft object, one key.
 *  `taxLabel` arrived later than the v1 key: drafts saved before it exist read
 *  as undefined and fall back to “Tax” below, so old invoices keep printing. */
interface InvoiceDraft {
  seller: string
  buyer: string
  number: string
  issue: string
  due: string
  currency: string
  customCurrency: string
  taxLabel: string
  items: Item[]
  discountMode: 'percent' | 'flat'
  discount: string
  taxRate: string
  shipping: string
  notes: string
  terms: string
}

const DRAFT_KEY = 'sow-invoice-v1'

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

/** The prefilled sample invoice — kept exactly as the tool always shipped. */
const DEFAULT_TAX_LABEL = 'Tax'
/** GST / VAT / Sales Tax are one click away in the field's datalist; any other
 *  text (IGST, TVA, „MwSt.“…) is typed straight in. */
const TAX_LABEL_PRESETS = ['GST', 'VAT', 'Sales Tax', 'IGST']

const defaultDraft = (): InvoiceDraft => ({
  seller: 'Your name / business\nAddress line\nemail@example.com',
  buyer: 'Client name\nClient address',
  number: 'INV-001',
  // Device-clock defaults stay neutral until mount (expense-tracker
  // pattern): a render-time todayYMD()/daysFromNow(14) baked the build date
  // into the prerendered issue/due inputs. The mount effect below fills
  // only fields the stored draft left empty.
  issue: '',
  due: '',
  currency: '$',
  customCurrency: '',
  taxLabel: DEFAULT_TAX_LABEL,
  items: [
    { id: 1, desc: 'Website design', qty: '1', rate: '500' },
    { id: 2, desc: 'Hosting (12 months)', qty: '1', rate: '120' },
  ],
  discountMode: 'percent',
  discount: '',
  taxRate: '',
  shipping: '',
  notes: 'Thank you for your business.',
  terms: 'Payment due within 14 days by bank transfer.',
})

function money(n: number, symbol: string, gap = false): string {
  return `${symbol}${gap ? ' ' : ''}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #invoice-sheet, #invoice-sheet * { visibility: visible !important; }
  #invoice-sheet {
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

export function InvoiceTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<InvoiceDraft>(DRAFT_KEY, defaultDraft())
  const { seller, buyer, number, issue, due, currency, customCurrency, items, discountMode, discount, taxRate, shipping, notes, terms } = draft

  // Fill the device-clock defaults after mount (deferred probe — no sync
  // setState in the effect body). The useDraft restore timeout fires first,
  // so a stored draft wins; only empty issue/due get today / +14 days.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setDraft((d) => (d.issue === '' && d.due === '' ? { ...d, issue: todayYMD(), due: daysFromNow(14) } : d))
    }, 0)
    return () => window.clearTimeout(t)
  }, [setDraft])
  // Old stored drafts predate taxLabel — undefined falls back to “Tax” so they
  // keep printing exactly as before the label became editable.
  const taxLabel = (typeof draft.taxLabel === 'string' ? draft.taxLabel : '').trim() || DEFAULT_TAX_LABEL

  const patch = (partial: Partial<InvoiceDraft>) => setDraft((d) => ({ ...d, ...partial }))
  const patchItem = (id: number, key: keyof Item, value: string) =>
    setDraft((d) => ({ ...d, items: d.items.map((x) => (x.id === id ? { ...x, [key]: value } : x)) }))
  const addItem = () =>
    setDraft((d) => ({ ...d, items: [...d.items, { id: Date.now(), desc: '', qty: '1', rate: '' }] }))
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
    const d = Number(discount)
    const discountClamped = discountMode === 'percent' && Number.isFinite(d) && d > 100
    const discountValue = Number.isFinite(d) && d > 0
      ? (discountMode === 'percent' ? (subtotal * Math.min(d, 100)) / 100 : Math.min(d, subtotal))
      : 0
    const base = Math.max(0, subtotal - discountValue)
    const t = Number(taxRate)
    const taxClamped = Number.isFinite(t) && t > 100
    const tax = Number.isFinite(t) && t > 0 ? (base * Math.min(t, 100)) / 100 : 0
    const s = Number(shipping)
    const ship = Number.isFinite(s) && s > 0 ? s : 0
    const total = base + tax + ship
    return { subtotal, discountValue, base, tax, ship, total, discountClamped, taxClamped }
  }, [items, discount, discountMode, taxRate, shipping])

  const field = 'mt-1.5 block w-full'
  const labelCls = 'text-xs font-medium text-muted-foreground'

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.05fr]">
        {/* ------------------------------------------------ editor column */}
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Invoice details</h2>
              <TwoStepClear
                question="Erase the whole invoice?"
                onErase={resetDraft}
                trigger={<><Eraser className="size-3.5" aria-hidden="true" /> Clear all</>}
              />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <span className={labelCls}>Invoice number</span>
                <Input id="inv-number" value={number} onChange={(e) => patch({ number: e.target.value })} className={field} />
              </div>
              <div>
                <span className={labelCls}>Issue date</span>
                <Input id="inv-issue" type="date" value={issue} onChange={(e) => patch({ issue: e.target.value })} className={field} />
              </div>
              <div>
                <span className={labelCls}>Due date</span>
                <Input id="inv-due" type="date" value={due} onChange={(e) => patch({ due: e.target.value })} className={field} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="inv-currency" className={cn(labelCls, 'mt-3 block')}>Currency</Label>
                <select
                  id="inv-currency"
                  data-testid="invoice-currency"
                  value={currency}
                  onChange={(e) => patch({ currency: e.target.value })}
                  className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.symbol} value={c.symbol}>{c.label}</option>
                  ))}
                  <option value="custom">Custom…</option>
                </select>
              </div>
              {currency === 'custom' && (
                <div>
                  <span className={labelCls}>Custom symbol</span>
                  <Input id="inv-custom-currency" value={customCurrency} onChange={(e) => patch({ customCurrency: e.target.value })} className={field} />
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="inv-seller" className={labelCls}>From (seller)</Label>
              <textarea
                id="inv-seller"
                value={seller}
                onChange={(e) => patch({ seller: e.target.value })}
                rows={4}
                className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm"
              />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="inv-buyer" className={labelCls}>Bill to (buyer)</Label>
              <textarea
                id="inv-buyer"
                value={buyer}
                onChange={(e) => patch({ buyer: e.target.value })}
                rows={4}
                className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Line items</h2>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="size-4" aria-hidden="true" /> Add item
              </Button>
            </div>
            <div className="mt-3 space-y-2.5">
              {items.map((it, i) => (
                <div key={it.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_5rem_6.5rem_2rem] sm:items-center">
                  <Input
                    aria-label={`Item ${i + 1} description`}
                    placeholder="Description"
                    value={it.desc}
                    onChange={(e) => patchItem(it.id, 'desc', e.target.value)}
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
                      className="min-w-0 flex-1 font-mono"
                    />
                    <Input
                      aria-label={`Item ${i + 1} unit rate`}
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Rate"
                      value={it.rate}
                      onChange={(e) => patchItem(it.id, 'rate', e.target.value)}
                      className="min-w-0 flex-1 font-mono"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove item ${i + 1}`}
                      onClick={() => removeItem(it.id)}
                      disabled={items.length === 1}
                      className="size-9 shrink-0 text-muted-foreground"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <Label htmlFor="inv-discount" className={labelCls}>Discount</Label>
                <div className="mt-1.5 flex gap-1.5">
                  <Input
                    id="inv-discount"
                    type="number"
                    min="0"
                    step="any"
                    value={discount}
                    onChange={(e) => patch({ discount: e.target.value })}
                    className="font-mono"
                    placeholder="0"
                  />
                  <select
                    aria-label="Discount type"
                    value={discountMode}
                    onChange={(e) => patch({ discountMode: e.target.value as 'percent' | 'flat' })}
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                  >
                    <option value="percent">%</option>
                    <option value="flat">{symbol}</option>
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="inv-tax" className={labelCls}>Tax %</Label>
                <Input
                  id="inv-tax"
                  type="number"
                  min="0"
                  step="any"
                  value={taxRate}
                  onChange={(e) => patch({ taxRate: e.target.value })}
                  className={cn(field, 'font-mono')}
                  placeholder="0"
                />
              </div>
              <div>
                <Label htmlFor="inv-tax-label" className={labelCls}>Tax label</Label>
                <Input
                  id="inv-tax-label"
                  data-testid="invoice-tax-label"
                  value={draft.taxLabel ?? DEFAULT_TAX_LABEL}
                  onChange={(e) => patch({ taxLabel: e.target.value })}
                  className={field}
                  list="invoice-tax-label-presets"
                  placeholder={DEFAULT_TAX_LABEL}
                  aria-label="Tax label printed on the invoice (GST, VAT, Sales Tax or any text)"
                />
                <datalist id="invoice-tax-label-presets">
                  {TAX_LABEL_PRESETS.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </div>
              <div>
                <Label htmlFor="inv-shipping" className={labelCls}>Shipping</Label>
                <Input
                  id="inv-shipping"
                  type="number"
                  min="0"
                  step="any"
                  value={shipping}
                  onChange={(e) => patch({ shipping: e.target.value })}
                  className={cn(field, 'font-mono')}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="inv-notes" className={labelCls}>Notes</Label>
                <textarea id="inv-notes" value={notes} onChange={(e) => patch({ notes: e.target.value })} rows={2} className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm" />
              </div>
              <div>
                <Label htmlFor="inv-terms" className={labelCls}>Payment terms</Label>
                <textarea id="inv-terms" value={terms} onChange={(e) => patch({ terms: e.target.value })} rows={2} className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 text-sm sm:p-5">
            <h2 className="text-sm font-semibold">The math, shown</h2>
            <dl className="mt-2.5 space-y-1.5 font-mono text-[13px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(math.subtotal, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between">
                <dt>Discount {discount ? (discountMode === 'percent' ? `(${discount}%)` : '(flat)') : ''}</dt>
                <dd>−{money(math.discountValue, symbol, currencyGap)}</dd>
              </div>
              <div className="flex justify-between"><dt>Taxable base</dt><dd>{money(math.base, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between"><dt>{taxLabel}{taxRate ? ` (${taxRate}% of base)` : ''}</dt><dd>{money(math.tax, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{money(math.ship, symbol, currencyGap)}</dd></div>
              <div className="flex justify-between border-t pt-1.5 font-semibold"><dt>Total</dt><dd>{money(math.total, symbol, currencyGap)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              Tax applies to the post-discount base: discount first, then tax, then shipping on top. The
              tax label above (GST, VAT, Sales Tax or anything you type) is what prints on the sheet.
            </p>
          </div>
        </div>

        {/* ------------------------------------------- live printable sheet */}
        <div>
          <div className="sticky top-20">
            <div id="invoice-sheet" className="rounded-xl border bg-card p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-semibold tracking-tight">Invoice</p>
                  <p className="mt-0.5 font-mono text-sm text-muted-foreground">{number || '—'}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>Issued <span className="font-medium text-foreground">{issue || '—'}</span></p>
                  <p className="mt-0.5">Due <span className="font-medium text-foreground">{due || '—'}</span></p>
                </div>
              </div>
              <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-muted-foreground">From</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{seller || '—'}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">Bill to</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{buyer || '—'}</p>
                </div>
              </div>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-1.5 font-medium">Description</th>
                      <th className="py-1.5 text-right font-medium">Qty</th>
                      <th className="py-1.5 text-right font-medium">Rate</th>
                      <th className="py-1.5 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 && (
                      <tr><td colSpan={4} className="py-3 text-center text-muted-foreground">No items yet</td></tr>
                    )}
                    {items.map((it) => {
                      const qty = Number(it.qty)
                      const rate = Number(it.rate)
                      const amount = Number.isFinite(qty) && Number.isFinite(rate) ? qty * rate : 0
                      return (
                        <tr key={it.id} className="border-b last:border-0">
                          <td className="min-w-0 break-words py-1.5 pr-2">{it.desc || <span className="text-muted-foreground">none</span>}</td>
                          <td className="py-1.5 text-right font-mono">{Number.isFinite(qty) ? qty : '—'}</td>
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
                    {math.discountValue > 0 && (
                      <tr><td>Discount{discountMode === 'percent' && discount ? ` (${discount}%)` : ''}</td><td className="text-right font-mono">−{money(math.discountValue, symbol, currencyGap)}</td></tr>
                    )}
                    {math.tax > 0 && <tr><td>{taxLabel}{taxRate ? ` (${taxRate}%)` : ''}</td><td className="text-right font-mono">{money(math.tax, symbol, currencyGap)}</td></tr>}
                    {math.ship > 0 && <tr><td>Shipping</td><td className="text-right font-mono">{money(math.ship, symbol, currencyGap)}</td></tr>}
                    <tr className="border-t font-semibold"><td className="pt-1.5">Total</td><td className="pt-1.5 text-right font-mono">{money(math.total, symbol, currencyGap)}</td></tr>
                  </tbody>
                </table>
                </div>
              </div>
              {(math.discountClamped || math.taxClamped) && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Percent values above 100 were capped at 100% in the totals above.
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
              <Button type="button" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print invoice
              </Button>
              <p className="text-xs text-muted-foreground">
                The print dialog also offers “Save as PDF”.
              </p>
            </div>
          </div>
        </div>
      </div>

      <PrivacyStrip detail="Composed and printed entirely in this tab: the Print button calls your own browser, which is also where “Save as PDF” lives, and no field ever leaves the device. What does persist is a draft in this browser's localStorage (key sow-invoice-v1), written about half a second after you stop typing, so an accidental reload never costs you the invoice; Clear all wipes that stored draft and brings back the sample." />
    </div>
  )
}
