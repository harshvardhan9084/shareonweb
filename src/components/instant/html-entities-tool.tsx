'use client'

// HTML Entities — escape/unescape live, both directions computed in this tab.
//
// Escape has three modes. Basic escapes the five markup-critical characters
// (& < > " ') as &amp; &lt; &gt; &quot; and &#39; (the numeric apostrophe
// works in HTML and XML alike). All non-ASCII does the same five, then turns
// every code point above 127 into a numeric reference (&#xHHHH;). Named does
// the five (with &apos; for the apostrophe — a real HTML5 name) and looks each
// non-ASCII character up in a built-in table of 65 real HTML5 named entities;
// anything the table does not know falls back to a numeric reference. No
// invented names: a made-up name renders as literal text in a browser, so
// every name here was checked against the HTML5 named-reference list.
//
// Unescape handles named, decimal (&#NNNN;) and hex (&#xHHHH;) references in
// one pass. A reference is only decoded when it ends with a semicolon, named
// lookup is case-sensitive (HTML named references are), numeric values are
// range-guarded (0 – U+10FFFF, surrogates excluded — fromCodePoint would
// throw), and unknown names or out-of-range numbers pass through untouched
// and are counted honestly. The breakdown list names every replacement found
// (first 12 distinct, with counts) so the transform can be checked by eye.

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DRAFT_KEY = 'sow-html-entities-draft-v1'

// Control settings (sow-html-entities-settings-v1): direction and escape mode.
type EscapeMode = 'basic' | 'all' | 'named'
type Direction = 'escape' | 'unescape'

interface HtmlEntitiesSettings {
  direction: Direction
  mode: EscapeMode
}

const DEFAULTS: HtmlEntitiesSettings = {
  direction: 'escape',
  mode: 'named',
}

// ------------------------------------------------------- named entity table ---
// 65 entries, every one a real HTML5 named character reference. Unicode
// escapes (not raw glyphs) so the source stays ASCII-clean.

const NAMED_ENTITIES: Record<string, string> = {
  amp: '\u0026', lt: '\u003C', gt: '\u003E', quot: '\u0022', apos: '\u0027',
  nbsp: '\u00A0', copy: '\u00A9', reg: '\u00AE', trade: '\u2122', hellip: '\u2026',
  mdash: '\u2014', ndash: '\u2013', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201C', rdquo: '\u201D',
  bull: '\u2022', dagger: '\u2020', permil: '\u2030', lsaquo: '\u2039', rsaquo: '\u203A',
  euro: '\u20AC', pound: '\u00A3', yen: '\u00A5', cent: '\u00A2', sect: '\u00A7', para: '\u00B6',
  middot: '\u00B7', laquo: '\u00AB', raquo: '\u00BB', times: '\u00D7', divide: '\u00F7',
  plusmn: '\u00B1', deg: '\u00B0', frac12: '\u00BD', frac14: '\u00BC', frac34: '\u00BE',
  sup2: '\u00B2', sup3: '\u00B3', micro: '\u00B5',
  infin: '\u221E', ne: '\u2260', le: '\u2264', ge: '\u2265',
  larr: '\u2190', rarr: '\u2192', uarr: '\u2191', darr: '\u2193', harr: '\u2194', empty: '\u2205',
  alpha: '\u03B1', beta: '\u03B2', gamma: '\u03B3', delta: '\u03B4', epsilon: '\u03B5',
  theta: '\u03B8', lambda: '\u03BB', mu: '\u03BC', pi: '\u03C0', sigma: '\u03C3', omega: '\u03C9',
  Delta: '\u0394', Pi: '\u03A0', Sigma: '\u03A3', Omega: '\u03A9',
}

// Reverse map for the named escape mode. First name wins on the (nonexistent
// in this table) chance of a duplicate character.
const CHAR_TO_NAMED: Record<string, string> = {}
for (const [name, ch] of Object.entries(NAMED_ENTITIES)) {
  if (!(ch in CHAR_TO_NAMED)) CHAR_TO_NAMED[ch] = name
}

// ------------------------------------------------------------------ escape ---

interface Pair {
  from: string
  to: string
}

interface EscapeResult {
  output: string
  replaced: number
  first: Pair[]
}

function escapeHtml(text: string, mode: EscapeMode): EscapeResult {
  let out = ''
  let replaced = 0
  const first: Pair[] = []
  const seen = new Set<string>()
  const record = (from: string, to: string) => {
    replaced += 1
    const key = `${from}\u0000${to}`
    if (first.length < 12 && !seen.has(key)) {
      seen.add(key)
      first.push({ from, to })
    }
  }
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0
    if (ch === '&') {
      out += '&amp;'
      record('&', '&amp;')
    } else if (ch === '<') {
      out += '&lt;'
      record('<', '&lt;')
    } else if (ch === '>') {
      out += '&gt;'
      record('>', '&gt;')
    } else if (ch === '"') {
      out += '&quot;'
      record('"', '&quot;')
    } else if (ch === "'") {
      const enc = mode === 'named' ? '&apos;' : '&#39;'
      out += enc
      record("'", enc)
    } else if (cp > 127) {
      const name = mode === 'named' ? CHAR_TO_NAMED[ch] : undefined
      const enc = name !== undefined ? `&${name};` : `&#x${cp.toString(16).toUpperCase()};`
      out += enc
      record(ch, enc)
    } else {
      out += ch
    }
  }
  return { output: out, replaced, first }
}

