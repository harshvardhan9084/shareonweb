'use client'

// Secret Split — Shamir secret sharing over GF(256), hand-written, in-tab.
//
// The real algorithm (Shamir 1979, the construction behind every serious
// "split a secret" library):
//   * Field: GF(2^8) arithmetic on bytes, carried by log/exp tables built
//     over the AES polynomial x^8 + x^4 + x^3 + x + 1 (0x11d) with the
//     primitive generator 2. Multiplication is exp[(log a + log b) mod 255];
//     inversion is exp[255 − log a]; XOR is the field addition.
//   * Split: the UTF-8 secret becomes L bytes. EACH byte position gets its
//     own polynomial of degree K−1: a₀ = that secret byte, a₁…a_{K−1} fresh
//     random coefficients from crypto.getRandomValues (never Math.random).
//     Share x (x = 1..N, never 0 — a share at 0 would BE the secret) carries
//     y = f(x) evaluated by Horner, one y byte per secret byte position.
//   * Combine: with K distinct shares, Lagrange interpolation at x = 0
//     recovers each byte position:
//         f(0) = Σᵢ yᵢ · Π_{m≠i} xₘ / (xᵢ ⊕ xₘ)
//     Extra shares beyond K are welcome — the interpolating polynomial is
//     unique, so they only add redundancy.
//
// Share string format (version 1), base64 of the byte string:
//   byte 0      version (1)
//   byte 1      K, the threshold (2–12)
//   byte 2      x, the share index (1–255)
//   bytes 3..   y bytes, one per secret byte (length L)
//   last 4      CRC32 (IEEE 802.3, reflected poly 0xEDB88320) of everything
//               before it, appended big-endian
// The CRC lets the combine step catch a corrupted paste BEFORE interpolation
// quietly produces garbage, and every rejection names itself.
//
// Honesty decisions:
//   * Secrets cap at 2048 bytes — shares grow as K × L bytes each, and a
//     browser textarea is the wrong place for a whole file anyway. The cap
//     says so instead of failing mysteriously.
//   * Restored bytes are validated as strict UTF-8 before display; a failure
//     reports the exact byte offset and value. When checksums pass but the
//     text does not decode, the page says the honest thing: the shares are
//     consistent with each other but do not belong to the same split (or the
//     secret was never UTF-8 text).
//   * Losing K of N shares loses the secret forever — nothing in the math or
//     the page pretends otherwise. Nothing here is saved.

import { useMemo, useState } from 'react'
import { Check, Combine, Copy, Scissors, Wand2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

// ------------------------------------------------------------------ GF(256) --
// exp/log tables over 0x11d. exp[i] = 2^i in the field; log is its inverse
// map. exp[255] = 1 (2^255 wraps to 1), which makes inversion a table lookup.

const EXP = new Uint8Array(256)
const LOG = new Uint8Array(256)
{
  let v = 1
  for (let i = 0; i < 255; i++) {
    EXP[i] = v
    LOG[v] = i
    v = (v << 1) ^ (v & 0x80 ? 0x11d : 0)
    v &= 0xff
  }
  EXP[255] = 1
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return EXP[(LOG[a] + LOG[b]) % 255]
}

function gfInv(a: number): number {
  return EXP[255 - LOG[a]]
}

// -------------------------------------------------------------------- CRC32 --

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : c >>> 1
  CRC_TABLE[n] = c
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const b of bytes) c = (CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)) >>> 0
  return (c ^ 0xffffffff) >>> 0
}

// -------------------------------------------------------------------- base64 --
// Hand-written so failures name a position, and so share strings survive the
// whitespace that copy-paste wrapping introduces.

function bytesToBase64(bytes: Uint8Array): string {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = bytes[i + 1]
    const b2 = bytes[i + 2]
    out += A[b0 >> 2]
    out += A[((b0 & 3) << 4) | ((i + 1 < bytes.length ? b1 : 0) >> 4)]
    out += i + 1 < bytes.length ? A[((b1 & 15) << 2) | ((i + 2 < bytes.length ? b2 : 0) >> 6)] : '='
    out += i + 2 < bytes.length ? A[b2 & 63] : '='
  }
  return out
}

