'use client'

// JSON to YAML — converts JSON documents to clean YAML and back,
// entirely in the browser with no server round-trips.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, formatBytes, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { direction: 'json-to-yaml' as 'json-to-yaml' | 'yaml-to-json' }

function jsonToYaml(obj: unknown, indent = 0): string {
  const pad = '  '.repeat(indent)
  if (obj === null) return 'null'
  if (Array.isArray(obj)) {
    if (obj.length === 0) return '[]'
    return obj.map((item) => `${pad}- ${typeof item === 'object' && item !== null ? '\n' + jsonToYaml(item, indent + 1).replace(/^/gm, pad + '  ') : jsonToYaml(item, indent + 1)}`).join('\n')
  }
  if (typeof obj === 'object') {
    const entries = Object.entries(obj as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    return entries.map(([key, value]) => {
      const formattedKey = /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(key) ? key : JSON.stringify(key)
      if (typeof value === 'object' && value !== null) {
        return `${pad}${formattedKey}:\n${jsonToYaml(value, indent + 1)}`
      }
      return `${pad}${formattedKey}: ${jsonToYaml(value, indent + 1)}`
    }).join('\n')
  }
  if (typeof obj === 'string') return JSON.stringify(obj)
  return String(obj)
}

function yamlToJson(yaml: string): unknown {
  const lines = yaml.split(/\r?\n/)
  const stack: Array<{ indent: number; key: string; value: unknown; isArray: boolean }> = []
  const root: Record<string, unknown> = {}
  let current: Record<string, unknown> = root
  let currentArray: unknown[] | null = null
  let currentArrayIndent = -1

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const indent = line.match(/^ */)![0].length
    const content = line.trim()
    const arrayMatch = content.match(/^-\s*(.*)$/)
    const isArrayItem = !!arrayMatch
    const keyValueMatch = content.match(/^([^:]+):\s*(.*)$/)

    if (isArrayItem) {
      const itemValue = arrayMatch![1]
      if (currentArray === null || indent > currentArrayIndent) {
        currentArray = []
        currentArrayIndent = indent
        if (stack.length > 0) {
          const parent = stack[stack.length - 1]
          parent.value = currentArray
        } else {
          Object.assign(root, { __rootArray__: currentArray })
        }
      }
      if (itemValue === '') {
        currentArray.push({})
        stack.push({ indent, key: '', value: {}, isArray: true })
        current = currentArray[currentArray.length - 1] as Record<string, unknown>
      } else {
        currentArray.push(parseScalar(itemValue))
      }
    } else if (keyValueMatch) {
      const key = keyValueMatch[1].trim().replace(/^['"]|['"]$/g, '')
      const rawValue = keyValueMatch[2].trim()
      if (stack.length > 0 && indent <= stack[stack.length - 1].indent) {
        while (stack.length > 0 && indent <= stack[stack.length - 1].indent) {
          const popped = stack.pop()!
          if (popped.isArray) {
            currentArray = popped.value as unknown[]
            currentArrayIndent = popped.indent
            current = {}
          } else {
            current = stack.length > 0 ? (stack[stack.length - 1].value as Record<string, unknown>) : root
          }
        }
      }
      if (rawValue === '') {
        const child: Record<string, unknown> = {}
        current[key] = child
        stack.push({ indent, key, value: child, isArray: false })
        current = child
      } else {
        current[key] = parseScalar(rawValue)
      }
    }
  }

  if (root.__rootArray__) {
    const arr = root.__rootArray__
    delete (root as Record<string, unknown>).__rootArray__
    return arr
  }
  return root
}

function parseScalar(value: string): unknown {
  if (value === 'null') return null
  if (value === 'true') return true
  if (value === 'false') return false
  if (/^-?\d+$/.test(value)) return parseInt(value, 10)
  if (/^-?\d*\.\d+$/.test(value)) return parseFloat(value)
  if (/^['"]/.test(value) && /['"]$/.test(value)) {
    return value.slice(1, -1).replace(/\\n/g, '\n')
  }
  return value
}

export function JsonToYamlTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-to-yaml', DEFAULTS)

  const convert = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Enter some JSON or YAML first.')
      setResult('')
      return
    }
    try {
      if (settings.direction === 'json-to-yaml') {
        const parsed = JSON.parse(trimmed)
        setResult(jsonToYaml(parsed))
      } else {
        const parsed = yamlToJson(trimmed)
        setResult(JSON.stringify(parsed, null, 2))
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid input format.')
      setResult('')
    }
  }, [input, settings.direction])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const ext = settings.direction === 'json-to-yaml' ? 'yaml' : 'json'
    const blob = new Blob([result], { type: 'text/plain' })
    const name = safeFilename('converted', `converted.${ext}`)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }, [result, settings.direction])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your data never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="direction">Direction</Label>
        <Select value={settings.direction} onValueChange={(v) => set({ direction: v as 'json-to-yaml' | 'yaml-to-json' })}>
          <SelectTrigger id="direction" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Choose direction" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="json-to-yaml">JSON → YAML</SelectItem>
            <SelectItem value="yaml-to-json">YAML → JSON</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="input">Input</Label>
        <Textarea
          id="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={settings.direction === 'json-to-yaml' ? '{"name": "Example", "items": [1, 2, 3]}' : 'name: Example\nitems:\n  - 1\n  - 2\n  - 3'}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={convert} className="min-h-11 flex-1 sm:flex-none">
          Convert
        </Button>
        <TwoStepClear
          question="Clear input and output?"
          onErase={() => { setInput(''); setResult('') }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label>Output</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(result)}>
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-3 font-mono text-sm">
            {result}
          </pre>
          <p className="text-xs text-muted-foreground">
            {formatBytes(new Blob([result]).size)} output
          </p>
        </div>
      )}
    </div>
  )
}