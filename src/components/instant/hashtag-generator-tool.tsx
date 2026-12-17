'use client'

// Hashtag Generator — candidate tags ranked by frequency in the user's own
// words. No trending data: that would need a network call this page does not
// make, and the tool says so on the page. Single words and multi-word phrases
// (adjacent once common filler words are removed, seen at least twice)
// compete on count; the selection renders as a copyable block with an honest
// X budget check. The pasted text is tab memory only — nothing persists.

import { useMemo, useState } from 'react'
import { Check, Copy, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// Control settings (sow-hashtag-generator-settings-v1): list length and the
// CamelCase join. Module-scope constant, per the settings hook's contract.
interface HashtagSettings {
  max: 10 | 20 | 40
  camel: boolean
}

const DEFAULTS: HashtagSettings = { max: 20, camel: true }

const X_BUDGET = 280

// ---------------------------------------------------------------------------
// Built-in stopword list — ~120 of the most common English function words,
// the filter that keeps suggestions made of content words. It includes the
// contraction fragments ("t", "don", "ll", …) because the tokenizer splits
// "don't" into two tokens; numbers and one-letter tokens are ignored too.
// ---------------------------------------------------------------------------
const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'nor', 'so', 'yet', 'for',
  'of', 'to', 'in', 'on', 'at', 'by', 'with', 'from', 'into', 'about', 'as',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'do', 'does', 'did', 'doing', 'have', 'has', 'had', 'having',
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
  'my', 'your', 'his', 'its', 'our', 'their', 'mine', 'yours', 'hers', 'ours', 'theirs',
  'this', 'that', 'these', 'those', 'who', 'whom', 'which', 'what', 'when', 'where', 'why', 'how',
  'not', 'no', 'yes', 'if', 'then', 'than', 'too', 'very',
  'can', 'will', 'would', 'should', 'could', 'may', 'might', 'must', 'shall',
  'just', 'also', 'there', 'here', 'all', 'any', 'some', 'each', 'every',
  'either', 'neither', 'both', 'few', 'more', 'most', 'other', 'such', 'only',
  'own', 'same', 'now', 'again', 'once', 'because', 'until', 'while',
  'during', 'before', 'after', 'above', 'below', 'up', 'down', 'out', 'off',
  'over', 'under', 'between', 'through', 'against', 'further',
  's', 't', 'd', 'm', 'll', 're', 've', 'won', 'don', 'didn', 'doesn', 'isn',
  'aren', 'wasn', 'weren', 'hasn', 'haven', 'hadn', 'couldn', 'shouldn', 'wouldn',
])

// Tokens start with a letter (pure numbers are out by construction) and keep
// letters and digits inside — "covid19" stays one token.
const TOKEN_RE = /\p{L}[\p{L}\p{N}]*/gu

interface Suggestion {
  fold: string
  count: number
  words: number
}

interface Analysis {
  suggestions: Suggestion[]
  tokenCount: number
  /** Render a suggestion fold as a hashtag body, using the most frequent
   *  original casing and the CamelCase join setting. */
  tag: (fold: string) => string
}

