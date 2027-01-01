'use client'

// HMAC Signer — WebCrypto HMAC for API debugging, computed live in this tab.
//
// The real algorithm: an HMAC (RFC 2104) is H((K ⊕ opad) ∥ H((K ⊕ ipad) ∥ m));
// WebCrypto's HMAC implementation does exactly that — this page only chooses
// the hash (SHA-1/256/384/512), hands over the raw key bytes and the message,
// and formats the MAC. No crypto is hand-rolled here; the hand-written code
// is only the byte↔text plumbing (hex, Base64, Base64url per RFC 4648) so the
// key and the output can arrive in whatever encoding your API speaks.
//
// Honesty decisions:
//   * Key auto-detection is a heuristic and says WHY it decided: a string is
//     read as hex / Base64 / Base64url only when its charset and length make
//     that reading possible, otherwise as plain UTF-8. Short letter-only
//     strings (like RFC 4231's key "Jefe") are ambiguous by nature — they fit
//     the Base64 alphabet too — so the rule requires binary-looking evidence
//     (non-alphabetic characters, length ≥ 20) before assuming Base64, and an
//     override is one click away. The page never pretends the guess is certain.
//   * The compare card folds every byte pair into one XOR accumulator before
//     a single boolean branch — no early exit on the first differing byte.
//     That is better than a naive loop, but JavaScript strings and engines
//     cannot guarantee true constant-time comparison, and the page says
//     exactly that instead of overselling.
//   * The sample is RFC 4231 test case 2: key "Jefe", data "what do ya want
//     for nothing?". During development the vector was verified with an
//     independent HMAC implementation: HMAC-SHA-256("Jefe", "what do ya want
//     for nothing?") = 5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843,
//     which matches RFC 4231 §2.2. The RFC's expected hex is NOT hardcoded
//     into the UI — the tool computes the digest live, and the compare field
//     stays empty for you to paste your own expected value from real docs.
//   * The key is never persisted anywhere. The message drafts to
//     sow-hmac-signer-message-v1 ONLY while "treat as secret" is off; the
//     rule lives in the settings comment below and the toggle deletes the
//     stored draft the moment it flips on.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Eye, EyeOff, FlaskConical, KeyRound, Lock, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------ settings --
// Persisted control choices ONLY (sow-hmac-signer-settings-v1): hash, output
// encoding, key-encoding override and the treat-as-secret toggle. The rule
// that governs the message: it drafts to sow-hmac-signer-message-v1 ONLY when
// treatAsSecret is false — flipping the toggle on deletes the stored draft
// immediately, and the key never touches storage under any setting.
type HmacHash = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'
type OutputEncoding = 'hex' | 'base64' | 'base64url'
type KeyEncodingChoice = 'auto' | 'hex' | 'base64' | 'base64url' | 'utf-8'

interface HmacSettings {
  algorithm: HmacHash
  outputEncoding: OutputEncoding
  treatAsSecret: boolean
  keyEncoding: KeyEncodingChoice
}

const HMAC_DEFAULTS: HmacSettings = {
  algorithm: 'SHA-256',
  outputEncoding: 'hex',
  treatAsSecret: false,
  keyEncoding: 'auto',
}

const MESSAGE_KEY = 'sow-hmac-signer-message-v1'

const HASHES: HmacHash[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']
const OUTPUTS: Array<{ id: OutputEncoding; label: string }> = [
  { id: 'hex', label: 'Hex lowercase' },
  { id: 'base64', label: 'Base64' },
  { id: 'base64url', label: 'Base64url' },
]

// ------------------------------------------------------- hand-written codecs --
// Bytes ↔ text, all hand-rolled so errors can name a position. No atob/btoa:
// those throw opaque DOMExceptions and Base64url has no built-in at all.

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const b of bytes) out += b.toString(16).padStart(2, '0')
  return out
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const B64_STD = `${B64_CHARS}+/`
const B64_URL = `${B64_CHARS}-_`

