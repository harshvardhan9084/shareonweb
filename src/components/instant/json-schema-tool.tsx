'use client'

// JSON Schema tool — two honest halves.
//
// Generate: infer a draft-07 schema from one pasted sample. Type inference
// unions null when a field flips between a value and null, `required` lists
// fields that appear in every sampled element, and string shapes that look
// like dates, emails, URIs or UUIDs get a format guess. Everything it emits
// is labelled "inferred — review before use" because one sample can only
// guess. Recursion stops at depth 8; below that the schema stays open ({})
// and the tool says so instead of pretending it saw the whole document.
//
// Validate: check a JSON instance against a schema, supporting the common
// draft-07 keywords only (type, enum, const, required, properties,
// additionalProperties, items, minItems, maxItems, minLength, maxLength,
// minimum, maximum, exclusiveMinimum, exclusiveMaximum, pattern, and format
// for date / email / uri / uuid). Errors carry a JSON path and the keyword
// that failed. Unknown keywords are listed as "not checked", never silently
// ignored. All parsing runs in this tab — nothing is uploaded.

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PasteButton, PrivacyStrip, copyWithFeedback, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { cn } from '@/lib/utils'

// ------------------------------------------------------------------ limits ---

/** Cap on either input: pasting a 2 MB+ document would stall the tab inside
 *  the inference walk, so the tool refuses it with an inline notice instead
 *  of silently hanging. */
const MAX_INPUT = 2_000_000
/** Recursion cap for schema generation. Below it the schema is left open. */
const MAX_DEPTH = 8

type SchemaMode = 'generate' | 'validate'

interface JsonSchemaSettings {
  mode: SchemaMode
}

const DEFAULTS: JsonSchemaSettings = {
  mode: 'generate',
}

// ------------------------------------------------------------------ samples --

const SAMPLE_JSON = `{
  "order_id": "3f8a1c2e-9b44-4d61-8f0a-2c9e77b5d310",
  "placed_at": "2026-03-14T09:21:07Z",
  "customer": {
    "email": "ada@example.com",
    "name": "Ada Lovelace",
    "newsletter": true
  },
  "items": [
    { "sku": "KB-01", "qty": 2, "unit_price": 49.9 },
    { "sku": "CB-03", "qty": 1, "unit_price": 9.5, "note": "leave at desk" }
  ],
  "coupon": null
}`

const SAMPLE_SCHEMA = `{
  "type": "object",
  "required": ["id", "email"],
  "properties": {
    "id": { "type": "integer", "minimum": 1 },
    "email": { "type": "string", "format": "email" },
    "role": { "type": "string", "enum": ["admin", "member", "guest"] },
    "name": { "type": "string", "minLength": 1, "maxLength": 80 },
    "age": { "type": ["integer", "null"], "minimum": 0, "maximum": 130 }
  },
  "additionalProperties": false
}`

const SAMPLE_INSTANCE = `{
  "id": 1042,
  "email": "ada@example.com",
  "role": "member",
  "name": "Ada Lovelace",
  "age": null
}`

// ------------------------------------------------------- schema generation ---

type JsonSchema = Record<string, unknown>

/** Infer a schema node for one value. `depth` guards runaway recursion. */
function inferNode(value: unknown, depth: number, hit: { capped: Array<string>; path: string }): JsonSchema {
  if (depth >= MAX_DEPTH) {
    hit.capped.push(hit.path || '(root)')
    return {} // open schema — the note names where it stopped
  }
  if (value === null) return { type: 'null' }
  switch (typeof value) {
    case 'string': {
      const node: JsonSchema = { type: 'string' }
      const fmt = guessFormat(value)
      if (fmt) node.format = fmt
      return node
    }
    case 'number':
      return Number.isInteger(value) ? { type: 'integer' } : { type: 'number' }
    case 'boolean':
      return { type: 'boolean' }
    case 'object': {
      if (Array.isArray(value)) {
        const node: JsonSchema = { type: 'array' }
        if (value.length > 0) {
          const merged = value
            .map((el, i) => inferNode(el, depth + 1, { ...hit, path: `${hit.path}[${i}]` }))
            .reduce((a, b) => mergeSchema(a, b))
          node.items = merged
        }
        return node
      }
      const rec = value as Record<string, unknown>
      const keys = Object.keys(rec)
      const node: JsonSchema = { type: 'object' }
      if (keys.length > 0) {
        const props: Record<string, JsonSchema> = {}
        for (const k of keys) {
          props[k] = inferNode(rec[k], depth + 1, { ...hit, path: hit.path ? `${hit.path}.${k}` : k })
        }
        node.properties = props
        node.required = keys // one sample: every present field counts as seen
      }
      return node
    }
    default:
      return {} // functions cannot come from JSON.parse; unreachable guard
  }
}

