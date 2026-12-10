'use client'

// URL Encode & Parse — two panels, all string work on this device.
//
// (A) Encode/decode. Encoding has three modes: Component (encodeURIComponent —
// escapes everything that must be escaped inside a single URL piece), Full URI
// (encodeURI — keeps / ? & = : so a whole URL can ride through untouched) and
// Strict RFC 3986 (component mode, then the five characters ! ' ( ) * are
// escaped as well, because they are legal in a URI yet encodeURIComponent
// deliberately leaves them). The decode direction does not call
// decodeURIComponent: that throws a bare URIError with no position. A
// hand-written scanner walks the string, turns every %XX into a byte and
// reports the exact character index plus the raw text around any malformed
// escape; the byte stream is then validated as UTF-8 byte by byte, so a
// truncated multi-byte sequence names its byte offset instead of surfacing as
// U+FFFD garbage. The + is NOT treated as a space here — that is
// form-encoding, not percent-encoding. The parse panel reads URLSearchParams,
// which does treat + as a space, and both truths are stated.
//
// (B) Parse. One URL in, built on the browser's own URL + URLSearchParams:
// protocol, host, port (or "default"), path, hash, and every query pair with
// key and value percent-decoded, one copy button per row. Failures are
// reported by the constructor's error name (TypeError for anything the URL
// parser rejects). No fetch, no network — there is no request code on this page.

