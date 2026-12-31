'use client'

// JSON to Go — Convert JSON samples into Go struct definitions.
// This runs entirely in the browser; nothing leaves your device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { tagStyle: 'camel' }

function toGoType(value: unknown): string {
  if (value === null) return 'interface{}'
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]interface{}'
    return `[]${toGoType(value[0])}`
  }
  switch (typeof value) {
    case 'string':
      return 'string'
    case 'number':
      return Number.isInteger(value) ? 'int' : 'float64'
    case 'boolean':
      return 'bool'
    case 'object':
      return 'struct'
    default:
      return 'interface{}'
  }
}

function toGoName(name: string): string {
  return name.replace(/(?:^|[_-])(.)/g, (_, c) => c.toUpperCase())
}

function toJSONTag(name: string, style: string): string {
  if (style === 'snake') {
    return name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
  }
  return name[0].toLowerCase() + name.slice(1)
}

function generateStructs(obj: Record<string, unknown>, typeName: string, tagStyle: string): string {
  const lines: string[] = []
  lines.push(`type ${typeName} struct {`)
  for (const [key, value] of Object.entries(obj)) {
    const goName = toGoName(key)
    const goType = toGoType(value)
    const tag = toJSONTag(key, tagStyle)
    const fieldType = goType === 'struct' ? toGoName(key) : goType
    lines.push(`  ${goName} ${fieldType} \`json:"${tag}"\``)
  }
  lines.push('}')
  return lines.join('\n')
}

function extractTypeName(json: string): string {
  const match = json.match(/"(\w+)"\s*:/)
  return match ? toGoName(match[1]) : 'Root'
}

export function JsonToGoTool() {
  const [json, setJson] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-to-go', DEFAULTS)

  const run = useCallback(() => {
    if (!json.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(json)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        toast.error('JSON must be an object.')
        return
      }
      const typeName = extractTypeName(json)
      const structs = generateStructs(parsed, typeName, settings.tagStyle)
      setResult(structs)
    } catch {
      toast.error('Invalid JSON.')
    }
  }, [json, settings.tagStyle])

  const download = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/plain' })
    downloadBlob(blob, 'types.go')
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON sample</Label>
        <Textarea
          id="json-input"
          placeholder='{"name": "Ada", "age": 37}'
          value={json}
          onChange={(e) => setJson(e.target.value)}
          className="min-h-32 font-mono"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tag-style">JSON tag style</Label>
        <Select value={settings.tagStyle} onValueChange={(v) => set({ tagStyle: v })}>
          <SelectTrigger id="tag-style" className="min-h-11 w-full sm:w-48">
            <SelectValue placeholder="Select style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="camel">camelCase</SelectItem>
            <SelectItem value="snake">snake_case</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Generate structs</Button>
      </div>
      {result && (
        <div className="space-y-2">
          <Label>Go structs</Label>
          <pre className="overflow-x-auto rounded-md border bg-background p-3 text-sm">{result}</pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={() => copyWithFeedback(result)}>
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 w-full sm:w-auto" onClick={download}>
              Download .go
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
