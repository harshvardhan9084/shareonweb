'use client'

// XML Format — pretty-print, minify, and convert both ways between XML and
// JSON with fast-xml-parser. Four modes share one input; the output is
// recomputed on every keystroke. Attribute names surface as @_name keys and
// comments as #comment in the JSON view, and the builder needs the same
// commentPropName as the reader or comments would come back as literal
// <#comment> tags — verified against the library, not assumed. Everything
// parses and builds in this tab; nothing uploads.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { XMLBuilder, XMLParser } from 'fast-xml-parser'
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

const TOOL_ID = 'xml-format'

const MAX_INPUT = 2_000_000
/** Element counting stops at this depth; the stat says so when it did. */
const MAX_COUNT_DEPTH = 10

type Mode = 'format' | 'minify' | 'xml2json' | 'json2xml'

// Persisted control choices only — the pasted document itself never lands in
// storage (the PrivacyStrip below names the exact key).
interface XmlFormatSettings {
  mode: Mode
  indent: 2 | 4
}

const DEFAULTS: XmlFormatSettings = {
  mode: 'format',
  indent: 2,
}

const MODES: Array<{ id: Mode; label: string }> = [
  { id: 'format', label: 'Format' },
  { id: 'minify', label: 'Minify' },
  { id: 'xml2json', label: 'XML → JSON' },
  { id: 'json2xml', label: 'JSON → XML' },
]

const SAMPLE_XML = `<!-- catalog exported from the shop -->
<catalog id="7" updated="2025-04-01">
  <book id="1" format="paper">
    <title>The Standard Library</title>
    <author>Ada Byron</author>
    <price currency="EUR">24.50</price>
    <tags>
      <tag>reference</tag>
      <tag>shelves</tag>
    </tags>
  </book>
  <book id="2" format="ebook">
    <title>Notes on Parsing</title>
    <author>Grace Hopper</author>
    <price currency="EUR">9.99</price>
    <tags />
  </book>
</catalog>`

// The JSON sample is what the XML to JSON mode actually emits for the XML
// sample above — attributes as @_name keys, mixed text-plus-attribute tags
// under #text — so the sample doubles as documentation of the shape.
const SAMPLE_JSON = `{
  "catalog": {
    "@_id": "7",
    "@_updated": "2025-04-01",
    "book": [
      {
        "@_id": "1",
        "@_format": "paper",
        "title": "The Standard Library",
        "price": { "@_currency": "EUR", "#text": "24.50" }
      },
      {
        "@_id": "2",
        "@_format": "ebook",
        "title": "Notes on Parsing",
        "price": { "@_currency": "EUR", "#text": "9.99" }
      }
    ]
  }
}`

const XML_READER = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  trimValues: true,
  commentPropName: '#comment',
})

const buildPretty = (indent: 2 | 4) =>
  new XMLBuilder({
    format: true,
    indentBy: indent === 4 ? '    ' : '  ',
    attributeNamePrefix: '@_',
    ignoreAttributes: false,
    // The builder must share the reader's comment prop, or a parsed comment
    // is rebuilt as a literal <#comment> element instead of <!-- -->.
    commentPropName: '#comment',
  })

const buildMinified = () =>
  new XMLBuilder({
    format: false,
    suppressEmptyNode: true,
    attributeNamePrefix: '@_',
    ignoreAttributes: false,
    commentPropName: '#comment',
  })

const ENCODER = new TextEncoder()

/** Excel-style exports prepend a UTF-8 BOM; JSON.parse and the XML reader
 *  both choke on it, so it goes before anything else does. */
function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s
}

/** Count every object key and array item in a parsed document, recursing to
 *  MAX_COUNT_DEPTH levels. Deeper levels are skipped and reported as capped,
 *  so the stat stays honest instead of quietly wrong on very deep documents. */