function guessFormat(s: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/.test(s)) return 'date-time'
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'date'
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'email'
  if (/^https?:\/\/\S+$/.test(s)) return 'uri'
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return 'uuid'
  return null
}

/** Merge two inferred schemas of the same property / element position.
 *  Primitives union their types (null flips become ["x","null"]); objects
 *  intersect required and union properties; arrays merge items; a container
 *  merged with null widens its type; genuinely different shapes fall back
 *  to anyOf. */
function mergeSchema(a: JsonSchema, b: JsonSchema): JsonSchema {
  if (deepEqual(a, b)) return a
  const isPrim = (node: JsonSchema) => {
    const t = node.type
    return typeof t === 'string' && t !== 'object' && t !== 'array'
  }
  if (isPrim(a) && isPrim(b)) {
    const types = new Set<string>()
    for (const src of [a, b]) {
      const t = src.type
      for (const one of Array.isArray(t) ? t : [t as string]) types.add(one)
    }
    if (types.has('integer') && types.has('number')) types.delete('integer')
    const list = [...types]
    const node: JsonSchema = { type: list.length === 1 ? list[0] : list }
    if (a.format && a.format === b.format) node.format = a.format
    return node
  }
  if (isPrim(b)) return mergeSchema(b, a) // symmetric case
  // a null side widens a container's type instead of becoming a pointless
  // anyOf wrapper
  if (isPrim(a) && a.type === 'null') {
    const t = b.type
    if (typeof t === 'string') return { ...b, type: [t, 'null'] }
    if (Array.isArray(t) && !t.includes('null')) return { ...b, type: [...t, 'null'] }
    return b
  }
  if (a.type === 'object' && b.type === 'object') {
    const pa = (a.properties ?? {}) as Record<string, JsonSchema>
    const pb = (b.properties ?? {}) as Record<string, JsonSchema>
    const props: Record<string, JsonSchema> = {}
    const required = new Set<string>()
    for (const k of new Set([...Object.keys(pa), ...Object.keys(pb)])) {
      const inA = k in pa
      const inB = k in pb
      if (inA && inB) {
        props[k] = mergeSchema(pa[k], pb[k])
        required.add(k) // present in every sampled element
      } else {
        const only = inA ? pa[k] : pb[k]
        props[k] = mergeSchema(only, { type: 'null' })
        // missing in some samples — not required
      }
    }
    const node: JsonSchema = { type: 'object', properties: props }
    if (required.size > 0) node.required = [...required]
    return node
  }
  if (a.type === 'array' && b.type === 'array') {
    const node: JsonSchema = { type: 'array' }
    if (a.items && b.items) node.items = mergeSchema(a.items as JsonSchema, b.items as JsonSchema)
    else if (a.items || b.items) node.items = (a.items ?? b.items) as JsonSchema
    return node
  }
  // genuinely different shapes — say so with anyOf
  return { anyOf: [a, b] }
}

