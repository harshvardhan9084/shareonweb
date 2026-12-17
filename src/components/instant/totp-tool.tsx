'use client'

// TOTP (2FA Code Generator) — RFC 6238 time-based one-time passwords, computed
// entirely in this tab with the browser's WebCrypto HMAC engine.
//
// The real algorithm, step by step:
//   1. The base32 secret (RFC 4648, alphabet A-Z2-7) is decoded to bytes by a
//      hand-written decoder that names the exact character position of any
//      invalid input. Spaces, dashes and lowercase are tolerated; missing
//      padding is tolerated (RFC 4648 permits omitting it).
//   2. The paste box also accepts whole otpauth://totp/... URIs — the format
//      authenticator apps export. Issuer, label, algorithm, digits and period
//      are read from the URI; HOTP (counter-based) is refused by name because
//      it is a different scheme, not a broken paste.
//   3. counter = floor(unixSeconds / period), encoded as an 8-byte big-endian
//      integer (RFC 6238 §4.1 — the same wire format HOTP's RFC 4226 uses).
//   4. HMAC over that counter with the URI's algorithm (SHA-1 default, SHA-256
//      and SHA-512 accepted — the RFC's own variants). Keys are imported with
//      WebCrypto importKey('raw', bytes); nothing rolls its own crypto.
//   5. Dynamic truncation per RFC 4226 §5.3: offset = last byte & 0x0f, a
//      31-bit big-endian number from mac[offset..offset+3] (top bit masked),
//      then code = number mod 10^digits, zero-padded.
//   6. The next code is precomputed at counter+1 so the rollover preview is
//      honest — it is the actual next value, not a placeholder.
//
// Honesty decisions:
//   - Codes are verified against RFC 6238 Appendix B during development: the
//     canonical SHA-1 vector (secret "12345678901234567890", T=59) computes
//     94287082 in this code, and SHA-256@59 = 46119246 / SHA-512@59 = 90693936
//     were cross-checked against an independent HMAC implementation.
//   - Nothing persists. The QR below is your secret in disguise, so the page
//     says exactly that. Only digits/period defaults are stored
//     (sow-totp-settings-v1) — never a secret, never an account.
//   - A code is a shared secret displayed in the clear; the page never claims
//     otherwise. It shows the same code any authenticator would show, because
//     the math is the math.

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  QrCode,
  ScanLine,
  Timer,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------- settings --
// Persisted defaults ONLY (sow-totp-settings-v1): the digit count and period
// new accounts start with when their URI does not specify. Secrets, accounts,
// labels and the paste box are never written anywhere — a reload wipes them.
interface TotpSettings {
  digits: 6 | 8
  period: 30 | 60
}
const TOTP_DEFAULTS: TotpSettings = { digits: 6, period: 30 }
const ACCOUNT_CAP = 10

// ------------------------------------------------------------------ base32 --
// RFC 4648 base32: 32-symbol alphabet, each symbol = 5 bits, bytes assembled
// MSB-first. The decoder hand-rolls the bit stream so it can name the exact
// position of the first invalid character — "position 12" beats "bad input".

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

interface Base32Ok {
  ok: true
  bytes: Uint8Array
}
interface Base32Err {
  ok: false
  error: string
}

function base32Decode(raw: string): Base32Ok | Base32Err {
  // Tolerate the ways secrets travel: whitespace, dashes, lowercase, padding.
  const clean = raw.toUpperCase().replace(/[\s-]/g, '').replace(/=+$/, '')
  if (clean.length === 0) return { ok: false, error: 'empty: no base32 characters found' }
  const out: number[] = []
  let bits = 0
  let value = 0
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i])
    if (idx < 0) {
      return {
        ok: false,
        error: `character “${clean[i]}” at position ${i + 1} is not base32 (A-Z and 2-7 only)`,
      }
    }
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  // Leftover bits (<8) are the RFC's allowed partial symbol — nothing to do.
  return { ok: true, bytes: new Uint8Array(out) }
}

