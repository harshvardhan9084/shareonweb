'use client'

// JSON Flattener — flatten nested JSON into dotted-key rows, or rebuild
// nested JSON from dotted keys. All processing happens in this tab.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, PrivacyStrip, DownloadAllButton } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { mode: 'flatten' }

function flatten(obj: unknown, prefix = '', out: Record<string, string> = {}): Record<string, string> {
  if (obj === null || typeof obj !== 'object') {
    out[prefix || 'root'] = String(obj)
    return out
  }
  if (Array.isArray(obj)) {
    obj.forEach((item, i) => flatten(item, prefix ? `${prefix}.${i}` : String(i), out))
  } else {
    Object.entries(obj).forEach(([key, value]) => flatten(value, prefix ? `${prefix}.${key}` : key, out))
  }
  return out
}

function unflatten(flat: Record<string, string>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.')
    let current = result
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]
      if (!(part in current)) current[part] = {}
      current = current[part] as Record<string, unknown>
    }
    const last = parts[parts.length - 1]
    let parsed: unknown = value
    try { parsed = JSON.parse(value) } catch { /* keep string */ }
    current[last] = parsed
  }
  return result
}

export function JsonFlattenTool() {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState('')
  const [settings, set] = useToolSettings('json-flatten', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(trimmed)
      if (settings.mode === 'flatten') {
        const flat = flatten(parsed)
        setOutput(JSON.stringify(flat, null, 2))
      } else {
        const flat = parsed as Record<string, string>
        if (typeof flat !== 'object' || flat === null || Array.isArray(flat)) {
          throw new Error('Expected an object of dotted-key strings.')
        }
        const nested = unflatten(flat)
        setOutput(JSON.stringify(nested, null, 2))
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid JSON input.')
      setOutput('')
    }
  }, [input, settings.mode])

  const downloadEntries = output
    ? [{ name: settings.mode === 'flatten' ? 'flattened.json' : 'nested.json', blob: new Blob([output], { type: 'application/json' }) }]
    : []

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{"user": {"name": "Ada", "tags": ["math", "code"]}}'
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="mode-select">Mode</Label>
          <Select value={settings.mode} onValueChange={(v) => set({ mode: v })}>
            <SelectTrigger id="mode-select" className="min-h-11 w-full sm:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="flatten">Flatten</SelectItem>
              <SelectItem value="unflatten">Unflatten</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Run</Button>
      </div>
      {output && (
        <div className="space-y-2">
          <Label htmlFor="json-output">Result</Label>
          <Textarea
            id="json-output"
            readOnly
            value={output}
            className="min-h-40 font-mono text-sm"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(output)}>Copy</Button>
            <DownloadAllButton files={downloadEntries} archiveName="result.json" />
          </div>
        </div>
      )}
    </div>
  )
}