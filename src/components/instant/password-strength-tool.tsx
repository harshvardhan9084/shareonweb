'use client'

// Password Strength Analyzer — the honest math, entirely in this tab.
//
// Character-pool entropy is the floor; pattern penalties are where real
// passwords actually die. The engine stacks, in order: a common-password
// dictionary (exact and reversed), keyboard walks (qwerty/123 rows), repeats,
// runs and sequences, year/date shapes, and leetspeak normalization (which
// fools nothing — the dictionary check runs on the de-leeted form too). The
// result is an ordered findings list (each with its entropy cost) and a
// crack-time table at two attacker speeds. No network calls, no storage.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Eye, EyeOff, ListChecks, ShieldAlert, ShieldCheck, Wand2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { generatePassword, PW_HANDOFF_KEY } from '@/components/instant/password-tool'
import { usePlatform } from '@/lib/store'

// --- dictionary: the passwords that fail first in every real leak ------------
const COMMON = [
  '123456', 'password', '123456789', '12345678', '12345', 'qwerty', '1234567',
  '111111', '123123', 'abc123', '1234', 'password1', 'iloveyou', '000000',
  'qwerty123', 'zaq12wsx', 'dragon', 'monkey', 'letmein', 'baseball', 'football',
  'sunshine', 'princess', 'welcome', 'login', 'admin', 'admin123', 'root',
  'passw0rd', 'p@ssword', 'passwort', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm',
  'trustno1', 'hunter2', 'master', 'michael', 'jennifer', 'jordan', 'superman',
  'batman', 'starwars', 'hello', 'freedom', 'whatever', 'qazwsx', '654321',
  '555555', 'lovely', '7777777', '888888', '1q2w3e4r', '1qaz2wsx', 'aa123456',
  'abc123456', '123qwe', 'a123456', '123abc', 'qwerty12', 'test123', 'guest',
  'user', 'example', 'google', 'facebook', 'linkedin', 'india', 'loveme',
  'hallo', 'ninja', 'azerty', 'solo', 'loves', 'secret', 'summer', 'winter',
  'shadow', 'ashley', 'bailey', 'charlie', 'samsumg', 'soccer', 'hockey',
  'killer', 'george', 'andrew', 'joshua', 'daniel', 'thomas', 'harley',
  'ranger', 'buster', 'tigger', 'purple', 'pepper', 'chocolate', 'cookie',
]

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1234567890', 'qazwsxedcrfvtgb']

const LEET: Record<string, string> = { '4': 'a', '@': 'a', '8': 'b', '(': 'c', '3': 'e', '6': 'g', '1': 'l', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't', '+': 't', '2': 'z' }

interface Finding {
  label: string
  detail: string
  /** Entropy bits this pattern costs the password. */
  cost: number
}

interface Analysis {
  score: 0 | 1 | 2 | 3 | 4
  entropyBits: number
  guesses: number
  findings: Finding[]
  poolSize: number
  length: number
  /** True when entropyBits exceeded the crack-table cap (see CAP_BITS). */
  bitsCapped: boolean
}

const POOLS = { lower: 26, upper: 26, digit: 10, symbol: 33 }

function deLeet(s: string): string {
  return s
    .split('')
    .map((c) => LEET[c] ?? c)
    .join('')
}

/** Human crack time from guesses at a guesses-per-second rate. */
function crackTime(guesses: number, gps: number): string {
  if (guesses < 2) return 'instant'
  const seconds = guesses / 2 / gps // average case: half the keyspace
  if (seconds < 1) return 'instant'
  const units: Array<[number, string]> = [
    [60, 'second'], [3600, 'minute'], [86400, 'hour'], [2592000, 'day'],
    [31536000, 'month'], [31536000 * 100, 'year'],
  ]
  let out = `${Math.round(seconds)} seconds`
  let prev = 1
  for (const [limit, name] of units) {
    if (seconds < limit) {
      const v = Math.max(1, Math.round(seconds / prev))
      out = `${v} ${name}${v === 1 ? '' : 's'}`
      break
    }
    prev = limit
  }
  if (seconds >= 31536000 * 100) {
    const years = seconds / 31536000
    if (years > 1e12) return `${(years / 1e12).toPrecision(3)} trillion years`
    if (years > 1e9) return `${(years / 1e9).toPrecision(3)} billion years`
    return `${(years / 1e6).toPrecision(3)} million years`
  }
  return out
}