function countElements(value: unknown): { count: number; capped: boolean } {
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

type XmlResult =
  | { state: 'empty' }
  | { state: 'ok'; output: string; elements: number; capped: boolean; wrapped: boolean }
  | { state: 'error'; message: string }

export function XmlFormatTool() {
  const [settings, set] = useToolSettings<XmlFormatSettings>('xmlformat', DEFAULTS)
  const { mode, indent } = settings
  const [input, setInput] = useState('')
  const [copied, setCopied] = useState(false)

  const over = input.length > MAX_INPUT

  const result = useMemo<XmlResult>(() => {
    if (input.trim() === '') return { state: 'empty' }
    try {
      if (mode === 'json2xml') {
        const parsed: unknown = JSON.parse(stripBom(input))
        // XML allows exactly one root element. A single-key object becomes
        // that root directly; anything else — an array, a bare value, several
        // top-level keys — is wrapped in <root>, and the wrap is reported.
        const wrapped =
          parsed === null ||
          typeof parsed !== 'object' ||
          Array.isArray(parsed) ||
          Object.keys(parsed as Record<string, unknown>).length !== 1
        const root = wrapped ? { root: parsed } : parsed
        const output = buildPretty(indent).build(root)
        const counted = countElements(parsed)
        return { state: 'ok', output, elements: counted.count, capped: counted.capped, wrapped }
      }
      const parsed: unknown = XML_READER.parse(stripBom(input))
      if (mode === 'xml2json') {
        const output = JSON.stringify(parsed, null, indent)
        const counted = countElements(parsed)
        return { state: 'ok', output, elements: counted.count, capped: counted.capped, wrapped: false }
      }
      // format and minify: parse, then re-emit through the builder.
      const output = mode === 'minify' ? buildMinified().build(parsed) : buildPretty(indent).build(parsed)
      const counted = countElements(parsed)
      return { state: 'ok', output, elements: counted.count, capped: counted.capped, wrapped: false }
    } catch (e) {
      return { state: 'error', message: e instanceof Error ? e.message : String(e) }
    }
  }, [input, mode, indent])

  const outputText = result.state === 'ok' ? result.output : ''
  const bytesIn = useMemo(() => ENCODER.encode(input).length, [input])
  const bytesOut = useMemo(() => (outputText ? ENCODER.encode(outputText).length : 0), [outputText])

  const isJsonInput = mode === 'json2xml'
  const sample = isJsonInput ? SAMPLE_JSON : SAMPLE_XML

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
    const asJson = mode === 'xml2json'
    const name = asJson ? 'xml-as-json.json' : mode === 'minify' ? 'xml-minified.xml' : 'xml-formatted.xml'
    downloadBlob(
      new Blob([outputText], { type: asJson ? 'application/json' : 'application/xml' }),
      safeFilename(name, name),
    )
  }

  const outputHint =
    mode === 'format'
      ? `Parsed and re-emitted with ${indent} spaces of indent`
      : mode === 'minify'
        ? 'One line; empty nodes collapse to self-closing tags'
        : mode === 'xml2json'
          ? `Attributes as @_name keys, comments as #comment — JSON with ${indent} spaces`
          : '@_ keys become attributes, #text becomes node text'

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="XML mode">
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
            <Label htmlFor={`${TOOL_ID}-input`}>{isJsonInput ? 'Paste your JSON' : 'Paste your XML'}</Label>
            <PasteButton target={isJsonInput ? 'JSON input' : 'XML input'} onPaste={setInput} />
          </div>
          <Textarea
            id={`${TOOL_ID}-input`}
            data-testid={`${TOOL_ID}-input`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isJsonInput ? 'Paste the JSON document…' : 'Paste the XML document…'}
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

        <PrivacyStrip detail="Parsing and building run entirely in this tab with fast-xml-parser — nothing is uploaded. Only the mode and indent choices persist in this browser as sow-xmlformat-settings-v1; the pasted XML or JSON itself is never stored." />
      </div>

      {result.state === 'empty' && (
        <p className="rounded-xl border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          Paste {isJsonInput ? 'JSON' : 'XML'} above — the output appears live as you type, computed in this tab. The sample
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
              {result.elements.toLocaleString('en-US')} elements
              {result.capped ? ' (counting stops at depth 10)' : ''}
            </span>
          </p>

          {result.wrapped && (
            <p data-testid={`${TOOL_ID}-wrapped`} className="text-sm text-amber-700 dark:text-amber-400">
              Wrapped in a &lt;root&gt; element — XML allows exactly one root, and the JSON had none (an array, a bare value
              or several top-level keys).
            </p>
          )}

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
                  {mode === 'xml2json' ? 'Download .json' : 'Download .xml'}
                </Button>
              </div>
            </div>
            <pre
              data-testid={`${TOOL_ID}-output`}
              role="status"
              tabIndex={0}
              aria-label="XML conversion output, scrollable"
              className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
            >{result.output}</pre>
          </div>
        </>
      )}
    </div>
  )
}
