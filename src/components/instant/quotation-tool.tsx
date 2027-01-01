'use client'

// Quotation Generator — the freelancer's first document: line items, discount,
// GST (or any tax, default 18%), a live printable sheet with the total spelled
// out in words (Indian numbering for rupees, international otherwise), and a
// saved-quotes list in localStorage. Print calls the browser, which is also
// where "Save as PDF" lives — same honest loop as the Invoice tool.

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Plus, Printer, Trash2, Save, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { downloadBlob, localYMD, PrivacyStrip, todayYMD } from '@/components/instant/instant-kit'

interface Item { id: number; desc: string; qty: string; rate: string }

interface SavedQuote {
  id: string
  number: string
  client: string
  total: number
  savedAt: number
  data: string // the whole editor state, serialized
}

const CURRENCIES = [
  { symbol: '₹', label: '₹ Rupee', indian: true },
  { symbol: '$', label: '$ Dollar', indian: false },
  { symbol: '€', label: '€ Euro', indian: false },
  { symbol: '£', label: '£ Pound', indian: false },
  { symbol: '¥', label: '¥ Yen', indian: false },
  { symbol: 'A$', label: 'A$ Australian dollar', indian: false },
  { symbol: 'C$', label: 'C$ Canadian dollar', indian: false },
]

const daysFromNow = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return localYMD(d)
}

