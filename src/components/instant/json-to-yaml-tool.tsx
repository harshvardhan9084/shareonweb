'use client'

// JSON to YAML — converts JSON documents into clean YAML and back.
// All parsing and formatting happens in this tab; nothing is sent to a server.

import { useCallback, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonToYamlTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, setSettings] = useToolSettings('json-to-yaml', { direction: 'json-to-yaml' })

  const direction = settings.direction

  const convert = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSON or YAML first.')
      return
    }

    try {
      if (direction === 'json-to-yaml') {
        const parsed = JSON.parse(trimmed)
        setOutput(jsonToYaml(parsed, 0))
      } else {
        const parsed = yamlToJson(trimmed)
        setOutput(JSON.stringify(parsed, null, 2))
      }
    } catch {
      toast.error(direction === 'json-to-yaml' ? 'Invalid JSON input.' : 'Invalid YAML input.')
    }
  }, [input, direction])

  const handleDownload = useCallback(() => {
    if (!output) return
    const ext = direction === 'json-to-yaml' ? 'yaml' : 'json'
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename(`converted.${ext}`))
  }, [output, direction])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="direction">Direction</Label>
        <Select
          value={direction}
          onValueChange={(v) => setSettings({ ...settings, direction: v })}
        >
          <SelectTrigger id="direction" className="min-h-11">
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
          placeholder={direction === 'json-to-yaml' ? '{"name": "Ada", "age": 36}' : 'name: Ada\nage: 36'}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={convert} className="min-h-11 flex-1">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Convert
        </Button>
        <Button variant="outline" onClick={handleDownload} disabled={!output} className="min-h-11">
          <Download className="mr-2 h-4 w-4" />
          Download
        </Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="output">Output</Label>
          <div className="relative">
            <Textarea
              id="output"
              value={output}
              readOnly
              className="min-h-40 pr-12 font-mono text-sm"
            />
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-2 top-2 min-h-11"
              onClick={() => copyWithFeedback(output)}
            >
              <Copy className="h-4 w-4" />
              <span className="sr-only">Copy output</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function jsonToYaml(value: unknown, indent: number): string {
  const pad = ' '.repeat(indent)
  if (value === null) return 'null'
  if (typeof value === 'string') {
    if (/[:#\[\]{},&*!|>'"]|^\s|\s$/.test(value) || value === '') {
      return JSON.stringify(value)
    }
    return value
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value
      .map((item) => `${pad}- ${jsonToYaml(item, indent + 2).replace(/\n/g, `\n${pad}  `)}`)
      .join('\n')
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    return entries
      .map(([key, val]) => {
        const keyStr = /[:#\[\]{},&*!|>'"]|^\s|\s$/.test(key) ? JSON.stringify(key) : key
        if (typeof val === 'object' && val !== null) {
          return `${pad}${keyStr}:\n${jsonToYaml(val, indent + 2)}`
        }
        return `${pad}${keyStr}: ${jsonToYaml(val, indent + 2)}`
      })
      .join('\n')
  }
  return String(value)
}

function yamlToJson(text: string): unknown {
  const lines = text.split(/\r?\n/)
  const root: unknown[] = []
  const stack: { indent: number; parent: Record<string, unknown> | unknown[] }[] = [
    { indent: -1, parent: root },
  ]

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const indent = line.match(/^ */)![0].length
    const content = line.trim()

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop()
    }

    const parent = stack[stack.length - 1].parent

    if (content.startsWith('- ')) {
      const arr = parent as unknown[]
      const val = parseScalar(content.slice(2))
      arr.push(val)
      if (typeof val === 'object' && val !== null) {
        stack.push({ indent, parent: val as Record<string, unknown> | unknown[] })
      }
    } else {
      const colonIdx = content.indexOf(':')
      if (colonIdx === -1) {
        throw new Error('Invalid YAML line')
      }
      const key = content.slice(0, colonIdx).replace(/^['"]|['"]$/g, '')
      const rest = content.slice(colonIdx + 1).trim()
      const obj = parent as Record<string, unknown>

      if (rest === '') {
        const child: Record<string, unknown> = {}
        obj[key] = child
        stack.push({ indent, parent: child })
      } else {
        obj[key] = parseScalar(rest)
      }
    }
  }

  return root[0] ?? null
}

function parseScalar(value: string): unknown {
  const trimmed = value.trim()
  if (trimmed === 'null') return null
  if (trimmed === 'true') return true
  if (trimmed === 'false') return false
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed)
  if (/^-?\d+\.\d+$/.test(trimmed)) return Number(trimmed)
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed)
    } catch {
      return trimmed.slice(1, -1)
    }
  }
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed)
    } catch {
      return trimmed
    }
  }
  return trimmed
}
