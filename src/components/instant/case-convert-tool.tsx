'use client'

// Case Converter — one textarea, a word tokenizer, and a grid of useful
// cases, live as you type. The tokenizer is the real work; every case row is
// built from its tokens, and the chips above the grid show the split so each
// transform can be checked by eye.
//
// Tokenizer rules, in the order they fire:
//  1. Every non-word character (spaces, dashes including – and —,
//     underscores, punctuation) ends a token.
//  2. Letter↔digit boundaries split, and digit runs stay whole
//     (route66mapper → route|66|mapper, HTML5Parser → HTML|5|Parser).
//  3. lower→upper is a hump (parseiOSDeviceID → parse|iOS|Device|ID).
//  4. The last capital of a capitals run starts a new word when TWO or more
//     lowercase letters follow it (XMLHttp → XML|Http) — that is the
//     acronym-exit rule the XMLHttpRequest split needs. A single trailing
//     lowercase letter stays with the run (URLs stays URLs), because that
//     shape is far more often a pluralized acronym than a word.
//  5. One branded exception: a bare lowercase "i" immediately followed by two
//     or more capitals rides with them (parseiOS → parse|iOS).
//  Honest limits, stated here on purpose: with no dictionary there is no way
//  to know where a glued acronym ends, so HELLOworld reads HELL|Oworld and
//  XMLHTTPRequest stays one chunk until its final hump. The acronym rules can
//  be switched off, which leaves consecutive capitals inside one word.
//
// The lowercase and UPPERCASE rows transform the raw input (trimming is a
// setting, since those rows keep the original spacing); every other row is
// built purely from the tokens above.

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DRAFT_KEY = 'sow-case-convert-draft-v1'

// Control settings (sow-case-convert-settings-v1): the two toggles, both on
// so the sample shows every rule on first load.
interface CaseSettings {
  trim: boolean
  acronyms: boolean
}

const DEFAULTS: CaseSettings = {
  trim: true,
  acronyms: true,
}

// --------------------------------------------------------------- tokenizer ---

type CharType = 'lower' | 'upper' | 'digit' | 'other'

function charType(ch: string): CharType {
  if (/[\p{Ll}\p{Lo}\p{Lm}]/u.test(ch)) return 'lower'
  if (/[\p{Lu}\p{Lt}]/u.test(ch)) return 'upper'
  if (/\p{Nd}/u.test(ch)) return 'digit'
  return 'other'
}

function tokenizeWords(text: string, acronyms: boolean): string[] {
  const tokens: string[] = []
  let cur = ''
  let prevType: CharType = 'other'
  // Set while the capitals that follow a bare "i" must ride along (iOS).
  let iRide = false
  const n = text.length
  for (let i = 0; i < n; i++) {
    const ch = text[i] ?? ''
    const type = charType(ch)
    const next = i + 1 < n ? text[i + 1] ?? '' : ''
    const nextType = next ? charType(next) : 'other'
    const next2 = i + 2 < n ? text[i + 2] ?? '' : ''
    const next2Type = next2 ? charType(next2) : 'other'

    if (type === 'other') {
      if (cur !== '') tokens.push(cur)
      cur = ''
      prevType = 'other'
      iRide = false
      continue
    }
    if (cur === '') {
      cur = ch
      prevType = type
      // Rule 5 starting a token: standalone "iOS"-style prefixes ride.
      if (acronyms && ch === 'i' && type === 'lower' && nextType === 'upper' && next2Type === 'upper') {
        iRide = true
      }
      continue
    }

    let split = false
    if (acronyms && type === 'lower' && ch === 'i' && prevType !== 'digit' && nextType === 'upper' && next2Type === 'upper') {
      // Rule 5 mid-word: parseiOS → parse | iOS.
      split = true
      iRide = true
    } else if (prevType === 'lower' && type === 'upper') {
      // Rule 3 — the hump — unless the current token is an i+caps brand token.
      if (iRide) iRide = false
      else split = true
    } else if (prevType === 'upper' && type === 'upper' && acronyms && nextType === 'lower') {
      // Rule 4 — count the lowercase letters that follow the current capital.
      let tail = 0
      for (let j = i + 1; j < n && charType(text[j] ?? '') === 'lower'; j++) tail += 1
      if (tail >= 2) split = true
    } else if (prevType === 'digit' && type !== 'digit') {
      split = true
    } else if (prevType !== 'digit' && type === 'digit') {
      split = true
    }
    if (split) tokens.push(cur)
    cur = split ? ch : cur + ch
    prevType = type
  }
  if (cur !== '') tokens.push(cur)
  return tokens
}

// --------------------------------------------------------------- transforms ---

function capFirst(t: string): string {
  return t.slice(0, 1).toUpperCase() + t.slice(1)
}

interface CaseRow {
  key: string
  label: string
  value: string
}

