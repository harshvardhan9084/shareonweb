'use client'

// Base Converter — number base arithmetic, not text encoding. One value in
// any base from 2 to 36, live outputs to the everyday bases (2, 8, 10, 16)
// plus any target base, with the digit validation named exactly.
//
// Math doctrine: integers convert through BigInt, so values far past
// Number.MAX_SAFE_INTEGER stay exact. Fractional parts convert digit by
// digit under an exact numerator/denominator scheme; if a fraction does not
// terminate within the 32-digit budget the output says so instead of
// printing a silent rounding (0.1 has no finite binary form, and a converter
// that hides that is lying). Two's complement is opt-in: pick a width and
// the negative value is shown the way hardware stores it.
//
// Hydration doctrine: the SSR render shows the idle default value (255,
// decimal) and the first client render matches it byte for byte.

import { useMemo, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const MAX_FRAC_DIGITS = 32

const BASE_PRESETS = [
  { base: 2, label: 'Binary (2)' },
  { base: 8, label: 'Octal (8)' },
  { base: 10, label: 'Decimal (10)' },
  { base: 16, label: 'Hexadecimal (16)' },
] as const

const WIDTH_PRESETS = [8, 16, 32, 64] as const

function digitValue(ch: string): number {
  return DIGITS.indexOf(ch)
}

/** Parse a value string in a base into exact BigInt parts: sign, integer
 *  numerator over 1, fraction numerator over base^fracLen. Throws with the
 *  offending digit named when validation fails. */
function parseValue(raw: string, base: number): { negative: boolean; intPart: bigint; fracNum: bigint; fracDen: bigint } {
  let s = raw.trim().toLowerCase().replace(/[\s_]/g, '')
  if (!s) throw new Error('Type a value to convert.')
  // Prefixes are accepted and reported as what they are: 0x hex, 0b binary,
  // 0o octal. They are optional; the base selector decides.
  if (/^-?0x[0-9a-f]+$/.test(s) && base === 16) s = s.replace('0x', '')
  else if (/^-?0b[01]+$/.test(s) && base === 2) s = s.replace('0b', '')
  else if (/^-?0o[0-7]+$/.test(s) && base === 8) s = s.replace('0o', '')
  const negative = s.startsWith('-')
  if (s.startsWith('+') || s.startsWith('-')) s = s.slice(1)
  if (!s) throw new Error('Type a value to convert.')
  const [intRaw = '', fracRaw = ''] = s.split('.')
  if (fracRaw.length > 0 && fracRaw.includes('.')) throw new Error('More than one decimal point.')
  for (const ch of intRaw + fracRaw) {
    const v = digitValue(ch)
    if (v < 0 || v >= base) {
      throw new Error(`"${ch}" is not a digit in base ${base}.`)
    }
  }
  if (!intRaw && !fracRaw) throw new Error('Type a value to convert.')
  let intPart = 0n
  for (const ch of intRaw) intPart = intPart * BigInt(base) + BigInt(digitValue(ch))
  let fracNum = 0n
  for (const ch of fracRaw) fracNum = fracNum * BigInt(base) + BigInt(digitValue(ch))
  const fracDen = BigInt(base) ** BigInt(fracRaw.length)
  return { negative, intPart, fracNum, fracDen }
}

/** BigInt integer to a string in the given base (2-36). */
function toBaseString(n: bigint, base: number): string {
  if (n === 0n) return '0'
  const b = BigInt(base)
  let out = ''
  let v = n
  while (v > 0n) {
    out = DIGITS[Number(v % b)] + out
    v /= b
  }
  return out
}

/** Fraction (fracNum / fracDen, both exact BigInts) to digits in the target
 *  base. Returns the digits plus whether it terminated on its own. */
function fractionToBase(fracNum: bigint, fracDen: bigint, base: number): { digits: string; terminated: boolean } {
  const b = BigInt(base)
  let num = fracNum
  let digits = ''
  let terminated = false
  for (let i = 0; i < MAX_FRAC_DIGITS; i++) {
    num *= b
    const d = num / fracDen
    digits += DIGITS[Number(d)]
    num %= fracDen
    if (num === 0n) {
      terminated = true
      break
    }
  }
  return { digits, terminated }
}

/** Two's complement of a negative value at a fixed width. */
function twosComplement(value: bigint, widthBits: number): bigint | null {
  const mod = 1n << BigInt(widthBits)
  if (value < 0n && -value * 2n <= mod) return mod + value
  if (value >= 0n && value * 2n < mod) return value
  return null
}

function group(s: string, size: number): string {
  if (!s) return s
  // The sign comes off first: \B matches at string start before a non-word
  // character, which would glue a space after a leading minus.
  const sign = /^([-+]?)/.exec(s)?.[1] ?? ''
  const body = s.slice(sign.length)
  const [int, frac] = body.split('.')
  const gi = int.replace(new RegExp(`\\B(?=(.{${size}})+(?!.))`, 'g'), ' ')
  const grouped = frac !== undefined ? `${gi}.${frac.replace(new RegExp(`(.{${size}})`, 'g'), '$1 ').trim()}` : gi
  return sign + grouped
}

function OutputRow({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    copyWithFeedback(value).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }
  return (
    <div className="flex items-start gap-2">
      <span className="w-28 shrink-0 pt-2 text-[13px] text-muted-foreground">{label}</span>
      <p
        className={cn(
          'min-w-0 flex-1 rounded-lg border bg-muted/40 px-3 py-2 text-[13.5px] leading-relaxed break-all',
          mono && 'font-mono',
        )}
      >
        {value}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-11 sm:h-9 shrink-0"
        onClick={copy}
        aria-label={`Copy the ${label} value`}
      >
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      </Button>
    </div>
  )
}

export function BaseConverterTool() {
  const [raw, setRaw] = useState('255')
  const [fromBase, setFromBase] = useState(10)
  const [targetBase, setTargetBase] = useState(12)
  const [grouping, setGrouping] = useState(true)
  const [twos, setTwos] = useState(false)
  const [width, setWidth] = useState<number>(32)

  const parsed = useMemo(() => {
    try {
      return { ok: parseValue(raw, fromBase) as { negative: boolean; intPart: bigint; fracNum: bigint; fracDen: bigint }, error: null as string | null }
    } catch (e) {
      return { ok: null, error: e instanceof Error ? e.message : 'Could not parse that value.' }
    }
  }, [raw, fromBase])

  const outputs = useMemo(() => {
    if (!parsed.ok) return null
    const { negative, intPart, fracNum, fracDen } = parsed.ok
    const hasFrac = fracNum !== 0n
    const render = (base: number) => {
      // intPart is parsed as an absolute value; the sign is prefixed here.
      const intStr = toBaseString(intPart, base)
      const neg = negative && (intPart !== 0n || hasFrac) ? '-' : ''
      if (!hasFrac) return { text: neg + intStr, repeating: false }
      const { digits, terminated } = fractionToBase(fracNum, fracDen, base)
      const trimmed = digits.replace(/0+$/, terminated ? '' : '')
      return {
        text: `${neg}${intStr}.${trimmed}${terminated ? '' : '…'}`,
        repeating: !terminated,
      }
    }
    const everyday = [2, 8, 10, 16].map((base) => ({ base, ...render(base) }))
    const custom = targetBase !== 2 && targetBase !== 8 && targetBase !== 10 && targetBase !== 16
      ? [{ base: targetBase, ...render(targetBase) }]
      : []
    return { everyday, custom }
  }, [parsed, targetBase])

  const twosView = useMemo(() => {
    if (!twos || !parsed.ok) return null
    if (parsed.ok.fracNum !== 0n) {
      return { fits: false as const, reason: 'fraction' as const }
    }
    const m = twosComplement(parsed.ok.negative ? -parsed.ok.intPart : parsed.ok.intPart, width)
    if (m === null) {
      return { fits: false as const, reason: 'width' as const }
    }
    return {
      fits: true as const,
      width,
      binary: toBaseString(m, 2).padStart(width, '0'),
      hex: toBaseString(m, 16).padStart(Math.ceil(width / 4), '0'),
    }
  }, [twos, parsed, width])

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="space-y-1.5">
            <Label htmlFor="bc-value">Value</Label>
            <Input
              id="bc-value"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              className="font-mono"
              placeholder="e.g. 255, ff, 1010, -42, 0.1"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bc-from">From base</Label>
            <select
              id="bc-from"
              value={fromBase}
              onChange={(e) => setFromBase(Number(e.target.value))}
              className="h-9 rounded-lg border bg-card px-3 text-sm"
            >
              {Array.from({ length: 35 }, (_, i) => i + 2).map((b) => (
                <option key={b} value={b}>
                  Base {b}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {BASE_PRESETS.map((p) => (
            <Button
              key={p.base}
              type="button"
              size="sm"
              variant={fromBase === p.base ? 'default' : 'outline'}
              className="h-11 sm:h-9"
              onClick={() => setFromBase(p.base)}
            >
              {p.label}
            </Button>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Valid digits in base {fromBase}:{' '}
          <span className="font-mono">{DIGITS.slice(0, fromBase).split('').join(' ')}</span>. The prefixes 0x, 0b and
          0o are read when the base matches.
        </p>
        {parsed.error && (
          <p role="alert" className="text-[13px] font-medium text-destructive">
            {parsed.error}
          </p>
        )}
      </div>

      {outputs && (
        <div className="space-y-3">
          <OutputRow label="Binary (2)" value={grouping ? group(outputs.everyday[0].text, 4) : outputs.everyday[0].text} />
          <OutputRow label="Octal (8)" value={grouping ? group(outputs.everyday[1].text, 3) : outputs.everyday[1].text} />
          <OutputRow label="Decimal (10)" value={outputs.everyday[2].text} mono={false} />
          <OutputRow label="Hex (16)" value={grouping ? group(outputs.everyday[3].text, 4) : outputs.everyday[3].text} />
          <div className="grid items-end gap-3 sm:grid-cols-[auto_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor="bc-target">Custom target base</Label>
              <select
                id="bc-target"
                value={targetBase}
                onChange={(e) => setTargetBase(Number(e.target.value))}
                className="h-9 rounded-lg border bg-card px-3 text-sm"
              >
                {Array.from({ length: 35 }, (_, i) => i + 2).map((b) => (
                  <option key={b} value={b}>
                    Base {b}
                  </option>
                ))}
              </select>
            </div>
            {outputs.custom.length > 0 && (
              <OutputRow label={`Base ${targetBase}`} value={grouping && targetBase !== 10 ? group(outputs.custom[0].text, 4) : outputs.custom[0].text} />
            )}
          </div>
          {outputs.everyday.some((o) => o.repeating) && (
            <p className="rounded-lg border bg-muted/30 px-3 py-2 text-[13px] leading-relaxed text-muted-foreground">
              The fraction does not terminate within {MAX_FRAC_DIGITS} digits in at least one base, so the output ends
              with … instead of a rounding a converter would hide. Fractions such as 0.1 have no finite binary form.
            </p>
          )}
        </div>
      )}

      <div className="space-y-3 rounded-xl border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Switch id="bc-twos" checked={twos} onCheckedChange={setTwos} />
            <Label htmlFor="bc-twos">Two&rsquo;s complement view</Label>
          </div>
          <div className="flex flex-wrap gap-2">
            {WIDTH_PRESETS.map((w) => (
              <Button
                key={w}
                type="button"
                size="sm"
                variant={width === w ? 'default' : 'outline'}
                className="h-11 sm:h-9"
                onClick={() => setWidth(w)}
                disabled={!twos}
              >
                {w}-bit
              </Button>
            ))}
          </div>
        </div>
        {twos && twosView && (
          twosView.fits ? (
            <div className="space-y-3">
              <OutputRow label={`${twosView.width}-bit hex`} value={group(twosView.hex, 4)} />
              <OutputRow label={`${twosView.width}-bit binary`} value={group(twosView.binary, 4)} />
            </div>
          ) : twosView.reason === 'fraction' ? (
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              Two&rsquo;s complement is an integer view; the fraction part has no complement form. Drop the decimal
              point or read the integer part alone.
            </p>
          ) : (
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              The magnitude does not fit a signed {width}-bit integer ({width / 2 - 1}-bit magnitude plus sign), so
              there is no two&rsquo;s complement form at this width. Pick a wider one.
            </p>
          )
        )}
        {twos && !parsed.ok && (
          <p className="text-[13px] leading-relaxed text-muted-foreground">Fix the value above to see the complement.</p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { label: '255', base: 10 },
            { label: 'ff', base: 16 },
            { label: '1010', base: 2 },
            { label: '-42', base: 10 },
            { label: '0.1', base: 10 },
          ].map((s) => (
            <Button
              key={s.label}
              type="button"
              size="sm"
              variant="outline"
              className="h-11 sm:h-9 font-mono"
              onClick={() => {
                setRaw(s.label)
                setFromBase(s.base)
              }}
            >
              {s.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Switch id="bc-group" checked={grouping} onCheckedChange={setGrouping} />
          <Label htmlFor="bc-group">Group digits</Label>
        </div>
      </div>

      <PrivacyStrip detail="Pure arithmetic in this tab: the value you type is read, converted, and shown. Nothing is stored and nothing is sent." />
    </div>
  )
}
