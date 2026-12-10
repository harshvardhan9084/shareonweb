'use client'

// Capture Groups — runs a regex against test text with 'g' always on and
// lists every match's capture groups in a table: position, full match,
// numbered groups and named groups. The i / m / s flags pass straight to the
// engine; the x (free-spacing) flag is emulated in this file, because
// JavaScript's RegExp has no x flag — unescaped whitespace and # comments
// outside character classes are stripped before compiling, and the checkbox
// says "emulated" so nobody expects PCRE-exact behaviour. Matching stops
// honestly at 5000 matches instead of wedging the tab. Everything runs in
// this tab.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------ limits ---

/** Test text cap: matching far more than this on the main thread stalls the
 *  tab, so the tool refuses and says so. */
const MAX_TEXT = 200_000
/** Hard stop for match collection — refine the pattern instead of hanging. */
const MAX_MATCHES = 5000

interface CaptureFlags {
  i: boolean
  m: boolean
  s: boolean
  x: boolean
}

interface CaptureSettings {
  flags: CaptureFlags
}

const DEFAULTS: CaptureSettings = {
  flags: { i: false, m: false, s: false, x: false },
}

// ------------------------------------------------------------------ samples --

const SAMPLE_PATTERN = '^(?<timestamp>\\S+)\\s+(?<level>INFO|WARN|ERROR|DEBUG)\\s+(?<area>[\\w-]+):\\s+(?<message>.*)$'

const SAMPLE_TEXT = `2026-03-14T09:21:07Z INFO auth: session created for user u1042
2026-03-14T09:21:32Z DEBUG db: query took 12ms
2026-03-14T09:22:04Z WARN quota: 87% of daily limit used
2026-03-14T09:23:11Z ERROR payments: gateway timeout after 3000ms
2026-03-14T09:23:15Z INFO retry: attempt 2 succeeded`

// ----------------------------------------------------- x-flag emulation -----

/** Strip unescaped whitespace and # comments outside character classes —
 *  the honest core of PCRE's extended mode. Approximate by design: exotic
 *  constructs (whitespace inside quantifier braces) may behave differently,
 *  which is why the checkbox is labelled emulated. */
function expandFreeSpacing(pattern: string): string {
  let out = ''
  let inClass = false
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '\\') {
      out += c + (pattern[i + 1] ?? '')
      i++
      continue
    }
    if (inClass) {
      out += c
      if (c === ']') inClass = false
      continue
    }
    if (c === '[') {
      inClass = true
      out += c
      continue
    }
    if (c === '#') {
      while (i < pattern.length && pattern[i] !== '\n') i++
      continue
    }
    if (/\s/.test(c)) continue
    out += c
  }
  return out
}

// ----------------------------------------------------------------- matching --

interface MatchRow {
  index: number
  position: number
  full: string
  groups: Array<string | null>
  named: Record<string, string | null>
}

interface MatchResult {
  rows: Array<MatchRow>
  groupCount: number
  namedNames: string[]
  stopped: boolean
}

function runMatches(pattern: string, flags: CaptureFlags, text: string): MatchResult | { error: string } {
  const jsPattern = flags.x ? expandFreeSpacing(pattern) : pattern
  const jsFlags = `g${flags.i ? 'i' : ''}${flags.m ? 'm' : ''}${flags.s ? 's' : ''}`
  let re: RegExp
  try {
    re = new RegExp(jsPattern, jsFlags)
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Invalid regular expression' }
  }
  // Probe the capture count by adding an empty-match alternative: the exec
  // array length minus 1 is the number of capture groups the pattern owns.
  let groupCount = 0
  try {
    const probe = new RegExp(`${jsPattern}|`, jsFlags)
    const arr = probe.exec('')
    groupCount = Math.max((arr?.length ?? 1) - 1, 0)
  } catch {
    groupCount = 0 // the probe cannot make an otherwise-valid pattern invalid
  }
  const rows: Array<MatchRow> = []
  let stopped = false
  re.lastIndex = 0
  let m = re.exec(text)
  while (m !== null) {
    // zero-length matches would loop forever — step past them explicitly and
    // do not count them as rows (a pattern that matches only empty strings
    // honestly reports zero matches)
    if (m.index === re.lastIndex) {
      re.lastIndex++
      m = re.exec(text)
      continue
    }
    if (rows.length >= MAX_MATCHES) {
      stopped = true
      break
    }
    rows.push({
      index: rows.length + 1,
      position: m.index,
      full: m[0],
      groups: Array.from({ length: groupCount }, (_, g) => (m![g + 1] === undefined ? null : m![g + 1])),
      named: m.groups
        ? Object.fromEntries(Object.entries(m.groups).map(([k, v]) => [k, v === undefined ? null : v]))
        : {},
    })
    m = re.exec(text)
  }
  const namedNames: string[] = []
  for (const row of rows) {
    for (const k of Object.keys(row.named)) {
      if (!namedNames.includes(k)) namedNames.push(k)
    }
  }
  return { rows, groupCount, namedNames, stopped }
}

