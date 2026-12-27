'use client'

// TOML Converter — converts between TOML, JSON, and YAML formats entirely
// in the browser. Uses plain JS parsers for JSON and YAML, and a minimal
// TOML parser/serializer. No data ever leaves this device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { target: 'json' }

// Minimal TOML parser (subset: strings, numbers, booleans, arrays, inline tables)
function parseToml(text: string): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  const lines = text.split(/\r?\n/)
  let currentSection: Record<string, unknown> = result

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    if (line.startsWith('[') && line.endsWith(']')) {
      const path = line.slice(1, -1).trim().split('.')
      let obj = result
      for (const key of path) {
        if (!obj[key] || typeof obj[key] !== 'object' || Array.isArray(obj[key])) {
          obj[key] = {}
        }
        obj = obj[key] as Record<string, unknown>
      }
      currentSection = obj
      continue
    }

    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue
    const key = line.slice(0, eqIndex).trim()
    let valueStr = line.slice(eqIndex + 1).trim()

    // Inline array
    if (valueStr.startsWith('[') && valueStr.endsWith(']')) {
      const inner = valueStr.slice(1, -1).trim()
      if (!inner) {
        currentSection[key] = []
        continue
      }
      const items = inner.split(',').map((s) => s.trim())
      currentSection[key] = items.map((item) => {
        if (item.startsWith('"') && item.endsWith('"')) return item.slice(1, -1)
        if (item === 'true') return true
        if (item === 'false') return false
        const num = Number(item)
        return Number.isNaN(num) ? item : num
      })
      continue
    }

    // Inline table
    if (valueStr.startsWith('{') && valueStr.endsWith('}')) {
      const inner = valueStr.slice(1, -1).trim()
      const obj: Record<string, unknown> = {}
      if (inner) {
        for (const pair of inner.split(',')) {
          const idx = pair.indexOf('=')
          if (idx === -1) continue
          const k = pair.slice(0, idx).trim()
          let v: unknown = pair.slice(idx + 1).trim()
          if (typeof v === 'string' && v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1)
          else if (v === 'true') v = true
          else if (v === 'false') v = false
          else {
            const n = Number(v)
            if (!Number.isNaN(n)) v = n
          }
          obj[k] = v
        }
      }
      currentSection[key] = obj
      continue
    }

    // String
    if (valueStr.startsWith('"') && valueStr.endsWith('"')) {
      currentSection[key] = valueStr.slice(1, -1)
      continue
    }

    // Boolean
    if (valueStr === 'true') { currentSection[key] = true; continue }
    if (valueStr === 'false') { currentSection[key] = false; continue }

    // Number
    const num = Number(valueStr)
    if (!Number.isNaN(num)) {
      currentSection[key] = num
      continue
    }

    // Fallback raw string
    currentSection[key] = valueStr
  }

  return result
}

function tomlValue(value: unknown, depth = 0): string {
  const indent = '  '.repeat(depth)
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return '[' + value.map((v) => tomlValue(v, depth + 1)).join(', ') + ']'
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    return '{\n' + entries.map(([k, v]) => `${indent}  ${k} = ${tomlValue(v, depth + 1)}`).join(',\n') + '\n' + indent + '}'
  }
  return 'null'
}

function toToml(obj: Record<string, unknown>): string {
  const lines: string[] = []
  const nested: Array<[string, Record<string, unknown>]> = []

  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      nested.push([key, value as Record<string, unknown>])
    } else {
      lines.push(`${key} = ${tomlValue(value)}`)
    }
  }

  for (const [key, subObj] of nested) {
    lines.push('')
    lines.push(`[${key}]`)
    for (const [subKey, subValue] of Object.entries(subObj)) {
      if (subValue && typeof subValue === 'object' && !Array.isArray(subValue)) {
        lines.push(`[${key}.${subKey}]`)
        for (const [k, v] of Object.entries(subValue as Record<string, unknown>)) {
          lines.push(`${k} = ${tomlValue(v)}`)
        }
      } else {
        lines.push(`${subKey} = ${tomlValue(subValue)}`)
      }
    }
  }

  return lines.join('\n')
}

