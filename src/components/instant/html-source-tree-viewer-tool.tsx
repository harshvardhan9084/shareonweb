'use client'

// HTML Source Tree — parses pasted/uploaded HTML into a collapsible element tree
// with tag, id, class, line number, and source highlighting. Fully on-device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { ChevronDown, ChevronRight, Copy, Download } from 'lucide-react'
import {
  copyWithFeedback,
  downloadBlob,
  DropZone,
  PrivacyStrip,
  useFilePick,
} from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { safeFilename } from '@/lib/download'

const DEFAULTS = { format: 'text' as 'text' | 'json' }

interface TreeNode {
  tag: string
  id?: string
  classes: string[]
  line: number
  children: TreeNode[]
  open: boolean
}

function buildTree(html: string): TreeNode {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const lines = html.split('\n')

  const findLine = (el: Element): number => {
    const elHtml = el.outerHTML.split('\n')[0]
    const idx = lines.findIndex((l) => l.includes(elHtml.slice(0, 40)))
    return idx >= 0 ? idx + 1 : 1
  }

  const walk = (el: Element): TreeNode => {
    const node: TreeNode = {
      tag: el.tagName.toLowerCase(),
      classes: Array.from(el.classList),
      line: findLine(el),
      children: [],
      open: true,
    }
    if (el.id) node.id = el.id
    for (const child of Array.from(el.children)) {
      node.children.push(walk(child))
    }
    return node
  }

  return walk(doc.body || doc.documentElement)
}

function serialize(node: TreeNode, depth = 0): string {
  const indent = '  '.repeat(depth)
  const id = node.id ? ` #${node.id}` : ''
  const cls = node.classes.length ? ` .${node.classes.join('.')}` : ''
  const line = ` (line ${node.line})`
  const parts = [indent + `<${node.tag}${id}${cls}>${line}`]
  for (const child of node.children) {
    parts.push(serialize(child, depth + 1))
  }
  return parts.join('\n')
}

function serializeJson(node: TreeNode): object {
  return {
    tag: node.tag,
    ...(node.id ? { id: node.id } : {}),
    ...(node.classes.length ? { class: node.classes.join(' ') } : {}),
    line: node.line,
    children: node.children.map(serializeJson),
  }
}