interface DecodeOk {
  ok: true
  bytes: Uint8Array
}
interface DecodeFail {
  ok: false
  error: string
}

function base64Decode(raw: string): DecodeOk | DecodeFail {
  const s = raw.replace(/\s+/g, '')
  if (s.length === 0) return { ok: false, error: 'empty after removing whitespace' }
  if (s.length % 4 === 1) return { ok: false, error: `length ${s.length} leaves a dangling character` }
  // Padding only ever trails, at most two symbols. (No padding at all is the
  // common case — shares whose byte length divides by 3 carry none — so a
  // missing '=' must not read as a mid-string padding error.)
  const core = s.replace(/=+$/, '')
  const padCount = s.length - core.length
  if (padCount > 2) return { ok: false, error: 'more than two = padding characters' }
  const padIdx = s.indexOf('=')
  if (padIdx !== -1 && padIdx !== core.length) {
    return { ok: false, error: '= padding appears before the end of the data' }
  }
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/='
  const out: number[] = []
  let bits = 0
  let value = 0
  for (let i = 0; i < core.length; i++) {
    const idx = A.indexOf(core[i])
    if (idx < 0) {
      return { ok: false, error: `character “${core[i]}” at position ${i + 1} is not base64` }
    }
    value = (value << 6) | idx
    bits += 6
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return { ok: true, bytes: new Uint8Array(out) }
}

// ------------------------------------------------------------- UTF-8 checks --
// Hand-rolled validation so a failed decode can name the byte that broke it.
// (TextDecoder's fatal mode throws without a position.)

interface Utf8Ok {
  ok: true
}
interface Utf8Fail {
  ok: false
  at: number
  value: number
}

function utf8Validate(bytes: Uint8Array): Utf8Ok | Utf8Fail {
  const n = bytes.length
  let i = 0
  while (i < n) {
    const b = bytes[i]
    if (b < 0x80) {
      i += 1
    } else if ((b & 0xe0) === 0xc0) {
      // two-byte form; C0/C1 would encode ASCII in two bytes (overlong)
      if (b < 0xc2) return { ok: false, at: i, value: b }
      if (i + 1 >= n || (bytes[i + 1] & 0xc0) !== 0x80) return { ok: false, at: i, value: b }
      i += 2
    } else if ((b & 0xf0) === 0xe0) {
      if (i + 2 >= n || (bytes[i + 1] & 0xc0) !== 0x80 || (bytes[i + 2] & 0xc0) !== 0x80) {
        return { ok: false, at: i, value: b }
      }
      const b1 = bytes[i + 1]
      // E0 must start at A0 (else overlong); ED must end below A0 (else it
      // encodes a UTF-16 surrogate, which is not a character)
      if (b === 0xe0 && b1 < 0xa0) return { ok: false, at: i, value: b }
      if (b === 0xed && b1 >= 0xa0) return { ok: false, at: i, value: b }
      i += 3
    } else if ((b & 0xf8) === 0xf0) {
      // F5–F7 would encode beyond U+10FFFF — invalid lead bytes outright.
      if (b > 0xf4) return { ok: false, at: i, value: b }
      if (i + 3 >= n || (bytes[i + 1] & 0xc0) !== 0x80 || (bytes[i + 2] & 0xc0) !== 0x80 || (bytes[i + 3] & 0xc0) !== 0x80) {
        return { ok: false, at: i, value: b }
      }
      const b1 = bytes[i + 1]
      // F0 must start at 90 (else overlong); F4 must stay ≤ U+10FFFF
      if (b === 0xf0 && b1 < 0x90) return { ok: false, at: i, value: b }
      if (b === 0xf4 && b1 > 0x8f) return { ok: false, at: i, value: b }
      i += 4
    } else {
      return { ok: false, at: i, value: b }
    }
  }
  return { ok: true }
}

// ------------------------------------------------------------------- split ----

interface SplitOk {
  ok: true
  shares: Array<{ x: number; b64: string }>
  secretBytes: number
}
interface SplitFail {
  ok: false
  error: string
}

const SECRET_CAP = 2048

function splitSecret(secretText: string, n: number, k: number): SplitOk | SplitFail {
  const bytes = new TextEncoder().encode(secretText)
  if (bytes.length === 0) return { ok: false, error: 'Type a secret first.' }
  if (bytes.length > SECRET_CAP) {
    return { ok: false, error: `That secret is ${bytes.length} bytes — the cap is ${SECRET_CAP} (shares carry K × L bytes each; a browser tab is the wrong place for whole files).` }
  }
  const L = bytes.length
  // One random coefficient array per degree slot; a₀ is the secret itself.
  const coefs: Uint8Array[] = []
  for (let j = 1; j < k; j++) {
    const c = new Uint8Array(L)
    crypto.getRandomValues(c)
    coefs.push(c)
  }
  const shares: Array<{ x: number; b64: string }> = []
  for (let x = 1; x <= n; x++) {
    const share = new Uint8Array(3 + L + 4)
    share[0] = 1 // version
    share[1] = k
    share[2] = x
    for (let j = 0; j < L; j++) {
      // Horner from the top coefficient down to a₀.
      let y = 0
      for (let d = k - 1; d >= 0; d--) {
        y = gfMul(y, x) ^ (d === 0 ? bytes[j] : coefs[d - 1][j])
      }
      share[3 + j] = y
    }
    const crc = crc32(share.subarray(0, 3 + L))
    share[3 + L] = (crc >>> 24) & 0xff
    share[3 + L + 1] = (crc >>> 16) & 0xff
    share[3 + L + 2] = (crc >>> 8) & 0xff
    share[3 + L + 3] = crc & 0xff
    shares.push({ x, b64: bytesToBase64(share) })
  }
  return { ok: true, shares, secretBytes: L }
}

// ----------------------------------------------------------------- combine ----

interface ParsedShare {
  x: number
  k: number
  y: Uint8Array
}

type CombineResult =
  | { ok: true; text: string; usedShares: number; k: number }
  | { ok: false; error: string }
  | { needMore: true; have: number; k: number }

function combineShares(raw: string): CombineResult {
  const lines = raw.split(/\r?\n/)
  const parsed: ParsedShare[] = []
  const errors: string[] = []
  const seenX = new Map<number, number>() // x -> first line it appeared on

  let lineNo = 0
  for (const line of lines) {
    lineNo++
    const text = line.trim()
    if (!text) continue
    const dec = base64Decode(text)
    if (!dec.ok) {
      errors.push(`line ${lineNo}: not valid Base64 — ${dec.error}`)
      continue
    }
    const bytes = dec.bytes
    if (bytes.length < 3 + 1 + 4) {
      errors.push(`line ${lineNo}: too short to be a share (${bytes.length} bytes — a share is at least 8)`)
      continue
    }
    const version = bytes[0]
    if (version !== 1) {
      errors.push(`line ${lineNo}: version byte is ${version} — not produced by this tool (it writes version 1)`)
      continue
    }
    const k = bytes[1]
    const x = bytes[2]
    if (x === 0) {
      errors.push(`line ${lineNo}: share index x = 0 — a share at 0 IS the secret, so real shares never carry it`)
      continue
    }
    const payloadLen = bytes.length - 4
    const crc = ((bytes[payloadLen] << 24) | (bytes[payloadLen + 1] << 16) | (bytes[payloadLen + 2] << 8) | bytes[payloadLen + 3]) >>> 0
    const actual = crc32(bytes.subarray(0, payloadLen))
    if (crc !== actual) {
      errors.push(`line ${lineNo}: fails its CRC32 checksum — a character changed somewhere on the way here`)
      continue
    }
    if (k < 2 || k > 12) {
      errors.push(`line ${lineNo}: header says K = ${k} — this tool only writes 2–12`)
      continue
    }
    const dup = seenX.get(x)
    if (dup !== undefined) {
      errors.push(`line ${lineNo}: share index x = ${x} is the same share as line ${dup} — pasting it twice adds nothing`)
      continue
    }
    seenX.set(x, lineNo)
    parsed.push({ x, k, y: bytes.subarray(3, payloadLen) })
  }

  if (errors.length > 0) return { ok: false, error: errors.join('\n') }
  if (parsed.length === 0) return { ok: false, error: 'Paste at least one share — one per line.' }

  const k = parsed[0].k
  const mixedK = parsed.find((p) => p.k !== k)
  if (mixedK) return { ok: false, error: `The shares disagree on K — one says ${k}, another says ${mixedK.k}. These are from different splits.` }
  const len = parsed[0].y.length
  const wrongLen = parsed.find((p) => p.y.length !== len)
  if (wrongLen) {
    return {
      ok: false,
      error: `Share x = ${wrongLen.x} carries ${wrongLen.y.length} payload bytes while the first carries ${len} — different secret lengths mean a mixed or corrupt set.`,
    }
  }
  if (parsed.length < k) {
    return { needMore: true, have: parsed.length, k }
  }

  // Lagrange basis at x = 0, over ALL provided shares (unique polynomial ⇒
  // extras only add redundancy).
  const basis = parsed.map((p, i) => {
    let num = 1
    let den = 1
    for (let m = 0; m < parsed.length; m++) {
      if (m === i) continue
      num = gfMul(num, parsed[m].x)
      den = gfMul(den, p.x ^ parsed[m].x)
    }
    return gfMul(num, gfInv(den))
  })

  const restoredBytes = new Uint8Array(len)
  for (let j = 0; j < len; j++) {
    let s = 0
    for (let i = 0; i < parsed.length; i++) {
      s ^= gfMul(parsed[i].y[j], basis[i])
    }
    restoredBytes[j] = s
  }

  const check = utf8Validate(restoredBytes)
  if (!check.ok) {
    return {
      ok: false,
      error: `The restored bytes fail UTF-8 decoding at byte ${check.at} (value 0x${check.value.toString(16).padStart(2, '0')}). The shares passed their checksums and agree with each other — so they are consistent, but they do not belong to the same split, or the original secret was not UTF-8 text.`,
    }
  }
  const text = new TextDecoder('utf-8').decode(restoredBytes)
  return { ok: true, text, usedShares: parsed.length, k }
}

// ---------------------------------------------------------------- component --

// Persisted defaults ONLY (sow-shamir-settings-v1): the N and K the sliders
// start at. The secret, the shares and the combine box are never written
// anywhere — they are the payload, and a reload wipes them.
interface ShamirSettings {
  shares: number
  threshold: number
}
const SHAMIR_DEFAULTS: ShamirSettings = { shares: 3, threshold: 2 }

function clampInt(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(Number(v) || min)))
}

