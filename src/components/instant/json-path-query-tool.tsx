'use client'

// JSON Path Query — query JSON with dot/bracket paths, see all matches.
// All parsing and matching happens locally in this tab; nothing is uploaded.

import { useCallback, useMemo, useState } from 'react'
import { Check, Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

export function JsonPathQueryTool() {
  const [jsonText, setJsonText] = useState('')
  const [path, setPath] = useState('')
  const [results, setResults] = useState<{ path: string; value: string }[]>([])
  const [copied, setCopied] = useState(false)
  const [settings, setSettings] = useToolSettings('json-path-query', { limit: 100 })

  const parseAndQuery = useCallback(() => {
    if (!jsonText.trim()) {
      setResults([])
      toast.error('Paste some JSON first.')
      return
    }
    if (!path.trim()) {
      setResults([])
      toast.error('Type a path like user.name or items[*].id.')
      return
    }

    let data: unknown
    try {
      data = JSON.parse(jsonText)
    } catch {
      toast.error('Invalid JSON — check the input.')
      setResults([])
      return
    }

    const tokens = path
      .replace(/\s+/g, '')
      .match(/(\w+|\*|\[\d+\]|\[\*\])/g) ?? []
    if (tokens.length === 0) {
      setResults([])
      toast.error('Path contains no valid tokens.')
      return
    }

    const found: { path: string; value: string }[] = []

    const walk = (node: unknown, currentPath: string, index: number) => {
      if (index >= tokens.length) {
        let value: string
        if (node === null) value = 'null'
        else if (node === undefined) value = 'undefined'
        else if (typeof node === 'string') value = node
        else if (typeof node === 'number' || typeof node === 'boolean') value = String(node)
        else value = JSON.stringify(node, null, 2)
        found.push({ path: currentPath || '$', value })
        return
      }

      const token = tokens[index]
      if (token === '*') {
        if (Array.isArray(node)) {
          for (let i = 0; i < node.length; i++) {
            walk(node[i], `${currentPath}[${i}]`, index + 1)
          }
        } else if (node && typeof node === 'object') {
          for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
            walk(v, currentPath ? `${currentPath}.${k}` : k, index + 1)
          }
        }
        return
      }

      if (/^\[\d+\]$/.test(token)) {
        const idx = parseInt(token.slice(1, -1), 10)
        if (Array.isArray(node) && idx >= 0 && idx < node.length) {
          walk(node[idx], `${currentPath}[${idx}]`, index + 1)
        }
        return
      }

      if (/^\[\*\]$/.test(token)) {
        if (Array.isArray(node)) {
          for (let i = 0; i < node.length; i++) {
            walk(node[i], `${currentPath}[${i}]`, index + 1)
          }
        }
        return
      }

      if (node && typeof node === 'object' && !Array.isArray(node) && Object.prototype.hasOwnProperty.call(node, token)) {
        const next = (node as Record<string, unknown>)[token]
        walk(next, currentPath ? `${currentPath}.${token}` : token, index + 1)
      }
    }

    walk(data, '$', 0)
    const limited = found.slice(0, settings.limit)
    setResults(limited)
    if (limited.length === 0) toast.error('No matches found for that path.')
    else if (found.length > limited.length) toast.info(`Showing first ${limited.length} of ${found.length} matches.`)
  }, [jsonText, path, settings.limit])

  const resultText = useMemo(
    () => results.map((r) => `${r.path} → ${r.value}`).join('\n'),
    [results],
  )

  const clearAll = useCallback(() => {
    setJsonText('')
    setPath('')
    setResults([])
    setCopied(false)
  }, [])

  const handleCopy = useCallback(async () => {
    if (!resultText) return
    await copyWithFeedback(resultText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [resultText])

  const handleDownload = useCallback(() => {
    if (!resultText) return
    const blob = new Blob([resultText], { type: 'text/plain;charset=utf-8' })
    downloadBlob(blob, safeFilename('json-path-matches.txt'))
  }, [resultText])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON is never sent anywhere." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="json-input">JSON</Label>
            <Button variant="ghost" size="sm" onClick={clearAll} className="min-h-11">
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Clear
            </Button>
          </div>
          <Textarea
            id="json-input"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='{"user":{"name":"Ada","roles":["admin","dev"]}}'
            className="min-h-40 font-mono text-xs"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="path-input">Path</Label>
          <Input
            id="path-input"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="user.name or roles[*]"
            className="min-h-11 font-mono"
          />
          <Button onClick={parseAndQuery} className="min-h-11 w-full sm:w-auto">
            Run Query
          </Button>
        </div>
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label>Matches ({results.length})</Label>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopy} className="min-h-11">
                {copied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload} className="min-h-11">
                <Download className="mr-1 h-3.5 w-3.5" /> Download
              </Button>
            </div>
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto rounded-md border bg-background p-3 font-mono text-xs">
            {results.map((r, i) => (
              <div key={i} className="break-all">
                <span className="text-muted-foreground">{r.path}</span>
                <span className="text-muted-foreground"> → </span>
                <span className="text-foreground">{r.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
