'use client'

// TOML Converter — converts between TOML, JSON, and YAML entirely in the browser.
// Parsing and stringifying are implemented with plain JS (no external libs).

import { useCallback, useMemo, useState } from 'react'
import { ArrowRightLeft, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type Format = 'toml' | 'json' | 'yaml'

function detectFormat(text: string): Format {
  const t = text.trim()
  if (!t) return 'json'
  if (t.startsWith('{') || t.startsWith('[')) return 'json'
  if (/^[a-zA-Z0-9_\-]+\s*[:=]/m.test(t)) {
    return /^[a-zA-Z0-9_\-]+\s*=\s/m.test(t) ? 'toml' : 'yaml'
  }
  if (t.includes('\n') && /^[a-zA-Z0-9_\-]+\s*:/m.test(t)) return 'yaml'
  return 'toml'
}

function parseToml(src: string): unknown {
  const lines = src.split(/\r?\n/)
  const root: Record<string, unknown> = {}
  let current = root
  const stack: Record<string, unknown>[] = [root]
  let inArray = false
  let arrayKey = ''
  let arrayItems: unknown[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line || line.startsWith('#') || line.startsWith('//')) continue
    if (line.startsWith('[[') && line.endsWith(']]')) {
      const key = line.slice(2, -2).trim()
      const parts = key.split('.')
      let obj: Record<string, unknown> = root
      for (let j = 0; j < parts.length - 1; j++) {
        const p = parts[j]
        if (typeof obj[p] !== 'object' || obj[p] === null) obj[p] = {}
        obj = obj[p] as Record<string, unknown>
      }
      const last = parts[parts.length - 1]
      if (!Array.isArray(obj[last])) obj[last] = []
      const arr = obj[last] as unknown[]
      const item: Record<string, unknown> = {}
      arr.push(item)
      current = item
      stack.push(current)
      inArray = false
      continue
    }
    if (line.startsWith('[') && line.endsWith(']')) {
      const key = line.slice(1, -1).trim()
      const parts = key.split('.')
      let obj: Record<string, unknown> = root
      for (const p of parts) {
        if (typeof obj[p] !== 'object' || obj[p] === null) obj[p] = {}
        obj = obj[p] as Record<string, unknown>
      }
      current = obj
      stack.push(current)
      inArray = false
      continue
    }
    const eqIdx = line.indexOf('=')
    if (eqIdx < 0) throw new Error('Invalid TOML line')
    const key = line.slice(0, eqIdx).trim().replace(/"/g, '')
    let valStr = line.slice(eqIdx + 1).trim()
    if (valStr.startsWith('[') && valStr.endsWith(']')) {
      inArray = true
      arrayKey = key
      arrayItems = []
      valStr = valStr.slice(1, -1).trim()
    } else if (inArray) {
      arrayItems.push(parseTomlValue(valStr))
      if (valStr.endsWith(']')) {
        current[arrayKey] = arrayItems
        inArray = false
      }
      continue
    } else {
      current[key] = parseTomlValue(valStr)
    }
  }
  return root
}

function parseTomlValue(v: string): unknown {
  const s = v.trim()
  if (s.length === 0) return s
  if (s.startsWith('"') && s.endsWith('"')) return s.slice(1, -1)
  if (s === 'true') return true
  if (s === 'false') return false
  if (s === 'null') return null
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1).trim()
    if (!inner) return []
    return inner.split(',').map((x) => parseTomlValue(x.trim()))
  }
  const num = Number(s)
  if (!Number.isNaN(num) && s !== '') return num
  return s
}

function stringifyToml(value: unknown, prefix = ''): string {
  const lines: string[] = []
  const obj = value as Record<string, unknown>
  if (Array.isArray(value)) {
    if (prefix) {
      lines.push(`${prefix} = [${value.map((x) => JSON.stringify(x)).join(', ')}]`)
    }
    return lines.join('\n')
  }
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
      lines.push(`[${fullKey}]`)
      lines.push(stringifyToml(v, fullKey))
    } else if (Array.isArray(v) && v.some((x) => typeof x === 'object' && x !== null)) {
      for (const item of v as Record<string, unknown>[]) {
        lines.push(`[[${fullKey}]]`)
        lines.push(stringifyToml(item, fullKey))
      }
    } else {
      lines.push(`${fullKey} = ${formatTomlValue(v)}`)
    }
  }
  return lines.join('\n')
}

function formatTomlValue(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v)
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (v === null) return 'null'
  if (Array.isArray(v)) return `[${v.map(formatTomlValue).join(', ')}]`
  return JSON.stringify(v)
}

function parseYaml(src: string): unknown {
  const lines = src.split(/\r?\n/)
  const root: Record<string, unknown> = {}
  const stack: { indent: number; obj: Record<string, unknown> }[] = [{ indent: -1, obj: root }]

  for (const raw of lines) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue
    const indent = raw.match(/^\s*/)?.[0].length ?? 0
    const line = raw.trim()
    const colonIdx = line.indexOf(':')
    if (colonIdx < 0) throw new Error('Invalid YAML line')
    const key = line.slice(0, colonIdx).trim()
    const val = line.slice(colonIdx + 1).trim()
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop()
    }
    const parent = stack[stack.length - 1].obj
    if (val === '') {
      const child: Record<string, unknown> = {}
      parent[key] = child
      stack.push({ indent, obj: child })
    } else {
      parent[key] = parseYamlValue(val)
    }
  }
  return root
}

