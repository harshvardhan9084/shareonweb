'use client'

// PDF Outline View — reads the outline tree (bookmarks) from a PDF file
// and displays it as an indented list with page numbers. All parsing
// happens on-device in this tab.

import { useCallback, useState } from 'react'
import { ChevronDown, ChevronRight, Copy, Download, FileUp, ListTree } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { DropZone, downloadBlob, copyWithFeedback, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

type OutlineItem = {
  title: string
  page: number
  depth: number
  children: OutlineItem[]
}

function findObject(text: string, objNum: number, genNum: number): string | null {
  const marker = `${objNum} ${genNum} obj`
  const start = text.indexOf(marker)
  if (start === -1) return null
  const end = text.indexOf('endobj', start)
  if (end === -1) return null
  return text.slice(start + marker.length, end)
}

function unescapePdfString(s: string): string {
  return s.replace(/\\([nrtbf()\\])/g, (_, c) => {
    switch (c) {
      case 'n': return '\n'
      case 'r': return '\r'
      case 't': return '\t'
      case 'b': return '\b'
      case 'f': return '\f'
      default: return c
    }
  }).replace(/\\\d{1,3}/g, (m) => String.fromCharCode(parseInt(m.slice(1), 8)))
}

function countPagesBefore(text: string, objStart: number): number {
  let count = 0
  let pos = 0
  while (true) {
    const idx = text.indexOf('/Type /Page', pos)
    if (idx === -1 || idx >= objStart) break
    // Skip /Pages nodes (they have /Kids, not /Contents)
    const objEnd = text.indexOf('endobj', idx)
    const objText = objEnd === -1 ? text.slice(idx) : text.slice(idx, objEnd)
    if (!objText.includes('/Kids')) count++
    pos = idx + 1
  }
  return count
}

function parseOutlineItems(text: string, objNum: number, genNum: number, depth: number): OutlineItem[] {
  const obj = findObject(text, objNum, genNum)
  if (!obj) return []

  const titleMatch = obj.match(/\/Title\s*\((.*?)\)/s)
  const title = titleMatch ? unescapePdfString(titleMatch[1]) : 'Untitled'

  let page = 0
  const destRef = obj.match(/\/Dest\s+\[(\d+)\s+(\d+)\s+R/)
  if (destRef) {
    const pageObj = findObject(text, Number(destRef[1]), Number(destRef[2]))
    if (pageObj && pageObj.includes('/Type /Page')) {
      const objStart = text.indexOf(`${destRef[1]} ${destRef[2]} obj`)
      page = countPagesBefore(text, objStart) + 1
    }
  }
  if (page === 0) {
    // Try named destination or indirect reference
    const destName = obj.match(/\/Dest\s+\/([\w.]+)/)
    if (destName) {
      const nameRef = text.match(new RegExp(`/Dest ${destName[1]} (\\d+) (\\d+) R`))
      if (nameRef) {
        const pageObj = findObject(text, Number(nameRef[1]), Number(nameRef[2]))
        if (pageObj && pageObj.includes('/Type /Page')) {
          const objStart = text.indexOf(`${nameRef[1]} ${nameRef[2]} obj`)
          page = countPagesBefore(text, objStart) + 1
        }
      }
    }
  }

  const item: OutlineItem = { title, page, depth, children: [] }

  const firstRef = obj.match(/\/First\s+(\d+)\s+(\d+)\s+R/)
  if (firstRef) {
    item.children = parseOutlineItems(text, Number(firstRef[1]), Number(firstRef[2]), depth + 1)
  }

  const nextRef = obj.match(/\/Next\s+(\d+)\s+(\d+)\s+R/)
  if (nextRef) {
    const siblings = parseOutlineItems(text, Number(nextRef[1]), Number(nextRef[2]), depth)
    return [item, ...siblings]
  }

  return [item]
}

async function parseOutline(file: File): Promise<OutlineItem[]> {
  const buf = await file.arrayBuffer()
  const bytes = new Uint8Array(buf)
  const textDecoder = new TextDecoder('latin1')
  const text = textDecoder.decode(bytes)

  // Find the /Root object and the /Outlines reference.
  const rootMatch = text.match(/\/Root\s+(\d+)\s+(\d+)\s+R/)
  if (!rootMatch) return []

  const rootObjNum = Number(rootMatch[1])
  const rootGenNum = Number(rootMatch[2])
  const rootObj = findObject(text, rootObjNum, rootGenNum)
  if (!rootObj) return []

  const outlinesRef = rootObj.match(/\/Outlines\s+(\d+)\s+(\d+)\s+R/)
  if (!outlinesRef) return []

  const outlinesObjNum = Number(outlinesRef[1])
  const outlinesGenNum = Number(outlinesRef[2])
  const outlinesObj = findObject(text, outlinesObjNum, outlinesGenNum)
  if (!outlinesObj) return []

  const firstRef = outlinesObj.match(/\/First\s+(\d+)\s+(\d+)\s+R/)
  if (!firstRef) return []

  const firstObjNum = Number(firstRef[1])
  const firstGenNum = Number(firstRef[2])
  return parseOutlineItems(text, firstObjNum, firstGenNum, 0)
}

function flattenOutline(items: OutlineItem[]): OutlineItem[] {
  const flat: OutlineItem[] = []
  const walk = (list: OutlineItem[]) => {
    for (const item of list) {
      flat.push(item)
      walk(item.children)
    }
  }
  walk(items)
  return flat
}

function formatOutline(items: OutlineItem[]): string {
  let out = ''
  const walk = (list: OutlineItem[]) => {
    for (const item of list) {
      out += `${'  '.repeat(item.depth)}${item.title}${item.page > 0 ? ` — page ${item.page}` : ''}\n`
      walk(item.children)
    }
  }
  walk(items)
  return out.trimEnd()
}

function OutlineNode({ item, collapsed, toggle }: { item: OutlineItem; collapsed: Set<string>; toggle: (title: string) => void }) {
  const hasChildren = item.children.length > 0
  const key = `${item.depth}-${item.title}-${item.page}`
  const isCollapsed = collapsed.has(key)

  return (
    <div>
      <div 
        className="flex items-center gap-2 py-1.5 min-h-11"
        style={{ paddingLeft: `${item.depth * 16 + 8}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => toggle(key)}
            className="h-8 w-8 shrink-0 flex items-center justify-center rounded-md hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={isCollapsed ? `Expand ${item.title}` : `Collapse ${item.title}`}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        ) : (
          <span className="h-8 w-8 shrink-0" />
        )}
        <span className="flex-1 break-words text-sm">{item.title}</span>
        <Badge variant="secondary" className="shrink-0 font-mono text-xs">
          {item.page > 0 ? item.page : '?'}
        </Badge>
      </div>
      {hasChildren && !isCollapsed && (
        <div>
          {item.children.map((child) => (
            <OutlineNode key={`${child.depth}-${child.title}-${child.page}`} item={child} collapsed={collapsed} toggle={toggle} />
          ))}
        </div>
      )}
    </div>
  )
}

export function PdfOutlineViewTool() {
  const [items, setItems] = useState<OutlineItem[]>([])
  const [fileName, setFileName] = useState('')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [settings, setSettings] = useToolSettings('pdf-outline-view', { autoRun: true })

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Please choose a PDF file.')
      return
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error('This PDF is larger than 100 MB. Please choose a smaller file.')
      return
    }
    try {
      const outline = await parseOutline(file)
      if (outline.length === 0) {
        toast.info('No outline/bookmarks found in this PDF.')
        setItems([])
        setFileName('')
        return
      }
      setItems(outline)
      setFileName(file.name)
      toast.success(`Found ${flattenOutline(outline).length} bookmarks.`)
    } catch {
      toast.error('Could not read this PDF file.')
    }
  }, [])

  const toggleCollapse = useCallback((key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const copyOutline = useCallback(() => {
    const text = formatOutline(items)
    if (!text) return
    copyWithFeedback(text)
  }, [items])

  const downloadOutline = useCallback(() => {
    const text = formatOutline(items)
    if (!text) return
    const base = fileName ? safeFilename(fileName.replace(/\.pdf$/i, '')) : 'pdf-outline'
    downloadBlob(new Blob([text], { type: 'text/plain' }), `${base}-outline.txt`)
  }, [items, fileName])

  const flatCount = flattenOutline(items).length

  return (
    <div className="space-y-5">
      <PrivacyStrip detail="All PDF reading happens in this tab. Nothing is uploaded." />

      <DropZone
        onFile={handleFile}
        accept=".pdf,application/pdf"
        title="Drop your PDF here"
        subtitle="or click to browse — the outline is read locally"
        icon={<FileUp className="h-8 w-8" />}
      />

      {items.length > 0 && (
        <Card className="p-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 p-3 sm:p-4">
            <ListTree className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium flex-1 truncate">{fileName}</span>
            <Badge variant="outline">{flatCount} bookmarks</Badge>
            <Button variant="outline" size="sm" className="min-h-11" onClick={copyOutline}>
              <Copy className="h-4 w-4 mr-2" /> Copy
            </Button>
            <Button variant="outline" size="sm" className="min-h-11" onClick={downloadOutline}>
              <Download className="h-4 w-4 mr-2" /> Download
            </Button>
          </div>
          <Separator />
          <ScrollArea className="h-80">
            <div className="p-2">
              {items.map((item) => (
                <OutlineNode key={`${item.depth}-${item.title}-${item.page}`} item={item} collapsed={collapsed} toggle={toggleCollapse} />
              ))}
            </div>
          </ScrollArea>
        </Card>
      )}
    </div>
  )
}