function parseYaml(text: string): Record<string, unknown> {
  // Minimal YAML subset: key: value, nested with 2-space indent, arrays with - 
  const result: Record<string, unknown> = {}
  const lines = text.split(/\r?\n/)
  const stack: Array<{ indent: number; obj: Record<string, unknown> }> = [{ indent: -1, obj: result }]

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue
    const indent = rawLine.search(/\S/)
    const content = rawLine.trim()

    if (content.startsWith('- ')) {
      const item = content.slice(2).trim()
      const parent = stack[stack.length - 1].obj
      const lastKey = Object.keys(parent)[Object.keys(parent).length - 1]
      if (lastKey && Array.isArray(parent[lastKey])) {
        (parent[lastKey] as unknown[]).push(parseScalar(item))
      }
      continue
    }

    const colonIdx = content.indexOf(':')
    if (colonIdx === -1) continue
    const key = content.slice(0, colonIdx).trim()
    const valueStr = content.slice(colonIdx + 1).trim()

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop()
    }

    const current = stack[stack.length - 1].obj
    if (valueStr === '') {
      const child: Record<string, unknown> = {}
      current[key] = child
      stack.push({ indent, obj: child })
    } else {
      current[key] = parseScalar(valueStr)
    }
  }

  return result
}

function parseScalar(value: string): unknown {
  if (value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1)
  if (value === 'true') return true
  if (value === 'false') return false
  const num = Number(value)
  if (!Number.isNaN(num) && value.trim() !== '') return num
  return value
}

function toYaml(obj: Record<string, unknown>, depth = 0): string {
  const indent = '  '.repeat(depth)
  const lines: string[] = []
  for (const [key, value] of Object.entries(obj)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      lines.push(`${indent}${key}:`)
      lines.push(toYaml(value as Record<string, unknown>, depth + 1))
    } else if (Array.isArray(value)) {
      if (value.length === 0) {
        lines.push(`${indent}${key}: []`)
      } else {
        lines.push(`${indent}${key}:`)
        for (const item of value) {
          if (item && typeof item === 'object') {
            lines.push(`${indent}  -`)
            lines.push(toYaml(item as Record<string, unknown>, depth + 2))
          } else {
            lines.push(`${indent}  - ${typeof item === 'string' ? JSON.stringify(item) : String(item)}`)
          }
        }
      }
    } else {
      lines.push(`${indent}${key}: ${typeof value === 'string' ? JSON.stringify(value) : String(value)}`)
    }
  }
  return lines.join('\n')
}

function convert(input: string, target: string): string {
  const trimmed = input.trim()
  if (!trimmed) throw new Error('Input is empty.')

  let parsed: Record<string, unknown>
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    parsed = JSON.parse(trimmed) as Record<string, unknown>
  } else if (trimmed.includes(':')) {
    parsed = parseYaml(trimmed)
  } else {
    parsed = parseToml(trimmed)
  }

  if (target === 'json') return JSON.stringify(parsed, null, 2)
  if (target === 'yaml') return toYaml(parsed)
  if (target === 'toml') return toToml(parsed)
  throw new Error('Unknown target format.')
}

export function TomlConverterTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('toml-converter', DEFAULTS)

  const run = useCallback(() => {
    try {
      setOutput(convert(input, settings.target))
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid input.'
      toast.error(msg)
      setOutput('')
    }
  }, [input, settings.target])

  const download = useCallback(() => {
    if (!output) { toast.error('Nothing to download yet.'); return }
    const ext = settings.target === 'yaml' ? 'yaml' : settings.target
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, `converted.${ext}`)
  }, [output, settings.target])

  const clear = useCallback(() => {
    setInput('')
    setOutput('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your config never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="toml-input">Your config</Label>
        <Textarea
          id="toml-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste TOML, JSON, or YAML here…"
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2 sm:flex-1">
          <Label htmlFor="target-format">Convert to</Label>
          <Select value={settings.target} onValueChange={(v) => set({ target: v })}>
            <SelectTrigger id="target-format" className="min-h-11 w-full">
              <span>{settings.target.toUpperCase()}</span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="yaml">YAML</SelectItem>
              <SelectItem value="toml">TOML</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
      </div>
      {output && (
        <div className="space-y-3">
          <Label htmlFor="toml-output">Result</Label>
          <div className="flex flex-col gap-2">
            <Textarea
              id="toml-output"
              value={output}
              readOnly
              className="min-h-40 font-mono text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
      <TwoStepClear question="Clear all input and output?" onErase={clear} />
    </div>
  )
}