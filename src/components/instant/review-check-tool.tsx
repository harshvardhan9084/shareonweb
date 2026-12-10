'use client'

// Review Authenticity Check — a transparent heuristic scorecard for the
// textual signals people associate with inauthentic reviews.
//
// THE HONESTY LINE, which also sits at the top of the page: a heuristic, not
// a verdict. Nothing here detects anything — nine transparent meters score
// textual patterns (exclamation marks, caps, superlatives, generic
// adjectives, missing first-person detail, missing specifics, repeated
// phrases, punctuation runs, unusual length), and two of them are trust
// signals whose HIGH side is reassuring. The blend's weights are shown, the
// thresholds are shown, and the meters are deliberately neutral gray — a
// red meter would claim a certainty this tool does not have.
//
// One review at a time (stated on the page). The text is tab memory only:
// no payload autosave, nothing transmitted. Only the show-weights toggle
// persists (sow-review-check-settings-v1).

import { useMemo, useState } from 'react'
import { Check, Copy, SearchCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

const DEFAULTS = {
  showWeights: true,
}

const HONESTY_LINE =
  'A heuristic, not a verdict: this scores textual signals people associate with inauthentic reviews. A high signal score means worth a closer look — never proof.'

// --- built-in word lists -----------------------------------------------------
// 23 superlatives and 20 generic adjectives, hand-curated; the page states
// the sizes instead of pretending at completeness.
const SUPERLATIVES = new Set([
  'best', 'worst', 'amazing', 'incredible', 'perfect', 'masterpiece', 'flawless',
  'unbelievable', 'greatest', 'finest', 'ultimate', 'epic', 'phenomenal',
  'spectacular', 'extraordinary', 'legendary', 'unreal', 'insane', 'stunning',
  'breathtaking', 'brilliant', 'superb', 'outstanding',
])

const GENERIC = new Set([
  'great', 'good', 'nice', 'awesome', 'terrible', 'awful', 'bad', 'horrible',
  'fantastic', 'excellent', 'decent', 'fine', 'solid', 'lovely', 'pleasant',
  'wonderful', 'boring', 'disappointing', 'mediocre', 'disgusting',
])

const FIRST_PERSON = new Set(['i', 'me', 'my', 'mine', 'myself', 'we', 'us', 'our', 'ours', 'ourselves'])

const TIME_UNITS = new Set([
  'min', 'mins', 'minute', 'minutes', 'hour', 'hours', 'hr', 'hrs',
  'day', 'days', 'week', 'weeks', 'month', 'months', 'year', 'years', 'am', 'pm',
])
const WEEKDAYS = new Set(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])
const MONTHS = new Set([
  'january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december',
])
const TIME_WORDS = new Set(['yesterday', 'today', 'tonight', 'morning', 'afternoon', 'evening', 'noon', 'midnight'])

// --- samples -----------------------------------------------------------------
// Two built-in reviews: the hype one scores high on the suspicion signals,
// the specific one scores low — switchable, nothing fetched.
const SAMPLE_HYPE =
  'AMAZING!!! Absolutely the BEST cafe EVER!!! The coffee was incredible, the staff was perfect, the vibe was the BEST!!! Five stars!!! Best decision ever, truly the greatest place in the whole world!!! Incredible amazing perfect!!!'

const SAMPLE_SPECIFIC =
  'I stopped in on Tuesday around 8am and ordered a flat white and a banana bread. The flat white took about 6 minutes and cost $4.50, which felt fair. ' +
  'The banana bread was slightly dry at the edges but the middle was good. One of the staff refilled my water twice without being asked. I would come back if I am nearby, though I would not go out of my way.'

// --- text plumbing -----------------------------------------------------------
const TOKEN_RE = /[\p{L}\p{N}]+/gu

function tokensOf(sentence: string): string[] {
  return sentence.match(TOKEN_RE) ?? []
}

function sentencesOf(text: string): string[] {
  // Split after terminal punctuation, keeping it for the quoted flags; text
  // without punctuation is one sentence, and the UI works either way.
  return text
    .split(/(?<=[.!?])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean)
}

function isAllCaps(token: string): boolean {
  return token.length >= 2 && /\p{L}/u.test(token) && token === token.toUpperCase()
}

/** Count the specificity markers in one sentence: digit runs, capitalized
 *  words that are not the sentence's first word (brand-like), and time
 *  references (units, weekdays, months, yesterday/today/…). */
