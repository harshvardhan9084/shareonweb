'use client'

// Markdown TOC Builder — generates a nested table of contents from markdown headings
// with GitHub-style anchors. Parses headings locally using regex and plain browser APIs.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { useToolSettings } from '@/hooks/use-tool-settings'
import { downloadBlob } from '@/lib/download'

const DEFAULTS = { includeH1: true }

const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
}

export function MarkdownTocTool() {
  const [markdown, setMarkdown] = useState('')
  const [settings, set] = useToolSettings('markdown-toc', DEFAULTS)

  const toc = useMemo(() => {
    const lines = markdown.split('\n')
    const headings: { level: number; text: string; anchor: string }[] = []
    const seen: Record<string, number> = {}

    for (const line of lines) {
      const match = line.match(/^(#{1,6})\s+(.+)$/)
      if (!match) continue
      const level = match[1].length
      let text = match[2].trim()
      text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      text = text.replace(/[*_`]/g, '')
      if (!text) continue
      const baseAnchor = slugify(text)
      let anchor = baseAnchor
      const count = seen[baseAnchor] || 0
      if (count > 0) anchor = `${baseAnchor}-${count}`
      seen[baseAnchor] = count + 1
      headings.push({ level, text, anchor })
    }

    const filteredHeadings = settings.includeH1
      ? headings
      : headings.filter((h) => h.level !== 1)

    return filteredHeadings
      .map((h) => {
        const indent = '  '.repeat(h.level - 1)
        return `${indent}- [${h.text}](#${h.anchor})`
      })
      .join('\n')
  }, [markdown, settings.includeH1])

  const run = useCallback(() => {
    if (!toc) {
      toast.error('No headings found. Add some markdown headings first.')
      return
    }
    copyWithFeedback(toc)
  }, [toc])

  const download = useCallback(() => {
    if (!toc) {
      toast.error('Nothing to download yet.')
      return
    }
    const blob = new Blob([toc + '\n'], { type: 'text/markdown;charset=utf-8' })
    downloadBlob(blob, 'toc.md')
  }, [toc])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="Your markdown is parsed entirely in this tab and never leaves your device." />
      <div className="space-y-2">
        <Label htmlFor="md-input">Markdown</Label>
        <Textarea
          id="md-input"
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          placeholder="# My Heading\n\nSome text...\n\n## Sub Heading"
          className="min-h-44"
        />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Switch
            id="include-h1"
            checked={settings.includeH1}
            onCheckedChange={(v: boolean) => set({ includeH1: v })}
          />
          <Label htmlFor="include-h1" className="text-sm">Include H1 headings</Label>
        </div>
        <div className="flex gap-2">
          <Button onClick={run} className="min-h-11" disabled={!toc}>Copy TOC</Button>
          <Button onClick={download} variant="outline" className="min-h-11" disabled={!toc}>Download</Button>
        </div>
      </div>
      {toc && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <pre className="max-h-64 overflow-auto rounded-md border bg-background p-3 text-sm whitespace-pre-wrap">
            {toc}
          </pre>
        </div>
      )}
    </div>
  )
}