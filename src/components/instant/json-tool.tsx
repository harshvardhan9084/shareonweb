'use client'

// JSON Formatter — format, minify, validate and sort keys, with the exact
// error position. A Text/Tree toggle next to the result adds a collapsible
// tree of the parsed value, like the tree side of jsonlint. All parsing
// happens locally with the engine's own JSON.

import { useCallback, useMemo, useState } from 'react'
import { Braces, Check, ChevronDown, ChevronRight, Copy, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, useRunShortcut } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { cn } from '@/lib/utils'

type Action = 'format2' | 'format4' | 'minify' | 'sort'

// Persisted control settings (options only — the JSON payload itself is never
// stored): indent width, whether formatting also sorts keys, and which
// transform the ⌘/Ctrl+Enter shortcut runs.
const DEFAULTS = {
  indent: 2 as 2 | 4,
  sortWithFormat: false,
  runAction: 'format' as 'format' | 'minify',
}

type View = 'text' | 'tree'

interface JsonStats {
  bytes: number
  keys: number
  depth: number
  isArray: boolean
}

// The tree parses the input live, independently of the transform buttons:
// 'ok' carries the parsed value, 'empty' is the nothing-pasted-yet case and
// 'invalid' reuses errorPosition so the guidance matches the Text view.
type TreeParse =
  | { state: 'ok'; value: unknown }
  | { state: 'empty' }
  | { state: 'invalid'; line: number; column: number; message: string }

function depthOf(value: unknown): number {
  if (Array.isArray(value)) return 1 + Math.max(0, ...value.map(depthOf))
  if (value && typeof value === 'object') {
    return 1 + Math.max(0, ...Object.values(value).map(depthOf))
  }
  return 0
}

function countKeys(value: unknown): number {
  if (Array.isArray(value)) return value.reduce((s: number, v) => s + countKeys(v), 0)
  if (value && typeof value === 'object') {
    return Object.keys(value).length + Object.values(value).reduce((s: number, v) => s + countKeys(v as unknown), 0)
  }
  return 0
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys)
  if (value && typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, sortKeys(v)]),
    )
  }
  return value
}

/** Translate a JSON.parse error into an exact line/column. */
function errorPosition(input: string, err: unknown): { line: number; column: number; message: string } | null {
  const message = err instanceof Error ? err.message : String(err)
  const match = message.match(/position (\d+)/)
  if (!match) return { line: 1, column: 1, message }
  const pos = Number(match[1])
  const before = input.slice(0, pos)
  const line = before.split('\n').length
  const column = pos - before.lastIndexOf('\n')
  return { line, column, message }
}

// --- collapsible tree -------------------------------------------------------
//
// Past ~3000 nodes a fully expanded tree means thousands of DOM rows in a
// single paint, which visibly janks mid-range phones. So when the payload
// crosses the limit the default expansion drops from two levels to one:
// only the root opens, its children show as `{…} N keys` summaries, and the
// Expand all button is there for whoever really wants the whole thing.

const TREE_NODE_LIMIT = 3000

function isContainerValue(value: unknown): boolean {
  return Array.isArray(value) || (typeof value === 'object' && value !== null)
}

function countNodes(value: unknown): number {
  if (Array.isArray(value)) return 1 + value.reduce((s: number, v) => s + countNodes(v), 0)
  if (isContainerValue(value)) {
    return 1 + Object.values(value as Record<string, unknown>).reduce((s: number, v) => s + countNodes(v), 0)
  }
  return 1
}

/** Collect the paths of containers, expanding down to maxDepth levels. */
function collectContainerPaths(value: unknown, path: string, maxDepth: number, acc: Set<string>): void {
  if (!isContainerValue(value)) return
  acc.add(path)
  if (maxDepth <= 1) return
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) collectContainerPaths(value[i], `${path}[${i}]`, maxDepth - 1, acc)
  } else {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      collectContainerPaths(v, `${path}.${k}`, maxDepth - 1, acc)
    }
  }
}

// --- tree filter (P2 wave) ---------------------------------------------------
//
// The filter is computed once per (tree, query) over the same parsed model
// the depth guard walks. It never mutates the user's expansion set: matches
// pin their ancestors open at render time, so clearing the query restores
// the previous expand state exactly as it was.

interface TreeFilter {
  matches: number
  /** Paths that render at all: matches plus the ancestors that lead to them. */
  visible: Set<string>
  /** Containers the filter holds open regardless of the user's toggles. */
  forceOpen: Set<string>
  /** Paths whose key or string value matched — highlighted at render time. */
  matched: Set<string>
}