function deepEqual(x: unknown, y: unknown): boolean {
  if (x === y) return true
  if (typeof x !== 'object' || typeof y !== 'object' || x === null || y === null) return false
  if (Array.isArray(x) !== Array.isArray(y)) return false
  const xa = Object.keys(x as object)
  const ya = Object.keys(y as object)
  if (xa.length !== ya.length) return false
  return xa.every((k) =>
    k in (y as object) && deepEqual((x as Record<string, unknown>)[k], (y as Record<string, unknown>)[k]),
  )
}

// ------------------------------------------------------------ validation -----

interface SchemaError {
  path: string
  keyword: string
  message: string
}

const SUPPORTED_KEYWORDS = new Set([
  'type', 'enum', 'const', 'required', 'properties', 'additionalProperties',
  'items', 'minItems', 'maxItems', 'minLength', 'maxLength', 'minimum',
  'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'pattern', 'format',
])

const CHECKED_FORMATS = new Set(['date', 'email', 'uri', 'uuid'])

function childPath(path: string, key: string): string {
  return path === '$' ? `$.${key}` : `${path}.${key}`
}

function indexChild(path: string, i: number): string {
  return `${path}[${i}]`
}

function validateNode(value: unknown, schema: JsonSchema, path: string, errs: SchemaError[], meta: { unchecked: Set<string>; formats: Set<string> }): void {
  for (const k of Object.keys(schema)) {
    if (!SUPPORTED_KEYWORDS.has(k)) meta.unchecked.add(k)
    if (k === 'format') {
      const f = schema.format
      if (typeof f === 'string' && !CHECKED_FORMATS.has(f)) meta.formats.add(f)
    }
  }
  const type = schema.type
  if (type !== undefined) {
    const wanted = Array.isArray(type) ? type : [type]
    const ok = wanted.some((t) => typeMatches(value, t))
    if (!ok) {
      errs.push({ path, keyword: 'type', message: `expected ${wanted.join(' | ')} — found ${seenType(value)}` })
      return
    }
  }
  if ('enum' in schema && Array.isArray(schema.enum)) {
    if (!schema.enum.some((v) => deepEqual(v, value))) {
      errs.push({ path, keyword: 'enum', message: `value must be one of ${JSON.stringify(schema.enum)}` })
    }
  }
  if ('const' in schema) {
    if (!deepEqual(schema.const, value)) {
      errs.push({ path, keyword: 'const', message: `value must equal ${JSON.stringify(schema.const)}` })
    }
  }
  if (typeof value === 'string') {
    checkString(value, schema, path, errs)
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    checkNumber(value, schema, path, errs)
  }
  if (Array.isArray(value)) {
    checkArray(value, schema, path, errs, meta)
  }
  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    checkObject(value as Record<string, unknown>, schema, path, errs, meta)
  }
}

function seenType(v: unknown): string {
  if (v === null) return 'null'
  if (Array.isArray(v)) return 'array'
  switch (typeof v) {
    case 'string': return 'string'
    case 'number': return Number.isInteger(v) ? 'integer' : 'number'
    case 'boolean': return 'boolean'
    case 'object': return 'object'
    default: return typeof v
  }
}

function typeMatches(v: unknown, t: unknown): boolean {
  switch (t) {
    case 'string': return typeof v === 'string'
    case 'boolean': return typeof v === 'boolean'
    case 'null': return v === null
    case 'number': return typeof v === 'number' && Number.isFinite(v)
    case 'integer': return typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v)
    case 'array': return Array.isArray(v)
    case 'object': return v !== null && typeof v === 'object' && !Array.isArray(v)
    default: return false // unknown type strings simply never match
  }
}

