'use client'

// URL Path Tree Builder — takes a list of URLs (one per line) and renders them
// as an indented tree based on path segments, showing domain, path hierarchy,
// and query-string counts. All parsing and tree building happen in this tab
// with plain browser APIs — nothing is sent anywhere.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ChevronDown, ChevronRight, Copy, Download, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = { showQueries: false }

interface TreeNode {
  name: string
  count: number
  queryCount: number
  hasQuery: boolean
  children: Map<string, TreeNode>
}

function parseUrl(raw: string): { host: string; segments: string[]; hasQuery: boolean } | null {
  try {
    const u = new URL(raw.trim())
    const segments = u.pathname.split('/').filter(Boolean)
    return { host: u.host, segments, hasQuery: u.search.length > 0 }
  } catch {
    return null
  }
}

function buildTree(urls: string[]): TreeNode | null {
  const root: TreeNode = { name: '', count: 0, queryCount: 0, hasQuery: false, children: new Map() }
  const seen = new Set<string>()
  for (const raw of urls) {
    const parsed = parseUrl(raw)
    if (!parsed) continue
    // Treat identical paths with different fragments as one node — strip fragment
    const key = `${parsed.host}/${parsed.segments.join('/')}`
    if (seen.has(key)) continue
    seen.add(key)
    let node = root
    node.count++
    if (parsed.hasQuery) node.queryCount++
    // Domain node
    let child = node.children.get(parsed.host)
    if (!child) {
      child = { name: parsed.host, count: 0, queryCount: 0, hasQuery: false, children: new Map() }
      node.children.set(parsed.host, child)
    }
    child.count++
    if (parsed.hasQuery) child.queryCount++
    node = child
    // Path segments
    for (const seg of parsed.segments) {
      let next = node.children.get(seg)
      if (!next) {
        next = { name: seg, count: 0, queryCount: 0, hasQuery: false, children: new Map() }
        node.children.set(seg, next)
      }
      next.count++
      if (parsed.hasQuery) next.queryCount++
      node = next
    }
    // Mark the deepest node as having a query if applicable
    node.hasQuery = node.hasQuery || parsed.hasQuery
  }
  return root.count > 0 ? root : null
}

function treeToText(node: TreeNode, depth: number, showQueries: boolean, lines: string[]) {
  const indent = '  '.repeat(depth)
  let label = node.name || '(root)'
  if (depth > 0) {
    label = node.name
    if (node.count > 1) label += ` (${node.count})`
    if (showQueries && node.queryCount > 0) label += ` ?${node.queryCount}`
  }
  lines.push(indent + label)
  for (const child of node.children.values()) {
    treeToText(child, depth + 1, showQueries, lines)
  }
}

function TreeNodeView({ node, depth, showQueries, forceOpen }: { node: TreeNode; depth: number; showQueries: boolean; forceOpen: boolean }) {
  const [open, setOpen] = useState(depth < 1)
  const isOpen = forceOpen || open
  const hasChildren = node.children.size > 0
  return (
    <div className="select-none">
      <div
        className="flex items-center gap-1 rounded-md px-1 py-0.5 hover:bg-muted"
        style={{ paddingLeft: `${depth * 16 + 4}px` }}
      >
        <button
          type="button"
          onClick={() => setOpen(!isOpen)}
          className={`flex h-6 w-6 items-center justify-center rounded ${hasChildren ? 'cursor-pointer' : 'cursor-default'} text-muted-foreground`}
          tabIndex={hasChildren ? 0 : -1}
          aria-label={hasChildren ? (isOpen ? 'Collapse node' : 'Expand node') : undefined}
          disabled={!hasChildren}
        >
          {hasChildren ? (isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />) : <span className="w-3.5" />}
        </button>
        <span className="text-sm font-medium">{node.name}</span>
        <span className="text-xs text-muted-foreground">({node.count})</span>
        {showQueries && node.queryCount > 0 && (
          <span className="rounded bg-muted px-1 text-xs text-muted-foreground">?{node.queryCount}</span>
        )}
      </div>
      {isOpen && hasChildren && (
        <div>
          {Array.from(node.children.values()).map((child) => (
            <TreeNodeView key={child.name} node={child} depth={depth + 1} showQueries={showQueries} forceOpen={forceOpen} />
          ))}
        </div>
      )}
    </div>
  )
}

export function UrlPathTreeBuilderTool() {
  const [input, setInput] = useState('')
  const [tree, setTree] = useState<TreeNode | null>(null)
  const [allOpen, setAllOpen] = useState(true)
  const [settings, set] = useToolSettings('url-path-tree-builder', DEFAULTS)

  const run = useCallback(() => {
    const urls = input.split('\n').map((s) => s.trim()).filter(Boolean)
    if (urls.length === 0) {
      setTree(null)
      toast.error('Paste at least one URL first.')
      return
    }
    const built = buildTree(urls)
    if (!built) {
      setTree(null)
      toast.error('No valid URLs found.')
      return
    }
    setTree(built)
    setAllOpen(true)
  }, [input])

  const textOutput = useMemo(() => {
    if (!tree) return ''
    const lines: string[] = []
    treeToText(tree, 0, settings.showQueries, lines)
    return lines.join('\n')
  }, [tree, settings.showQueries])

  const handleCopy = useCallback(() => {
    if (!textOutput) return
    copyWithFeedback(textOutput)
  }, [textOutput])

  const handleDownload = useCallback(() => {
    if (!textOutput) return
    const blob = new Blob([textOutput], { type: 'text/plain' })
    downloadBlob(blob, 'url-tree.txt')
  }, [textOutput])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All URL parsing and tree building happen right here in this tab — nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="url-input">URLs (one per line)</Label>
        <Textarea
          id="url-input"
          placeholder="https://example.com/a/b?x=1\nhttps://example.com/a/c\nhttps://other.org/docs"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="min-h-40 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Button onClick={run} className="min-h-11">Build tree</Button>
        <div className="flex items-center gap-2">
          <Label htmlFor="query-select" className="text-sm">Queries</Label>
          <Select value={settings.showQueries ? 'on' : 'off'} onValueChange={(v) => set({ showQueries: v === 'on' })}>
            <SelectTrigger id="query-select" className="min-h-11 w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="off">Hidden</SelectItem>
              <SelectItem value="on">Shown</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {tree && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="min-h-11" onClick={() => setAllOpen(!allOpen)}>
              {allOpen ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
              {allOpen ? 'Collapse all' : 'Expand all'}
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleCopy}>
              <Copy className="mr-1 h-4 w-4" /> Copy text
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={handleDownload}>
              <Download className="mr-1 h-4 w-4" /> Download
            </Button>
          </div>
          <div className="rounded-md border bg-background p-3 font-mono text-sm">
            <TreeNodeView node={tree} depth={0} showQueries={settings.showQueries} forceOpen={allOpen} />
          </div>
        </div>
      )}
    </div>
  )
}