// ---------------------------------------------------------------- unescape ---

interface UnescapeResult {
  output: string
  found: number
  decoded: number
  passed: number
  first: Array<{ raw: string; to: string; note: string }>
  unknown: Array<{ raw: string; why: string }>
}

const ENTITY_RE = /&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g

function unescapeHtml(text: string): UnescapeResult {
  let out = ''
  let last = 0
  let found = 0
  let decoded = 0
  let passed = 0
  const first: Array<{ raw: string; to: string; note: string }> = []
  const unknown: Array<{ raw: string; why: string }> = []
  const seen = new Set<string>()
  const record = (raw: string, to: string, note: string) => {
    decoded += 1
    const key = `${raw}\u0000${to}`
    if (first.length < 12 && !seen.has(key)) {
      seen.add(key)
      first.push({ raw, to, note })
    }
  }
  for (const m of text.matchAll(ENTITY_RE)) {
    const idx = m.index
    if (idx === undefined) continue
    out += text.slice(last, idx)
    last = idx + m[0].length
    found += 1
    const raw = m[0]
    const body = m[1] ?? ''
    if (body.startsWith('#')) {
      const hex = body[1] === 'x' || body[1] === 'X'
      const digits = body.slice(hex ? 2 : 1)
      const cp = Number.parseInt(digits, hex ? 16 : 10)
      if (Number.isNaN(cp) || cp < 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
        passed += 1
        const why =
          digits === ''
            ? 'numeric reference with no digits'
            : cp >= 0xd800 && cp <= 0xdfff
              ? 'surrogate code point — not a character on its own'
              : 'number is outside the Unicode range (0 – U+10FFFF)'
        if (unknown.length < 8 && !unknown.some((u) => u.raw === raw)) unknown.push({ raw, why })
        out += raw
      } else {
        const to = String.fromCodePoint(cp)
        out += to
        record(raw, to, `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`)
      }
    } else {
      const ch = NAMED_ENTITIES[body]
      if (ch === undefined) {
        passed += 1
        const why = 'name is not in the built-in HTML5 table — passed through untouched'
        if (unknown.length < 8 && !unknown.some((u) => u.raw === raw)) unknown.push({ raw, why })
        out += raw
      } else {
        out += ch
        record(raw, ch, `named`)
      }
    }
  }
  out += text.slice(last)
  return { output: out, found, decoded, passed, first, unknown }
}

// ------------------------------------------------------------------- sample ---

// Mixed markup, unicode and quotes: escaping it exercises all three modes and
// the numeric fallback (&asymp; U+2248 is deliberately NOT in the table).
const SAMPLE =
  '<a href="/shop?item=42" title="Café — “le menu”">Crème brûlée & fresh yogurt</a> — ½ price · © 2024 · π ≈ 3.14'

interface HtmlEntitiesDraft {
  text: string
}