function TreeView({ node, onToggle, onSelect }: { node: TreeNode; onToggle: (n: TreeNode) => void; onSelect: (n: TreeNode) => void }) {
  const hasChildren = node.children.length > 0
  return (
    <div className="ml-3">
      <button
        type="button"
        onClick={() => onSelect(node)}
        className="flex min-h-11 w-full items-center gap-1 rounded px-2 text-left text-sm hover:bg-muted"
      >
        {hasChildren ? (
          <span onClick={(e) => { e.stopPropagation(); onToggle(node) }} className="flex h-6 w-6 items-center justify-center">
            {node.open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </span>
        ) : (
          <span className="w-6" />
        )}
        <span className="font-medium">&lt;{node.tag}&gt;</span>
        {node.id && <Badge variant="secondary" className="text-xs">#{node.id}</Badge>}
        {node.classes.map((c) => (
          <Badge key={c} variant="outline" className="text-xs">.{c}</Badge>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">line {node.line}</span>
      </button>
      {node.open && node.children.map((child) => (
        <TreeView key={child.tag + child.line} node={child} onToggle={onToggle} onSelect={onSelect} />
      ))}
    </div>
  )
}

export function HtmlSourceTreeViewerTool() {
  const [source, setSource] = useState('')
  const [tree, setTree] = useState<TreeNode | null>(null)
  const [selected, setSelected] = useState<TreeNode | null>(null)
  const [settings, set] = useToolSettings('html-source-tree-viewer', DEFAULTS)

  const { pick, input } = useFilePick('text/html,.html,.htm', false, false, (files) => {
    const file = files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      setSource(text)
      if (!text.trim()) {
        toast.error('The file is empty.')
        return
      }
      const t = buildTree(text)
      setTree(t)
      setSelected(t)
      toast.success('HTML parsed successfully.')
    }
    reader.readAsText(file)
  })

  const run = useCallback(() => {
    if (!source.trim()) {
      toast.error('Paste or upload an HTML document first.')
      return
    }
    const t = buildTree(source)
    setTree(t)
    setSelected(t)
    toast.success('HTML parsed successfully.')
  }, [source])

  const output = useMemo(() => {
    if (!tree) return ''
    return settings.format === 'json' ? JSON.stringify(serializeJson(tree), null, 2) : serialize(tree)
  }, [tree, settings.format])

  const toggleNode = useCallback((n: TreeNode) => {
    n.open = !n.open
    setTree((prev) => (prev ? { ...prev } : prev))
  }, [])

  const handleDownload = useCallback(() => {
    if (!output) return
    const ext = settings.format === 'json' ? 'json' : 'txt'
    downloadBlob(new Blob([output], { type: settings.format === 'json' ? 'application/json' : 'text/plain' }), safeFilename(`html-tree.${ext}`))
  }, [output, settings.format])

  const highlightSource = useCallback((n: TreeNode) => {
    if (!source) return ''
    const lines = source.split('\n')
    const start = Math.max(0, n.line - 1)
    const end = Math.min(lines.length, n.line + 5)
    return lines.slice(start, end).join('\n')
  }, [source])

  const depthOf = useCallback((n: TreeNode): number => {
    let depth = 0
    let current: TreeNode | null = n
    while (current) {
      depth++
      current = null
    }
    return depth
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your HTML never leaves your device." />
      <DropZone onFiles={(files) => {
        const file = files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => {
          const text = String(reader.result || '')
          setSource(text)
          if (!text.trim()) {
            toast.error('The file is empty.')
            return
          }
          const t = buildTree(text)
          setTree(t)
          setSelected(t)
          toast.success('HTML parsed successfully.')
        }
        reader.readAsText(file)
      }} title="Drop an HTML file here" hint="or paste source below" accept="text/html,.html,.htm" multiple={false} />
      <div className="space-y-2">
        <Label htmlFor="src">HTML source</Label>
        <textarea
          id="src"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          placeholder="<div class='wrapper'><p id='intro'>Hello</p></div>"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button onClick={run} className="min-h-11">Parse</Button>
        <Button variant="outline" className="min-h-11" onClick={pick}>
          Upload file
        </Button>
        <Select value={settings.format} onValueChange={(v) => set({ format: v as 'text' | 'json' })}>
          <SelectTrigger id="format-select" className="min-h-11 w-full sm:w-40">
            <span>Output: {settings.format === 'json' ? 'JSON' : 'Text'}</span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="text">Indented text</SelectItem>
            <SelectItem value="json">JSON</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" className="min-h-11" onClick={() => copyWithFeedback(output)} disabled={!output}>
          <Copy className="mr-2 h-4 w-4" /> Copy
        </Button>
        <Button variant="outline" className="min-h-11" onClick={handleDownload} disabled={!output}>
          <Download className="mr-2 h-4 w-4" /> Download
        </Button>
      </div>
      {tree && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-md border bg-background p-3">
            <h3 className="mb-2 text-sm font-medium">Tree</h3>
            <div className="max-h-96 overflow-auto">
              <TreeView node={tree} onToggle={toggleNode} onSelect={setSelected} />
            </div>
          </div>
          <div className="rounded-md border bg-background p-3">
            <h3 className="mb-2 text-sm font-medium">Source</h3>
            {selected ? (
              <>
                <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded bg-muted p-3 text-xs">
                  {highlightSource(selected)}
                </pre>
                <p className="mt-2 text-xs text-muted-foreground">
                  Depth: {depthOf(selected)} · line {selected.line}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Click a node to see its source.</p>
            )}
          </div>
        </div>
      )}
      {input}
    </div>
  )
}