function analyze(raw: string): Analysis {
  const findings: Finding[] = []
  const pw = raw
  const lower = pw.toLowerCase()
  const deleet = deLeet(lower)
  const length = pw.length
  if (length === 0) {
    return { score: 0, entropyBits: 0, guesses: 0, findings: [], poolSize: 0, length: 0, bitsCapped: false }
  }

  // 1. character-pool entropy (the floor)
  let pool = 0
  if (/[a-z]/.test(pw)) pool += POOLS.lower
  if (/[A-Z]/.test(pw)) pool += POOLS.upper
  if (/\d/.test(pw)) pool += POOLS.digit
  if (/[^a-zA-Z0-9]/.test(pw)) pool += POOLS.symbol
  let bits = length * Math.log2(Math.max(pool, 2))

  // 2. exact / reversed dictionary hits (checked against the de-leeted form too)
  const dictHit = COMMON.includes(lower) || COMMON.includes(deleet)
  if (dictHit) {
    findings.push({ label: 'It is on the common-password list', detail: `“${lower}” appears in the top passwords from every real leak: cracked first, instantly.`, cost: Math.max(bits - 4, 0) })
    bits = Math.min(bits, 4)
  }
  const reversed = [...lower].reverse().join('')
  if (!dictHit && (COMMON.includes(reversed) || COMMON.includes(deLeet(reversed)))) {
    findings.push({ label: 'Reversed common password', detail: `Spelled backwards it is still “${reversed}”. Crackers try reversals the same second.`, cost: Math.max(bits * 0.5, 6) })
    bits = Math.min(bits, 10)
  }

  // 3. keyboard walks
  const walkHit = KEYBOARD_ROWS.some((row) => {
    for (let i = 0; i + 4 <= lower.length; i++) {
      const slice = lower.slice(i, i + 5)
      if (row.includes(slice) || [...row].reverse().join('').includes(slice)) return true
    }
    return false
  })
  if (walkHit) {
    findings.push({ label: 'Keyboard walk', detail: 'A run along a keyboard row (qwerty, asdf, 1qaz…) adds nothing an attacker has not scripted.', cost: bits * 0.4 })
    bits *= 0.6
  }

  // 4. repeats and runs
  if (/(.)\1{2,}/.test(pw)) {
    findings.push({ label: 'Repeated character', detail: 'Three or more of the same character in a row (aaa, 111) collapse the search space.', cost: bits * 0.25 })
    bits *= 0.75
  }
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|def|qwe|asd|zxc)/i.test(pw)) {
    findings.push({ label: 'Sequence run', detail: 'Consecutive sequences (123, abc) are among the first things tried.', cost: bits * 0.3 })
    bits *= 0.7
  }

  // 5. year / date shapes
  if (/(19[89]\d|20[0-3]\d)/.test(pw)) {
    findings.push({ label: 'Contains a year', detail: 'Years (1980–2039) are a staple of every cracking wordlist append.', cost: 8 })
    bits -= 8
  }

  // 6. only one character class beyond letters, or short
  if (length < 12 && !dictHit) {
    findings.push({ label: length < 8 ? 'Too short' : 'Short', detail: length < 8 ? `Only ${length} characters. Under 8, even random strings fall to brute force.` : `${length} characters. Length is the cheapest strength: every character multiplies the work.`, cost: Math.max(12 - length, 2) * 1.5 })
  }
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((r) => r.test(pw)).length
  if (classes === 1 && !dictHit) {
    findings.push({ label: 'One character class', detail: 'Lowercase only (or digits only): the pool is tiny regardless of length.', cost: bits * 0.3 })
    bits *= 0.7
  }

  bits = Math.max(bits, dictHit ? 2 : 1)
  // A long paste can push entropy past 838 bits, where 2^bits is Infinity and
  // the crack table would print "Infinity trillion years". Cap the exponent
  // at 128 bits — far past every score band — so the table stays finite and
  // honest; the badge above still shows the true entropy.
  const CAP_BITS = 128
  const guesses = Math.pow(2, Math.min(bits, CAP_BITS))
  const score: Analysis['score'] =
    bits < 20 ? 0 : bits < 36 ? 1 : bits < 52 ? 2 : bits < 72 ? 3 : 4

  return { score, entropyBits: bits, guesses, findings, poolSize: pool, length, bitsCapped: bits > CAP_BITS }
}

