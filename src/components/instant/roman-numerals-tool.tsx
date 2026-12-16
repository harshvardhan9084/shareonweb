'use client'

// Roman Numerals — one input, two directions, live as you type. All digits
// read as a number (→ Roman); Roman letters only read as a numeral (→
// number); anything mixed shows a polite idle hint instead of a guess. The
// segmented control can force a direction when auto-detect is not wanted.
//
// The honest limit, stated everywhere it matters: the notation runs 1–3999.
// There is no zero, signs cannot be typed (digits only), and 4000 needs the
// vinculum — a bar over the numeral — which plain text cannot carry, so the
// tool refuses instead of faking it.
//
// Roman-to-number parses STRICTLY against the classical grammar
//   M{0,3} (CM|CD|D?C{0,3}) (XC|XL|L?X{0,3}) (IX|IV|V?I{0,3})
// and when a string fails, the diagnosis names the exact rule that broke:
// V, L and D never repeat; I, X, C and M run at most three times; a smaller
// letter before a larger one must be one of the six subtractive pairs
// (IV IX XL XC CD CM) and the subtracting letter stands alone, used once.
// Passing strings are tokenized pair-first so the breakdown line
// (MCMXCIV = M + CM + XC + IV = 1000 + 900 + 90 + 4) is checkable by eye.
//
// Batch mode converts a pasted list one line at a time, each line
// auto-detecting its own direction, with per-line errors that name the
// offending line. Nothing persists: no draft, no settings key, no fetch —
// conversions are transient and reload clears the page.

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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

// ------------------------------------------------------------- the letters ---

const LETTER_VALUES: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
}

const RULES_LETTERS: Array<{ letter: string; value: number }> = [
  { letter: 'M', value: 1000 },
  { letter: 'D', value: 500 },
  { letter: 'C', value: 100 },
  { letter: 'L', value: 50 },
  { letter: 'X', value: 10 },
  { letter: 'V', value: 5 },
  { letter: 'I', value: 1 },
]

const SUBTRACTIVE: string[] = ['IV', 'IX', 'XL', 'XC', 'CD', 'CM']

const RULES_PAIRS: Array<{ pair: string; value: number }> = [
  { pair: 'IV', value: 4 },
  { pair: 'IX', value: 9 },
  { pair: 'XL', value: 40 },
  { pair: 'XC', value: 90 },
  { pair: 'CD', value: 400 },
  { pair: 'CM', value: 900 },
]

// Which larger letters each small letter may subtract from — for the error
// copy. V, L and D never subtract at all.
const MAY_SUBTRACT_FROM: Record<string, string> = {
  I: 'V or X',
  X: 'L or C',
  C: 'D or M',
}

// The classical grammar, anchored full-string: each place (thousands,
// hundreds, tens, ones) appears once, in order, with only its own shapes.
const ROMAN_GRAMMAR = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/

// ------------------------------------------------------- number → Roman ---

