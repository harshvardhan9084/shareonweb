'use client'

// JSON to PHP — Converts JSON into PHP array syntax entirely in the browser.
// It parses the input, walks the structure, and emits PHP short array syntax.

import { useCallback, useMemo, useState } from 'react'
import { Braces, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function phpEncode(value: unknown, indent: number, depth: number): string {
  const pad = ' '.repeat(indent * depth)
  const padInner = ' '.repeat(indent * (depth + 1))
  if (value === null) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null'
  if (typeof value === 'string') {
    return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const items = value.map((item) => `${padInner}${phpEncode(item, indent, depth + 1)}`)
    return `[\n${items.join(',\n')}\n${pad}]`
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '[]'
    const items = entries.map(([key, val]) => {
      const k = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key) ? key : `'${key.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
      return `${padInner}${k} => ${phpEncode(val, indent, depth + 1)}`
    })
    return `[\n${items.join(',\n')}\n${pad}]`
  }
  return 'null'
}

export function JsonToPhpArrayTool() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState('4')
  const [settings, setSettings] = useToolSettings('json-to-php-array', { indent: '4' })

  const result = useMemo(() => {
    const trimmed = input.trim()
    if (!trimmed) return ''
    try {
      const parsed = JSON.parse(trimmed)
      const indentNum = settings.indent === 'tab' ? 1 : parseInt(settings.indent, 10) || 4
      return `<?php\n\n$data = ${phpEncode(parsed, indentNum, 0)};\n`
    } catch {
      return ''
    }
  }, [input, settings.indent])

  const handleConvert = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      JSON.parse(trimmed)
      if (!result) toast.error('Could not convert that JSON.')
    } catch {
      toast.error('That is not valid JSON.')
    }
  }, [input, result])

  const handleCopy = useCallback(() => {
    if (!result) {
      toast.error('Nothing to copy yet.')
      return
    }
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('data.php'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={'{\n  "name": "Ada",\n  "age": 36,\n  "tags": ["math", "code"]\n}'}
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="indent-select">Indentation</Label>
        <Select value={settings.indent} onValueChange={(v) => setSettings(v)}>
          <option value="2">2 spaces</option>
          <option value="4">4 spaces</option>
          <option value="tab">Tab</option>
        </Select>
      </div>
      <Button onClick={handleConvert} className="min-h-11 w-full sm:w-auto">
        <Braces className="mr-2 h-4 w-4" />
        Convert
      </Button>
      {result && (
        <div className="space-y-2">
          <Label>PHP array output</Label>
          <pre className="max-h-80 overflow-auto rounded-md border bg-background p-3 font-mono text-sm whitespace-pre-wrap break-words">
            {result}
          </pre>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy}>
              <Copy className="mr-2 h-4 w-4" />
              Copy
            </Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              Download .php
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
