'use client'

// Markdown TOC Builder — parses markdown headings, builds a nested or flat
// table of contents with GitHub-style anchors. All parsing happens on-device.

import { useCallback, useMemo, useState } from 'react'
import { Copy, Download, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { copyWithFeedback, downloadBlob, safeFilename, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'

interface Heading {
  level: number
  text: string
  anchor: string
}

const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

function buildToc(markdown: string, minLevel: number, nested: boolean): string {
  const lines = markdown.split('\n')
  const headings: Heading[] = []
  const counts = new Map<string, number>()

  for (const line of lines) {
    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (!match) continue
    const level = match[1].length
    if (level < minLevel) continue
    const rawText = match[2].trim()
    const text = rawText.replace(/[*_`~]/g, '').trim()
    if (!text) continue
    const base = slugify(text)
    const count = counts.get(base) ?? 0
    counts.set(base, count + 1)
    const anchor = count === 0 ? base : `${base}-${count}`
    headings.push({ level, text, anchor })
  }

  if (headings.length === 0) return ''

  if (!nested) {
    return headings
      .map((h) => `${'  '.repeat(h.level - minLevel)}- [${h.text}](#${h.anchor})`)
      .join('\n')
  }

  const out: string[] = []
  const stack: number[] = []
  for (const h of headings) {
    while (stack.length > 0 && stack[stack.length - 1] >= h.level) {
      stack.pop()
    }
    const indent = stack.length
    out.push(`${'  '.repeat(indent)}- [${h.text}](#${h.anchor})`)
    stack.push(h.level)
  }
  return out.join('\n')
}

export function MarkdownTocTool() {
  const [markdown, setMarkdown] = useState('')
  const settings = useToolSettings('sow-markdown-toc-settings-v1', {
    minLevel: 1,
    nested: true,
  })

  const toc = useMemo(() => buildToc(markdown, settings.minLevel, settings.nested), [markdown, settings.minLevel, settings.nested])

  const handleCopy = useCallback(() => {
    if (!toc) {
      toast.error('No headings found. Add some markdown headings first.')
      return
    }
    copyWithFeedback(toc)
  }, [toc])

  const handleDownload = useCallback(() => {
    if (!toc) {
      toast.error('No headings found. Add some markdown headings first.')
      return
    }
    downloadBlob(toc, safeFilename('markdown-toc.md'), 'text/markdown')
  }, [toc])

  const handleClear = useCallback(() => {
    setMarkdown('')
    toast('Input cleared.')
  }, [])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Everything runs in this tab. Your markdown never leaves your device." />

      <div className="space-y-2">
        <Label htmlFor="md-input">Markdown source</Label>
        <Textarea
          id="md-input"
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          placeholder="Paste markdown with headings here…"
          className="min-h-32 font-mono text-sm"
        />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="min-level">Start at heading level</Label>
          <Select
            value={String(settings.minLevel)}
            onValueChange={(v) => settings.set({ minLevel: Number(v) })}
          >
            <SelectTrigger id="min-level" className="min-h-11 w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6].map((level) => (
                <SelectItem key={level} value={String(level)}>
                  H{level}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 pb-2">
          <Checkbox
            id="nested"
            checked={settings.nested}
            onCheckedChange={(v) => settings.set({ nested: v === true })}
          />
          <Label htmlFor="nested" className="text-sm font-normal">Nested outline</Label>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button variant="outline" className="min-h-11 flex-1" onClick={handleCopy} disabled={!toc}>
          <Copy className="mr-2 size-4" />
          Copy TOC
        </Button>
        <Button variant="outline" className="min-h-11 flex-1" onClick={handleDownload} disabled={!toc}>
          <Download className="mr-2 size-4" />
          Download .md
        </Button>
        <Button variant="ghost" className="min-h-11 flex-1" onClick={handleClear} disabled={!markdown}>
          <Trash2 className="mr-2 size-4" />
          Clear
        </Button>
      </div>

      {toc && (
        <div className="space-y-2">
          <Label htmlFor="toc-output">Generated TOC</Label>
          <Textarea
            id="toc-output"
            value={toc}
            readOnly
            className="min-h-32 font-mono text-sm"
          />
        </div>
      )}
    </div>
  )
}