import { useState } from 'react'
import { ArrowLeftRight, Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DRAFT_KEY = 'sow-url-encode-draft-v1'

// Control settings (sow-url-encode-settings-v1): direction, encode mode and
// the auto-decode peek.
type EncodeMode = 'component' | 'full' | 'strict'
type Direction = 'encode' | 'decode'

interface UrlEncodeSettings {
  direction: Direction
  mode: EncodeMode
  autoDecode: boolean
}

const DEFAULTS: UrlEncodeSettings = {
  direction: 'encode',
  mode: 'component',
  autoDecode: true,
}

// ----------------------------------------------------------------- encode ---

const STRICT_ESCAPE: Record<string, string> = {
  '!': '%21',
  "'": '%27',
  '(': '%28',
  ')': '%29',
  '*': '%2A',
}

function encodeWith(text: string, mode: EncodeMode): string {
  if (mode === 'full') return encodeURI(text)
  const enc = encodeURIComponent(text)
  if (mode === 'component') return enc
  // Strict RFC 3986: component mode, then the five unreserved-in-practice
  // characters encodeURIComponent skips get escaped by hand.
  return enc.replace(/[!'()*]/g, (c) => STRICT_ESCAPE[c])
}

// ----------------------------------------------------------------- decode ---
//
// The scanner decodes percent escapes into bytes and pinpoints every failure.
// A single literal character contributes its UTF-8 bytes; astral characters
// (surrogate pairs) are taken two UTF-16 units at a time.

interface DecodeOk {
  ok: true
  text: string
}

interface DecodeFail {
  ok: false
  /** Character index in the raw input (or byte offset for UTF-8 faults). */
  index: number
  message: string
  context: string
}

type DecodeResult = DecodeOk | DecodeFail

const HEX_RE = /[0-9a-fA-F]/

/** A short window of the raw input with the fault marked by corner brackets. */
function around(s: string, i: number): string {
  const before = s.slice(Math.max(0, i - 14), i)
  const at = s.slice(i, Math.min(s.length, i + 5))
  const tail = i + 5 < s.length ? '…' : ''
  return `${before}⟨${at}⟩${tail}`
}

function utf8Fault(bytes: number[]): { index: number; message: string } | null {
  let i = 0
  while (i < bytes.length) {
    const b = bytes[i] ?? 0
    let len = 0
    let minSecond = 0x80
    let maxSecond = 0xbf
    if (b < 0x80) {
      i += 1
      continue
    } else if (b >= 0xc2 && b <= 0xdf) {
      len = 2
    } else if (b >= 0xe0 && b <= 0xef) {
      len = 3
      // E0/ED pin the second byte to avoid overlong forms and surrogates.
      minSecond = b === 0xe0 ? 0xa0 : b === 0xed ? 0x80 : 0x80
      maxSecond = b === 0xe0 ? 0xbf : b === 0xed ? 0x9f : 0xbf
    } else if (b >= 0xf0 && b <= 0xf4) {
      len = 4
      // F0/F4 pin the second byte to avoid overlong forms and past-10FFFF.
      minSecond = b === 0xf0 ? 0x90 : 0x80
      maxSecond = b === 0xf0 ? 0xbf : b === 0xf4 ? 0x8f : 0xbf
    } else {
      const hex = b.toString(16).toUpperCase().padStart(2, '0')
      return {
        index: i,
        message:
          b >= 0x80 && b <= 0xc1
            ? `byte ${i} (0x${hex}) is a continuation byte with nothing to continue`
            : `byte ${i} (0x${hex}) cannot start a UTF-8 sequence`,
      }
    }
    const c = bytes[i + 1]
    if (c === undefined || c < minSecond || c > maxSecond) {
      const hexB = b.toString(16).toUpperCase().padStart(2, '0')
      const hexC = c === undefined ? 'end of input' : `0x${c.toString(16).toUpperCase().padStart(2, '0')}`
      return {
        index: c === undefined ? i : i + 1,
        message: `the ${len}-byte sequence starting at byte ${i} (0x${hexB}) is missing a valid continuation byte — found ${hexC}`,
      }
    }
    i += len
  }
  return null
}

function decodePercent(s: string): DecodeResult {
  const bytes: number[] = []
  const enc = new TextEncoder()
  for (let i = 0; i < s.length; i++) {
    const ch = s[i] ?? ''
    if (ch === '%') {
      const h1 = i + 1 < s.length ? s[i + 1] : ''
      const h2 = i + 2 < s.length ? s[i + 2] : ''
      if (h1 === '' || h2 === '') {
        return {
          ok: false,
          index: i,
          message: `truncated escape — the "%" at position ${i} needs two hex digits after it, but the input ends there`,
          context: around(s, i),
        }
      }
      if (!HEX_RE.test(h1) || !HEX_RE.test(h2)) {
        const bad = !HEX_RE.test(h1) ? h1 : h2
        return {
          ok: false,
          index: i,
          message: `"%${h1}${h2}" at position ${i} — "${bad}" is not a hex digit (0-9, a-f, A-F)`,
          context: around(s, i),
        }
      }
      bytes.push(parseInt(h1 + h2, 16))
      i += 2
    } else if (
      ch >= '\uD800' &&
      ch <= '\uDBFF' &&
      i + 1 < s.length &&
      s[i + 1] >= '\uDC00' &&
      s[i + 1] <= '\uDFFF'
    ) {
      for (const b of enc.encode(s.slice(i, i + 2))) bytes.push(b)
      i += 1
    } else {
      for (const b of enc.encode(ch)) bytes.push(b)
    }
  }
  const fault = utf8Fault(bytes)
  if (fault) {
    const window = bytes
      .slice(Math.max(0, fault.index - 3), fault.index + 6)
      .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
      .join(' ')
    return {
      ok: false,
      index: fault.index,
      message: `${fault.message} — the decoded bytes are not valid UTF-8`,
      context: `bytes ${Math.max(0, fault.index - 3)}…: ${window}`,
    }
  }
  return { ok: true, text: new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)) }
}

// ------------------------------------------------------------------ sample ---

// The sample trips all three encode modes (unicode, spaces and the reserved
// characters) and hands the parse panel a URL whose path is space-encoded and
// whose query carries unicode, a %-double-escape and a form-encoded +.
const SAMPLE_TEXT = 'Möbel café “résumé” — 50% off? (act II) & more*'

const SAMPLE_URL =
  'https://example.com/caf%C3%A9%20menu/50%25-off?q=M%C3%B6bel%20caf%C3%A9&tag=%E2%82%AC20+deal&lang=fr&r%C3%A9sum%C3%A9'

// Kept as a constant: the + nuance and the per-mode escape sets belong
// verbatim on the page.
const FOOTNOTE =
  'Component escapes everything URL syntax needs escaped inside one piece; Full URI keeps / ? & = : so a whole URL can pass through; Strict RFC 3986 additionally escapes ! \' ( ) *. Decoding is mode-independent — %XX bytes mean the same in all three. A "+" in a query string means a space to URLSearchParams (form-encoding), but this decoder leaves "+" as a plus; percent-encoding writes it as %2B.'

interface UrlEncodeDraft {
  text: string
  parseUrl: string
}

export function UrlEncodeTool() {
  // Controls persist as settings; both text areas autosave as one draft
  // (both keys are named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<UrlEncodeSettings>('url-encode', DEFAULTS)
  const [draft, setDraft] = useDraft<UrlEncodeDraft>(DRAFT_KEY, { text: '', parseUrl: '' })
  const [copied, setCopied] = useState(false)
  const [rowCopied, setRowCopied] = useState<string | null>(null)

  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))
  const setParseUrl = (v: string) => setDraft((d) => ({ ...d, parseUrl: v.replace(/\r\n?/g, '\n') }))

  function fillSample() {
    setText(SAMPLE_TEXT)
    setParseUrl(SAMPLE_URL)
  }

  async function copyOut() {
    const ok = await copyWithFeedback(mainOutput)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  async function copyRow(key: string, value: string) {
    const ok = await copyWithFeedback(value)
    if (ok) {
      setRowCopied(key)
      setTimeout(() => setRowCopied(null), 1600)
    }
  }

  function swapDirection() {
    set({ direction: settings.direction === 'encode' ? 'decode' : 'encode' })
  }

  // Panel A — live computation (cheap, pure; no memo needed).
  const hasInput = draft.text.length > 0
  const encodeOut = settings.direction === 'encode' && hasInput ? encodeWith(draft.text, settings.mode) : ''
  const decodeRes: DecodeResult | null =
    settings.direction === 'decode' && hasInput ? decodePercent(draft.text) : null
  const mainOutput =
    settings.direction === 'encode' ? encodeOut : decodeRes && decodeRes.ok ? decodeRes.text : ''

  // Auto-decode peek: while encoding, show what the input already decodes to
  // whenever it carries %XX escapes — no direction flip needed.
  const peek: DecodeResult | null =
    settings.direction === 'encode' && settings.autoDecode && /%[0-9a-fA-F]{2}/.test(draft.text)
      ? decodePercent(draft.text)
      : null

  // Panel B — the browser's URL parser does the work; failures carry a name.
  let parsed: URL | null = null
  let parseError: { name: string; message: string } | null = null
  const parseSource = draft.parseUrl.trim()
  if (parseSource !== '') {
    try {
      parsed = new URL(parseSource)
    } catch (e) {
      const err = e as { name?: string; message?: string }
      parseError = { name: err.name ?? 'Error', message: err.message ?? 'the URL parser rejected this input' }
    }
  }
  const params = parsed ? Array.from(parsed.searchParams.entries()) : []

  const modeChips: Array<{ id: EncodeMode; label: string; hint: string }> = [
    { id: 'component', label: 'Component', hint: 'encodeURIComponent' },
    { id: 'full', label: 'Full URI', hint: 'encodeURI' },
    { id: 'strict', label: 'Strict RFC 3986', hint: 'also escapes ! \' ( ) *' },
  ]

  return (
    <div className="space-y-4">
      {/* Panel A — encode / decode */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3" role="group" aria-label="Encode or decode">
          <h2 className="text-sm font-semibold">Encode / decode</h2>
          <div className="flex gap-2" role="group" aria-label="Direction">
            <Button
              type="button"
              size="sm"
              variant={settings.direction === 'encode' ? 'default' : 'outline'}
              aria-pressed={settings.direction === 'encode'}
              data-testid="url-encode-dir-encode"
              onClick={() => set({ direction: 'encode' })}
              className="min-h-11 rounded-full px-4"
            >
              Encode
            </Button>
            <Button
              type="button"
              size="sm"
              variant={settings.direction === 'decode' ? 'default' : 'outline'}
              aria-pressed={settings.direction === 'decode'}
              data-testid="url-encode-dir-decode"
              onClick={() => set({ direction: 'decode' })}
              className="min-h-11 rounded-full px-4"
            >
              Decode
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="min-h-[44px] min-w-[44px] text-muted-foreground"
              aria-label={`Swap direction — currently ${settings.direction === 'encode' ? 'encoding' : 'decoding'}`}
              title="Swap direction"
              onClick={swapDirection}
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid="url-encode-sample"
              onClick={fillSample}
            >
              Try a sample
            </Button>
            {hasInput && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setText('')}>
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2" role="group" aria-label="Encode mode">
          {settings.direction === 'encode' ? (
            modeChips.map((m) => (
              <Button
                key={m.id}
                type="button"
                size="sm"
                variant={settings.mode === m.id ? 'default' : 'outline'}
                aria-pressed={settings.mode === m.id}
                data-testid={`url-encode-mode-${m.id}`}
                onClick={() => set({ mode: m.id })}
                className="min-h-11 rounded-full px-4"
                title={m.hint}
              >
                {m.label}
              </Button>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">Decoding is mode-independent — %XX bytes mean the same in all three modes.</p>
          )}
        </div>

        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center gap-1">
              <Label htmlFor="url-encode-input">Input — text or percent-escaped string</Label>
              <PasteButton target="the URL encoder" onPaste={setText} />
            </div>
            <Textarea
              id="url-encode-input"
              data-testid="url-encode-input"
              value={draft.text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type text to encode, or paste a %XX-escaped string to decode…"
              aria-label="Text to encode or decode"
              className="min-h-36 font-mono text-sm"
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <Label htmlFor="url-encode-output">{settings.direction === 'encode' ? 'Encoded' : 'Decoded'}</Label>
              {hasInput && (
                <span className="text-xs text-muted-foreground" role="status" aria-live="polite">
                  {settings.direction === 'encode'
                    ? `${[...encodeOut].length} characters out`
                    : decodeRes && !decodeRes.ok
                      ? 'decode failed — reason below'
                      : 'decoded'}
                </span>
              )}
            </div>
            <Textarea
              id="url-encode-output"
              data-testid="url-encode-output"
              readOnly
              value={mainOutput}
              placeholder="The result appears here live as you type."
              aria-label={`${settings.direction === 'encode' ? 'Encoded' : 'Decoded'} result, read-only`}
              className="min-h-36 font-mono text-sm"
            />
            <div className="mt-2">
              <Button type="button" size="sm" className="min-h-[44px]" onClick={copyOut} disabled={!mainOutput} data-testid="url-encode-copy">
                {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
        </div>

        {decodeRes && !decodeRes.ok && (
          <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2.5" role="alert" data-testid="url-encode-decode-error">
            <p className="text-sm font-medium text-destructive">Decode failed at position {decodeRes.index}</p>
            <p className="mt-1 text-sm text-muted-foreground">{decodeRes.message}</p>
            <p className="mt-1.5 font-mono text-xs text-muted-foreground">around it: {decodeRes.context}</p>
          </div>
        )}

        {peek && (
          <div className="mt-3 rounded-lg border bg-background px-3 py-2.5" data-testid="url-encode-autodecode">
            <p className="text-xs font-medium text-muted-foreground">Auto-decode — your input already carries %XX escapes:</p>
            {peek.ok ? (
              <p className="mt-1 break-all font-mono text-sm">{peek.text === draft.text ? '(no change — nothing to decode)' : peek.text}</p>
            ) : (
              <p className="mt-1 text-sm text-destructive" role="alert">
                fails at position {peek.index}: {peek.message}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Panel B — parse */}
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="text-sm font-semibold">Parse a URL</h2>
          <span className="text-xs text-muted-foreground">built on the browser&apos;s URL and URLSearchParams — + reads as a space in query values</span>
          <div className="ml-auto flex items-center gap-2">
            <PasteButton target="the URL parser" onPaste={setParseUrl} />
            {draft.parseUrl && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setParseUrl('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <Textarea
          id="url-encode-parse-url"
          data-testid="url-encode-parse-url"
          value={draft.parseUrl}
          onChange={(e) => setParseUrl(e.target.value)}
          placeholder="https://example.com/path?query=values#hash"
          aria-label="Full URL to parse"
          className="mt-2 min-h-16 font-mono text-sm"
        />

        {parseError && (
          <div className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2.5" role="alert" data-testid="url-encode-parse-error">
            <p className="text-sm font-medium text-destructive">Parse failed ({parseError.name})</p>
            <p className="mt-1 text-sm text-muted-foreground">{parseError.message} — the URL parser needs a scheme (https:// or similar) and a host.</p>
          </div>
        )}

        {parsed && (
          <div className="mt-3 space-y-3">
            <dl className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[auto_1fr]">
              {[
                ['Protocol', parsed.protocol.replace(/:$/, '')],
                ['Host', parsed.hostname],
                ['Port', parsed.port === '' ? 'default' : parsed.port],
                ['Path', parsed.pathname],
                ['Hash', parsed.hash === '' ? '—' : parsed.hash],
                ['Query (raw)', parsed.search === '' ? '—' : parsed.search],
              ].map(([term, value]) => (
                <div key={term} className="contents">
                  <dt className="font-medium text-muted-foreground sm:text-right sm:pr-2">{term}</dt>
                  <dd className="break-all font-mono text-xs sm:text-sm">{value}</dd>
                </div>
              ))}
            </dl>

            {params.length === 0 ? (
              <p className="text-sm text-muted-foreground">No query parameters in this URL.</p>
            ) : (
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Query parameters — keys and values percent-decoded ({params.length}):
                </p>
                <div className="max-h-64 overflow-y-auto rounded-lg border" data-testid="url-encode-parse">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead scope="col">Key (decoded)</TableHead>
                        <TableHead scope="col">Value (decoded)</TableHead>
                        <TableHead scope="col" className="w-10">
                          <span className="sr-only">Copy value</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {params.map(([k, v], i) => (
                        <TableRow key={`${k}-${i}`}>
                          <TableCell className="break-all font-mono text-xs">{k}</TableCell>
                          <TableCell className="break-all font-mono text-xs">{v}</TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground"
                              aria-label={`Copy decoded value of ${k}`}
                              onClick={() => copyRow(k, v)}
                            >
                              {rowCopied === k ? (
                                <Check className="size-3.5 text-primary" aria-hidden="true" />
                              ) : (
                                <Copy className="size-3.5" aria-hidden="true" />
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">{FOOTNOTE}</p>

      <PrivacyStrip detail="Everything here runs in this tab as you type — the text never leaves this page. Both inputs autosave to this browser only (a localStorage draft, sow-url-encode-draft-v1) and the mode, direction and auto-decode choices in sow-url-encode-settings-v1; Clear wipes the draft field." />
    </div>
  )
}