function capFirst(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const PHRASE_THRESHOLD = 2

function analyze(text: string, max: number, camel: boolean): Analysis {
  const raw = text.match(TOKEN_RE) ?? []
  const counts = new Map<string, number>()
  const casing = new Map<string, Map<string, number>>()
  const toks: string[] = []
  let tokenCount = 0
  for (const t of raw) {
    const fold = t.toLowerCase()
    if (fold.length < 2 || STOPWORDS.has(fold)) continue
    tokenCount += 1
    toks.push(fold)
    counts.set(fold, (counts.get(fold) ?? 0) + 1)
    const m = casing.get(fold) ?? new Map<string, number>()
    m.set(t, (m.get(t) ?? 0) + 1)
    casing.set(fold, m)
  }

  // Phrases: adjacent in the FILTERED stream — words that sit next to each
  // other once the filler words are removed. Above the frequency threshold
  // (PHRASE_THRESHOLD) they become candidates alongside single words.
  const phrases = new Map<string, number>()
  for (let i = 0; i < toks.length; i++) {
    if (i + 1 < toks.length) {
      const b = `${toks[i]} ${toks[i + 1]}`
      phrases.set(b, (phrases.get(b) ?? 0) + 1)
    }
    if (i + 2 < toks.length) {
      const tri = `${toks[i]} ${toks[i + 1]} ${toks[i + 2]}`
      phrases.set(tri, (phrases.get(tri) ?? 0) + 1)
    }
  }

  const kept: Suggestion[] = []
  for (const [fold, count] of counts) kept.push({ fold, count, words: 1 })
  for (const [fold, count] of phrases) {
    if (count < PHRASE_THRESHOLD) continue
    const parts = fold.split(' ')
    if (parts.length === 2) {
      // Prune: a bigram a trigram seen at least as often already covers folds
      // into that trigram, so the longer phrase is the one worth showing.
      const covered = [...phrases.entries()].some(
        ([k, c]) => c >= count && (k.startsWith(`${fold} `) || k.endsWith(` ${fold}`)),
      )
      if (covered) continue
    }
    kept.push({ fold, count, words: parts.length })
  }
  kept.sort(
    (a, b) => b.count - a.count || b.words - a.words || (a.fold < b.fold ? -1 : a.fold > b.fold ? 1 : 0),
  )

  const displayOf = (fold: string): string => {
    const m = casing.get(fold)
    if (!m) return fold
    let best = fold
    let bestN = -1
    for (const [form, n] of m) {
      if (n > bestN) {
        best = form
        bestN = n
      }
    }
    return best
  }

  const tag = (fold: string): string => {
    if (!fold.includes(' ')) return displayOf(fold)
    const parts = fold.split(' ')
    // CamelCase joins the display forms (#SocialMedia); without it the folds
    // simply concatenate (#socialmedia) — hashtags cannot carry spaces.
    return camel ? parts.map((p) => capFirst(displayOf(p))).join('') : parts.join('')
  }

  return { suggestions: kept.slice(0, max), tokenCount, tag }
}

// Sample — written so frequency ranking has something to rank: topic words
// repeat naturally, bigrams like "focus blocks" and "remote work" cross the
// phrase threshold, and the trigram prune has a case to make.
const SAMPLE =
  'Remote work only works if the team can find its own rhythm. Our team keeps a shared notes doc for every meeting, and the meeting notes land in the same folder every Friday. Focus blocks matter more than status calls: two focus blocks a day beat a wall of updates. The trick nobody mentions is writing things down — write the decision down, tag the doc, move on. Remote teams that write things down argue less. The folder stays boring on purpose: notes, decisions, next steps. Find your rhythm, keep the docs boring, protect the focus blocks, and remote work stops feeling remote.'

export function HashtagGeneratorTool() {
  // Control settings persist; the text is tab memory only (the PrivacyStrip
  // below says so exactly).
  const [settings, set] = useToolSettings<HashtagSettings>('hashtag-generator', DEFAULTS)
  const { max, camel } = settings
  const [text, setText] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [copiedSelection, setCopiedSelection] = useState(false)
  const [copiedAll, setCopiedAll] = useState(false)

  const { suggestions, tokenCount, tag } = useMemo(() => analyze(text, max, camel), [text, max, camel])

  const toggle = (fold: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(fold)) next.delete(fold)
      else next.add(fold)
      return next
    })
  }

  // Insertion order preserved: the block reads in the order the tags were
  // clicked, which is also the order they copy in.
  const selectionString = useMemo(() => [...selected].map((f) => `#${tag(f)}`).join(' '), [selected, tag])
  const used = [...selectionString].length
  const overBudget = used > X_BUDGET

  async function copySelection() {
    const ok = await copyWithFeedback(selectionString)
    if (ok) {
      setCopiedSelection(true)
      setTimeout(() => setCopiedSelection(false), 1600)
    }
  }

  async function copyAll() {
    const all = suggestions.map((s) => `#${tag(s.fold)}`).join(' ')
    const ok = await copyWithFeedback(all)
    if (ok) {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 1600)
    }
  }

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        Suggestions come from your own words, ranked by frequency; no trending data, because that would need a network call
        this page does not make.
      </p>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3" role="group" aria-label="Suggestion settings">
        <div role="group" aria-label="How many suggestions to list" className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Max suggestions</span>
          {([10, 20, 40] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={max === v}
              data-testid={`hashtag-generator-max-${v}`}
              onClick={() => set({ max: v })}
              className={cn(
                'flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                max === v ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-2">
          <Switch
            id="hashtag-generator-camel"
            data-testid="hashtag-generator-camel"
            checked={camel}
            onCheckedChange={(v) => set({ camel: v })}
            aria-label="CamelCase multi-word phrases"
          />
          <Label htmlFor="hashtag-generator-camel" className="text-sm font-normal">
            CamelCase joins (#SocialMedia vs #socialmedia)
          </Label>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto min-h-[44px]"
          data-testid="hashtag-generator-sample"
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

      <div>
        <div className="mb-1.5 flex items-center gap-1">
          <Label htmlFor="hashtag-generator-input">Your text</Label>
          <PasteButton target="the hashtag generator" onPaste={setText} />
        </div>
        <Textarea
          id="hashtag-generator-input"
          data-testid="hashtag-generator-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the post, caption or article; candidate tags appear live, ranked by how often your own words repeat."
          aria-label="Text to mine for hashtags"
          className="min-h-40 text-sm"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Suggestions</h2>
            <span className="text-xs tabular-nums text-muted-foreground">
              {text.trim() ? `from ${tokenCount} words` : 'from your words'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto min-h-[44px]"
              data-testid="hashtag-generator-copy-all"
              onClick={copyAll}
              disabled={suggestions.length === 0}
            >
              {copiedAll ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              {copiedAll ? 'Copied' : 'Copy all suggestions'}
            </Button>
          </div>
          <div className="max-h-96 space-y-1.5 overflow-y-auto p-3" data-testid="hashtag-generator-suggestions" role="status" aria-live="polite">
            {suggestions.length === 0 ? (
              <p className="px-1 py-3 text-sm text-muted-foreground">
                Type or paste text; suggestions from your own words appear here as you type.
              </p>
            ) : (
              suggestions.map((s, i) => (
                <button
                  key={s.fold}
                  type="button"
                  onClick={() => toggle(s.fold)}
                  aria-pressed={selected.has(s.fold)}
                  data-testid={`hashtag-generator-suggest-${i}`}
                  className={cn(
                    'flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg border px-3 text-sm transition-colors',
                    selected.has(s.fold) ? 'border-primary bg-primary/5' : 'bg-background hover:bg-muted',
                  )}
                >
                  <span className="truncate font-mono">#{tag(s.fold)}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    ×{s.count}
                    {s.words > 1 ? ` · ${s.words} words` : ''}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {selected.size > 0 ? (
          <div className="rounded-xl border bg-card p-4" data-testid="hashtag-generator-selection">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Your selection ({selected.size})</h2>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  data-testid="hashtag-generator-copy-selection"
                  onClick={copySelection}
                >
                  {copiedSelection ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copiedSelection ? 'Copied' : 'Copy selection'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={() => setSelected(new Set())}
                >
                  Clear
                </Button>
              </div>
            </div>
            <p className="mt-3 break-words font-mono text-sm leading-relaxed" role="status">
              {selectionString}
            </p>
            <p className="mt-2 text-xs tabular-nums text-muted-foreground" data-testid="hashtag-generator-budget">
              {used} characters including # and spaces
            </p>
            <p className={cn('mt-1 text-xs', overBudget ? 'font-medium text-destructive' : 'text-muted-foreground')}>
              {overBudget
                ? `over the X budget by ${used - X_BUDGET} characters; drop a tag`
                : `X leaves ${X_BUDGET - used} characters for the post body`}
            </p>
          </div>
        ) : (
          <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
            Click tags on the left to build your set; the copyable block with the X budget check lands here. The
            budget is {X_BUDGET} characters including # and spaces.
          </p>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Single words ignore numbers and one-letter tokens and a built-in list of ~120 common English filler words.
        Phrases join words that sit next to each other once that list is removed, and only count when they appear at
        least twice; a two-word phrase an equally frequent three-word phrase already covers folds into the longer one.
      </p>

      <PrivacyStrip detail="Extraction runs entirely in this tab; the text never leaves this page and is never saved to this browser, not even as a draft. Only the two panel choices persist here (sow-hashtag-generator-settings-v1)." />
    </div>
  )
}
