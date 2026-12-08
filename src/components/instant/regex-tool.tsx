'use client'

// Regex Studio — live testing against the real JavaScript RegExp engine.
// Invalid patterns are caught and explained; zero-length matches are stepped
// past explicitly so /a*/g cannot wedge the page in an infinite loop. A small
// local lexer breaks the pattern into chips with plain-English captions, so
// every token explains itself the way regex101 does. All matching happens in
// this tab — logs and tokens pasted here go nowhere.

import { useEffect, useMemo, useState } from 'react'
import { Check, Eraser, Link2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { cn } from '@/lib/utils'

const FLAGS = [
  { id: 'g', label: 'g — global (all matches)' },
  { id: 'i', label: 'i — ignore case' },
  { id: 'm', label: 'm — multiline (^ $ per line)' },
  { id: 's', label: 's — dot matches newlines' },
  { id: 'u', label: 'u — unicode mode' },
  { id: 'y', label: 'y — sticky (match at lastIndex only)' },
] as const

const PATTERNS: Array<{ name: string; pattern: string; sample: string; flags: string }> = [
  { name: 'E-mail (practical)', pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.]{2,}', sample: 'Contact ada@example.com or team+news@company.co.uk — not "bob@".', flags: 'g' },
  { name: 'URL', pattern: 'https?://[^\\s<>"\']+', sample: 'Docs at https://example.com/docs and http://sub.example.org/x?q=1.', flags: 'g' },
  { name: 'ISO date (YYYY-MM-DD)', pattern: '\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])', sample: 'Launch 2026-03-14, fallback 2026-03-30, typo 2026-13-99.', flags: 'g' },
  { name: 'Hex color', pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b', sample: 'Palette: #f7a #FF7A45 #FF7A45FF and the invalid #12345.', flags: 'g' },
  { name: 'IPv4', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', sample: 'Hosts: 192.168.1.1, 10.0.0.255, 999.1.1.1 is rejected.', flags: 'g' },
  { name: 'Duplicate word', pattern: '\\b(\\w+)\\s+\\1\\b', sample: 'This this sentence has has repeated words that that repeat.', flags: 'gim' },
  { name: 'Time HH:MM', pattern: '([01]?\\d|2[0-3]):([0-5]\\d)', sample: 'Meet at 9:30, backup at 14:05, never at 24:61.', flags: 'g' },
  { name: 'HTML tag', pattern: '<([a-z][a-z0-9]*)\\b[^>]*>(.*?)</\\1>', sample: '<p>Hello <b>world</b></p> and <div>block</div>.', flags: 'gis' },
]

const CHEATSHEET: Array<{ group: string; items: Array<[string, string]> }> = [
  {
    group: 'Characters',
    items: [['.', 'any character except newline'], ['\\d \\w \\s', 'digit, word character, whitespace'], ['\\D \\W \\S', 'the negations'], ['[abc]', 'a, b or c'], ['[^abc]', 'anything but a, b, c'], ['[a-z]', 'a range']],
  },
  {
    group: 'Quantifiers',
    items: [['* + ?', '0+, 1+, 0 or 1 (greedy)'], ['*? +? ??', 'lazy versions'], ['{2} {2,} {2,5}', 'exact, at-least, between']],
  },
  {
    group: 'Position',
    items: [['^ $', 'start / end (line with m)'], ['\\b \\B', 'word boundary / not one']],
  },
  {
    group: 'Groups',
    items: [['(…)', 'capturing group'], ['(?:…)', 'non-capturing'], ['(?<name>…)', 'named group'], ['\\1 $1', 'backreference / replacement'], ['a|b', 'alternation']],
  },
  {
    group: 'Lookaround',
    items: [['(?=…)', 'lookahead'], ['(?!…)', 'negative lookahead'], ['(?<=…)', 'lookbehind'], ['(?<!…)', 'negative lookbehind']],
  },
]

// --- share links -------------------------------------------------------------
// Permalinks in the URL hash (#r=...): pattern, flags, test string and
// replacement encode as versioned base64url UTF-8 — no server, nothing
// transmitted, the link carries the whole state. The '#r=' prefix keeps these
// links distinct from the playground's '#p=' links. A pasted link wins over
// the defaults below; the hash is then stripped the same way the playground
// does it, because the inputs now carry the state and reloads keep it.
interface RegexSharePayload {
  v: 1
  p: string
  f: string
  t: string
  x: string
}

const SHARE_HASH_PREFIX = '#r='
const VALID_FLAGS = 'gimsuy'

/** execCommand fallback for environments where the async clipboard API
 * rejects (older browsers, some webviews) — select-and-copy off-screen. */
function legacyCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  // chunked so a long test string cannot blow the argument limit of
  // String.fromCharCode with a single spread call
  let bin = ''
  const CHUNK = 0x8000
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK))
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlToBytes(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function buildShareHash(pattern: string, flags: string, input: string, replace: string): string {
  const payload: RegexSharePayload = { v: 1, p: pattern, f: flags, t: input, x: replace }
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  return `${SHARE_HASH_PREFIX}${bytesToBase64Url(bytes)}`
}

/** Returns the state a share link carries, or null when the hash is absent,
 * malformed, or a version this build does not speak — the caller then simply
 * ignores it and the page keeps its defaults. Unknown flag letters are
 * dropped rather than trusted. */
function parseShareHash(hash: string): RegexSharePayload | null {
  if (!hash.startsWith(SHARE_HASH_PREFIX)) return null
  try {
    const decoded = new TextDecoder().decode(base64UrlToBytes(hash.slice(SHARE_HASH_PREFIX.length)))
    const p = JSON.parse(decoded) as RegexSharePayload
    if (p.v !== 1 || typeof p.p !== 'string' || typeof p.f !== 'string' || typeof p.t !== 'string' || typeof p.x !== 'string') return null
    const flags = Array.from(new Set(p.f.split('').filter((c) => VALID_FLAGS.includes(c)))).join('')
    return { v: 1, p: p.p, f: flags, t: p.t, x: p.x }
  } catch {
    return null
  }
}

// --- plain-English tokenizer -------------------------------------------------
//
// regex101 explains every token; this is the local, dependency-free version.
// It is a lexer, not a validator: it walks the pattern left to right and
// captions what it sees, so it keeps working on patterns the RegExp engine
// rejects. Pure function — pattern in, tokens out, no state — which keeps it
// trivial to test in isolation.

type TokenKind =
  | 'literal'
  | 'escape'
  | 'class'
  | 'dot'
  | 'anchor'
  | 'quantifier'
  | 'group'
  | 'alternation'
  | 'backref'

export interface RegexToken {
  text: string
  kind: TokenKind
  caption: string
  detail: string
}

const ESCAPE_INFO: Record<string, { kind: TokenKind; caption: string; detail: string }> = {
  d: { kind: 'class', caption: 'digit — 0-9', detail: 'Matches one digit, the same as [0-9].' },
  D: { kind: 'class', caption: 'non-digit', detail: 'Matches one character that is NOT a digit — the inverse of \\d.' },
  w: { kind: 'class', caption: 'word character', detail: 'Matches a letter, digit or underscore — great for identifiers, wrong for names with spaces.' },
  W: { kind: 'class', caption: 'non-word character', detail: 'Matches anything that is not a letter, digit or underscore.' },
  s: { kind: 'class', caption: 'whitespace', detail: 'Matches one space, tab, newline or similar invisible character.' },
  S: { kind: 'class', caption: 'non-whitespace', detail: 'Matches one visible character.' },
  b: { kind: 'anchor', caption: 'word boundary', detail: 'Matches a position, not a character: the edge between a word character and a non-word character.' },
  B: { kind: 'anchor', caption: 'not a word boundary', detail: 'Matches a position that is NOT at the edge of a word.' },
  n: { kind: 'escape', caption: 'newline', detail: 'Matches the line-break character.' },
  t: { kind: 'escape', caption: 'tab', detail: 'Matches the tab character.' },
  r: { kind: 'escape', caption: 'carriage return', detail: 'Matches the carriage return — the first half of a Windows \\r\\n line break.' },
  f: { kind: 'escape', caption: 'form feed', detail: 'Matches the form-feed control character.' },
  v: { kind: 'escape', caption: 'vertical tab', detail: 'Matches the vertical-tab control character.' },
  0: { kind: 'escape', caption: 'null character', detail: 'Matches the NUL character.' },
  '\\': { kind: 'escape', caption: 'escaped backslash — matches \\ itself', detail: 'Two backslashes in a row match one literal backslash.' },
}

export function tokenizePattern(pattern: string): RegexToken[] {
  const tokens: RegexToken[] = []
  let groups = 0 // capturing groups seen so far, so $N captions line up
  let depth = 0 // open parens, so a stray ')' can be called out honestly
  let lit = '' // consecutive literal characters share one chip
  let i = 0

  const flushLiteral = () => {
    if (!lit) return
    tokens.push({
      text: lit,
      kind: 'literal',
      caption: lit.length === 1 ? 'literal — matches itself' : `literal — matches ${JSON.stringify(lit)} exactly`,
      detail: `Matches the text ${JSON.stringify(lit)} character for character — nothing in this run is special.`,
    })
    lit = ''
  }

  while (i < pattern.length) {
    const ch = pattern[i]

    if (ch === '\\') {
      flushLiteral()
      const next = pattern[i + 1]
      if (next === undefined) {
        tokens.push({ text: '\\', kind: 'escape', caption: 'trailing backslash — pattern is incomplete', detail: 'A backslash at the very end escapes nothing; the RegExp engine will reject this pattern.' })
        i += 1
        continue
      }
      if (next >= '1' && next <= '9') {
        tokens.push({
          text: pattern.slice(i, i + 2),
          kind: 'backref',
          caption: `backreference — group ${next}'s text again`,
          detail: `Matches the exact text capturing group ${next} matched earlier — not the pattern inside it.`,
        })
        i += 2
        continue
      }
      if (next === 'k') {
        tokens.push({ text: pattern.slice(i, i + 2), kind: 'backref', caption: 'named backreference', detail: 'Matches the text a named group (?<name>…) captured, referenced by name.' })
        i += 2
        continue
      }
      if (next === 'x' || next === 'u') {
        // \xHH and \uHHHH / \u{HHHH}: pull the hex digits into the same chip
        let end: number
        if (next === 'x') {
          end = Math.min(i + 4, pattern.length)
        } else if (pattern[i + 2] === '{') {
          const close = pattern.indexOf('}', i + 3)
          end = close === -1 ? pattern.length : close + 1
        } else {
          end = Math.min(i + 6, pattern.length)
        }
        tokens.push({ text: pattern.slice(i, end), kind: 'escape', caption: next === 'x' ? 'hex escape' : 'unicode escape', detail: 'Matches one character chosen by its hexadecimal code point.' })
        i = end
        continue
      }
      const known = ESCAPE_INFO[next]
      if (known) {
        tokens.push({ text: pattern.slice(i, i + 2), kind: known.kind, caption: known.caption, detail: known.detail })
        i += 2
        continue
      }
      // Unknown escape — sensible generic caption instead of crashing.
      tokens.push({
        text: pattern.slice(i, i + 2),
        kind: 'escape',
        caption: `escape — matches "${next}" literally`,
        detail: `The backslash removes any special meaning; this matches the character ${JSON.stringify(next)} itself.`,
      })
      i += 2
      continue
    }

    if (ch === '.') {
      flushLiteral()
      tokens.push({ text: '.', kind: 'dot', caption: 'dot — any character except newline', detail: 'Matches one character of almost any kind; with the s flag it matches line breaks too.' })
      i += 1
      continue
    }

    if (ch === '^' || ch === '$') {
      flushLiteral()
      tokens.push({
        text: ch,
        kind: 'anchor',
        caption: ch === '^' ? 'anchor — start of string' : 'anchor — end of string',
        detail: ch === '^'
          ? 'The match must begin exactly here. With the m flag, also at the start of every line.'
          : 'The match must end exactly here. With the m flag, also at the end of every line.',
      })
      i += 1
      continue
    }

    if (ch === '[') {
      flushLiteral()
      // copy through to the closing ], honouring escapes and a leading ^
      let j = i + 1
      let negated = false
      if (pattern[j] === '^') {
        negated = true
        j += 1
      }
      let closed = false
      while (j < pattern.length) {
        if (pattern[j] === '\\') {
          j += 2
          continue
        }
        if (pattern[j] === ']') {
          closed = true
          break
        }
        j += 1
      }
      const end = closed ? j + 1 : pattern.length
      const text = pattern.slice(i, end)
      const content = text.slice(1, closed ? -1 : undefined).replace(/^\^/, '')
      const shown = content.length > 40 ? `${content.slice(0, 40)}…` : content
      tokens.push({
        text,
        kind: 'class',
        caption: negated ? 'negated class — one character NOT in the set' : 'character class — one character from the set',
        detail: `Matches one character ${negated ? 'outside' : 'inside'} ${JSON.stringify(shown)}.${closed ? '' : ' The class never closes, so the RegExp engine will reject this pattern.'} Ranges like a-z and shorthands like \\d work inside.`,
      })
      i = end
      continue
    }

    if (ch === '{') {
      flushLiteral()
      const m = /^\{(\d+)(,(\d+)?)?\}/.exec(pattern.slice(i))
      if (m) {
        let text = m[0]
        let lazy = false
        if (pattern[i + text.length] === '?') {
          text += '?'
          lazy = true
        }
        const mode = lazy ? 'lazy' : 'greedy'
        const caption = m[2] === undefined
          ? `quantifier — exactly ${m[1]}`
          : m[3] === undefined
            ? `quantifier — ${m[1]} or more (${mode})`
            : `quantifier — ${m[1]} to ${m[3]} (${mode})`
        tokens.push({ text, kind: 'quantifier', caption, detail: lazy ? 'Repeats the previous item, taking as FEW as possible so the rest of the pattern can still match.' : 'Repeats the previous item, taking as many as the rest of the pattern allows.' })
        i += text.length
        continue
      }
      // not a valid quantifier — engines read a bare { as a literal character
      lit += ch
      i += 1
      continue
    }

    if (ch === '*' || ch === '+' || ch === '?') {
      flushLiteral()
      let text = ch
      let lazy = false
      if (pattern[i + 1] === '?') {
        text += '?'
        lazy = true
      }
      const words = ch === '*' ? '0 or more' : ch === '+' ? '1 or more' : '0 or 1'
      tokens.push({
        text,
        kind: 'quantifier',
        caption: `quantifier — ${words} (${lazy ? 'lazy' : 'greedy'})`,
        detail: lazy
          ? `Repeats the previous item ${words} times, taking as FEW as possible so the rest of the pattern can still match.`
          : `Repeats the previous item ${words} times, taking as many as the rest of the pattern allows.`,
      })
      i += text.length
      continue
    }

    if (ch === '(') {
      flushLiteral()
      let text = '('
      let caption = ''
      let detail = ''
      if (pattern.startsWith('(?:', i)) {
        text = '(?:'
        caption = 'non-capturing group — groups, saves nothing'
        detail = 'Keeps parts together for quantifiers and alternation without spending a $N capture slot.'
      } else if (pattern.startsWith('(?=', i)) {
        text = '(?='
        caption = 'lookahead — must match ahead, consumes nothing'
        detail = 'The pattern inside must match right after this point, but it is not counted as part of the match.'
      } else if (pattern.startsWith('(?!', i)) {
        text = '(?!'
        caption = 'negative lookahead — must NOT match ahead'
        detail = 'The match only succeeds if the pattern inside does NOT appear right after this point.'
      } else if (pattern.startsWith('(?<=', i)) {
        text = '(?<='
        caption = 'lookbehind — must match behind, consumes nothing'
        detail = 'The pattern inside must appear immediately before this point, without being included in the match.'
      } else if (pattern.startsWith('(?<!', i)) {
        text = '(?<!'
        caption = 'negative lookbehind — must NOT match behind'
        detail = 'The match only succeeds if the pattern inside does NOT appear immediately before this point.'
      } else if (pattern.startsWith('(?<', i) && pattern[i + 3] !== '=' && pattern[i + 3] !== '!') {
        const close = pattern.indexOf('>', i + 3)
        if (close !== -1) {
          text = pattern.slice(i, close + 1)
          groups += 1
          caption = `named group — saves as $<${text.slice(3, -1)}>`
          detail = `Capturing group ${groups} with a name: reuse it as $<${text.slice(3, -1)}> in the replacement or \\k<…> in the pattern.`
        }
        // unterminated (?< — falls through to a plain capturing group; the
        // pattern is invalid either way, but the lexer keeps walking
      }
      if (!caption) {
        groups += 1
        caption = `capturing group — saves as $${groups}`
        detail = `Everything matched inside the parentheses is remembered and can be reused as $${groups} in the replacement or \\${groups} in the pattern.`
      }
      tokens.push({ text, kind: 'group', caption, detail })
      depth += 1
      i += text.length
      continue
    }

    if (ch === ')') {
      flushLiteral()
      if (depth > 0) {
        depth -= 1
        tokens.push({ text: ')', kind: 'group', caption: 'group close — ends the group above', detail: 'Closes the most recent open group; a quantifier after it applies to the whole group.' })
      } else {
        tokens.push({ text: ')', kind: 'group', caption: "stray ')' — no group is open", detail: 'There is no matching ( before this, so the RegExp engine will reject the pattern.' })
      }
      i += 1
      continue
    }

    if (ch === '|') {
      flushLiteral()
      tokens.push({ text: '|', kind: 'alternation', caption: 'alternation — either side can match', detail: 'Tries the left branch first; if it fails, backtracks and tries the right branch.' })
      i += 1
      continue
    }

    // everything else is a plain literal character, including ] } / and ,
    lit += ch
    i += 1
  }

  flushLiteral()
  return tokens
}

const TOKEN_CLASS: Record<TokenKind, string> = {
  literal: 'text-foreground',
  escape: 'text-foreground',
  class: 'text-emerald-700 dark:text-emerald-400',
  dot: 'text-emerald-700 dark:text-emerald-400',
  anchor: 'text-rose-700 dark:text-rose-400',
  quantifier: 'text-amber-700 dark:text-amber-400',
  group: 'text-primary',
  alternation: 'text-primary',
  backref: 'text-primary',
}

interface MatchRow {
  index: number
  end: number
  text: string
  groups: Array<string | undefined>
  named: Record<string, string | undefined>
  line: number
}

interface MatchResult {
  rows: MatchRow[]
  error: string
  timedOut: boolean
}

/**
 * Walk every match of `re` over `input`, time-budgeted.
 *
 * Self-contained ON PURPOSE: the body is serialized into the matching Web
 * Worker with Function.prototype.toString(), so it must not close over
 * anything from this module and must stick to syntax that serializes
 * verbatim (no arrow callbacks, no `??`, no for..of).
 *
 * ReDoS guard: a catastrophic pattern cannot be interrupted inside a single
 * exec() call — the worker watchdog kills the whole thread for that — but a
 * pattern that is merely slow per match bails HERE between iterations with
 * the rows found so far, instead of burning the whole budget silently.
 */
function collectMatches(re: RegExp, input: string, startedAt: number, budgetMs: number): MatchResult {
  const rows: MatchRow[] = []
  try {
    const flags = re.flags.indexOf('g') === -1 ? re.flags + 'g' : re.flags
    const global = new RegExp(re.source, flags)
    const lineStarts: number[] = [0]
    for (let i = 0; i < input.length; i++) if (input.charCodeAt(i) === 10) lineStarts.push(i + 1)
    let guard = 0
    let line = 1
    let ls = 1 // index into lineStarts; matches advance monotonically
    let m: RegExpExecArray | null
    while ((m = global.exec(input)) !== null) {
      // zero-length match: force the engine past it, the standard trick
      if (m[0].length === 0) {
        global.lastIndex++
        if (global.lastIndex > input.length) break
        continue
      }
      // line = 1 + the number of line starts at or before the match. The
      // lineStarts[0] sentinel (0) is never counted — the old loop started
      // at the sentinel, so every line number printed one too high.
      while (ls < lineStarts.length && lineStarts[ls] <= m.index) { line++; ls++ }
      rows.push({
        index: m.index,
        end: m.index + m[0].length,
        text: m[0],
        groups: m.slice(1),
        named: m.groups || {},
        line: line,
      })
      if (Date.now() - startedAt > budgetMs) {
        return {
          rows: rows,
          error: 'Stopped after 1.5s — the pattern is too slow for this input. Refine the pattern or use a shorter test string.',
          timedOut: true,
        }
      }
      if (++guard > 20000) return { rows: rows, error: 'Stopped after 20,000 matches — refine the pattern.', timedOut: false }
    }
    return { rows: rows, error: '', timedOut: false }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Matching failed'
    return { rows: [], error: msg, timedOut: false }
  }
}

/** Time budget for one matching run — both the worker's between-iteration
 *  check and the main-thread watchdog use it. */
const MATCH_BUDGET_MS = 1500
const TIMEOUT_MSG = 'Stopped after 1.5s — the pattern is too slow for this input. Refine the pattern or use a shorter test string.'

// Regex matching runs OUTSIDE the render path in a throwaway Web Worker so
// catastrophic backtracking — (a+)+$ against "aaaa…b" — can be stopped by a
// watchdog instead of freezing the tab. The draft autosaves (sow-regex-v1),
// so an unguarded synchronous run would repeat the freeze on every load with
// no way to recover; with the worker the tab stays responsive and the page
// reports the bail honestly. collectMatches is serialized into the worker
// source so the two implementations cannot drift apart.
let regexWorkerUrl: string | null | undefined // undefined = not built yet, null = unavailable

function getRegexWorkerUrl(): string | null {
  if (regexWorkerUrl !== undefined) return regexWorkerUrl
  try {
    const src =
      'var collectMatches = ' + collectMatches.toString() + ';\n' +
      'self.onmessage = function (e) {\n' +
      '  var res = { rows: [], error: "Matching failed", timedOut: false }\n' +
      '  var replaced = ""\n' +
      '  try {\n' +
      '    res = collectMatches(new RegExp(e.data.source, e.data.flags), e.data.input, Date.now(), ' + MATCH_BUDGET_MS + ')\n' +
      '    if (!res.timedOut) {\n' +
      '      try { replaced = e.data.input.replace(new RegExp(e.data.source, e.data.flags), e.data.replacement) } catch (err) { /* replacement stays empty */ }\n' +
      '    }\n' +
      '  } catch (err) {\n' +
      '    res = { rows: [], error: err && err.message ? err.message : "Matching failed", timedOut: false }\n' +
      '  }\n' +
      '  self.postMessage({ rows: res.rows, error: res.error, replaced: replaced })\n' +
      '}'
    regexWorkerUrl = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))
  } catch {
    regexWorkerUrl = null
  }
  return regexWorkerUrl
}