function checkString(v: string, schema: JsonSchema, path: string, errs: SchemaError[]): void {
  if (typeof schema.minLength === 'number' && v.length < schema.minLength) {
    errs.push({ path, keyword: 'minLength', message: `length ${v.length} is below minLength ${schema.minLength}` })
  }
  if (typeof schema.maxLength === 'number' && v.length > schema.maxLength) {
    errs.push({ path, keyword: 'maxLength', message: `length ${v.length} exceeds maxLength ${schema.maxLength}` })
  }
  if (typeof schema.pattern === 'string') {
    try {
      if (!new RegExp(schema.pattern).test(v)) {
        errs.push({ path, keyword: 'pattern', message: `does not match pattern ${schema.pattern}` })
      }
    } catch {
      errs.push({ path, keyword: 'pattern', message: `the schema's pattern ${JSON.stringify(schema.pattern)} is not a valid regular expression` })
    }
  }
  if (typeof schema.format === 'string' && CHECKED_FORMATS.has(schema.format)) {
    if (!formatOk(v, schema.format)) {
      errs.push({ path, keyword: 'format', message: `does not look like a ${schema.format}` })
    }
  }
}

function formatOk(v: string, fmt: string): boolean {
  switch (fmt) {
    case 'date': return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
    case 'email': return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
    case 'uri': return /^https?:\/\/\S+$/.test(v)
    case 'uuid': return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
    default: return true
  }
}

function checkNumber(v: number, schema: JsonSchema, path: string, errs: SchemaError[]): void {
  const min = schema.minimum
  const exMin = schema.exclusiveMinimum
  if (typeof min === 'number') {
    const exclusive = exMin === true
    if (exclusive ? v <= min : v < min) {
      errs.push({ path, keyword: 'minimum', message: `${v} is below minimum ${min}${exclusive ? ' (exclusive)' : ''}` })
    }
  }
  if (typeof exMin === 'number' && v <= exMin) {
    errs.push({ path, keyword: 'exclusiveMinimum', message: `${v} must be greater than ${exMin}` })
  }
  const max = schema.maximum
  const exMax = schema.exclusiveMaximum
  if (typeof max === 'number') {
    const exclusive = exMax === true
    if (exclusive ? v >= max : v > max) {
      errs.push({ path, keyword: 'maximum', message: `${v} exceeds maximum ${max}${exclusive ? ' (exclusive)' : ''}` })
    }
  }
  if (typeof exMax === 'number' && v >= exMax) {
    errs.push({ path, keyword: 'exclusiveMaximum', message: `${v} must be less than ${exMax}` })
  }
}

function checkArray(v: unknown[], schema: JsonSchema, path: string, errs: SchemaError[], meta: { unchecked: Set<string>; formats: Set<string> }): void {
  if (typeof schema.minItems === 'number' && v.length < schema.minItems) {
    errs.push({ path, keyword: 'minItems', message: `${v.length} items is below minItems ${schema.minItems}` })
  }
  if (typeof schema.maxItems === 'number' && v.length > schema.maxItems) {
    errs.push({ path, keyword: 'maxItems', message: `${v.length} items exceeds maxItems ${schema.maxItems}` })
  }
  const items = schema.items
  if (items && !Array.isArray(items) && typeof items === 'object') {
    v.forEach((el, i) => validateNode(el, items as JsonSchema, indexChild(path, i), errs, meta))
  } else if (Array.isArray(items)) {
    // draft-07 tuple form: validate positionally; extras stay unchecked
    items.forEach((sub, i) => {
      if (i < v.length && sub && typeof sub === 'object') {
        validateNode(v[i], sub as JsonSchema, indexChild(path, i), errs, meta)
      }
    })
  }
}

function checkObject(v: Record<string, unknown>, schema: JsonSchema, path: string, errs: SchemaError[], meta: { unchecked: Set<string>; formats: Set<string> }): void {
  if (Array.isArray(schema.required)) {
    for (const name of schema.required) {
      if (typeof name === 'string' && !(name in v)) {
        errs.push({ path, keyword: 'required', message: `missing required property "${name}"` })
      }
    }
  }
  const props = schema.properties
  if (props && typeof props === 'object' && !Array.isArray(props)) {
    for (const [k, sub] of Object.entries(props as Record<string, JsonSchema>)) {
      if (k in v && sub && typeof sub === 'object') {
        validateNode(v[k], sub, childPath(path, k), errs, meta)
      }
    }
  }
  const addl = schema.additionalProperties
  if (props && typeof props === 'object' && !Array.isArray(props)) {
    const extra = Object.keys(v).filter((k) => !(k in (props as Record<string, unknown>)))
    if (addl === false && extra.length > 0) {
      for (const k of extra) {
        errs.push({ path, keyword: 'additionalProperties', message: `"${k}" is not an allowed property` })
      }
    } else if (addl && typeof addl === 'object' && !Array.isArray(addl)) {
      for (const k of extra) {
        validateNode(v[k], addl as JsonSchema, childPath(path, k), errs, meta)
      }
    }
  }
}