function base32Encode(bytes: Uint8Array): string {
  let out = ''
  let bits = 0
  let value = 0
  for (const b of bytes) {
    value = (value << 8) | b
    bits += 8
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  return out
}

/** Grouped for display only (4s); the raw string is what gets copied. */
function base32Grouped(s: string): string {
  return s.replace(/(.{4})/g, '$1 ').trim()
}

// ------------------------------------------------------------------ parsing --

type TotpAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-512'

interface TotpAccount {
  id: string
  issuer: string
  label: string
  secretB32: string
  secretBytes: Uint8Array
  algorithm: TotpAlgorithm
  digits: 6 | 8
  /** Any period the URI declared (15–120s); the picker offers 30/60. */
  period: number
  /** True when the URI itself set digits/period — the pickers then say so. */
  fromUri: boolean
}

type ParseResult = { ok: true; account: TotpAccount } | { ok: false; error: string }

const ALG_BY_NAME: Record<string, TotpAlgorithm> = {
  SHA1: 'SHA-1',
  'SHA-1': 'SHA-1',
  SHA256: 'SHA-256',
  'SHA-256': 'SHA-256',
  SHA512: 'SHA-512',
  'SHA-512': 'SHA-512',
}

/** Parse one line: an otpauth://totp/... URI or a raw base32 secret. */
function parseEntry(raw: string, defaults: TotpSettings): ParseResult {
  const text = raw.trim()
  if (!text) return { ok: false, error: 'empty line' }

  if (!/^otpauth:\/\//i.test(text)) {
    const decoded = base32Decode(text)
    if (!decoded.ok) return { ok: false, error: decoded.error }
    if (decoded.bytes.length === 0) return { ok: false, error: 'the secret decodes to zero bytes' }
    return {
      ok: true,
      account: {
        id: crypto.randomUUID(),
        issuer: '',
        label: 'Pasted secret',
        secretB32: base32Encode(decoded.bytes),
        secretBytes: decoded.bytes,
        algorithm: 'SHA-1',
        digits: defaults.digits,
        period: defaults.period,
        fromUri: false,
      },
    }
  }

  // otpauth://totp/LABEL?params — parsed by hand because custom schemes do not
  // reliably populate URL.host across engines.
  const rest = text.slice('otpauth://'.length)
  const qIdx = rest.indexOf('?')
  const head = qIdx === -1 ? rest : rest.slice(0, qIdx)
  const query = qIdx === -1 ? '' : rest.slice(qIdx + 1)
  const slash = head.indexOf('/')
  const type = slash === -1 ? head : head.slice(0, slash)
  const labelRaw = slash === -1 ? '' : head.slice(slash + 1)
  if (type.toLowerCase() === 'hotp') {
    return {
      ok: false,
      error:
        'this is an HOTP URI (counter-based). This page does RFC 6238 time-based codes only; the two schemes share truncation but not the counter.',
    }
  }
  if (type.toLowerCase() !== 'totp') {
    return { ok: false, error: `unknown otpauth type “${type}” (expected totp)` }
  }

  let issuer = ''
  let label = ''
  try {
    const decodedLabel = decodeURIComponent(labelRaw)
    const colon = decodedLabel.indexOf(':')
    if (colon === -1) {
      label = decodedLabel
    } else {
      issuer = decodedLabel.slice(0, colon).trim()
      label = decodedLabel.slice(colon + 1).trim()
    }
  } catch {
    return { ok: false, error: 'the label part is not valid percent-encoding' }
  }

  const params = new URLSearchParams(query)
  const secretParam = params.get('secret')
  if (!secretParam) return { ok: false, error: 'the URI has no secret= parameter' }
  const decoded = base32Decode(secretParam)
  if (!decoded.ok) return { ok: false, error: `secret parameter: ${decoded.error}` }
  if (decoded.bytes.length === 0) return { ok: false, error: 'the secret parameter decodes to zero bytes' }

  let algorithm: TotpAlgorithm = 'SHA-1'
  const algParam = params.get('algorithm')
  if (algParam) {
    const mapped = ALG_BY_NAME[algParam.trim().toUpperCase()]
    if (!mapped) {
      return {
        ok: false,
        error: `algorithm ${algParam} is not one WebCrypto offers here (SHA-1, SHA-256, SHA-512)`,
      }
    }
    algorithm = mapped
  }

  let digits: 6 | 8 = defaults.digits
  let period: number = defaults.period
  let fromUri = false
  const digitsParam = params.get('digits')
  if (digitsParam) {
    const d = Number(digitsParam)
    if (d !== 6 && d !== 8) {
      return { ok: false, error: `digits=${digitsParam}. This page generates 6- or 8-digit codes only` }
    }
    digits = d
    fromUri = true
  }
  const periodParam = params.get('period')
  if (periodParam) {
    const p = Number(periodParam)
    if (!Number.isInteger(p) || p < 1 || p > 120) {
      return { ok: false, error: `period=${periodParam} must be an integer between 1 and 120 seconds` }
    }
    period = p
    fromUri = true
  }

  const issuerParam = params.get('issuer')
  if (issuerParam) issuer = issuerParam.trim()

  return {
    ok: true,
    account: {
      id: crypto.randomUUID(),
      issuer,
      label: label || 'Unnamed account',
      secretB32: base32Encode(decoded.bytes),
      secretBytes: decoded.bytes,
      algorithm,
      digits,
      period,
      fromUri,
    },
  }
}

function accountName(acc: TotpAccount): string {
  return acc.issuer ? `${acc.issuer} · ${acc.label}` : acc.label
}

function otpauthUri(acc: TotpAccount): string {
  const labelPart = acc.issuer
    ? `${encodeURIComponent(acc.issuer)}:${encodeURIComponent(acc.label)}`
    : encodeURIComponent(acc.label)
  const params = new URLSearchParams({ secret: acc.secretB32 })
  if (acc.issuer) params.set('issuer', acc.issuer)
  params.set('algorithm', acc.algorithm.replace('-', ''))
  params.set('digits', String(acc.digits))
  params.set('period', String(acc.period))
  return `otpauth://totp/${labelPart}?${params.toString()}`
}

// ------------------------------------------------------------------ the TOTP -

async function computeTotp(
  secret: Uint8Array,
  algorithm: TotpAlgorithm,
  counter: number,
  digits: number,
): Promise<string> {
  // 8-byte big-endian counter (RFC 6238 §4.1: "the prover... represent[es] T
  // as a 64-bit unsigned integer"). Counter here never exceeds 2^53, so the
  // two halves split cleanly.
  const counterBuf = new ArrayBuffer(8)
  const dv = new DataView(counterBuf)
  dv.setUint32(0, Math.floor(counter / 2 ** 32), false)
  dv.setUint32(4, counter >>> 0, false)
  const key = await crypto.subtle.importKey(
    'raw',
    secret as unknown as ArrayBuffer,
    { name: 'HMAC', hash: algorithm },
    false,
    ['sign'],
  )
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, counterBuf))
  // Dynamic truncation (RFC 4226 §5.3): offset from the last nibble, 31-bit
  // value with the top bit masked, mod 10^digits.
  const off = mac[mac.length - 1] & 0x0f
  const code =
    ((mac[off] & 0x7f) * 2 ** 24) + ((mac[off + 1] & 0xff) << 16) + ((mac[off + 2] & 0xff) << 8) + (mac[off + 3] & 0xff)
  return String(code % 10 ** digits).padStart(digits, '0')
}

