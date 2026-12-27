'use client'

// JSON Path Query — parse JSON with dot/bracket paths, show all matches.
// Everything runs in this tab with plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { copyWithFeedback, PrivacyStrip, downloadBlob } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { path: '' }

function parsePath(path: string): string[] {
  const tokens: string[] = []
  const re = /\['"]([^'"\]+)\]|\[([^\[\]]+)\]|([^\[\].]+)/g
  let m
  while ((m = re.exec(path)) !== null) {
    tokens.push(m[1] || m[2] || m[3])
  }
  return tokens.filter(Boolean)
}

function queryPath(tokens: string[], current: unknown, matches: unknown[]) {
  if (tokens.length === 0) {
    matches.push(current)
    return
  }
  const token = tokens[0]
  const rest = tokens.slice(1)
  if (Array.isArray(current)) {
    if (token === '*') {
      for (const item of current) queryPath(rest, item, matches)
    } else if (/^\d+$/.test(token)) {
      const idx = parseInt(token, 10)
      if (idx < current.length) queryPath(rest, current[idx], matches)
    } else {
      for (const item of current) queryPath(tokens, item, matches)
    }
  } else if (current && typeof current === 'object') {
    if (token === '*') {
      for (const key of Object.keys(current)) queryPath(rest, current[key], matches)
    } else if (Object.prototype.hasOwnProperty.call(current, token)) {
      queryPath(rest, current[token], matches)
    }
  }
}

export function JsonPathQueryTool() {
  const [jsonInput, setJsonInput] = useState('')
  const [settings, set] = useToolSettings('json-path-query', DEFAULTS)
  const [matches, setMatches] = useState<unknown[]>([])

  const parsed = useMemo(() => {
    if (!jsonInput.trim()) return null
    try {
      return JSON.parse(jsonInput)
    } catch {
      return undefined
    }
  }, [jsonInput])

  const run = useCallback(() => {
    if (!jsonInput.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    if (parsed === undefined) {
      toast.error('Invalid JSON.')
      return
    }
    if (!settings.path.trim()) {
      toast.error('Enter a path.')
      return
    }
    const tokens = parsePath(settings.path)
    const found: unknown[] = []
    queryPath(tokens, parsed, found)
    setMatches(found)
    if (found.length === 0) toast.info('No matches found.')
  }, [jsonInput, parsed, settings.path])

  const downloadAll = useCallback(() => {
    if (matches.length === 0) return
    const blob = new Blob([JSON.stringify(matches, null, 2)], { type: 'application/json' })
    downloadBlob(blob, 'path-matches.json')
  }, [matches])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your JSON and paths are processed entirely in this tab." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON</Label>
        <Textarea
          id="json-input"
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder='{"users":[{"name":"Ada"}]}'
          className="min-h-32 font-mono text-sm"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="path-input">Path</Label>
        <Input
          id="path-input"
          value={settings.path}
          onChange={(e) => set({ path: e.target.value })}
          placeholder="users[*].name or users[0]['name']"
          className="min-h-11 font-mono"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11">Query</Button>
        {matches.length > 0 && (
          <Button variant="outline" onClick={downloadAll} className="min-h-11">Download All</Button>
        )}
      </div>
      {matches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge>{matches.length} match{matches.length === 1 ? '' : 'es'}</Badge>
          </div>
          {matches.map((m, i) => (
            <div key={i} className="rounded-md border bg-background p-3">
              <div className="flex items-start gap-2">
                <pre className="flex-1 overflow-x-auto text-sm">{JSON.stringify(m, null, 2)}</pre>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 shrink-0"
                  onClick={() => copyWithFeedback(JSON.stringify(m))}
                >
                  Copy
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
