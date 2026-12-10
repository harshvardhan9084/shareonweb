'use client'

// Accent Remover — one textarea in, a cleaned copy out: diacritics stripped
// from Latin letters only, smart quotes and dashes made straight, the ellipsis
// normalized, repeated whitespace collapsed. Every pass runs per character,
// live, as a pure function of the input; the change list records the first
// distinct replacements so the transform can be checked by eye.
//
// The diacritic rule is deliberately narrow: NFD-decompose each character and
// drop combining marks ONLY when the base is a Latin letter. Latin-script
// accents (é, ñ, ü, ç, …) come off fully; other scripts pass through untouched
// and are counted — Cyrillic й, Greek ή and CJK stay exactly as typed, and
// letters that are their own selves (ß, æ, ø, đ) are not accents, so they stay.

import { useMemo, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DRAFT_KEY = 'sow-accent-remover-draft-v1'

// Control settings (sow-accent-remover-settings-v1): the four passes, all on
// by default so the sample shows every pass working on first load.
interface AccentSettings {
  stripDiacritics: boolean
  smartPunct: boolean
  normalizeEllipsis: boolean
  collapseWhitespace: boolean
}

const DEFAULTS: AccentSettings = {
  stripDiacritics: true,
  smartPunct: true,
  normalizeEllipsis: true,
  collapseWhitespace: true,
}

const MARK_RE = /\p{M}/u
const LATIN_RE = /\p{Script=Latin}/u
// Scripts that pass through untouched when diacritics are stripped: anything
// that is not Latin, Common (punctuation, digits, symbols) or Inherited
// (combining marks that ride along with their base) counts as non-Latin.
const SCRIPT_PASSTHROUGH_RE = /[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u

// The smart-punctuation map is exactly the documented list — curly double and
// single quotes and the en/em dashes. The ellipsis has its own switch.
const PUNCT_MAP: Record<string, string> = {
  '\u201C': '"', // “
  '\u201D': '"', // ”
  '\u2018': "'", // ‘
  '\u2019': "'", // ’
  '\u2013': '-', // –
  '\u2014': '-', // —
}

const MAPPING_LINE = '“ ” → "   ·   ‘ ’ → \'   ·   — – → -   ·   … → ...'

interface CharChange {
  from: string
  to: string
}

interface TransformResult {
  output: string
  changed: number
  changes: CharChange[]
  nonLatin: number
}

function transform(text: string, s: AccentSettings): TransformResult {
  const changes: CharChange[] = []
  const seen = new Set<string>()
  let changed = 0

  // Record a replacement: always counted, listed only among the first 12
  // distinct pairs (in order of appearance) so the list stays readable.
  const record = (from: string, to: string) => {
    changed += 1
    const key = `${from}\u0000${to}`
    if (changes.length < 12 && !seen.has(key)) {
      seen.add(key)
      changes.push({ from, to })
    }
  }

  // Pass 1 — diacritics. A combining mark is dropped only when the base before
  // it was a Latin letter; a precomposed character is folded only when its NFD
  // base is Latin. Everything else passes through untouched.
  let out = ''
  let prevLatin = false
  for (const ch of text) {
    if (MARK_RE.test(ch)) {
      if (s.stripDiacritics && prevLatin) {
        // The mark belongs to the change already recorded (or counted) for its
        // Latin base — count it, emit nothing.
        changed += 1
      } else {
        out += ch
      }
      continue
    }
    const nfd = s.stripDiacritics ? ch.normalize('NFD') : ch
    if (nfd.length > 1 && LATIN_RE.test(nfd[0])) {
      const base = nfd[0]
      out += base
      record(ch, base)
      prevLatin = true
    } else {
      out += ch
      prevLatin = LATIN_RE.test(ch)
    }
  }

  // Pass 2 — smart quotes and dashes, exactly the PUNCT_MAP list.
  if (s.smartPunct) {
    let next = ''
    for (const ch of out) {
      const mapped = PUNCT_MAP[ch]
      if (mapped !== undefined) {
        next += mapped
        record(ch, mapped)
      } else {
        next += ch
      }
    }
    out = next
  }

  // Pass 3 — ellipsis: … becomes three full stops.
  if (s.normalizeEllipsis) {
    let next = ''
    for (const ch of out) {
      if (ch === '\u2026') {
        next += '...'
        record(ch, '...')
      } else {
        next += ch
      }
    }
    out = next
  }

  // Pass 4 — collapse repeated whitespace: runs of 2+ spaces/tabs (any
  // non-newline whitespace) become one space; 3+ newlines become one blank
  // line. Counted in the changed total but not listed — these are runs, not
  // single characters.
  if (s.collapseWhitespace) {
    out = out.replace(/[^\S\n]{2,}/g, (run) => {
      changed += run.length - 1
      return ' '
    })
    out = out.replace(/\n{3,}/g, (run) => {
      changed += run.length - 2
      return '\n\n'
    })
  }

  // Non-Latin characters that passed through untouched, counted only when the
  // diacritic pass is on (that is when the promise is being made).
  let nonLatin = 0
  if (s.stripDiacritics) {
    for (const ch of text) {
      if (!SCRIPT_PASSTHROUGH_RE.test(ch)) nonLatin += 1
    }
  }

  return { output: out, changed, changes, nonLatin }
}

// Sample — written to trip every pass: Latin accents across a few languages,
// smart quotes and dashes, an ellipsis, two double-space spots, and a Cyrillic
// word that must pass through untouched (the non-Latin counter reads 7).
const SAMPLE =
  'Crème brûlée at Café Belém — the sign outside said “aberto”, and underneath, in careful Cyrillic, “спасибо”. Hélène ordered the classic; Joaquín took the naïve route and asked for soup. The waiter, completely unfazed, wrote “spicy?”  on his pad… twice.  Five minutes later the crème arrived, caramelised to a shell that shattered exactly as promised. “Next time… we split one,” Hélène said — a whole one is heavier than it looks. Délicieux. We’ll come back next Sábado for the pão de mel.'

interface AccentDraft {
  text: string
}

export function AccentRemoverTool() {
  // Control settings persist; the text autosaves as a draft (both keys are
  // named in the PrivacyStrip below).
  const [settings, set] = useToolSettings<AccentSettings>('accent-remover', DEFAULTS)
  const [draft, setDraft] = useDraft<AccentDraft>(DRAFT_KEY, { text: '' })
  const text = draft.text
  // Single ingestion point: every writer folds CRLF to LF exactly once, the
  // same doctrine as text-tool.
  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))
  const [copied, setCopied] = useState(false)

  const result = useMemo(() => transform(text, settings), [text, settings])

  async function copyOut() {
    const ok = await copyWithFeedback(result.output)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  function download() {
    downloadBlob(new Blob([result.output], { type: 'text/plain;charset=utf-8' }), safeFilename('cleaned-text.txt', 'cleaned-text.txt'))
  }

  // Each entry carries its own typed setter so the patch stays a strict
  // Partial<AccentSettings> instead of a loose index-signature object.
  const switches: Array<{ label: string; testid: string; value: boolean; set: (v: boolean) => void }> = [
    {
      label: 'Strip diacritics (Latin accents only)',
      testid: 'accent-remover-strip-diacritics',
      value: settings.stripDiacritics,
      set: (v) => set({ stripDiacritics: v }),
    },
    {
      label: 'Smart quotes and dashes → straight',
      testid: 'accent-remover-smart-punct',
      value: settings.smartPunct,
      set: (v) => set({ smartPunct: v }),
    },
    {
      label: 'Normalize ellipsis (… → ...)',
      testid: 'accent-remover-ellipsis',
      value: settings.normalizeEllipsis,
      set: (v) => set({ normalizeEllipsis: v }),
    },
    {
      label: 'Collapse repeated whitespace',
      testid: 'accent-remover-collapse',
      value: settings.collapseWhitespace,
      set: (v) => set({ collapseWhitespace: v }),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3" role="group" aria-label="Cleaning passes">
          <h2 className="text-sm font-semibold">Transforms</h2>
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
              data-testid="accent-remover-sample"
              onClick={() => setText(SAMPLE)}
            >
              Try a sample
            </Button>
            {text && (
              <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setText('')}>
                Clear
              </Button>
            )}
          </div>
        </div>
        <p className="mt-2.5 font-mono text-xs text-muted-foreground" data-testid="accent-remover-map">
          {MAPPING_LINE}
          <span className="font-sans"> — each mapping follows its own switch; ß, æ and ø are letters, not accents, and stay.</span>
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center gap-1">
            <Label htmlFor="accent-remover-input">Before — paste your text</Label>
            <PasteButton target="the accent remover" onPaste={setText} />
          </div>
          <Textarea
            id="accent-remover-input"
            data-testid="accent-remover-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste text with accents, curly quotes, dashes, an ellipsis or doubled spaces…"
            aria-label="Text to clean"
            className="min-h-56 text-sm"
          />
        </div>
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="accent-remover-output">After — cleaned</Label>
            <span className="text-xs tabular-nums text-muted-foreground" data-testid="accent-remover-count" role="status" aria-live="polite">
              {result.changed} character{result.changed === 1 ? '' : 's'} changed
            </span>
          </div>
          <Textarea
            id="accent-remover-output"
            data-testid="accent-remover-output"
            readOnly
            value={result.output}
            placeholder="The cleaned text appears here live as you type."
            aria-label="Cleaned text, read-only"
            className="min-h-56 text-sm"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" size="sm" className="min-h-[44px]" data-testid="accent-remover-copy" onClick={copyOut} disabled={!result.output}>
              {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-[44px]"
              data-testid="accent-remover-download"
              onClick={download}
              disabled={!result.output}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download .txt
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-1.5" data-testid="accent-remover-changes">
        {result.changes.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            First {result.changes.length} replacement{result.changes.length === 1 ? '' : 's'}:
            {result.changes.map((c, i) => (
              <span key={i} className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                {c.from} <span aria-hidden="true">→</span> {c.to}
              </span>
            ))}
          </p>
        )}
        {settings.stripDiacritics && result.nonLatin > 0 && (
          <p className="text-xs text-muted-foreground" data-testid="accent-remover-non-latin">
            {result.nonLatin} non-Latin character{result.nonLatin === 1 ? '' : 's'} passed through untouched — their
            accents belong to other scripts, so they are left alone.
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Latin-script accents strip fully; distinct letters (ß, æ, ø, đ) are not accents and stay. Whitespace
          collapsing counts toward the changed total but is not listed — those are runs, not single characters.
        </p>
      </div>

      <PrivacyStrip detail="Every pass runs in this tab as you type — the text never leaves this page. Your text autosaves to this browser only (a localStorage draft, sow-accent-remover-draft-v1) and the four switch choices in sow-accent-remover-settings-v1; Clear wipes the draft." />
    </div>
  )
}
