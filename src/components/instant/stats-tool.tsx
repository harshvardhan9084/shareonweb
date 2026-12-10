'use client'

// Statistics Calculator — descriptive statistics over pasted numbers, the
// way a stats textbook defines them. Parsing is tolerant (commas, spaces,
// tabs, newlines, and junk around the numbers): thousands-grouped values
// (1,000) are ungrouped first, and 3,5-style decimal commas are honored when
// the whole input uses them — inputs that mix comma styles are not guessed
// at; their comma numbers are skipped and reported. Quartiles use linear
// interpolation (the same method Excel's PERCENTILE.INC and numpy's default
// use), variance and deviation come in both sample and population flavors,
// and the outlier check is the 1.5×IQR rule. Everything recomputes live on
// every keystroke; nothing leaves the tab.

import { useMemo, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

// Persisted control settings (sow-stats-settings-v1): variance flavor and
// result decimals. The pasted numbers are tab memory only.
type Decimals = 'auto' | 2 | 4

const DEFAULTS = {
  sampleMode: 'sample' as 'sample' | 'population',
  decimals: 'auto' as Decimals,
}

/**
 * Pull every number out of the text: 12, 3.5 -4e2 … separated by anything.
 *
 * Comma dialects are classified before tokenizing so grouped and
 * comma-decimal input parse honestly instead of splitting apart (the naive
 * regex read "1,000 2,000 3,000" as 1, 0, 2, 0, 3, 0):
 *  - "1,000 2,000" → thousands grouping, stripped before tokenizing;
 *  - "3,5 4,2" → European decimal commas, converted to dots, but ONLY when
 *    the whole input is comma-decimal with no dot decimals — a separator
 *    comma like "85, 92" never matches (it is not followed by a digit);
 *  - anything that mixes the dialects ("1,000 3,5", "1.5 2,5", "3,5.") is
 *    not guessed at: those comma numbers are dropped from the values and
 *    counted as skipped, with a note so the page can say what it ignored.
 */
function parseNumbers(text: string): { values: number[]; skipped: number; note?: string } {
  // A token is a signed number with optional decimal and exponent. Anything
  // else (words, stray punctuation, footnotes) is skipped and counted, so the
  // page can honestly say what it ignored instead of silently dropping it.
  const tokenRe = /[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g
  const values: number[] = []
  let skipped = 0
  let note: string | undefined

  // Classify every comma that is wedged directly between two digits.
  const digitCommas = (text.match(/(?<=\d),(?=\d)/g) ?? []).length
  const grouping = (text.match(/(?<=\d),(?=\d{3}\b)/g) ?? []).length
  const decimals = (text.match(/(?<=\d),(?=\d{1,2}(?:\s|$))/g) ?? []).length
  const hasDotDecimal = /\d\.\d/.test(text)

  let source = text
  if (digitCommas === 0) {
    // Commas only separate values ("85, 92") or live in junk — plain parse.
  } else if (grouping === digitCommas && decimals === 0) {
    // Every digit-adjacent comma is a 3-digit thousands group. Dot decimals
    // may coexist: "1,234.56" reads as 1234.56.
    source = text.replace(/(?<=\d),(?=\d{3}\b)/g, '')
  } else if (grouping === 0 && decimals === digitCommas && !hasDotDecimal) {
    // Pure European input: every digit-adjacent comma is a 1–2 place decimal
    // followed by whitespace or end of input, and nothing conflicts with it.
    source = text.replace(/(?<=\d),(?=\d{1,2}(?:\s|$))/g, '.')
  } else {
    // Mixed or unrecognizable comma usage — refuse to guess. Each comma
    // number is removed from the parse and counted, and the UI says why.
    let ambiguous = 0
    source = text.replace(/\d+(?:,\d+)+/g, () => {
      ambiguous += 1
      return ' '
    })
    skipped += ambiguous
    if (ambiguous > 0) {
      note = `${ambiguous} comma-formatted number${ambiguous === 1 ? '' : 's'} skipped — the input mixes comma styles, so they could not be read unambiguously.`
    }
  }

  const matches = source.match(tokenRe) ?? []
  for (const m of matches) {
    const n = Number(m)
    if (Number.isFinite(n)) values.push(n)
    else skipped++
  }
  return { values, skipped, note }
}

/** Linear-interpolation quantile (PERCENTILE.INC / numpy default). */
function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return NaN
  if (sorted.length === 1) return sorted[0]
  const pos = (sorted.length - 1) * p
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  if (lo === hi) return sorted[lo]
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

function fmt(n: number, decimals: Decimals = 'auto'): string {
  if (!Number.isFinite(n)) return '—'
  // A fixed choice caps the decimals (78 → "78", 84.5678 → "84.57" at 2);
  // 'auto' keeps 6 significant digits so the math stays verifiable.
  if (decimals !== 'auto') return n.toLocaleString(undefined, { maximumFractionDigits: decimals })
  if (Number.isInteger(n)) return n.toLocaleString()
  return Number(n.toPrecision(6)).toLocaleString(undefined, { maximumFractionDigits: 6 })
}

interface StatCardProps { label: string; value: string; hint?: string }

function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className="rounded-lg border bg-background px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground/80">{hint}</p> : null}
    </div>
  )
}

