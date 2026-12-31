'use client'

// JSON Merger — deep-merges two JSON documents with an override strategy choice.
// Runs entirely in this tab; nothing leaves the device.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, PrivacyStrip, downloadBlob, safeFilename } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { strategy: 'second' }

type Strategy = 'first' | 'second' | 'concat'

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function mergeDeep(a: unknown, b: unknown, strategy: Strategy): unknown {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (strategy === 'concat') return [...a, ...b]
    return strategy === 'first' ? a : b
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const out: Record<string, unknown> = { ...a }
    for (const key of Object.keys(b)) {
      if (key in out) {
        out[key] = mergeDeep(out[key], b[key], strategy)
      } else {
        out[key] = b[key]
      }
    }
    return out
  }
  return strategy === 'first' ? a : b
}

export function JsonMergeTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [result, setResult] = useState('')
  const [settings, set] = useToolSettings('json-merge', DEFAULTS)

  const run = useCallback(() => {
    const l = left.trim()
    const r = right.trim()
    if (!l && !r) {
      toast.error('Paste or type at least one JSON document first.')
      return
    }
    let a: unknown = {}
    let b: unknown = {}
    try {
      if (l) a = JSON.parse(l)
      if (r) b = JSON.parse(r)
    } catch {
      toast.error('One of the documents has invalid JSON. Check both sides.')
      return
    }
    const merged = mergeDeep(a, b, settings.strategy as Strategy)
    setResult(JSON.stringify(merged, null, 2))
  }, [left, right, settings.strategy])

  const onDownload = useCallback(() => {
    if (!result) return
    const blob = new Blob([result], { type: 'application/json' })
    downloadBlob(blob, safeFilename('merged.json', 'merged.json'))
  }, [result])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="strategy">Override strategy</Label>
        <Select value={settings.strategy} onValueChange={(v) => set({ strategy: v })}>
          <SelectTrigger id="strategy" className="min-h-11 w-full sm:w-64">
            <SelectValue placeholder="Pick a strategy" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="second">Second wins (default)</SelectItem>
            <SelectItem value="first">First wins</SelectItem>
            <SelectItem value="concat">Concat arrays</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="left">First JSON</Label>
          <Textarea id="left" value={left} onChange={(e) => setLeft(e.target.value)} placeholder='{"name": "Ada", "tags": ["math"]}' className="min-h-44 font-mono text-sm" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="right">Second JSON</Label>
          <Textarea id="right" value={right} onChange={(e) => setRight(e.target.value)} placeholder='{"name": "Grace", "tags": ["code"]}' className="min-h-44 font-mono text-sm" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Merge</Button>
        {result && (
          <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(result)}>Copy</Button>
        )}
        {result && (
          <Button variant="outline" className="min-h-11" onClick={onDownload}>Download</Button>
        )}
      </div>
      {result && (
        <div className="space-y-2">
          <Label htmlFor="result">Merged result</Label>
          <Textarea id="result" readOnly value={result} className="min-h-44 font-mono text-sm" />
        </div>
      )}
    </div>
  )
}
