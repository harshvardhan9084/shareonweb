'use client'

// JSON to Dart — converts a JSON sample into Dart model classes with null
// safety, fromJson/toJson methods, and a named constructor. All parsing and
// code generation happens in this tab; nothing is sent anywhere.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { className: 'MyModel', indent: 'two' }

function toDartType(value: unknown, depth: number): string {
  if (depth > 4) return 'dynamic'
  if (value === null) return 'dynamic'
  if (typeof value === 'string') return 'String'
  if (typeof value === 'number') return value % 1 === 0 ? 'int' : 'double'
  if (typeof value === 'boolean') return 'bool'
  if (Array.isArray(value)) {
    const itemType = value.length > 0 ? toDartType(value[0], depth + 1) : 'dynamic'
    return `List<${itemType}>`
  }
  if (typeof value === 'object') return 'Map<String, dynamic>'
  return 'dynamic'
}

function toCamel(name: string): string {
  return name.replace(/_([a-z])/g, (_, c) => c.toUpperCase()).replace(/-([a-z])/g, (_, c) => c.toUpperCase())
}

function toPascal(name: string): string {
  const camel = toCamel(name)
  return camel.charAt(0).toUpperCase() + camel.slice(1)
}

function generateDart(json: Record<string, unknown>, className: string, indentSize: number): string {
  const pad = (level: number) => ' '.repeat(level * indentSize)
  const fields = Object.entries(json).map(([key, value]) => {
    const type = toDartType(value, 0)
    const name = toCamel(key)
    return `${pad(1)}final ${type}? ${name};`
  }).join('\n')

  const ctorParams = Object.entries(json).map(([key]) => {
    const name = toCamel(key)
    return `this.${name}`
  }).join(', ')

  const fromJsonLines = Object.entries(json).map(([key, value]) => {
    const name = toCamel(key)
    const type = toDartType(value, 0)
    const cast = type === 'int' ? ' as int' : type === 'double' ? ' as double' : type === 'bool' ? ' as bool' : type.startsWith('List<') ? ' as List' : type === 'Map<String, dynamic>' ? ' as Map<String, dynamic>' : ''
    return `${pad(2)}${name}: json['${key}']${cast},`
  }).join('\n')

  const toJsonLines = Object.entries(json).map(([key]) => {
    const name = toCamel(key)
    return `${pad(2)}'${key}': ${name},`
  }).join('\n')

  return `class ${toPascal(className)} {
${fields}

  ${toPascal(className)}({${ctorParams}});

  factory ${toPascal(className)}.fromJson(Map<String, dynamic> json) {
    return ${toPascal(className)}(
${fromJsonLines}
    );
  }

  Map<String, dynamic> toJson() {
    return {
${toJsonLines}
    };
  }
}
`
}

export function JsonToDartTool() {
  const [jsonInput, setJsonInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-to-dart', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = jsonInput.trim()
    if (!trimmed) {
      toast.error('Paste a JSON sample first.')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      toast.error('That is not valid JSON.')
      return
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      toast.error('Please provide a JSON object, not an array or a primitive.')
      return
    }
    const indentSize = settings.indent === 'two' ? 2 : 4
    const code = generateDart(parsed as Record<string, unknown>, settings.className || 'MyModel', indentSize)
    setResult(code)
  }, [jsonInput, settings])

  const handleDownload = useCallback(() => {
    if (!result) return
    const fileName = `${settings.className || 'model'}.dart`
    downloadBlob(new Blob([result], { type: 'text/plain' }), fileName)
  }, [result, settings.className])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON sample</Label>
        <Textarea
          id="json-input"
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder={'{\n  "name": "Alice",\n  "age": 30,\n  "isActive": true\n}'}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-2">
          <Label htmlFor="class-name">Class name</Label>
          <Input id="class-name" value={settings.className} onChange={(e) => set({ className: e.target.value })} className="min-h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="indent-select">Indentation</Label>
          <Select value={settings.indent} onValueChange={(v) => set({ indent: v })}>
            <SelectTrigger id="indent-select" className="min-h-11 w-full sm:w-32">
              <SelectValue placeholder="Indent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="two">2 spaces</SelectItem>
              <SelectItem value="four">4 spaces</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Generate</Button>
        <TwoStepClear question="Clear the JSON input and generated Dart code?" onErase={() => { setJsonInput(''); setResult('') }} />
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="result-output">Dart code</Label>
          <pre id="result-output" className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-xs">
            <code>{result}</code>
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11" onClick={handleDownload}>Download .dart</Button>
          </div>
        </div>
      )}
    </div>
  )
}