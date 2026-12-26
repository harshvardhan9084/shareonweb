'use client'

// JSON Key Diff — compares two JSON objects and lists added, removed, and changed
// top-level keys. Everything runs locally in the browser with plain JS.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  copyWithFeedback,
  downloadBlob,
  safeFilename,
  PrivacyStrip,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonDiffKeysTool() {
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const settings = useToolSettings('json-diff-keys-settings-v1', { sort: true })

  const parseJson = useCallback((text: string): Record<string, unknown> | null => {
    if (!text.trim()) return null
    try {
      const parsed = JSON.parse(text)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
      return null
    } catch {
      return null
    }
  }, [])

  const result = useMemo(() => {
    const leftObj = parseJson(left)
    const rightObj = parseJson(right)
    if (!leftObj || !rightObj) return null

    const leftKeys = Object.keys(leftObj)
    const rightKeys = Object.keys(rightObj)
    const leftSet = new Set(leftKeys)
    const rightSet = new Set(rightKeys)

    const added = rightKeys.filter((k) => !leftSet.has(k))
    const removed = leftKeys.filter((k) => !rightSet.has(k))
    const changed = leftKeys.filter(
      (k) => leftSet.has(k) && rightSet.has(k) && leftObj[k] !== rightObj[k],
    )

    if (settings.sort) {
      added.sort()
      removed.sort()
      changed.sort()
    }

    return { added, removed, changed }
  }, [left, right, parseJson, settings.sort])

  const handleDownload = useCallback(() => {
    if (!result) return
    const lines = [
      'JSON Key Diff Result',
      '---',
      `Added (${result.added.length}):`,
      ...result.added.map((k) => `  + ${k}`),
      '',
      `Removed (${result.removed.length}):`,
      ...result.removed.map((k) => `  - ${k}`),
      '',
      `Changed (${result.changed.length}):`,
      ...result.changed.map((k) => `  ~ ${k}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' })
    downloadBlob(blob, safeFilename('json-key-diff.txt'))
  }, [result])

  const handleCopy = useCallback(() => {
    if (!result) return
    const text = [
      `Added (${result.added.length}): ${result.added.join(', ')}`,
      `Removed (${result.removed.length}): ${result.removed.join(', ')}`,
      `Changed (${result.changed.length}): ${result.changed.join(', ')}`,
    ].join('\n')
    copyWithFeedback(text)
  }, [result])

  const handleLeftChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLeft(e.target.value)
    if (e.target.value.trim() && !parseJson(e.target.value)) {
      toast.error('Left JSON is invalid.')
    }
  }, [parseJson])

  const handleRightChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setRight(e.target.value)
    if (e.target.value.trim() && !parseJson(e.target.value)) {
      toast.error('Right JSON is invalid.')
    }
  }, [parseJson])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="left-json">First JSON</Label>
          <Textarea
            id="left-json"
            value={left}
            onChange={handleLeftChange}
            placeholder='{"name": "Alice"}'
            className="min-h-40 font-mono text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="right-json">Second JSON</Label>
          <Textarea
            id="right-json"
            value={right}
            onChange={handleRightChange}
            placeholder='{"name": "Bob", "age": 30}'
            className="min-h-40 font-mono text-sm"
          />
        </div>
      </div>

      {result && (
        <div className="space-y-3 rounded-md border p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="min-h-11 px-3 py-1 text-sm">
              Added: {result.added.length}
            </Badge>
            <Badge variant="secondary" className="min-h-11 px-3 py-1 text-sm">
              Removed: {result.removed.length}
            </Badge>
            <Badge variant="secondary" className="min-h-11 px-3 py-1 text-sm">
              Changed: {result.changed.length}
            </Badge>
            <div className="ml-auto flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleCopy}
              >
                <Copy className="mr-2 h-4 w-4" /> Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={handleDownload}
              >
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
            </div>
          </div>
          <Separator />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Added</p>
              {result.added.length === 0 ? (
                <p className="text-sm">None</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {result.added.map((k) => (
                    <li key={k} className="break-all font-mono">+ {k}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Removed</p>
              {result.removed.length === 0 ? (
                <p className="text-sm">None</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {result.removed.map((k) => (
                    <li key={k} className="break-all font-mono">- {k}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Changed</p>
              {result.changed.length === 0 ? (
                <p className="text-sm">None</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {result.changed.map((k) => (
                    <li key={k} className="break-all font-mono">~ {k}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
