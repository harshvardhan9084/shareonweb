'use client'

// JSON to TypeScript — generate TypeScript interfaces from JSON samples.
// Everything runs in the browser: JSON.parse and string building, no server.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob, DownloadAllButton } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { optional: false }

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }

function typeName(value: JsonValue, optional: boolean): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]'
    const inner = value.map((v) => typeName(v, optional))
    const unique = [...new Set(inner)]
    return unique.length === 1 ? `${unique[0]}[]` : `(${unique.join(' | ')})[]`
  }
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'object') return 'object'
  return 'unknown'
}

function buildInterface(name: string, obj: Record<string, JsonValue>, optional: boolean, indent = 0): string {
  const pad = '  '.repeat(indent)
  const childPad = '  '.repeat(indent + 1)
  const lines: string[] = [`export interface ${name} {`]
  for (const [key, val] of Object.entries(obj)) {
    const isOptional = optional && (val === null || val === undefined)
    const suffix = isOptional ? '?' : ''
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      const childName = name + key.charAt(0).toUpperCase() + key.slice(1)
      lines.push(buildInterface(childName, val as Record<string, JsonValue>, optional, indent + 1))
      lines.push(`${childPad}${key}${suffix}: ${childName};`)
    } else if (Array.isArray(val) && val.length > 0 && val[0] !== null && typeof val[0] === 'object' && !Array.isArray(val[0])) {
      const childName = name + key.charAt(0).toUpperCase() + key.slice(1)
      lines.push(buildInterface(childName, val[0] as Record<string, JsonValue>, optional, indent + 1))
      lines.push(`${childPad}${key}${suffix}: ${childName}[];`)
    } else {
      lines.push(`${childPad}${key}${suffix}: ${typeName(val, optional)};`)
    }
  }
  lines.push(`${pad}}`)
  return lines.join('\n')
}

function generate(jsonText: string, optional: boolean): string {
  const parsed: JsonValue = JSON.parse(jsonText)
  let rootName = 'Root'
  let rootObj: Record<string, JsonValue>
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return 'export type Root = unknown[]\n'
    const first = parsed[0]
    if (first !== null && typeof first === 'object' && !Array.isArray(first)) {
      rootObj = first as Record<string, JsonValue>
      rootName = 'RootItem'
      return `${buildInterface(rootName, rootObj, optional)}\n\nexport type Root = ${rootName}[];\n`
    }
    return `export type Root = ${typeName(first, optional)}[];\n`
  }
  if (parsed !== null && typeof parsed === 'object') {
    rootObj = parsed as Record<string, JsonValue>
  } else {
    return `export type Root = ${typeName(parsed, optional)};\n`
  }
  return `${buildInterface(rootName, rootObj, optional)}\n`
}

export function JsonToTypescriptTool() {
  const [json, setJson] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-to-typescript', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = json.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      setResult(generate(trimmed, settings.optional))
    } catch {
      toast.error('Invalid JSON — check the format.')
    }
  }, [json, settings.optional])

  const download = useCallback(() => {
    if (!result) return
    downloadBlob(new Blob([result], { type: 'text/typescript' }), 'types.ts')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab — your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON sample</Label>
        <Textarea
          id="json-input"
          value={json}
          onChange={(e) => setJson(e.target.value)}
          placeholder='{"name": "Ada", "age": 36}'
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={run} className="min-h-11">Generate interfaces</Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={() => { setJson(''); setResult('') }}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.optional}
            onChange={(e) => set({ optional: e.target.checked })}
            className="h-4 w-4"
          />
          Mark nulls as optional
        </label>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Generated TypeScript</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-4 text-sm">{result}</pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={download}>Download .ts</Button>
            <DownloadAllButton files={[{ name: 'types.ts', blob: new Blob([result], { type: 'text/typescript' }) }]} archiveName="types.zip" />
          </div>
        </div>
      )}
    </div>
  )
}