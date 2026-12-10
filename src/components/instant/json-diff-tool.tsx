'use client'

// JSON Diff — flattens two JSON documents into path → value maps and diffs
// the maps. Paths are dot paths with array indices (a.b[0].c); objects
// recurse, arrays index. Two views: a readable added / removed / changed
// list with truncated before → after values, and an RFC 6902 JSON Patch
// with properly escaped JSON Pointers (~0 for ~, ~1 for /). A caveat is
// stated honestly: index-shifting array edits can make a generated patch
// sequence apply differently than intended, so review before applying.
// Both documents are parsed and diffed entirely in this tab.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------ limits ---

/** Cap on either side. Two large documents would flood both the flatten walk
 *  and the row list; the tool refuses them with an inline notice. */
const MAX_INPUT = 2_000_000
/** Value previews in the readable list truncate at this length. */
const PREVIEW_LEN = 80

type DiffView = 'list' | 'patch'

interface JsonDiffSettings {
  view: DiffView
}

const DEFAULTS: JsonDiffSettings = {
  view: 'list',
}

// ------------------------------------------------------------------ samples --

const SAMPLE_A = `{
  "app": "shareonweb",
  "quarter": "Q2",
  "tools": ["json-diff", "sql-format"],
  "owner": { "name": "Ada", "email": "ada@example.com" },
  "launched": true
}`

const SAMPLE_B = `{
  "app": "shareonweb",
  "quarter": "Q2",
  "tools": ["json-diff", "sql-format", "markdown-table"],
  "owner": { "name": "Ada", "email": "ada@shareonweb.dev" },
  "deprecated": false
}`

// ------------------------------------------------------------------ flatten --

type Token = string | number

/** Sentinels for empty containers: `{}` and `[]` have no leaf children, so
 *  they are recorded as leaves themselves — otherwise `{}` vs `{"a":1}`
 *  would report as "identical", which would be a lie. */
const EMPTY_OBJECT = Symbol('empty-object')
const EMPTY_ARRAY = Symbol('empty-array')

interface FlatDoc {
  values: Map<string, unknown>
  tokens: Map<string, Token[]>
}

/** Flatten a parsed document into path → value pairs, keeping each path's
 *  token list alongside so the patch view can build exact JSON Pointers. */
function flattenDoc(root: unknown): FlatDoc {
  const doc: FlatDoc = { values: new Map(), tokens: new Map() }
  const walk = (value: unknown, tokens: Token[]) => {
    if (value === EMPTY_OBJECT || value === EMPTY_ARRAY) {
      const p = renderPath(tokens)
      doc.values.set(p, value)
      doc.tokens.set(p, tokens)
      return
    }
    if (value !== null && typeof value === 'object') {
      if (Array.isArray(value)) {
        if (value.length === 0) {
          const p = renderPath(tokens)
          doc.values.set(p, EMPTY_ARRAY)
          doc.tokens.set(p, tokens)
          return
        }
        value.forEach((el, i) => walk(el, [...tokens, i]))
        return
      }
      const keys = Object.keys(value as Record<string, unknown>)
      if (keys.length === 0) {
        const p = renderPath(tokens)
        doc.values.set(p, EMPTY_OBJECT)
        doc.tokens.set(p, tokens)
        return
      }
      for (const k of keys) walk((value as Record<string, unknown>)[k], [...tokens, k])
      return
    }
    const p = renderPath(tokens)
    doc.values.set(p, value)
    doc.tokens.set(p, tokens)
  }
  walk(root, [])
  return doc
}

/** Dot path for display: string keys join with '.', numeric tokens render
 *  as [i]. The root shows as (root). */
function renderPath(tokens: Token[]): string {
  if (tokens.length === 0) return '(root)'
  let out = ''
  for (const t of tokens) {
    if (typeof t === 'number') out += `[${t}]`
    else out += out === '' ? t : `.${t}`
  }
  return out
}

/** RFC 6902 JSON Pointer from the same tokens: '~' becomes '~0' and '/'
 *  becomes '~1' inside every key, exactly as the spec requires. */