// ------------------------------------------------------------------ export --

function csvCell(v: string): string {
  if (v.includes('"') || v.includes(',') || v.includes('\n') || v.includes('\r')) {
    return `"${v.replaceAll('"', '""')}"`
  }
  return v
}

function cellText(v: string | null): string {
  return v === null ? '' : v
}

// ---------------------------------------------------------------- component --

export function CaptureGroupsTool() {
  const [settings, set] = useToolSettings<CaptureSettings>('capturegroups', DEFAULTS)
  const { flags } = settings
  const [pattern, setPattern] = useState('')
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  const overText = text.length > MAX_TEXT

  const result = useMemo(() => {
    if (pattern.trim() === '' || text.trim() === '' || overText) return null
    return runMatches(pattern, flags, text)
  }, [pattern, flags, text, overText])

  const setFlag = (f: keyof CaptureFlags, v: boolean) => set({ flags: { ...flags, [f]: v } })

  const jsonOut = useMemo(() => {
    if (!result || 'error' in result) return ''
    return JSON.stringify(
      result.rows.map((r) => ({ match: r.full, position: r.position, groups: r.groups, named: r.named })),
      null,
      2,
    )
  }, [result])

  const csvOut = useMemo(() => {
    if (!result || 'error' in result) return ''
    const head = ['match_index', 'position', 'full_match']
    const groupCols = Array.from({ length: result.groupCount }, (_, g) => `group_${g + 1}`)
    const namedCols = result.namedNames
    const lines = [[...head, ...groupCols, ...namedCols].map(csvCell).join(',')]
    for (const r of result.rows) {
      const cells = [
        String(r.index),
        String(r.position),
        r.full,
        ...Array.from({ length: result.groupCount }, (_, g) => cellText(r.groups[g] ?? null)),
        ...namedCols.map((n) => cellText(r.named[n] ?? null)),
      ]
      lines.push(cells.map(csvCell).join(','))
    }
    return lines.join('\n')
  }, [result])

  const copyJson = async () => {
    if (!jsonOut) return
    try {
      await navigator.clipboard.writeText(jsonOut)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // clipboard refused — the JSON download is the fallback
    }
  }

  const downloadJson = () => {
    if (!jsonOut) return
    downloadBlob(new Blob([jsonOut], { type: 'application/json' }), safeFilename('capture-groups.json', 'capture-groups.json'))
  }

  const downloadCsv = () => {
    if (!csvOut) return
    downloadBlob(new Blob([`\uFEFF${csvOut}`], { type: 'text/csv;charset=utf-8' }), safeFilename('capture-groups.csv', 'capture-groups.csv'))
  }

  const flagDefs: Array<{ id: keyof CaptureFlags; label: string }> = [
    { id: 'i', label: 'i — ignore case' },
    { id: 'm', label: 'm — multiline' },
    { id: 's', label: 's — dot matches newline' },
    { id: 'x', label: 'x — free-spacing (emulated)' },
  ]

  const matches = result && !('error' in result) ? result : null
  const regexError = result && 'error' in result ? result.error : ''

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-1">
            <Label htmlFor="capture-groups-pattern">Pattern (capture groups with (?&lt;name&gt;…) get named columns)</Label>
            <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="capture-groups-sample" onClick={() => { setPattern(SAMPLE_PATTERN); setText(SAMPLE_TEXT); setFlag('m', true) }}>
              Try a sample
            </Button>
          </div>
          <Textarea
            id="capture-groups-pattern"
            data-testid="capture-groups-pattern"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            rows={2}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2" role="group" aria-label="Regular expression flags">
          <label className="flex items-center gap-2 text-xs" title="The g flag is always on here — the table lists every match">
            <Checkbox checked disabled aria-readonly data-testid="capture-groups-flag-g" />
            <span className="text-muted-foreground">g — global (always on)</span>
          </label>
          {flagDefs.map((f) => (
            <label key={f.id} className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={flags[f.id]}
                onCheckedChange={(v) => setFlag(f.id, v === true)}
                aria-label={f.label}
                data-testid={`capture-groups-flag-${f.id}`}
              />
              <span>{f.label}</span>
            </label>
          ))}
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor="capture-groups-text">Test text</Label>
            <PasteButton target="test text" onPaste={setText} />
          </div>
          <Textarea
            id="capture-groups-text"
            data-testid="capture-groups-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{text.length.toLocaleString('en-US')} chars</p>
        </div>

        {overText && (
          <p role="alert" data-testid="capture-groups-too-large" className="mt-2 text-sm text-destructive">
            The test text is over the 200 KB cap ({text.length.toLocaleString('en-US')} chars) — matching that much on the main
            thread would stall the page. Trim it down first.
          </p>
        )}
        {regexError && (
          <p role="alert" data-testid="capture-groups-error" className="mt-2 text-sm text-destructive">
            Invalid regular expression — {regexError}
          </p>
        )}

        <PrivacyStrip detail="The pattern compiles and runs against your text entirely in this tab — nothing is uploaded. Only the flag checkboxes persist in this browser as sow-capturegroups-settings-v1; the tool never stores the data itself (pattern and text included), everything runs in this tab." />
      </div>

      {matches && (
        <div className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Matches</h2>
            <p data-testid="capture-groups-stats" role="status" aria-live="polite" className="text-xs text-muted-foreground">
              {matches.rows.length.toLocaleString('en-US')} match{matches.rows.length === 1 ? '' : 'es'}
              {' '}· {matches.groupCount} capture group{matches.groupCount === 1 ? '' : 's'}
              {matches.namedNames.length > 0 && ` · ${matches.namedNames.length} named`}
              {matches.stopped && ' — stopped at 5000 matches — refine the pattern'}
            </p>
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="capture-groups-copy-json" onClick={copyJson} disabled={!jsonOut}>
                {copied ? 'Copied' : 'Copy JSON'}
              </Button>
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="capture-groups-download-json" onClick={downloadJson} disabled={!jsonOut}>
                <Download className="size-3.5" aria-hidden="true" />
                JSON
              </Button>
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="capture-groups-download-csv" onClick={downloadCsv} disabled={!csvOut}>
                <Download className="size-3.5" aria-hidden="true" />
                CSV
              </Button>
            </div>
          </div>
          {matches.rows.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">
              The pattern compiles but matched nothing in this text.
            </p>
          ) : (
            <div tabIndex={0} aria-label="Capture-group matches table, scrollable" className="max-h-96 overflow-y-auto" data-testid="capture-groups-table">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr>
                    <th className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">#</th>
                    <th className="border-b px-3 py-2 text-left text-xs font-medium text-muted-foreground">Position</th>
                    <th className="border-b px-3 py-2 text-left text-xs font-semibold">Full match</th>
                    {Array.from({ length: matches.groupCount }, (_, g) => (
                      <th key={g} className="border-b px-3 py-2 text-left text-xs font-semibold">${g + 1}</th>
                    ))}
                    {matches.namedNames.map((n) => (
                      <th key={n} className="border-b px-3 py-2 text-left text-xs font-semibold">{n}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matches.rows.map((r) => (
                    <tr key={r.index} className="hover:bg-muted/40">
                      <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{r.index}</td>
                      <td className="border-b px-3 py-1.5 text-xs text-muted-foreground tabular-nums">{r.position}</td>
                      <td className={cn('max-w-[280px] truncate border-b px-3 py-1.5 font-mono text-xs')}>{r.full === '' ? '""' : r.full}</td>
                      {Array.from({ length: matches.groupCount }, (_, g) => {
                        const v = r.groups[g]
                        return (
                          <td key={g} className="max-w-[220px] truncate border-b px-3 py-1.5 font-mono text-xs">
                            {v === null ? <span className="text-muted-foreground">—</span> : v === '' ? '""' : v}
                          </td>
                        )
                      })}
                      {matches.namedNames.map((n) => {
                        const v = r.named[n]
                        return (
                          <td key={n} className="max-w-[220px] truncate border-b px-3 py-1.5 font-mono text-xs">
                            {v === null || v === undefined ? <span className="text-muted-foreground">—</span> : v === '' ? '""' : v}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {matches.stopped && (
            <p role="alert" className="border-t px-4 py-2.5 text-xs text-destructive">
              stopped at 5000 matches — refine the pattern
            </p>
          )}
        </div>
      )}
    </div>
  )
}
