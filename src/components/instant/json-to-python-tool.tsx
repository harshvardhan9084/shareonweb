'use client'

// JSON to Python — converts JSON input into a Python dict literal.
// All parsing and formatting happens in the browser via JSON.parse and
// a recursive formatter. No data leaves this device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { indent: 2 }

function pythonLiteral(value: unknown, indent: number, depth: number): string {
  const pad = ' '.repeat(indent * depth)
  const childPad = ' '.repeat(indent * (depth + 1))

  if (value === null) return 'None'
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'None'
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}'`

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const items = value.map((item) => pythonLiteral(item, indent, depth + 1))
    if (items.join(', ').length <= 60 && depth < 2) {
      return `[${items.join(', ')}]`
    }
    return `[\n${items.map((item) => `${childPad}${item}`).join(',\n')}\n${pad}]`
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    const items = entries.map(([key, val]) => `${pythonLiteral(key, indent, 0)}: ${pythonLiteral(val, indent, depth + 1)}`)
    if (items.join(', ').length <= 60 && depth < 2) {
      return `{${items.join(', ')}}`
    }
    return `{\n${items.map((item) => `${childPad}${item}`).join(',\n')}\n${pad}}`
  }

  return 'None'
}

export function JsonToPythonTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-to-python', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(trimmed)
      const out = pythonLiteral(parsed, settings.indent, 0)
      setResult(out)
      toast.success('Converted to Python.')
    } catch {
      toast.error('Invalid JSON — check the syntax.')
      setResult('')
    }
  }, [input, settings.indent])

  const handleCopy = useCallback(() => {
    if (!result) return
    copyWithFeedback(result)
  }, [result])

  const handleDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result + '\n'], { type: 'text/x-python' })
    downloadBlob(blob, 'converted.py')
  }, [result])

  const handleClear = useCallback(() => {
    setInput('')
    setResult('')
  }, [])

  const charCount = useMemo(() => input.length, [input])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves this device." />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="json-input">JSON input</Label>
          <TwoStepClear question="Clear JSON input?" onErase={handleClear} />
        </div>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{"name": "Ada", "age": 36, "active": true}'
          className="min-h-40 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">{charCount} characters</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Convert</Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Python dict literal</Label>
          <div className="rounded-md border bg-background p-3">
            <pre className="max-h-80 overflow-auto font-mono text-sm whitespace-pre-wrap break-words">{result}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleCopy} className="min-h-11 flex-1 sm:flex-none">Copy</Button>
            <Button variant="outline" onClick={handleDownload} className="min-h-11 flex-1 sm:flex-none">Download .py</Button>
          </div>
        </div>
      )}
    </div>
  )
}