const N2R_STEPS: Array<[number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

/** The standard subtractive algorithm; caller guarantees 1–3999. */
function numberToRoman(n: number): string {
  let rest = n
  let out = ''
  for (const step of N2R_STEPS) {
    while (rest >= step[0]) {
      out += step[1]
      rest -= step[0]
    }
  }
  return out
}

/** Place decomposition (1994 → 1000/M, 900/CM, 90/XC, 4/IV) for the math line. */
function placeParts(n: number): Array<{ val: number; sym: string }> {
  const thousands = Math.floor(n / 1000) * 1000
  const hundreds = Math.floor((n % 1000) / 100) * 100
  const tens = Math.floor((n % 100) / 10) * 10
  const ones = n % 10
  const out: Array<{ val: number; sym: string }> = []
  for (const v of [thousands, hundreds, tens, ones]) {
    if (v > 0) out.push({ val: v, sym: numberToRoman(v) })
  }
  return out
}

// ------------------------------------------------------- Roman → number ---

interface RomanToken {
  tok: string
  val: number
}

/** Greedy pair-first tokenizer; only ever run on grammar-passing strings. */
function romanTokens(t: string): RomanToken[] {
  const out: RomanToken[] = []
  let i = 0
  while (i < t.length) {
    const pair = t.slice(i, i + 2)
    if (SUBTRACTIVE.includes(pair)) {
      out.push({ tok: pair, val: pairValue(pair) })
      i += 2
    } else {
      const ch = t[i] ?? ''
      out.push({ tok: ch, val: LETTER_VALUES[ch] ?? 0 })
      i += 1
    }
  }
  return out
}

/** The value of a subtractive pair — larger minus smaller, always positive. */
function pairValue(pair: string): number {
  const a = LETTER_VALUES[pair[0] ?? ''] ?? 0
  const b = LETTER_VALUES[pair[1] ?? ''] ?? 0
  return b - a
}

/** Explain precisely which classical rule the string breaks. */
function diagnoseRoman(t: string): string {
  // 1. An illegal subtraction: a smaller letter before a larger one that is
  //    not one of the six pairs.
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i] ?? ''
    const b = t[i + 1] ?? ''
    const va = LETTER_VALUES[a] ?? 0
    const vb = LETTER_VALUES[b] ?? 0
    if (va < vb && !SUBTRACTIVE.includes(a + b)) {
      if (a in MAY_SUBTRACT_FROM) {
        return `“${a}${b}” is not a subtractive pair — ${a} may only subtract from ${MAY_SUBTRACT_FROM[a]}.`
      }
      return `“${a}${b}” is not a subtractive pair — ${a} never subtracts.`
    }
  }
  // 2. V, L and D repeated.
  const counts = new Map<string, number>()
  for (const ch of t) counts.set(ch, (counts.get(ch) ?? 0) + 1)
  for (const ch of ['V', 'L', 'D']) {
    if ((counts.get(ch) ?? 0) > 1) {
      return `“${ch}” appears ${(counts.get(ch) ?? 0)} times — V, L and D never repeat; each stands alone.`
    }
  }
  // 3. A run of four or more identical letters.
  let runCh = ''
  let runLen = 0
  for (const ch of t) {
    if (ch === runCh) runLen += 1
    else {
      runCh = ch
      runLen = 1
    }
    if (runLen > 3) {
      return `“${runCh.repeat(runLen)}” — ${runCh} repeats ${runLen} times in a row; I, X, C and M run at most three times.`
    }
  }
  // 4. A letter that subtracts repeated: the run ending just before a larger
  //    letter must be exactly one letter long (IIX is not 8; VIII is).
  for (let i = 0; i < t.length - 1; i++) {
    const a = t[i] ?? ''
    const b = t[i + 1] ?? ''
    if ((LETTER_VALUES[a] ?? 0) < (LETTER_VALUES[b] ?? 0)) {
      let start = i
      while (start > 0 && t[start - 1] === a) start -= 1
      const run = t.slice(start, i + 1)
      if (run.length > 1) {
        return `“${run}” before “${b}” — the letter that subtracts cannot repeat; a single I, X or C does the subtracting.`
      }
    }
  }
  // 5. A subtractive pair used more than once.
  for (const pair of SUBTRACTIVE) {
    const hits = t.split(pair).length - 1
    if (hits > 1) {
      return `“${pair}” appears ${hits} times — a subtractive pair is used at most once.`
    }
  }
  // 6. Everything else is an ordering problem.
  return `“${t}” does not follow the classical order — each place appears once, in descending shapes: M; CM, CD, D, C; XC, XL, L, X; IX, IV, V, I.`
}

// ------------------------------------------------------------ conversion ---

type ModeSetting = 'auto' | 'n2r' | 'r2n'

type DetectKind = 'empty' | 'digits' | 'roman' | 'mixed'

function detectKind(raw: string): DetectKind {
  const t = raw.trim()
  if (t === '') return 'empty'
  if (/^[0-9]+$/.test(t)) return 'digits'
  if (/^[IVXLCDM]+$/.test(t.toUpperCase())) return 'roman'
  return 'mixed'
}

type ConvResult =
  | { kind: 'ok'; output: string; breakdown: string | null }
  | { kind: 'error'; why: string }
  | { kind: 'idle'; why: string }

const RANGE_MESSAGE = 'Roman notation runs 1–3999 — 4000 needs the vinculum this tool does not fake.'

