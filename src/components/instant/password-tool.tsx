'use client'

// Password Generator — cryptographic randomness from the browser (never
// Math.random), password + memorable passphrase modes, live strength.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Copy, KeyRound, RefreshCw, Wand2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { PrivacyStrip } from '@/components/instant/instant-kit'

type Mode = 'password' | 'passphrase'

// A compact, dependency-free word list (short, common, unambiguous words).
const WORDS = [
  'able', 'acorn', 'agile', 'apple', 'arrow', 'aspen', 'atlas', 'aurora', 'autumn', 'avenue',
  'awning', 'bacon', 'badge', 'bagel', 'baker', 'balsa', 'bamboo', 'banjo', 'barge', 'basil',
  'beach', 'beacon', 'beetle', 'bell', 'berry', 'birch', 'bison', 'bitter', 'blade', 'blanket',
  'blaze', 'bloom', 'blossom', 'board', 'bolt', 'border', 'bottle', 'boulder', 'bounce', 'branch',
  'brave', 'bread', 'breeze', 'bridge', 'bright', 'brook', 'brush', 'bubble', 'bucket', 'buffalo',
  'bugle', 'bundle', 'bunker', 'burnt', 'bushel', 'butter', 'button', 'cabin', 'cable', 'cactus',
  'camera', 'campus', 'canal', 'candle', 'canoe', 'canvas', 'canyon', 'cargo', 'carpet', 'carrot',
  'castle', 'cattle', 'cavern', 'cedar', 'cello', 'chalk', 'cherry', 'chess', 'chimney', 'cider',
  'cinder', 'citrus', 'clover', 'cluster', 'coach', 'cobalt', 'cocoa', 'comet', 'compass', 'copper',
  'coral', 'cotton', 'cove', 'crayon', 'cream', 'crisp', 'crown', 'crumb', 'crystal', 'cube',
  'cumin', 'curly', 'custard', 'cypress', 'dagger', 'dahlia', 'daisy', 'dandy', 'dawn', 'delta',
  'denim', 'desert', 'diamond', 'dinner', 'dolphin', 'domino', 'donkey', 'donut', 'dragon', 'dream',
  'driftwood', 'driver', 'drum', 'duckling', 'dune', 'dusk', 'eagle', 'earl', 'echo', 'eclipse',
  'edges', 'elbow', 'elder', 'electric', 'elephant', 'elk', 'ember', 'emerald', 'engine', 'envoy',
  'escape', 'essay', 'estate', 'ethanol', 'evening', 'event', 'exit', 'fable', 'fabric', 'falcon',
  'fantasy', 'farm', 'fathom', 'feather', 'fern', 'ferry', 'fiber', 'fiddle', 'fig', 'filter',
  'finch', 'finger', 'fjord', 'flamingo', 'flannel', 'flask', 'fleet', 'flint', 'flora', 'flower',
  'fluent', 'forest', 'forge', 'fortune', 'fossil', 'fountain', 'fox', 'freedom', 'fresh', 'friend',
]

// Character-class pools. The *_SAFE strings are the shipped look-alike-free
// subsets used when "Avoid look-alikes" is ON (lowercase drops l and o,
// uppercase drops I and O, digits drop 0 and 1); the *_FULL alphabets are
// used when the toggle is OFF. The old code had only the SAFE strings and
// "filtered" them — a no-op — so switching the toggle off never widened the
// pool and the switch did nothing.
const LOWER_SAFE = 'abcdefghijkmnpqrstuvwxyz'
const UPPER_SAFE = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS_SAFE = '23456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/'
const LOWER_FULL = 'abcdefghijklmnopqrstuvwxyz'
const UPPER_FULL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const DIGITS_FULL = '0123456789'

/** The pool for one character class: the shipped look-alike-free subset when
 *  the toggle is on, the full alphabet when it is off. */
function classPool(safe: string, full: string, noAmbiguous: boolean): string {
  return noAmbiguous ? safe : full
}

function secureRandomInt(max: number): number {
  // Rejection sampling over crypto.getRandomValues — uniform, no modulo bias.
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  let v = 0
  do {
    crypto.getRandomValues(buf)
    v = buf[0]
  } while (v >= limit)
  return v % max
}

function pickChar(pool: string): string {
  return pool[secureRandomInt(pool.length)]
}