function addSubtreeVisible(value: unknown, path: string, visible: Set<string>): void {
  visible.add(path)
  if (Array.isArray(value)) {
    (value as unknown[]).forEach((v, i) => addSubtreeVisible(v, `${path}[${i}]`, visible))
  } else if (isContainerValue(value)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      addSubtreeVisible(v, `${path}.${k}`, visible)
    }
  }
}

/** Case-insensitive substring match on keys and string values only. Returns
 *  the number of matching nodes in this subtree. */
function collectFilter(
  value: unknown,
  keyName: string | null,
  path: string,
  query: string,
  out: Pick<TreeFilter, 'visible' | 'forceOpen' | 'matched'>,
): number {
  const selfMatch =
    (keyName !== null && keyName.toLowerCase().includes(query)) ||
    (typeof value === 'string' && value.toLowerCase().includes(query))
  let childMatches = 0
  if (Array.isArray(value)) {
    (value as unknown[]).forEach((v, i) => {
      childMatches += collectFilter(v, null, `${path}[${i}]`, query, out)
    })
  } else if (isContainerValue(value)) {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      childMatches += collectFilter(v, k, `${path}.${k}`, query, out)
    }
  }
  if (selfMatch) {
    out.matched.add(path)
    // A matching container shows its whole subtree — the user asked for it.
    if (isContainerValue(value)) out.forceOpen.add(path)
    addSubtreeVisible(value, path, out.visible)
  } else if (childMatches > 0) {
    out.visible.add(path)
    if (isContainerValue(value)) out.forceOpen.add(path)
  }
  return (selfMatch ? 1 : 0) + childMatches
}

/** Type coloring for leaves: string / number / boolean / null. */
function scalarClass(value: unknown): string {
  switch (typeof value) {
    case 'string': return 'text-emerald-700 dark:text-emerald-400'
    case 'number': return 'text-amber-700 dark:text-amber-400'
    case 'boolean': return 'text-rose-700 dark:text-rose-400'
    default: return 'text-muted-foreground italic' // null — the only other JSON leaf type
  }
}

/** One row of the collapsible tree. Containers recurse into themselves when
 *  expanded, so the component must live at module scope — defining it inside
 *  JsonTool would remount the whole tree on every keystroke. */
function JsonTreeNode({ value, keyName, index, path, depth, expanded, onToggle, filter }: {
  value: unknown
  keyName: string | null
  index: number | null
  path: string
  depth: number
  expanded: Set<string>
  onToggle: (path: string) => void
  filter?: TreeFilter | null
}) {
  // Active filter: rows the query does not reach simply do not render.
  if (filter && !filter.visible.has(path)) return null
  const highlighted = filter != null && filter.matched.has(path)
  const isArray = Array.isArray(value)
  const isContainer = isContainerValue(value)
  // Cap the indent so pathological 30-level JSON cannot push the panel
  // sideways on a phone.
  const indent = Math.min(depth, 12) * 14

  const label = (
    <>
      {keyName !== null && <span className="shrink-0 font-medium text-foreground">{JSON.stringify(keyName)}:</span>}
      {index !== null && <span className="shrink-0 text-muted-foreground">[{index}]</span>}
    </>
  )

  if (!isContainer) {
    return (
      <div
        className={cn(
          'flex items-center gap-1.5 py-1.5 font-mono text-xs leading-5',
          highlighted && 'rounded-md bg-amber-100/70 px-1 dark:bg-amber-950/60',
        )}
        style={{ paddingLeft: indent }}
      >
        {label}
        <span className={cn('break-all', scalarClass(value))}>{JSON.stringify(value)}</span>
      </div>
    )
  }

  const count = isArray ? (value as unknown[]).length : Object.keys(value as Record<string, unknown>).length
  const openChar = isArray ? '[' : '{'
  const closeChar = isArray ? ']' : '}'
  // The filter pins matching branches open; without it the user's toggles rule.
  const pinned = filter != null && filter.forceOpen.has(path)
  const open = pinned || expanded.has(path)

  if (count === 0) {
    return (
      <div
        className={cn(
          'flex items-center gap-1.5 py-1.5 font-mono text-xs leading-5',
          highlighted && 'rounded-md bg-amber-100/70 px-1 dark:bg-amber-950/60',
        )}
        style={{ paddingLeft: indent }}
      >
        {label}
        <span className="text-muted-foreground">{openChar}{closeChar}</span>
      </div>
    )
  }

  return (
    <div>
      {pinned ? (
        // Pinned open by the filter — plain text, because the collapse toggle
        // has nothing to do while the filter holds this branch open.
        <div
          className={cn(
            'flex min-h-11 w-full items-center gap-1.5 py-1 font-mono text-xs leading-5',
            highlighted && 'rounded-md bg-amber-100/70 px-1 dark:bg-amber-950/60',
          )}
          style={{ paddingLeft: indent }}
        >
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          {label}
          <span className="shrink-0 text-muted-foreground">{openChar}</span>
          <span className="text-muted-foreground">{isArray ? `${count} items` : `${count} keys`}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onToggle(path)}
          aria-expanded={open}
          className={cn(
            'flex min-h-11 w-full items-center gap-1.5 py-1 text-left font-mono text-xs leading-5 hover:bg-muted/60',
            highlighted && 'rounded-md bg-amber-100/70 px-1 dark:bg-amber-950/60',
          )}
          style={{ paddingLeft: indent }}
        >
          {open
            ? <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            : <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
          {label}
          <span className="shrink-0 text-muted-foreground">{open ? openChar : `${openChar}…`}</span>
          {!open && <span className="text-muted-foreground">{isArray ? `${count} items` : `${count} keys`}</span>}
        </button>
      )}
      {open && (isArray
        ? (value as unknown[]).map((v, i) => (
          <JsonTreeNode key={`${path}[${i}]`} value={v} keyName={null} index={i} path={`${path}[${i}]`} depth={depth + 1} expanded={expanded} onToggle={onToggle} filter={filter} />
        ))
        : Object.entries(value as Record<string, unknown>).map(([k, v]) => (
          <JsonTreeNode key={`${path}.${k}`} value={v as unknown} keyName={k} index={null} path={`${path}.${k}`} depth={depth + 1} expanded={expanded} onToggle={onToggle} filter={filter} />
        )))}
      {open && (
        <div className="py-0.5 font-mono text-xs leading-5 text-muted-foreground" style={{ paddingLeft: indent }}>
          {closeChar}
        </div>
      )}
    </div>
  )
}

