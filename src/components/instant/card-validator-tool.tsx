'use client'

// Card Validator — Luhn arithmetic, issuer prefixes and sandbox test numbers,
// every bit of it computed in this tab.
//
// The Luhn engine shows its work: a small table of every digit, what doubling
// did to it and what it added to the sum, so a wrong number can be debugged
// by eye. Issuer detection matches the public IIN prefix ranges — the same
// numbers the card brands publish — and says so honestly: a prefix names a
// network, not a bank, and no BIN database is consulted because that needs a
// server this page will never have. The sandbox tab completes the classic QA
// prefixes into numbers that pass Luhn; they cannot be charged and nothing
// here touches a payment network.

import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, ReactNode } from 'react'
import { Check, Copy, CreditCard, Dices, Landmark, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'

// --------------------------------------------------------------- primitives --

/** Strip everything but digits, capped so a paste cannot balloon the field. */
function digitsOf(s: string, cap: number): string {
  return s.replace(/\D/g, '').slice(0, cap)
}

/** Brand grouping: Amex 4-6-5, Diners 4-6-4, everyone else (and unknown) 4s. */
function groupSizes(brand: string | null): number[] {
  if (brand === 'American Express') return [4, 6, 5]
  if (brand === 'Diners Club') return [4, 6, 4]
  return [4, 4, 4, 4, 4]
}

function groupDigits(digits: string, sizes: number[]): string {
  const groups: string[] = []
  let at = 0
  let s = 0
  while (at < digits.length) {
    const size = s < sizes.length ? sizes[s] : 4
    groups.push(digits.slice(at, at + size))
    at += size
    s += 1
  }
  return groups.join(' ')
}

/** Put the caret back on the digit boundary it sat on before a reformat —
 *  reformatting must not yank the caret to the end when someone fixes a
 *  transposed pair mid-string. */
function restoreCaretByDigits(input: HTMLInputElement, digitsBefore: number): void {
  let seen = 0
  let pos = 0
  while (pos < input.value.length && seen < digitsBefore) {
    if (/\d/.test(input.value[pos])) seen += 1
    pos += 1
  }
  input.setSelectionRange(pos, pos)
}

/** One row of Luhn working: the digit, whether doubling hit it, and what it
 *  added to the sum. Doubling counts from the right, check digit first. */
interface LuhnRow {
  digit: number
  doubled: boolean
  counts: number
}

function luhnRows(digits: string): { rows: LuhnRow[]; sum: number } {
  const rows: LuhnRow[] = []
  const n = digits.length
  let sum = 0
  for (let i = 0; i < n; i++) {
    const d = Number(digits[i])
    const doubled = (n - i) % 2 === 0 // position from the right, 1-based
    const counts = doubled ? (d > 4 ? d * 2 - 9 : d * 2) : d
    sum += counts
    rows.push({ digit: d, doubled, counts })
  }
  return { rows, sum }
}

/** Append the check digit that makes a base pass Luhn — the sandbox uses
 *  this to complete the public QA prefixes into well-formed numbers. */
function completeLuhn(base: string): string {
  let sum = 0
  for (let i = 0; i < base.length; i++) {
    let d = Number(base[i])
    if ((base.length - i + 1) % 2 === 0) {
      // the check digit will sit at position 1 from the right, so the base's
      // rightmost digit lands on position 2 and gets doubled
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  return base + String((10 - (sum % 10)) % 10)
}

// ------------------------------------------------------------ issuer ranges --

// Public IIN prefix ranges — what the first digits say about the network.
// Prefix is not bank: resolving the issuing bank needs a BIN database behind
// a server, and this tool has none. Ranges match numerically on the sliced
// prefix (so 2221–2720 is a four-digit band, not a string comparison).
interface IinRule {
  brand: string
  len: number
  lo: number
  hi: number
}

const IIN_RULES: IinRule[] = [
  { brand: 'American Express', len: 2, lo: 34, hi: 34 },
  { brand: 'American Express', len: 2, lo: 37, hi: 37 },
  { brand: 'Diners Club', len: 3, lo: 300, hi: 305 },
  { brand: 'Diners Club', len: 2, lo: 36, hi: 36 },
  { brand: 'Diners Club', len: 2, lo: 38, hi: 38 },
  { brand: 'Discover', len: 4, lo: 6011, hi: 6011 },
  { brand: 'Discover', len: 3, lo: 644, hi: 649 },
  { brand: 'Discover', len: 2, lo: 65, hi: 65 },
  { brand: 'JCB', len: 4, lo: 3528, hi: 3589 },
  { brand: 'Mastercard', len: 2, lo: 51, hi: 55 },
  { brand: 'Mastercard', len: 4, lo: 2221, hi: 2720 },
  { brand: 'RuPay', len: 3, lo: 508, hi: 508 },
  { brand: 'RuPay', len: 2, lo: 60, hi: 60 },
  { brand: 'RuPay', len: 2, lo: 65, hi: 65 },
  { brand: 'RuPay', len: 2, lo: 81, hi: 81 },
  { brand: 'RuPay', len: 2, lo: 82, hi: 82 },
  { brand: 'UnionPay', len: 2, lo: 62, hi: 62 },
  { brand: 'Visa', len: 1, lo: 4, hi: 4 },
]

/** The same ranges, for the honest "this is all we know" table. */
const IIN_TABLE: Array<{ brand: string; prefixes: string }> = [
  { brand: 'Visa', prefixes: '4' },
  { brand: 'Mastercard', prefixes: '51–55 · 2221–2720' },
  { brand: 'American Express', prefixes: '34 · 37' },
  { brand: 'Discover', prefixes: '6011 · 644–649 · 65' },
  { brand: 'JCB', prefixes: '3528–3589' },
  { brand: 'Diners Club', prefixes: '300–305 · 36 · 38' },
  { brand: 'UnionPay', prefixes: '62' },
  { brand: 'RuPay', prefixes: '60 · 65 · 81 · 82 · 508' },
]

/** Published card-number lengths per brand, from the brands' own public
 *  documentation. Length alone never says "invalid" — issuers vary and this
 *  table is advisory, so a mismatch only earns an amber "unusual" hint. */
const BRAND_LENGTHS: Record<string, { allowed: number[]; label: string }> = {
  'American Express': { allowed: [15], label: '15' },
  'Diners Club': { allowed: [14], label: '14' },
  Discover: { allowed: [16, 17, 18, 19], label: '16–19' },
  JCB: { allowed: [16, 17, 18, 19], label: '16–19' },
  Mastercard: { allowed: [16], label: '16' },
  RuPay: { allowed: [16], label: '16' },
  UnionPay: { allowed: [14, 15, 16, 17, 18, 19], label: '14–19' },
  Visa: { allowed: [13, 16, 17, 18, 19], label: '13 or 16–19' },
}

interface IssuerGuess {
  /** Brands matching at the longest prefix typed so far. */
  brands: string[]
  len: number
  lo: number
  hi: number
  /** Brands still reachable if more digits come. */
  pending: string[]
}

function detectIssuer(digits: string): IssuerGuess {
  const k = digits.length
  if (k === 0) return { brands: [], len: 0, lo: 0, hi: 0, pending: [] }
  const matched: IinRule[] = []
  for (const rule of IIN_RULES) {
    if (k < rule.len) continue
    const n = Number(digits.slice(0, rule.len))
    if (n >= rule.lo && n <= rule.hi) matched.push(rule)
  }
  const len = matched.reduce((m, r) => Math.max(m, r.len), 0)
  const winners = matched.filter((r) => r.len === len)
  const brands = [...new Set(winners.map((r) => r.brand))]
  const pending = new Set<string>()
  for (const rule of IIN_RULES) {
    if (rule.len <= k) continue
    // Could the digits typed so far still grow into this range? The bucket of
    // numbers starting with `digits` must overlap [lo, hi].
    const scale = 10 ** (rule.len - k)
    const t = Number(digits)
    if (t * scale <= rule.hi && (t + 1) * scale - 1 >= rule.lo) pending.add(rule.brand)
  }
  return {
    brands,
    len,
    lo: winners.length > 0 ? winners[0].lo : 0,
    hi: winners.length > 0 ? winners[0].hi : 0,
    pending: [...pending].filter((b) => !brands.includes(b)),
  }
}

// ------------------------------------------------------------ sandbox presets --

interface Preset {
  brand: string
  prefix: string
  length: number
}

// The classic public QA prefixes; the generator completes each into a number
// that passes Luhn. Nothing here can be charged.
const PRESETS: Preset[] = [
  { brand: 'Visa', prefix: '411111', length: 16 },
  { brand: 'Mastercard', prefix: '555555', length: 16 },
  { brand: 'American Express', prefix: '378282', length: 15 },
  { brand: 'Discover', prefix: '601111', length: 16 },
  { brand: 'JCB', prefix: '356600', length: 16 },
  { brand: 'Diners Club', prefix: '305693', length: 14 },
]

// ------------------------------------------------------------------ verdicts --

// Below this many digits the Luhn verdict is withheld: a one- or two-digit
// input sums to a multiple of 10 by accident and would read "Valid"
// dishonestly.
const MIN_LUHN_DIGITS = 12

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

type Tone = 'neutral' | 'good' | 'bad'

interface Verdict {
  tone: Tone
  text: string
}

function expiryVerdict(digits: string, now: Date | null): Verdict {
  if (!now) return { tone: 'neutral', text: '—' } // clock probe has not fired yet
  if (digits.length === 0) return { tone: 'neutral', text: '—' }
  if (digits.length < 4) return { tone: 'neutral', text: 'Incomplete: type MM/YY' }
  const mm = Number(digits.slice(0, 2))
  const yy = Number(digits.slice(2))
  if (mm < 1 || mm > 12) return { tone: 'bad', text: 'Month must be 01–12' }
  const year = 2000 + yy
  const thisYear = now.getFullYear()
  const thisMonth = now.getMonth() + 1
  if (year < thisYear || (year === thisYear && mm < thisMonth)) {
    return { tone: 'bad', text: 'Expired: that month has passed' }
  }
  // Two-digit year window: cards are issued at most 20 years out. The offset
  // wraps past the century edge the same way the math does (98 + 20 → 18).
  const offset = (yy - (thisYear % 100) + 100) % 100
  if (year > thisYear && offset > 20) {
    return { tone: 'bad', text: 'Beyond the 20-year window cards are issued for' }
  }
  return { tone: 'good', text: `Good through ${MONTHS[mm - 1]} ${year}` }
}

function cvcVerdict(cvc: string, brand: string | null): Verdict {
  const need = brand === 'American Express' ? 4 : 3
  if (cvc.length === 0) {
    return { tone: 'neutral', text: brand === 'American Express' ? 'Amex prints 4 digits' : 'Three digits on most cards' }
  }
  if (cvc.length < need) return { tone: 'neutral', text: `Incomplete: needs ${need} digits` }
  if (cvc.length > need) {
    return { tone: 'bad', text: `Too long: ${brand ?? 'most'} cards carry ${need} digits` }
  }
  return { tone: 'good', text: `${need} digits, right for ${brand ?? 'the common layout'}` }
}

function VerdictBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  if (tone === 'good') {
    return <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{children}</Badge>
  }
  if (tone === 'bad') return <Badge variant="destructive">{children}</Badge>
  return <Badge variant="outline">{children}</Badge>
}

function VerdictLine({ id, verdict }: { id: string; verdict: Verdict }) {
  return (
    <p id={id} role="status" aria-live="polite" className="min-h-6">
      <VerdictBadge tone={verdict.tone}>{verdict.text}</VerdictBadge>
    </p>
  )
}

// ---------------------------------------------------------------- component --

export function CardValidatorTool() {
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const [generated, setGenerated] = useState<{ brand: string; number: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState<Date | null>(null)
  const numberRef = useRef<HTMLInputElement>(null)
  const expiryRef = useRef<HTMLInputElement>(null)

  // The "not in the past" clock arrives through a deferred probe — reading
  // Date at render time would bake the build machine's clock into server
  // output and mismatch every client after midnight. Same deferred pattern
  // the kit's paste button uses for clipboard support.
  useEffect(() => {
    const t = window.setTimeout(() => setNow(new Date()), 0)
    // Expiry verdicts depend on the clock, so a tab left open across a month
    // boundary would keep judging against a stale date. Re-probe whenever the
    // tab becomes visible again.
    const onVisible = () => {
      if (!document.hidden) setNow(new Date())
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(t)
  }, [copied])

  const digits = useMemo(() => digitsOf(number, 19), [number])
  const guess = useMemo(() => detectIssuer(digits), [digits])
  const brand = guess.brands.length > 0 ? guess.brands[0] : null
  const { rows, sum } = useMemo(() => luhnRows(digits), [digits])
  const luhnValid = digits.length > 0 && sum % 10 === 0
  // Length sanity, one brand only: an overlapping prefix (65 sits in both
  // Discover's and RuPay's lists) would make a length claim dishonest for
  // the other brand. Mismatch is "unusual", never "invalid" — issuers vary.
  const brandLengths = guess.brands.length === 1 ? BRAND_LENGTHS[guess.brands[0]] : null
  const lengthMismatch =
    brandLengths != null &&
    digits.length >= Math.min(...brandLengths.allowed) &&
    !brandLengths.allowed.includes(digits.length)

  const expiryDigits = useMemo(() => digitsOf(expiry, 4), [expiry])
  const cvcDigits = useMemo(() => digitsOf(cvc, 4), [cvc])
  const expiryV = useMemo(() => expiryVerdict(expiryDigits, now), [expiryDigits, now])
  const cvcV = useMemo(() => cvcVerdict(cvcDigits, brand), [cvcDigits, brand])

  // The generator re-checks its own output through the same Luhn engine —
  // the badge below is computed, not assumed.
  const generatedDigits = generated ? digitsOf(generated.number, 19) : ''
  const generatedSum = generatedDigits.length > 0 ? luhnRows(generatedDigits).sum : 0
  const generatedValid = generatedDigits.length > 0 && generatedSum % 10 === 0

  const onNumberChange = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    const caret = el.selectionStart ?? el.value.length
    const digitsBefore = el.value.slice(0, caret).replace(/\D/g, '').length
    const next = digitsOf(el.value, 19)
    const nextGuess = detectIssuer(next)
    const nextBrand = nextGuess.brands.length > 0 ? nextGuess.brands[0] : null
    setNumber(groupDigits(next, groupSizes(nextBrand)))
    requestAnimationFrame(() => {
      const input = numberRef.current
      if (input) restoreCaretByDigits(input, digitsBefore)
    })
  }

  const onExpiryChange = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    const caret = el.selectionStart ?? el.value.length
    const digitsBefore = el.value.slice(0, caret).replace(/\D/g, '').length
    const d = digitsOf(el.value, 4)
    setExpiry(d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`)
    // Same caret-preserving reformat as the card number: mid-string edits
    // keep the caret on the digit it was editing instead of hitting the
    // 4-digit cap, dropping trailing digits or jumping to the end.
    requestAnimationFrame(() => {
      const input = expiryRef.current
      if (input) restoreCaretByDigits(input, digitsBefore)
    })
  }

  const issuerLine = (() => {
    if (digits.length === 0) {
      return 'Issuer appears as the first digits land, matched against public prefix ranges only.'
    }
    if (guess.brands.length === 0) {
      if (guess.pending.length > 0) return `Keep typing; the prefix could still become ${guess.pending.join(' or ')}.`
      return 'Not in the local issuer table.'
    }
    const prefix = guess.lo === guess.hi ? String(guess.lo) : `${guess.lo}–${guess.hi}`
    const shared = guess.brands.length > 1 ? ', and the prefix sits in both public lists' : `, and it matches the public ${prefix} range`
    const refine = guess.pending.length > 0 ? ` A longer prefix could still read ${guess.pending.join(' or ')}.` : ''
    return `${guess.brands.join(' or ')}${shared}.${refine}`
  })()

  const generate = (preset: Preset) => {
    // Random fill is click-time, never render-time — nothing random reaches
    // the server render, so there is no hydration mismatch to defend against.
    let fill = ''
    for (let i = 0; i < preset.length - 1 - preset.prefix.length; i++) {
      fill += String(Math.floor(Math.random() * 10))
    }
    setGenerated({ brand: preset.brand, number: completeLuhn(preset.prefix + fill) })
  }

  const copyGenerated = () => {
    if (!generated) return
    // Honest copy: the toast fires only when the clipboard write succeeded.
    void copyWithFeedback(generated.number).then((ok) => {
      if (ok) {
        setCopied(true)
        toast.success('Copied')
      }
    })
  }

  return (
    <div className="space-y-4">
      <Tabs defaultValue="check">
        <TabsList className="h-12">
          <TabsTrigger value="check" className="px-4">
            <CreditCard className="size-4" aria-hidden="true" />
            Check a number
          </TabsTrigger>
          <TabsTrigger value="sandbox" className="px-4">
            <Dices className="size-4" aria-hidden="true" />
            Sandbox numbers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="check" className="mt-4 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <Label htmlFor="cv-number">Card number</Label>
              <Input
                ref={numberRef}
                id="cv-number"
                inputMode="numeric"
                autoComplete="off"
                spellCheck={false}
                value={number}
                onChange={onNumberChange}
                placeholder="4111 1111 1111 1111"
                aria-describedby="cv-number-verdict"
                className="font-mono text-base md:text-sm"
              />
              <div id="cv-number-verdict" role="status" aria-live="polite" className="space-y-1.5">
                {digits.length === 0 ? (
                  <Badge variant="outline">Type a number to check it</Badge>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {digits.length < MIN_LUHN_DIGITS ? (
                      <VerdictBadge tone="neutral">Too short to judge; finish the number first</VerdictBadge>
                    ) : (
                      <VerdictBadge tone={luhnValid ? 'good' : 'bad'}>
                        {luhnValid ? 'Valid, passes the Luhn check' : 'Invalid, it fails the Luhn check'}
                      </VerdictBadge>
                    )}
                    <Badge variant="outline">{digits.length} digits</Badge>
                    {digits.length < 12 && (
                      <Badge variant="outline">Fragment: real numbers run 12 to 19 digits</Badge>
                    )}
                    {lengthMismatch && brand && (
                      <Badge
                        variant="outline"
                        className="border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-400"
                      >
                        Unusual length for {brand}; {BRAND_LENGTHS[brand].label} digits is usual
                      </Badge>
                    )}
                  </div>
                )}
                <p className="text-xs leading-relaxed text-muted-foreground">{issuerLine}</p>
              </div>
              {digits.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">
                    The working, digit by digit: counting from the right, every second digit doubles and a
                    product over 9 drops the tens (14 counts as 5). The sum at the bottom is what the verdict
                    checks.
                  </p>
                  <div
                    className="max-h-40 overflow-y-auto rounded-lg border"
                    tabIndex={0}
                    aria-label="Luhn digit-by-digit working"
                  >
                    <table className="w-full border-collapse font-mono text-xs">
                      <thead className="sticky top-0 bg-card">
                        <tr className="text-muted-foreground">
                          <th scope="col" className="px-3 py-1.5 text-left font-medium">Digit</th>
                          <th scope="col" className="px-3 py-1.5 text-right font-medium">From right</th>
                          <th scope="col" className="px-3 py-1.5 text-right font-medium">Doubled</th>
                          <th scope="col" className="px-3 py-1.5 text-right font-medium">Counts as</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, i) => (
                          <tr key={i} className="border-t">
                            <td className="px-3 py-1">{row.digit}</td>
                            <td className="px-3 py-1 text-right text-muted-foreground">{digits.length - i}</td>
                            <td className="px-3 py-1 text-right">{row.doubled ? row.digit * 2 : '—'}</td>
                            <td className="px-3 py-1 text-right">{row.counts}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t bg-muted/40">
                          <th scope="row" colSpan={3} className="px-3 py-1.5 text-right font-medium">
                            Sum: {sum % 10 === 0 ? 'divisible by 10' : `remainder ${sum % 10}`}
                          </th>
                          <td className="px-3 py-1.5 text-right font-semibold">{sum}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid gap-4 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cv-expiry">Expiry (MM/YY)</Label>
                <Input
                  id="cv-expiry"
                  ref={expiryRef}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  value={expiry}
                  onChange={onExpiryChange}
                  placeholder="MM/YY"
                  aria-describedby="cv-expiry-verdict"
                  className="w-28 font-mono text-base md:text-sm"
                />
                <VerdictLine id="cv-expiry-verdict" verdict={expiryV} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cv-cvc">Security code (CVC)</Label>
                <Input
                  id="cv-cvc"
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  value={cvc}
                  onChange={(e) => setCvc(digitsOf(e.target.value, 4))}
                  placeholder={brand === 'American Express' ? '1234' : '123'}
                  aria-describedby="cv-cvc-verdict"
                  className="w-24 font-mono text-base md:text-sm"
                />
                <VerdictLine id="cv-cvc-verdict" verdict={cvcV} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Landmark className="size-4 text-primary" aria-hidden="true" />
                Who issues what: the local prefix table
              </h3>
              <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground">
                    <th scope="col" className="pb-1.5 text-left font-medium">Issuer</th>
                    <th scope="col" className="pb-1.5 text-left font-medium">Public prefixes</th>
                  </tr>
                </thead>
                <tbody>
                  {IIN_TABLE.map((row) => (
                    <tr key={row.brand} className="border-t">
                      <th scope="row" className="py-1.5 text-left font-medium">{row.brand}</th>
                      <td className="py-1.5 font-mono text-xs">{row.prefixes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                These are the ranges the card brands publish for the first digits. Which bank issued the card
                lives in a BIN database behind a server, out of reach for a page that never phones home.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sandbox" className="mt-4 space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3" role="note">
                <p className="flex items-start gap-2 text-sm leading-relaxed">
                  <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>
                    Public sandbox test numbers used for QA forms. These are not real cards, they cannot be
                    charged, and nothing here touches a payment network.
                  </span>
                </p>
              </div>
              <div>
                <p id="cv-presets-label" className="text-sm font-medium">
                  Pick a brand and the rest is filled randomly; a check digit is computed so the number passes Luhn
                </p>
                <div role="group" aria-labelledby="cv-presets-label" className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PRESETS.map((preset) => (
                    <Button
                      key={preset.brand}
                      type="button"
                      variant="outline"
                      className="h-auto min-h-11 flex-col gap-0.5 px-3 py-2"
                      aria-label={`Generate a sandbox ${preset.brand} test number`}
                      onClick={() => generate(preset)}
                    >
                      <span className="text-sm font-medium">{preset.brand}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {groupDigits(preset.prefix, groupSizes(preset.brand))}…
                      </span>
                    </Button>
                  ))}
                </div>
              </div>
              <div role="status" aria-live="polite">
                {generated ? (
                  <div className="rounded-lg border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="break-all font-mono text-lg tabular-nums">{generated.number}</p>
                      <Button type="button" variant="outline" className="h-11 gap-1.5 px-4" onClick={copyGenerated}>
                        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                        Copy
                      </Button>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{generated.brand}</Badge>
                      <Badge variant="outline">{generatedDigits.length} digits</Badge>
                      <VerdictBadge tone={generatedValid ? 'good' : 'bad'}>
                        {generatedValid ? 'Passes the Luhn check' : 'Check digit mismatch, regenerate'}
                      </VerdictBadge>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Pick a brand above; the finished number appears here, check digit included.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          What this tool cannot tell you
        </h3>
        <ul className="mt-2 list-disc space-y-1 pl-9 text-sm leading-relaxed text-muted-foreground">
          <li>Luhn says the number is well-formed, not that an account exists.</li>
          <li>
            Issuer comes from public prefix ranges only; a BIN bank database needs a server and this tool
            stays on-device.
          </li>
          <li>Never type a real card into a page you do not trust.</li>
        </ul>
      </div>

      <PrivacyStrip detail="The number you type never leaves this tab: the Luhn sum, the prefix match and the expiry check all run in the page. No network calls, nothing stored between visits, and the network log stays empty." />
    </div>
  )
}
