'use client'

// Markdown Preview — renders Markdown to styled HTML on-device using plain
// browser APIs. The parser is a small hand-written tokenizer that handles
// headings, paragraphs, lists, links, code, blockquotes, bold, italic, and
// inline code. Everything stays in this tab.

import { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit'
import { TwoStepClear } from '@/components/instant/two-step-clear'
import { useToolSettings } from '@/hooks/use-tool-settings'

const DEFAULTS = {
  showPreview: true,
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function inline(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
}

function renderMarkdown(src: string): string {
  const lines = src.split('\n')
  const out: string[] = []
  let inList = false
  let inCode = false
  let codeBuf: string[] = []

  const closeList = () => {
    if (inList) {
      out.push('</ul>')
      inList = false
    }
  }

  for (const raw of lines) {
    const line = raw.replace(/\r$/, '')

    if (line.startsWith('```')) {
      if (inCode) {
        out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>')
        codeBuf = []
        inCode = false
      } else {
        closeList()
        inCode = true
      }
      continue
    }

    if (inCode) {
      codeBuf.push(line)
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      closeList()
      const level = heading[1].length
      out.push(`<h${level}>${inline(escapeHtml(heading[2]))}</h${level}>`)
      continue
    }

    if (/^>\s?/.test(line)) {
      closeList()
      out.push(`<blockquote>${inline(escapeHtml(line.replace(/^>\s?/, '')))}</blockquote>`)
      continue
    }

    if (/^[-*+]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${inline(escapeHtml(line.replace(/^[-*+]\s+/, '')))}</li>`)
      continue
    }

    if (/^\d+\.\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${inline(escapeHtml(line.replace(/^\d+\.\s+/, '')))}</li>`)
      continue
    }

    if (line.trim() === '') {
      closeList()
      continue
    }

    closeList()
    out.push(`<p>${inline(escapeHtml(line))}</p>`)
  }

  if (inCode) {
    out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>')
  }
  closeList()

  return out.join('\n')
}

export function MarkdownPreviewTool() {
  const [markdown, setMarkdown] = useState('')
  const [settings, set] = useToolSettings('markdown-preview', DEFAULTS)

  const html = useMemo(() => (markdown ? renderMarkdown(markdown) : ''), [markdown])

  const handleCopy = useCallback(async () => {
    if (!html) {
      toast.error('Write some Markdown first.')
      return
    }
    const ok = await copyWithFeedback(html)
    if (!ok) toast.error('Could not copy HTML.')
  }, [html])

  const handleDownload = useCallback(() => {
    if (!html) {
      toast.error('Write some Markdown first.')
      return
    }
    const blob = new Blob([html], { type: 'text/html' })
    downloadBlob(blob, 'preview.html')
  }, [html])

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="This Markdown is parsed right here in your browser. Nothing is sent anywhere." />
      <div className="space-y-2">
        <Label htmlFor="md-input">Markdown</Label>
        <Textarea
          id="md-input"
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          placeholder="# Hello\n\nWrite **Markdown** here..."
          className="min-h-44 font-mono text-sm"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={handleCopy} className="min-h-11">Copy HTML</Button>
        <Button onClick={handleDownload} variant="outline" className="min-h-11">Download HTML</Button>
        <TwoStepClear
          question="Clear Markdown?"
          onErase={() => setMarkdown('')}
          trigger={<Button variant="ghost" className="min-h-11">Clear</Button>}
        />
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => set({ showPreview: !settings.showPreview })}
        >
          {settings.showPreview ? 'Hide Preview' : 'Show Preview'}
        </Button>
      </div>
      {settings.showPreview && html && (
        <div className="space-y-2">
          <Label>Preview</Label>
          <div
            className="rounded-md border bg-background p-4 prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      )}
    </div>
  )
}
