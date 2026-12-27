'use client'

// JSON to PHP — Converts JSON into PHP array syntax with live output,
// copy/download options. All parsing and generation happen in this tab.

import { useCallback, useMemo } from 'react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { indent: '4' }

function jsonToPhp(value: string, indent: string): string {
  const indentUnit = indent === '2' ? '  ' : '    '
  const lines: string[] = []

  const stringify = (val: unknown, depth: number): string => {
    const pad = indentUnit.repeat(depth)
    if (val === null) return 'null'
    if (typeof val === 'string') return `'${val.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
    if (typeof val === 'boolean') return val ? 'true' : 'false'
    if (typeof val === 'number') return String(val)
    if (Array.isArray(val)) {
      if (val.length === 0) return '[]'
      const inner = val.map((item) => pad + indentUnit + stringify(item, depth + 1)).join(',\n')
      return `[\n${inner}\n${pad}]`
    }
    if (typeof val === 'object') {
      const keys = Object.keys(val)
      if (keys.length === 0) return '[]'
      const inner = keys
        .map((key) => {
          const safeKey = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key) ? key : `'${key.replace(/'/g, "\\'")}'`
          return `${pad}${indentUnit}${safeKey} => ${stringify(val[key], depth + 1)}`
        })
        .join(',\n')
      return `[\n${inner}\n${pad}]`
    }
    return 'null'
  }

  const parsed = JSON.parse(value)
  if (parsed === null || parsed === undefined) return 'null'
  lines.push('<?php')
  lines.push('$data = ' + stringify(parsed, 0) + ';')
  lines.push('?>')
  return lines.join('\n')
}

export function JsonToPhpArrayTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('json-to-php-array', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Enter some JSON first.')
      setOutput('')
      return
    }
    try {
      const result = jsonToPhp(input, settings.indent)
      setOutput(result)
    } catch {
      toast.error('Invalid JSON — check the syntax.')
      setOutput('')
    }
  }, [input, settings.indent])

  const canDownload = useMemo(() => output.length > 0, [output])

  const download = useCallback(() => {
    if (!canDownload) return
    const blob = new Blob([output], { type: 'text/plain' })
    downloadBlob(blob, 'data.php')
  }, [output, canDownload])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your JSON stays in this tab and is never sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{"name": "Ada", "age": 36, "tags": ["math", "code"]}'
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="indent-select">Indentation</Label>
        <Select value={settings.indent} onValueChange={(v) => set({ indent: v })}>
          <SelectTrigger id="indent-select" className="min-h-11 w-full sm:w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2 spaces</SelectItem>
            <SelectItem value="4">4 spaces</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button onClick={run} className="min-h-11 w-full sm:w-auto">
        Convert
      </Button>
      {output && (
        <div className="space-y-3">
          <Label htmlFor="php-output">PHP array output</Label>
          <pre
            id="php-output"
            className="max-h-80 overflow-auto rounded-md border bg-background p-4 font-mono text-sm"
          >
            {output}
          </pre>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => copyWithFeedback(output)}
            >
              Copy
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={download}
            >
              Download .php
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
