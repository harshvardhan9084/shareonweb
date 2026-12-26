'use client'

// JSON Merger — deep-merges two JSON documents on this device.
// Everything runs in the browser; no data is ever sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type MergeStrategy = 'first' | 'second' | 'concat'

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function deepMerge(a: unknown, b: unknown, strategy: MergeStrategy): unknown {
  if (isPlainObject(a) && isPlainObject(b)) {
    const out: Record<string, unknown> = { ...a }
    for (const key of Object.keys(b)) {
      if (key in out) {
        out[key] = deepMerge(out[key], b[key], strategy)
      } else {
        out[key] = b[key]
      }
    }
    return out
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (strategy === 'concat') return [...a, ...b]
    return strategy === 'first' ? a : b
  }
  if (strategy === 'first') return a
  return b
}

function parseJSON(text: string): unknown {
  const trimmed = text.trim()
  if (!trimmed) throw new Error('empty')
  return JSON.parse(trimmed)
}

export function JsonMergeTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [result, setResult] = useState('')
  const settings = useToolSettings('sow-json-merge-settings-v1', { strategy: 'second' as MergeStrategy })

  const run = useCallback(() => {
    try {
      const a = parseJSON(left)
      const b = parseJSON(right)
      const merged = deepMerge(a, b, settings.strategy)
      const out = JSON.stringify(merged, null, 2)
      setResult(out)
    } catch (err) {
      const msg = err instanceof Error && err.message === 'empty' ? 'Paste JSON into both fields first.' : 'Invalid JSON — check both inputs.'
      toast.error(msg)
      setResult('')
    }
  }, [left, right, settings.strategy])

  const handleStrategyChange = useCallback((v: string) => {
    settings.set({ strategy: v as MergeStrategy })
    if (left && right) run()
  }, [settings, left, right, run])

  const canDownload = useMemo(() => result.length > 0, [result])

  const download = useCallback(() => {
    if (!canDownload) return
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, safeFilename('merged.json'))
  }, [result, canDownload])

  const clearAll = useCallback(() => {
    setLeft('')
    setRight('')
    setResult('')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves this device." />

      <div className="space-y-2">
        <Label htmlFor="merge-strategy">Merge strategy</Label>
        <Select value={settings.strategy} onValueChange={handleStrategyChange}>
          <SelectTrigger id="merge-strategy" className="min-h-11 w-full sm:w-72">
            <SelectValue placeholder="Choose strategy" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="second">Second file wins (default)</SelectItem>
            <SelectItem value="first">First file wins</SelectItem>
            <SelectItem value="concat">Concatenate arrays</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="json-left">First JSON</Label>
          <Textarea
            id="json-left"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder='{"name": "Alice"}'
            className="min-h-40 font-mono text-sm"
            spellCheck={false}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="json-right">Second JSON</Label>
          <Textarea
            id="json-right"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder='{"age": 30}'
            className="min-h-40 font-mono text-sm"
            spellCheck={false}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Merge</Button>
        <Button variant="outline" className="min-h-11" onClick={clearAll}>
          <Trash2 className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>

      {result && (
        <div className="space-y-2">
          <Label>Merged result</Label>
          <div className="flex items-start gap-2">
            <pre className="flex-1 overflow-x-auto rounded-md border bg-background p-3 text-sm">{result}</pre>
            <div className="flex flex-col gap-2">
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
                onClick={download}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