function specificityCount(sentence: string, toks: string[]): number {
  const numbers = (sentence.match(/\d+(?:[.,]\d+)?/g) ?? []).length
  let brandlike = 0
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]
    if (i > 0 && t.length >= 2 && /\p{L}/u.test(t) && t !== t.toLowerCase() && t !== t.toUpperCase()) brandlike++
  }
  let timeRefs = 0
  for (const t of toks) {
    const l = t.toLowerCase()
    if (TIME_UNITS.has(l) || WEEKDAYS.has(l) || MONTHS.has(l) || TIME_WORDS.has(l)) timeRefs++
  }
  return numbers + brandlike + timeRefs
}

// --- signals -----------------------------------------------------------------
type SignalKey =
  | 'exclamation'
  | 'caps'
  | 'superlatives'
  | 'generic'
  | 'firstPerson'
  | 'specificity'
  | 'repeats'
  | 'runs'
  | 'length'

const SIGNAL_NAMES: Record<SignalKey, string> = {
  exclamation: 'Exclamation density',
  caps: 'ALL-CAPS words',
  superlatives: 'Superlatives',
  generic: 'Generic adjectives',
  firstPerson: 'First-person pronouns',
  specificity: 'Specificity',
  repeats: 'Repeated phrases',
  runs: 'Punctuation runs',
  length: 'Length vs typical',
}

/** The blend. Trust signals are shown raw but enter INVERTED: a strong
 *  first-person or specificity meter pulls the overall score DOWN. */
const WEIGHTS: Array<{ key: SignalKey; weight: number; direction: 'suspicion' | 'trust' }> = [
  { key: 'exclamation', weight: 15, direction: 'suspicion' },
  { key: 'caps', weight: 10, direction: 'suspicion' },
  { key: 'superlatives', weight: 15, direction: 'suspicion' },
  { key: 'generic', weight: 10, direction: 'suspicion' },
  { key: 'firstPerson', weight: 15, direction: 'trust' },
  { key: 'specificity', weight: 15, direction: 'trust' },
  { key: 'repeats', weight: 10, direction: 'suspicion' },
  { key: 'runs', weight: 5, direction: 'suspicion' },
  { key: 'length', weight: 5, direction: 'suspicion' },
]

interface SignalResult {
  key: SignalKey
  /** The meter position, 0-100. */
  score: number
  /** One plain-English line with the computed value. */
  reason: string
  /** The normalization, shown so nobody has to trust the number blindly. */
  threshold: string
  /** Sentence index for the flag list, when one can be attributed. */
  sentence?: number
  /** Quoted evidence (e.g. the repeated phrase). */
  evidence?: string
}

/** Raw measures normalized so `notable` lands at the 50 mark and double it
 *  saturates at 100 — every threshold below is stated in this unit. */
function ratioScore(raw: number, notable: number): number {
  return Math.min(100, Math.round((raw / notable) * 50))
}

function per100(hits: number, words: number): string {
  return words > 0 ? ((hits / words) * 100).toFixed(1) : '0.0'
}

interface SentenceStats {
  exclam: number
  caps: number
  superlative: number
  generic: number
  firstPerson: number
  specificity: number
  runs: number
}

interface Analysis {
  words: number
  sentences: string[]
  signals: SignalResult[]
  overall: number
}

