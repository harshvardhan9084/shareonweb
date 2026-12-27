'use client'

// JSON Key Diff — compares two JSON objects and lists added, removed, and changed keys.
// Everything stays in the browser; no network calls.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DownloadAllButton, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface DiffResult {
  added: string[]
  removed: string[]
  changed: string[]
}

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.keys(obj).flatMap((key) => {
    const path = prefix ? `${prefix}.${key}` : key
    const value = obj[key]
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return [path, ...flattenKeys(value as Record<string, unknown>, path)]
    }
    return [path]
  })
}

function compareObjects(a: Record<string, unknown>, b: Record<string, unknown>): DiffResult {
  const aKeys = new Set(flattenKeys(a))
  const bKeys = new Set(flattenKeys(b))
  const added: string[] = []
  const removed: string[] = []
  const changed: string[] = []

  bKeys.forEach((key) => {
    if (!aKeys.has(key)) {
      added.push(key)
    } else {
      const aVal = key.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], a)
      const bVal = key.split('.').reduce<unknown>((acc, part) => (acc as Record<string, unknown>)?.[part], b)
      if (JSON.stringify(aVal) !== JSON.stringify(bVal)) {
        changed.push(key)
      }
    }
  })

  aKeys.forEach((key) => {
    if (!bKeys.has(key)) {
      removed.push(key)
    }
  })

  return { added, removed, changed }
}

export function JsonDiffKeysTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [result, setResult] = useState<DiffResult | null>(null)
  const [, set] = useToolSettings('json-diff-keys', DEFAULTS)

  const runDiff = useCallback(() => {
    if (!left.trim() || !right.trim()) {
      toast.error('Both JSON inputs are required.')
      return
    }
    try {
      const leftObj = JSON.parse(left)
      const rightObj = JSON.parse(right)
      if (typeof leftObj !== 'object' || leftObj === null || Array.isArray(leftObj) ||
          typeof rightObj !== 'object' || rightObj === null || Array.isArray(rightObj)) {
        toast.error('Both inputs must be JSON objects.')
        return
      }
      setResult(compareObjects(leftObj as Record<string, unknown>, rightObj as Record<string, unknown>))
    } catch {
      toast.error('Invalid JSON in one of the inputs.')
    }
  }, [left, right])

  const formatResult = useCallback(() => {
    if (!result) return ''
    const lines: string[] = []
    if (result.added.length) {
      lines.push('ADDED:')
      result.added.forEach((k) => lines.push(`  + ${k}`))
    }
    if (result.removed.length) {
      lines.push('REMOVED:')
      result.removed.forEach((k) => lines.push(`  - ${k}`))
    }
    if (result.changed.length) {
      lines.push('CHANGED:')
      result.changed.forEach((k) => lines.push(`  ~ ${k}`))
    }
    if (!lines.length) lines.push('No differences found.')
    return lines.join('\n')
  }, [result])

  const downloadFiles = useCallback(() => {
    if (!result) return []
    return [{ name: 'json-diff.txt', blob: new Blob([formatResult()], { type: 'text/plain' }) }]
  }, [result, formatResult])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="left-json">Original JSON</Label>
          <Textarea
            id="left-json"
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            placeholder='{"name": "Alice", "age": 30}'
            className="min-h-40 min-h-11"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="right-json">New JSON</Label>
          <Textarea
            id="right-json"
            value={right}
            onChange={(e) => setRight(e.target.value)}
            placeholder='{"name": "Alice", "age": 31, "city": "NYC"}'
            className="min-h-40 min-h-11"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={runDiff} className="min-h-11">Compare</Button>
        <TwoStepClear
          question="Clear both JSON inputs?"
          onErase={() => { setLeft(''); setRight(''); setResult(null) }}
        />
      </div>
      {result && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-border p-3">
              <p className="text-sm font-medium text-green-600">Added ({result.added.length})</p>
              {result.added.length ? (
                <ul className="mt-2 space-y-1">
                  {result.added.map((k) => (
                    <li key={k} className="text-xs break-all">+ {k}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">None</p>
              )}
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-sm font-medium text-red-600">Removed ({result.removed.length})</p>
              {result.removed.length ? (
                <ul className="mt-2 space-y-1">
                  {result.removed.map((k) => (
                    <li key={k} className="text-xs break-all">- {k}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">None</p>
              )}
            </div>
            <div className="rounded-md border border-border p-3">
              <p className="text-sm font-medium text-amber-600">Changed ({result.changed.length})</p>
              {result.changed.length ? (
                <ul className="mt-2 space-y-1">
                  {result.changed.map((k) => (
                    <li key={k} className="text-xs break-all">~ {k}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted-foreground">None</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(formatResult())}>
              Copy summary
            </Button>
            <DownloadAllButton files={downloadFiles()} archiveName="json-diff.zip" />
          </div>
        </div>
      )}
    </div>
  )
}