function parseYamlValue(v: string): unknown {
  const s = v.trim()
  if (s === 'true') return true
  if (s === 'false') return false
  if (s === 'null' || s === '~') return null
  if (s.startsWith('"') && s.endsWith('"')) return s.slice(1, -1)
  if (s.startsWith('[') && s.endsWith(']')) {
    return s.slice(1, -1).split(',').map((x) => parseYamlValue(x.trim()))
  }
  const num = Number(s)
  if (!Number.isNaN(num) && s !== '') return num
  return s
}

function stringifyYaml(value: unknown, indent = 0): string {
  const pad = ' '.repeat(indent)
  const lines: string[] = []
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'object' && item !== null) {
        lines.push(`${pad}-`)
        lines.push(stringifyYaml(item, indent + 2))
      } else {
        lines.push(`${pad}- ${formatYamlValue(item)}`)
      }
    }
    return lines.join('\n')
  }
  const obj = value as Record<string, unknown>
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'object' && v !== null) {
      lines.push(`${pad}${k}:`)
      lines.push(stringifyYaml(v, indent + 2))
    } else {
      lines.push(`${pad}${k}: ${formatYamlValue(v)}`)
    }
  }
  return lines.join('\n')
}

function formatYamlValue(v: unknown): string {
  if (typeof v === 'string') {
    if (v === '' || v.includes(': ') || v.includes(' #') || v.startsWith('- ')) {
      return JSON.stringify(v)
    }
    return v
  }
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (v === null) return 'null'
  if (Array.isArray(v)) return JSON.stringify(v)
  return JSON.stringify(v)
}

function convert(input: string, target: Format, source: Format): string {
  let data: unknown
  try {
    if (source === 'json') {
      data = JSON.parse(input)
    } else if (source === 'toml') {
      data = parseToml(input)
    } else {
      data = parseYaml(input)
    }
  } catch {
    throw new Error(`Invalid ${source.toUpperCase()} input`)
  }
  if (target === 'json') return JSON.stringify(data, null, 2)
  if (target === 'toml') return stringifyToml(data)
  return stringifyYaml(data)
}

export function TomlConverterTool() {
  const [value, setValue] = useState('')
  const [target, setTarget] = useState<Format>('json')
  const [source, setSource] = useState<Format | 'auto'>('auto')
  const [settings, setSettings] = useToolSettings('toml-converter', { autoDetect: true })

  const detected = useMemo(() => (value.trim() ? detectFormat(value) : 'json'), [value])
  const result = useMemo(() => {
    if (!value.trim()) return ''
    const src = settings.autoDetect || source === 'auto' ? detected : source
    try {
      return convert(value, target, src)
    } catch {
      return ''
    }
  }, [value, target, source, detected, settings.autoDetect])

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste or type some config first.')
      return
    }
    const src = settings.autoDetect || source === 'auto' ? detected : source
    try {
      const out = convert(value, target, src)
      setResultPreview(out)
      toast.success('Converted successfully.')
    } catch {
      toast.error(`Invalid ${src.toUpperCase()} input.`)
    }
  }, [value, target, source, detected, settings.autoDetect])

  const [resultPreview, setResultPreview] = useState('')
  const displayed = resultPreview || result

  const download = useCallback(() => {
    if (!displayed) return
    const ext = target === 'json' ? 'json' : target === 'toml' ? 'toml' : 'yaml'
    downloadBlob(new Blob([displayed], { type: 'text/plain' }), safeFilename(`config.${ext}`))
  }, [displayed, target])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your config never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="toml-input">Your config</Label>
        <textarea
          id="toml-input"
          className="min-h-44 w-full rounded-md border bg-background p-3 font-mono text-sm"
          placeholder="Paste TOML, JSON, or YAML here..."
          value={value}
          onChange={(e) => { setValue(e.target.value); setResultPreview('') }}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="source-format">Source format</Label>
          <Select value={source} onValueChange={(v) => setSource(v as Format | 'auto')}>
            <SelectTrigger id="source-format" className="min-h-11 w-full sm:w-40">
              <SelectValue placeholder="Auto-detect" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto-detect</SelectItem>
              <SelectItem value="toml">TOML</SelectItem>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="yaml">YAML</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="target-format">Target format</Label>
          <Select value={target} onValueChange={(v) => setTarget(v as Format)}>
            <SelectTrigger id="target-format" className="min-h-11 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="toml">TOML</SelectItem>
              <SelectItem value="yaml">YAML</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          <ArrowRightLeft className="mr-2 h-4 w-4" />
          Convert
        </Button>
      </div>
      {displayed && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Output</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(displayed)}>
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-72 overflow-auto rounded-md border bg-background p-3 font-mono text-sm">
            {displayed}
          </pre>
        </div>
      )}
    </div>
  )
}