function base64Encode(bytes: Uint8Array, alphabet: string, pad: boolean): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = bytes[i + 1]
    const b2 = bytes[i + 2]
    out += alphabet[b0 >> 2]
    out += alphabet[((b0 & 3) << 4) | ((i + 1 < bytes.length ? b1 : 0) >> 4)]
    out += i + 1 < bytes.length ? alphabet[((b1 & 15) << 2) | ((i + 2 < bytes.length ? b2 : 0) >> 6)] : pad ? '=' : ''
    out += i + 2 < bytes.length ? alphabet[b2 & 63] : pad ? '=' : ''
  }
  return out
}

function toBase64(bytes: Uint8Array): string {
  return base64Encode(bytes, B64_STD, true)
}
function toBase64url(bytes: Uint8Array): string {
  return base64Encode(bytes, B64_URL, false)
}

interface DecodeOk {
  ok: true
  bytes: Uint8Array
}
interface DecodeFail {
  ok: false
  error: string
}

/** Strict Base64/Base64url decode with position-named errors. */
function base64Decode(raw: string, alphabet: string, name: string): DecodeOk | DecodeFail {
  const s = raw.replace(/\s+/g, '')
  if (s.length === 0) return { ok: false, error: `${name}: empty input` }
  if (s.length % 4 === 1) {
    return { ok: false, error: `${name}: length ${s.length} leaves a dangling character (a byte cannot be built from it)` }
  }
  // Padding only ever trails, at most two symbols. Unpadded input is the
  // common Base64url case and must not trip the mid-string check.
  const core = s.replace(/=+$/, '')
  const padCount = s.length - core.length
  if (padCount > 2) return { ok: false, error: `${name}: more than two = padding characters` }
  const padIdx = s.indexOf('=')
  if (padIdx !== -1 && padIdx !== core.length) {
    return { ok: false, error: `${name}: = padding appears before the end of the data` }
  }
  const out: number[] = []
  let bits = 0
  let value = 0
  for (let i = 0; i < core.length; i++) {
    const idx = alphabet.indexOf(core[i])
    if (idx < 0) {
      return { ok: false, error: `${name}: character “${core[i]}” at position ${i + 1} is not ${name}` }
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

/** Strict hex decode with position-named errors. */
function hexDecode(raw: string): DecodeOk | DecodeFail {
  const s = raw.replace(/\s+/g, '').toLowerCase()
  if (s.length === 0) return { ok: false, error: 'hex: empty input' }
  if (s.length % 2 !== 0) return { ok: false, error: 'hex: odd length; hex needs two characters per byte' }
  const out = new Uint8Array(s.length / 2)
  for (let i = 0; i < s.length; i++) {
    const v = parseInt(s[i], 16)
    if (Number.isNaN(v) || !/^[0-9a-f]$/.test(s[i])) {
      return { ok: false, error: `hex: character “${raw.replace(/\s+/g, '')[i]}” at position ${i + 1} is not 0-9a-f` }
    }
    out[i >> 1] = (out[i >> 1] << 4) | v
  }
  return { ok: true, bytes: out }
}

// ------------------------------------------------------------ auto-detection --
// The heuristic, stated so the page can show its reason. Binary encodings are
// only assumed when the charset/length genuinely allow it AND the string
// carries evidence of being binary (non-alphabetic characters, or enough
// length that text is unlikely). Anything else reads as UTF-8 text — which is
// exactly what RFC 4231's ASCII key strings mean.

interface KeyDetection {
  encoding: 'hex' | 'base64' | 'base64url' | 'utf-8'
  reason: string
}

function detectKeyEncoding(raw: string): KeyDetection {
  const s = raw.replace(/\s+/g, '')
  if (/^[0-9a-f]+$/i.test(s) && s.length >= 2 && s.length % 2 === 0) {
    return { encoding: 'hex', reason: 'every character is 0–9a–f and the length is even' }
  }
  const hasStdMark = /[+/=]/.test(s)
  const hasUrlMark = /[-_]/.test(s)
  const hasDigitOrMark = /[0-9]/.test(s) || hasStdMark || hasUrlMark
  if (
    !hasUrlMark &&
    hasStdMark &&
    new RegExp(`^[${B64_STD}]+=*$`).test(s) &&
    s.length % 4 === 0
  ) {
    return { encoding: 'base64', reason: 'the + / = characters only exist in the Base64 alphabet' }
  }
  if (
    hasUrlMark &&
    new RegExp(`^[${B64_URL}]+=*$`).test(s) &&
    s.length % 4 !== 1
  ) {
    return { encoding: 'base64url', reason: 'the - _ characters only exist in the Base64url alphabet' }
  }
  if (new RegExp(`^[${B64_STD}]+$`).test(s) && s.length >= 20 && s.length % 4 === 0 && hasDigitOrMark) {
    return { encoding: 'base64', reason: 'long enough, correct Base64 length, and shaped like it; override below if it is meant as text' }
  }
  if (new RegExp(`^[${B64_URL}]+$`).test(s) && s.length >= 20 && s.length % 4 !== 1 && hasDigitOrMark) {
    return { encoding: 'base64url', reason: 'long enough and shaped like Base64url; override below if it is meant as text' }
  }
  return {
    encoding: 'utf-8',
    reason: 'no hex or Base64 shape, read as plain UTF-8 text (this is what RFC 4231 key strings like “Jefe” mean)',
  }
}

// ------------------------------------------------------------------ component --

interface DigestSet {
  hex: string
  base64: string
  base64url: string
  bytes: Uint8Array
}

export function HmacSignerTool() {
  const [message, setMessage] = useState('')
  const [keyText, setKeyText] = useState('')
  const [keyVisible, setKeyVisible] = useState(false)
  const [digests, setDigests] = useState<DigestSet | null>(null)
  const [computeError, setComputeError] = useState<string | null>(null)
  const [expected, setExpected] = useState('')
  const [copied, setCopied] = useState<string | null>(null)

  const [settings, setSettings, { hydrated }] = useToolSettings<HmacSettings>('hmac-signer', HMAC_DEFAULTS)

  // --- the message draft: persisted ONLY while treat-as-secret is off ------
  // The restore runs once, after settings hydrate, so the toggle's stored
  // value governs whether a draft comes back. If the toggle is on, the draft
  // is deleted instead of restored — the secret rule wins over convenience.
  const restoredRef = useRef(false)
  useEffect(() => {
    if (!hydrated || restoredRef.current) return
    restoredRef.current = true
    if (settings.treatAsSecret) {
      try {
        window.localStorage.removeItem(MESSAGE_KEY)
      } catch {
        /* storage unavailable */
      }
      return
    }
    try {
      const raw = window.localStorage.getItem(MESSAGE_KEY)
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw)
        if (typeof parsed === 'string') setMessage(parsed)
      }
    } catch {
      // corrupt draft — discarded, tool runs in-memory
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restore-once: reading settings.treatAsSecret here is deliberate and guarded by restoredRef
  }, [hydrated])

  // The save side of the same rule: every change lands ~600ms later in
  // storage while the toggle is off; while it is on, the key is removed
  // (again) on every change so a stale draft never lingers.
  useEffect(() => {
    if (!restoredRef.current) return
    const t = window.setTimeout(() => {
      try {
        if (settings.treatAsSecret) window.localStorage.removeItem(MESSAGE_KEY)
        else window.localStorage.setItem(MESSAGE_KEY, JSON.stringify(message))
      } catch {
        /* storage unavailable — in-memory */
      }
    }, 600)
    return () => window.clearTimeout(t)
  }, [message, settings.treatAsSecret])

  // --- key decoding: auto-detect or the explicit override -------------------
  const keyDetection = useMemo(() => detectKeyEncoding(keyText), [keyText])
  const keyDecode = useMemo<DecodeOk | DecodeFail | null>(() => {
    const s = keyText.replace(/\s+/g, '')
    if (!s) return null
    const chosen = settings.keyEncoding === 'auto' ? keyDetection.encoding : settings.keyEncoding
    switch (chosen) {
      case 'hex':
        return hexDecode(s)
      case 'base64':
        return base64Decode(s, B64_STD, 'Base64')
      case 'base64url':
        return base64Decode(s, B64_URL, 'Base64url')
      case 'utf-8':
        return { ok: true, bytes: new TextEncoder().encode(keyText) }
      default:
        return { ok: false, error: 'unknown encoding choice' }
    }
  }, [keyText, settings.keyEncoding, keyDetection])

  const keyBytes = keyDecode && keyDecode.ok ? keyDecode.bytes : null
  const keyByteCount = keyBytes?.length ?? 0
  const messageBytes = useMemo(() => new TextEncoder().encode(message), [message])
  const assumedEncoding = settings.keyEncoding === 'auto' ? keyDetection.encoding : settings.keyEncoding

  // --- live digest, debounced 150ms ------------------------------------------
  useEffect(() => {
    if (!keyBytes || keyBytes.length === 0) {
      setDigests(null)
      setComputeError(null)
      return
    }
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          const key = await crypto.subtle.importKey(
            'raw',
            keyBytes as unknown as ArrayBuffer,
            { name: 'HMAC', hash: settings.algorithm },
            false,
            ['sign'],
          )
          const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, messageBytes as unknown as ArrayBuffer))
          setDigests({
            hex: toHex(mac),
            base64: toBase64(mac),
            base64url: toBase64url(mac),
            bytes: mac,
          })
          setComputeError(null)
        } catch (e) {
          setDigests(null)
          setComputeError(e instanceof Error ? `WebCrypto refused this combination: ${e.message}` : 'WebCrypto refused this combination.')
        }
      })()
    }, 150)
    return () => window.clearTimeout(t)
  }, [keyBytes, messageBytes, settings.algorithm])

  // --- the compare card ------------------------------------------------------
  const expectedBytes = useMemo<DecodeOk | DecodeFail | null>(() => {
    const s = expected.replace(/\s+/g, '')
    if (!s) return null
    // Be liberal about the expected digest's shape and SAY which reading was
    // used: hex first, then Base64url, then Base64.
    if (/^[0-9a-f]+$/i.test(s)) return hexDecode(s)
    const urlTry = base64Decode(s, B64_URL, 'Base64url')
    if (urlTry.ok) return urlTry
    const stdTry = base64Decode(s, B64_STD, 'Base64')
    if (stdTry.ok) return stdTry
    return { ok: false, error: 'not recognizable as hex, Base64 or Base64url; check what your API returned' }
  }, [expected])

  const comparison = useMemo<{ verdict: 'match' | 'mismatch'; note: string } | null>(() => {
    if (!digests || !expectedBytes) return null
    if (!expectedBytes.ok) return null
    const a = digests.bytes
    const b = expectedBytes.bytes
    // XOR-fold every byte pair (missing positions count as 0) into one
    // accumulator, then branch ONCE. No early exit on the first mismatch.
    let diff = a.length ^ b.length
    const n = Math.max(a.length, b.length)
    for (let i = 0; i < n; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
    return diff === 0
      ? { verdict: 'match', note: `Compared ${b.length} expected bytes against a ${a.length}-byte digest: every byte agreed.` }
      : {
          verdict: 'mismatch',
          note: `Digest is ${a.length} bytes, expected value is ${b.length} byte${b.length === 1 ? '' : 's'}${
            a.length !== b.length ? ' (lengths already differ)' : ' (same length, different bytes)'
          }. Wrong key, wrong hash, or the message changed in transit: a trailing newline is the classic culprit (check the byte counts).`,
        }
  }, [digests, expectedBytes])

  function copy(value: string, id: string) {
    void copyWithFeedback(value).then((ok) => {
      if (ok) {
        setCopied(id)
        window.setTimeout(() => setCopied(null), 1500)
      }
    })
  }

  // RFC 4231 §2.2 test case 2, cited rather than trusted from memory: the
  // digest itself is computed live by the same WebCrypto path the tool uses,
  // and the verified hex lives in the header comment, not the UI.
  function loadSample() {
    setKeyText('Jefe')
    setMessage('what do ya want for nothing?')
  }

  const toggleSecret = (on: boolean) => {
    setSettings({ treatAsSecret: on })
    if (on) {
      try {
        window.localStorage.removeItem(MESSAGE_KEY)
      } catch {
        /* storage unavailable */
      }
    }
  }

  return (
    <div className="space-y-4">
      {/* message + key */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="hmac-message">Message</Label>
          <PasteButton target="the message" onPaste={setMessage} />
        </div>
        <Textarea
          id="hmac-message"
          data-testid="hmac-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="The exact bytes your API signs, including any newlines"
          className="mt-2 min-h-24 max-h-56 overflow-y-auto font-mono text-sm"
          spellCheck={false}
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="flex items-center gap-2">
            <Switch id="hmac-secret" checked={settings.treatAsSecret} onCheckedChange={toggleSecret} />
            <Label htmlFor="hmac-secret">Treat as secret (stop persisting)</Label>
          </span>
          <span className="text-xs text-muted-foreground">
            {settings.treatAsSecret
              ? 'On: the stored draft is deleted and typing stays in memory only.'
              : 'Off: the message drafts to this browser so a reload keeps it.'}
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="hmac-key">Key</Label>
            <div className="flex items-center gap-1">
              <PasteButton target="the key" onPaste={setKeyText} />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 text-muted-foreground"
                aria-label={keyVisible ? 'Hide the key' : 'Show the key'}
                onClick={() => setKeyVisible((v) => !v)}
              >
                {keyVisible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              </Button>
            </div>
          </div>
          <Input
            id="hmac-key"
            data-testid="hmac-key"
            type={keyVisible ? 'text' : 'password'}
            value={keyText}
            onChange={(e) => setKeyText(e.target.value)}
            placeholder="Hex, Base64, Base64url or plain text, detected below"
            className="mt-2 font-mono"
            autoComplete="off"
            spellCheck={false}
          />
          <div className="mt-2 space-y-1 text-xs text-muted-foreground">
            {keyText.trim() ? (
              <>
                <p>
                  <Lock className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
                  Assumed <span className="font-medium text-foreground">{assumedEncoding === 'utf-8' ? 'UTF-8 text' : assumedEncoding}</span>; {keyDetection.reason}.
                </p>
                {keyDecode && !keyDecode.ok && (
                  <p role="alert" className="text-destructive">
                    <TriangleAlert className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
                    {keyDecode.error}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1.5 pt-1" role="group" aria-label="Key encoding override">
                  <span className="font-medium">Override:</span>
                  {(['auto', 'hex', 'base64', 'base64url', 'utf-8'] as KeyEncodingChoice[]).map((enc) => (
                    <button
                      key={enc}
                      type="button"
                      aria-pressed={settings.keyEncoding === enc}
                      onClick={() => setSettings({ keyEncoding: enc })}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-xs font-medium',
                        settings.keyEncoding === enc
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {enc === 'auto' ? 'Auto' : enc === 'utf-8' ? 'UTF-8 text' : enc}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p>The key is never saved: typed once, kept in this tab&rsquo;s memory.</p>
            )}
          </div>
        </div>
      </div>

      {/* algorithm + output encoding pickers */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Hash algorithm">
            <span className="text-xs font-medium text-muted-foreground">Hash</span>
            {HASHES.map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={settings.algorithm === h}
                onClick={() => setSettings({ algorithm: h })}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium',
                  settings.algorithm === h
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {h}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Output encoding">
            <span className="text-xs font-medium text-muted-foreground">Output</span>
            {OUTPUTS.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={settings.outputEncoding === o.id}
                onClick={() => setSettings({ outputEncoding: o.id })}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium',
                  settings.outputEncoding === o.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* digest card */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="size-4 text-primary" aria-hidden="true" />
            HMAC-{settings.algorithm.replace('SHA-', 'SHA')} digest
          </p>
          <p className="text-xs text-muted-foreground">
            message: {messageBytes.length} byte{messageBytes.length === 1 ? '' : 's'} · key: {keyByteCount} byte{keyByteCount === 1 ? '' : 's'}
          </p>
        </div>
        {!keyBytes ? (
          keyDecode && !keyDecode.ok ? (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              Fix the key first: {keyDecode.error}
            </p>
          ) : (
            <p className="mt-3 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              Type a key; HMAC cannot run without one (WebCrypto rejects zero-length keys, as the
              RFC requires a key).
            </p>
          )
        ) : computeError ? (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {computeError}
          </p>
        ) : digests ? (
          <>
            <div className="mt-3 flex items-center justify-between gap-3 bg-muted/40 p-3">
              <code data-testid="hmac-digest" className="min-w-0 flex-1 break-all font-mono text-sm" aria-label={`HMAC digest in ${settings.outputEncoding}`}>
                {digests[settings.outputEncoding]}
              </code>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 shrink-0 text-muted-foreground"
                aria-label="Copy the digest"
                onClick={() => copy(digests[settings.outputEncoding], 'main')}
              >
                {copied === 'main' ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              </Button>
            </div>
            <div className="overflow-x-auto">
            <table className="mt-3 w-full text-sm">
              <caption className="sr-only">The same digest in all three encodings</caption>
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2 font-medium">Encoding</th>
                  <th scope="col" className="py-2 font-medium">Value</th>
                  <th scope="col" className="py-2"><span className="sr-only">Copy</span></th>
                </tr>
              </thead>
              <tbody>
                {OUTPUTS.map((o) => (
                  <tr key={o.id} className="border-b last:border-0">
                    <td className="py-2 pr-2 align-top">
                      <span className="font-medium">{o.label}</span>
                      {settings.outputEncoding === o.id && (
                        <span className="ml-2 rounded-full border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                          shown above
                        </span>
                      )}
                    </td>
                    <td className="min-w-0 py-2 pr-2 align-top">
                      <code className="block break-all font-mono text-xs text-muted-foreground">{digests[o.id]}</code>
                    </td>
                    <td className="w-9 py-2 align-top">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        aria-label={`Copy the ${o.label} digest`}
                        onClick={() => copy(digests[o.id], o.id)}
                      >
                        {copied === o.id ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        ) : null}
      </div>

      {/* compare card */}
      <div className="rounded-xl border bg-card p-4">
        <Label htmlFor="hmac-compare">Expected digest (paste from your API docs)</Label>
        <Input
          id="hmac-compare"
          data-testid="hmac-compare"
          value={expected}
          onChange={(e) => setExpected(e.target.value)}
          placeholder="5bdcc146… (hex, Base64 or Base64url)"
          className="mt-2 font-mono"
          autoComplete="off"
          spellCheck={false}
        />
        {expected.trim() && expectedBytes && !expectedBytes.ok && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            <TriangleAlert className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
            {expectedBytes.error}
          </p>
        )}
        {comparison && digests && (
          <p
            role="status"
            className={
              comparison.verdict === 'match'
                ? 'mt-3 flex items-start gap-2 text-sm font-medium text-primary'
                : 'mt-3 flex items-start gap-2 text-sm font-medium text-destructive'
            }
          >
            {comparison.verdict === 'match' ? (
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <X className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {comparison.verdict === 'match' ? 'Match: ' : 'No match: '}
              <span className="font-normal">{comparison.note}</span>
            </span>
          </p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          About constant time: this comparison folds every byte pair into one XOR accumulator
          before a single boolean branch; it never bails out at the first differing byte. That is
          better than a naive loop, but JavaScript strings and engine internals cannot guarantee
          true constant-time comparison. Treat this as a debugging convenience, not a
          side-channel guarantee; cryptographic timing checks belong in the language&rsquo;s
          native verify APIs.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" data-testid="hmac-sample" onClick={loadSample}>
          <FlaskConical className="size-4" aria-hidden="true" /> Load the RFC 4231 test vector
        </Button>
        <span className="text-xs text-muted-foreground">Fills key “Jefe” and the matching message; the digest computes live.</span>
      </div>

      <PrivacyStrip detail="Signing runs in this tab with WebCrypto. The key is never stored under any setting; the message drafts to this browser (sow-hmac-signer-message-v1) only while “treat as secret” is off, and flipping it on deletes that draft on the spot. Your hash, encoding and override choices persist (sow-hmac-signer-settings-v1)." />
    </div>
  )
}
