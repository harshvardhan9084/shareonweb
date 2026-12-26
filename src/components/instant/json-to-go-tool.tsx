'use client'

// JSON to Go — generates Go struct definitions from a JSON sample.
// All parsing and code generation happens in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface FieldInfo {
  type: string
  nested?: Record<string, FieldInfo>
}

function goTypeName(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9]/g, ' ').split(/\s+/).filter(Boolean)
  if (cleaned.length === 0) return 'Item'
  return cleaned.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')
}

function detectType(value: unknown): FieldInfo {
  if (value === null) return { type: 'interface{}' }
  if (Array.isArray(value)) {
    if (value.length === 0) return { type: '[]interface{}' }
    const elem = detectType(value[0])
    return { type: `[]${elem.type}`, nested: elem.nested }
  }
  if (typeof value === 'object') {
    const nested: Record<string, FieldInfo> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      nested[k] = detectType(v)
    }
    return { type: 'struct', nested }
  }
  if (typeof value === 'string') return { type: 'string' }
  if (typeof value === 'boolean') return { type: 'bool' }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { type: 'int' } : { type: 'float64' }
  }
  return { type: 'interface{}' }
}

function generateStructs(prefix: string, fields: Record<string, FieldInfo>): string {
  const lines: string[] = []
  lines.push(`type ${prefix} struct {`)
  for (const [key, info] of Object.entries(fields)) {
    const fieldName = goTypeName(key)
    const tagName = key
    if (info.type === 'struct') {
      lines.push(`  ${fieldName} ${prefix}${fieldName} \`json:"${tagName}"\``)
    } else if (info.type.startsWith('[]') && info.nested) {
      lines.push(`  ${fieldName} []${prefix}${fieldName} \`json:"${tagName}"\``)
    } else {
      lines.push(`  ${fieldName} ${info.type} \`json:"${tagName}"\``)
    }
  }
  lines.push('}')
  for (const [key, info] of Object.entries(fields)) {
    if (info.type === 'struct' && info.nested) {
      lines.push('')
      lines.push(...generateStructs(`${prefix}${goTypeName(key)}`, info.nested))
    } else if (info.type.startsWith('[]') && info.nested) {
      lines.push('')
      lines.push(...generateStructs(`${prefix}${goTypeName(key)}`, info.nested))
    }
  }
  return lines.join('\n')
}

function convertJsonToGo(jsonText: string): string {
  const parsed: unknown = JSON.parse(jsonText)
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Top-level JSON must be an object.')
  }
  const rootFields: Record<string, FieldInfo> = {}
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    rootFields[k] = detectType(v)
  }
  return generateStructs('Root', rootFields)
}

export function JsonToGoTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('json-to-go', { autoRun: true })

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      setOutput('')
      return
    }
    try {
      const result = convertJsonToGo(trimmed)
      setOutput(result)
    } catch {
      toast.error('Invalid JSON — check the syntax.')
      setOutput('')
    }
  }, [input])

  const handleCopy = useCallback(() => {
    if (!output) return
    copyWithFeedback(output)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('json-to-go.go'))
  }, [output])

  const handleClear = useCallback(() => {
    setInput('')
    setOutput('')
  }, [])

  useMemo(() => {
    if (settings.autoRun && input.trim()) {
      try {
        setOutput(convertJsonToGo(input.trim()))
      } catch {
        setOutput('')
      }
    }
  }, [input, settings.autoRun])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="json-input">Paste JSON</Label>
          <Textarea
            id="json-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={'{\n  "name": "Ada",\n  "age": 36,\n  "active": true\n}'}
            className="min-h-44 font-mono text-sm"
            aria-label="JSON input"
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="go-output">Go structs</Label>
            {output && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy} aria-label="Copy Go code">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload} aria-label="Download Go file">
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            )}
          </div>
          <Textarea
            id="go-output"
            value={output}
            readOnly
            placeholder="Generated Go code will appear here…"
            className="min-h-44 font-mono text-sm"
            aria-label="Generated Go code"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          Convert
        </Button>
        <Button variant="outline" onClick={handleClear} className="min-h-11 w-full sm:w-auto">
          <Trash2 className="h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  )
}