function toPointer(tokens: Token[]): string {
  if (tokens.length === 0) return ''
  const esc = (k: string) => k.replaceAll('~', '~0').replaceAll('/', '~1')
  return '/' + tokens.map((t) => (typeof t === 'number' ? String(t) : esc(t))).join('/')
}

function deepEqual(x: unknown, y: unknown): boolean {
  if (x === y) return true // sentinels and primitives compare here
  if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return false
  if (Array.isArray(x) !== Array.isArray(y)) return false
  const kx = Object.keys(x)
  const ky = Object.keys(y)
  if (kx.length !== ky.length) return false
  return kx.every((k) => k in y && deepEqual((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k]))
}

// -------------------------------------------------------------------- diff ---

type Kind = 'added' | 'removed' | 'changed'

interface DiffRow {
  kind: Kind
  path: string
  pointer: string
  old?: unknown
  new?: unknown
}

function diffMaps(a: FlatDoc, b: FlatDoc): DiffRow[] {
  const rows: DiffRow[] = []
  const pointerFor = (path: string) => toPointer(a.tokens.get(path) ?? b.tokens.get(path) ?? [])
  // removals and changes first, in document A's own key order, then the
  // additions in B's order — the same order the patch view emits, so both
  // views tell one story
  for (const [path, old] of a.values) {
    if (!b.values.has(path)) {
      rows.push({ kind: 'removed', path, pointer: pointerFor(path), old })
    } else {
      const nw = b.values.get(path)
      if (!deepEqual(old, nw)) {
        rows.push({ kind: 'changed', path, pointer: pointerFor(path), old, new: nw })
      }
    }
  }
  for (const [path, nw] of b.values) {
    if (!a.values.has(path)) {
      rows.push({ kind: 'added', path, pointer: pointerFor(path), new: nw })
    }
  }
  return rows
}

function truncate(value: unknown): string {
  let s: string
  if (value === EMPTY_OBJECT) s = '{}'
  else if (value === EMPTY_ARRAY) s = '[]'
  else if (typeof value === 'string') s = JSON.stringify(value)
  else if (value === undefined) s = '—'
  else s = String(value)
  return s.length > PREVIEW_LEN ? `${s.slice(0, PREVIEW_LEN - 1)}…` : s
}

function jsonValue(value: unknown): unknown {
  if (value === EMPTY_OBJECT) return {}
  if (value === EMPTY_ARRAY) return []
  return value === undefined ? null : value
}

// ---------------------------------------------------------------- component --

type ParseResult = { ok: true; value: unknown } | { ok: false; msg: string }

function parseDoc(text: string, over: boolean): ParseResult {
  if (text.trim() === '') return { ok: false, msg: '' }
  if (over) return { ok: false, msg: '' } // size refusal renders separately
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : 'Invalid JSON' }
  }
}