function analyze(text: string): Analysis {
  const sentences = sentencesOf(text)
  const toks = sentences.map(tokensOf)
  const words = toks.reduce((sum, t) => sum + t.length, 0)

  const stats: SentenceStats[] = sentences.map((s, i) => {
    const t = toks[i]
    const lower = t.map((w) => w.toLowerCase())
    return {
      exclam: (s.match(/!/g) ?? []).length,
      caps: t.filter(isAllCaps).length,
      superlative: lower.filter((w) => SUPERLATIVES.has(w)).length,
      generic: lower.filter((w) => GENERIC.has(w)).length,
      firstPerson: lower.filter((w) => FIRST_PERSON.has(w)).length,
      specificity: specificityCount(s, t),
      runs: (s.match(/[!?]{3,}/g) ?? []).length,
    }
  })

  // Repeated 3-grams, counted within sentences and mapped back to the first
  // sentence that used them, so the flag list can quote the evidence.
  const grams = new Map<string, number[]>()
  toks.forEach((t, si) => {
    for (let i = 0; i + 3 <= t.length; i++) {
      const gram = t.slice(i, i + 3).map((w) => w.toLowerCase()).join(' ')
      const hit = grams.get(gram)
      if (hit) hit.push(si)
      else grams.set(gram, [si])
    }
  })
  const totalGrams = [...grams.values()].reduce((sum, v) => sum + v.length, 0)
  const dupGrams = [...grams.values()].reduce((sum, v) => sum + Math.max(0, v.length - 1), 0)
  const repeatedGram = [...grams.entries()].find(([, v]) => v.length > 1)
  const repeatPct = totalGrams > 0 ? (dupGrams / totalGrams) * 100 : 0

  const sum = (k: keyof SentenceStats) => stats.reduce((acc, s) => acc + s[k], 0)
  const bestSentence = (k: keyof SentenceStats) => {
    let best = -1
    let bestIdx: number | undefined
    stats.forEach((s, i) => {
      if (s[k] > best) {
        best = s[k]
        bestIdx = i
      }
    })
    return best > 0 ? bestIdx : undefined
  }

  const exclam = sum('exclam')
  const caps = sum('caps')
  const superlative = sum('superlative')
  const generic = sum('generic')
  const firstPerson = sum('firstPerson')
  const specificity = sum('specificity')
  const runs = sum('runs')

  // Length: zero inside the 25–500 band; rises toward both edges.
  const lengthScore =
    words < 25
      ? Math.round(50 + ((25 - words) / 25) * 50)
      : words > 500
        ? Math.round(50 + Math.min(1, (words - 500) / 500) * 50)
        : 0

  const signals: SignalResult[] = [
    {
      key: 'exclamation',
      score: ratioScore(words > 0 ? (exclam / words) * 100 : 0, 4),
      reason: `${exclam} exclamation mark${exclam === 1 ? '' : 's'} in ${words} words (${per100(exclam, words)} per 100 words) — short reviews make this spike easily.`,
      threshold: 'mid-point (50) at 4 per 100 words',
      sentence: bestSentence('exclam'),
    },
    {
      key: 'caps',
      score: ratioScore(words > 0 ? (caps / words) * 100 : 0, 5),
      reason: `${caps} all-caps word${caps === 1 ? '' : 's'} (${per100(caps, words)}% of words) — shouting caps are a classic hype marker.`,
      threshold: 'mid-point at 5% of words',
      sentence: bestSentence('caps'),
    },
    {
      key: 'superlatives',
      score: ratioScore(words > 0 ? (superlative / words) * 100 : 0, 3),
      reason: `${superlative} from the built-in list of ${SUPERLATIVES.size} superlatives (${per100(superlative, words)} per 100 words) — best, perfect, incredible and friends.`,
      threshold: 'mid-point at 3 per 100 words',
      sentence: bestSentence('superlative'),
    },
    {
      key: 'generic',
      score: ratioScore(words > 0 ? (generic / words) * 100 : 0, 8),
      reason: `${generic} from the built-in list of ${GENERIC.size} generic adjectives (${per100(generic, words)} per 100 words) — great, good, nice could describe anything.`,
      threshold: 'mid-point at 8 per 100 words',
      sentence: bestSentence('generic'),
    },
    {
      key: 'firstPerson',
      score: ratioScore(words > 0 ? (firstPerson / words) * 100 : 0, 4),
      reason: `${firstPerson} first-person pronoun${firstPerson === 1 ? '' : 's'} (${per100(firstPerson, words)} per 100 words) — genuinely personal reviews usually score higher here, so low is the suspicious side.`,
      threshold: 'mid-point at 4 per 100 words — trust signal, inverted in the blend',
      sentence: bestSentence('firstPerson'),
    },
    {
      key: 'specificity',
      score: ratioScore(words > 0 ? (specificity / words) * 100 : 0, 2.5),
      reason: `${specificity} concrete marker${specificity === 1 ? '' : 's'} (${per100(specificity, words)} per 100 words) — numbers, prices, capitalized names, time references.`,
      threshold: 'mid-point at 2.5 per 100 words — trust signal, inverted in the blend',
      sentence: bestSentence('specificity'),
    },
    {
      key: 'repeats',
      score: ratioScore(repeatPct, 5),
      reason: `${repeatPct.toFixed(1)}% of 3-word sequences repeat${repeatedGram ? ` — e.g. "${repeatedGram[0]}"` : ''}.`,
      threshold: 'mid-point at 5% repeated 3-grams',
      sentence: repeatedGram?.[1][0],
      evidence: repeatedGram?.[0],
    },
    {
      key: 'runs',
      score: Math.min(100, runs * 50),
      reason: `${runs} punctuation run${runs === 1 ? '' : 's'} of three or more (!!! / ???).`,
      threshold: 'mid-point at one run',
      sentence: bestSentence('runs'),
    },
    {
      key: 'length',
      score: lengthScore,
      reason: `${words} words — typical reviews run 25–500; very short ones are hard to judge and very long ones are unusual.`,
      threshold: 'zero inside 25–500 words; rises toward both edges',
    },
  ]

  const byKey = new Map(signals.map((s) => [s.key, s]))
  const overall = Math.round(
    WEIGHTS.reduce((acc, w) => {
      const s = byKey.get(w.key)
      if (!s) return acc
      const contribution = w.direction === 'trust' ? 100 - s.score : s.score
      return acc + w.weight * contribution
    }, 0) / 100,
  )

  return { words, sentences, signals, overall }
}