/** Digits-only number → Roman over 1–3999, with every refusal named. */
function convertNumber(raw: string, forced: boolean): ConvResult {
  const t = raw.trim()
  if (t === '') {
    return {
      kind: 'idle',
      why: forced
        ? 'Type a number from 1 to 3999 — the numeral appears here as you type.'
        : 'Type a number or a Roman numeral — the conversion appears here as you type.',
    }
  }
  if (!/^[0-9]+$/.test(t)) {
    if (forced && /^[IVXLCDM]+$/i.test(t)) {
      return { kind: 'error', why: `“${t}” is already a Roman numeral — switch the direction to Roman → Number.` }
    }
    return {
      kind: 'error',
      why: 'Digits only — Roman numerals count whole units: no sign, no decimal point, no letters.',
    }
  }
  const stripped = t.replace(/^0+(?=\d)/, '')
  if (stripped.length > 4) return { kind: 'error', why: RANGE_MESSAGE }
  const v = Number(stripped)
  if (v === 0) {
    return { kind: 'error', why: 'Roman notation has no zero — there is nothing below I to write.' }
  }
  if (v > 3999) {
    return { kind: 'error', why: RANGE_MESSAGE }
  }
  const parts = placeParts(v)
  return {
    kind: 'ok',
    output: numberToRoman(v),
    breakdown: `${v} = ${parts.map((p) => p.sym).join(' + ')} = ${parts.map((p) => p.val).join(' + ')}`,
  }
}

/** Strict Roman → number: named errors, pair-first tokens, 1–3999 only. */
function convertRoman(raw: string, forced: boolean): ConvResult {
  const t = raw.trim().toUpperCase()
  if (t === '') {
    return {
      kind: 'idle',
      why: forced
        ? 'Type a numeral in Roman letters (I V X L C D M) — the number appears here as you type.'
        : 'Type a number or a Roman numeral — the conversion appears here as you type.',
    }
  }
  const bad = t.match(/[^IVXLCDM]/)
  if (bad) {
    if (forced && /^[0-9]+$/.test(t)) {
      return { kind: 'error', why: `“${t}” is already a number — switch the direction to Number → Roman.` }
    }
    return {
      kind: 'error',
      why: `“${bad[0]}” is not a Roman numeral character — the alphabet is I, V, X, L, C, D, M.`,
    }
  }
  if (!ROMAN_GRAMMAR.test(t)) {
    return { kind: 'error', why: diagnoseRoman(t) }
  }
  const tokens = romanTokens(t)
  let total = 0
  for (const tok of tokens) total += tok.val
  if (total < 1 || total > 3999) {
    // Unreachable under the anchored grammar; kept as an honest guard.
    return { kind: 'error', why: RANGE_MESSAGE }
  }
  return {
    kind: 'ok',
    output: String(total),
    breakdown: `${t} = ${tokens.map((k) => k.tok).join(' + ')} = ${tokens.map((k) => k.val).join(' + ')}`,
  }
}

/** One conversion, in whichever direction the mode + input agree on. */
function convertLine(raw: string, mode: ModeSetting, forced: boolean): ConvResult {
  if (mode === 'n2r') return convertNumber(raw, forced)
  if (mode === 'r2n') return convertRoman(raw, forced)
  const kind = detectKind(raw)
  if (kind === 'digits') return convertNumber(raw, false)
  if (kind === 'roman') return convertRoman(raw, false)
  if (kind === 'mixed') {
    return {
      kind: 'idle',
      why: `“${raw.trim()}” mixes the two alphabets — this takes all digits (number → Roman) or Roman letters only (Roman → number).`,
    }
  }
  return { kind: 'idle', why: 'Type a number or a Roman numeral — the conversion appears here as you type.' }
}

// ------------------------------------------------------------ batch rows ---

interface BatchRow {
  line: number
  input: string
  result: ConvResult
}

/** Batch always auto-detects per line — the registry promises it, and a
 *  pasted list mixes numbers and numerals far too often to do otherwise. */
function buildBatchRows(text: string): BatchRow[] {
  const rows: BatchRow[] = []
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    if (line.trim() === '') continue
    rows.push({ line: i + 1, input: line.trim(), result: convertLine(line, 'auto', false) })
  }
  return rows
}

// ---------------------------------------------------------------- sample ---

const SAMPLE_SINGLE = '1994'
const SAMPLE_BATCH = '1994\nMCMXCIV\nMMXXV\n3888\nXLII'

// ------------------------------------------------------------- the tool ---