// ---------------------------------------------------------------- component --

type ParseOk = { ok: true; value: unknown }
type ParseFail = { ok: false; msg: string }

function parseInput(text: string, over: boolean): ParseOk | ParseFail {
  if (text.trim() === '') return { ok: false, msg: '' }
  if (over) return { ok: false, msg: '' } // the size refusal renders separately
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : 'Invalid JSON' }
  }
}

export function JsonSchemaTool() {
  const [settings, set] = useToolSettings<JsonSchemaSettings>('jsonschema', DEFAULTS)
  const { mode } = settings
  const [sample, setSample] = useState('')
  const [instance, setInstance] = useState('')
  const [schema, setSchema] = useState('')
  const [copied, setCopied] = useState<string>('')

  const overSample = sample.length > MAX_INPUT
  const overInstance = instance.length > MAX_INPUT
  const overSchema = schema.length > MAX_INPUT

  const parsedSample = useMemo(() => parseInput(sample, overSample), [sample, overSample])

  const generated = useMemo(() => {
    if (mode !== 'generate' || !parsedSample.ok || sample.trim() === '' || overSample) return null
    const hit = { capped: [] as Array<string>, path: '' }
    const inferred = inferNode(parsedSample.value, 0, hit)
    return { schema: inferred, capped: hit.capped }
  }, [mode, parsedSample, sample, overSample])

  const schemaJson = useMemo(() => (generated ? JSON.stringify(generated.schema, null, 2) : ''), [generated])

  const parsedInstance = useMemo(() => parseInput(instance, overInstance), [instance, overInstance])
  const parsedSchema = useMemo(() => parseInput(schema, overSchema), [schema, overSchema])

  const validation = useMemo(() => {
    if (mode !== 'validate') return null
    if (instance.trim() === '' || schema.trim() === '') return null
    if (!parsedInstance.ok) return null
    if (!parsedSchema.ok) return null
    if (parsedSchema.value !== null && (typeof parsedSchema.value !== 'object' || Array.isArray(parsedSchema.value))) {
      return { errors: [] as SchemaError[], unchecked: new Set<string>(), formats: new Set<string>(), schemaShape: 'bad' as const }
    }
    const errs: SchemaError[] = []
    const meta = { unchecked: new Set<string>(), formats: new Set<string>() }
    validateNode(parsedInstance.value, parsedSchema.value as JsonSchema, '$', errs, meta)
    return { errors: errs, unchecked: meta.unchecked, formats: meta.formats, schemaShape: 'ok' as const }
  }, [mode, parsedInstance, parsedSchema, instance, schema])

  const reportJson = useMemo(() => {
    if (!validation) return ''
    return JSON.stringify(
      { valid: validation.errors.length === 0, errors: validation.errors },
      null,
      2,
    )
  }, [validation])

  const flip = async (key: string, text: string) => {
    const ok = await copyWithFeedback(text)
    if (ok) {
      setCopied(key)
      setTimeout(() => setCopied(''), 1500)
    }
  }

  const download = (text: string, name: string) => {
    downloadBlob(new Blob([text], { type: 'application/json' }), safeFilename(name, 'schema.json'))
  }

  const modeButtons: Array<{ id: SchemaMode; label: string }> = [
    { id: 'generate', label: 'Generate from sample' },
    { id: 'validate', label: 'Validate instance' },
  ]

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Schema mode">
          {modeButtons.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`json-schema-mode-${m.id}`}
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
        </div>

        {mode === 'generate' ? (
          <div className="mt-4">
            <div className="flex items-center gap-1">
              <Label htmlFor="json-schema-sample">Paste a sample JSON document</Label>
              <PasteButton target="sample JSON" onPaste={setSample} />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-[44px]"
                data-testid="json-schema-sample"
                onClick={() => setSample(SAMPLE_JSON)}
              >
                Try a sample
              </Button>
            </div>
            <Textarea
              id="json-schema-sample"
              data-testid="json-schema-sample-input"
              value={sample}
              onChange={(e) => setSample(e.target.value)}
              rows={10}
              className="mt-1.5 font-mono text-sm"
              spellCheck={false}
            />
            <p className="mt-1.5 text-xs tabular-nums text-muted-foreground">{sample.length.toLocaleString('en-US')} chars</p>
            {overSample && (
              <p role="alert" data-testid="json-schema-too-large" className="mt-2 text-sm text-destructive">
                This sample is over the {Math.round(MAX_INPUT / 1000)} KB cap ({sample.length.toLocaleString('en-US')} chars) —
                inferring a schema from that much in one browser tab would stall the page. Trim it down first.
              </p>
            )}
            {!overSample && !parsedSample.ok && parsedSample.msg && (
              <p role="alert" data-testid="json-schema-parse-error" className="mt-2 text-sm text-destructive">
                Invalid JSON — {parsedSample.msg}
              </p>
            )}
            {generated && (
              <p className="mt-2 text-xs text-muted-foreground" data-testid="json-schema-inferred-note">
                Inferred from this one sample, review before use
                {generated.capped.length > 0 && (
                  <> — depth cap of {MAX_DEPTH} reached at {generated.capped.slice(0, 3).join(', ')}
                  {generated.capped.length > 3 ? ` and ${generated.capped.length - 3} more path(s)` : ''}; the schema there is left open</>
                )}
                .
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <div>
              <div className="flex items-center gap-1">
                <Label htmlFor="json-schema-instance">Instance (the JSON to check)</Label>
                <PasteButton target="instance JSON" onPaste={setInstance} />
                <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="json-schema-instance-sample" onClick={() => setInstance(SAMPLE_INSTANCE)}>
                  Sample
                </Button>
                {instance.trim() !== '' && (
                  <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="json-schema-instance-copy" onClick={() => flip('instance', instance)}>
                    {copied === 'instance' ? 'Copied' : 'Copy'}
                  </Button>
                )}
              </div>
              <Textarea
                id="json-schema-instance"
                data-testid="json-schema-instance-input"
                value={instance}
                onChange={(e) => setInstance(e.target.value)}
                rows={9}
                className="mt-1.5 font-mono text-sm"
                spellCheck={false}
              />
              {overInstance && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  The instance is over the {Math.round(MAX_INPUT / 1000)} KB cap ({instance.length.toLocaleString('en-US')} chars) — trim it before validating here.
                </p>
              )}
              {!overInstance && !parsedInstance.ok && parsedInstance.msg && (
                <p role="alert" className="mt-2 text-sm text-destructive">Invalid JSON — {parsedInstance.msg}</p>
              )}
            </div>
            <div>
              <div className="flex items-center gap-1">
                <Label htmlFor="json-schema-input">Schema (draft-07)</Label>
                <PasteButton target="schema JSON" onPaste={setSchema} />
                <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="json-schema-schema-sample" onClick={() => setSchema(SAMPLE_SCHEMA)}>
                  Sample
                </Button>
                {schema.trim() !== '' && (
                  <Button type="button" variant="ghost" size="sm" className="min-h-[44px]" data-testid="json-schema-schema-copy" onClick={() => flip('schema', schema)}>
                    {copied === 'schema' ? 'Copied' : 'Copy'}
                  </Button>
                )}
              </div>
              <Textarea
                id="json-schema-input"
                data-testid="json-schema-schema-input"
                value={schema}
                onChange={(e) => setSchema(e.target.value)}
                rows={9}
                className="mt-1.5 font-mono text-sm"
                spellCheck={false}
              />
              {overSchema && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  The schema is over the {Math.round(MAX_INPUT / 1000)} KB cap ({schema.length.toLocaleString('en-US')} chars) — trim it before validating here.
                </p>
              )}
              {!overSchema && !parsedSchema.ok && parsedSchema.msg && (
                <p role="alert" className="mt-2 text-sm text-destructive">Invalid JSON — {parsedSchema.msg}</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground lg:col-span-2">
              Supports the common draft-07 keywords — not the full spec.
            </p>
          </div>
        )}

        <PrivacyStrip detail="Both the inference walk and the validator run in this tab — your JSON never leaves the browser. Only the mode choice persists in this browser as sow-jsonschema-settings-v1; it never stores the data itself, everything runs in this tab." />
      </div>

      {/* ------------------------------------------------------- generate out */}
      {mode === 'generate' && generated && (
        <div className="rounded-xl border bg-card">
          <div className="flex items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Inferred draft-07 schema</h2>
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="json-schema-copy" onClick={() => flip('schema-out', schemaJson)}>
                {copied === 'schema-out' ? 'Copied' : 'Copy'}
              </Button>
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="json-schema-download" onClick={() => download(schemaJson, 'inferred-schema.json')}>
                <Download className="size-3.5" aria-hidden="true" />
                Download .json
              </Button>
            </div>
          </div>
          <pre
            data-testid="json-schema-output"
            role="status"
            tabIndex={0}
            aria-label="Inferred schema, scrollable"
            className="max-h-96 overflow-auto px-4 py-3 font-mono text-xs leading-relaxed"
          >{schemaJson}</pre>
        </div>
      )}

      {/* ------------------------------------------------------- validate out */}
      {mode === 'validate' && validation && (
        <div className="rounded-xl border bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
            <h2 className="text-sm font-semibold">Validation report</h2>
            <p data-testid="json-schema-stats" role="status" aria-live="polite" className="text-xs text-muted-foreground">
              {validation.errors.length === 0
                ? 'Valid against this schema — 0 errors.'
                : `${validation.errors.length} error${validation.errors.length === 1 ? '' : 's'} found.`}
            </p>
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="json-schema-report-copy" onClick={() => flip('report', reportJson)}>
                {copied === 'report' ? 'Copied' : 'Copy report'}
              </Button>
              <Button type="button" variant="outline" size="sm" className="min-h-[44px]" data-testid="json-schema-report-download" onClick={() => download(reportJson, 'validation-report.json')}>
                <Download className="size-3.5" aria-hidden="true" />
                Download .json
              </Button>
            </div>
          </div>
          {validation.schemaShape === 'bad' ? (
            <p role="alert" className="px-4 py-3 text-sm text-destructive">
              The schema must be a JSON object — an array or scalar cannot describe anything here.
            </p>
          ) : validation.errors.length === 0 ? (
            <p className="px-4 py-3 text-sm" data-testid="json-schema-valid">The instance satisfies every keyword this tool checks.</p>
          ) : (
            <ul data-testid="json-schema-errors" tabIndex={0} aria-label="Validation errors, scrollable" className="max-h-96 space-y-2 overflow-y-auto px-4 py-3">
              {validation.errors.map((e, i) => (
                <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <code className="font-mono text-xs text-muted-foreground">{e.path}</code>
                  <span className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide">{e.keyword}</span>
                  <span>{e.message}</span>
                </li>
              ))}
            </ul>
          )}
          {(validation.unchecked.size > 0 || validation.formats.size > 0) && (
            <p role="status" className="border-t px-4 py-2.5 text-xs text-muted-foreground">
              Not checked here: {[...validation.unchecked, ...(validation.formats.size ? [`format (${[...validation.formats].join(', ')})`] : [])].join(', ')}.
              {' '}Supports the common draft-07 keywords — not the full spec.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
