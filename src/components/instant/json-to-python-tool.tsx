'use client'

// JSON to Python — Convert JSON into a Python dict literal, completely on-device.
// Uses JSON.parse to validate input and a recursive serializer to emit Python syntax
// with proper indentation. No data leaves this tab.

import { useCallback, useState } from 'react'
import { Braces, Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

function serialize(value: unknown, indent = 0): string {
  const pad = '    '.repeat(indent)
  const innerPad = '    '.repeat(indent + 1)
  const closePad = '    '.repeat(indent)

  if (value === null) return 'None'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 'None'
    return Object.is(value, -0) ? '0' : String(value)
  }
  if (typeof value === 'string') {
    return JSON.stringify(value)
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    if (value.length === 1) return `[${serialize(value[0], indent)}]`
    const items = value.map((item) => `${innerPad}${serialize(item, indent + 1)}`)
    return `[\n${items.join(',\n')}\n${closePad}]`
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    const lines = entries.map(([key, val]) => {
      const keyStr = /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? key : JSON.stringify(key)
      return `${innerPad}${keyStr}: ${serialize(val, indent + 1)}`
    })
    return `{\n${lines.join(',\n')}\n${closePad}}`
  }
  return 'None'
}

export function JsonToPythonTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [hasError, setHasError] = useState(false)
  const settings = useToolSettings('sow-json-to-python-settings-v1', { indent: 4 })

  const convert = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      setResult('')
      setHasError(true)
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed: unknown = JSON.parse(trimmed)
      setResult(serialize(parsed))
      setHasError(false)
    } catch {
      setResult('')
      setHasError(true)
      toast.error('Invalid JSON — check your syntax.')
    }
  }, [input])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'text/x-python;charset=utf-8' })
    downloadBlob(blob, safeFilename('json-to-python.py'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves this device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            if (hasError) setHasError(false)
          }}
          placeholder='{"name": "Ada", "age": 36, "active": true}'
          className="min-h-44 font-mono text-sm"
          spellCheck={false}
        />
      </div>
      <Button onClick={convert} className="min-h-11 w-full sm:w-auto">
        <Braces className="mr-2 h-4 w-4" />
        Convert to Python
      </Button>
      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Python dict literal</Label>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => copyWithFeedback(result)}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
          <pre className="overflow-x-auto rounded-md border bg-background p-3 text-sm">
            <code>{result}</code>
          </pre>
        </div>
      )}
    </div>
  )
}