function money(n: number, symbol: string): string {
  return `${symbol}${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/* ---------------------------------------------- amount in words ------- */

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function under1000(n: number): string {
  const parts: string[] = []
  const h = Math.floor(n / 100)
  const rest = n % 100
  if (h > 0) parts.push(ONES[h], 'hundred')
  if (rest > 0) {
    if (parts.length > 0) parts.push('and')
    if (rest < 20) parts.push(ONES[rest])
    else {
      const t = Math.floor(rest / 10)
      const o = rest % 10
      parts.push(TENS[t] + (o > 0 ? `-${ONES[o]}` : ''))
    }
  }
  return parts.join(' ')
}

/** Indian system for rupees (through kharab), international for the rest
 *  (through quadrillion). Returns null when the value is beyond the table —
 *  a quote must never UNDERSTATE its total in words, so out-of-range totals
 *  get an explicit "words unavailable" notice instead of wrong words. The
 *  minor part is capped at 99 (two decimals); a fraction that rounds into a
 *  whole unit carries into the rupees so "hundred paise" can never print. */
function amountToWords(n: number, indian: boolean): string | null {
  const base = Math.floor(n)
  let paise = Math.round((n - base) * 100)
  let int = base
  if (paise > 99) {
    // 12.999 rounds to a full unit — carry it into the rupees.
    int = base + 1
    paise = 0
  }
  if (int === 0 && paise === 0) return 'zero'
  // Indian table covers groups through kharab (10^11–10^12): anything ≥ 10^13
  // (1 neel) is out of range. International covers through quadrillion, but
  // integers past 2^53 lose precision, so that is the hard ceiling there.
  if (indian && int >= 1e13) return null
  if (!indian && int > Number.MAX_SAFE_INTEGER) return null
  const groups: string[] = []
  if (indian) {
    const names = ['', 'thousand', 'lakh', 'crore', 'arab', 'kharab']
    let rest = int
    const sizes = [3, 2, 2, 2] // first group 3 digits, then pairs
    const chunks: number[] = []
    let idx = 0
    while (rest > 0 && idx < names.length) {
      const size = sizes[Math.min(idx, sizes.length - 1)]
      chunks.push(rest % Math.pow(10, size))
      rest = Math.floor(rest / Math.pow(10, size))
      idx++
    }
    if (rest > 0) return null // beyond kharab — refuse rather than misstate
    chunks.forEach((c, i) => {
      if (c > 0) groups.unshift(`${under1000(c)}${names[i] ? ` ${names[i]}` : ''}`)
    })
  } else {
    const names = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion']
    let rest = int
    let i = 0
    while (rest > 0 && i < names.length) {
      const c = rest % 1000
      if (c > 0) groups.unshift(`${under1000(c)}${names[i] ? ` ${names[i]}` : ''}`)
      rest = Math.floor(rest / 1000)
      i++
    }
    if (rest > 0) return null // beyond quadrillion — refuse rather than misstate
  }
  let out = groups.join(' ')
  const unit = indian ? 'rupees' : ''
  if (paise > 0 && indian) out += ` and ${under1000(paise)} paise`
  else if (paise > 0) {
    // Decimals spelled digit-wise, zero-padded: $12.05 is "point zero five",
    // never "point five" — the latter reads as 12.5, a 10x misstatement on a
    // binding document. $12.50 → "point five zero"; $12.00 → no decimals.
    const minor = String(paise).padStart(2, '0')
    out += ` point ${minor.split('').map((ch) => ONES[Number(ch)]).join(' ')}`
  }
  // trim(): a total below one unit ($0.05) would otherwise start with a space
  return `${out.trim()}${unit ? ` ${unit}` : ''} only`
}

/* ------------------------------------------------------ storage ------- */

const LS_KEY = 'sow-quotes-v1'

function loadQuotes(): SavedQuote[] {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as SavedQuote[]
      if (Array.isArray(p)) return p
    }
  } catch {
    /* ignore */
  }
  return []
}

// House store shape: the server snapshot is the empty list (SSR and a fresh
// client agree), the client snapshot reads real storage after hydration.
const NO_QUOTES: SavedQuote[] = []
let quotesCache: SavedQuote[] | null = null
const quotesListeners = new Set<() => void>()

function readQuotes(): SavedQuote[] {
  if (!quotesCache) quotesCache = loadQuotes()
  return quotesCache
}

function writeQuotes(next: SavedQuote[]) {
  quotesCache = next.slice(0, 30)
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(quotesCache))
  } catch {
    /* ignore */
  }
  for (const l of quotesListeners) l()
}

function subscribeQuotes(listener: () => void) {
  // Cross-tab sync: a 'storage' event means ANOTHER tab wrote our key. Drop
  // the cached list BEFORE notifying, or getSnapshot hands React the stale
  // array (no re-render) and the next local write silently overwrites the
  // other tab's saved quote.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== LS_KEY) return
    quotesCache = null
    listener()
  }
  quotesListeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    quotesListeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #quote-sheet, #quote-sheet * { visibility: visible !important; }
  #quote-sheet {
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

interface EditorState {
  seller: string
  buyer: string
  number: string
  issue: string
  valid: string
  currency: string
  items: Item[]
  discount: string
  discountMode: 'percent' | 'flat'
  taxRate: string
  taxLabel: string
  notes: string
  terms: string
}

export function QuotationTool() {
  const [seller, setSeller] = useState('Your name / business\nAddress line\ngstin@example.com (if registered)')
  const [buyer, setBuyer] = useState('Client name\nClient address')
  const [number, setNumber] = useState('QT-001')
  // Neutral-until-mount (invoice-tool pattern): useState(todayYMD()) would
  // bake the BUILD date into the statically prerendered quote sheet, and old
  // deploys would keep quoting their own build day. Empty renders as '—' on
  // the sheet; the deferred probe below fills the device-clock defaults.
  const [issue, setIssue] = useState('')
  const [valid, setValid] = useState('')
  const [currency, setCurrency] = useState('₹')
  const [items, setItems] = useState<Item[]>([
    { id: 1, desc: 'Website design & development', qty: '1', rate: '35000' },
    { id: 2, desc: 'Domain + hosting (1 year)', qty: '1', rate: '4000' },
  ])
  const [discountMode, setDiscountMode] = useState<'percent' | 'flat'>('percent')
  const [discount, setDiscount] = useState('')
  const [taxRate, setTaxRate] = useState('18')
  const [taxLabel, setTaxLabel] = useState('GST')
  const [notes, setNotes] = useState('Thank you for the opportunity. Looking forward to working together.')
  const [terms, setTerms] = useState('50% advance on confirmation, balance on delivery. Quote valid until the date above.')
  const [savedOpen, setSavedOpen] = useState(false)

  // Fill the device-clock defaults after mount (deferred probe — no sync
  // setState in the effect body).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setIssue(todayYMD())
      setValid(daysFromNow(15))
    }, 0)
    return () => window.clearTimeout(t)
  }, [])

  const saved = useSyncExternalStore(subscribeQuotes, readQuotes, () => NO_QUOTES)

  const symbol = currency
  const indian = CURRENCIES.find((c) => c.symbol === currency)?.indian ?? false

  const math = useMemo(() => {
    const subtotal = items.reduce((acc, it) => {
      const qty = Number(it.qty)
      const rate = Number(it.rate)
      return acc + (Number.isFinite(qty) && Number.isFinite(rate) ? qty * rate : 0)
    }, 0)
    const d = Number(discount)
    const discountValue = Number.isFinite(d) && d > 0
      ? (discountMode === 'percent' ? (subtotal * Math.min(d, 100)) / 100 : Math.min(d, subtotal))
      : 0
    const base = Math.max(0, subtotal - discountValue)
    const t = Number(taxRate)
    const tax = Number.isFinite(t) && t > 0 ? (base * Math.min(t, 100)) / 100 : 0
    const total = base + tax
    // The sheet prints the percent the user typed — when the math capped it,
    // the sheet must say so, or label and arithmetic disagree.
    const discountClamped = discountMode === 'percent' && Number.isFinite(d) && d > 100
    const taxClamped = Number.isFinite(t) && t > 100
    return { subtotal, discountValue, base, tax, total, discountClamped, taxClamped }
  }, [items, discount, discountMode, taxRate])

  // Total spelled out (null past the words table — the call sites then print
  // an explicit notice instead of understating the total in words).
  const totalWords = amountToWords(math.total, indian)

  const addItem = () => setItems((xs) => [...xs, { id: Date.now(), desc: '', qty: '1', rate: '' }])
  const removeItem = (id: number) => setItems((xs) => (xs.length > 1 ? xs.filter((x) => x.id !== id) : xs))
  const patch = (id: number, key: keyof Item, value: string) =>
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, [key]: value } : x)))

  const stateForSave = useCallback((): EditorState => ({
    seller, buyer, number, issue, valid, currency,
    items, discount, discountMode, taxRate, taxLabel, notes, terms,
  }), [seller, buyer, number, issue, valid, currency, items, discount, discountMode, taxRate, taxLabel, notes, terms])

  const saveQuote = useCallback(() => {
    const q: SavedQuote = {
      id: `q-${Date.now()}`,
      number: number.trim() || 'QT',
      client: buyer.split('\n')[0]?.trim() || 'Untitled client',
      total: math.total,
      savedAt: Date.now(),
      data: JSON.stringify(stateForSave()),
    }
    writeQuotes([q, ...saved])
    setSavedOpen(true)
  }, [number, buyer, math.total, saved, stateForSave])

  const loadQuote = useCallback((q: SavedQuote) => {
    try {
      const s = JSON.parse(q.data) as EditorState
      setSeller(s.seller); setBuyer(s.buyer); setNumber(s.number); setIssue(s.issue)
      setValid(s.valid); setCurrency(s.currency); setItems(s.items)
      setDiscount(s.discount); setDiscountMode(s.discountMode)
      setTaxRate(s.taxRate); setTaxLabel(s.taxLabel || 'GST')
      setNotes(s.notes); setTerms(s.terms)
      setSavedOpen(false)
    } catch {
      /* a corrupt entry is skipped, not a crash */
    }
  }, [])

  const deleteQuote = useCallback((id: string) => {
    writeQuotes(saved.filter((q) => q.id !== id))
  }, [saved])

  const field = 'mt-1.5 block w-full'
  const labelCls = 'text-xs font-medium text-muted-foreground'
  const clientName = buyer.split('\n')[0]?.trim()

  return (
    <div className="space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.05fr]">
        {/* ------------------------------------------------ editor column */}
        <div className="space-y-4">
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Quote details</h2>
              <Button type="button" size="sm" variant="outline" className="h-8 gap-1.5" onClick={saveQuote}>
                <Save className="size-3.5" aria-hidden="true" /> Save quote
              </Button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <span className={labelCls}>Quote number</span>
                <Input value={number} onChange={(e) => setNumber(e.target.value)} className={field} aria-label="Quote number" />
              </div>
              <div>
                <span className={labelCls}>Date</span>
                <Input type="date" value={issue} onChange={(e) => setIssue(e.target.value)} className={field} aria-label="Quote date" />
              </div>
              <div>
                <span className={labelCls}>Valid until</span>
                <Input type="date" value={valid} onChange={(e) => setValid(e.target.value)} className={field} aria-label="Quote valid until" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="qt-currency" className={`${labelCls} mt-1 block`}>Currency</Label>
                <select
                  id="qt-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="mt-1.5 h-9 w-full rounded-md border bg-background px-3 text-sm"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.symbol} value={c.symbol}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="qt-taxlabel" className={`${labelCls} mt-1 block`}>Tax label</Label>
                <Input id="qt-taxlabel" value={taxLabel} onChange={(e) => setTaxLabel(e.target.value)} className={field} placeholder="GST / VAT / Tax" />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="qt-seller" className={labelCls}>From (your business)</Label>
              <textarea id="qt-seller" value={seller} onChange={(e) => setSeller(e.target.value)} rows={4} className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm" />
            </div>
            <div className="rounded-xl border bg-card p-4">
              <Label htmlFor="qt-buyer" className={labelCls}>Quote for (client)</Label>
              <textarea id="qt-buyer" value={buyer} onChange={(e) => setBuyer(e.target.value)} rows={4} className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm" />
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
                    placeholder="Description of work or goods"
                    value={it.desc}
                    onChange={(e) => patch(it.id, 'desc', e.target.value)}
                  />
                  <div className="flex items-center gap-2 sm:contents">
                    <Input aria-label={`Item ${i + 1} quantity`} type="number" min="0" step="any" placeholder="Qty" value={it.qty} onChange={(e) => patch(it.id, 'qty', e.target.value)} className="min-w-0 flex-1 font-mono" />
                    <Input aria-label={`Item ${i + 1} unit price`} type="number" min="0" step="any" placeholder="Price" value={it.rate} onChange={(e) => patch(it.id, 'rate', e.target.value)} className="min-w-0 flex-1 font-mono" />
                    <Button
                      type="button" variant="ghost" size="icon"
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
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="qt-discount" className={labelCls}>Discount</Label>
                <div className="mt-1.5 flex gap-1.5">
                  <Input id="qt-discount" type="number" min="0" step="any" value={discount} onChange={(e) => setDiscount(e.target.value)} className="font-mono" placeholder="0" />
                  <select aria-label="Discount type" value={discountMode} onChange={(e) => setDiscountMode(e.target.value as 'percent' | 'flat')} className="h-9 rounded-md border bg-background px-2 text-sm">
                    <option value="percent">%</option>
                    <option value="flat">{symbol}</option>
                  </select>
                </div>
              </div>
              <div>
                <Label htmlFor="qt-tax" className={labelCls}>{taxLabel || 'Tax'} % (0 to remove)</Label>
                <Input id="qt-tax" type="number" min="0" step="any" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className={`${field} font-mono`} placeholder="18" />
              </div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="qt-notes" className={labelCls}>Note to client</Label>
                <textarea id="qt-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm" />
              </div>
              <div>
                <Label htmlFor="qt-terms" className={labelCls}>Terms</Label>
                <textarea id="qt-terms" value={terms} onChange={(e) => setTerms(e.target.value)} rows={2} className="mt-1.5 w-full rounded-md border bg-background p-2.5 text-sm" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 text-sm sm:p-5">
            <h2 className="text-sm font-semibold">The math, shown</h2>
            <dl className="mt-2.5 space-y-1.5 font-mono text-[13px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(math.subtotal, symbol)}</dd></div>
              {math.discountValue > 0 && (
                <div className="flex justify-between">
                  <dt>Discount {discount ? (discountMode === 'percent' ? `(${discount}%)` : '(flat)') : ''}</dt>
                  <dd>−{money(math.discountValue, symbol)}</dd>
                </div>
              )}
              <div className="flex justify-between"><dt>Taxable base</dt><dd>{money(math.base, symbol)}</dd></div>
              <div className="flex justify-between"><dt>{taxLabel || 'Tax'} {taxRate ? `(${taxRate}%)` : ''}</dt><dd>{money(math.tax, symbol)}</dd></div>
              <div className="flex justify-between border-t pt-1.5 font-semibold"><dt>Grand total</dt><dd>{money(math.total, symbol)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              Discount first, then tax on the discounted base, the order every accountant expects.
            </p>
          </div>

          {(
            <div className="rounded-xl border bg-card p-4 sm:p-5">
              <button
                type="button"
                className="flex w-full items-center justify-between text-sm font-semibold"
                onClick={() => setSavedOpen((o) => !o)}
                aria-expanded={savedOpen}
              >
                Saved quotes ({saved.length})
                <span className="text-xs font-normal text-muted-foreground">{savedOpen ? 'hide' : 'show'}</span>
              </button>
              {savedOpen && (
                <div className="mt-3 space-y-2">
                  {saved.length === 0 && (
                    <p className="text-xs text-muted-foreground">Nothing saved yet. Press “Save quote” to keep one.</p>
                  )}
                  {saved.map((q) => (
                    <div key={q.id} className="flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2">
                      <button type="button" className="flex-1 text-left" onClick={() => loadQuote(q)} aria-label={`Load quote ${q.number}`}>
                        <span className="text-sm font-medium">{q.number}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{q.client}</span>
                        <span className="ml-2 font-mono text-xs text-primary">{money(q.total, currency)}</span>
                        <span className="ml-2 text-[11px] text-muted-foreground">{new Date(q.savedAt).toLocaleDateString()}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuote(q.id)}
                        aria-label={`Delete saved quote ${q.number}`}
                        className="rounded p-1 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground">Saved quotes live in this browser on this device.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ------------------------------------------ live printable sheet */}
        <div>
          <div className="sticky top-20">
            <div id="quote-sheet" className="rounded-xl border bg-card p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-2xl font-semibold tracking-tight">Quotation</p>
                  <p className="mt-0.5 font-mono text-sm text-muted-foreground">{number || '—'}</p>
                </div>
                <div className="text-right text-xs text-muted-foreground">
                  <p>Date <span className="font-medium text-foreground">{issue || '—'}</span></p>
                  <p className="mt-0.5">Valid until <span className="font-medium text-foreground">{valid || '—'}</span></p>
                </div>
              </div>
              <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-muted-foreground">From</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{seller || '—'}</p>
                </div>
                <div>
                  <p className="font-semibold text-muted-foreground">Quote for</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{buyer || '—'}</p>
                </div>
              </div>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-1.5 font-medium">Description</th>
                      <th className="py-1.5 text-right font-medium">Qty</th>
                      <th className="py-1.5 text-right font-medium">Price</th>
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
                          <td className="py-1.5 text-right font-mono">{Number.isFinite(rate) ? money(rate, symbol) : '—'}</td>
                          <td className="py-1.5 text-right font-mono">{money(amount, symbol)}</td>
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
                    <tr><td>Subtotal</td><td className="text-right font-mono">{money(math.subtotal, symbol)}</td></tr>
                    {math.discountValue > 0 && (
                      <tr><td>Discount{discountMode === 'percent' && discount ? ` (${discount}%)` : ''}</td><td className="text-right font-mono">−{money(math.discountValue, symbol)}</td></tr>
                    )}
                    {math.tax > 0 && <tr><td>{taxLabel || 'Tax'}{taxRate ? ` (${taxRate}%)` : ''}</td><td className="text-right font-mono">{money(math.tax, symbol)}</td></tr>}
                    <tr className="border-t font-semibold"><td className="pt-1.5">Grand total</td><td className="pt-1.5 text-right font-mono">{money(math.total, symbol)}</td></tr>
                  </tbody>
                </table>
                </div>
              </div>
              {(math.discountClamped || math.taxClamped) && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Percent values above 100 were capped at 100% in the totals above.
                </p>
              )}
              <p className="mt-3 border-t pt-3 text-xs italic text-muted-foreground">
                {/* amountToWords returns null past the table's reach — an
                    honest notice beats silently wrong words on a document */}
                {totalWords === null
                  ? `Amount in words: words unavailable above ${indian ? '₹9,99,99,99,99,999' : '9,007,199,254,740,991'}. The grand total above is authoritative.`
                  : `Amount in words: ${totalWords}`}
              </p>
              {(notes || terms) && (
                <div className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  {notes && <p className="whitespace-pre-line">{notes}</p>}
                  {terms && <p className="mt-1.5 whitespace-pre-line">{terms}</p>}
                </div>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <Button type="button" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Print quote
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={() => {
                  const text = [
                    `QUOTATION ${number || ''}`, `Date: ${issue} · Valid until: ${valid}`,
                    '', 'FROM:', seller, '', 'FOR:', buyer, '', 'ITEMS:',
                    ...items.map((it) => `- ${it.desc} · ${it.qty} × ${money(Number(it.rate) || 0, symbol)}`),
                    '', `Subtotal: ${money(math.subtotal, symbol)}`,
                    math.discountValue > 0 ? `Discount: -${money(math.discountValue, symbol)}` : '',
                    math.tax > 0 ? `${taxLabel || 'Tax'} (${taxRate}%): ${money(math.tax, symbol)}` : '',
                    `GRAND TOTAL: ${money(math.total, symbol)}`,
                    `In words: ${totalWords ?? 'unavailable. Total exceeds the words table; the figure above is authoritative'}`,
                    '', notes, terms,
                  ].filter(Boolean).join('\n')
                  downloadBlob(new Blob([text], { type: 'text/plain' }), `quotation-${(number || 'draft').replace(/\s+/g, '-')}${clientName ? `-${clientName.toLowerCase().replace(/\s+/g, '-')}` : ''}.txt`)
                }}
              >
                <FileText className="size-4" aria-hidden="true" /> Download .txt
              </Button>
              <p className="text-xs text-muted-foreground">Print dialog also offers “Save as PDF”.</p>
            </div>
          </div>
        </div>
      </div>

      <PrivacyStrip detail="The quote is composed, calculated and printed entirely in this tab; the saved-quotes list lives in this browser's localStorage. Nothing is uploaded anywhere. The client never sees a server." />
    </div>
  )
}
