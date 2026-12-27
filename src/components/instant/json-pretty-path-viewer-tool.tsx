'use client'

// JSON Path Inspector — parses JSON into an interactive tree where every node
// shows its dot-notation path, type, and value. All parsing and rendering
// happens in this tab via plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ChevronDown, ChevronRight, Copy, Search } from 'lucide-react'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { expanded: true }

type JsonNode = {
  path: string
  type: string
  value: string
  children: JsonNode[]
}

function buildTree(value: unknown, path: string): JsonNode {
  const type = Array.isArray(value) ? 'array' : typeof value
  if (type === 'object' || type === 'array') {
    const entries = Array.isArray(value)
      ? (value as unknown[]).map((v, i) => [String(i), v] as const)
      : Object.entries(value as Record<string, unknown>)
    return {
      path,
      type,
      value: type === 'array' ? `[${entries.length}]` : `{${entries.length}}`,
      children: entries.map(([key, v]) => buildTree(v, path ? `${path}.${key}` : key)),
    }
  }
  return { path, type, value: type === 'string' ? `"${String(value)}"` : String(value), children: [] }
}

function matchesQuery(node: JsonNode, query: string): boolean {
  if (!query) return true
  const q = query.toLowerCase()
  return node.path.toLowerCase().includes(q) || node.value.toLowerCase().includes(q)
}

export function JsonPrettyPathViewerTool() {
  const [text, setText] = useState('')
  const [tree, setTree] = useState<JsonNode | null>(null)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [settings, set] = useToolSettings('json-pretty-path-viewer', DEFAULTS)

  const parse = useCallback(() => {
    if (!text.trim()) {
      toast.error('Paste some JSON first.')
      return
    }
    try {
      const parsed = JSON.parse(text)
      setTree(buildTree(parsed, ''))
      setSelectedPath(null)
      setCollapsed(new Set())
      toast.success('JSON parsed successfully.')
    } catch {
      toast.error('Invalid JSON — check your syntax.')
    }
  }, [text])

  const toggle = useCallback((path: string) => {
    setCollapsed(prev => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  const setAllCollapsed = useCallback((collapse: boolean) => {
    if (!tree) return
    const all = new Set<string>()
    const walk = (node: JsonNode) => {
      if (node.children.length > 0) all.add(node.path)
      node.children.forEach(walk)
    }
    walk(tree)
    setCollapsed(collapse ? all : new Set())
  }, [tree])

  const visibleNodes = useMemo(() => {
    if (!tree) return []
    const out: JsonNode[] = []
    const walk = (node: JsonNode) => {
      if (!matchesQuery(node, query)) return
      out.push(node)
      if (!collapsed.has(node.path)) {
        node.children.forEach(walk)
      }
    }
    walk(tree)
    return out
  }, [tree, collapsed, query])

  const copyPath = useCallback((path: string) => {
    copyWithFeedback(path || 'root')
  }, [])

  const copySubtree = useCallback((node: JsonNode) => {
    if (!tree) return
    const find = (n: JsonNode, target: string): unknown | null => {
      if (n.path === target) return n.value
      for (const c of n.children) {
        const r = find(c, target)
        if (r !== null) return r
      }
      return null
    }
    const raw = find(tree, node.path)
    if (raw !== null) {
      copyWithFeedback(JSON.stringify(raw, null, 2))
    }
  }, [tree])

  const renderNode = (node: JsonNode) => {
    const hasChildren = node.children.length > 0
    const isCollapsed = collapsed.has(node.path)
    const isSelected = selectedPath === node.path
    const isVisible = matchesQuery(node, query)
    if (!isVisible) return null
    return (
      <div key={node.path} className="ml-4">
        <div
          className={`flex items-center gap-1 rounded-md px-1 py-0.5 text-sm hover:bg-muted/50 ${isSelected ? 'bg-primary/10 ring-1 ring-primary/30' : ''} cursor-pointer`}
          onClick={() => setSelectedPath(node.path)}
        >
          <button
            type="button"
            className="flex h-5 w-5 items-center justify-center rounded hover:bg-muted"
            onClick={(e) => { e.stopPropagation(); toggle(node.path) }}
            aria-label={isCollapsed ? 'Expand node' : 'Collapse node'}
          >
            {hasChildren && (isCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />)}
          </button>
          <span className="font-mono text-xs text-muted-foreground">{node.path || 'root'}</span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{node.type}</span>
          <span className="font-mono text-xs text-foreground">{node.value}</span>
        </div>
        {hasChildren && !isCollapsed && node.children.map(renderNode)}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="json-input">JSON input</Label>
        <textarea
          id="json-input"
          className="min-h-32 w-full rounded-md border border-border bg-background p-3 font-mono text-sm"
          placeholder='{"name": "Ada", "tags": ["math", "code"]}'
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={parse} className="min-h-11 sm:w-auto">Parse JSON</Button>
        <Button
          variant="outline"
          className="min-h-11 sm:w-auto"
          onClick={() => setAllCollapsed(settings.expanded)}
        >
          {settings.expanded ? 'Collapse all' : 'Expand all'}
        </Button>
      </div>
      {tree && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search path or value…"
              className="min-h-11 pl-9"
              aria-label="Search path or value"
            />
          </div>
          <div className="max-h-96 overflow-auto rounded-md border border-border bg-background p-2">
            {visibleNodes.length === 0 ? (
              <p className="p-3 text-sm text-muted-foreground">No nodes match your search.</p>
            ) : (
              visibleNodes.map(renderNode)
            )}
          </div>
          {selectedPath && (
            <div className="flex flex-col gap-2 rounded-md border border-border bg-muted/30 p-3 sm:flex-row sm:items-center">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">Selected path</p>
                <code className="font-mono text-sm text-foreground">{selectedPath || 'root'}</code>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyPath(selectedPath)}>
                  <Copy className="mr-2 h-4 w-4" /> Copy path
                </Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => {
                  const found = visibleNodes.find(n => n.path === selectedPath)
                  if (found) copySubtree(found)
                }}>
                  <Copy className="mr-2 h-4 w-4" /> Copy subtree
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
