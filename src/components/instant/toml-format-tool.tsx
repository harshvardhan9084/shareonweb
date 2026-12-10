'use client'

// TOML Converter — TOML to JSON and JSON to TOML on smol-toml, live in this
// tab. One honest wrinkle is handled out loud: TOML has no null, so nulls in
// the JSON are removed before the stringifier sees them (smol-toml drops
// object nulls silently and throws on nulls inside arrays), and the count of
// dropped values is shown — including the note that dropping a null from an
// array shifts every element after it.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { parse, stringify } from 'smol-toml'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  PasteButton,
  PrivacyStrip,
  copyWithFeedback,
  downloadBlob,
  formatBytes,
  safeFilename,
} from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

const TOOL_ID = 'toml-format'

const MAX_INPUT = 2_000_000
/** Key counting stops at this depth; the stat says so when it did. */
const MAX_COUNT_DEPTH = 10

type Mode = 'toml2json' | 'json2toml'

// Persisted control choices only — the pasted document itself never lands in
// storage (the PrivacyStrip below names the exact key).
interface TomlFormatSettings {
  mode: Mode
}

const DEFAULTS: TomlFormatSettings = {
  mode: 'toml2json',
}

const MODES: Array<{ id: Mode; label: string }> = [
  { id: 'toml2json', label: 'TOML → JSON' },
  { id: 'json2toml', label: 'JSON → TOML' },
]

const SAMPLE_TOML = `# build profile for the docs site
[site]
name = "ShareOnWeb Docs"
url = "https://docs.shareonweb.dev"

[build]
steps = ["install", "build", "deploy"]
cache = true
ttl = 3600

[owner]
email = "docs@example.com"`

const SAMPLE_JSON = `{
  "site": { "name": "ShareOnWeb Docs", "url": "https://docs.shareonweb.dev" },
  "build": { "steps": ["install", "build", "deploy"], "cache": true, "ttl": 3600 },
  "owner": { "email": "docs@example.com", "middle_name": null }
}`

const ENCODER = new TextEncoder()

/** Excel-style exports prepend a UTF-8 BOM; JSON.parse and the TOML reader
 *  both choke on it, so it goes before anything else does. */
function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s
}

/** Count every object key and array item in a parsed document, recursing to
 *  MAX_COUNT_DEPTH levels. Deeper levels are skipped and reported as capped,
 *  so the stat stays honest instead of quietly wrong on very deep documents. */
function countKeys(value: unknown): { count: number; capped: boolean } {
  let count = 0
  let capped = false
  const walk = (v: unknown, depth: number): void => {
    if (depth > MAX_COUNT_DEPTH) {
      capped = true
      return
    }
    if (Array.isArray(v)) {
      count += v.length
      for (const item of v) walk(item, depth + 1)
      return
    }
    if (v !== null && typeof v === 'object') {
      const values = Object.values(v as Record<string, unknown>)
      count += values.length
      for (const item of values) walk(item, depth + 1)
    }
  }
  walk(value, 0)
  return { count, capped }
}

interface NullStrip {
  value: Record<string, unknown>
  dropped: number
  droppedInArrays: number
}

/** TOML has no null. Walk the parsed JSON and remove every null before the
 *  stringifier sees it — smol-toml drops object nulls without a word (which
 *  would hide the change) and throws on nulls inside arrays. Counting here
 *  keeps the removal honest: the UI states how many were dropped, and that
 *  dropping a null from an array shifts every element after it. */
function stripNulls(root: Record<string, unknown>): NullStrip {
  let dropped = 0
  let droppedInArrays = 0
  const walkValue = (v: unknown): unknown => {
    if (Array.isArray(v)) {
      const kept: unknown[] = []
      for (const item of v) {
        if (item === null) {
          dropped++
          droppedInArrays++
          continue
        }
        kept.push(walkValue(item))
      }
      return kept
    }
    if (v !== null && typeof v === 'object') {
      const out: Record<string, unknown> = {}
      for (const [k, item] of Object.entries(v as Record<string, unknown>)) {
        if (item === null) {
          dropped++
          continue
        }
        out[k] = walkValue(item)
      }
      return out
    }
    return v
  }
  return { value: walkValue(root) as Record<string, unknown>, dropped, droppedInArrays }
}

type TomlResult =
  | { state: 'empty' }
  | { state: 'ok'; output: string; keys: number; capped: boolean; dropped: number; droppedInArrays: number }
  | { state: 'error'; message: string }