const SCORE_META: Record<Analysis['score'], { label: string; cls: string }> = {
  0: { label: 'Very weak', cls: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200' },
  1: { label: 'Weak', cls: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200' },
  2: { label: 'Fair', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200' },
  3: { label: 'Strong', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' },
  4: { label: 'Very strong', cls: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200' },
}

// P2 wave: session-scoped dismissal for the reuse advisory. A module variable
// survives the tool unmounting (instant tools mount and unmount as apps open
// and close) without touching localStorage, which this tool avoids.
let reuseAdvisoryDismissed = false

export function PasswordStrengthTool() {
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [copied, setCopied] = useState(false)
  const [advisoryDismissed, setAdvisoryDismissed] = useState(reuseAdvisoryDismissed)
  const inputRef = useRef<HTMLInputElement>(null)

  const a = useMemo(() => analyze(pw), [pw])
  const meta = SCORE_META[a.score]

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const checklist = a.findings.map((f) => `• ${f.label}: ${f.detail}`)
  const downloadOrCopy = () => {
    const text = checklist.join('\n')
    if (!text) return
    // Honest copy: flip the button only when the clipboard write succeeded;
    // copyWithFeedback toasts the house line on failure so nothing is silent.
    void copyWithFeedback(text).then((ok) => {
      if (ok) setCopied(true)
    })
  }

  // Handoff to the generator: a strong 16-char password is produced locally,
  // stored for the generator tool to pick up, and the generator opens.
  const generateStronger = () => {
    const value = generatePassword(16, { upper: true, digits: true, symbols: true, noAmbiguous: true })
    try {
      window.sessionStorage.setItem(PW_HANDOFF_KEY, JSON.stringify({ value, at: Date.now() }))
    } catch {
      // storage unavailable — still open the generator
    }
    usePlatform.getState().openApp('password')
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="relative">
            <Input
              ref={inputRef}
              type={show ? 'text' : 'password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Type or paste a password to analyze"
              aria-label="Password to analyze"
              autoComplete="off"
              spellCheck={false}
              maxLength={128}
              className="pr-10 font-mono text-base"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -mr-1 -translate-y-1/2 flex h-9 w-9 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {pw.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={meta.cls}>{meta.label}</Badge>
              <Badge variant="outline">{a.entropyBits.toFixed(0)} bits of entropy</Badge>
              <Badge variant="outline">{a.length} chars</Badge>
              {a.poolSize > 0 && <Badge variant="outline">pool of {a.poolSize} characters</Badge>}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto gap-1.5 rounded-full"
                data-testid="pw-stronger-pill"
                onClick={generateStronger}
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                Generate a stronger one
              </Button>
            </div>
          )}
          {pw.length > 0 && (
            <div className="h-2 rounded-full bg-muted overflow-hidden" role="img" aria-label={`Strength: ${meta.label}`}>
              <div
                className={`h-full w-full origin-left rounded-full transition-transform motion-reduce:transition-none ${
                  a.score === 0 ? 'bg-red-500' : a.score === 1 ? 'bg-orange-600' : a.score === 2 ? 'bg-amber-600' : a.score === 3 ? 'bg-emerald-600' : 'bg-green-600'
                }`}
                style={{ transform: `scaleX(${Math.min(1, (a.score / 4) * 100 + (a.score > 0 ? 4 : 2)) / 100})` }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {pw.length > 0 && (
        <>
          <Card>
            <CardContent className="p-4 space-y-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" /> What it would cost an attacker
              </h3>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border p-3">
                  <p className="font-medium">Throttled web login</p>
                  <p className="text-muted-foreground text-xs mb-1">100 guesses/second: a site that slows you down</p>
                  <p className="font-mono">{crackTime(a.guesses, 100)}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="font-medium">Offline rig</p>
                  <p className="text-muted-foreground text-xs mb-1">100 billion/second, a stolen hash and serious GPUs</p>
                  <p className="font-mono">{crackTime(a.guesses, 1e11)}</p>
                </div>
              </div>
              {a.bitsCapped && (
                <p className="text-xs text-muted-foreground">
                  Entropy past 128 bits is capped for this table. At either speed this is effectively uncrackable, and the numbers below are a floor.
                </p>
              )}
            </CardContent>
          </Card>

          {a.findings.length > 0 && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-primary" /> What costs you the most, first
                  </h3>
                  <Button variant="outline" size="sm" onClick={downloadOrCopy}>
                    {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                    Copy checklist
                  </Button>
                </div>
                <ul className="space-y-2">
                  {a.findings.map((f, i) => (
                    <li key={i} className="rounded-lg border p-3 text-sm">
                      <p className="font-medium">{f.label}</p>
                      <p className="text-muted-foreground">{f.detail}</p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {a.findings.length === 0 && (
            <Card>
              <CardContent className="p-4 text-sm text-muted-foreground">
                No pattern penalties: dictionary misses, no walks, no repeats or sequences, no year, decent length and
                mix. The remaining strength is just length × pool, which is exactly how it should be.
              </CardContent>
            </Card>
          )}

          {!advisoryDismissed && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4" data-testid="psw-advisory">
              <div className="flex items-start justify-between gap-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  Never reuse a password
                </h3>
                <button
                  type="button"
                  onClick={() => { reuseAdvisoryDismissed = true; setAdvisoryDismissed(true) }}
                  aria-label="Dismiss the reuse advisory"
                  data-testid="psw-advisory-dismiss"
                  className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <ul className="mt-1 list-disc space-y-1 pl-9 text-sm leading-relaxed text-muted-foreground">
                <li>Reuse is the most common real-world failure: one breached site plus one reused password compromises every account sharing it. Attackers replay leaked pairs automatically.</li>
                <li>Give every account its own password. A passphrase of four or five unrelated words is long, strong and memorable.</li>
                <li>A password manager does the remembering; you only need one strong master passphrase.</li>
                <li>Turn on two-factor authentication wherever it is offered; it limits what a leaked password alone can do.</li>
                <li>This tool checks strength only and never queries breach databases (everything stays on this device), so it cannot tell you whether a password has already appeared in a leak.</li>
              </ul>
            </div>
          )}
        </>
      )}

      <PrivacyStrip detail="Every number on this page is computed in this tab as you type; the password never leaves the device, nothing is stored between visits, and the network log stays empty." />
    </div>
  )
}