/** Uniform random pick via crypto.getRandomValues rejection sampling. */
function secureRandomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  let v = 0
  do {
    crypto.getRandomValues(buf)
    v = buf[0]
  } while (v >= limit)
  return v % max
}

export function ShamirTool() {
  const [mode, setMode] = useState<'split' | 'combine'>('split')
  const [secret, setSecret] = useState('')
  const [sharesResult, setSharesResult] = useState<SplitOk | null>(null)
  const [splitError, setSplitError] = useState<string | null>(null)
  const [combineText, setCombineText] = useState('')
  const [restored, setRestored] = useState<string | null>(null)
  const [combineError, setCombineError] = useState<string | null>(null)
  const [combineStatus, setCombineStatus] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [copiedRestored, setCopiedRestored] = useState(false)

  const [settings, setSettings] = useToolSettings<ShamirSettings>('shamir', SHAMIR_DEFAULTS)
  const n = clampInt(settings.shares, 2, 12)
  const k = Math.min(clampInt(settings.threshold, 2, 12), n)

  const combinePreview = useMemo(() => {
    // A live count of how many usable lines the combine box holds, so the
    // "paste N more" nudge is always honest.
    const lines = combineText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0)
    return lines.length
  }, [combineText])

  function runSplit(text: string, count: number, threshold: number) {
    setSplitError(null)
    const result = splitSecret(text, count, threshold)
    if (!result.ok) {
      setSplitError(result.error)
      return null
    }
    setSharesResult(result)
    return result
  }

  function runSplitFromUI() {
    const result = runSplit(secret, n, k)
    if (result) setMode('split')
  }

  function runCombineFromUI(text?: string) {
    setCombineError(null)
    setCombineStatus(null)
    setRestored(null)
    const result = combineShares(text ?? combineText)
    if ('needMore' in result) {
      setCombineStatus(`Shares so far carry K = ${result.k} — ${result.have} valid share${result.have === 1 ? '' : 's'} pasted, need ${result.k}. Paste ${result.k - result.have} more.`)
    } else if (result.ok) {
      setRestored(result.text)
    } else {
      setCombineError(result.error)
    }
  }

  // One click proves the round trip: a demo secret is split with the current
  // N/K, then a random subset of exactly K shares is shuffled (crypto
  // randomness) into the combine box and combined — the restored text should
  // match the demo secret, visibly.
  function loadSample() {
    const demoSecret = 'demo-secret-do-not-use-in-production'
    setMode('split')
    setSecret(demoSecret)
    const result = runSplit(demoSecret, n, k)
    if (!result) {
      setCombineText('')
      return
    }
    // Fisher–Yates over the share indices, crypto-random, take the first K.
    const idx = result.shares.map((s) => s.b64)
    for (let i = idx.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1)
      ;[idx[i], idx[j]] = [idx[j], idx[i]]
    }
    const subset = idx.slice(0, k)
    setCombineText(subset.join('\n'))
    runCombineFromUI(subset.join('\n'))
  }

  function copy(value: string, id: string) {
    void copyWithFeedback(value).then((ok) => {
      if (ok) {
        setCopied(id)
        window.setTimeout(() => setCopied(null), 1500)
      }
    })
  }

  function copyRestored() {
    if (!restored) return
    void copyWithFeedback(restored).then((ok) => {
      if (ok) {
        setCopiedRestored(true)
        window.setTimeout(() => setCopiedRestored(false), 1500)
      }
    })
  }

  return (
    <div className="space-y-4">
      {/* mode picker */}
      <div className="flex w-fit gap-1.5 rounded-full border bg-muted/40 p-1" role="group" aria-label="Split or combine">
        {(['split', 'combine'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={
              mode === m
                ? 'rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground'
                : 'rounded-full px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground'
            }
          >
            {m === 'split' ? 'Split' : 'Combine'}
          </button>
        ))}
      </div>

      {/* shared sliders */}
      <div className="rounded-xl border bg-card p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="shamir-n">Shares (N): {n}</Label>
            <Slider
              id="shamir-n"
              min={2}
              max={12}
              step={1}
              value={[n]}
              onValueChange={([v]) => setSettings({ shares: v, threshold: Math.min(k, v) })}
              className="mt-2"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">How many share strings get generated.</p>
          </div>
          <div>
            <Label htmlFor="shamir-k">Threshold (K): {k}</Label>
            <Slider
              id="shamir-k"
              min={2}
              max={n}
              step={1}
              value={[k]}
              onValueChange={([v]) => setSettings({ threshold: v })}
              className="mt-2"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">How many of them are needed to restore — and losing more than N − K loses the secret forever.</p>
          </div>
        </div>
      </div>

      {mode === 'split' ? (
        <>
          <div className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="shamir-secret">Secret to split</Label>
              <PasteButton target="the secret" onPaste={setSecret} />
            </div>
            <Textarea
              id="shamir-secret"
              data-testid="shamir-secret"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Any text up to 2048 bytes — a password, a recovery phrase, a key"
              className="mt-2 min-h-24 max-h-48 overflow-y-auto font-mono text-sm"
              spellCheck={false}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button type="button" data-testid="shamir-split-run" onClick={runSplitFromUI}>
                <Scissors className="size-4" aria-hidden="true" /> Split into {n} shares (need {k})
              </Button>
              <Button type="button" size="sm" variant="outline" data-testid="shamir-sample" onClick={loadSample}>
                <Wand2 className="size-4" aria-hidden="true" /> Run the demo round trip
              </Button>
            </div>
            {splitError && (
              <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {splitError}
              </p>
            )}
          </div>

          {sharesResult && (
            <div className="rounded-xl border bg-card">
              <div className="border-b px-4 py-3">
                <p className="text-sm font-semibold">
                  {sharesResult.shares.length} shares of a {sharesResult.secretBytes}-byte secret — K = {k}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Each share carries a CRC32 over its own bytes, so a corrupted copy is caught when
                  it is pasted back — never silently. Every coefficient came from
                  crypto.getRandomValues.
                </p>
              </div>
              <ul data-testid="shamir-shares" className="max-h-96 divide-y overflow-y-auto">
                {sharesResult.shares.map((s, i) => (
                  <li key={s.x} className="flex items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        Share {i + 1} of {sharesResult.shares.length} — index x = {s.x}
                      </p>
                      <code className="mt-1 block break-all font-mono text-xs" aria-label={`Share ${i + 1} string`}>
                        {s.b64}
                      </code>
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0 text-muted-foreground"
                      aria-label={`Copy share ${i + 1}`}
                      onClick={() => copy(s.b64, `share-${s.x}`)}
                    >
                      {copied === `share-${s.x}` ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="border-t px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                These strings are the whole protection — store them yourself, in different places.
                Anyone holding fewer than {k} of them learns nothing about the secret (information-theoretic:
                even infinite compute cannot squeeze it out); anyone holding {k} or more holds the secret.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="shamir-combine">Paste the shares — one per line (order does not matter)</Label>
            <PasteButton target="the combine box" onPaste={(t) => setCombineText(t)} />
          </div>
          <Textarea
            id="shamir-combine"
            data-testid="shamir-combine"
            value={combineText}
            onChange={(e) => setCombineText(e.target.value)}
            placeholder={'Share 1 base64\nShare 2 base64\n…'}
            className="mt-2 min-h-32 max-h-64 overflow-y-auto font-mono text-xs"
            spellCheck={false}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {combinePreview} line{combinePreview === 1 ? '' : 's'} pasted
              {sharesResult ? ` · these shares expect K = ${k}` : ''}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => runCombineFromUI()}
              disabled={combinePreview === 0}
            >
              <Combine className="size-4" aria-hidden="true" /> Combine
            </Button>
          </div>
          {combineStatus && (
            <p role="status" className="mt-3 rounded-lg border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              {combineStatus}
            </p>
          )}
          {combineError && (
            <div role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              <p className="flex items-center gap-2 font-medium">
                <X className="size-4 shrink-0" aria-hidden="true" /> Rejected — each problem names itself:
              </p>
              <p className="mt-1 whitespace-pre-wrap font-mono text-xs leading-relaxed">{combineError}</p>
            </div>
          )}
          {restored !== null && (
            <div className="mt-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-primary">
                <Check className="size-4" aria-hidden="true" /> Restored — the shares reconstructed the secret byte for byte.
              </p>
              <div className="mt-2 flex items-start justify-between gap-2">
                <code data-testid="shamir-restored" className="min-w-0 flex-1 break-all font-mono text-sm" aria-label="The restored secret">
                  {restored}
                </code>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-9 shrink-0 text-muted-foreground"
                  aria-label="Copy the restored secret"
                  onClick={copyRestored}
                >
                  {copiedRestored ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        Shares are text you must store yourself — losing K of N loses the secret forever, and
        nothing here is saved: the split happens in this tab, the shares never leave it, and a
        reload wipes everything.
      </p>

      <PrivacyStrip detail="The GF(256) math, the CRC32 checks and the randomness all run in this tab — crypto.getRandomValues draws every coefficient. The secret, the shares and the combine box are component state only and never touch storage; only the slider defaults persist (sow-shamir-settings-v1)." />
    </div>
  )
}