function buildRows(text: string, tokens: string[], trim: boolean): CaseRow[] {
  const raw = trim ? text.trim() : text
  const camel = tokens.map((t, i) => (i === 0 ? t.toLowerCase() : capFirst(t.toLowerCase()))).join('')
  const pascal = tokens.map((t) => capFirst(t.toLowerCase())).join('')
  const lowerJoin = tokens.map((t) => t.toLowerCase()).join('_')
  return [
    { key: 'camel', label: 'camelCase', value: camel },
    { key: 'pascal', label: 'PascalCase', value: pascal },
    { key: 'snake', label: 'snake_case', value: lowerJoin },
    { key: 'constant', label: 'CONSTANT_CASE', value: tokens.map((t) => t.toUpperCase()).join('_') },
    { key: 'kebab', label: 'kebab-case', value: tokens.map((t) => t.toLowerCase()).join('-') },
    { key: 'dot', label: 'dot.case', value: tokens.map((t) => t.toLowerCase()).join('.') },
    { key: 'title', label: 'Title Case', value: tokens.map((t) => capFirst(t.toLowerCase())).join(' ') },
    { key: 'sentence', label: 'Sentence case', value: tokens.length > 0 ? capFirst(tokens.map((t) => t.toLowerCase()).join(' ')) : '' },
    { key: 'lower', label: 'lowercase', value: raw.toLowerCase() },
    { key: 'upper', label: 'UPPERCASE', value: raw.toUpperCase() },
    { key: 'path', label: 'path/case', value: tokens.map((t) => t.toLowerCase()).join('/') },
    {
      key: 'count',
      label: 'Word count + split preview',
      value:
        tokens.length === 0
          ? '0 words'
          : `${tokens.length} word${tokens.length === 1 ? '' : 's'} — ${tokens.join(' · ')}`,
    },
  ]
}

// ------------------------------------------------------------------- sample ---

// Written to trip every rule: two acronyms, a digit seam, the iOS exception,
// an acronym followed by CamelCase, and a two-word acronym exit.
const SAMPLE =
  'XML HTTP request handler for route66 URLs — parseiOSDeviceID and API2Gateway read HTTPStrict headers'

interface CaseDraft {
  text: string
}

export function CaseConvertTool() {
  // Controls persist as settings; the text autosaves as a draft (both keys
  // are named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<CaseSettings>('case-convert', DEFAULTS)
  const [draft, setDraft] = useDraft<CaseDraft>(DRAFT_KEY, { text: '' })

  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))

  // Cheap pure computation per keystroke — no memoization needed.
  const tokens = tokenizeWords(draft.text, settings.acronyms)
  const rows = buildRows(draft.text, tokens, settings.trim)

  const switches: Array<{ label: string; testid: string; value: boolean; set: (v: boolean) => void }> = [
    {
      label: 'Trim the raw lowercase / UPPERCASE rows',
      testid: 'case-convert-trim',
      value: settings.trim,
      set: (v) => set({ trim: v }),
    },
    {
      label: 'Acronym handling (XMLHttp → XML | Http, parseiOS → parse | iOS)',
      testid: 'case-convert-acronyms',
      value: settings.acronyms,
      set: (v) => set({ acronyms: v }),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card p-4" role="group" aria-label="Tokenizer settings">
        <h2 className="text-sm font-semibold">Tokenizer</h2>
        {switches.map((sw) => (
          <span key={sw.testid} className="flex items-center gap-2">
            <Switch id={sw.testid} data-testid={sw.testid} checked={sw.value} onCheckedChange={sw.set} aria-label={sw.label} />
            <Label htmlFor={sw.testid} className="text-sm font-normal">
              {sw.label}
            </Label>
          </span>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="case-convert-sample"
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

      <div>
        <div className="mb-1.5 flex items-center gap-1">
          <Label htmlFor="case-convert-input">Input — names, labels, headings, anything</Label>
          <PasteButton target="the case converter" onPaste={setText} />
        </div>
        <Textarea
          id="case-convert-input"
          data-testid="case-convert-input"
          value={draft.text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a name or sentence — the grid below rebuilds live as you type."
          aria-label="Text to convert between cases"
          className="min-h-28 text-sm"
        />
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">Token split — the ground truth every row below is built from:</p>
        <div className="flex flex-wrap items-center gap-1.5" data-testid="case-convert-chips" role="status" aria-live="polite">
          {tokens.length === 0 ? (
            <span className="text-xs text-muted-foreground">the tokens appear here as you type</span>
          ) : (
            tokens.map((t, i) => (
              <span key={`${t}-${i}`} className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                {t}
              </span>
            ))
          )}
        </div>
      </div>

      <div className="max-h-96 space-y-2 overflow-y-auto pr-1" data-testid="case-convert-grid">
        {rows.map((row) => (
          <CaseRowView key={row.key} row={row} />
        ))}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground" data-testid="case-convert-footnote">
        How the splitter works: non-word characters end tokens; letter↔digit boundaries split and digit runs stay whole
        (route66mapper → route_66_mapper); lower→upper is a hump; the last capital of an acronym run starts a new word
        when two or more lowercase letters follow (XMLHttp → xml_http), while a single trailing lowercase stays with the
        run (URLs stays urls); a bare &quot;i&quot; before two or more capitals rides with them (parseiOS →
        parse_iOS). With no dictionary, a glued acronym like HELLOworld reads HELL|Oworld — the chips make every split
        visible so you can check it. Digit handling: runs like 66 never split.
      </p>

      <PrivacyStrip detail="Every case is computed in this tab as you type — the text never leaves this page. Your text autosaves to this browser only (a localStorage draft, sow-case-convert-draft-v1) and the two tokenizer toggles in sow-case-convert-settings-v1; Clear wipes the draft." />
    </div>
  )
}

function CaseRowView({ row }: { row: CaseRow }) {
  const [copied, setCopied] = useState(false)

  async function copyRow() {
    const ok = await copyWithFeedback(row.value)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="rounded-lg border bg-background px-3 py-2" data-testid={`case-convert-row-${row.key}`}>
      <div className="flex items-center gap-3">
        <p className="w-44 shrink-0 text-sm font-medium">{row.label}</p>
        <p className="min-w-0 flex-1 break-all font-mono text-xs sm:text-sm">{row.value || '—'}</p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Copy ${row.label} result`}
          disabled={!row.value}
          onClick={copyRow}
        >
          {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
        </Button>
      </div>
    </div>
  )
}
