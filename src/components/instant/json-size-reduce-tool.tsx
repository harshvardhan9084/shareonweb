'use client'

// JSON Slimmer — removes empty fields and prunes arrays to shrink payloads.
// All processing happens in this tab via the JSON.parse and JSON.stringify APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { copyWithFeedback, PrivacyStrip, formatBytes } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { TwoStepClear } from '@/components/instant/two-step-clear'

const DEFAULTS = { pruneArrays: false, maxArrayLength: 10 }

function cleanValue(value: unknown, maxArrayLength: number): unknown {
  if (value === null || value === undefined || value === '') return undefined
  if (Array.isArray(value)) {
    const cleaned = value
      .filter(item => {
        const result = cleanValue(item, maxArrayLength)
        return result !== undefined
      })
      .map(item => cleanValue(item, maxArrayLength))
    return cleaned.length === 0 ? undefined : cleaned
  }
  if (typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value)) {
      const cleaned = cleanValue(val, maxArrayLength)
      if (cleaned !== undefined) result[key] = cleaned
    }
    return Object.keys(result).length === 0 ? undefined : result
  }
  return value
}

export function JsonSizeReduceTool() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState('')
  const [originalSize, setOriginalSize] = useState(0)
  const [newSize, setNewSize] = useState(0)
  const [removedCount, setRemovedCount] = useState(0)
  const [settings, set] = useToolSettings('json-size-reduce', DEFAULTS)

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(input)
    } catch {
      toast.error('Invalid JSON — please check the syntax.')
      return
    }
    const cleaned = cleanValue(parsed, settings.maxArrayLength)
    const output = JSON.stringify(cleaned)
    setResult(output)
    setOriginalSize(input.length)
    setNewSize(output.length)
    let removed = 0
    const countRemoved = (original: unknown, slimmed: unknown) => {
      if (Array.isArray(original) && Array.isArray(slimmed)) {
        removed += Math.max(0, original.length - slimmed.length)
        original.forEach((item, i) => countRemoved(item, slimmed[i]))
      } else if (typeof original === 'object' && original !== null && typeof slimmed === 'object' && slimmed !== null) {
        const o = original as Record<string, unknown>
        const s = slimmed as Record<string, unknown>
        for (const key of Object.keys(o)) {
          if (!(key in s)) removed += 1
          else countRemoved(o[key], s[key])
        }
      }
    }
    countRemoved(parsed, cleaned)
    setRemovedCount(removed)
    if (output.length >= input.length) {
      toast.info('No removable empty fields found.')
    } else {
      toast.success(`Slimmed by ${formatBytes(input.length - output.length)}`)
    }
  }, [input, settings.maxArrayLength])

  const downloadBlob = useCallback(() => {
    const blob = new Blob([result], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'slimmed.json'
    a.click()
    URL.revokeObjectURL(url)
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
          placeholder='{"name":"A","empty":"","tags":["x","",null]}'
          className="min-h-[180px] font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3">
          <Switch
            id="prune-arrays"
            checked={settings.pruneArrays}
            onCheckedChange={(v) => set({ pruneArrays: v })}
          />
          <Label htmlFor="prune-arrays">Prune arrays</Label>
        </div>
        {settings.pruneArrays && (
          <div className="flex items-center gap-2">
            <Label htmlFor="max-length">Max array length</Label>
            <Input
              id="max-length"
              type="number"
              min={1}
              value={settings.maxArrayLength}
              onChange={(e) => set({ maxArrayLength: Math.max(1, Number(e.target.value)) })}
              className="w-24 min-h-11"
            />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">Slim JSON</Button>
        <TwoStepClear
          question="Clear input and result?"
          onErase={() => { setInput(''); setResult(''); setOriginalSize(0); setNewSize(0); setRemovedCount(0) }}
        />
      </div>
      {result && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 text-sm text-muted-foreground sm:grid-cols-3">
            <div className="rounded-md border bg-background p-3">Original: {formatBytes(originalSize)}</div>
            <div className="rounded-md border bg-background p-3">Slimmed: {formatBytes(newSize)}</div>
            <div className="rounded-md border bg-background p-3">Removed: {removedCount} field(s)</div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="min-h-11 flex-1" onClick={() => copyWithFeedback(result)}>Copy</Button>
            <Button variant="outline" className="min-h-11 flex-1" onClick={downloadBlob}>Download .json</Button>
          </div>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-xs">{result}</pre>
        </div>
      )}
    </div>
  )
}