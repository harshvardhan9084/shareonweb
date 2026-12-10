'use client'

// Unicode Inspector — every character of the pasted text, one row each:
// the character, its code point, decimal value, UTF-8 bytes and a coarse
// class — with the standout job of FINDING invisible characters that ride
// along when text is copied between apps (zero-width spaces, soft hyphens,
// BOMs, direction marks, NBSPs, tabs). Tinted rows carry a name in the last
// column; the block summary counts coarse ranges, honestly labelled as
// coarse. Everything is computed in this tab: the text is never stored and
// never transmitted. Only the filter choice persists
// (sow-unicode-inspector-settings-v1).

import { useMemo, useState } from 'react'
import { Binary, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

type RowClass = 'Letter' | 'Digit' | 'Punctuation' | 'Symbol' | 'Space' | 'Mark' | 'Invisible' | 'Other'
type CharFilter = 'all' | 'flagged' | 'nonascii'

const FILTER_LABELS: Array<[CharFilter, string]> = [
  ['all', 'All characters'],
  ['flagged', 'Flagged / invisible only'],
  ['nonascii', 'Non-ASCII only'],
]

// Module-scope DEFAULTS constant — useToolSettings requires a stable identity.
const DEFAULTS = {
  filter: 'all' as CharFilter,
}

// Rendering cap: the per-character table shows the first 2,000 characters —
// beyond that the row says so instead of pretending. Analysis (counts and
// the block summary) scans up to 100,000 characters so very long pastes
// cannot stall the tab; both caps are stated out loud in the UI.
const TABLE_CAP = 2000
const SCAN_CAP = 100000

/**
 * Characters worth a second look, with their plain-language names. This is
 * the tool's curated watchlist, NOT the Unicode NameList: controls, the
 * zero-width family, direction marks and isolates, BOM, NBSP, soft hyphen,
 * the typographic spaces that are not plain spaces, variation selectors,
 * noncharacters and the replacement character (a sign of broken encoding).
 */
function flagReason(cp: number): string | null {
  const named: Map<number, string> = NAMED_INVISIBLE
  if (named.has(cp)) return named.get(cp)!
  if (cp <= 0x1f) return 'C0 control character'
  if (cp === 0x7f) return 'Delete (DEL)'
  if (cp >= 0x80 && cp <= 0x9f) return 'C1 control character'
  if (cp >= 0xfe00 && cp <= 0xfe0f) return `Variation selector ${cp - 0xfe00 + 1}`
  if (cp >= 0x2000 && cp <= 0x200a) return FANCY_SPACE_NAMES[cp - 0x2000]
  if (cp === 0x202f) return 'Narrow no-break space'
  if (cp === 0x205f) return 'Medium mathematical space'
  if (cp === 0x3000) return 'Ideographic space'
  if (cp === 0xfffd) return 'Replacement character — a sign of broken encoding'
  if (cp === 0xfffe || cp === 0xffff) return 'Noncharacter — guaranteed-invalid code point'
  return null
}

const FANCY_SPACE_NAMES = [
  'En quad',
  'Em quad',
  'En space',
  'Em space',
  'Three-per-em space',
  'Four-per-em space',
  'Six-per-em space',
  'Figure space',
  'Punctuation space',
  'Thin space',
  'Hair space',
]

const NAMED_INVISIBLE = new Map<number, string>([
  [0x0000, 'Null'],
  [0x0009, 'Tab'],
  [0x000a, 'Line feed (LF)'],
  [0x000b, 'Vertical tab'],
  [0x000c, 'Form feed'],
  [0x000d, 'Carriage return (CR)'],
  [0x001b, 'Escape'],
  [0x0085, 'Next line (NEL)'],
  [0x00a0, 'Non-breaking space (NBSP)'],
  [0x00ad, 'Soft hyphen'],
  [0x061c, 'Arabic letter mark'],
  [0x180e, 'Mongolian vowel separator'],
  [0x200b, 'Zero width space'],
  [0x200c, 'Zero width non-joiner'],
  [0x200d, 'Zero width joiner'],
  [0x200e, 'Left-to-right mark'],
  [0x200f, 'Right-to-left mark'],
  [0x202a, 'Left-to-right embedding'],
  [0x202b, 'Right-to-left embedding'],
  [0x202c, 'Pop directional formatting'],
  [0x202d, 'Left-to-right override'],
  [0x202e, 'Right-to-left override'],
  [0x2060, 'Word joiner'],
  [0x2066, 'Left-to-right isolate'],
  [0x2067, 'Right-to-left isolate'],
  [0x2068, 'First strong isolate'],
  [0x2069, 'Pop directional isolate'],
  [0xfeff, 'Byte order mark (BOM)'],
])

/** Typographic spaces: still spaces (class column says Space), but named and
 *  tinted — pasted from word processors they quietly break exact matching. */
function isFancySpace(cp: number): boolean {
  return (cp >= 0x2000 && cp <= 0x200a) || cp === 0x202f || cp === 0x205f || cp === 0x3000
}

/**
 * Coarse classification with regex category tests. Mark (combining accents
 * and friends) is its own class on purpose: "é" written as e + U+0301 is
 * ordinary text, and flagging it red would be a false alarm in exactly the
 * text this tool should be trusted on.
 */
function classify(ch: string, cp: number): RowClass {
  const reason = flagReason(cp)
  if (reason !== null) {
    if (isFancySpace(cp)) return 'Space'
    if (cp === 0xfffd) return 'Symbol'
    return 'Invisible'
  }
  if (/\p{M}/u.test(ch)) return 'Mark'
  if (/\p{L}/u.test(ch)) return 'Letter'
  if (/\p{N}/u.test(ch)) return 'Digit'
  if (/\p{P}/u.test(ch)) return 'Punctuation'
  if (/\p{S}/u.test(ch)) return 'Symbol'
  if (/\s/u.test(ch)) return 'Space'
  return 'Other'
}

/** The name column: the flag reason when there is one, else combining marks
 *  get their honest label, else an em dash. */
function nameFor(ch: string, cp: number): string | null {
  const reason = flagReason(cp)
  if (reason !== null) return reason
  if (/\p{M}/u.test(ch)) return 'Combining mark'
  return null
}

function hexOf(cp: number): string {
  return `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`
}

// Coarse range buckets — deliberately coarse and labelled as such. A char
// outside every bucket lands in "Everything else". This is not a Unicode
// block database and the UI says so.
const RANGES: Array<{ label: string; span: string; from: Array<[number, number]> }> = [
  { label: 'ASCII', span: 'U+0000–U+007F', from: [[0x0000, 0x007f]] },
  { label: 'Latin-1 Supplement', span: 'U+0080–U+00FF', from: [[0x0080, 0x00ff]] },
  { label: 'Latin Extended', span: 'U+0100–U+024F, U+1E00–U+1EFF', from: [[0x0100, 0x024f], [0x1e00, 0x1eff]] },
  { label: 'Greek & Cyrillic', span: 'U+0370–U+04FF', from: [[0x0370, 0x04ff]] },
  { label: 'CJK', span: 'U+2E80–U+9FFF', from: [[0x2e80, 0x9fff]] },
  {
    label: 'Emoji blocks',
    span: 'U+2600–U+27BF, U+2B00–U+2BFF, U+1F000–U+1FAFF',
    from: [[0x2600, 0x27bf], [0x2b00, 0x2bff], [0x1f000, 0x1faff]],
  },
]

// The sample plants one of each headline offender, written as \uXXXX escapes
// so the source stays readable — every escape below is a real invisible
// character in the loaded text.
const SAMPLE =
  'Between apps, hidden passengers ride along: a zero\u200bwidth space inside this word, a soft\u00adhyphen here, a no\u00a0break space gluing these two, an em\u2003space padding this one.' +
  '\nA right\u200dto\u200dleft mark \u200fturns bidi brittle, a BOM hides at the end\uFEFF, and hello 你好 🚀 é plus e\u0301 (that second one is e + combining accent) rounds it out.'

interface Row {
  ch: string
  cp: number
  hex: string
  dec: number
  bytes: string
  cls: RowClass
  name: string | null
  flagged: boolean
}

/** What prints in the Char column: spaces render as ␣, tinted zero-width and
 *  control characters as · — the code point column is the truth. */
function displayChar(row: Row): string {
  if (row.cls === 'Space') return '␣'
  if (row.flagged) return '·'
  return row.ch
}

export function UnicodeInspectorTool() {
  const [text, setText] = useState('')
  const [settings, set] = useToolSettings('unicode-inspector', DEFAULTS)
  const { filter } = settings
  const [copied, setCopied] = useState(false)

  const analysis = useMemo(() => {
    let total = 0
    let flagged = 0
    let nonascii = 0
    let other = 0
    let capped = false
    const rangeCounts = RANGES.map(() => 0)
    const rows: Row[] = []
    const enc = new TextEncoder()
    for (const ch of text) {
      if (total >= SCAN_CAP) {
        capped = true
        break
      }
      total++
      const cp = ch.codePointAt(0) ?? 0
      const reason = flagReason(cp)
      if (reason !== null) flagged++
      if (cp > 0x7f) nonascii++
      let hit = false
      for (let i = 0; i < RANGES.length; i++) {
        for (const [a, b] of RANGES[i].from) {
          if (cp >= a && cp <= b) {
            rangeCounts[i]++
            hit = true
            break
          }
        }
        if (hit) break
      }
      if (!hit) other++
      if (rows.length < TABLE_CAP) {
        rows.push({
          ch,
          cp,
          hex: hexOf(cp),
          dec: cp,
          // A lone surrogate encodes as EF BF BD — the same replacement bytes
          // every browser produces; the row shows what is really stored.
          bytes: [...enc.encode(ch)].map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' '),
          cls: classify(ch, cp),
          name: nameFor(ch, cp),
          flagged: reason !== null,
        })
      }
    }
    return { total, flagged, nonascii, other, capped, rangeCounts, rows }
  }, [text])

  const displayRows = useMemo(() => {
    if (filter === 'flagged') return analysis.rows.filter((r) => r.flagged)
    if (filter === 'nonascii') return analysis.rows.filter((r) => r.cp > 0x7f)
    return analysis.rows
  }, [analysis.rows, filter])

  async function copyReport() {
    // TSV of exactly the rows currently shown (filter and cap included).
    const lines = ['char\tcode point\tdecimal\tutf-8 bytes\tclass\tname']
    for (const r of displayRows) {
      // JSON-escape the char column so tabs and newlines cannot break the TSV.
      const ch = JSON.stringify(r.ch).slice(1, -1)
      lines.push([ch, r.hex, String(r.dec), r.bytes, r.cls, r.name ?? ''].join('\t'))
    }
    const ok = await copyWithFeedback(lines.join('\n'))
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }
  }

  const stats: Array<[string, string, number, boolean]> = [
    ['unicode-inspector-stat-total', 'Characters scanned', analysis.total, false],
    ['unicode-inspector-stat-flagged', 'Flagged (invisible & suspicious)', analysis.flagged, analysis.flagged > 0],
    ['unicode-inspector-stat-nonascii', 'Non-ASCII', analysis.nonascii, false],
  ]

  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1">
        <Label htmlFor="unicode-inspector-input">Your text</Label>
        <PasteButton target="the unicode inspector" onPaste={setText} />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto min-h-[44px]"
          data-testid="unicode-inspector-sample"
          onClick={() => setText(SAMPLE)}
          title="Loads a built-in sample with planted invisible characters — nothing is fetched"
        >
          <Binary className="size-3.5" aria-hidden="true" /> Try a sample
        </Button>
      </div>
      <Textarea
        id="unicode-inspector-input"
        data-testid="unicode-inspector-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste text — every character is listed live, invisible ones are flagged."
        aria-label="Text to inspect character by character"
        className="min-h-32 text-sm"
      />

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3" role="status" aria-live="polite">
        {stats.map(([id, label, value, hot]) => (
          <div
            key={id}
            data-testid={id}
            className={cn('rounded-lg border bg-card px-3 py-2 text-center', hot && 'border-destructive/40 bg-destructive/[0.06]')}
          >
            <p className={cn('font-mono text-2xl font-semibold tabular-nums', hot && 'text-destructive')}>{value}</p>
            <p className="text-[11px] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {analysis.total > TABLE_CAP && (
        <p className="mt-2 text-xs text-muted-foreground">
          Showing the first 2,000 of {analysis.capped ? `${SCAN_CAP}+ (analysis cap — the paste is longer)` : analysis.total}{' '}
          characters in the table below.
        </p>
      )}
      {analysis.capped && (
        <p className="mt-2 text-xs text-muted-foreground">
          Counts and the block summary cover the first {SCAN_CAP} characters of this paste.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-56">
          <Label htmlFor="unicode-inspector-filter" className="text-xs text-muted-foreground">
            Which rows to list
          </Label>
          <Select value={filter} onValueChange={(v) => set({ filter: v as CharFilter })}>
            <SelectTrigger id="unicode-inspector-filter" data-testid="unicode-inspector-filter" className="mt-1.5 min-h-[44px] w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTER_LABELS.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="min-h-[44px]"
          data-testid="unicode-inspector-report"
          onClick={copyReport}
          disabled={displayRows.length === 0}
        >
          {copied ? <Copy className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy report (TSV)'}
        </Button>
      </div>

      <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border bg-card [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
        <div className="min-w-[640px]" data-testid="unicode-inspector-table">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Char</TableHead>
                <TableHead>Code point</TableHead>
                <TableHead className="text-right">Decimal</TableHead>
                <TableHead>UTF-8 bytes</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Name</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                    {analysis.total === 0
                      ? 'Type or paste text to see the per-character table.'
                      : 'No rows match this filter in the first 2,000 characters.'}
                  </TableCell>
                </TableRow>
              ) : (
                displayRows.map((r, i) => (
                  <TableRow
                    key={`${i}-${r.hex}`}
                    data-testid="unicode-inspector-row"
                    className={cn(r.flagged && 'bg-destructive/[0.06] hover:bg-destructive/10')}
                  >
                    <TableCell
                      className={cn('font-mono text-sm', r.flagged ? 'font-semibold text-destructive' : 'text-muted-foreground')}
                      title={r.name ?? undefined}
                    >
                      {displayChar(r)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{r.hex}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">{r.dec}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{r.bytes}</TableCell>
                    <TableCell className="text-xs">{r.cls}</TableCell>
                    <TableCell className={cn('text-xs', r.flagged ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                      {r.name ?? '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Space-class characters render as ␣ and tinted zero-width or control characters as · — the code point column is
        the truth. Combining accents (é written as e + U+0301) are ordinary text, so they are listed as Mark and never
        tinted.
      </p>

      <div className="mt-5">
        <Label className="text-sm font-medium" htmlFor="unicode-inspector-summary">
          Block-level summary
        </Label>
        <div id="unicode-inspector-summary" className="mt-2 overflow-x-auto rounded-xl border bg-card" data-testid="unicode-inspector-summary">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Coarse range</TableHead>
                <TableHead>Spans</TableHead>
                <TableHead className="text-right">Characters</TableHead>
                <TableHead className="text-right">Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {RANGES.map((r, i) => (
                <TableRow key={r.label}>
                  <TableCell className="text-sm font-medium">{r.label}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">{r.span}</TableCell>
                  <TableCell className="text-right font-mono text-sm tabular-nums">{analysis.rangeCounts[i]}</TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                    {analysis.total > 0 ? `${((analysis.rangeCounts[i] / analysis.total) * 100).toFixed(1)}%` : '—'}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell className="text-sm font-medium">Everything else</TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">—</TableCell>
                <TableCell className="text-right font-mono text-sm tabular-nums">{analysis.other}</TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                  {analysis.total > 0 ? `${((analysis.other / analysis.total) * 100).toFixed(1)}%` : '—'}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          This summary is deliberately coarse — seven buckets, not a Unicode block database. It answers &ldquo;what kind
          of text is this?&rdquo; (ASCII-only? CJK? emoji-heavy?) without pretending to name every block.
        </p>
      </div>

      <PrivacyStrip detail="Everything runs in this tab as you type: the text is not stored between visits and never sent anywhere. Only the filter choice persists in this browser (sow-unicode-inspector-settings-v1); the text itself never does." />
    </div>
  )
}
