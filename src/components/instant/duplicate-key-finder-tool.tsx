'use client'

// Duplicate Key Finder — scans nested JSON for keys that appear more than
// once and reports every full path with an occurrence count. All parsing and
// traversal happens in this tab with plain browser APIs.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Copy, Search } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { ignoreCase: false, leafOnly: false }

type DuplicateEntry = { path: string; count: number }

function findDuplicates(json: unknown, ignoreCase: boolean, leafOnly: boolean): DuplicateEntry[] {
  const seen = new Map<string, { count: number; path: string }>()
  const duplicates = new Map<string, DuplicateEntry>()

  const walk = (node: unknown, path: string, isLeaf: boolean) => {
    if (node === null || typeof node !== 'object') {
      if (leafOnly && !isLeaf) return
      const key = ignoreCase ? path.toLowerCase() : path
      const existing = seen.get(key)
      if (existing) {
        const dup = duplicates.get(key)
        if (dup) {
          dup.count += 1
        } else {
          duplicates.set(key, { path: existing.path, count: 2 })
        }
      } else {
        seen.set(key, { count: 1, path })
      }
      return
    }

    if (Array.isArray(node)) {
      node.forEach((item, index) => {
        walk(item, `${path}[${index}]`, false)
      })
      return
    }

    const entries = Object.entries(node as Record<string, unknown>)
    if (entries.length === 0) {
      // Empty object — treat as a leaf for leafOnly mode
      if (leafOnly && !isLeaf) return
      const key = ignoreCase ? path.toLowerCase() : path
      const existing = seen.get(key)
      if (existing) {
        const dup = duplicates.get(key)
        if (dup) {
          dup.count += 1
        } else {
          duplicates.set(key, { path: existing.path, count: 2 })
        }
      } else {
        seen.set(key, { count: 1, path })
      }
      return
    }

    for (const [key, value] of entries) {
      const childPath = path ? `${path}.${key}` : key
      walk(value, childPath, false)
    }
  }

  walk(json, '', true)
  return Array.from(duplicates.values())
}

export function DuplicateKeyFinderTool() {
  const [value, setValue] = useState('')
  const [results, setResults] = useState<DuplicateEntry[]>([])
  const [settings, set] = useToolSettings('duplicate-key-finder', DEFAULTS)

  const run = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      toast.error('Paste some JSON first.')
      return
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      toast.error('Invalid JSON — please check your input.')
      return
    }
    const found = findDuplicates(parsed, settings.ignoreCase, settings.leafOnly)
    if (found.length === 0) {
      toast.success('No duplicate keys found.')
    }
    setResults(found)
  }, [value, settings.ignoreCase, settings.leafOnly])

  const copyPaths = useCallback(() => {
    const text = results.map((r) => r.path).join('\n')
    copyWithFeedback(text)
  }, [results])

  const downloadPaths = useCallback(() => {
    const text = results.map((r) => r.path).join('\n')
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = safeFilename('duplicate-keys.txt', 'duplicate-keys.txt')
    a.click()
    URL.revokeObjectURL(url)
  }, [results])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your JSON never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <Textarea
          id="json-input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={'{\n  "a": 1,\n  "b": { "a": 2 }\n}'}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="ignore-case"
              checked={settings.ignoreCase}
              onCheckedChange={(checked) => set({ ignoreCase: checked })}
            />
            <Label htmlFor="ignore-case" className="font-normal">Ignore case</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="leaf-only"
              checked={settings.leafOnly}
              onCheckedChange={(checked) => set({ leafOnly: checked })}
            />
            <Label htmlFor="leaf-only" className="font-normal">Leaf keys only</Label>
          </div>
        </div>
        <Button onClick={run} className="min-h-11 w-full sm:w-auto">
          <Search className="mr-2 h-4 w-4" />
          Find Duplicates
        </Button>
      </div>
      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {results.length} duplicate key{results.length === 1 ? '' : 's'} found
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={copyPaths}>
                <Copy className="mr-2 h-4 w-4" />
                Copy Paths
              </Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={downloadPaths}>
                Download
              </Button>
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Path</TableHead>
                  <TableHead className="w-24 text-right">Occurrences</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((r) => (
                  <TableRow key={r.path}>
                    <TableCell className="font-mono text-sm break-all">{r.path}</TableCell>
                    <TableCell className="text-right text-sm">{r.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
      {results.length === 0 && value.trim() && (
        <p className="text-sm text-muted-foreground">No duplicates found. The JSON looks clean.</p>
      )}
    </div>
  )
}
