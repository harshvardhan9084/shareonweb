'use client'

// Overlap Checker — two texts in, an honest picture of what they share:
// word-shingle overlap (windows of n words), Jaccard similarity, containment
// both ways, and the top shared phrases ranked by the words they cover. Every
// number is a pure function of the two textareas, recomputed as you type — and
// it is a heuristic self-check, never a plagiarism verdict; the page says so
// at the top and the copied report repeats it at the bottom.

import { useMemo, useState } from 'react'
import { Check, Copy, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// Control settings (sow-overlap-check-settings-v1): shingle size and the
// minimum phrase length for the shared table. The two texts themselves are
// deliberately NOT persisted — comparison sources stay in tab memory only.
const DEFAULTS = { n: 3, minLen: 3 }

// Soft cap: this tab computes as you type, it does not stream — past this,
// per-keystroke string work starts to jank, and the tool says so instead.
const INPUT_CAP = 300_000

const TOKEN_RE = /[\p{L}\p{N}'’-]+/gu

function words(text: string): string[] {
  return text.toLowerCase().match(TOKEN_RE) ?? []
}

function gramAt(w: string[], i: number, n: number): string {
  return w.slice(i, i + n).join(' ')
}

function gramSet(w: string[], n: number): Set<string> {
  const s = new Set<string>()
  for (let i = 0; i + n <= w.length; i++) s.add(gramAt(w, i, n))
  return s
}

// Maximal shared phrases: wherever shared n-word shingles sit consecutively,
// merge the run into the longest phrase every window of which is shared. That
// yields "exports now include every comment thread" instead of six overlapping
// 3-grams. Candidates from either side are verified to occur in BOTH texts
// before they count — a run on one side alone proves nothing.
function maximalPhrases(w: string[], shared: Set<string>, n: number): string[] {
  const out: string[] = []
  let i = 0
  while (i + n <= w.length) {
    if (!shared.has(gramAt(w, i, n))) {
      i += 1
      continue
    }
    let j = i
    while (j + 1 + n <= w.length && shared.has(gramAt(w, j + 1, n))) j += 1
    out.push(w.slice(i, j + n).join(' '))
    i = j + 1
  }
  return out
}

// Overlapping occurrence count, word-exact: searching the space-padded join
// for the space-padded phrase can never match inside a word ("cat" cannot
// match inside "concatenate"), and stepping one index forward finds
// self-overlaps ("a a a" contains "a a" twice).
function countPhrase(joined: string, phrase: string): number {
  const hay = ` ${joined} `
  const needle = ` ${phrase} `
  let count = 0
  let pos = hay.indexOf(needle)
  while (pos !== -1) {
    count += 1
    pos = hay.indexOf(needle, pos + 1)
  }
  return count
}

interface SharedPhrase {
  phrase: string
  countA: number
  countB: number
  wordCount: number
  totalWords: number
}

// Two drafts of the same release note, written so one whole sentence repeats
// verbatim — the overlap should be visible the moment the sample loads.
const SAMPLE_A =
  'This week the notes app gained a faster search index and a calmer reading view. Exports now include every comment thread, with author names and timestamps preserved. The mobile editor lost the laggy toolbar animation, and attachments preview inline instead of opening a dialog.'

const SAMPLE_B =
  'Changelog for build 412. Search is rebuilt on a new index, so results appear as you type. Exports now include every comment thread, with author names and timestamps preserved. We removed the toolbar animation on mobile because it lagged on older devices, and attachments now preview inline.'

export function OverlapCheckTool() {
  const [settings, set] = useToolSettings('overlap-check', DEFAULTS)
  const { n, minLen } = settings
  const [textA, setTextA] = useState('')
  const [textB, setTextB] = useState('')
  const [copied, setCopied] = useState(false)

  const overCap = textA.length > INPUT_CAP || textB.length > INPUT_CAP

  const analysis = useMemo(() => {
    if (overCap) return null
    const wA = words(textA)
    const wB = words(textB)
    const setA = gramSet(wA, n)
    const setB = gramSet(wB, n)
    const shared = new Set<string>()
    for (const g of setA) if (setB.has(g)) shared.add(g)
    const union = setA.size + setB.size - shared.size

    const candidates = new Set<string>([...maximalPhrases(wA, shared, n), ...maximalPhrases(wB, shared, n)])
    const joinedA = wA.join(' ')
    const joinedB = wB.join(' ')
    const phrases: SharedPhrase[] = []
    for (const p of candidates) {
      const wordCount = p.split(' ').length
      if (wordCount < minLen) continue
      const countA = countPhrase(joinedA, p)
      if (countA === 0) continue
      const countB = countPhrase(joinedB, p)
      if (countB === 0) continue
      phrases.push({ phrase: p, countA, countB, wordCount, totalWords: wordCount * (countA + countB) })
    }
    phrases.sort(
      (a, b) =>
        b.totalWords - a.totalWords ||
        b.wordCount - a.wordCount ||
        (a.phrase < b.phrase ? -1 : a.phrase > b.phrase ? 1 : 0),
    )

    return {
      wA: wA.length,
      wB: wB.length,
      uniqueA: setA.size,
      uniqueB: setB.size,
      shared: shared.size,
      jaccard: union > 0 ? shared.size / union : null,
      contAB: setA.size > 0 ? shared.size / setA.size : null,
      contBA: setB.size > 0 ? shared.size / setB.size : null,
      phraseCount: phrases.length,
      top: phrases.slice(0, 12),
    }
  }, [textA, textB, n, minLen, overCap])

  const pct = (x: number | null): string => (x === null ? '—' : `${(x * 100).toFixed(1)}%`)

  function buildReport(): string {
    if (!analysis) return ''
    const lines: string[] = []
    lines.push('Overlap report — a heuristic self-check, not a plagiarism verdict')
    lines.push(`Shingle size n=${n} · minimum phrase ${minLen} word(s)`)
    lines.push(`Words: A ${analysis.wA} · B ${analysis.wB}`)
    lines.push(`Unique ${n}-word shingles: A ${analysis.uniqueA} · B ${analysis.uniqueB} · shared ${analysis.shared}`)
    lines.push(`Jaccard similarity: ${pct(analysis.jaccard)} · A in B: ${pct(analysis.contAB)} · B in A: ${pct(analysis.contBA)}`)
    lines.push('')
    lines.push('Top shared phrases (by words covered)')
    analysis.top.forEach((p, i) => {
      lines.push(`${i + 1}. "${p.phrase}" — A ×${p.countA} · B ×${p.countB} · ${p.totalWords} words`)
    })
    lines.push('')
    lines.push('Word-shingle overlap computed in one browser tab, from the two texts as pasted.')
    return lines.join('\n')
  }

  async function copyReport() {
    const ok = await copyWithFeedback(buildReport())
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  const metricCards: Array<[string, string]> = analysis
    ? [
        ['Jaccard similarity', pct(analysis.jaccard)],
        ['A in B', pct(analysis.contAB)],
        ['B in A', pct(analysis.contBA)],
        ['Shared shingles', String(analysis.shared)],
        ['Unique in A', String(analysis.uniqueA)],
        ['Unique in B', String(analysis.uniqueB)],
      ]
    : []

  const hasBoth = textA.trim() !== '' && textB.trim() !== ''

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        A self-check for reuse, accidental duplication and consistent sourcing — a heuristic, never a plagiarism
        verdict.
      </p>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3" role="group" aria-label="Overlap settings">
        <div role="group" aria-label="Shingle size in words" className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Shingle size n</span>
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={n === v}
              data-testid={`overlap-check-n-${v}`}
              onClick={() => set({ n: v })}
              className={cn(
                'flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                n === v ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Minimum phrase length in words" className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Min phrase length</span>
          {[2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={minLen === v}
              data-testid={`overlap-check-min-${v}`}
              onClick={() => set({ minLen: v })}
              className={cn(
                'flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-medium transition-colors',
                minLen === v ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {v}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto min-h-[44px]"
          data-testid="overlap-check-sample"
          onClick={() => {
            setTextA(SAMPLE_A)
            setTextB(SAMPLE_B)
          }}
        >
          Try a sample
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-1.5 flex items-center gap-1">
            <Label htmlFor="overlap-check-a">Text A</Label>
            <PasteButton target="text A" onPaste={setTextA} />
          </div>
          <Textarea
            id="overlap-check-a"
            data-testid="overlap-check-a"
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            placeholder="Paste the first text…"
            aria-label="Text A"
            className="min-h-40 text-sm"
          />
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">
            {analysis ? `${analysis.wA} words` : '—'}
          </p>
        </div>
        <div>
          <div className="mb-1.5 flex items-center gap-1">
            <Label htmlFor="overlap-check-b">Text B</Label>
            <PasteButton target="text B" onPaste={setTextB} />
          </div>
          <Textarea
            id="overlap-check-b"
            data-testid="overlap-check-b"
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            placeholder="Paste the second text…"
            aria-label="Text B"
            className="min-h-40 text-sm"
          />
          <p className="mt-1 text-xs tabular-nums text-muted-foreground">
            {analysis ? `${analysis.wB} words` : '—'}
          </p>
        </div>
      </div>

      {overCap && (
        <p role="alert" data-testid="overlap-check-over" className="text-sm text-destructive">
          One side is over the {INPUT_CAP.toLocaleString('en-US')}-character cap — trim the inputs; this tab computes as
          you type, it does not stream.
        </p>
      )}

      {analysis && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-live="polite" data-testid="overlap-check-metrics" role="status">
            {metricCards.map(([label, value]) => (
              <div key={label} className="rounded-lg border bg-card px-3 py-2 text-center">
                <p className="text-sm font-semibold tabular-nums">{value}</p>
                <p className="text-[11px] text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            An n-word shingle is a sliding window of {n} word{n === 1 ? '' : 's'}; Jaccard = shared ÷ (A + B − shared);
            containment = shared ÷ that side&rsquo;s unique shingles.
          </p>

          <div className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Top shared phrases</h2>
              <span className="text-xs text-muted-foreground">
                {analysis.top.length > 0
                  ? `${analysis.top.length} of ${analysis.phraseCount} shared phrase${analysis.phraseCount === 1 ? '' : 's'}, sorted by words covered`
                  : 'none found yet'}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto min-h-[44px]"
                data-testid="overlap-check-copy"
                onClick={copyReport}
                disabled={!hasBoth}
              >
                {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy report'}
              </Button>
            </div>
            <div data-testid="overlap-check-table" className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Shared phrase</TableHead>
                    <TableHead className="text-right">In A</TableHead>
                    <TableHead className="text-right">In B</TableHead>
                    <TableHead className="text-right">Words covered</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!hasBoth ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                        Paste text into both sides — the metrics and this table appear live as you type. Try the sample
                        to see a deliberate repeated sentence light the panel up.
                      </TableCell>
                    </TableRow>
                  ) : analysis.top.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                        No shared phrases at this shingle size — try n = 1 or 2, or lower the minimum phrase length.
                      </TableCell>
                    </TableRow>
                  ) : (
                    analysis.top.map((p) => (
                      <TableRow key={p.phrase}>
                        <TableCell className="max-w-[420px] font-mono text-xs">{p.phrase}</TableCell>
                        <TableCell className="text-right tabular-nums">×{p.countA}</TableCell>
                        <TableCell className="text-right tabular-nums">×{p.countB}</TableCell>
                        <TableCell className="text-right tabular-nums">{p.totalWords}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Words covered = the phrase&rsquo;s word count × its total occurrences across both texts — that is the sort
            order. Shared phrases extend while every n-word window stays shared, so a repeated sentence shows up whole
            instead of as overlapping fragments.
          </p>
        </>
      )}

      <PrivacyStrip detail="Overlap analysis runs entirely in this tab as you type — the text never leaves this page. Both comparison sources stay in tab memory only: nothing is saved to this browser, not even as a draft. Only the two panel choices persist here (sow-overlap-check-settings-v1)." />
    </div>
  )
}
