'use client'

// JSON Schema Generator — infers a JSON Schema draft-07 document from a JSON sample.
// All inference runs in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { indent: 2 }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function inferType(value: unknown): Record<string, unknown> {
  if (value === null) return { type: 'null' }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: 'array' }
    const itemSchemas = Array.from(new Set(value.map((item) => JSON.stringify(inferType(item)))))
      .map((s) => JSON.parse(s) as Record<string, unknown>)
    if (itemSchemas.length === 1) {
      return { type: 'array', items: itemSchemas[0] }
    }
    return { type: 'array', items: { anyOf: itemSchemas } }
  }
  if (typeof value === 'object') {
    const properties: Record<string, unknown> = {}
    const required: string[] = []
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      properties[key] = inferType(val)
      required.push(key)
    }
    const schema: Record<string, unknown> = { type: 'object', properties }
    if (required.length > 0) schema.required = required
    return schema
  }
  if (typeof value === 'string') {
    if (EMAIL_RE.test(value)) return { type: 'string', format: 'email' }
    if (DATE_RE.test(value)) return { type: 'string', format: 'date' }
    return { type: 'string' }
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { type: 'integer' } : { type: 'number' }
  }
  if (typeof value === 'boolean') return { type: 'boolean' }
  return {}
}

function mergeSchemas(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> {
  if (a.type === 'object' && b.type === 'object') {
    const props = { ...(a.properties as Record<string, unknown>), ...(b.properties as Record<string, unknown>), }
    const required = Array.from(new Set([...(a.required as string[] | undefined) ?? [], ...(b.required as string[] | undefined) ?? []]))
    const merged: Record<string, unknown> = { type: 'object', properties: props }
    if (required.length > 0) merged.required = required
    return merged
  }
  if (a.type === 'array' && b.type === 'array') {
    const aItems = a.items as Record<string, unknown> | undefined
    const bItems = b.items as Record<string, unknown> | undefined
    if (aItems && bItems) {
      const mergedItems = mergeSchemas(aItems, bItems)
      if (mergedItems.anyOf) {
        return { type: 'array', items: mergedItems }
      }
      return { type: 'array', items: mergedItems }
    }
    return { type: 'array', items: aItems ?? bItems }
  }
  return { anyOf: [a, b] }
}

function buildSchema(parsed: unknown): Record<string, unknown> {
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return { type: 'array' }
    const schemas = parsed.map((item) => inferType(item))
    const merged = schemas.reduce((acc, s) => mergeSchemas(acc, s), schemas[0])
    return merged
  }
  return inferType(parsed)
}

export function JsonSchemaFromSampleTool() {
  const [sample, setSample] = useState('')
  const [schema, setSchema] = useState('')
  const [settings, set] = useToolSettings('json-schema-from-sample', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = sample.trim()
    if (!trimmed) {
      toast.error('Paste a JSON sample first.')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      toast.error('Invalid JSON — check the sample.')
      return
    }
    const inferred = buildSchema(parsed)
    const result = JSON.stringify(inferred, null, settings.indent)
    setSchema(result)
  }, [sample, settings.indent])

  const handlePaste = useCallback((text: string) => {
    setSample(text)
    setSchema('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!schema) return
    downloadBlob(new Blob([schema], { type: 'application/json' }), 'schema.json')
  }, [schema])

  const normalized = (() => {
    try {
      const trimmed = sample.trim()
      if (!trimmed) return ''
      const parsed = JSON.parse(trimmed)
      return JSON.stringify(buildSchema(parsed), null, settings.indent)
    } catch {
      return ''
    }
  })()

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Schema inference happens in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-sample">JSON sample</Label>
        <Textarea
          id="json-sample"
          value={sample}
          onChange={(e) => { setSample(e.target.value); setSchema('') }}
          placeholder='{"name": "Ada", "email": "ada@example.com", "joined": "2024-01-15"}'
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={run} className="min-h-11">Generate schema</Button>
        <TwoStepClear
          question="Clear the sample and schema?"
          onErase={() => { setSample(''); setSchema('') }}
        />
      </div>
      {normalized && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="schema-output">Generated schema</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(schema || normalized)}>Copy</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>Download</Button>
            </div>
          </div>
          <pre id="schema-output" className="max-h-96 overflow-auto rounded-md border bg-background p-3 text-sm">
            <code>{schema || normalized}</code>
          </pre>
        </div>
      )}
    </div>
  )
}
