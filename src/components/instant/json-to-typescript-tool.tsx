'use client'

// JSON to TypeScript — converts a JSON sample into TypeScript interfaces.
// All inference and generation happen locally in the browser.

import { useCallback, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function typeOf(value: unknown): string {
  if (value === null) return 'unknown'
  if (Array.isArray(value)) {
    if (value.length === 0) return 'unknown[]'
    const itemTypes = value.map(typeOf)
    const unique = [...new Set(itemTypes)]
    return unique.length === 1 ? `${unique[0]}[]` : `(${unique.join(' | ')})[]`
  }
  if (typeof value === 'object') return 'object'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  return 'unknown'
}

function toPascal(name: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase()).replace(/^[a-z]/, (c) => c.toUpperCase())
  return cleaned || 'Root'
}

function generateInterfaces(data: unknown, rootName: string, indent = 2): string {
  const interfaces: string[] = []
  const pad = ' '.repeat(indent)
  const usedNames = new Set<string>()

  const uniqueName = (base: string): string => {
    let name = toPascal(base)
    let counter = 2
    while (usedNames.has(name)) {
      name = `${toPascal(base)}${counter}`
      counter++
    }
    usedNames.add(name)
    return name
  }

  const build = (obj: Record<string, unknown>, name: string): string => {
    const finalName = uniqueName(name)
    const lines: string[] = []
    for (const [key, value] of Object.entries(obj)) {
      const propName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key}'`
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        const childName = uniqueName(toPascal(key))
        interfaces.push(build(value as Record<string, unknown>, toPascal(key)))
        lines.push(`${pad}${propName}: ${childName};`)
      } else if (Array.isArray(value) && value.length > 0 && value[0] !== null && typeof value[0] === 'object' && !Array.isArray(value[0])) {
        const childName = uniqueName(toPascal(key))
        interfaces.push(build(value[0] as Record<string, unknown>, toPascal(key)))
        lines.push(`${pad}${propName}: ${childName}[];`)
      } else {
        lines.push(`${pad}${propName}: ${typeOf(value)};`)
      }
    }
    return `export interface ${finalName} {\n${lines.join('\n')}\n}`
  }

  if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
    interfaces.push(build(data as Record<string, unknown>, rootName || 'Root'))
  } else if (Array.isArray(data) && data.length > 0 && data[0] !== null && typeof data[0] === 'object' && !Array.isArray(data[0])) {
    const childName = uniqueName(rootName || 'Root')
    interfaces.push(build(data[0] as Record<string, unknown>, rootName || 'Root'))
    interfaces.unshift(`export type ${childName}List = ${childName}[];`)
  } else {
    interfaces.push(`export type ${rootName || 'Root'} = ${typeOf(data)};`)
  }

  return interfaces.join('\n\n')
}

export function JsonToTypescriptTool() {
  const [value, setValue] = useState('')
  const [rootName, setRootName] = useState('Root')
  const [result, setResult] = useState('')
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('json-to-typescript', { rootName: 'Root' })

  const run = useCallback(() => {
    if (!value.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(value)
      const name = settings.rootName || rootName || 'Root'
      setResult(generateInterfaces(parsed, name))
    } catch {
      toast.error('Invalid JSON — please check your input.')
    }
  }, [value, rootName, settings.rootName])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const filename = safeFilename(`${rootName || 'Root'}.ts`)
    downloadBlob(result, filename, 'text/typescript')
  }, [result, rootName])

  const handleClear = useCallback(() => {
    setValue('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON sample</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder='{"name": "Ada", "age": 36, "tags": ["math", "code"]}'
          className="min-h-36 font-mono text-sm"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="root-name">Root interface name</Label>
          <Input
            id="root-name"
            value={rootName}
            onChange={(e) => setRootName(e.target.value)}
            placeholder="Root"
            className="min-h-11"
          />
        </div>
        <div className="flex items-end gap-2">
          <Button onClick={run} className="min-h-11 flex-1">Generate</Button>
          <Button variant="outline" onClick={handleClear} className="min-h-11" aria-label="Clear input">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Result</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy} className="min-h-11">
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload} className="min-h-11">
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-sm">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}