export function RomanNumeralsTool() {
  const [text, setText] = useState('')
  const [mode, setMode] = useState<ModeSetting>('auto')
  const [batch, setBatch] = useState(false)
  const [batchText, setBatchText] = useState('')

  const result = convertLine(text, mode, mode !== 'auto')

  const batchRows = batch ? buildBatchRows(batchText) : []
  const okCount = batchRows.filter((r) => r.result.kind === 'ok').length
  const errCount = batchRows.filter((r) => r.result.kind === 'error').length

  const setSingle = (v: string) => setText(v)
  const setList = (v: string) => setBatchText(v.replace(/\r\n?/g, '\n'))

  const clearAll = () => {
    setText('')
    setBatchText('')
  }

  const loadSample = () => {
    if (batch) setList(SAMPLE_BATCH)
    else setSingle(SAMPLE_SINGLE)
  }

  const directionLabel =
    mode === 'n2r'
      ? 'Number → Roman · forced'
      : mode === 'r2n'
        ? 'Roman → Number · forced'
        : result.kind === 'ok'
          ? detectKind(text) === 'digits'
            ? 'Number → Roman · detected'
            : 'Roman → Number · detected'
          : 'Auto-detect'

  const modes: Array<{ key: ModeSetting; label: string }> = [
    { key: 'auto', label: 'Auto-detect' },
    { key: 'n2r', label: 'Number → Roman' },
    { key: 'r2n', label: 'Roman → Number' },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card p-4" role="group" aria-label="Roman numerals mode">
        <h2 className="text-sm font-semibold">Direction</h2>
        <div className="inline-flex rounded-lg border p-0.5" data-testid="roman-mode" role="group" aria-label="Force the conversion direction">
          {modes.map((m) => (
            <Button
              key={m.key}
              type="button"
              variant="ghost"
              size="sm"
              className={`min-h-[44px] rounded-md px-3 ${mode === m.key ? 'bg-muted font-medium text-foreground' : 'text-muted-foreground'}`}
              aria-pressed={mode === m.key}
              onClick={() => setMode(m.key)}
            >
              {m.label}
            </Button>
          ))}
        </div>
        <span className="flex items-center gap-2">
          <Switch
            id="roman-batch-toggle"
            data-testid="roman-batch-toggle"
            checked={batch}
            onCheckedChange={setBatch}
            aria-label="Batch mode — convert a list, one value per line"
          />
          <Label htmlFor="roman-batch-toggle" className="text-sm font-normal">
            Batch mode — one value per line
          </Label>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="roman-sample" onClick={loadSample}>
            Try a sample
          </Button>
          {(text || batchText) && (
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="roman-clear" onClick={clearAll}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {batch ? (
        <div className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center gap-1">
              <Label htmlFor="roman-batch-textarea">Batch list — one number or numeral per line</Label>
              <PasteButton target="the batch list" onPaste={setList} />
            </div>
            <Textarea
              id="roman-batch-textarea"
              data-testid="roman-batch-textarea"
              value={batchText}
              onChange={(e) => setList(e.target.value)}
              placeholder="Paste a list — 1994, MCMXCIV, XLII … each line auto-detects its direction and converts independently."
              aria-label="Batch list of numbers and Roman numerals, one per line"
              className="min-h-28 font-mono text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground" role="status" aria-live="polite">
              {batchRows.length === 0
                ? 'the table fills in as you type — blank lines are skipped, and every line auto-detects its direction'
                : `${batchRows.length} line${batchRows.length === 1 ? '' : 's'} — ${okCount} converted${errCount > 0 ? `, ${errCount} refused with the reason named` : ''}`}
            </p>
            <div className="max-h-96 overflow-y-auto rounded-xl border bg-card pr-1" data-testid="roman-batch-table">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">Line</TableHead>
                    <TableHead>Input</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Copy result</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batchRows.map((row) => (
                    <BatchRowView key={row.line} row={row} />
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          <RulesPanel />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center gap-1">
                <Label htmlFor="roman-input">Input — a number or a numeral, either direction</Label>
                <PasteButton target="the roman converter" onPaste={setSingle} />
              </div>
              <Input
                id="roman-input"
                data-testid="roman-input"
                value={text}
                onChange={(e) => setSingle(e.target.value)}
                placeholder="Try 1994 or MCMXCIV — the direction auto-detects."
                autoComplete="off"
                spellCheck={false}
                aria-label="Number or Roman numeral to convert"
                className="h-11 font-mono text-base uppercase tracking-wide"
              />
            </div>

            <ResultCard result={result} directionLabel={directionLabel} />
          </div>

          <RulesPanel />
        </div>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground" data-testid="roman-footnote">
        Both directions stop at 3999 (MMMCMXCIX) — there is no zero, and larger values need the vinculum (a bar over
        the numeral) that plain text cannot carry, so they are refused instead of faked. Parsing is strict, never
        lenient: V, L and D never repeat; I, X, C and M run at most three times; a smaller letter may precede a larger
        one only as one of the six subtractive pairs (IV IX XL XC CD CM), and the letter that subtracts stands alone
        and is used once — anything else names the exact rule it broke. Batch mode auto-detects the direction of each
        line independently, and blank lines are skipped.
      </p>

      <PrivacyStrip detail="Every conversion is computed in this tab as you type — nothing stored or sent anywhere. Conversions are transient: reload clears the page, and there is no localStorage key." />
    </div>
  )
}

// -------------------------------------------------------------- subviews ---

function ResultCard({ result, directionLabel }: { result: ConvResult; directionLabel: string }) {
  const [copied, setCopied] = useState(false)

  async function copyMain() {
    if (result.kind !== 'ok') return
    const ok = await copyWithFeedback(result.output)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <div className="rounded-xl border bg-card p-4" data-testid="roman-result" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          {directionLabel}
        </span>
        {result.kind === 'ok' && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            aria-label={`Copy result ${result.output}`}
            onClick={copyMain}
          >
            {copied ? (
              <Check className="size-3.5 text-primary" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
      </div>
      {result.kind === 'ok' ? (
        <>
          <p className="mt-2 break-all font-mono text-3xl font-semibold tracking-wide">{result.output}</p>
          {result.breakdown && (
            <p className="mt-2 break-all font-mono text-xs text-muted-foreground sm:text-sm">{result.breakdown}</p>
          )}
        </>
      ) : (
        <p className={`mt-2 text-sm leading-relaxed ${result.kind === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
          {result.why}
        </p>
      )}
    </div>
  )
}

function BatchRowView({ row }: { row: BatchRow }) {
  const [copied, setCopied] = useState(false)
  // Capture the narrowed fields once — no discriminant narrowing inside the
  // copy closure, and the JSX reads plain strings. `res` must be a const so
  // the aliased `ok` check narrows the union for every access below.
  const res = row.result
  const ok = res.kind === 'ok'
  const output = ok ? res.output : ''
  const breakdown = ok ? res.breakdown : null

  async function copyRow() {
    if (output === '') return
    const done = await copyWithFeedback(output)
    if (done) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <TableRow data-testid={`roman-batch-row-${row.line}`}>
      <TableCell className="tabular-nums text-muted-foreground">{row.line}</TableCell>
      <TableCell className="max-w-40 whitespace-normal break-all font-mono text-xs">{row.input}</TableCell>
      <TableCell className="whitespace-normal">
        {ok ? (
          <span>
            <span className="font-mono text-sm font-medium">{output}</span>
            {breakdown && <span className="block font-mono text-[11px] text-muted-foreground">{breakdown}</span>}
          </span>
        ) : (
          <span className={`text-xs leading-relaxed ${res.kind === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
            {res.why}
          </span>
        )}
      </TableCell>
      <TableCell>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 text-muted-foreground"
          aria-label={`Copy line ${row.line} result${output ? `: ${output}` : ''}`}
          disabled={!ok}
          onClick={copyRow}
        >
          {copied ? (
            <Check className="size-3.5 text-primary" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
        </Button>
      </TableCell>
    </TableRow>
  )
}

function RulesPanel() {
  return (
    <aside className="h-fit rounded-xl border bg-card p-4" data-testid="roman-rules" aria-label="Roman numeral rules">
      <h2 className="text-sm font-semibold">The rules</h2>
      <p className="mt-2 text-xs text-muted-foreground">Seven letters, seven values:</p>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        {RULES_LETTERS.map((l) => (
          <span key={l.letter} className="flex items-baseline justify-between rounded bg-muted px-2 py-1 font-mono text-xs">
            <span className="font-semibold">{l.letter}</span>
            <span className="tabular-nums text-muted-foreground">{l.value}</span>
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Six subtractive pairs — the only legal small-before-large:</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {RULES_PAIRS.map((p) => (
          <span key={p.pair} className="inline-flex items-baseline gap-1 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px]">
            <span className="font-semibold">{p.pair}</span>
            <span className="tabular-nums text-muted-foreground">{p.value}</span>
          </span>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        V, L and D never repeat. I, X, C and M run at most three times. The letter that subtracts stands alone and is
        used once — so IIII, VV, VX and IIX all fail, each with the rule it broke named.
      </p>
    </aside>
  )
}