export function JsonTool() {
  const [settings, set] = useToolSettings('json', DEFAULTS)
  const { indent, sortWithFormat, runAction } = settings
  const [input, setInput] = useState(
    '[\n  { "id": 1, "name": "Ada Lovelace", "role": "engineer", "active": true },\n  { "id": 2, "name": "Grace Hopper", "role": "admiral", "active": true },\n  { "id": 3, "name": "Alan Turing", "role": "mathematician", "active": false }\n]',
  )
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)
  const [view, setView] = useState<View>('text')
  // null = "use the default expansion for the current input"; the first
  // toggle/expansion materializes a set. Reset to null whenever the input
  // changes so stale paths never linger.
  const [expanded, setExpanded] = useState<Set<string> | null>(null)
  // Tree filter (P2 wave). Empty string = no filtering. Filtering never
  // writes to `expanded`, so clearing the query restores the previous view.
  const [filterQuery, setFilterQuery] = useState('')
  // One entry point for "the input changed", whether typed or pasted — both
  // must clear the previous result and the expansion set. Error feedback is
  // derived (see the live panel under the input), so there is nothing stale
  // to clear here.
  const applyInput = useCallback((value: string) => {
    setInput(value)
    setOutput('')
    setExpanded(null)
  }, [])
  // React's synthetic onChange dedupes input events whose value was already
  // assigned programmatically (its per-node value tracker records the write
  // and then sees "no change"), so a script clearing this field — test tool,
  // autofill, extension — leaves filterQuery stale while the DOM input sits
  // empty. Sync from a direct native listener, which fires for every input
  // event; on normal typing both handlers write the same value and React
  // bails out of the duplicate, so real keystrokes behave exactly as before.
  const syncFilterFromDom = useCallback((el: HTMLInputElement | null) => {
    if (!el) return
    const sync = () => setFilterQuery(el.value)
    el.addEventListener('input', sync)
    return () => el.removeEventListener('input', sync)
  }, [])

  const stats: JsonStats | null = useMemo(() => {
    if (!input.trim()) return null
    try {
      const parsed = JSON.parse(input) as unknown
      return {
        bytes: new TextEncoder().encode(input).length,
        keys: countKeys(parsed),
        depth: depthOf(parsed),
        isArray: Array.isArray(parsed),
      }
    } catch {
      return null
    }
  }, [input])

  const treeParse = useMemo<TreeParse>(() => {
    const value = input.trim()
    if (!value) return { state: 'empty' }
    try {
      return { state: 'ok', value: JSON.parse(value) as unknown }
    } catch (err) {
      const pos = errorPosition(input, err) ?? { line: 1, column: 1, message: String(err) }
      return { state: 'invalid', line: pos.line, column: pos.column, message: pos.message }
    }
  }, [input])

  // Default expansion: two levels of structure (root + its direct children).
  // Huge payloads drop to one level — see TREE_NODE_LIMIT for why.
  const defaultExpanded = useMemo(() => {
    const set = new Set<string>()
    if (treeParse.state === 'ok') {
      const maxDepth = countNodes(treeParse.value) > TREE_NODE_LIMIT ? 1 : 2
      collectContainerPaths(treeParse.value, '$', maxDepth, set)
    }
    return set
  }, [treeParse])

  // Filter walk: matches, their ancestors, and the pinned-open set — all
  // derived, never stored, so the depth guard and user toggles stay intact.
  const activeFilter = useMemo<TreeFilter | null>(() => {
    const query = filterQuery.trim().toLowerCase()
    if (!query || treeParse.state !== 'ok') return null
    const out = { visible: new Set<string>(), forceOpen: new Set<string>(), matched: new Set<string>() }
    const matches = collectFilter(treeParse.value, null, '$', query, out)
    return { matches, ...out }
  }, [filterQuery, treeParse])

  const effectiveExpanded = expanded ?? defaultExpanded

  function toggleNode(path: string) {
    setExpanded((cur) => {
      const next = new Set(cur ?? defaultExpanded)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  function expandAll() {
    if (treeParse.state !== 'ok') return
    const all = new Set<string>()
    collectContainerPaths(treeParse.value, '$', Number.POSITIVE_INFINITY, all)
    setExpanded(all)
  }

  function collapseAll() {
    setExpanded(new Set<string>())
  }

  function run(action: Action) {
    setOutput('')
    // The same parse the live panel and the tree already run: when the input
    // does not parse, the panel under the input is showing the exact line,
    // column and parser message right now, and a transform has nothing to do.
    if (treeParse.state !== 'ok') return
    const parsed = treeParse.value
    switch (action) {
      case 'format2':
      case 'format4': {
        // The persisted "sort keys when formatting" choice applies to every
        // beautify run, shortcut included; the buttons stay explicit about
        // their indent width.
        const value2 = sortWithFormat ? sortKeys(parsed) : parsed
        setOutput(JSON.stringify(value2, null, action === 'format2' ? 2 : 4))
        break
      }
      case 'minify':
        setOutput(JSON.stringify(parsed))
        break
      case 'sort':
        setOutput(JSON.stringify(sortKeys(parsed), null, indent))
        break
    }
  }

  function copyOut() {
    void navigator.clipboard?.writeText(output).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    }).catch(() => toast.error('Copy failed. Select the text and copy manually.'))
  }

  useRunShortcut(() => {
    // The shortcut runs the persisted default panel — beautify at the saved
    // indent (sorting when asked) or minify — never needing a re-choice.
    if (!input.trim()) return
    if (runAction === 'minify') run('minify')
    else if (indent === 2) run('format2')
    else run('format4')
  })

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Label htmlFor="json-input">JSON in</Label>
              <PasteButton target="JSON input" onPaste={applyInput} />
            </div>
            {stats && (
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {stats.isArray ? 'array' : 'object'}, {stats.keys} keys, depth {stats.depth}, {stats.bytes} B, valid
              </p>
            )}
          </div>
          <Textarea
            id="json-input"
            value={input}
            onChange={(e) => applyInput(e.target.value)}
            placeholder='Paste JSON, e.g. {"ok":true,"items":[1,2,3]}'
            className="mt-2 min-h-64 max-h-80 overflow-y-auto font-mono text-base md:text-xs"
            spellCheck={false}
          />
          {/* The live error panel: while the input does not parse, this shows
              the exact line, column and parser message the same moment the
              stats line would show for valid JSON — the promise the landing
              copy makes and the Tree view already kept. */}
          {treeParse.state === 'invalid' && (
            <div
              role="alert"
              data-testid="json-live-error"
              className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              <p className="font-semibold">
                Invalid JSON: line {treeParse.line}, column {treeParse.column}
              </p>
              <p className="mt-0.5 text-xs opacity-90">{treeParse.message}</p>
            </div>
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="json-output">Result</Label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="Result view">
                {(['text', 'tree'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                    className={cn(
                      'flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors',
                      view === v ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
                    )}
                  >
                    {v === 'text' ? 'Text' : 'Tree'}
                  </button>
                ))}
              </div>
              {output && (
                <Button size="sm" variant="ghost" onClick={copyOut}>
                  {copied ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />} Copy
                </Button>
              )}
            </div>
          </div>
          {view === 'text' ? (
            <Textarea
              id="json-output"
              value={output}
              readOnly
              placeholder="Formatted result appears here…"
              className="mt-2 min-h-64 max-h-96 overflow-y-auto font-mono text-base md:text-xs"
              spellCheck={false}
            />
          ) : treeParse.state === 'ok' ? (
            <div className="mt-2">
              {/* Tree filter — only meaningful against a parsed tree (P2 wave) */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-0 flex-1 sm:max-w-xs">
                  <Input
                    type="text"
                    ref={syncFilterFromDom}
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    placeholder="Filter keys and values…"
                    aria-label="Filter the tree by key or value"
                    data-testid="json-tree-filter"
                    spellCheck={false}
                    autoComplete="off"
                    className="h-9 pr-8 text-base md:text-sm"
                  />
                  {filterQuery !== '' && (
                    <button
                      type="button"
                      onClick={() => setFilterQuery('')}
                      aria-label="Clear the tree filter"
                      data-testid="json-tree-filter-clear"
                      className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {activeFilter && (
                  <p className="text-xs tabular-nums text-muted-foreground" aria-live="polite" data-testid="json-tree-matches">
                    {activeFilter.matches === 1 ? '1 match' : `${activeFilter.matches} matches`}
                  </p>
                )}
              </div>
              <div className="mt-2 flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="outline" className="min-h-11" onClick={expandAll}>
                  Expand all
                </Button>
                <Button size="sm" variant="outline" className="min-h-11" onClick={collapseAll}>
                  Collapse all
                </Button>
              </div>
              <div
                aria-label="JSON tree"
                className="mt-2 max-h-96 overflow-y-auto rounded-lg border bg-muted/30 p-2 font-mono text-xs [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border"
              >
                {activeFilter && activeFilter.matches === 0 ? (
                  <p className="px-2 py-6 text-center font-sans text-sm text-muted-foreground">
                    No key or value contains “{filterQuery.trim()}”. Clear the filter to see the whole tree.
                  </p>
                ) : (
                  <JsonTreeNode value={treeParse.value} keyName={null} index={null} path="$" depth={0} expanded={effectiveExpanded} onToggle={toggleNode} filter={activeFilter} />
                )}
              </div>
            </div>
          ) : treeParse.state === 'empty' ? (
            <p className="mt-2 rounded-lg border bg-muted/30 px-3 py-3 text-sm text-muted-foreground">
              Paste JSON on the left; the tree builds itself from it.
            </p>
          ) : (
            <div role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
              <p className="font-semibold">
                Tree needs valid JSON (line {treeParse.line}, column {treeParse.column})
              </p>
              <p className="mt-0.5 text-xs opacity-90">{treeParse.message}</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2" role="group" aria-label="Formatting defaults">
        <span className="text-xs font-medium text-muted-foreground">Defaults</span>
        <div className="flex items-center gap-1.5" role="group" aria-label="Indent width">
          {([2, 4] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={indent === n}
              onClick={() => set({ indent: n })}
              className={cn(
                'flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors',
                indent === n ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {n} spaces
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={sortWithFormat} onCheckedChange={(v) => set({ sortWithFormat: v })} aria-label="Sort keys when formatting" />
          Sort keys when formatting
        </label>
        <div className="flex items-center gap-1.5" role="group" aria-label="What the Ctrl or Cmd plus Enter shortcut runs">
          {(
            [
              ['format', 'Shortcut runs Format'],
              ['minify', 'Shortcut runs Minify'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={runAction === key}
              onClick={() => set({ runAction: key })}
              className={cn(
                'flex min-h-11 items-center rounded-full border px-4 text-xs font-medium transition-colors',
                runAction === key ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        {(
          [
            ['format2', 'Format (2 spaces)'],
            ['format4', 'Format (4 spaces)'],
            ['minify', 'Minify'],
            ['sort', 'Sort keys'],
          ] as Array<[Action, string]>
        ).map(([action, label]) => (
          <Button key={action} size="sm" variant="outline" onClick={() => run(action)} disabled={!input.trim()}>
            <Braces className="size-3.5" aria-hidden="true" /> {label}
          </Button>
        ))}
        <span className="self-center text-xs text-muted-foreground">⌘/Ctrl+Enter to run</span>
      </div>

      {output && (
        <p role="status" className="mt-3 flex items-center gap-1.5 text-sm text-primary">
          <Check className="size-4" aria-hidden="true" /> Valid JSON, transformed below; nothing left this device.
        </p>
      )}

      <PrivacyStrip detail="Parsing and formatting use this browser's own JSON engine. Paste API responses freely; nothing is sent anywhere. Your formatting defaults persist in this browser (sow-json-settings-v1); the JSON itself never does." />
    </div>
  )
}
