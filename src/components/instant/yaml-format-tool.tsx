'use client'

// YAML Format — three modes over one input: YAML to JSON, JSON to YAML, and
// Format, which parses and re-emits the YAML with the chosen indent and lines
// wrapped at 100 columns. The yaml library's parse errors carry the exact
// line and column; they pass through to the alert box unchanged. All parsing
// and re-emitting happens in this tab — nothing uploads.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { parse, stringify } from 'yaml'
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

const TOOL_ID = 'yaml-format'

const MAX_INPUT = 2_000_000
/** Node counting stops at this depth; the stat says so when it did. */
const MAX_COUNT_DEPTH = 10

/** Long lines wrap here in the two emit-YAML modes. */
const LINE_WIDTH = 100

type Mode = 'yaml2json' | 'json2yaml' | 'format'

// Persisted control choices only — the pasted document itself never lands in
// storage (the PrivacyStrip below names the exact key).
interface YamlFormatSettings {
  mode: Mode
  indent: 2 | 4
}

const DEFAULTS: YamlFormatSettings = {
  mode: 'yaml2json',
  indent: 2,
}

const MODES: Array<{ id: Mode; label: string }> = [
  { id: 'yaml2json', label: 'YAML → JSON' },
  { id: 'json2yaml', label: 'JSON → YAML' },
  { id: 'format', label: 'Format' },
]

const SAMPLE_YAML = `# deploy config for the docs site
site:
  name: ShareOnWeb Docs
  url: https://docs.shareonweb.dev
build:
  steps:
    - install
    - build
    - deploy
cache:
  enabled: true
  ttl: 3600`

const SAMPLE_JSON = `{
  "site": { "name": "ShareOnWeb Docs", "url": "https://docs.shareonweb.dev" },
  "build": { "steps": ["install", "build", "deploy"] },
  "cache": { "enabled": true, "ttl": 3600 }
}`

const ENCODER = new TextEncoder()

/** Excel-style exports prepend a UTF-8 BOM; JSON.parse and the YAML reader
 *  both choke on it, so it goes before anything else does. */
function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s
}

/** Count every object key and array item in a parsed document, recursing to
 *  MAX_COUNT_DEPTH levels. Deeper levels are skipped and reported as capped,
 *  so the stat stays honest instead of quietly wrong on very deep documents. */
function countNodes(value: unknown): { count: number; capped: boolean } {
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

type YamlResult =
  | { state: 'empty' }
  | { state: 'ok'; output: string; nodes: number; capped: boolean }
  | { state: 'error'; message: string }

export function YamlFormatTool() {
  const [settings, set] = useToolSettings<YamlFormatSettings>('yamlformat', DEFAULTS)
  const { mode, indent } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  const result = useMemo<YamlResult>(() => {
    if (input.trim() === '') return { state: 'empty' }
    try {
      if (mode === 'yaml2json') {
        const parsed: unknown = parse(stripBom(input))
        const output = JSON.stringify(parsed, null, indent)
        const counted = countNodes(parsed)
        return { state: 'ok', output, nodes: counted.count, capped: counted.capped }
      }
      let parsed: unknown
      if (mode === 'json2yaml') {
        try {
          parsed = JSON.parse(stripBom(input))
        } catch (e) {
          return { state: 'error', message: `Invalid JSON — ${e instanceof Error ? e.message : String(e)}` }
        }
      } else {
        // format: parse then re-emit. The library's errors carry line/column.
        parsed = parse(stripBom(input))
      }
      const output = stringify(parsed, { indent, lineWidth: LINE_WIDTH })
      const counted = countNodes(parsed)
      return { state: 'ok', output, nodes: counted.count, capped: counted.capped }
    } catch (e) {
      return { state: 'error', message: e instanceof Error ? e.message : String(e) }
    }
  }, [input, mode, indent])

  const outputText = result.state === 'ok' ? result.output : ''
  const bytesIn = useMemo(() => ENCODER.encode(input).length, [input])
  const bytesOut = useMemo(() => (outputText ? ENCODER.encode(outputText).length : 0), [outputText])

  const isJsonInput = mode === 'json2yaml'
  const sample = isJsonInput ? SAMPLE_JSON : SAMPLE_YAML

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
    const asJson = mode === 'yaml2json'
    const name = asJson ? 'yaml-as-json.json' : mode === 'json2yaml' ? 'json-as-yaml.yaml' : 'yaml-formatted.yaml'
    downloadBlob(
      new Blob([outputText], { type: asJson ? 'application/json' : 'application/yaml' }),
      safeFilename(name, name),
    )
  }

  const outputHint =
    mode === 'yaml2json'
      ? `JSON.stringify with ${indent} spaces`
      : mode === 'json2yaml'
        ? `Emitted by the yaml library — indent ${indent}, lines wrap at ${LINE_WIDTH} columns`
        : `Parse then re-emit — indent ${indent}, lines wrap at ${LINE_WIDTH} columns. Comments are not preserved on re-emit.`

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="YAML mode">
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
          <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor={`${TOOL_ID}-indent`} className="text-xs text-muted-foreground">Indent</Label>
              <select
                id={`${TOOL_ID}-indent`}
                data-testid={`${TOOL_ID}-indent`}
                value={String(indent)}
                onChange={(e) => set({ indent: Number(e.target.value) as 2 | 4 })}
                className="h-9 rounded-lg border bg-background px-2 text-base md:text-sm"
              >
                <option value="2">2 spaces</option>
                <option value="4">4 spaces</option>
              </select>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              data-testid={`${TOOL_ID}-sample`}
              onClick={() => setInput(sample)}
            >
              Try a sample
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center gap-1">
            <Label htmlFor={`${TOOL_ID}-input`}>{isJsonInput ? 'Paste your JSON' : 'Paste your YAML'}</Label>
            <PasteButton target={isJsonInput ? 'JSON input' : 'YAML input'} onPaste={setInput} />
          </div>
          <Textarea
            id={`${TOOL_ID}-input`}
            data-testid={`${TOOL_ID}-input`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isJsonInput ? 'Paste the JSON document…' : 'Paste the YAML document…'}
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

        <PrivacyStrip detail="Parsing and re-emitting run entirely in this tab with the yaml library — nothing is uploaded. Only the mode and indent choices persist in this browser as sow-yamlformat-settings-v1; the pasted YAML or JSON itself is never stored." />
      </div>

      {result.state === 'empty' && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste {isJsonInput ? 'JSON' : 'YAML'} above — the output appears live as you type, computed in this tab. The sample
          button fills an example document.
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
              {result.nodes.toLocaleString('en-US')} nodes
              {result.capped ? ' (counting stops at depth 10)' : ''}
            </span>
          </p>

          <div className="rounded-xl border bg-card">
            <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Output</h2>
              <p className="text-xs text-muted-foreground">{outputHint}</p>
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
                  {mode === 'yaml2json' ? 'Download .json' : 'Download .yaml'}
                </Button>
              </div>
            </div>
            <pre
              data-testid={`${TOOL_ID}-output`}
              role="status"
              tabIndex={0}
              aria-label="YAML conversion output, scrollable"
              className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
            >{result.output}</pre>
          </div>
        </>
      )}
    </div>
  )
}
