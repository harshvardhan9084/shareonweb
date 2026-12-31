'use client'

// DOM Tree Inspector — parses HTML into a collapsible tree with selectors
// and source fragments. Uses DOMParser only; everything stays on device.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {}

interface NodeInfo {
  tag: string
  attrs: Record<string, string>
  text: string
  children: NodeInfo[]
}

function parseNode(el: Element): NodeInfo {
  const attrs: Record<string, string> = {}
  for (const attr of Array.from(el.attributes)) {
    attrs[attr.name] = attr.value
  }
  let text = ''
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node.textContent?.trim() ?? ''
      if (t) text += t + ' '
    }
  }
  return {
    tag: el.tagName.toLowerCase(),
    attrs,
    text: text.trim().slice(0, 60),
    children: Array.from(el.children).map(parseNode),
  }
}

function buildSelector(node: NodeInfo, path: string[] = []): string {
  const id = node.attrs.id
  if (id) return `#${id}`
  const classes = (node.attrs.class ?? '').split(/\s+/).filter(Boolean)
  const base = classes.length ? `.${classes.join('.')}` : node.tag
  const full = [...path, base].join(' > ')
  return full
}

function SourceView({ node }: { node: NodeInfo }) {
  const selector = buildSelector(node)
  const attrsStr = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('')
  const source = `<${node.tag}${attrsStr}>${node.text ? ` ${node.text}...` : ''}</${node.tag}>`
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <code className="flex-1 break-all rounded-md border bg-background p-3 text-xs">{selector}</code>
        <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(selector)}>
          Copy
        </Button>
      </div>
      <pre className="max-h-40 overflow-auto rounded-md border bg-background p-3 text-xs">{source}</pre>
    </div>
  )
}

function TreeNode({ node, depth, onSelect }: { node: NodeInfo; depth: number; onSelect: (n: NodeInfo) => void }) {
  const [open, setOpen] = useState(depth < 2)
  const classes = (node.attrs.class ?? '').split(/\s+/).filter(Boolean)
  return (
    <div>
      <div
        className="flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 hover:bg-muted"
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
        onClick={() => onSelect(node)}
      >
        {node.children.length > 0 ? (
          <button
            type="button"
            className="min-h-11 min-w-11 text-muted-foreground"
            onClick={(e) => { e.stopPropagation(); setOpen(!open) }}
            aria-label={open ? 'Collapse node' : 'Expand node'}
          >
            {open ? '▾' : '▸'}
          </button>
        ) : (
          <span className="min-w-11" />
        )}
        <span className="text-sm font-medium">{node.tag}</span>
        {node.attrs.id && <span className="text-xs text-blue-500">#{node.attrs.id}</span>}
        {classes.slice(0, 2).map((c) => (
          <span key={c} className="text-xs text-emerald-600">.{c}</span>
        ))}
        {node.text && <span className="truncate text-xs text-muted-foreground">"{node.text}"</span>}
      </div>
      {open && node.children.map((child, i) => (
        <TreeNode key={i} node={child} depth={depth + 1} onSelect={onSelect} />
      ))}
    </div>
  )
}

export function HtmlDomTreeInspectorTool() {
  const [html, setHtml] = useState('')
  const [root, setRoot] = useState<NodeInfo | null>(null)
  const [selected, setSelected] = useState<NodeInfo | null>(null)
  const [query, setQuery] = useState('')
  const [settings] = useToolSettings('html-dom-tree-inspector', DEFAULTS)

  const parse = useCallback((input: string) => {
    if (!input.trim()) {
      toast.error('Paste or upload HTML first.')
      return
    }
    try {
      const doc = new DOMParser().parseFromString(input, 'text/html')
      const body = doc.body ?? doc.documentElement
      if (!body) throw new Error('no body')
      const tree = parseNode(body)
      setRoot(tree)
      setSelected(tree)
      toast.success('HTML parsed into DOM tree.')
    } catch {
      toast.error('Could not parse that HTML.')
    }
  }, [])

  const filteredTree = useMemo(() => {
    if (!root || !query.trim()) return root
    const q = query.trim()
    const matches = (node: NodeInfo): boolean => {
      if (q.startsWith('.') || q.startsWith('#') || q.includes('>')) {
        return buildSelector(node).includes(q)
      }
      return node.tag.includes(q.toLowerCase()) || node.text.toLowerCase().includes(q.toLowerCase())
    }
    const filter = (node: NodeInfo): NodeInfo | null => {
      const children = node.children.map(filter).filter((n): n is NodeInfo => n !== null)
      if (matches(node) || children.length) {
        return { ...node, children }
      }
      return null
    }
    return filter(root)
  }, [root, query])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="HTML is parsed with DOMParser in this tab. Nothing is sent anywhere." />
      <DropZone
        onFiles={(files) => {
          const file = files[0]
          if (!file) return
          file.text().then(parse).catch(() => toast.error('Could not read file.'))
        }}
        title="Drop an HTML file"
        hint="or paste HTML below"
        accept=".html,.htm,text/html"
        multiple={false}
      />
      <div className="space-y-2">
        <Label htmlFor="html-input">HTML source</Label>
        <textarea
          id="html-input"
          className="min-h-32 w-full rounded-md border bg-background p-3 text-sm"
          placeholder="<div class='card'><h1>Hello</h1></div>"
          value={html}
          onChange={(e) => setHtml(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => parse(html)} className="min-h-11 flex-1">Parse HTML</Button>
        <Button variant="outline" className="min-h-11" onClick={() => { setHtml(''); setRoot(null); setSelected(null); setQuery('') }}>
          Clear
        </Button>
      </div>
      {root && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <div className="space-y-2">
              <Label htmlFor="search">Search (CSS selector or text)</Label>
              <Input
                id="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. .card, #header, button"
                className="min-h-11"
              />
            </div>
            <div className="max-h-96 overflow-auto rounded-md border p-2">
              {filteredTree && <TreeNode node={filteredTree} depth={0} onSelect={setSelected} />}
              {!filteredTree && <p className="p-3 text-sm text-muted-foreground">No matching nodes.</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Selected node</Label>
            {selected ? <SourceView node={selected} /> : <p className="text-sm text-muted-foreground">Click a node to inspect it.</p>}
          </div>
        </div>
      )}
    </div>
  )
}