export function HtmlEntitiesTool() {
  // Controls persist as settings; the text autosaves as a draft (both keys
  // are named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<HtmlEntitiesSettings>('html-entities', DEFAULTS)
  const [draft, setDraft] = useDraft<HtmlEntitiesDraft>(DRAFT_KEY, { text: '' })
  const [copied, setCopied] = useState(false)

  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))

  // Cheap pure computation — no memoization needed, which also keeps the
  // React compiler happy (the same doctrine convert-units ships).
  const esc = settings.direction === 'escape' ? escapeHtml(draft.text, settings.mode) : null
  const unesc = settings.direction === 'unescape' ? unescapeHtml(draft.text) : null
  const output = esc ? esc.output : unesc ? unesc.output : ''
  const foundCount = esc ? esc.replaced : unesc ? unesc.found : 0

  async function copyOut() {
    const ok = await copyWithFeedback(output)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  const modeChips: Array<{ id: EscapeMode; label: string }> = [
    { id: 'basic', label: 'Basic (& < > " \')' },
    { id: 'all', label: 'All non-ASCII numeric' },
    { id: 'named', label: 'Named where possible' },
  ]

  const isEscape = settings.direction === 'escape'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3" role="group" aria-label="Direction and mode">
        <div className="flex gap-2" role="group" aria-label="Direction">
          <Button
            type="button"
            size="sm"
            variant={isEscape ? 'default' : 'outline'}
            aria-pressed={isEscape}
            data-testid="html-entities-dir-escape"
            onClick={() => set({ direction: 'escape' })}
            className="min-h-11 rounded-full px-4"
          >
            Escape
          </Button>
          <Button
            type="button"
            size="sm"
            variant={!isEscape ? 'default' : 'outline'}
            aria-pressed={!isEscape}
            data-testid="html-entities-dir-unescape"
            onClick={() => set({ direction: 'unescape' })}
            className="min-h-11 rounded-full px-4"
          >
            Unescape
          </Button>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Escape mode">
          {modeChips.map((m) => (
            <Button
              key={m.id}
              type="button"
              size="sm"
              variant={settings.mode === m.id ? 'default' : 'outline'}
              aria-pressed={settings.mode === m.id}
              data-testid={`html-entities-mode-${m.id}`}
              disabled={!isEscape}
              onClick={() => set({ mode: m.id })}
              className="min-h-11 rounded-full px-4"
            >
              {m.label}
            </Button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="html-entities-sample"
            onClick={() => setText(SAMPLE)}
          >
            Try a sample
          </Button>
          {draft.text && (
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setText('')}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {!isEscape && (
        <p className="text-xs text-muted-foreground">
          Unescape understands all three encodings at once — named, decimal &amp;#NNNN; and hex
          &amp;#xHHHH; — so the mode chips only apply to escaping.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center gap-1">
            <Label htmlFor="html-entities-input">Input</Label>
            <PasteButton target="the HTML entities tool" onPaste={setText} />
          </div>
          <Textarea
            id="html-entities-input"
            data-testid="html-entities-input"
            value={draft.text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste markup, unicode and quotes to escape — or entity-laden text to unescape…"
            aria-label="Text to escape or unescape"
            className="min-h-56 text-sm"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <Label htmlFor="html-entities-output">{isEscape ? 'Escaped' : 'Unescaped'}</Label>
            <span className="text-xs tabular-nums text-muted-foreground" role="status" aria-live="polite" data-testid="html-entities-count">
              {foundCount > 0
                ? `${foundCount} ${isEscape ? 'character' : 'entity'}${foundCount === 1 ? '' : 's'} found`
                : 'nothing to transform yet'}
            </span>
          </div>
          <Textarea
            id="html-entities-output"
            data-testid="html-entities-output"
            readOnly
            value={output}
            placeholder="The transformed text appears here live as you type."
            aria-label={`${isEscape ? 'Escaped' : 'Unescaped'} text, read-only`}
            className="min-h-56 text-sm"
          />
          <div className="mt-2">
            <Button type="button" size="sm" className="min-h-[44px]" onClick={copyOut} disabled={!output} data-testid="html-entities-copy">
              {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-1.5" data-testid="html-entities-breakdown">
        {esc && esc.first.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            First {esc.first.length} replacement{esc.first.length === 1 ? '' : 's'}:
            {esc.first.map((p, i) => (
              <span key={i} className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                {p.from} <span aria-hidden="true">→</span> {p.to}
              </span>
            ))}
          </p>
        )}
        {unesc && (unesc.first.length > 0 || unesc.unknown.length > 0) && (
          <>
            {unesc.first.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                First {unesc.first.length} decoded reference{unesc.first.length === 1 ? '' : 's'}:
                {unesc.first.map((p, i) => (
                  <span key={i} className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                    {p.raw} <span aria-hidden="true">→</span> {p.to}
                    {p.note !== 'named' && <span className="text-muted-foreground/70"> ({p.note})</span>}
                  </span>
                ))}
              </p>
            )}
            {unesc.unknown.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                Passed through untouched:
                {unesc.unknown.map((u, i) => (
                  <span key={i} className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]" title={u.why}>
                    {u.raw} <span aria-hidden="true">→</span> unchanged
                  </span>
                ))}
                — {unesc.passed} of {unesc.found} reference{unesc.found === 1 ? '' : 's'} did not decode.
              </p>
            )}
          </>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          {isEscape
            ? 'Basic covers the five markup-critical characters — the apostrophe becomes numeric \'&#39;\' in basic and all modes and \'&apos;\' in named mode. All non-ASCII additionally turns every code point above 127 into \'&#xHHHH;\'. Named uses a built-in table of 65 real HTML5 names and falls back to numeric for anything it does not know — no invented names.'
            : 'A reference only decodes with its semicolon; named lookup is case-sensitive (\'&AMP;\' stays); numeric values outside 0 – U+10FFFF, surrogates included, stay as typed.'}
        </p>
      </div>

      <PrivacyStrip detail="Both directions run in this tab as you type — the text never leaves this page. Your text autosaves to this browser only (a localStorage draft, sow-html-entities-draft-v1) and the direction and mode choices in sow-html-entities-settings-v1; Clear wipes the draft." />
    </div>
  )
}
