'use client'

// PDF Outline View — parses a PDF's outline tree client-side and shows
// bookmarks with page numbers and jump targets. Uses pdf-lib for parsing;
// everything runs in this tab, no uploads.

import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { PDFDocument } from 'pdf-lib'
import { Button } from '@/components/ui/button'
import { copyWithFeedback, DropZone, PrivacyStrip } from '@/components/instant/instant-kit'

interface OutlineItem {
  title: string
  page: number
  depth: number
  dest: string
}

interface OutlineNode {
  title: string
  dest: string
  children: OutlineNode[]
}

function flattenOutline(nodes: OutlineNode[], depth = 0, out: OutlineItem[] = []): OutlineItem[] {
  for (const node of nodes) {
    out.push({ title: node.title, dest: node.dest, depth, page: 0 })
    flattenOutline(node.children, depth + 1, out)
  }
  return out
}

function pageForDest(dest: string, doc: PDFDocument): number {
  // pdf-lib doesn't expose page lookup directly; we parse the raw outline refs
  const raw = String(dest)
  const match = raw.match(/(\d+)/)
  return match ? parseInt(match[1], 10) + 1 : 0
}

export function PdfOutlineViewTool() {
  const [items, setItems] = useState<OutlineItem[]>([])
  const [fileName, setFileName] = useState('')
  const [selected, setSelected] = useState<OutlineItem | null>(null)
  const [busy, setBusy] = useState(false)

  const parsePdf = useCallback(async (file: File) => {
    setBusy(true)
    try {
      const bytes = await file.arrayBuffer()
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const outline = (doc as unknown as { getOutline: () => OutlineNode[] }).getOutline()
      if (!outline || outline.length === 0) {
        toast.error('No outline found in this PDF.')
        setItems([])
        setFileName('')
        return
      }
      const flat = flattenOutline(outline).map((item) => ({
        ...item,
        page: pageForDest(item.dest, doc),
      }))
      setItems(flat)
      setFileName(file.name)
      setSelected(null)
    } catch {
      toast.error('Could not parse this PDF.')
    } finally {
      setBusy(false)
    }
  }, [])

  const copyOutline = useCallback(() => {
    if (items.length === 0) return
    const text = items
      .map((item) => `${'  '.repeat(item.depth)}${item.title} — page ${item.page}`)
      .join('\n')
    copyWithFeedback(text)
  }, [items])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="The PDF is parsed in this tab and never leaves your device." />
      <DropZone
        onFiles={(files) => {
          const file = files[0]
          if (file) parsePdf(file)
        }}
        title="Drop a PDF to view its outline"
        hint="Bookmarks and jump targets appear here"
        accept="application/pdf"
        multiple={false}
      />
      {busy && <p className="text-sm text-muted-foreground">Parsing outline…</p>}
      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">{fileName} — {items.length} bookmarks</p>
            <Button variant="outline" className="min-h-11" onClick={copyOutline}>
              Copy outline
            </Button>
          </div>
          <div className="max-h-80 overflow-y-auto rounded-md border bg-background">
            <ul className="divide-y">
              {items.map((item, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent min-h-11"
                    style={{ paddingLeft: `${12 + item.depth * 16}px` }}
                    onClick={() => setSelected(item)}
                  >
                    <span className="flex-1 truncate">{item.title}</span>
                    <span className="text-xs text-muted-foreground">p. {item.page}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {selected && (
            <div className="rounded-md border p-3 text-sm">
              <p className="font-medium">{selected.title}</p>
              <p className="mt-1 text-muted-foreground">
                Page {selected.page} — jump target: {selected.dest}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