export function TomlFormatTool() {
  const [settings, set] = useToolSettings<TomlFormatSettings>('tomlformat', DEFAULTS)
  const { mode } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  const result = useMemo<TomlResult>(() => {
    if (input.trim() === '') return { state: 'empty' }
    try {
      if (mode === 'toml2json') {
        const parsed: unknown = parse(stripBom(input))
        const output = JSON.stringify(parsed, null, 2)
        const counted = countKeys(parsed)
        return { state: 'ok', output, keys: counted.count, capped: counted.capped, dropped: 0, droppedInArrays: 0 }
      }
      let parsed: unknown
      try {
        parsed = JSON.parse(stripBom(input))
      } catch (e) {
        return { state: 'error', message: `Invalid JSON — ${e instanceof Error ? e.message : String(e)}` }
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          state: 'error',
          message:
            'The JSON root must be an object — TOML documents are named tables. Arrays and bare values cannot become a TOML document.',
        }
      }
      const stripped = stripNulls(parsed as Record<string, unknown>)
      const output = stringify(stripped.value)
      const counted = countKeys(stripped.value)
      return {
        state: 'ok',
        output,
        keys: counted.count,
        capped: counted.capped,
        dropped: stripped.dropped,
        droppedInArrays: stripped.droppedInArrays,
      }
    } catch (e) {
      return { state: 'error', message: e instanceof Error ? e.message : String(e) }
    }
  }, [input, mode])

  const outputText = result.state === 'ok' ? result.output : ''
  const bytesIn = useMemo(() => ENCODER.encode(input).length, [input])
  const bytesOut = useMemo(() => (outputText ? ENCODER.encode(outputText).length : 0), [outputText])

  const isJsonInput = mode === 'json2toml'
  const sample = isJsonInput ? SAMPLE_JSON : SAMPLE_TOML

  const copy = async () => {
    const ok = await copyWithFeedback(outputText)
    if (ok) {
      setCopied(true)
      toast.success('Copied to the clipboard')
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const download = () => {
    if (!outputText) return
    const asJson = mode === 'toml2json'
    const name = asJson ? 'toml-as-json.json' : 'json-as-toml.toml'
    downloadBlob(
      new Blob([outputText], { type: asJson ? 'application/json' : 'application/toml' }),
      safeFilename(name, name),
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="TOML direction">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`${TOOL_ID}-mode-${m.id}`}
              aria-pressed={mode === m.id}
              onClick={() => set({ mode: m.id })}
              className={cn(
                'min-h-[44px] rounded-full border px-3.5 text-xs font-medium transition-colors',
                mode === m.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
              )}
            >
              {m.label}
            </button>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-[44px] ml-auto"
            data-testid={`${TOOL_ID}-sample`}
            onClick={() => setInput(sample)}
          >
            Try a sample
          </Button>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor={`${TOOL_ID}-input`}>{isJsonInput ? 'Paste your JSON' : 'Paste your TOML'}</Label>
            <PasteButton target={isJsonInput ? 'JSON input' : 'TOML input'} onPaste={setInput} />
          </div>
          <Textarea
            id={`${TOOL_ID}-input`}
            data-testid={`${TOOL_ID}-input`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isJsonInput ? 'Paste the JSON document…' : 'Paste the TOML document…'}
            rows={9}
            className="mt-1.5 font-mono text-sm"
            spellCheck={false}
          />
          <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{input.length.toLocaleString('en-US')} chars</p>
        </div>

        {over && (
          <p role="alert" data-testid={`${TOOL_ID}-over`} className="mt-2 text-sm text-destructive">
            This input is {input.length.toLocaleString('en-US')} chars — over the 2 MB cap. Paste less than 2 MB — this tab
            parses, it does not stream.
          </p>
        )}
        {!over && result.state === 'error' && result.message !== '' && (
          <p role="alert" data-testid={`${TOOL_ID}-error`} className="mt-2 whitespace-pre-wrap text-sm text-destructive">
            {result.message}
          </p>
        )}

        <PrivacyStrip detail="Parsing and stringifying run entirely in this tab with smol-toml — nothing is uploaded. Only the direction choice persists in this browser as sow-tomlformat-settings-v1; the pasted TOML or JSON itself is never stored." />
      </div>

      {result.state === 'empty' && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste {isJsonInput ? 'JSON' : 'TOML'} above — the converted document appears live as you type, computed in this
          tab. The sample button fills an example.
        </p>
      )}

      {result.state === 'ok' && (
        <>
          <p
            data-testid={`${TOOL_ID}-stats`}
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"
          >
            <span className="tabular-nums">{formatBytes(bytesIn)} in</span>
            <span className="tabular-nums">{formatBytes(bytesOut)} out</span>
            <span className="tabular-nums">
              {result.keys.toLocaleString('en-US')} keys
              {result.capped ? ' (counting stops at depth 10)' : ''}
            </span>
            {result.dropped > 0 && (
              <span className="font-medium text-amber-700 dark:text-amber-400">
                {result.dropped.toLocaleString('en-US')} nulls dropped
                {result.droppedInArrays > 0 ? ` (${result.droppedInArrays.toLocaleString('en-US')} inside arrays)` : ''}
              </span>
            )}
          </p>

          {result.dropped > 0 && (
            <p data-testid={`${TOOL_ID}-nulls`} className="text-sm text-amber-700 dark:text-amber-400">
              TOML has no null — the null values above were dropped before conversion. A null dropped from an array also
              shifts every element after it.
            </p>
          )}

          <div className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Output</h2>
              <p className="text-xs text-muted-foreground">
                {mode === 'toml2json' ? 'JSON.stringify with 2 spaces' : 'Emitted by smol-toml as [table] sections'}
              </p>
              <div className="ml-auto flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  data-testid={`${TOOL_ID}-copy`}
                  onClick={copy}
                >
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  data-testid={`${TOOL_ID}-download`}
                  onClick={download}
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  {mode === 'toml2json' ? 'Download .json' : 'Download .toml'}
                </Button>
              </div>
            </div>
            <pre
              data-testid={`${TOOL_ID}-output`}
              role="status"
              tabIndex={0}
              aria-label="TOML conversion output, scrollable"
              className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
            >{result.output}</pre>
          </div>
        </>
      )}
    </div>
  )
}