export function StatsTool() {
  // Variance flavor and decimals persist (sow-stats-settings-v1); the
  // numbers are tab memory only.
  const [settings, set] = useToolSettings('stats', DEFAULTS)
  const sampleMode = settings.sampleMode
  const decimals = settings.decimals
  // Every value on the page renders through this closure so the persisted
  // decimal choice applies everywhere at once.
  const fx = (n: number) => fmt(n, decimals)
  const [text, setText] = useState('78 84 91 77 85, 92\n88.5\n64')

  const { values, skipped, note } = useMemo(() => parseNumbers(text), [text])

  const stats = useMemo(() => {
    const n = values.length
    if (n === 0) return null
    const sorted = [...values].sort((a, b) => a - b)
    const sum = values.reduce((a, b) => a + b, 0)
    const mean = sum / n
    const min = sorted[0]
    const max = sorted[n - 1]
    const range = max - min

    // Median = 50th percentile, same interpolation for odd/even.
    const median = quantile(sorted, 0.5)
    const q1 = quantile(sorted, 0.25)
    const q3 = quantile(sorted, 0.75)
    const iqr = q3 - q1
    const lowFence = q1 - 1.5 * iqr
    const highFence = q3 + 1.5 * iqr
    const outliers = sorted.filter((v) => v < lowFence || v > highFence)

    // Mode: all values tied for the highest frequency. No mode when every
    // value occurs once (the honest answer — many tools print "0" here).
    const freq = new Map<number, number>()
    for (const v of values) freq.set(v, (freq.get(v) ?? 0) + 1)
    let topCount = 0
    for (const c of freq.values()) topCount = Math.max(topCount, c)
    const modes: number[] = []
    if (topCount > 1) {
      for (const [v, c] of freq) if (c === topCount) modes.push(v)
      modes.sort((a, b) => a - b)
    }

    // Squared deviations: one loop feeds both flavors.
    let ss = 0
    for (const v of values) ss += (v - mean) ** 2
    const divisor = sampleMode === 'sample' ? n - 1 : n
    const variance = n > 1 || sampleMode === 'population' ? ss / divisor : NaN
    const stdDev = Math.sqrt(variance)

    return { n, sum, mean, median, modes, topCount, min, max, range, q1, q3, iqr, lowFence, highFence, outliers, variance, stdDev, sorted }
  }, [values, sampleMode])

  const histogram = useMemo(() => {
    // Ten-bin frequency table over the observed range — the picture behind
    // the numbers, built from the same data, no library.
    if (!stats || stats.n < 2 || stats.range === 0) return null
    const bins = 10
    const width = stats.range / bins
    const counts = new Array<number>(bins).fill(0)
    for (const v of values) {
      let idx = Math.floor((v - stats.min) / width)
      if (idx >= bins) idx = bins - 1 // the max lands in the last bin
      counts[idx]++
    }
    const maxCount = Math.max(...counts)
    return { counts, width, maxCount }
  }, [stats, values])

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="stats-input" className="text-sm font-semibold">
            Paste your numbers
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Variance mode">
              {(
                [
                  ['sample', 'Sample (n−1)'],
                  ['population', 'Population (n)'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set({ sampleMode: key })}
                  aria-pressed={sampleMode === key}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    sampleMode === key
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-background hover:bg-muted',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Decimal places in the results">
              {(['auto', 2, 4] as const).map((d) => (
                <button
                  key={String(d)}
                  type="button"
                  aria-pressed={decimals === d}
                  onClick={() => set({ decimals: d })}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                    decimals === d
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-background hover:bg-muted',
                  )}
                >
                  {d === 'auto' ? 'Auto decimals' : `${d} decimals`}
                </button>
              ))}
            </div>
          </div>
        </div>
        <textarea
          id="stats-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          spellCheck={false}
          placeholder={'Paste numbers in any format — one per line, comma or space separated:\n78 84 91 77 85, 92\n88.5\n64'}
          className="mt-2 w-full rounded-md border bg-background px-3.5 py-2.5 font-mono text-sm leading-relaxed"
        />
        <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
          {values.length === 0 && skipped === 0
            ? 'Results appear as you type — spaces, tabs and newlines separate values; 1,000-style thousands commas and 3,5-style decimal commas are handled too (decimal commas only when the whole input uses them). Anything ambiguous is skipped and reported here.'
            : `${values.length.toLocaleString()} number${values.length === 1 ? '' : 's'} parsed${skipped > 0 ? ` · ${skipped} token${skipped === 1 ? '' : 's'} skipped` : ''}.${note ? ` ${note}` : ''}`}
        </p>
      </div>

      {stats && (
        <>
          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <BarChart3 className="size-4 text-primary" aria-hidden="true" /> Central tendency & spread
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatCard label="Count (n)" value={fx(stats.n)} />
              <StatCard label="Sum" value={fx(stats.sum)} />
              <StatCard label="Mean (x̄)" value={fx(stats.mean)} hint="sum ÷ n" />
              <StatCard label="Median" value={fx(stats.median)} hint="50th percentile" />
              <StatCard
                label="Mode"
                value={stats.modes.length ? fx(stats.modes[0]) : 'none'}
                hint={
                  stats.modes.length > 3
                    ? `${stats.modes.length} values tied at ×${stats.topCount}`
                    : stats.modes.length > 1
                      ? `multi-modal: ${stats.modes.map((m) => fx(m)).join(', ')}`
                      : stats.modes.length === 1
                        ? `occurs ×${stats.topCount}`
                        : 'every value occurs once'
                }
              />
              <StatCard label="Min" value={fx(stats.min)} />
              <StatCard label="Max" value={fx(stats.max)} />
              <StatCard label="Range" value={fx(stats.range)} hint="max − min" />
            </div>
          </div>

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Variability</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatCard
                label={sampleMode === 'sample' ? 'Variance (s²)' : 'Variance (σ²)'}
                value={fx(stats.variance)}
                hint={sampleMode === 'sample' ? 'sum of squared deviations ÷ (n−1)' : 'sum of squared deviations ÷ n'}
              />
              <StatCard
                label={sampleMode === 'sample' ? 'Std deviation (s)' : 'Std deviation (σ)'}
                value={fx(stats.stdDev)}
                hint="√variance"
              />
              <StatCard label="Q1 (25th %ile)" value={fx(stats.q1)} hint="linear interpolation" />
              <StatCard label="Q3 (75th %ile)" value={fx(stats.q3)} hint="linear interpolation" />
              <StatCard label="IQR" value={fx(stats.iqr)} hint="Q3 − Q1" />
              <StatCard label="Low fence" value={fx(stats.lowFence)} hint="Q1 − 1.5×IQR" />
              <StatCard label="High fence" value={fx(stats.highFence)} hint="Q3 + 1.5×IQR" />
              <StatCard
                label="Outliers"
                value={stats.outliers.length ? String(stats.outliers.length) : 'none'}
                hint={stats.outliers.length ? stats.outliers.slice(0, 6).map((v) => fx(v)).join(', ') + (stats.outliers.length > 6 ? ' …' : '') : 'inside the 1.5×IQR fences'}
              />
            </div>
          </div>

          {histogram && (
            <div className="rounded-xl border bg-card p-4 sm:p-5">
              <h2 className="text-sm font-semibold">Distribution</h2>
              <div className="mt-3 space-y-1.5" role="img" aria-label="Ten-bin frequency histogram of the pasted numbers">
                {histogram.counts.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 text-right font-mono text-[10px] text-muted-foreground">
                      {fx(stats.min + i * histogram.width)}
                    </span>
                    <div className="h-4 flex-1 overflow-hidden rounded-sm bg-muted">
                      <div
                        className="h-full rounded-sm bg-primary/70"
                        style={{ width: `${(c / histogram.maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="w-8 font-mono text-xs tabular-nums text-muted-foreground">{c}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Ten equal bins across the observed range {fx(stats.min)} → {fx(stats.max)}; bar length is the count in that bin.
              </p>
            </div>
          )}

          <div className="rounded-xl border bg-card p-4 sm:p-5">
            <h2 className="text-sm font-semibold">Sorted data</h2>
            <p
              tabIndex={0}
              aria-label="Sorted data, scrollable"
              className="mt-2 max-h-32 overflow-y-auto font-mono text-xs leading-relaxed text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            >
              {stats.sorted.map((v) => fx(v)).join(' · ')}
            </p>
          </div>
        </>
      )}

      <PrivacyStrip detail="The numbers you paste exist only in this tab: parsing, sorting, quartiles, variance and the histogram are computed by this page on your device, and nothing is submitted anywhere. Your variance and decimal choices persist in this browser (sow-stats-settings-v1); the numbers themselves never do." />
    </div>
  )
}