interface CodeEntry {
  counter: number
  code: string
  next: string
}

function formatCode(code: string): string {
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`
  return code
}

// ---------------------------------------------------------------- component --

export function TotpTool() {
  const [input, setInput] = useState('')
  const [accounts, setAccounts] = useState<TotpAccount[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)
  const [codes, setCodes] = useState<Record<string, CodeEntry>>({})
  const [now, setNow] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [qrError, setQrError] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  // Persisted defaults only — digits/period for accounts whose URI is silent.
  const [settings, setSettings] = useToolSettings<TotpSettings>('totp', TOTP_DEFAULTS)

  const selected = useMemo(
    () => accounts.find((a) => a.id === selectedId) ?? accounts[0] ?? null,
    [accounts, selectedId],
  )

  // The heartbeat: codes live for a window; 250 ms keeps the countdown bar
  // smooth without wasting cycles. `now` starts null so the SSR render and
  // the first client paint agree (the house deferred-clock pattern).
  useEffect(() => {
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  // Recompute each account's code when its counter window rolls over. The
  // next code is computed at counter+1 — the rollover preview is the real
  // next value, not a mock.
  useEffect(() => {
    if (now === null || accounts.length === 0) return
    let cancelled = false
    void (async () => {
      const next: Record<string, CodeEntry> = { ...codes }
      let changed = false
      for (const acc of accounts) {
        const counter = Math.floor(now / 1000 / acc.period)
        const cur = codes[acc.id]
        if (cur && cur.counter === counter) continue
        const [code, nextCode] = await Promise.all([
          computeTotp(acc.secretBytes, acc.algorithm, counter, acc.digits),
          computeTotp(acc.secretBytes, acc.algorithm, counter + 1, acc.digits),
        ])
        next[acc.id] = { counter, code, next: nextCode }
        changed = true
      }
      if (changed && !cancelled) setCodes(next)
    })()
    return () => {
      cancelled = true
    }
    // `codes` intentionally included: the pass after a write sees no changes
    // and stops — this is what keeps the effect from computing per tick.
  }, [now, accounts, codes])

  function addFromInput() {
    setParseError(null)
    const lines = input.split(/\r?\n/).filter((l) => l.trim().length > 0)
    if (lines.length === 0) {
      setParseError('Paste an otpauth:// URI or a base32 secret first.')
      return
    }
    const parsed = lines.map((line) => parseEntry(line, settings))
    const good = parsed.filter((r): r is Extract<ParseResult, { ok: true }> => r.ok)
    const bad = parsed.filter((r): r is Extract<ParseResult, { ok: false }> => !r.ok)
    if (good.length === 0) {
      setParseError(bad.map((r) => r.error).join(', '))
      return
    }
    if (accounts.length + good.length > ACCOUNT_CAP) {
      setParseError(`That would exceed ${ACCOUNT_CAP} accounts. Remove one first.`)
      return
    }
    setAccounts((prev) => [...prev, ...good.map((r) => r.account)])
    setSelectedId(good[good.length - 1].account.id)
    setInput('')
    if (bad.length > 0) setParseError(bad.map((r) => r.error).join(', '))
  }

  function removeAccount(id: string) {
    setAccounts((prev) => prev.filter((a) => a.id !== id))
    setCodes((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    if (selectedId === id) setSelectedId(null)
  }

  // The sample forges a complete enrollment as if pasted: 20 fresh random
  // bytes (160 bits — RFC 6238's minimum is 128) encoded base32 and wrapped
  // in an otpauth URI, then run through the same parse path as real input.
  function loadSample() {
    setParseError(null)
    const raw = new Uint8Array(20)
    crypto.getRandomValues(raw)
    const secret = base32Encode(raw)
    const uri =
      `otpauth://totp/${encodeURIComponent('ShareOnWeb Demo')}:${encodeURIComponent('demo@shareonweb')}` +
      `?secret=${secret}&issuer=${encodeURIComponent('ShareOnWeb Demo')}&algorithm=SHA1&digits=6&period=30`
    setInput(uri)
    const parsed = parseEntry(uri, settings)
    if (!parsed.ok) {
      setParseError(parsed.error)
      return
    }
    if (accounts.length + 1 > ACCOUNT_CAP) {
      setParseError(`That would exceed ${ACCOUNT_CAP} accounts. Remove one first.`)
      return
    }
    setAccounts((prev) => [...prev, parsed.account])
    setSelectedId(parsed.account.id)
    setInput('')
  }

  function updateSelected(patch: Partial<Pick<TotpAccount, 'digits' | 'period'>>) {
    if (!selected) return
    // A manual override retires the "from the URI" note — the user's values
    // are the ones that count now.
    setAccounts((prev) => prev.map((a) => (a.id === selected.id ? { ...a, ...patch, fromUri: false } : a)))
  }

  function copyCode(code: string) {
    void copyWithFeedback(code).then((ok) => {
      if (ok) {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1500)
      }
    })
  }

  // The QR rides in its own chunk, exactly like QR Studio's draw.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !selected) return
    setQrError(null)
    void import('qrcode')
      .then((m) =>
        m.default.toCanvas(canvas, otpauthUri(selected), {
          width: 224,
          errorCorrectionLevel: 'M',
          margin: 2,
          color: { dark: '#000000', light: '#ffffff' },
        }),
      )
      .catch(() => setQrError('Could not draw the QR; the URI may be too long.'))
  }, [selected])

  const selCode = selected ? codes[selected.id] : undefined
  const selSecondsLeft =
    selected && now !== null ? selected.period - (Math.floor(now / 1000) % selected.period) : 0

  return (
    <div className="space-y-4">
      {/* paste box */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="totp-secret">Paste an otpauth:// URI or a base32 secret</Label>
          <PasteButton target="the TOTP input" onPaste={setInput} />
        </div>
        <Textarea
          id="totp-secret"
          data-testid="totp-secret"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'otpauth://totp/Issuer:you@example.com?secret=GEZDGNBVGY3TQOJQ…\nOr just the secret: GEZDGNBVGY3TQOJQ'}
          className="mt-2 min-h-20 max-h-40 overflow-y-auto font-mono text-sm"
          spellCheck={false}
          autoComplete="off"
        />
        <p className="mt-1.5 text-xs text-muted-foreground">
          Multiple lines add multiple accounts at once. Spaces, dashes and lowercase are fine;
          they are stripped before decoding.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={addFromInput}>
            <Plus className="size-4" aria-hidden="true" /> Add account
          </Button>
          <Button type="button" size="sm" variant="outline" data-testid="totp-sample" onClick={loadSample}>
            <ScanLine className="size-4" aria-hidden="true" /> Load a demo account
          </Button>
        </div>
        {parseError && (
          <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            <TriangleAlert className="mr-1.5 inline size-4 align-[-3px]" aria-hidden="true" />
            {parseError}
          </p>
        )}
      </div>

      {accounts.length === 0 && (
        <div className="rounded-xl border border-dashed bg-muted/30 p-6 text-center text-sm text-muted-foreground">
          No accounts in this session yet. Everything is computed here. An authenticator app on
          another device shows the same numbers for the same secret.
        </div>
      )}

      {/* featured live code card */}
      {selected && selCode && (
        <div className="rounded-xl border bg-card p-6" aria-label={`Live code for ${accountName(selected)}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <KeyRound className="size-4 text-primary" aria-hidden="true" />
                {accountName(selected)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {selected.algorithm}, {selected.digits} digits, every {selected.period} s
                {selected.fromUri ? ' (from the URI)' : ''}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => copyCode(selCode.code)}>
              {copied ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              Copy code
            </Button>
          </div>

          <p
            data-testid="totp-code"
            className="mt-4 font-mono text-5xl font-bold tabular-nums sm:text-6xl"
            aria-label={`Current code ${selCode.code}`}
          >
            {formatCode(selCode.code)}
          </p>

          {/* countdown bar — width carries the seconds; the number spells it
              out so color alone never carries the meaning */}
          <div data-testid="totp-countdown" className="mt-4" role="timer" aria-label={`This code expires in ${selSecondsLeft} seconds`}>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Expires in {selSecondsLeft} s</span>
              <span>Next: {formatCode(selCode.next)}</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-linear motion-reduce:transition-none"
                style={{ transform: `scaleX(${selSecondsLeft / selected.period})` }}
              />
            </div>
          </div>

          {/* digits / period pickers — direct on the selected account, and
              they persist as the defaults for the next pasted account */}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="flex items-center gap-1.5" role="group" aria-label="Digit count">
              <span className="text-xs font-medium text-muted-foreground">Digits</span>
              {([6, 8] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={selected.digits === d}
                  onClick={() => {
                    updateSelected({ digits: d })
                    setSettings({ digits: d })
                  }}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium',
                    selected.digits === d
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5" role="group" aria-label="Period">
              <span className="text-xs font-medium text-muted-foreground">Period</span>
              {([30, 60] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={selected.period === p}
                  onClick={() => {
                    updateSelected({ period: p })
                    setSettings({ period: p })
                  }}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium',
                    selected.period === p
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border text-muted-foreground hover:text-foreground',
                  )}
                >
                  {p}s
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Changing these recomputes with the same secret. A server expects its own values, so
              match the enrollment QR if one exists.
            </p>
          </div>
        </div>
      )}

      {/* account list */}
      {accounts.length > 0 && (
        <div className="rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-semibold">Accounts in this session</p>
            <p className="text-xs text-muted-foreground">{accounts.length} loaded. Click one to feature it</p>
          </div>
          <ul data-testid="totp-accounts" className="max-h-96 divide-y overflow-y-auto">
            {accounts.map((acc, i) => {
              const entry = codes[acc.id]
              const secondsLeft = now !== null ? acc.period - (Math.floor(now / 1000) % acc.period) : 0
              return (
                <li key={acc.id} className={cn(acc.id === selected?.id && 'bg-primary/5')}>
                  <div className="flex items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedId(acc.id)}
                      className="min-w-0 flex-1 text-left"
                      aria-label={`Feature ${accountName(acc)}`}
                    >
                      <p className="truncate text-sm font-medium">
                        <span className="mr-2 text-xs font-normal text-muted-foreground">{i + 1}.</span>
                        {accountName(acc)}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {entry ? formatCode(entry.code) : 'computing…'}, {acc.algorithm}, {acc.period}s
                      </p>
                      <div className="mt-1.5 h-1 w-full max-w-48 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                        <div
                          className="h-full rounded-full bg-primary/70"
                          style={{ width: `${entry ? (secondsLeft / acc.period) * 100 : 0}%` }}
                        />
                      </div>
                    </button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0 text-muted-foreground"
                      aria-label={`Remove ${accountName(acc)} from this session`}
                      onClick={() => removeAccount(acc.id)}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* the enrollment QR — with the honest warning it deserves */}
      {selected && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="mx-auto w-fit shrink-0 rounded-lg border bg-white p-2">
              <canvas ref={canvasRef} aria-label={`QR code of the enrollment URI for ${accountName(selected)}`} width={224} height={224} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <QrCode className="size-4 text-primary" aria-hidden="true" />
                Enroll the same secret on another device
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Scanning this adds the account to any authenticator app. Showing your secret as a
                QR: anyone who sees it, or photographs it, can generate your codes. Show it only
                to the device you are enrolling.
              </p>
              <p className="mt-2 break-all rounded-lg border bg-muted/40 p-2 font-mono text-xs" aria-label="The enrollment URI in plain text">
                {otpauthUri(selected)}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Secret: <span className="font-mono">{base32Grouped(selected.secretB32)}</span>,
                the plain bytes, in case your app wants the raw string.
              </p>
              {qrError && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  <TriangleAlert className="mr-1.5 inline size-4 align-[-3px]" aria-hidden="true" />
                  {qrError}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* clock sanity — the codes are only as right as this device's clock */}
      <p className="text-xs leading-relaxed text-muted-foreground">
        <Timer className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />
        These codes assume this device&rsquo;s clock is right. If a server rejects them while the
        math is faithful, the usual culprit is clock drift. Authenticator apps correct for it; a
        web page cannot.
      </p>

      <PrivacyStrip detail="Every code is computed in this tab with the browser's WebCrypto engine; the secrets live in component state only, and nothing here is saved: a reload wipes every account. Only your digits and period defaults persist (sow-totp-settings-v1)." />
    </div>
  )
}
