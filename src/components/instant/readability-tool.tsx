'use client'

// Readability Panel — live counts, six classic readability formulas and a
// "what to tighten" panel, all a pure function of the textarea: same text in,
// same numbers out, nothing transmitted. The syllable engine below is a
// documented heuristic (vowel groups, silent-e handling, minimum one) — close
// enough for trend, not for phonetics — and the page says so wherever its
// numbers land.

import { useMemo, useState } from 'react'
import { Check, ChevronDown, Copy, Scissors } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useDraft } from '@/hooks/use-draft'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// Control settings (sow-readability-settings-v1): just the formulas-disclosure
// state. Module-scope constant, per the settings hook's contract — stored
// settings merge over it, so a field added later can never arrive undefined.
const DEFAULTS = { showFormulas: false }

const DRAFT_KEY = 'sow-readability-draft-v1'

// ---------------------------------------------------------------------------
// Tokenizing, sentences, syllables
//
// Words: letters and digits plus internal apostrophes and hyphens, so "don't"
// and "well-known" stay single tokens. Sentences: split on . ! ? runs followed
// by whitespace or end-of-text, empties dropped; a text with no terminal
// punctuation is one sentence, and the UI says so.
//
// SYLLABLE HEURISTIC (deliberate, documented): count vowel-group runs
// ([aeiouy]+) per word, subtract one for a trailing silent 'e' (unless the
// word ends in 'le'), minimum 1. It is not a dictionary — every score built
// on it is labeled as an approximation on the page.
// ---------------------------------------------------------------------------
const TOKEN_RE = /[\p{L}\p{N}'’-]+/gu

function tokenize(text: string): string[] {
  return text.toLowerCase().match(TOKEN_RE) ?? []
}

function countSyllables(raw: string): number {
  const w = raw.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 1
  let groups = w.match(/[aeiouy]+/g)?.length ?? 0
  if (w.endsWith('e') && !w.endsWith('le') && groups > 1) groups -= 1
  return Math.max(1, groups)
}

function splitSentences(text: string): string[] {
  return text
    .split(/[.!?]+(?:\s+|$)/)
    .map((s) => s.trim())
    .filter((s) => s !== '')
}

// ---------------------------------------------------------------------------
// "What to tighten" heuristics
//
// -ly adverbs: tokens ending in 'ly' minus a short blocklist of words that
// merely end in those letters (only, family, apply, …).
// Passives: ROUGH DETECTION ONLY — "was/were" followed within two words by
// something ending in -ed or -en, minus another blocklist (then, open,
// indeed, red, …). Both are flags for a second read, not parses; the panel
// labels them as such.
// ---------------------------------------------------------------------------
const LY_NON_ADVERBS = new Set([
  'only', 'early', 'family', 'apply', 'reply', 'supply', 'rely', 'holy', 'ally',
  'italy', 'july', 'assembly', 'belly', 'jelly', 'holly', 'bully', 'dolly',
  'lily', 'folly', 'multiply', 'imply',
])

const PARTICIPLE_BLOCK = new Set([
  'then', 'when', 'ten', 'often', 'even', 'again', 'green', 'between', 'open',
  'seven', 'eleven', 'children', 'men', 'women', 'hen', 'pen', 'den', 'listen',
  'kitchen', 'chicken', 'garden', 'wooden', 'golden', 'sudden', 'melon',
  'lemon', 'linen', 'alien', 'need', 'seed', 'deed', 'breed', 'indeed',
  'proceed', 'exceed', 'succeed', 'red', 'bed', 'fed', 'led', 'wed',
])

const PASSIVE_RE = /\b(?:was|were)\s+\p{L}+(?:\s+\p{L}+){0,2}/gu
const ENDS_ED_EN = /(?:ed|en)$/

function findLyAdverbs(tokens: string[]): string[] {
  return tokens.filter((t) => {
    const bare = t.toLowerCase().replace(/[^a-z]/g, '')
    return bare.length > 3 && bare.endsWith('ly') && !LY_NON_ADVERBS.has(bare)
  })
}

function findPassives(text: string): string[] {
  const hits: string[] = []
  for (const m of text.matchAll(PASSIVE_RE)) {
    const parts = m[0].split(/\s+/)
    for (let i = 1; i < parts.length; i++) {
      const bare = parts[i].toLowerCase().replace(/[^a-z]/g, '')
      if (ENDS_ED_EN.test(bare) && !PARTICIPLE_BLOCK.has(bare)) {
        // Trim the fragment to the participle itself: "was shipped quietly on"
        // reads as "was shipped".
        hits.push(`${parts[0]} ${parts.slice(1, i + 1).join(' ')}`)
        break
      }
    }
  }
  return hits
}

function fleschLabel(score: number): string {
  if (score > 100) return 'Very easy'
  if (score < 0) return 'Very difficult'
  if (score >= 90) return 'Very easy'
  if (score >= 80) return 'Easy'
  if (score >= 70) return 'Fairly easy'
  if (score >= 60) return 'Plain English'
  if (score >= 50) return 'Fairly difficult'
  if (score >= 30) return 'Difficult'
  return 'Very difficult'
}

// The plain-English band table, shown with the Flesch formula in the
// disclosure — 60–69 reads as plain English, and so on down the scale.
const FLESCH_BANDS: Array<[string, string]> = [
  ['90–100', 'Very easy'],
  ['80–89', 'Easy'],
  ['70–79', 'Fairly easy'],
  ['60–69', 'Plain English'],
  ['50–59', 'Fairly difficult'],
  ['30–49', 'Difficult'],
  ['0–29', 'Very difficult'],
]

// Each formula verbatim — what the panel computes is exactly what is printed.
const FORMULAS: Array<{ name: string; formula: string }> = [
  { name: 'Flesch Reading Ease', formula: '206.835 − 1.015 × (words ÷ sentences) − 84.6 × (syllables ÷ words)' },
  { name: 'Flesch–Kincaid Grade', formula: '0.39 × (words ÷ sentences) + 11.8 × (syllables ÷ words) − 15.59' },
  { name: 'Gunning Fog', formula: '0.4 × ((words ÷ sentences) + 100 × (complex words ÷ words)) — complex words are the 3-syllable-plus ones' },
  { name: 'SMOG', formula: '1.0430 × √(polysyllables × (30 ÷ sentences)) + 3.1291 — polysyllables are 3+ syllables, counted over the whole text rather than McLaughlin’s three 10-sentence samples' },
  { name: 'Coleman–Liau', formula: '0.0588 × (letters per 100 words) − 0.296 × (sentences per 100 words) − 15.8' },
  { name: 'Automated Readability Index', formula: '4.71 × (characters ÷ words) + 0.5 × (words ÷ sentences) − 21.43 — characters are letters and digits' },
]

// Sample — written for this panel: a mix of long and short sentences with a
// passive, a handful of -ly adverbs and real syllable variety, so the scores
// and the tighten panel both have something honest to point at.
const SAMPLE =
  'The new export pipeline was shipped quietly on Tuesday, and it immediately changed how the team works. Files that previously required a manual, error-prone, hand-edited sequence of steps are now assembled automatically from the same notes, and the difference is noticeable within the first hour of use. People noticed. The panel keeps a running count of exports, flags anything that failed, and retries once before giving up entirely. Because every step is logged, a failed export can be traced to the exact request that produced it, which removes most of the guessing that used to happen after a bad afternoon. It is not perfect yet, but it is dramatically better than what came before, and the team says the same thing every single week.'

interface ReadabilityDraft {
  text: string
}

export function ReadabilityTool() {
  // Control settings persist; the text autosaves as a draft (both keys are
  // named in the PrivacyStrip below).
  const [settings, set] = useToolSettings('readability', DEFAULTS)
  const { showFormulas } = settings
  const [draft, setDraft] = useDraft<ReadabilityDraft>(DRAFT_KEY, { text: '' })
  const text = draft.text
  // Single ingestion point, same doctrine as text-tool: every writer (typing,
  // PasteButton, sample, clear) folds CRLF to LF exactly once. This key is new
  // and only ever written through here, so no legacy-draft fix-up is needed.
  const setText = (v: string) => setDraft((d) => ({ ...d, text: v.replace(/\r\n?/g, '\n') }))
  const [copied, setCopied] = useState(false)

  const analysis = useMemo(() => {
    const tokens = tokenize(text)
    const words = tokens.length
    const syllables = tokens.reduce((sum, t) => sum + countSyllables(t), 0)
    const sentenceList = splitSentences(text)
    const sentences = sentenceList.length
    const paragraphs = text.trim() ? text.split(/\n\s*\n/).filter((p) => p.trim()).length : 0
    const chars = [...text].length
    // Letters and digits — the "characters" both Coleman–Liau and ARI consume.
    const letters = (text.match(/[\p{L}\p{N}]/gu) ?? []).length
    const complex = tokens.filter((t) => countSyllables(t) >= 3).length
    const readable = words > 0 && sentences > 0
    const wps = readable ? words / sentences : 0
    const spw = words > 0 ? syllables / words : 0
    const per100 = words > 0 ? 100 / words : 0

    const scores = readable
      ? {
          flesch: 206.835 - 1.015 * wps - 84.6 * spw,
          kincaid: 0.39 * wps + 11.8 * spw - 15.59,
          fog: 0.4 * (wps + (100 * complex) / words),
          smog: 1.043 * Math.sqrt(complex * (30 / sentences)) + 3.1291,
          colemanLiau: 0.0588 * (letters * per100) - 0.296 * (sentences * per100) - 15.8,
          ari: 4.71 * (letters / words) + 0.5 * wps - 21.43,
        }
      : null

    const longest = sentenceList
      .map((s) => ({ text: s, words: tokenize(s).length }))
      .sort((a, b) => b.words - a.words)
      .slice(0, 3)

    const lyAdverbs = findLyAdverbs(tokens)
    const passives = findPassives(text)

    return {
      hasText: text.trim() !== '',
      hasPunctuation: /[.!?]/.test(text),
      words,
      sentences,
      paragraphs,
      chars,
      avgWps: readable ? wps.toFixed(1) : null,
      avgSpw: words > 0 ? spw.toFixed(2) : null,
      scores,
      longest: longest.filter((s) => s.words > 0),
      lyCount: lyAdverbs.length,
      lyExamples: [...new Set(lyAdverbs.map((t) => t.toLowerCase()))].slice(0, 5),
      passiveCount: passives.length,
      passiveExamples: [...new Set(passives)].slice(0, 5),
    }
  }, [text])

  const gradeBadge = (v: number): string => (v < 1 ? 'below grade 1' : `≈ grade ${Math.max(1, Math.round(v))}`)

  const scoreCards: Array<{ key: string; name: string; value: number | null; badge?: string; note: string }> =
    analysis.scores
      ? [
          {
            key: 'flesch',
            name: 'Flesch Reading Ease',
            value: analysis.scores.flesch,
            badge: fleschLabel(analysis.scores.flesch),
            note: '60–69 reads as plain English — the full band table is under “Show the formulas”.',
          },
          {
            key: 'kincaid',
            name: 'Flesch–Kincaid Grade',
            value: analysis.scores.kincaid,
            badge: gradeBadge(analysis.scores.kincaid),
            note: 'The US school grade that can read the text; below grade 1 means just that.',
          },
          {
            key: 'fog',
            name: 'Gunning Fog',
            value: analysis.scores.fog,
            badge: gradeBadge(analysis.scores.fog),
            note: 'Years of education; complex words are the 3-syllable-plus ones.',
          },
          {
            key: 'smog',
            name: 'SMOG',
            value: analysis.scores.smog,
            badge: gradeBadge(analysis.scores.smog),
            note: 'Polysyllables counted over the whole text, not the classic 30-sentence sample.',
          },
          {
            key: 'coleman',
            name: 'Coleman–Liau',
            value: analysis.scores.colemanLiau,
            badge: gradeBadge(analysis.scores.colemanLiau),
            note: 'Letters and sentences per 100 words — no syllable count involved.',
          },
          {
            key: 'ari',
            name: 'Automated Readability Index',
            value: analysis.scores.ari,
            badge: gradeBadge(analysis.scores.ari),
            note: 'Characters (letters and digits) per word, plus words per sentence.',
          },
        ]
      : []

  function buildReport(): string {
    const a = analysis
    const lines: string[] = []
    lines.push('Readability report')
    if (a.scores && a.avgWps && a.avgSpw) {
      lines.push(`Words ${a.words} · Sentences ${a.sentences} · Paragraphs ${a.paragraphs} · Characters ${a.chars}`)
      lines.push(`Avg words/sentence ${a.avgWps} · Avg syllables/word ${a.avgSpw}`)
      lines.push(`Flesch Reading Ease: ${a.scores.flesch.toFixed(1)} (${fleschLabel(a.scores.flesch)})`)
      lines.push(`Flesch–Kincaid Grade: ${a.scores.kincaid.toFixed(1)}`)
      lines.push(`Gunning Fog: ${a.scores.fog.toFixed(1)}`)
      lines.push(`SMOG: ${a.scores.smog.toFixed(1)}`)
      lines.push(`Coleman–Liau: ${a.scores.colemanLiau.toFixed(1)}`)
      lines.push(`Automated Readability Index: ${a.scores.ari.toFixed(1)}`)
    } else {
      lines.push('No readable text yet — add sentences to fill the report.')
    }
    lines.push('')
    lines.push('What to tighten')
    for (const s of a.longest) lines.push(`- longest sentence (${s.words} words): "${s.text}"`)
    lines.push(
      `- ${a.lyCount} word(s) ending in -ly${a.lyExamples.length ? ` (e.g. ${a.lyExamples.join(', ')})` : ''}`,
    )
    lines.push(
      `- rough passive detection: ${a.passiveCount} match(es) of "was/were + participle-like word"${
        a.passiveExamples.length ? ` (e.g. ${a.passiveExamples.join('; ')})` : ''
      }`,
    )
    lines.push('')
    lines.push('Syllables come from a vowel-group heuristic — treat the scores as approximations, not phonetics.')
    return lines.join('\n')
  }

  async function copyReport() {
    const ok = await copyWithFeedback(buildReport())
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  const metricCards: Array<[string, string | number]> = [
    ['Words', analysis.words],
    ['Sentences', analysis.sentences],
    ['Paragraphs', analysis.paragraphs],
    ['Characters', analysis.chars],
    ['Avg words / sentence', analysis.avgWps ?? '—'],
    ['Avg syllables / word', analysis.avgSpw ?? '—'],
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Label htmlFor="readability-input">Your text</Label>
          <PasteButton target="the readability panel" onPaste={setText} />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="readability-sample"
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
      <Textarea
        id="readability-input"
        data-testid="readability-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste or type the text you want scored — every number below updates live as you type."
        aria-label="Text to analyse"
        className="min-h-40 text-sm"
      />

      {analysis.hasText && !analysis.hasPunctuation && (
        <p role="note" className="text-xs text-amber-700 dark:text-amber-500">
          No ending punctuation found — the whole text is counted as one sentence.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-live="polite" data-testid="readability-metrics">
        {metricCards.map(([label, value]) => (
          <div key={label} className="rounded-lg border bg-card px-3 py-2 text-center">
            <p className="text-sm font-semibold tabular-nums">{value}</p>
            <p className="text-[11px] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <Collapsible open={showFormulas} onOpenChange={(v) => set({ showFormulas: v })}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold">Scores</h2>
          <span className="text-xs text-muted-foreground">all six share the same syllable heuristic</span>
          <div className="ml-auto flex items-center gap-2">
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                data-testid="readability-formulas-toggle"
                aria-expanded={showFormulas}
              >
                <ChevronDown
                  className={cn('size-3.5 transition-transform', showFormulas && 'rotate-180')}
                  aria-hidden="true"
                />
                {showFormulas ? 'Hide the formulas' : 'Show the formulas'}
              </Button>
            </CollapsibleTrigger>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[44px]"
              data-testid="readability-copy"
              onClick={copyReport}
            >
              {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy report'}
            </Button>
          </div>
        </div>
        <CollapsibleContent>
          <div className="mt-3 rounded-xl border bg-card p-4" data-testid="readability-formulas">
            <ul className="space-y-2.5">
              {FORMULAS.map((f) => (
                <li key={f.name}>
                  <p className="text-sm font-medium">{f.name}</p>
                  <p className="font-mono text-xs leading-relaxed text-muted-foreground">{f.formula}</p>
                </li>
              ))}
            </ul>
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground">Flesch Reading Ease bands</p>
              <div className="mt-1.5 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
                {FLESCH_BANDS.map(([range, label]) => (
                  <p key={range} className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="tabular-nums text-muted-foreground">{range}</span>
                    <span>{label}</span>
                  </p>
                ))}
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Every syllable count on this page is a syllable heuristic — vowel groups per word, minus a trailing
              silent e (unless the word ends in &ldquo;le&rdquo;), minimum one — close enough for trend, not for
              phonetics.
            </p>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <div role="status" aria-live="polite" data-testid="readability-scores" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {scoreCards.length === 0 ? (
          <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
            Add a sentence or two — the six scores appear here, computed live in this tab.
          </p>
        ) : (
          scoreCards.map((c) => (
            <div key={c.key} data-testid={`readability-score-${c.key}`} className="rounded-lg border bg-background p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs text-muted-foreground">{c.name}</p>
                {c.badge && <Badge variant="secondary">{c.badge}</Badge>}
              </div>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
                {c.value === null ? '—' : c.value.toFixed(1)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.note}</p>
            </div>
          ))
        )}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        All six scores run on the same syllable heuristic, not a dictionary — treat them as approximations, especially
        on short texts.
      </p>

      <div className="rounded-xl border bg-card p-4" data-testid="readability-tighten">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Scissors className="size-4 text-muted-foreground" aria-hidden="true" />
          What to tighten
        </h2>
        {!analysis.hasText ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Type or paste text — the longest sentences, the -ly adverbs and a rough passive count show up here as you
            type.
          </p>
        ) : (
          <div className="mt-3 space-y-4 text-sm">
            {analysis.longest.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Top {analysis.longest.length} longest sentences</p>
                <ul className="mt-1.5 space-y-1.5">
                  {analysis.longest.map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs tabular-nums text-muted-foreground">
                        {s.words}w
                      </span>
                      <span className="leading-relaxed">{s.text.length > 110 ? `${s.text.slice(0, 110)}…` : s.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p>
              <span className="font-medium tabular-nums">{analysis.lyCount}</span> word(s) ending in{' '}
              <span className="font-mono text-xs">-ly</span>
              {analysis.lyExamples.length > 0 && (
                <span className="text-muted-foreground"> — {analysis.lyExamples.join(', ')}</span>
              )}
              <span className="block text-xs text-muted-foreground">
                Words ending in -ly minus a short blocklist of non-adverbs (only, family, apply, …) — a heuristic.
              </span>
            </p>
            <p>
              <span className="font-medium tabular-nums">{analysis.passiveCount}</span> rough passive match(es)
              {analysis.passiveExamples.length > 0 && (
                <span className="text-muted-foreground">
                  {' '}
                  — {analysis.passiveExamples.map((p) => `"${p}"`).join(', ')}
                </span>
              )}
              <span className="block text-xs text-muted-foreground">
                Rough passive detection: &ldquo;was/were&rdquo; followed within two words by something ending in -ed or
                -en. A flag for a second read, not a parse.
              </span>
            </p>
          </div>
        )}
      </div>

      <PrivacyStrip detail="Every number on this page is computed in this tab as you type — the text never leaves this page. Your text autosaves to this browser only (a localStorage draft, sow-readability-draft-v1) and your formulas-disclosure choice in sow-readability-settings-v1; Clear wipes the draft." />
    </div>
  )
}