export function generatePassword(length: number, opts: { upper: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean }): string {
  const pools: string[] = [classPool(LOWER_SAFE, LOWER_FULL, opts.noAmbiguous)]
  if (opts.upper) pools.push(classPool(UPPER_SAFE, UPPER_FULL, opts.noAmbiguous))
  if (opts.digits) pools.push(classPool(DIGITS_SAFE, DIGITS_FULL, opts.noAmbiguous))
  if (opts.symbols) pools.push(SYMBOLS)
  const all = pools.join('')

  // Guarantee one char from every enabled pool, then fill from the combined pool.
  const chars: string[] = pools.map((p) => pickChar(p))
  while (chars.length < length) chars.push(pickChar(all))
  // Fisher–Yates with crypto randomness.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.slice(0, length).join('')
}

function generatePassphrase(words: number, separator: string, addNumber: boolean, capitalize: boolean): string {
  const parts: string[] = []
  for (let i = 0; i < words; i++) {
    const w = WORDS[secureRandomInt(WORDS.length)]
    parts.push(capitalize ? w[0].toUpperCase() + w.slice(1) : w)
  }
  if (addNumber) parts.splice(secureRandomInt(parts.length + 1), 0, String(secureRandomInt(90) + 10))
  return parts.join(separator)
}

/** Rough entropy in bits — honest and explainable, not a fake score. Built
 *  from the SAME pool strings the generator draws from (log2 of their real
 *  lengths), so the displayed number always matches what was produced. The
 *  passphrase bonus accounts for the actual number insert: log2 of the 90
 *  two-digit numbers × log2 of the (words+1) insertion slots. */
function entropyBits(mode: Mode, length: number, words: number, opts: { upper: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean; addNumber: boolean }): number {
  if (mode === 'passphrase') {
    const wordBits = words * Math.log2(WORDS.length)
    const numberBits = opts.addNumber ? Math.log2(90) + Math.log2(words + 1) : 0
    return Math.round(wordBits + numberBits)
  }
  const pools = [classPool(LOWER_SAFE, LOWER_FULL, opts.noAmbiguous)]
  if (opts.upper) pools.push(classPool(UPPER_SAFE, UPPER_FULL, opts.noAmbiguous))
  if (opts.digits) pools.push(classPool(DIGITS_SAFE, DIGITS_FULL, opts.noAmbiguous))
  if (opts.symbols) pools.push(SYMBOLS)
  const pool = pools.join('')
  return Math.round(length * Math.log2(pool.length))
}

function strengthLabel(bits: number): { label: string; className: string; width: number } {
  if (bits >= 100) return { label: 'Excellent', className: 'bg-primary', width: 100 }
  if (bits >= 75) return { label: 'Strong', className: 'bg-primary', width: 80 }
  if (bits >= 55) return { label: 'Decent', className: 'bg-warning', width: 60 }
  return { label: 'Weak', className: 'bg-destructive', width: 35 }
}

interface Options {
  mode: Mode
  length: number
  upper: boolean
  digits: boolean
  symbols: boolean
  noAmbiguous: boolean
  wordCount: number
  separator: string
  addNumber: boolean
  capitalize: boolean
  bulk: number
}

const DEFAULT_OPTIONS: Options = {
  mode: 'password',
  length: 18,
  upper: true,
  digits: true,
  symbols: true,
  noAmbiguous: true,
  wordCount: 4,
  separator: '-',
  addNumber: true,
  capitalize: true,
  bulk: 1,
}

// ------------------------------------------------------------------ handoff --
// The strength checker can suggest a stronger password: it writes one here and
// opens this tool. Everything stays on this device (sessionStorage), nothing
// touches the network.

/** SessionStorage contract for the strength-checker → generator handoff:
 *  key `sow-pw-handoff`, JSON `{ value: string, at: number }`. */
export const PW_HANDOFF_KEY = 'sow-pw-handoff'

/** Read and clear the handoff written by the password strength checker.
 *  Returns the suggested password, or null when absent or malformed; the
 *  key is cleared as soon as it is consumed so it never resurfaces. */
export function takePwHandoff(): string | null {
  if (typeof window === 'undefined') return null
  let raw: string | null = null
  try {
    raw = window.sessionStorage.getItem(PW_HANDOFF_KEY)
    if (raw !== null) window.sessionStorage.removeItem(PW_HANDOFF_KEY)
  } catch {
    return null // storage unavailable — no handoff
  }
  if (raw === null) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      'value' in parsed &&
      typeof parsed.value === 'string' &&
      parsed.value.length > 0 &&
      parsed.value.length <= 200
    ) {
      return parsed.value
    }
    return null // wrong shape — key already cleared above
  } catch {
    return null // malformed JSON — key already cleared above
  }
}