export function JsonDiffTool() {
  const [settings, set] = useToolSettings<JsonDiffSettings>('jsondiff', DEFAULTS)
  const { view } = settings
  const [aText, setAText] = useState('')
  const [bText, setBText] = useState('')
  const [copied, setCopied] = useState(false)

  const overA = aText.length > MAX_INPUT
  const overB = bText.length > MAX_INPUT

  const parsedA = useMemo(() => parseDoc(aText, overA), [aText, overA])
  const parsedB = useMemo(() => parseDoc(bText, overB), [bText, overB])

  const diff = useMemo<DiffRow[] | null>(() => {
    if (!parsedA.ok || !parsedB.ok) return null
    if (aText.trim() === '' || bText.trim() === '') return null
    return diffMaps(flattenDoc(parsedA.value), flattenDoc(parsedB.value))
  }, [parsedA, parsedB, aText, bText])

  const stats = useMemo(() => {
    if (!diff) return null
    const added = diff.filter((r) => r.kind === 'added').length
    const removed = diff.filter((r) => r.kind === 'removed').length
    const changed = diff.filter((r) => r.kind === 'changed').length
    return { added, removed, changed }
  }, [diff])

  const patchJson = useMemo(() => {
    if (!diff) return ''
    const patch = diff.map((row) => {
      if (row.kind === 'removed') return { op: 'remove', path: row.pointer }
      if (row.kind === 'added') return { op: 'add', path: row.pointer, value: jsonValue(row.new) }
      return { op: 'replace', path: row.pointer, value: jsonValue(row.new) }
    })
    return JSON.stringify(patch, null, 2)
  }, [diff])

  const listText = useMemo(() => {
    if (!diff) return ''
    return diff
      .map((row) => {
        const sign = row.kind === 'added' ? '+' : row.kind === 'removed' ? '−' : '~'
        return row.kind === 'changed'
          ? `${sign} ${row.path}: ${truncate(row.old)} → ${truncate(row.new)}`
          : `${sign} ${row.path}: ${truncate(row.kind === 'added' ? row.new : row.old)}`
      })
      .join('\n')
  }, [diff])

  const listDownload = useMemo(() => {
    if (!diff) return ''
    return JSON.stringify(
      diff.map((row) => ({
        kind: row.kind,
        path: row.path,
        ...(row.kind !== 'added' ? { old: jsonValue(row.old) } : {}),
        ...(row.kind !== 'removed' ? { new: jsonValue(row.new) } : {}),
      })),
      null,
      2,
    )
  }, [diff])

  const outputText = view === 'patch' ? patchJson : listText

  const copy = async () => {
    if (!outputText) return
    const ok = await copyWithFeedback(outputText)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const download = () => {
    const text = view === 'patch' ? patchJson : listDownload
    if (!text) return
    downloadBlob(
      new Blob([text], { type: 'application/json' }),
      safeFilename(view === 'patch' ? 'json-patch.json' : 'json-diff.json', 'json-diff.json'),
    )
  }

  const viewButtons: Array<{ id: DiffView; label: string }> = [
    { id: 'list', label: 'Readable list' },
    { id: 'patch', label: 'JSON Patch (RFC 6902)' },
  ]

  const bothEmpty = aText.trim() === '' && bText.trim() === ''
  const parseError =
    (!overA && !parsedA.ok && parsedA.msg && `Document A — ${parsedA.msg}`) ||
    (!overB && !parsedB.ok && parsedB.msg && `Document B — ${parsedB.msg}`) ||
    ''
  const canDiff = parsedA.ok && parsedB.ok && aText.trim() !== '' && bText.trim() !== '' && !overA && !overB
  const identical = canDiff && diff !== null && diff.length === 0

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Diff output view">
          {viewButtons.map((v) => (
            <button
              key={v.id}
              type="button"
              data-testid={`json-diff-view-${v.id}`}
              aria-pressed={view === v.id}
              onClick={() => set({ view: v.id })}
              className={cn(
                'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                view === v.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {v.label}
            </button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px] ml-auto"
            data-testid="json-diff-sample"
            onClick={() => {
              setAText(SAMPLE_A)
              setBText(SAMPLE_B)
            }}
          >
            Try a sample
          </Button>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-1">
              <Label htmlFor="json-diff-a">Document A</Label>
              <PasteButton target="document A" onPaste={setAText} />
            </div>
            <Textarea
              id="json-diff-a"
              data-testid="json-diff-input-a"
              value={aText}
              onChange={(e) => setAText(e.target.value)}
              placeholder="Paste the original JSON…"
              rows={9}
              className="mt-1.5 font-mono text-sm"
              spellCheck={false}
            />
            <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{aText.length.toLocaleString('en-US')} chars</p>
          </div>
          <div>
            <div className="flex items-center gap-1">
              <Label htmlFor="json-diff-b">Document B</Label>
              <PasteButton target="document B" onPaste={setBText} />
            </div>
            <Textarea
              id="json-diff-b"
              data-testid="json-diff-input-b"
              value={bText}
              onChange={(e) => setBText(e.target.value)}
              placeholder="Paste the changed JSON…"
              rows={9}
              className="mt-1.5 font-mono text-sm"
              spellCheck={false}
            />
            <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{bText.length.toLocaleString('en-US')} chars</p>
          </div>
        </div>

        {overA && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            Document A is over the 2 MB cap ({aText.length.toLocaleString('en-US')} chars) — flatten-and-compare that much in one tab
            would stall the page. Trim it first.
          </p>
        )}
        {overB && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            Document B is over the 2 MB cap ({bText.length.toLocaleString('en-US')} chars) — trim it first.
          </p>
        )}
        {parseError && (
          <p role="alert" data-testid="json-diff-parse-error" className="mt-2 text-sm text-destructive">
            Invalid JSON — {parseError}
          </p>
        )}

        <PrivacyStrip detail="Both documents are flattened and compared in this tab — nothing is uploaded, there is no upload code on this page. Only the output-view choice persists in this browser as sow-jsondiff-settings-v1; it never stores the data itself, everything runs in this tab." />
      </div>

      {bothEmpty && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste JSON on both sides — the diff appears as you type, computed in this tab.
        </p>
      )}

      {canDiff && stats && (
        <>
          <p data-testid="json-diff-stats" role="status" aria-live="polite" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {identical ? (
              <span className="text-muted-foreground">The two documents are identical.</span>
            ) : (
              <>
                <span className="font-medium text-emerald-700 dark:text-emerald-400">{stats.added.toLocaleString('en-US')} added</span>
                <span className="font-medium text-rose-600 dark:text-rose-400">{stats.removed.toLocaleString('en-US')} removed</span>
                <span className="font-medium text-amber-700 dark:text-amber-400">{stats.changed.toLocaleString('en-US')} changed</span>
              </>
            )}
          </p>

          {!identical && (
            <div className="rounded-xl border bg-card">
              <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
                <h2 className="text-sm font-semibold">{view === 'patch' ? 'JSON Patch' : 'Changed paths'}</h2>
                {view === 'patch' && (
                  <p className="text-xs text-muted-foreground">
                    Ops are generated path-by-path; on arrays, index shifts can change what a sequence applies to — review before applying.
                  </p>
                )}
                <div className="ml-auto flex gap-2">
                  <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="json-diff-copy" onClick={copy} disabled={!outputText}>
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                  <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="json-diff-download" onClick={download} disabled={!outputText}>
                    <Download className="size-3.5" aria-hidden="true" />
                    Download .json
                  </Button>
                </div>
              </div>
              {view === 'list' ? (
                <ul data-testid="json-diff-output" tabIndex={0} aria-label="Diff list, scrollable" className="max-h-96 space-y-1 overflow-y-auto px-4 py-3">
                  {diff?.map((row, i) => (
                    <li
                      key={i}
                      className={cn(
                        'flex flex-wrap items-baseline gap-x-2 border-l-4 py-1 pl-3 text-sm',
                        row.kind === 'added' && 'border-emerald-500 bg-emerald-500/5',
                        row.kind === 'removed' && 'border-rose-500 bg-rose-500/5',
                        row.kind === 'changed' && 'border-muted-foreground/40 bg-muted/40',
                      )}
                    >
                      {/* Sign marker: color alone never carries the kind (1.4.1) —
                          the visible glyph is hidden from AT, which reads the word. */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          'font-mono text-xs',
                          row.kind === 'added' && 'text-emerald-700 dark:text-emerald-400',
                          row.kind === 'removed' && 'text-rose-700 dark:text-rose-400',
                          row.kind === 'changed' && 'text-foreground',
                        )}
                      >
                        {row.kind === 'added' ? '+' : row.kind === 'removed' ? '−' : '~'}
                      </span>
                      <span className="sr-only">
                        {row.kind === 'added' ? 'added:' : row.kind === 'removed' ? 'removed:' : 'changed:'}
                      </span>
                      <code className="font-mono text-xs text-muted-foreground">{row.path}</code>
                      <span className="font-mono text-xs">{truncate(row.kind === 'added' ? row.new : row.old)}</span>
                      {row.kind === 'changed' && (
                        <>
                          <span aria-hidden="true" className="text-muted-foreground">→</span>
                          <span className="font-mono text-xs">{truncate(row.new)}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <pre
                  data-testid="json-diff-output"
                  role="status"
                  tabIndex={0}
                  aria-label="JSON Patch output, scrollable"
                  className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
                >{patchJson}</pre>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