interface RegexDraft {
  pattern: string
  input: string
}

const DEFAULT_PATTERN = '\\b(\\w+)\\s+\\1\\b'
const DEFAULT_INPUT = 'This sentence has has repeated words that that repeat.\nNames: ada@example.com, site https://example.com/docs'

const DRAFT_KEY = 'sow-regex-v1'

export function RegexTool() {
  const [draft, setDraft, { reset: resetDraft }] = useDraft<RegexDraft>(
    DRAFT_KEY,
    { pattern: DEFAULT_PATTERN, input: DEFAULT_INPUT },
  )
  const { pattern, input } = draft
  const patchDraft = (p: Partial<RegexDraft>) => setDraft((d) => ({ ...d, ...p }))
  const [flagsOn, setFlagsOn] = useState<Record<string, boolean>>({ g: true, i: false, m: false, s: false, u: false, y: false })
  const [replace, setReplace] = useState('$1')
  // which chip is selected, by index into the current token list
  const [selectedToken, setSelectedToken] = useState<number | null>(null)
  const [copiedShare, setCopiedShare] = useState(false)

  // A pasted share link wins over the defaults: opening a link someone sent is
  // an explicit intent to see THAT pattern, so it is applied once on mount and
  // the hash is then stripped from the URL. A malformed or foreign hash is
  // ignored without breaking anything — the defaults simply stay.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const shared = parseShareHash(window.location.hash)
      if (!shared) return
      setDraft((d) => ({ ...d, pattern: shared.p }))
      setFlagsOn({ g: shared.f.includes('g'), i: shared.f.includes('i'), m: shared.f.includes('m'), s: shared.f.includes('s'), u: shared.f.includes('u'), y: shared.f.includes('y') })
      setDraft((d) => ({ ...d, input: shared.t }))
      setReplace(shared.x)
      setSelectedToken(null)
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }, 40)
    return () => window.clearTimeout(t)
  }, [setDraft])

  const flagStr = FLAGS.filter((f) => flagsOn[f.id]).map((f) => f.id).join('')

  const compiled = useMemo(() => {
    if (!pattern) return { ok: false as const, error: '' }
    try {
      return { ok: true as const, re: new RegExp(pattern, flagStr) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message.replace(/^Invalid regular expression: /, '') : 'Invalid pattern' }
    }
  }, [pattern, flagStr])

  // The lexer runs on the raw pattern, independent of `compiled` — a lexer,
  // not a validator, so it keeps explaining tokens even when the RegExp
  // engine rejects the pattern.
  const tokens = useMemo(() => tokenizePattern(pattern), [pattern])
  const selected = selectedToken !== null ? tokens[selectedToken] : undefined

  // Matching and the replace preview run OUTSIDE render (worker + watchdog,
  // see getRegexWorkerUrl above) — render only reads the latest results.
  const [matches, setMatches] = useState<{ rows: MatchRow[]; error: string }>({ rows: [], error: '' })
  const [replaced, setReplaced] = useState('')

  useEffect(() => {
    if (!compiled.ok || !input) {
      /* eslint-disable react-hooks/set-state-in-effect -- stale-result reset must land synchronously before the early return; the live path sets state only from the deferred worker callback */
      setMatches({ rows: [], error: '' })
      setReplaced('')
      /* eslint-enable react-hooks/set-state-in-effect */
      return
    }
    let settled = false
    let worker: Worker | null = null
    let watchdog: number | null = null
    const finish = (rows: MatchRow[], error: string, rep: string) => {
      if (settled) return
      settled = true
      if (watchdog !== null) window.clearTimeout(watchdog)
      setMatches({ rows, error })
      setReplaced(rep)
      worker?.terminate()
    }
    // Deferred probe (house style): the run starts after the paint, never
    // during render.
    const t = window.setTimeout(() => {
      const url = getRegexWorkerUrl()
      if (url === null || typeof Worker === 'undefined') {
        // No worker support: best effort, still outside render. The
        // between-iteration budget check catches slow-per-match patterns; a
        // single hanging exec() cannot be interrupted without a thread.
        const res = collectMatches(compiled.re, input, Date.now(), MATCH_BUDGET_MS)
        let rep = ''
        if (!res.timedOut) {
          try { rep = input.replace(compiled.re, replace) } catch { /* leave empty */ }
        }
        finish(res.rows, res.error, rep)
        return
      }
      try {
        worker = new Worker(url)
        worker.onmessage = (ev: MessageEvent) => {
          const d = ev.data as { rows?: MatchRow[]; error?: string; replaced?: string }
          finish(d.rows ?? [], d.error ?? '', d.replaced ?? '')
        }
        worker.onerror = () => finish([], 'Matching failed in this browser — the pattern may be too heavy for it.', '')
        // Watchdog: one exec() stuck in catastrophic backtracking never
        // reaches the worker's own budget check, so the thread is terminated.
        // The tab stays responsive and the autosaved draft cannot wedge it.
        watchdog = window.setTimeout(() => {
          worker?.terminate()
          finish([], TIMEOUT_MSG, '')
        }, MATCH_BUDGET_MS + 400)
        worker.postMessage({ source: compiled.re.source, flags: compiled.re.flags, replacement: replace, input })
      } catch {
        finish([], 'Matching failed in this browser — the pattern may be too heavy for it.', '')
      }
    }, 0)
    return () => {
      window.clearTimeout(t)
      if (watchdog !== null) window.clearTimeout(watchdog)
      settled = true
      worker?.terminate()
    }
  }, [compiled, input, replace])

  // highlighted input: segments around matches
  const highlighted = useMemo(() => {
    if (!compiled.ok || matches.rows.length === 0) return [{ text: input, hit: false }]
    const parts: Array<{ text: string; hit: boolean }> = []
    let cursor = 0
    for (const m of matches.rows) {
      if (m.index > cursor) parts.push({ text: input.slice(cursor, m.index), hit: false })
      parts.push({ text: input.slice(m.index, m.end), hit: true })
      cursor = m.end
    }
    if (cursor < input.length) parts.push({ text: input.slice(cursor), hit: false })
    return parts
  }, [compiled, input, matches])

  const applyPattern = (p: string, f: string) => {
    patchDraft({ pattern: p })
    setSelectedToken(null)
    setFlagsOn({ g: f.includes('g'), i: f.includes('i'), m: f.includes('m'), s: f.includes('s'), u: f.includes('u'), y: f.includes('y') })
  }

  // Share link: pattern + flags + test string + replacement encode into the
  // URL hash and the link lands on the clipboard. Same honest failure path as
  // the playground tool — if the clipboard is unreachable, say so and point
  // at the browser bar instead of pretending it worked.
  const onShareClick = () => {
    const hash = buildShareHash(pattern, flagStr, input, replace)
    const url = `${window.location.origin}${window.location.pathname}${hash}`
    const done = () => {
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 1600)
    }
    const failed = () => {
      window.alert('Could not reach the clipboard — copy the address from the browser bar instead; the shared pattern is the #r= part of the link.')
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => {
        if (!legacyCopy(url)) failed()
      })
    } else if (!legacyCopy(url)) {
      failed()
    }
  }

  const clearAll = () => {
    resetDraft()
    setSelectedToken(null)
    setFlagsOn({ g: true, i: false, m: false, s: false, u: false, y: false })
    setReplace('$1')
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        {/* pattern row */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] flex-1">
            <Label htmlFor="rx-pattern">Pattern</Label>
            <div className="mt-1.5 flex items-center rounded-lg border bg-muted/40 font-mono text-sm focus-within:ring-1 focus-within:ring-ring">
              <span className="pl-3 text-muted-foreground">/</span>
              <Input
                id="rx-pattern"
                value={pattern}
                onChange={(e) => { patchDraft({ pattern: e.target.value }); setSelectedToken(null) }}
                className="h-10 border-0 bg-transparent font-mono focus-visible:ring-0"
                spellCheck={false}
                autoComplete="off"
              />
              <span className="text-muted-foreground">/{flagStr}</span>
              <span className="w-2" />
            </div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pb-1">
            {FLAGS.map((f) => (
              <label key={f.id} className="flex items-center gap-1.5 text-xs" title={f.label}>
                <Switch
                  checked={flagsOn[f.id]}
                  onCheckedChange={(v) => setFlagsOn((s) => ({ ...s, [f.id]: v }))}
                  aria-label={`Flag ${f.label}`}
                />
                <span className="font-mono font-semibold">{f.id}</span>
              </label>
            ))}
          </div>
        </div>
        {!compiled.ok && compiled.error && (
          <p className="mt-2 text-sm text-destructive" role="alert">Invalid pattern — {compiled.error}</p>
        )}

        {/* token breakdown — the lexer above walks the raw pattern and captions each chip */}
        {tokens.length > 0 && (
          <div className="mt-3 rounded-lg border bg-muted/30 p-3">
            <div className="flex items-baseline justify-between">
              <h3 className="text-xs font-semibold">Token breakdown</h3>
              <span className="text-[10px] text-muted-foreground">click a token for the long version</span>
            </div>
            <div
              className="mt-2 flex max-h-56 flex-wrap items-start gap-x-1.5 gap-y-3 overflow-y-auto [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border"
              aria-label="Pattern tokens explained"
            >
              {tokens.map((t, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedToken(i === selectedToken ? null : i)}
                    aria-pressed={selectedToken === i}
                    className={cn(
                      'flex min-h-11 w-full items-center justify-center break-all rounded-lg border px-2 py-1 text-center font-mono text-xs leading-4 transition-colors',
                      selectedToken === i ? 'border-primary bg-primary/10' : 'border-border bg-background hover:bg-muted',
                      TOKEN_CLASS[t.kind],
                    )}
                  >
                    {t.text}
                  </button>
                  <span className="w-28 text-center text-[10px] leading-tight text-muted-foreground">{t.caption}</span>
                </div>
              ))}
            </div>
            {selected && (
              <p className="mt-2 border-t pt-2 text-xs leading-relaxed" aria-live="polite">
                <code className="break-all font-mono font-semibold text-foreground">{selected.text}</code>
                <span className="font-medium text-foreground"> — {selected.caption}.</span>{' '}
                <span className="text-muted-foreground">{selected.detail}</span>
              </p>
            )}
          </div>
        )}

        {/* input */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label htmlFor="rx-input">Test string</Label>
              <PasteButton target="the test string" onPaste={(t) => patchDraft({ input: t })} />
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
              <Eraser className="size-3.5" aria-hidden="true" /> Clear all
            </Button>
          </div>
          <Textarea id="rx-input" value={input} onChange={(e) => patchDraft({ input: e.target.value })} rows={5} className="mt-1.5 font-mono text-sm" spellCheck={false} />
        </div>

        <PrivacyStrip detail="Matching runs on the browser's own RegExp engine in this tab. Whatever you paste — logs, tokens, customer rows — stays on this device; the pattern and the test string autosave here too (a localStorage draft), so a reload keeps them, and Clear all wipes the draft." />
      </div>

      {compiled.ok && (
        <>
          {/* highlighted matches */}
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold">Matches</h2>
              <span className="text-xs text-muted-foreground">{matches.rows.length} match{matches.rows.length === 1 ? '' : 'es'}</span>
            </div>
            {matches.error && <p className="mt-2 text-sm text-destructive">{matches.error}</p>}
            <div tabIndex={0} className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 font-mono text-sm leading-relaxed" aria-label="Test string with matches highlighted, scrollable">
              {highlighted.map((p, i) =>
                p.hit ? (
                  <mark key={i} className="rounded bg-primary/25 px-0.5 text-foreground">{p.text}</mark>
                ) : (
                  <span key={i}>{p.text}</span>
                ),
              )}
            </div>
            {matches.rows.length > 0 && (
              <div tabIndex={0} aria-label="Match table, scrollable" className="mt-3 max-h-80 overflow-y-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th scope="col" className="px-3 py-2 font-medium">#</th>
                      <th scope="col" className="px-3 py-2 font-medium">Position</th>
                      <th scope="col" className="px-3 py-2 font-medium">Line</th>
                      <th scope="col" className="px-3 py-2 font-medium">Match</th>
                      <th scope="col" className="px-3 py-2 font-medium">Groups</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {matches.rows.slice(0, 200).map((m, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="px-3 py-1.5 text-muted-foreground">{i + 1}</td>
                        <td className="px-3 py-1.5 tabular-nums">{m.index}–{m.end}</td>
                        <td className="px-3 py-1.5 tabular-nums">{m.line}</td>
                        <td className="max-w-[200px] truncate px-3 py-1.5">{m.text}</td>
                        <td className="px-3 py-1.5 text-xs">
                          {m.groups.length === 0 && Object.keys(m.named).length === 0 ? (
                            <span className="text-muted-foreground">—</span>
                          ) : (
                            <>
                              {m.groups.map((g, gi) => (
                                <span key={gi} className="mr-2">
                                  ${gi + 1}: <span className={cn(g === undefined && 'text-muted-foreground')}>{g === undefined ? '∅' : g}</span>
                                </span>
                              ))}
                              {Object.entries(m.named).map(([k, v]) => (
                                <span key={k} className="mr-2">
                                  $&lt;{k}&gt;: <span className={cn(v === undefined && 'text-muted-foreground')}>{v === undefined ? '∅' : v}</span>
                                </span>
                              ))}
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* replace preview */}
          <div className="rounded-xl border bg-card p-4 sm:p-5" data-testid="regex-subst">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Replace preview — String.replace semantics</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="regex-share"
                onClick={onShareClick}
                aria-label="Copy a share link encoding the pattern, flags, test string and replacement"
              >
                {copiedShare ? (
                  <>
                    <Check className="size-3.5" aria-hidden="true" /> Copied
                  </>
                ) : (
                  <>
                    <Link2 className="size-3.5" aria-hidden="true" /> Copy share link
                  </>
                )}
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              The share link encodes the pattern, flags, test string and this replacement into the URL (#r=…) — nothing is uploaded.
            </p>
            <div className="mt-3 grid gap-3 lg:grid-cols-[280px_1fr]">
              <div>
                <Label htmlFor="rx-replace">Replacement ($1, $&lt;name&gt;, $&amp; …)</Label>
                <Input id="rx-replace" value={replace} onChange={(e) => setReplace(e.target.value)} className="mt-1.5 font-mono text-sm" spellCheck={false} />
              </div>
              <div>
                <Label>Result</Label>
                <div tabIndex={0} className="mt-1.5 max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 font-mono text-sm" aria-label="Replace result, scrollable">
                  {replaced || <span className="text-muted-foreground">—</span>}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* library */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Pattern library — click to load</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {PATTERNS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => { applyPattern(p.pattern, p.flags); setDraft((d) => ({ ...d, input: d.input || p.sample })) }}
              className="rounded-full border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
              title={p.pattern}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* cheatsheet */}
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Cheatsheet</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CHEATSHEET.map((g) => (
            <div key={g.group}>
              <p className="text-xs font-semibold text-primary">{g.group}</p>
              <ul className="mt-1.5 space-y-1">
                {g.items.map(([sym, meaning]) => (
                  <li key={sym} className="flex gap-2 text-xs">
                    <code className="shrink-0 font-mono font-semibold">{sym}</code>
                    <span className="text-muted-foreground">{meaning}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