// --- neutral meter -----------------------------------------------------------
function Meter({ value, tall = false }: { value: number; tall?: boolean }) {
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-muted', tall ? 'h-3' : 'h-2')}
      role="presentation"
      aria-hidden="true"
      title="Neutral by design — the color does not grade the review"
    >
      <div
        // Deliberately neutral (foreground, not red/green): the color must not
        // imply a verdict — stated on the page next to the overall meter.
        className="h-full rounded-full bg-foreground/60"
        style={{ width: `${Math.min(100, Math.max(value === 0 ? 0 : 2, value))}%` }}
      />
    </div>
  )
}

export function ReviewCheckTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('review-check', DEFAULTS)
  const { showWeights } = settings
  const [copied, setCopied] = useState(false)

  const analysis = useMemo(() => analyze(text), [text])
  const { signals, overall, words, sentences } = analysis

  // Flags: the 3 strongest meters that can point at a sentence, quoted.
  const flags = useMemo(() => {
    const out: Array<{ signal: SignalResult; quote: string }> = []
    for (const s of [...signals].sort((a, b) => b.score - a.score)) {
      if (out.length === 3) break
      if (s.sentence === undefined) continue
      const quote = sentences[s.sentence]
      if (!quote) continue
      out.push({ signal: s, quote: quote.length > 220 ? quote.slice(0, 220) + '…' : quote })
    }
    return out
  }, [signals, sentences])

  async function copyReport() {
    const lines: string[] = [
      'Review Authenticity Check — heuristic report',
      HONESTY_LINE,
      `Overall signal score: ${overall} / 100 (higher = more signals associated with inauthentic reviews; never proof)`,
      `Words: ${words}`,
      '',
      'Signals (meter 0-100; trust signals enter the blend inverted):',
      ...signals.map((s) => `- ${SIGNAL_NAMES[s.key]}: score ${s.score} — ${s.reason} [${s.threshold}]`),
      '',
      'Blend weights:',
      ...WEIGHTS.map((w) => `- ${SIGNAL_NAMES[w.key]}: ${w.weight}% (${w.direction === 'trust' ? 'inverted' : 'as-is'})`),
    ]
    if (flags.length > 0) {
      lines.push('', 'Strongest flagged sentences:')
      for (const f of flags) lines.push(`- [${SIGNAL_NAMES[f.signal.key]}] "${f.quote}"`)
    }
    const ok = await copyWithFeedback(lines.join('\n'))
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div>
      <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.06] p-4">
        <p className="text-sm font-medium leading-relaxed" data-testid="review-check-honesty">
          {HONESTY_LINE}
        </p>
      </div>

      <div className="mt-4 flex items-center gap-1">
        <Label htmlFor="review-check-input">One review</Label>
        <PasteButton target="the review checker" onPaste={setText} />
        <span className="ml-auto flex flex-wrap gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="review-check-sample-hype"
            onClick={() => setText(SAMPLE_HYPE)}
            title="Loads a built-in generic superlative review that scores high — nothing is fetched"
          >
            <SearchCheck className="size-3.5" aria-hidden="true" /> Try a sample: hype review
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            data-testid="review-check-sample-specific"
            onClick={() => setText(SAMPLE_SPECIFIC)}
            title="Loads a built-in specific mundane review that scores low — nothing is fetched"
          >
            <SearchCheck className="size-3.5" aria-hidden="true" /> Try a sample: specific review
          </Button>
        </span>
      </div>
      <Textarea
        id="review-check-input"
        data-testid="review-check-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste one review — the scorecard updates live as you type."
        aria-label="One review to check"
        className="mt-1.5 min-h-32 text-sm"
      />
      <p className="mt-1.5 text-xs text-muted-foreground">
        One review at a time — paste a single review, not a page of them.
      </p>

      <div className="mt-4 rounded-xl border bg-card p-4" role="status" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium">Overall signal score</p>
          <p className="font-mono text-3xl font-semibold tabular-nums" data-testid="review-check-overall">
            {words > 0 ? overall : '—'}
            <span className="text-base font-normal text-muted-foreground"> / 100</span>
          </p>
        </div>
        <div className="mt-2">
          <Meter value={overall} tall />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {words === 0
            ? 'Paste a review to score it.'
            : `A weighted blend of the nine meters below (weights shown: ${WEIGHTS.map((w) => `${SIGNAL_NAMES[w.key]} ${w.weight}%`).join(', ')}), with the two trust signals inverted. The meter is neutral gray on purpose — red would imply a verdict this tool cannot make.`}
          {words > 0 && words < 8 && ' Fewer than 8 words: every ratio on a text this short is noise — treat the numbers as a demo, not an assessment.'}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <Switch
            id="review-check-weights"
            data-testid="review-check-weights"
            checked={showWeights}
            onCheckedChange={(v) => set({ showWeights: v })}
            aria-label="Show blend weights and thresholds on every meter"
          />
          <Label htmlFor="review-check-weights" className="text-sm font-normal">
            Show weights and thresholds
          </Label>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {signals.map((s) => {
          const w = WEIGHTS.find((x) => x.key === s.key)!
          const trust = w.direction === 'trust'
          return (
            <div key={s.key} className="rounded-xl border bg-card p-4" data-testid={`review-check-signal-${s.key}`}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-medium">{SIGNAL_NAMES[s.key]}</p>
                <p className="font-mono text-lg font-semibold tabular-nums">{s.score}</p>
              </div>
              <div className="mt-2">
                <Meter value={s.score} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{s.reason}</p>
              {showWeights && (
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  <span className="font-medium text-foreground/80">Threshold:</span> {s.threshold}.{' '}
                  <span className="font-medium text-foreground/80">Weight:</span> {w.weight}%
                  {trust ? ' — high is reassuring and pulls the overall score down' : ' — high adds to the overall score'}.
                </p>
              )}
              {trust && (
                <Badge variant="secondary" className="mt-2">
                  trust signal
                </Badge>
              )}
            </div>
          )
        })}
      </div>

      {flags.length > 0 && (
        <div className="mt-4 rounded-xl border bg-card p-4">
          <p className="text-sm font-medium">The sentences behind the 3 strongest signals</p>
          <ul className="mt-2 space-y-2">
            {flags.map((f, i) => (
              <li key={i} className="rounded-lg border bg-muted/30 px-3 py-2">
                <p className="text-xs font-medium">
                  {SIGNAL_NAMES[f.signal.key]} — {WEIGHTS.find((w) => w.key === f.signal.key)?.direction === 'trust' ? 'a reassuring signal, shown for balance' : 'what tipped the meter'}
                </p>
                <p className="mt-1 text-sm leading-relaxed">&ldquo;{f.quote}&rdquo;</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Quoted sentences are evidence for the meters, not accusations — a real review can contain every one of
            these patterns, and a fake one can contain none.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" className="min-h-[44px]" data-testid="review-check-copy" onClick={copyReport} disabled={words === 0}>
          {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy report'}
        </Button>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Word lists are built-in and sized honestly on the page ({SUPERLATIVES.size} superlatives, {GENERIC.size} generic
        adjectives, {FIRST_PERSON.size} first-person pronouns, {TIME_UNITS.size + WEEKDAYS.size + MONTHS.size + TIME_WORDS.size}{' '}
        time references). Specificity counts digit runs, capitalized non-opening words and time references; repeated
        phrases are 3-word sequences counted within sentences. All matching is case-insensitive whole-word.
      </p>

      <PrivacyStrip detail="Everything runs in this tab as you type: the review is not stored between visits and never sent anywhere. Only the show-weights toggle persists in this browser (sow-review-check-settings-v1); the text itself never does." />
    </div>
  )
}