function buildPasswords(o: Options): string[] {
  const count = Math.min(10, Math.max(1, o.bulk))
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    out.push(
      o.mode === 'password'
        ? generatePassword(o.length, { upper: o.upper, digits: o.digits, symbols: o.symbols, noAmbiguous: o.noAmbiguous })
        : generatePassphrase(o.wordCount, o.separator, o.addNumber, o.capitalize),
    )
  }
  return out
}

export function PasswordTool() {
  // All options live in one object so every change can regenerate
  // synchronously (event-driven). Generation itself is deferred to the
  // client after mount: randomness during SSR would hydrate differently
  // and tear the tree down.
  const [opts, setOpts] = useState<Options>(DEFAULT_OPTIONS)
  const [passwords, setPasswords] = useState<string[]>([])
  const [copied, setCopied] = useState<number | null>(null)
  const [suggested, setSuggested] = useState<string | null>(null)
  const [copiedHandoff, setCopiedHandoff] = useState(false)

  const patch = useCallback((p: Partial<Options>) => {
    setOpts((prev) => {
      const next = { ...prev, ...p }
      setPasswords(buildPasswords(next))
      return next
    })
  }, [])

  const regenerate = useCallback(() => {
    setPasswords(buildPasswords(opts))
  }, [opts])

  // First client paint fills the list — the page's purpose is visible
  // immediately, without any server/client mismatch. The same deferred pass
  // consumes the strength-checker handoff (read-once: the key is cleared).
  useEffect(() => {
    const handed = takePwHandoff()
    const t = setTimeout(() => {
      setPasswords(buildPasswords(opts))
      if (handed) setSuggested(handed)
    }, 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only first paint: option changes regenerate event-driven via patch(); adding opts would re-roll every password on each option change
  }, [])

  const bits = useMemo(
    () => entropyBits(opts.mode, opts.length, opts.wordCount, { upper: opts.upper, digits: opts.digits, symbols: opts.symbols, noAmbiguous: opts.noAmbiguous, addNumber: opts.addNumber }),
    [opts],
  )
  const strength = strengthLabel(bits)

  function copy(value: string, index: number) {
    void navigator.clipboard?.writeText(value).then(() => {
      setCopied(index)
      setTimeout(() => setCopied(null), 1600)
    }).catch(() => toast.error('Copy failed; select the text and copy manually.'))
  }

  function copySuggested() {
    if (!suggested) return
    void navigator.clipboard?.writeText(suggested).then(() => {
      setCopiedHandoff(true)
      setTimeout(() => setCopiedHandoff(false), 1600)
    }).catch(() => toast.error('Copy failed; select the text and copy manually.'))
  }

  function useSuggested() {
    if (!suggested) return
    setPasswords([suggested])
    setSuggested(null)
  }

  return (
    <div>
      {suggested && (
        <div data-testid="pw-handoff-card" className="mb-4 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Wand2 className="size-4 text-primary" aria-hidden="true" />
              Suggested by the strength checker
            </p>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={copySuggested} aria-label="Copy suggested password">
                {copiedHandoff ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                <span className="sr-only">Copy</span>
              </Button>
              <Button size="sm" variant="outline" onClick={useSuggested}>Use it</Button>
              <Button size="sm" variant="ghost" onClick={() => setSuggested(null)} aria-label="Dismiss the suggestion">
                <X className="size-4" aria-hidden="true" />
                <span className="sr-only">Dismiss</span>
              </Button>
            </div>
          </div>
          <code className="mt-2 block min-w-0 truncate font-mono text-sm" aria-label="Suggested password">
            {suggested}
          </code>
        </div>
      )}

      <div className="mb-4 flex gap-1.5 rounded-full border bg-muted/40 p-1 w-fit" role="group" aria-label="Generator mode">
        {(['password', 'passphrase'] as Mode[]).map((m) => (
          <button
            key={m}
            aria-pressed={opts.mode === m}
            onClick={() => patch({ mode: m })}
            className={
              opts.mode === m
                ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
            }
          >
            {m === 'password' ? 'Password' : 'Passphrase'}
          </button>
        ))}
      </div>

      {/* results — the primary content, immediately visible */}
      {passwords.length === 0 ? (
        <div className="space-y-2" aria-hidden="true">
          <div className="h-11 animate-pulse rounded-xl border bg-muted/40" />
          <div className="h-11 animate-pulse rounded-xl border bg-muted/40" />
        </div>
      ) : (
        <ul role="status" className="space-y-2">
          {passwords.map((pw, i) => (
            <li key={`${pw}-${i}`} className="flex items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
              <code className="min-w-0 flex-1 truncate font-mono text-sm" aria-label={`Generated password ${i + 1}`}>
                {pw}
              </code>
              <Button size="sm" variant="ghost" onClick={() => copy(pw, i)}>
                {copied === i ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                <span className="sr-only">Copy password</span>
              </Button>
            </li>
          ))}
        </ul>
      )}

      {/* strength */}
      {passwords[0] && (
        <div className="mt-3 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Strength</span>
            <span className="text-muted-foreground">{bits} bits of entropy: {strength.label}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div className={`h-full w-full origin-left rounded-full transition-transform motion-reduce:transition-none ${strength.className}`} style={{ transform: `scaleX(${Math.min(1, strength.width / 100)})` }} />
          </div>
        </div>
      )}

      {/* options */}
      <div className="mt-4 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-medium">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            {opts.mode === 'password' ? 'Password options' : 'Passphrase options'}
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={regenerate}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> Regenerate
            </Button>
            <div className="flex items-center gap-1">
              <Input
                type="number"
                min={1}
                max={10}
                value={opts.bulk}
                onChange={(e) => patch({ bulk: Math.min(10, Math.max(1, Number(e.target.value) || 1)) })}
                aria-label="How many to generate"
                className="h-9 w-16"
              />
              <span className="text-xs text-muted-foreground">at once</span>
            </div>
          </div>
        </div>

        {opts.mode === 'password' ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="pw-length">Length: {opts.length} characters</Label>
              <Slider id="pw-length" min={8} max={64} step={1} value={[opts.length]} onValueChange={([v]) => patch({ length: v })} className="mt-2" />
            </div>
            <span className="flex items-center gap-2">
              <Switch id="pw-upper" checked={opts.upper} onCheckedChange={(v) => patch({ upper: v })} />
              <Label htmlFor="pw-upper">Capital letters</Label>
            </span>
            <span className="flex items-center gap-2">
              <Switch id="pw-digits" checked={opts.digits} onCheckedChange={(v) => patch({ digits: v })} />
              <Label htmlFor="pw-digits">Digits</Label>
            </span>
            <span className="flex items-center gap-2">
              <Switch id="pw-symbols" checked={opts.symbols} onCheckedChange={(v) => patch({ symbols: v })} />
              <Label htmlFor="pw-symbols">Symbols</Label>
            </span>
            <span className="flex items-center gap-2">
              <Switch id="pw-ambig" checked={opts.noAmbiguous} onCheckedChange={(v) => patch({ noAmbiguous: v })} />
              <Label htmlFor="pw-ambig">Avoid look-alikes (l/1, O/0)</Label>
            </span>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="pp-words">Words: {opts.wordCount}</Label>
              <Slider id="pp-words" min={3} max={8} step={1} value={[opts.wordCount]} onValueChange={([v]) => patch({ wordCount: v })} className="mt-2" />
            </div>
            <div>
              <Label htmlFor="pp-sep">Separator</Label>
              <Input id="pp-sep" value={opts.separator} maxLength={3} onChange={(e) => patch({ separator: e.target.value })} className="mt-2 w-24" />
            </div>
            <span className="flex items-center gap-2">
              <Switch id="pp-num" checked={opts.addNumber} onCheckedChange={(v) => patch({ addNumber: v })} />
              <Label htmlFor="pp-num">Add a number</Label>
            </span>
            <span className="flex items-center gap-2">
              <Switch id="pp-cap" checked={opts.capitalize} onCheckedChange={(v) => patch({ capitalize: v })} />
              <Label htmlFor="pp-cap">Capitalize words</Label>
            </span>
          </div>
        )}
      </div>

      <PrivacyStrip detail="Every password comes from crypto.getRandomValues in this browser. Generated locally, never transmitted, never stored." />
    </div>
  )
}
